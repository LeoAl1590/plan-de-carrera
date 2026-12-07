import {
  ESTADOS,
  canEnroll,
  computeCriticalPath,
  getPriorityFinals,
} from '../../js/simulator.js';

export function buildGraphIndex(materias) {
  const byId = new Map();
  const prereqsById = new Map();
  const dependentsById = new Map();

  for (const m of materias) {
    byId.set(m.id, m);
    prereqsById.set(m.id, new Set([...m.debiles, ...m.fuertes]));
    dependentsById.set(m.id, new Set());
  }

  for (const m of materias) {
    for (const reqId of prereqsById.get(m.id)) {
      dependentsById.get(reqId)?.add(m.id);
    }
  }

  return { byId, prereqsById, dependentsById };
}

export function getNextCycleState(currentState) {
  if (currentState === ESTADOS.PENDIENTE) return ESTADOS.REGULAR;
  if (currentState === ESTADOS.REGULAR) return ESTADOS.APROBADA;
  return ESTADOS.PENDIENTE;
}

export function getTopBottleneckSubject(materias, statusMap) {
  const { depth, transitiveCounts } = computeCriticalPath(materias, statusMap);
  const { dependentsById } = buildGraphIndex(materias);

  const enabledPending = materias.filter((m) => {
    const st = statusMap.get(m.id) ?? ESTADOS.PENDIENTE;
    return st === ESTADOS.PENDIENTE && canEnroll(m, statusMap);
  });

  if (enabledPending.length > 0) {
    const sorted = [...enabledPending].sort((a, b) => {
      const countDiff = (transitiveCounts.get(b.id) ?? 0) - (transitiveCounts.get(a.id) ?? 0);
      if (countDiff !== 0) return countDiff;
      const depthDiff = (depth.get(b.id) ?? 0) - (depth.get(a.id) ?? 0);
      if (depthDiff !== 0) return depthDiff;
      return a.id - b.id;
    });

    const best = sorted[0];
    return {
      materia: best,
      unlocksCount: transitiveCounts.get(best.id) ?? 0,
      directUnlocks: dependentsById.get(best.id)?.size ?? 0,
      isFinalOnly: false,
    };
  }

  const priorityFinals = getPriorityFinals(materias, statusMap);
  if (priorityFinals.length > 0) {
    const top = priorityFinals[0];
    const mat = materias.find((m) => m.id === top.id);
    if (mat) {
      return {
        materia: mat,
        unlocksCount: top.unlocksCount,
        directUnlocks: top.unlocksDirect.length,
        isFinalOnly: true,
      };
    }
  }

  return null;
}
