/**
 * Plan de estudios y correlatividades de Ingeniería Electromecánica
 * Facultad de Ingeniería - Universidad Nacional de San Juan (UNSJ)
 * Ordenanza N° 4/2024-CD
 */

/**
 * Genera un arreglo de enteros inclusivo [start..end].
 * @param {number} start
 * @param {number} end
 * @returns {number[]}
 */
function range(start, end) {
  const result = [];
  for (let i = start; i <= end; i += 1) {
    result.push(i);
  }
  return result;
}

export const PLAN_METADATA = {
  career: 'Ingeniería Electromecánica',
  faculty: 'Facultad de Ingeniería - UNSJ',
  ordinance: 'Ordenanza N° 4/2024-CD',
  totalSubjects: 47,
};

/**
 * @typedef {Object} Materia
 * @property {number} id
 * @property {number} anio
 * @property {number} semestre
 * @property {string} nombre
 * @property {number[]} debiles - IDs requeridos como regularizadas (o aprobadas)
 * @property {number[]} fuertes - IDs requeridos como aprobadas
 */

/** @type {Materia[]} */
export const MATERIAS = [
  // Año 1 - Semestre 1
  { id: 1, anio: 1, semestre: 1, nombre: 'Cálculo I', debiles: [], fuertes: [] },
  { id: 2, anio: 1, semestre: 1, nombre: 'Química', debiles: [], fuertes: [] },
  { id: 3, anio: 1, semestre: 1, nombre: 'Álgebra y Geometría Analítica', debiles: [], fuertes: [] },
  { id: 4, anio: 1, semestre: 1, nombre: 'Formación Profesional', debiles: [], fuertes: [] },

  // Año 1 - Semestre 2
  { id: 5, anio: 1, semestre: 2, nombre: 'Sistemas de Representación Gráfica', debiles: [], fuertes: [] },
  { id: 6, anio: 1, semestre: 2, nombre: 'Física I', debiles: [1], fuertes: [] },
  { id: 7, anio: 1, semestre: 2, nombre: 'Computación', debiles: [], fuertes: [] },
  { id: 8, anio: 1, semestre: 2, nombre: 'Inglés I', debiles: [], fuertes: [] },

  // Año 2 - Semestre 3
  { id: 9, anio: 2, semestre: 3, nombre: 'Física II', debiles: [6], fuertes: [] },
  { id: 10, anio: 2, semestre: 3, nombre: 'Cálculo II', debiles: [1, 3], fuertes: [] },
  { id: 11, anio: 2, semestre: 3, nombre: 'Estadística', debiles: [1, 3], fuertes: [] },
  { id: 12, anio: 2, semestre: 3, nombre: 'Mecánica de Materiales', debiles: [1, 3, 6], fuertes: [] },
  { id: 13, anio: 2, semestre: 3, nombre: 'Inglés II', debiles: [8], fuertes: [] },

  // Año 2 - Semestre 4
  { id: 14, anio: 2, semestre: 4, nombre: 'Matemática Aplicada', debiles: [10], fuertes: [] },
  { id: 15, anio: 2, semestre: 4, nombre: 'Termodinámica', debiles: [9, 10], fuertes: [1, 2, 3, 6] },
  { id: 16, anio: 2, semestre: 4, nombre: 'Electrotecnia I', debiles: [9, 10], fuertes: [1, 3, 6] },
  { id: 17, anio: 2, semestre: 4, nombre: 'Métodos Numéricos', debiles: [10], fuertes: [1, 3] },
  { id: 18, anio: 2, semestre: 4, nombre: 'Economía', debiles: [10], fuertes: [] },

  // Año 3 - Semestre 5
  { id: 19, anio: 3, semestre: 5, nombre: 'Materiales Mecánicos', debiles: [12], fuertes: [1, 2, 3, 6] },
  { id: 20, anio: 3, semestre: 5, nombre: 'Materiales Eléctricos', debiles: [16], fuertes: [1, 2, 3, 6, 9] },
  { id: 21, anio: 3, semestre: 5, nombre: 'Mecánica Racional y Mecanismos', debiles: [], fuertes: [1, 3, 5, 6, 12] },
  { id: 22, anio: 3, semestre: 5, nombre: 'Electrotecnia II', debiles: [], fuertes: [1, 3, 6, 9] },
  { id: 23, anio: 3, semestre: 5, nombre: 'Gestión de Empresas', debiles: [18], fuertes: [] },

  // Año 3 - Semestre 6
  { id: 24, anio: 3, semestre: 6, nombre: 'Elementos de Máquinas', debiles: [19], fuertes: [1, 3, 5, 6, 12] },
  { id: 25, anio: 3, semestre: 6, nombre: 'Mecánica de los Fluidos', debiles: [14], fuertes: [1, 3, 6, 15] },
  { id: 26, anio: 3, semestre: 6, nombre: 'Mediciones Eléctricas y Metrología de Control', debiles: [20, 22], fuertes: [1, 3, 6, 9] },
  { id: 27, anio: 3, semestre: 6, nombre: 'Máquinas Eléctricas', debiles: [20, 22], fuertes: [1, 3, 6, 9] },
  { id: 28, anio: 3, semestre: 6, nombre: 'Electrónica y Control Industrial', debiles: [20, 22], fuertes: [1, 3, 6, 9, 14] },

  // Año 4 - Semestre 7
  { id: 29, anio: 4, semestre: 7, nombre: 'Proyecto Integrador', debiles: [24, 25, 26], fuertes: range(1, 18) },
  { id: 30, anio: 4, semestre: 7, nombre: 'Transferencia del Calor', debiles: [25], fuertes: [15] },
  { id: 31, anio: 4, semestre: 7, nombre: 'Sistemas de Automización Industrial', debiles: [26, 27, 28], fuertes: [22] },
  { id: 32, anio: 4, semestre: 7, nombre: 'Tecnología Mecánica', debiles: [19], fuertes: [1, 3, 6, 12] },
  { id: 33, anio: 4, semestre: 7, nombre: 'Organización Industrial', debiles: [23], fuertes: [18] },
  { id: 34, anio: 4, semestre: 7, nombre: 'Máquinas Hidráulicas', debiles: [25], fuertes: [1, 3, 6, 12] },

  // Año 4 - Semestre 8
  { id: 35, anio: 4, semestre: 8, nombre: 'Máquinas Térmicas', debiles: [24, 25, 30], fuertes: [15, 25] },
  { id: 36, anio: 4, semestre: 8, nombre: 'Introducción a la Formulación y Evaluación de Proyectos de Inversión', debiles: [33], fuertes: [23] },
  { id: 37, anio: 4, semestre: 8, nombre: 'Gestión Ambiental', debiles: [], fuertes: [23] },
  { id: 38, anio: 4, semestre: 8, nombre: 'Sistemas de Suministro de Energía', debiles: [34], fuertes: [25, 26, 27] },
  { id: 39, anio: 4, semestre: 8, nombre: 'Instalaciones Industriales', debiles: [30, 32], fuertes: [15, 25] },

  // Año 5 - Semestre 9
  { id: 40, anio: 5, semestre: 9, nombre: 'Análisis del Funcionamiento de Sistemas de Potencia', debiles: [38], fuertes: [26, 27, 28] },
  { id: 41, anio: 5, semestre: 9, nombre: 'Energías Renovables y Sistemas de Almacenamiento', debiles: [38], fuertes: [26, 27, 28] },
  { id: 42, anio: 5, semestre: 9, nombre: 'Instalaciones Eléctricas', debiles: [26, 27, 28, 31], fuertes: [20, 22] },
  { id: 43, anio: 5, semestre: 9, nombre: 'Gestión de Mantenimiento Industrial', debiles: range(1, 37), fuertes: [] },
  { id: 44, anio: 5, semestre: 9, nombre: 'Higiene y Seguridad del Trabajo', debiles: range(1, 37), fuertes: [] },
  { id: 45, anio: 5, semestre: 9, nombre: 'Análisis de Datos para Ingenieros', debiles: [], fuertes: [29] },

  // Año 5 - Semestre 10
  { id: 46, anio: 5, semestre: 10, nombre: 'Trabajo Integrador Final', debiles: range(1, 45), fuertes: range(1, 42) },
  { id: 47, anio: 5, semestre: 10, nombre: 'Práctica Profesional Supervisada', debiles: range(1, 39), fuertes: range(1, 28) },
];
