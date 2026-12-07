/**
 * Motor de cálculo de correlativas, camino crítico y simulación de graduación.
 * Módulo puro sin dependencias del DOM.
 */

export const ESTADOS = {
  PENDIENTE: 'pendiente',
  REGULAR: 'regular',
  APROBADA: 'aprobada',
};

const MAX_SIMULATION_TERMS = 60;
const FLEXIBLE_FINAL_SUBJECT_IDS = new Set([46, 47]);

/**
 * Normaliza un mapa/objeto de estados a un Map<number, string> con valores válidos.
 * @param {Array} materias
 * @param {Map|Object|undefined} rawStatus
 * @returns {Map<number, string>}
 */
export function normalizeStatusMap(materias, rawStatus) {
  const map = new Map();
  for (const m of materias) {
    let val = ESTADOS.PENDIENTE;
    if (rawStatus instanceof Map) {
      val = rawStatus.get(m.id) ?? ESTADOS.PENDIENTE;
    } else if (rawStatus && typeof rawStatus === 'object') {
      val = rawStatus[m.id] ?? rawStatus[String(m.id)] ?? ESTADOS.PENDIENTE;
    }
    if (val !== ESTADOS.REGULAR && val !== ESTADOS.APROBADA) {
      val = ESTADOS.PENDIENTE;
    }
    map.set(m.id, val);
  }
  return map;
}

/**
 * Devuelve los requisitos faltantes para poder cursar una materia.
 * @param {Object} materia
 * @param {Map<number, string>} statusMap
 */
export function getMissingPrereqs(materia, statusMap) {
  const missingDebiles = [];
  const missingFuertes = [];

  for (const reqId of materia.debiles) {
    const st = statusMap.get(reqId) ?? ESTADOS.PENDIENTE;
    if (st !== ESTADOS.REGULAR && st !== ESTADOS.APROBADA) {
      missingDebiles.push(reqId);
    }
  }

  for (const reqId of materia.fuertes) {
    const st = statusMap.get(reqId) ?? ESTADOS.PENDIENTE;
    if (st !== ESTADOS.APROBADA) {
      missingFuertes.push(reqId);
    }
  }

  return { missingDebiles, missingFuertes };
}

/**
 * Indica si una materia cumple todas sus correlativas para poder cursarse.
 * @param {Object} materia
 * @param {Map<number, string>} statusMap
 * @returns {boolean}
 */
export function canEnroll(materia, statusMap) {
  const { missingDebiles, missingFuertes } = getMissingPrereqs(materia, statusMap);
  return missingDebiles.length === 0 && missingFuertes.length === 0;
}

/**
 * Indica si una materia regularizada puede rendir su examen final:
 * requiere que todas sus correlativas (débiles y fuertes) estén aprobadas.
 * @param {Object} materia
 * @param {Map<number, string>} statusMap
 * @returns {boolean}
 */
export function canTakeFinal(materia, statusMap) {
  for (const reqId of materia.debiles) {
    if ((statusMap.get(reqId) ?? ESTADOS.PENDIENTE) !== ESTADOS.APROBADA) {
      return false;
    }
  }
  for (const reqId of materia.fuertes) {
    if ((statusMap.get(reqId) ?? ESTADOS.PENDIENTE) !== ESTADOS.APROBADA) {
      return false;
    }
  }
  return true;
}

/**
 * Detecta materias marcadas como regularizadas o aprobadas cuyas correlativas
 * aún figuran como faltantes (advertencia informativa, no bloqueante).
 * @param {Array} materias
 * @param {Map<number, string>} statusMap
 */
export function getInconsistencies(materias, statusMap) {
  const issues = [];
  for (const m of materias) {
    const st = statusMap.get(m.id) ?? ESTADOS.PENDIENTE;
    if (st === ESTADOS.PENDIENTE) continue;
    const { missingDebiles, missingFuertes } = getMissingPrereqs(m, statusMap);
    if (missingDebiles.length > 0 || missingFuertes.length > 0) {
      issues.push({
        id: m.id,
        estado: st,
        missingDebiles,
        missingFuertes,
      });
    }
  }
  return issues;
}

/**
 * Construye el grafo de dependientes directos (materia -> materias que la requieren).
 * @param {Array} materias
 */
function buildAdjacency(materias) {
  const dependents = new Map();
  const strongDependents = new Map();
  for (const m of materias) {
    dependents.set(m.id, []);
    strongDependents.set(m.id, []);
  }
  for (const m of materias) {
    const allReqs = new Set([...m.debiles, ...m.fuertes]);
    for (const reqId of allReqs) {
      dependents.get(reqId)?.push(m.id);
    }
    for (const reqId of m.fuertes) {
      strongDependents.get(reqId)?.push(m.id);
    }
  }
  return { dependents, strongDependents };
}

/**
 * Calcula la profundidad hacia adelante (camino más largo en materias restantes)
 * y extrae la cadena crítica restante.
 * @param {Array} materias
 * @param {Map<number, string>} statusMap
 */
export function computeCriticalPath(materias, statusMap) {
  const { dependents } = buildAdjacency(materias);
  const byId = new Map(materias.map((m) => [m.id, m]));

  // Profundidad restante: si ya está aprobada vale 0.
  // Si está pendiente o regular, 1 + máx profundidad de sus dependientes no aprobados.
  const depth = new Map();
  const nextInChain = new Map();

  // Orden inverso por ID (el DAG es topológico por ID)
  const sortedDesc = [...materias].sort((a, b) => b.id - a.id);
  for (const m of sortedDesc) {
    const st = statusMap.get(m.id) ?? ESTADOS.PENDIENTE;
    if (st === ESTADOS.APROBADA) {
      depth.set(m.id, 0);
      continue;
    }

    let bestChildDepth = 0;
    let bestChildId = null;
    for (const depId of dependents.get(m.id) ?? []) {
      const d = depth.get(depId) ?? 0;
      if (d > bestChildDepth) {
        bestChildDepth = d;
        bestChildId = depId;
      }
    }

    // Peso 1 si aún debe cursarse (pendiente), 0.5 si solo resta el final (regular)
    const selfCost = st === ESTADOS.PENDIENTE ? 1 : 0.5;
    depth.set(m.id, selfCost + bestChildDepth);
    if (bestChildId !== null) {
      nextInChain.set(m.id, bestChildId);
    }
  }

  // Encontrar el inicio de la cadena crítica entre las materias no aprobadas
  let bestStartId = null;
  let maxDepth = 0;
  for (const m of materias) {
    const st = statusMap.get(m.id) ?? ESTADOS.PENDIENTE;
    if (st === ESTADOS.APROBADA) continue;
    const d = depth.get(m.id) ?? 0;
    if (d > maxDepth) {
      maxDepth = d;
      bestStartId = m.id;
    }
  }

  const criticalChain = [];
  let cursor = bestStartId;
  const visited = new Set();
  while (cursor !== null && !visited.has(cursor)) {
    visited.add(cursor);
    if ((statusMap.get(cursor) ?? ESTADOS.PENDIENTE) !== ESTADOS.APROBADA) {
      criticalChain.push(cursor);
    }
    cursor = nextInChain.get(cursor) ?? null;
  }

  // Contar dependientes transitivos no aprobados para desempates
  const transitiveCounts = new Map();
  for (const m of materias) {
    const seen = new Set();
    const stack = [...(dependents.get(m.id) ?? [])];
    while (stack.length > 0) {
      const cur = stack.pop();
      if (seen.has(cur)) continue;
      if ((statusMap.get(cur) ?? ESTADOS.PENDIENTE) !== ESTADOS.APROBADA) {
        seen.add(cur);
      }
      for (const nxt of dependents.get(cur) ?? []) {
        stack.push(nxt);
      }
    }
    transitiveCounts.set(m.id, seen.size);
  }

  return { depth, transitiveCounts, criticalChain, byId };
}

/**
 * Identifica las materias actualmente regularizadas que más destraban el plan.
 * @param {Array} materias
 * @param {Map<number, string>} statusMap
 */
export function getPriorityFinals(materias, statusMap) {
  const { strongDependents } = buildAdjacency(materias);
  const { depth, transitiveCounts } = computeCriticalPath(materias, statusMap);

  const regulars = materias.filter(
    (m) => (statusMap.get(m.id) ?? ESTADOS.PENDIENTE) === ESTADOS.REGULAR
  );

  return regulars
    .map((m) => {
      const unlocksDirect = (strongDependents.get(m.id) ?? []).filter(
        (depId) => (statusMap.get(depId) ?? ESTADOS.PENDIENTE) === ESTADOS.PENDIENTE
      );
      return {
        id: m.id,
        unlocksDirect,
        unlocksCount: transitiveCounts.get(m.id) ?? 0,
        criticalDepth: depth.get(m.id) ?? 0,
      };
    })
    .sort((a, b) => {
      if (b.unlocksDirect.length !== a.unlocksDirect.length) {
        return b.unlocksDirect.length - a.unlocksDirect.length;
      }
      if (b.criticalDepth !== a.criticalDepth) {
        return b.criticalDepth - a.criticalDepth;
      }
      if (b.unlocksCount !== a.unlocksCount) {
        return b.unlocksCount - a.unlocksCount;
      }
      return a.id - b.id;
    });
}

function advanceTerm(year, term) {
  return term === 1 ? { year, term: 2 } : { year: year + 1, term: 1 };
}

function formatTermLabel(year, term) {
  return `${term}° Cuatrimestre ${year}`;
}

function formatMonthLabel(year, term, soloFinales = false, postTerm2 = false) {
  if (soloFinales) {
    if (postTerm2) return `Diciembre ${year}`;
    return term === 1 ? `Febrero / Marzo ${year}` : `Julio / Agosto ${year}`;
  }
  return term === 1 ? `Junio ${year}` : `Noviembre ${year}`;
}

function getExamWindowLabel(year, term, postTerm2 = false) {
  if (postTerm2) return `Mesas Nov–Dic ${year} (Esp. + 2° Llamado)`;
  return term === 1
    ? `Mesas Feb–Mar ${year} (3° Llamado)`
    : `Mesas Jul–Ago ${year} (Esp. + 1° Llamado)`;
}

function getTermDates(year, term) {
  return term === 1 ? `Mar–Jun ${year}` : `Ago–Nov ${year}`;
}

/**
 * Calcula los parámetros de inicio de cursado y si aún resta el turno de
 * Mesas Nov–Dic del año actual según una fecha calendario.
 * @param {Date} [date]
 */
export function getStartParamsFromDate(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // 1..12
  const day = date.getDate();

  // 1 Ene – 14 Abr: todavía puede iniciar 1°C de este año
  if (month < 4 || (month === 4 && day <= 14)) {
    return { startYear: year, startTerm: 1, includePreStartDecTurn: false };
  }
  // 15 Abr – 31 Ago: próximo cuatrimestre es 2°C de este año
  if (month < 9) {
    return { startYear: year, startTerm: 2, includePreStartDecTurn: false };
  }
  // 1 Sep – 18 Dic: 2°C ya en curso/cerrado; quedan Mesas Nov–Dic y luego 1°C del año siguiente
  if (month < 12 || (month === 12 && day <= 18)) {
    return { startYear: year + 1, startTerm: 1, includePreStartDecTurn: true };
  }
  // 19 Dic – 31 Dic: ya cerraron las mesas de diciembre; inicia 1°C del año siguiente
  return { startYear: year + 1, startTerm: 1, includePreStartDecTurn: false };
}

function resolveExamTurn(turnKey, regularCandidates, limit, examPlan) {
  const available = regularCandidates.map((m) => m.id);
  const isCustom = Boolean(
    examPlan && Object.prototype.hasOwnProperty.call(examPlan, turnKey)
  );
  if (isCustom) {
    const selectedSet = new Set(Array.isArray(examPlan[turnKey]) ? examPlan[turnKey] : []);
    const chosen = regularCandidates.filter((m) => selectedSet.has(m.id));
    return { chosen, available, isCustom: true };
  }
  return {
    chosen: regularCandidates.slice(0, limit),
    available,
    isCustom: false,
  };
}

function matchesTermParity(materia, term, respectTermParity, flexibleTifPps) {
  if (!respectTermParity) return true;
  if (flexibleTifPps && FLEXIBLE_FINAL_SUBJECT_IDS.has(materia.id)) return true;
  const expectedTerm = materia.semestre % 2 === 1 ? 1 : 2;
  return expectedTerm === term;
}

/**
 * Simula cuatrimestre a cuatrimestre cuándo finalizará la cursada y cuándo se recibirá.
 * @param {Array} materias
 * @param {Map|Object} rawStatus
 * @param {Object} [options]
 */
export function simulateGraduation(materias, rawStatus, options = {}) {
  const {
    startYear = 2027,
    startTerm = 1,
    maxMateriasPerTerm = 6,
    maxFinalsPerTurn = null,
    clearFinalsBeforeStart = true,
    respectTermParity = true,
    flexibleTifPps = true,
    includeExtraordinaryTurns = false,
    includePreStartDecTurn = false,
    examPlan = {},
    strategy = 'critical',
  } = options;

  const statusMap = normalizeStatusMap(materias, rawStatus);
  const { strongDependents } = buildAdjacency(materias);
  const { depth, transitiveCounts, criticalChain } = computeCriticalPath(materias, statusMap);
  const priorityFinals = getPriorityFinals(materias, statusMap);

  const countByState = (state) =>
    materias.filter((m) => statusMap.get(m.id) === state).length;

  if (countByState(ESTADOS.APROBADA) === materias.length) {
    return {
      alreadyGraduated: true,
      blocked: false,
      blockedReason: null,
      terms: [],
      endOfCoursework: null,
      graduationDate: null,
      totalTermsToGraduate: 0,
      criticalChain: [],
      priorityFinals: [],
    };
  }

  const terms = [];
  let year = Number(startYear) || 2027;
  let term = Number(startTerm) === 2 ? 2 : 1;
  let blocked = false;
  let blockedReason = null;

  const sortFinalsByPriority = (candidates) =>
    candidates.sort((a, b) => {
      const aBlocks = (strongDependents.get(a.id) ?? []).filter(
        (id) => statusMap.get(id) === ESTADOS.PENDIENTE
      ).length;
      const bBlocks = (strongDependents.get(b.id) ?? []).filter(
        (id) => statusMap.get(id) === ESTADOS.PENDIENTE
      ).length;
      if (bBlocks !== aBlocks) return bBlocks - aBlocks;

      const dA = depth.get(a.id) ?? 0;
      const dB = depth.get(b.id) ?? 0;
      if (dB !== dA) return dB - dA;

      return a.id - b.id;
    });

  // Si hoy estamos entre Sep y mediados de Dic y el próximo cursado es 1°C del año siguiente,
  // incluir las Mesas Nov–Dic del año actual para las materias que ya están regulares hoy.
  if (includePreStartDecTurn && clearFinalsBeforeStart && term === 1) {
    const decYear = year - 1;
    const decTurnKey = `${decYear}-dic`;
    const allRegulars = materias.filter((m) => statusMap.get(m.id) === ESTADOS.REGULAR);
    const regularCandidates = sortFinalsByPriority(
      allRegulars.filter((m) => canTakeFinal(m, statusMap))
    );
    const blockedPrevFinals = allRegulars
      .filter((m) => !canTakeFinal(m, statusMap))
      .map((m) => m.id);

    const limit =
      maxFinalsPerTurn === null || maxFinalsPerTurn === undefined
        ? regularCandidates.length
        : Math.max(0, Number(maxFinalsPerTurn));

    const resolved = resolveExamTurn(decTurnKey, regularCandidates, limit, examPlan);
    const finalesPrevios = [];
    for (const m of resolved.chosen) {
      statusMap.set(m.id, ESTADOS.APROBADA);
      finalesPrevios.push(m.id);
    }

    if (resolved.available.length > 0 || blockedPrevFinals.length > 0) {
      terms.push({
        year: decYear,
        term: 2,
        isPreStartDec: true,
        label: `Mesas de fin de año ${decYear}`,
        termDates: getExamWindowLabel(decYear, 2, true),
        examWindowLabel: getExamWindowLabel(decYear, 2, true),
        prevTurnKey: decTurnKey,
        availablePrevFinals: resolved.available,
        blockedPrevFinals,
        isPrevCustom: resolved.isCustom,
        decTurnKey: null,
        availableDecFinals: [],
        blockedDecFinals: [],
        isDecCustom: false,
        finalesPrevios,
        finalesExtraordinarios: [],
        finalesDiciembre: [],
        cursado: [],
        soloFinales: true,
      });
    }
  }

  for (let step = 0; step < MAX_SIMULATION_TERMS; step += 1) {
    if (countByState(ESTADOS.APROBADA) === materias.length) {
      break;
    }

    const prevTurnKey = `${year}-${term === 1 ? 'feb' : 'jul'}`;
    const finalesPrevios = [];
    let availablePrevFinals = [];
    let blockedPrevFinals = [];
    let isPrevCustom = false;
    const shouldRunExamTurn = step > 0 || clearFinalsBeforeStart;

    if (shouldRunExamTurn) {
      const allRegulars = materias.filter((m) => statusMap.get(m.id) === ESTADOS.REGULAR);
      const regularCandidates = sortFinalsByPriority(
        allRegulars.filter((m) => canTakeFinal(m, statusMap))
      );
      blockedPrevFinals = allRegulars
        .filter((m) => !canTakeFinal(m, statusMap))
        .map((m) => m.id);

      const limit =
        maxFinalsPerTurn === null || maxFinalsPerTurn === undefined
          ? regularCandidates.length
          : Math.max(0, Number(maxFinalsPerTurn));

      const resolved = resolveExamTurn(prevTurnKey, regularCandidates, limit, examPlan);
      availablePrevFinals = resolved.available;
      isPrevCustom = resolved.isCustom;

      for (const m of resolved.chosen) {
        statusMap.set(m.id, ESTADOS.APROBADA);
        finalesPrevios.push(m.id);
      }
    }

    // Si ya se aprobaron todas en este turno de finales (sin cursar más)
    if (countByState(ESTADOS.APROBADA) === materias.length) {
      terms.push({
        year,
        term,
        label: `Turno previo al ${formatTermLabel(year, term)}`,
        termDates: getExamWindowLabel(year, term),
        examWindowLabel: getExamWindowLabel(year, term),
        prevTurnKey,
        availablePrevFinals,
        blockedPrevFinals,
        isPrevCustom,
        decTurnKey: null,
        availableDecFinals: [],
        blockedDecFinals: [],
        isDecCustom: false,
        finalesPrevios,
        finalesExtraordinarios: [],
        finalesDiciembre: [],
        cursado: [],
        soloFinales: true,
      });
      break;
    }

    // Buscar materias habilitadas para cursar este cuatrimestre
    const enrollable = materias.filter(
      (m) =>
        statusMap.get(m.id) === ESTADOS.PENDIENTE &&
        canEnroll(m, statusMap) &&
        matchesTermParity(m, term, respectTermParity, flexibleTifPps)
    );

    enrollable.sort((a, b) => {
      if (strategy === 'plan') {
        if (a.semestre !== b.semestre) return a.semestre - b.semestre;
        return a.id - b.id;
      }
      // Estrategia 'critical': priorizar mayor profundidad en el grafo
      const dA = depth.get(a.id) ?? 0;
      const dB = depth.get(b.id) ?? 0;
      if (dB !== dA) return dB - dA;

      const tA = transitiveCounts.get(a.id) ?? 0;
      const tB = transitiveCounts.get(b.id) ?? 0;
      if (tB !== tA) return tB - tA;

      return a.id - b.id;
    });

    const maxCourse = Math.max(1, Number(maxMateriasPerTerm) || 6);
    const chosen = enrollable.slice(0, maxCourse);
    const cursado = chosen.map((m) => m.id);

    for (const m of chosen) {
      statusMap.set(m.id, ESTADOS.REGULAR);
    }

    // Mesas extraordinarias (Abr/May en 1°C y Sep/Oct en 2°C):
    // Habilitadas para materias de 5° semestre en adelante o si cursa <= 2 materias.
    const finalesExtraordinarios = [];
    if (
      includeExtraordinaryTurns &&
      maxFinalsPerTurn !== null &&
      maxFinalsPerTurn !== undefined &&
      Number(maxFinalsPerTurn) > 0
    ) {
      const extraCandidates = sortFinalsByPriority(
        materias.filter(
          (m) =>
            statusMap.get(m.id) === ESTADOS.REGULAR &&
            canTakeFinal(m, statusMap) &&
            (m.semestre >= 5 || cursado.length <= 2)
        )
      );
      const extraLimit = Math.max(0, Number(maxFinalsPerTurn));
      for (const m of extraCandidates.slice(0, extraLimit)) {
        statusMap.set(m.id, ESTADOS.APROBADA);
        finalesExtraordinarios.push(m.id);
      }
    }

    // Mesas de fin de año (Mesa Especial Nov + 2° Llamado Dic) al finalizar el 2° Cuatrimestre
    const decTurnKey = term === 2 ? `${year}-dic` : null;
    const finalesDiciembre = [];
    let availableDecFinals = [];
    let blockedDecFinals = [];
    let isDecCustom = false;
    if (term === 2 && countByState(ESTADOS.APROBADA) < materias.length) {
      const allDecRegulars = materias.filter((m) => statusMap.get(m.id) === ESTADOS.REGULAR);
      const decCandidates = sortFinalsByPriority(
        allDecRegulars.filter((m) => canTakeFinal(m, statusMap))
      );
      blockedDecFinals = allDecRegulars
        .filter((m) => !canTakeFinal(m, statusMap))
        .map((m) => m.id);

      const decLimit =
        maxFinalsPerTurn === null || maxFinalsPerTurn === undefined
          ? decCandidates.length
          : Math.max(0, Number(maxFinalsPerTurn));
      const resolvedDec = resolveExamTurn(decTurnKey, decCandidates, decLimit, examPlan);
      availableDecFinals = resolvedDec.available;
      isDecCustom = resolvedDec.isCustom;
      for (const m of resolvedDec.chosen) {
        statusMap.set(m.id, ESTADOS.APROBADA);
        finalesDiciembre.push(m.id);
      }
    }

    const soloFinales =
      cursado.length === 0 &&
      (finalesPrevios.length > 0 ||
        finalesDiciembre.length > 0 ||
        availablePrevFinals.length > 0 ||
        availableDecFinals.length > 0);
    terms.push({
      year,
      term,
      label: soloFinales
        ? `Turno previo al ${formatTermLabel(year, term)}`
        : formatTermLabel(year, term),
      termDates: soloFinales ? getExamWindowLabel(year, term) : getTermDates(year, term),
      examWindowLabel: getExamWindowLabel(year, term),
      prevTurnKey,
      availablePrevFinals,
      blockedPrevFinals,
      isPrevCustom,
      decTurnKey,
      availableDecFinals,
      blockedDecFinals,
      isDecCustom,
      finalesPrevios,
      finalesExtraordinarios,
      finalesDiciembre,
      cursado,
      soloFinales,
    });

    if (countByState(ESTADOS.APROBADA) === materias.length) {
      break;
    }

    // Detectar bloqueo total (sin avances posibles)
    if (
      cursado.length === 0 &&
      finalesPrevios.length === 0 &&
      finalesExtraordinarios.length === 0 &&
      finalesDiciembre.length === 0
    ) {
      const pendingLeft = countByState(ESTADOS.PENDIENTE);
      const regularLeft = countByState(ESTADOS.REGULAR);
      if (pendingLeft > 0 && regularLeft > 0 && Number(maxFinalsPerTurn) === 0 && !isPrevCustom && !isDecCustom) {
        blocked = true;
        blockedReason =
          'El límite de finales por turno es 0 y hay materias pendientes que requieren finales aprobados.';
        break;
      }
      // Si el usuario saltó manualmente un turno, permitir avanzar; bloquear solo si hay 2 turnos automáticos seguidos sin avance o 4 seguidos vacíos.
      const isEmptyTerm = (t) =>
        t.cursado.length === 0 &&
        t.finalesPrevios.length === 0 &&
        (t.finalesExtraordinarios?.length ?? 0) === 0 &&
        (t.finalesDiciembre?.length ?? 0) === 0;
      const isCustomTerm = isPrevCustom || isDecCustom;
      if (!isCustomTerm && terms.length >= 2) {
        const prev = terms[terms.length - 2];
        if (!prev.isPrevCustom && !prev.isDecCustom && isEmptyTerm(prev)) {
          blocked = true;
          blockedReason =
            'No hay materias habilitadas para cursar ni finales disponibles para rendir.';
          break;
        }
      }
      if (terms.length >= 4 && terms.slice(-4).every(isEmptyTerm)) {
        blocked = true;
        blockedReason =
          'Hay 4 cuatrimestres seguidos sin avances. Seleccioná algún final para destrabar el plan.';
        break;
      }
    }

    const next = advanceTerm(year, term);
    year = next.year;
    term = next.term;
  }

  if (
    !blocked &&
    countByState(ESTADOS.APROBADA) < materias.length &&
    terms.length >= MAX_SIMULATION_TERMS
  ) {
    blocked = true;
    blockedReason = `Se alcanzó el límite de ${MAX_SIMULATION_TERMS} cuatrimestres simulados.`;
  }

  // Calcular fecha de fin de cursado y fecha estimada de recibida
  const courseworkTerms = terms.filter((t) => t.cursado.length > 0);
  const lastCourseTerm = courseworkTerms[courseworkTerms.length - 1] ?? null;
  const lastTerm = terms[terms.length - 1] ?? null;

  const endOfCoursework = lastCourseTerm
    ? {
        year: lastCourseTerm.year,
        term: lastCourseTerm.term,
        monthLabel: formatMonthLabel(lastCourseTerm.year, lastCourseTerm.term, false),
      }
    : null;

  let graduationDate = null;
  if (!blocked && lastTerm) {
    if (lastTerm.isPreStartDec) {
      graduationDate = {
        year: lastTerm.year,
        term: 2,
        monthLabel: formatMonthLabel(lastTerm.year, 2, true, true),
      };
    } else if (lastTerm.soloFinales) {
      const prevTerm = terms.length >= 2 ? terms[terms.length - 2] : null;
      const isImmediatePostTerm2 =
        prevTerm && !prevTerm.soloFinales && prevTerm.term === 2 && lastTerm.term === 1;
      if (isImmediatePostTerm2) {
        graduationDate = {
          year: prevTerm.year,
          term: 2,
          monthLabel: formatMonthLabel(prevTerm.year, 2, true, true),
        };
        lastTerm.label = `Mesas de fin de año ${prevTerm.year}`;
        lastTerm.termDates = getExamWindowLabel(prevTerm.year, 2, true);
        lastTerm.examWindowLabel = getExamWindowLabel(prevTerm.year, 2, true);
      } else {
        graduationDate = {
          year: lastTerm.year,
          term: lastTerm.term,
          monthLabel: formatMonthLabel(lastTerm.year, lastTerm.term, true, false),
        };
      }
    } else if (lastTerm.term === 1) {
      graduationDate = {
        year: lastTerm.year,
        term: 2,
        monthLabel: formatMonthLabel(lastTerm.year, 2, true, false),
      };
    } else {
      graduationDate = {
        year: lastTerm.year,
        term: 2,
        monthLabel: formatMonthLabel(lastTerm.year, 2, true, true),
      };
    }
  }

  return {
    alreadyGraduated: false,
    blocked,
    blockedReason,
    terms,
    endOfCoursework,
    graduationDate,
    totalTermsToGraduate: courseworkTerms.length,
    criticalChain,
    priorityFinals,
  };
}
