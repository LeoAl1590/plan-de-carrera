import { MATERIAS, PLAN_METADATA } from '../data/plan-electromecanica.js';
import {
  ESTADOS,
  canEnroll,
  getMissingPrereqs,
  getInconsistencies,
  simulateGraduation,
} from './simulator.js';

const STORAGE_STATES_KEY = 'sim_electromec_states_v1';
const STORAGE_OPTIONS_KEY = 'sim_electromec_options_v1';

const MATERIA_BY_ID = new Map(MATERIAS.map((m) => [m.id, m]));

const DEFAULT_OPTIONS = {
  startYear: 2027,
  startTerm: 1,
  maxMateriasPerTerm: 6,
  maxFinalsPerTurn: null,
  clearFinalsBeforeStart: true,
  respectTermParity: true,
  flexibleTifPps: true,
  strategy: 'critical',
};

const appState = {
  statuses: loadStatuses(),
  options: loadOptions(),
  searchQuery: '',
  activeFilter: 'todas',
  openYears: new Set([1, 2, 3, 4, 5]),
};

// ============================================================================
// Persistencia
// ============================================================================
function loadStatuses() {
  const map = new Map(MATERIAS.map((m) => [m.id, ESTADOS.PENDIENTE]));
  try {
    const raw = localStorage.getItem(STORAGE_STATES_KEY);
    if (!raw) return map;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const m of MATERIAS) {
        const val = parsed[m.id] ?? parsed[String(m.id)];
        if (val === ESTADOS.REGULAR || val === ESTADOS.APROBADA) {
          map.set(m.id, val);
        }
      }
    }
  } catch {
    /* Ignorar errores de almacenamiento */
  }
  return map;
}

function saveStatuses() {
  try {
    const obj = {};
    for (const [id, st] of appState.statuses.entries()) {
      if (st !== ESTADOS.PENDIENTE) {
        obj[id] = st;
      }
    }
    localStorage.setItem(STORAGE_STATES_KEY, JSON.stringify(obj));
  } catch {
    /* Ignorar errores de almacenamiento */
  }
}

function loadOptions() {
  try {
    const raw = localStorage.getItem(STORAGE_OPTIONS_KEY);
    if (!raw) return { ...DEFAULT_OPTIONS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_OPTIONS, ...parsed };
  } catch {
    return { ...DEFAULT_OPTIONS };
  }
}

function saveOptions() {
  try {
    localStorage.setItem(STORAGE_OPTIONS_KEY, JSON.stringify(appState.options));
  } catch {
    /* Ignorar errores de almacenamiento */
  }
}

// ============================================================================
// Tema claro / oscuro (Modern Web Guidance)
// ============================================================================
function getSystemScheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getRenderedScheme() {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const content = meta?.getAttribute('content') ?? 'light dark';
  if (content === 'dark' || content === 'light') return content;
  return getSystemScheme();
}

function applyThemeMeta(value) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', value ?? 'light dark');
  }
}

function initThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const current = getRenderedScheme();
    const target = current === 'dark' ? 'light' : 'dark';
    const system = getSystemScheme();

    try {
      if (target !== system) {
        localStorage.setItem('color-scheme', target);
        applyThemeMeta(target);
      } else {
        localStorage.removeItem('color-scheme');
        applyThemeMeta('light dark');
      }
    } catch {
      applyThemeMeta(target);
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') {
      applyThemeMeta(e.newValue ?? 'light dark');
    }
  });
}

// ============================================================================
// Utilidades DOM
// ============================================================================
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function normalizeText(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// ============================================================================
// Renderizado principal
// ============================================================================
function renderAll() {
  const sim = simulateGraduation(MATERIAS, appState.statuses, appState.options);
  const criticalSet = new Set(sim.criticalChain);

  renderSummary(sim);
  renderInconsistencies();
  renderSubjects(criticalSet);
  renderBottlenecks(sim.priorityFinals);
  renderCriticalChain(sim.criticalChain);
  renderTimeline(sim, criticalSet);
}

function renderSummary(sim) {
  const total = MATERIAS.length;
  let aprobadas = 0;
  let regulares = 0;
  for (const st of appState.statuses.values()) {
    if (st === ESTADOS.APROBADA) aprobadas += 1;
    else if (st === ESTADOS.REGULAR) regulares += 1;
  }
  const pendientes = total - aprobadas - regulares;

  const gradEl = document.getElementById('summary-graduation');
  const gradSubEl = document.getElementById('summary-graduation-sub');
  const cwEl = document.getElementById('summary-coursework');
  const termsCountEl = document.getElementById('summary-terms-count');

  if (sim.alreadyGraduated) {
    gradEl.textContent = '¡Ya te recibiste!';
    gradSubEl.textContent = 'Tenés las 47 materias aprobadas';
    cwEl.textContent = 'Completado';
    termsCountEl.textContent = '0 cuatrimestres restantes';
  } else if (sim.blocked) {
    gradEl.textContent = 'Simulación bloqueada';
    gradSubEl.textContent = sim.blockedReason ?? 'Revisá los parámetros de simulación';
    cwEl.textContent = '—';
    termsCountEl.textContent = 'No se pudo completar';
  } else {
    gradEl.textContent = sim.graduationDate?.monthLabel ?? '—';
    gradSubEl.textContent = 'Estimación incluyendo turno de finales';
    cwEl.textContent = sim.endOfCoursework?.monthLabel ?? 'Solo finales';
    const n = sim.totalTermsToGraduate;
    termsCountEl.textContent =
      n === 0
        ? 'Sin materias por cursar (solo finales)'
        : `${n} ${n === 1 ? 'cuatrimestre' : 'cuatrimestres'} de cursado`;
  }

  document.getElementById('summary-progress-text').textContent = `${aprobadas} / ${total}`;
  document.getElementById('summary-counts-detail').textContent =
    `${aprobadas} aprobadas · ${regulares} regulares · ${pendientes} pendientes`;

  const pb = document.getElementById('summary-progressbar');
  pb.setAttribute('aria-valuenow', String(aprobadas));
  document.getElementById('progress-approved').style.width = `${(aprobadas / total) * 100}%`;
  document.getElementById('progress-regular').style.width = `${(regulares / total) * 100}%`;
}

function renderInconsistencies() {
  const banner = document.getElementById('inconsistency-banner');
  const textEl = document.getElementById('inconsistency-text');
  const issues = getInconsistencies(MATERIAS, appState.statuses);

  if (issues.length === 0) {
    banner.hidden = true;
    return;
  }

  const names = issues
    .slice(0, 3)
    .map((i) => `${i.id}. ${MATERIA_BY_ID.get(i.id)?.nombre ?? ''}`)
    .join(', ');
  const extra = issues.length > 3 ? ` y ${issues.length - 3} más` : '';
  textEl.textContent = ` Marcaste ${names}${extra} sin tener todas sus correlativas cargadas.`;
  banner.hidden = false;
}

function renderSubjects(criticalSet) {
  const container = document.getElementById('subjects-container');
  container.replaceChildren();

  const q = normalizeText(appState.searchQuery.trim());
  const filter = appState.activeFilter;

  const years = [1, 2, 3, 4, 5];
  let totalVisible = 0;

  for (const year of years) {
    const allYearSubjects = MATERIAS.filter((m) => m.anio === year);
    const yearSubjects = allYearSubjects.filter((m) => {
      const st = appState.statuses.get(m.id) ?? ESTADOS.PENDIENTE;
      const ready = st === ESTADOS.PENDIENTE && canEnroll(m, appState.statuses);

      if (filter === 'habilitadas' && !ready) return false;
      if (filter === 'pendiente' && st !== ESTADOS.PENDIENTE) return false;
      if (filter === 'regular' && st !== ESTADOS.REGULAR) return false;
      if (filter === 'aprobada' && st !== ESTADOS.APROBADA) return false;

      if (q) {
        const hay = `${m.id} ${normalizeText(m.nombre)}`;
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (yearSubjects.length === 0) continue;
    totalVisible += yearSubjects.length;

    const approvedInYear = allYearSubjects.filter(
      (m) => appState.statuses.get(m.id) === ESTADOS.APROBADA
    ).length;

    const details = document.createElement('details');
    details.className = 'year-section';
    const isFiltering = Boolean(q) || filter !== 'todas';
    details.open = isFiltering || appState.openYears.has(year);
    details.addEventListener('toggle', () => {
      if (Boolean(appState.searchQuery.trim()) || appState.activeFilter !== 'todas') return;
      if (details.open) {
        appState.openYears.add(year);
      } else {
        appState.openYears.delete(year);
      }
    });

    const summary = el('summary', 'year-summary');
    summary.append(
      el('span', 'year-title', `${year}° Año`),
      el('span', 'year-progress', `${approvedInYear} / ${allYearSubjects.length} aprobadas`)
    );

    const yearToolbar = el('div', 'year-toolbar');
    const btnApproveYear = el('button', 'btn btn-xs btn-outline', 'Aprobar año');
    btnApproveYear.type = 'button';
    btnApproveYear.addEventListener('click', () => setYearState(year, ESTADOS.APROBADA));

    const btnClearYear = el('button', 'btn btn-xs btn-ghost', 'Limpiar año');
    btnClearYear.type = 'button';
    btnClearYear.addEventListener('click', () => setYearState(year, ESTADOS.PENDIENTE));

    yearToolbar.append(btnApproveYear, btnClearYear);

    const wrapper = el('div', 'table-wrapper');
    wrapper.setAttribute('tabindex', '0');
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', `Materias de ${year}° Año`);

    const table = document.createElement('table');
    const caption = el('caption', 'visually-hidden', `Actividades curriculares de ${year}° Año`);
    table.appendChild(caption);

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const colLabel of ['Materia', 'Correlativas', 'Estado']) {
      const th = el('th', '', colLabel);
      th.scope = 'col';
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');

    for (const m of yearSubjects) {
      const st = appState.statuses.get(m.id) ?? ESTADOS.PENDIENTE;
      const ready = st === ESTADOS.PENDIENTE && canEnroll(m, appState.statuses);
      const { missingDebiles, missingFuertes } = getMissingPrereqs(m, appState.statuses);

      const tr = document.createElement('tr');
      tr.className = `is-${st}`;

      const thName = el('th', 'subject-name-cell');
      thName.scope = 'row';
      const titleLine = document.createElement('div');
      titleLine.appendChild(el('span', 'subject-num', `#${m.id}`));
      titleLine.appendChild(el('span', 'subject-name-text', m.nombre));
      thName.appendChild(titleLine);

      const meta = el('div', 'subject-meta');
      meta.appendChild(document.createTextNode(`Sem. ${m.semestre}`));

      if (st === ESTADOS.PENDIENTE) {
        meta.appendChild(document.createTextNode(' · '));
        if (ready) {
          meta.appendChild(el('span', 'meta-ready', 'Habilitada'));
        } else {
          const faltan = missingDebiles.length + missingFuertes.length;
          meta.appendChild(
            document.createTextNode(`Faltan ${faltan} correlativa${faltan === 1 ? '' : 's'}`)
          );
        }
      }

      if (criticalSet.has(m.id) && st !== ESTADOS.APROBADA) {
        meta.appendChild(document.createTextNode(' · '));
        meta.appendChild(el('span', 'meta-critical', 'Camino crítico'));
      }
      thName.appendChild(meta);

      const tdPrereqs = el('td');
      const prereqList = el('div', 'prereq-list');
      if (m.debiles.length === 0 && m.fuertes.length === 0) {
        prereqList.appendChild(el('span', 'empty-note', 'Sin correlativas'));
      } else {
        appendPrereqSummary(prereqList, 'R', m.debiles, missingDebiles);
        appendPrereqSummary(prereqList, 'A', m.fuertes, missingFuertes);
      }
      tdPrereqs.appendChild(prereqList);

      const tdState = el('td');
      const seg = el('div', 'state-segmented');
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', `Estado de ${m.nombre}`);

      for (const [val, label] of [
        [ESTADOS.PENDIENTE, 'Pendiente'],
        [ESTADOS.REGULAR, 'Regular'],
        [ESTADOS.APROBADA, 'Aprobada'],
      ]) {
        const btn = el('button', 'state-btn', label);
        btn.type = 'button';
        btn.dataset.state = val;
        btn.setAttribute('aria-pressed', String(st === val));
        btn.addEventListener('click', () => {
          appState.statuses.set(m.id, val);
          saveStatuses();
          renderAll();
        });
        seg.appendChild(btn);
      }
      tdState.appendChild(seg);

      tr.append(thName, tdPrereqs, tdState);
      tbody.appendChild(tr);
    }

    table.appendChild(tbody);
    wrapper.appendChild(table);
    details.append(summary, yearToolbar, wrapper);
    container.appendChild(details);
  }

  if (totalVisible === 0) {
    container.appendChild(
      el('p', 'empty-note', 'No hay materias que coincidan con la búsqueda o el filtro actual.')
    );
  }
}

function appendPrereqSummary(container, prefix, ids, missingIds) {
  if (ids.length === 0) return;
  const missingSet = new Set(missingIds);

  // Si son muchas (como 1 a 37), mostrar rango compacto + cantidad faltante
  if (ids.length > 6) {
    const first = ids[0];
    const last = ids[ids.length - 1];
    const allMet = missingIds.length === 0;
    const label =
      prefix === 'R'
        ? `Reg: ${first}–${last}${allMet ? ' ✓' : ` (faltan ${missingIds.length})`}`
        : `Apr: ${first}–${last}${allMet ? ' ✓' : ` (faltan ${missingIds.length})`}`;
    const item = el('span', `prereq-item ${allMet ? 'is-met' : 'is-missing'}`, label);
    item.title = allMet
      ? 'Todas cumplidas'
      : `Faltan: ${missingIds.map((id) => `${id}. ${MATERIA_BY_ID.get(id)?.nombre ?? ''}`).join(', ')}`;
    container.appendChild(item);
    return;
  }

  for (const id of ids) {
    const isMissing = missingSet.has(id);
    const item = el(
      'span',
      `prereq-item ${isMissing ? 'is-missing' : 'is-met'}`,
      `${prefix}:${id}${isMissing ? '' : ' ✓'}`
    );
    const mat = MATERIA_BY_ID.get(id);
    item.title = `${prefix === 'R' ? 'Regular' : 'Aprobada'} requerida: ${id}. ${mat?.nombre ?? ''}`;
    container.appendChild(item);
  }
}

function renderBottlenecks(priorityFinals) {
  const container = document.getElementById('bottlenecks-list');
  const countEl = document.getElementById('bottlenecks-count');
  container.replaceChildren();
  if (countEl) countEl.textContent = String(priorityFinals.length);

  if (priorityFinals.length === 0) {
    container.appendChild(
      el('p', 'empty-note', 'No tenés materias regulares pendientes de final que bloqueen futuras cursadas.')
    );
    return;
  }

  for (const item of priorityFinals.slice(0, 5)) {
    const mat = MATERIA_BY_ID.get(item.id);
    const div = el('div', 'bottleneck-item');
    const title = el('strong', '', `${item.id}. ${mat?.nombre ?? ''}`);
    const detailText =
      item.unlocksDirect.length > 0
        ? `Habilita directo: ${item.unlocksDirect.map((id) => `${id}. ${MATERIA_BY_ID.get(id)?.nombre ?? ''}`).join(', ')}`
        : `Impacta en ${item.unlocksCount} materias restantes`;
    const sub = el('span', '', detailText);
    div.append(title, sub);
    container.appendChild(div);
  }
}

function renderCriticalChain(chain) {
  const list = document.getElementById('critical-chain-list');
  const countEl = document.getElementById('critical-count');
  list.replaceChildren();
  if (countEl) countEl.textContent = String(chain.length);

  if (chain.length === 0) {
    const li = el('li', '', 'No quedan materias en el camino crítico.');
    list.appendChild(li);
    return;
  }

  for (const id of chain) {
    const mat = MATERIA_BY_ID.get(id);
    const st = appState.statuses.get(id) ?? ESTADOS.PENDIENTE;
    const li = document.createElement('li');
    li.appendChild(document.createTextNode(`${id}. ${mat?.nombre ?? ''} `));
    const tag = el('span', '', `(${st === ESTADOS.REGULAR ? 'falta final' : `Sem ${mat?.semestre}`})`);
    li.appendChild(tag);
    list.appendChild(li);
  }
}

function renderTimeline(sim, criticalSet) {
  const container = document.getElementById('timeline-container');
  container.replaceChildren();

  if (sim.alreadyGraduated) {
    container.appendChild(el('p', 'empty-note', '¡Felicitaciones! Ya aprobaste todas las materias del plan.'));
    return;
  }

  if (sim.blocked) {
    container.appendChild(
      el('p', 'empty-note', sim.blockedReason ?? 'No se pudo generar un cronograma con los parámetros actuales.')
    );
    return;
  }

  if (sim.terms.length === 0) {
    container.appendChild(el('p', 'empty-note', 'No hay cuatrimestres proyectados.'));
    return;
  }

  for (const termObj of sim.terms) {
    if (termObj.finalesPrevios.length === 0 && termObj.cursado.length === 0) {
      continue;
    }

    const card = el('article', `timeline-card ${termObj.soloFinales ? 'is-finals-only' : ''}`);
    const header = el('div', 'timeline-card-header');
    header.appendChild(el('h3', '', termObj.label));

    const badgeText = termObj.soloFinales
      ? `${termObj.finalesPrevios.length} final${termObj.finalesPrevios.length === 1 ? '' : 'es'}`
      : `${termObj.cursado.length} a cursar`;
    header.appendChild(el('span', 'timeline-badge', badgeText));
    card.appendChild(header);

    if (termObj.finalesPrevios.length > 0) {
      const block = el('div', 'timeline-block');
      block.appendChild(el('div', 'timeline-block-title', 'Finales a rendir antes:'));
      const chips = el('div', 'timeline-chips');
      for (const id of termObj.finalesPrevios) {
        const mat = MATERIA_BY_ID.get(id);
        chips.appendChild(el('span', 'timeline-chip is-final', `${id}. ${mat?.nombre ?? ''}`));
      }
      block.appendChild(chips);
      card.appendChild(block);
    }

    if (termObj.cursado.length > 0) {
      const block = el('div', 'timeline-block');
      block.appendChild(el('div', 'timeline-block-title', 'Cursado del cuatrimestre:'));
      const chips = el('div', 'timeline-chips');
      for (const id of termObj.cursado) {
        const mat = MATERIA_BY_ID.get(id);
        const cls = criticalSet.has(id) ? 'timeline-chip is-critical' : 'timeline-chip';
        chips.appendChild(el('span', cls, `${id}. ${mat?.nombre ?? ''}`));
      }
      block.appendChild(chips);
      card.appendChild(block);
    }

    container.appendChild(card);
  }
}

// ============================================================================
// Acciones y eventos
// ============================================================================
function setYearState(year, targetState) {
  for (const m of MATERIAS) {
    if (m.anio === year) {
      appState.statuses.set(m.id, targetState);
    }
  }
  saveStatuses();
  renderAll();
}

function autofillPrerequisites() {
  let changed = true;
  while (changed) {
    changed = false;
    for (const m of MATERIAS) {
      const st = appState.statuses.get(m.id) ?? ESTADOS.PENDIENTE;
      if (st === ESTADOS.PENDIENTE) continue;

      for (const reqId of m.debiles) {
        const reqSt = appState.statuses.get(reqId) ?? ESTADOS.PENDIENTE;
        if (reqSt === ESTADOS.PENDIENTE) {
          appState.statuses.set(reqId, ESTADOS.REGULAR);
          changed = true;
        }
      }
      for (const reqId of m.fuertes) {
        const reqSt = appState.statuses.get(reqId) ?? ESTADOS.PENDIENTE;
        if (reqSt !== ESTADOS.APROBADA) {
          appState.statuses.set(reqId, ESTADOS.APROBADA);
          changed = true;
        }
      }
    }
  }
  saveStatuses();
  renderAll();
}

function bindEvents() {
  // Búsqueda
  document.getElementById('search-input').addEventListener('input', (e) => {
    appState.searchQuery = e.target.value;
    renderAll();
  });

  // Filtros
  for (const btn of document.querySelectorAll('.filter-pill')) {
    btn.addEventListener('click', () => {
      appState.activeFilter = btn.dataset.filter ?? 'todas';
      for (const b of document.querySelectorAll('.filter-pill')) {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      }
      renderAll();
    });
  }

  const headerMenu = document.getElementById('header-menu');
  const menuToggle = document.getElementById('menu-toggle');
  const closeHeaderMenu = () => {
    headerMenu?.hidePopover?.();
    headerMenu?.classList.remove('is-open');
  };

  if (headerMenu && menuToggle && !Object.hasOwn(HTMLElement.prototype, 'popover')) {
    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      headerMenu.classList.toggle('is-open');
    });
    document.addEventListener('click', (e) => {
      if (!headerMenu.contains(e.target) && e.target !== menuToggle) {
        headerMenu.classList.remove('is-open');
      }
    });
  }

  // Auto-completar correlativas
  document.getElementById('autofill-btn').addEventListener('click', autofillPrerequisites);

  // Reiniciar
  document.getElementById('reset-btn').addEventListener('click', () => {
    closeHeaderMenu();
    if (!window.confirm('¿Querés reiniciar todas las materias a Pendiente?')) return;
    for (const m of MATERIAS) {
      appState.statuses.set(m.id, ESTADOS.PENDIENTE);
    }
    saveStatuses();
    renderAll();
  });

  // Exportar JSON
  document.getElementById('export-btn').addEventListener('click', () => {
    closeHeaderMenu();
    const payload = {
      plan: PLAN_METADATA.ordinance,
      career: PLAN_METADATA.career,
      exportedAt: new Date().toISOString(),
      statuses: Object.fromEntries(appState.statuses.entries()),
      options: appState.options,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'avance-electromecanica-unsj.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  // Importar JSON
  document.getElementById('import-input').addEventListener('change', async (e) => {
    closeHeaderMenu();
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed?.statuses && typeof parsed.statuses === 'object') {
        for (const m of MATERIAS) {
          const val = parsed.statuses[m.id] ?? parsed.statuses[String(m.id)];
          appState.statuses.set(
            m.id,
            val === ESTADOS.REGULAR || val === ESTADOS.APROBADA ? val : ESTADOS.PENDIENTE
          );
        }
        saveStatuses();
      }
      if (parsed?.options && typeof parsed.options === 'object') {
        appState.options = { ...DEFAULT_OPTIONS, ...parsed.options };
        saveOptions();
        syncFormFromOptions();
      }
      renderAll();
    } catch {
      alert('No se pudo leer el archivo JSON. Verificá que sea un archivo exportado válido.');
    } finally {
      e.target.value = '';
    }
  });

  // Imprimir
  document.getElementById('print-btn').addEventListener('click', () => {
    closeHeaderMenu();
    window.print();
  });

  // Configuración del simulador
  const form = document.getElementById('sim-config-form');
  form.addEventListener('input', readOptionsFromForm);
  form.addEventListener('change', readOptionsFromForm);
}

function syncFormFromOptions() {
  const o = appState.options;
  document.getElementById('start-year').value = String(o.startYear);
  document.getElementById('start-term').value = String(o.startTerm);
  document.getElementById('max-materias').value = String(o.maxMateriasPerTerm);
  document.getElementById('max-finals').value =
    o.maxFinalsPerTurn === null ? 'unlimited' : String(o.maxFinalsPerTurn);
  document.getElementById('strategy').value = o.strategy;
  document.getElementById('respect-parity').checked = Boolean(o.respectTermParity);
  document.getElementById('flexible-tif').checked = Boolean(o.flexibleTifPps);
  document.getElementById('clear-finals-start').checked = Boolean(o.clearFinalsBeforeStart);
}

function readOptionsFromForm() {
  const maxFinalsRaw = document.getElementById('max-finals').value;
  appState.options = {
    startYear: Number(document.getElementById('start-year').value) || 2027,
    startTerm: Number(document.getElementById('start-term').value) === 2 ? 2 : 1,
    maxMateriasPerTerm: Math.max(1, Number(document.getElementById('max-materias').value) || 6),
    maxFinalsPerTurn: maxFinalsRaw === 'unlimited' ? null : Number(maxFinalsRaw),
    strategy: document.getElementById('strategy').value === 'plan' ? 'plan' : 'critical',
    respectTermParity: document.getElementById('respect-parity').checked,
    flexibleTifPps: document.getElementById('flexible-tif').checked,
    clearFinalsBeforeStart: document.getElementById('clear-finals-start').checked,
  };
  saveOptions();
  renderAll();
}

// ============================================================================
// Inicialización
// ============================================================================
initThemeToggle();
syncFormFromOptions();
bindEvents();
renderAll();
