# Planificador de Recibida

Aplicación web interactiva para seguir el avance académico, visualizar correlatividades y simular la fecha estimada de graduación de la carrera **Ingeniería Electromecánica** (Facultad de Ingeniería - Universidad Nacional de San Juan, Ordenanza N° 4/2024-CD, 47 materias).

## Funcionalidades principales

- **Seguimiento por materia:** Cambiá el estado de cada materia entre **Pendiente**, **Regular** y **Aprobada** con un clic, o aprobá un año completo desde la grilla.
- **Cuatro vistas integradas:**
  - **Grilla de materias:** Organización por año y cuatrimestre con resaltado de correlatividades y estado de cursado.
  - **Mapa de dependencias:** Visualización de relaciones (correlativas débiles y fuertes) entre materias.
  - **Línea de tiempo:** Simulación cuatrimestre a cuatrimestre de las materias a cursar hasta completar el plan.
  - **Mesas de examen:** Planificación de finales por turno con posibilidad de personalizar qué materias rendir en cada mesa.
- **Motor de simulación configurable:**
  - Fecha de inicio automática según el día actual o selección manual de año y cuatrimestre.
  - Tope configurable de materias por cuatrimestre y de finales por turno.
  - Soporte para turnos extraordinarios, respeto de paridad de cuatrimestres, flexibilidad para TIF/PPS y estrategias de priorización.
- **Análisis de cuello de botella y camino crítico:** Identificación automática de la cadena crítica y de la materia que más bloquea el avance.
- **Persistencia y portabilidad:** Guardado automático en `localStorage` y soporte para exportar e importar el progreso y la configuración en formato JSON.

## Tecnologías

- **React 19** y **Vite 6**
- **Tailwind CSS 4**
- **Lucide React**
- **Node.js test runner** (`node --test`) para las pruebas del simulador

## Requisitos e instalación local

Se recomienda **Node.js 22+** y **npm**.

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev
```

### Scripts disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Levanta el entorno de desarrollo con Vite. |
| `npm run build` | Genera el compilado de producción en `dist/`. |
| `npm run preview` | Previsualiza localmente el build de producción. |
| `npm test` | Ejecuta los tests unitarios del motor de simulación (`tests/simulator.test.mjs`). |

## Estructura del proyecto

```text
├── .github/workflows/
│   └── deploy.yml              # Despliegue automático a GitHub Pages
├── data/
│   └── plan-electromecanica.js # Definición de las 47 materias y sus correlatividades
├── js/
│   └── simulator.js            # Motor de simulación de graduación y camino crítico
├── src/
│   ├── components/             # Componentes de interfaz (grilla, mapa, línea de tiempo, exámenes, ajustes)
│   ├── utils/                  # Utilidades de grafo e importación/exportación JSON
│   └── App.jsx                 # Componente principal y gestión de estado
├── tests/
│   └── simulator.test.mjs      # Pruebas del simulador
├── index.html
├── package.json
└── vite.config.js
```

## Despliegue

El repositorio incluye un flujo de GitHub Actions ([deploy.yml](.github/workflows/deploy.yml)) que compila el proyecto (`npm run build`) y publica la carpeta `dist/` en **GitHub Pages** automáticamente al hacer push a la rama `main` (o manualmente mediante `workflow_dispatch`).
