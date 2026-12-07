import test from 'node:test';
import assert from 'node:assert/strict';
import { MATERIAS, PLAN_METADATA } from '../data/plan-electromecanica.js';
import {
  ESTADOS,
  canEnroll,
  getPriorityFinals,
  getStartParamsFromDate,
  simulateGraduation,
} from '../js/simulator.js';

test('El plan contiene exactamente 47 materias contiguas y es un DAG acíclico', () => {
  assert.equal(MATERIAS.length, 47);
  assert.equal(PLAN_METADATA.totalSubjects, 47);

  for (let i = 0; i < MATERIAS.length; i += 1) {
    const m = MATERIAS[i];
    assert.equal(m.id, i + 1);
    for (const req of [...m.debiles, ...m.fuertes]) {
      assert.ok(req < m.id, `Materia ${m.id} tiene correlativa ${req} >= ${m.id}`);
    }
  }
});

test('Verificación puntual de filas clave del cuadro de correlativas', () => {
  const byId = new Map(MATERIAS.map((m) => [m.id, m]));

  assert.deepEqual(byId.get(15).debiles, [9, 10]);
  assert.deepEqual(byId.get(15).fuertes, [1, 2, 3, 6]);

  assert.deepEqual(byId.get(21).debiles, []);
  assert.deepEqual(byId.get(21).fuertes, [1, 3, 5, 6, 12]);

  assert.deepEqual(byId.get(22).debiles, []);
  assert.deepEqual(byId.get(22).fuertes, [1, 3, 6, 9]);

  assert.deepEqual(byId.get(23).debiles, [18]);
  assert.deepEqual(byId.get(23).fuertes, []);

  assert.deepEqual(byId.get(29).debiles, [24, 25, 26]);
  assert.equal(byId.get(29).fuertes.length, 18);

  assert.deepEqual(byId.get(35).debiles, [24, 25, 30]);
  assert.deepEqual(byId.get(35).fuertes, [15, 25]);

  assert.deepEqual(byId.get(37).debiles, []);
  assert.deepEqual(byId.get(37).fuertes, [23]);

  assert.equal(byId.get(43).debiles.length, 37);
  assert.equal(byId.get(44).debiles.length, 37);
  assert.deepEqual(byId.get(45).fuertes, [29]);

  assert.equal(byId.get(46).debiles.length, 45);
  assert.equal(byId.get(46).fuertes.length, 42);

  assert.equal(byId.get(47).debiles.length, 39);
  assert.equal(byId.get(47).fuertes.length, 28);
});

test('Estudiante desde cero con ritmo al día y 6 materias/cuatri termina en 10 cuatrimestres', () => {
  const sim = simulateGraduation(MATERIAS, {}, {
    startYear: 2027,
    startTerm: 1,
    maxMateriasPerTerm: 6,
    maxFinalsPerTurn: null,
    respectTermParity: true,
    flexibleTifPps: true,
  });

  assert.equal(sim.alreadyGraduated, false);
  assert.equal(sim.blocked, false);
  assert.equal(sim.totalTermsToGraduate, 10);
  assert.equal(sim.endOfCoursework.year, 2031);
  assert.equal(sim.endOfCoursework.term, 2);
});

test('Todas las materias aprobadas devuelve alreadyGraduated: true', () => {
  const allApproved = {};
  for (const m of MATERIAS) {
    allApproved[m.id] = ESTADOS.APROBADA;
  }
  const sim = simulateGraduation(MATERIAS, allApproved);
  assert.equal(sim.alreadyGraduated, true);
  assert.equal(sim.terms.length, 0);
});

test('Cuello de botella: 15 Termodinámica regular bloquea 25 Mecánica de los Fluidos', () => {
  const status = new Map();
  for (const m of MATERIAS) {
    if (m.id <= 18) {
      status.set(m.id, m.id === 15 ? ESTADOS.REGULAR : ESTADOS.APROBADA);
    } else {
      status.set(m.id, ESTADOS.PENDIENTE);
    }
  }

  const m25 = MATERIAS.find((m) => m.id === 25);
  assert.equal(canEnroll(m25, status), false);

  const prios = getPriorityFinals(MATERIAS, status);
  assert.equal(prios[0].id, 15);
  assert.ok(prios[0].unlocksDirect.includes(25));
});

test('Limitar finales por turno a 1 extiende la fecha de recibida respecto a sin límite', () => {
  const unlimited = simulateGraduation(MATERIAS, {}, {
    maxMateriasPerTerm: 6,
    maxFinalsPerTurn: null,
  });
  const limited = simulateGraduation(MATERIAS, {}, {
    maxMateriasPerTerm: 6,
    maxFinalsPerTurn: 1,
  });

  assert.equal(limited.blocked, false);
  assert.ok(limited.terms.length > unlimited.terms.length);
});

test('El límite maxMateriasPerTerm=3 respeta el tope en cada cuatrimestre', () => {
  const sim = simulateGraduation(MATERIAS, {}, {
    maxMateriasPerTerm: 3,
    maxFinalsPerTurn: null,
  });

  assert.equal(sim.blocked, false);
  for (const t of sim.terms) {
    assert.ok(t.cursado.length <= 3, `Cuatrimestre ${t.label} excedió 3 materias`);
  }
});

test('Al terminar el 2°C 2031 con finales al día se recibe en Diciembre 2031 (mesas Nov-Dic FI UNSJ)', () => {
  const sim = simulateGraduation(MATERIAS, {}, {
    startYear: 2027,
    startTerm: 1,
    maxMateriasPerTerm: 6,
    maxFinalsPerTurn: null,
    respectTermParity: true,
    flexibleTifPps: true,
  });

  assert.equal(sim.endOfCoursework.monthLabel, 'Noviembre 2031');
  assert.equal(sim.graduationDate.monthLabel, 'Diciembre 2031');
});

test('Habilitar mesas extraordinarias acelera o mantiene la recibida con límite de 1 final por turno', () => {
  const status = new Map();
  for (const m of MATERIAS) {
    if (m.id <= 35) status.set(m.id, ESTADOS.APROBADA);
    else if (m.id <= 42) status.set(m.id, ESTADOS.REGULAR);
    else status.set(m.id, ESTADOS.PENDIENTE);
  }

  const withoutExtra = simulateGraduation(MATERIAS, status, {
    maxFinalsPerTurn: 1,
    includeExtraordinaryTurns: false,
  });
  const withExtra = simulateGraduation(MATERIAS, status, {
    maxFinalsPerTurn: 1,
    includeExtraordinaryTurns: true,
  });

  assert.equal(withoutExtra.blocked, false);
  assert.equal(withExtra.blocked, false);
  assert.ok(withExtra.terms.length <= withoutExtra.terms.length);
});

test('Cada 2° Cuatrimestre incluye el turno Mesas Nov-Dic (finalesDiciembre)', () => {
  const sim = simulateGraduation(MATERIAS, {}, {
    startYear: 2026,
    startTerm: 1,
    maxMateriasPerTerm: 6,
    maxFinalsPerTurn: null,
  });

  const secondTerm2026 = sim.terms.find((t) => t.year === 2026 && t.term === 2);
  assert.ok(secondTerm2026);
  assert.ok(secondTerm2026.finalesDiciembre.length > 0);
});

test('examPlan permite elegir un subconjunto de finales en una mesa y posponer el resto', () => {
  const status = new Map();
  for (const m of MATERIAS) {
    if (m.id <= 44) status.set(m.id, ESTADOS.APROBADA);
    else status.set(m.id, ESTADOS.REGULAR);
  }

  const sim = simulateGraduation(MATERIAS, status, {
    startYear: 2026,
    startTerm: 1,
    examPlan: {
      '2026-feb': [45],
    },
  });

  assert.equal(sim.blocked, false);
  assert.deepEqual(sim.terms[0].finalesPrevios, [45]);
  assert.ok(sim.terms[1].finalesPrevios.includes(46));
  assert.ok(sim.terms[1].finalesPrevios.includes(47));
});

test('examPlan con lista vacía [] saltea esa mesa sin bloquear y pasa los finales a la siguiente', () => {
  const status = new Map();
  for (const m of MATERIAS) {
    if (m.id <= 45) status.set(m.id, ESTADOS.APROBADA);
    else status.set(m.id, ESTADOS.REGULAR);
  }

  const sim = simulateGraduation(MATERIAS, status, {
    startYear: 2026,
    startTerm: 1,
    examPlan: {
      '2026-feb': [],
    },
  });

  assert.equal(sim.blocked, false);
  assert.deepEqual(sim.terms[0].finalesPrevios, []);
  assert.deepEqual(sim.terms[0].availablePrevFinals, [46, 47]);
  assert.deepEqual(sim.terms[1].finalesPrevios, [46, 47]);
  assert.equal(sim.graduationDate.monthLabel, 'Julio / Agosto 2026');
});

test('No habilita rendir final de materia regular si sus correlativas previas aún no están aprobadas', () => {
  // #16 Electrotecnia I (REGULAR) es correlativa débil de #20 Materiales Eléctricos (REGULAR)
  // Para rendir el final de #20 primero debe aprobarse el final de #16.
  const status = new Map();
  for (const m of MATERIAS) {
    if (m.id <= 15 || m.id === 17 || m.id === 18) status.set(m.id, ESTADOS.APROBADA);
    else if (m.id === 16 || m.id === 20) status.set(m.id, ESTADOS.REGULAR);
    else status.set(m.id, ESTADOS.PENDIENTE);
  }

  const sim = simulateGraduation(MATERIAS, status, {
    startYear: 2026,
    startTerm: 1,
    examPlan: {
      '2026-feb': [16],
    },
  });

  assert.equal(sim.terms[0].availablePrevFinals.includes(16), true);
  assert.equal(sim.terms[0].availablePrevFinals.includes(20), false);
  assert.equal(sim.terms[0].blockedPrevFinals.includes(20), true);
  // Recién en la siguiente mesa (#16 ya aprobada) aparece #20 disponible
  assert.equal(sim.terms[1].availablePrevFinals.includes(20), true);
});

test('getStartParamsFromDate mapea el 7 de diciembre de 2026 a inicio 1°C 2027 con Mesas Nov-Dic 2026', () => {
  const params = getStartParamsFromDate(new Date(2026, 11, 7));
  assert.deepEqual(params, {
    startYear: 2027,
    startTerm: 1,
    includePreStartDecTurn: true,
  });
});

test('Con fecha de hoy en diciembre incluye Mesas Nov-Dic 2026 para regulares y arranca cursado en 1°C 2027', () => {
  // #1..#13 aprobadas, #15 regular (2°C), #14 pendiente (2°C)
  const status = new Map();
  for (const m of MATERIAS) {
    if (m.id <= 13) status.set(m.id, ESTADOS.APROBADA);
    else if (m.id === 15) status.set(m.id, ESTADOS.REGULAR);
    else status.set(m.id, ESTADOS.PENDIENTE);
  }

  const sim = simulateGraduation(MATERIAS, status, {
    startYear: 2027,
    startTerm: 1,
    includePreStartDecTurn: true,
  });

  // Primer turno: Mesas Nov-Dic 2026 con #15 disponible (y sin #14 porque no se cursó 2°C 2026)
  assert.equal(sim.terms[0].isPreStartDec, true);
  assert.equal(sim.terms[0].prevTurnKey, '2026-dic');
  assert.deepEqual(sim.terms[0].availablePrevFinals, [15]);

  // Primer cursado: 1° Cuatrimestre 2027
  const firstCourseTerm = sim.terms.find((t) => t.cursado.length > 0);
  assert.equal(firstCourseTerm.year, 2027);
  assert.equal(firstCourseTerm.term, 1);
});
