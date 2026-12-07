import { MATERIAS, PLAN_METADATA } from '../../data/plan-electromecanica.js';
import { ESTADOS } from '../../js/simulator.js';

export const EXAMPLE_PLAN = {
  metadata: { ...PLAN_METADATA },
  materias: MATERIAS,
};

export function exportProgressJson(plan, statuses, options) {
  const payload = {
    plan: plan.metadata.ordinance,
    career: plan.metadata.career,
    exportedAt: new Date().toISOString(),
    statuses: Object.fromEntries(statuses.entries()),
    options,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'progreso-recibida.json';
  a.click();
  URL.revokeObjectURL(url);
}

export function parseProgressJson(text, materias) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || !parsed.statuses) {
    throw new Error('El archivo no contiene un objeto "statuses" válido.');
  }
  const nextStatuses = new Map();
  for (const m of materias) {
    const val = parsed.statuses[m.id] ?? parsed.statuses[String(m.id)];
    nextStatuses.set(
      m.id,
      val === ESTADOS.REGULAR || val === ESTADOS.APROBADA ? val : ESTADOS.PENDIENTE
    );
  }
  return {
    statuses: nextStatuses,
    options: parsed.options && typeof parsed.options === 'object' ? parsed.options : null,
  };
}
