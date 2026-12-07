import { useEffect, useMemo, useState } from 'react';
import {
  ESTADOS,
  getStartParamsFromDate,
  normalizeStatusMap,
  simulateGraduation,
} from '../js/simulator.js';
import { BentoHeader } from './components/BentoHeader.jsx';
import { DependencyMapView } from './components/DependencyMapView.jsx';
import { ExamsView } from './components/ExamsView.jsx';
import { GridView } from './components/GridView.jsx';
import { SimSettingsPanel } from './components/SimSettingsPanel.jsx';
import { TimelineView } from './components/TimelineView.jsx';
import { buildGraphIndex, getNextCycleState, getTopBottleneckSubject } from './utils/graphUtils.js';
import {
  EXAMPLE_PLAN,
  exportProgressJson,
  parseProgressJson,
} from './utils/planParser.js';

const STORAGE_STATES_KEY = 'sim_electromec_states_v1';
const STORAGE_OPTIONS_KEY = 'sim_electromec_options_v1';

const DEFAULT_OPTIONS = {
  useTodayDate: true,
  startYear: 2027,
  startTerm: 1,
  maxMateriasPerTerm: 6,
  maxFinalsPerTurn: null,
  clearFinalsBeforeStart: true,
  respectTermParity: true,
  flexibleTifPps: true,
  includeExtraordinaryTurns: false,
  examPlan: {},
  strategy: 'critical',
};

function loadInitialStatuses(materias) {
  try {
    const raw = localStorage.getItem(STORAGE_STATES_KEY);
    if (raw) {
      return normalizeStatusMap(materias, JSON.parse(raw));
    }
  } catch {
    /* Ignorar errores de almacenamiento */
  }
  return normalizeStatusMap(materias, {});
}

function loadInitialOptions() {
  try {
    const raw = localStorage.getItem(STORAGE_OPTIONS_KEY);
    if (raw) {
      return { ...DEFAULT_OPTIONS, ...JSON.parse(raw) };
    }
  } catch {
    /* Ignorar errores de almacenamiento */
  }
  return { ...DEFAULT_OPTIONS };
}

export default function App() {
  const plan = EXAMPLE_PLAN;
  const [statuses, setStatuses] = useState(() => loadInitialStatuses(plan.materias));
  const [options, setOptions] = useState(loadInitialOptions);
  const [viewMode, setViewMode] = useState('grid');
  const [showSettings, setShowSettings] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    try {
      const obj = {};
      for (const [id, st] of statuses.entries()) {
        if (st !== ESTADOS.PENDIENTE) obj[id] = st;
      }
      localStorage.setItem(STORAGE_STATES_KEY, JSON.stringify(obj));
    } catch {
      /* Ignorar */
    }
  }, [statuses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_OPTIONS_KEY, JSON.stringify(options));
    } catch {
      /* Ignorar */
    }
  }, [options]);

  const graphIndex = useMemo(() => buildGraphIndex(plan.materias), [plan.materias]);

  const effectiveStart = useMemo(() => getStartParamsFromDate(new Date()), []);

  const effectiveOptions = useMemo(() => {
    if (options.useTodayDate) {
      return {
        ...options,
        startYear: effectiveStart.startYear,
        startTerm: effectiveStart.startTerm,
        includePreStartDecTurn: effectiveStart.includePreStartDecTurn,
      };
    }
    return {
      ...options,
      includePreStartDecTurn: false,
    };
  }, [options, effectiveStart]);

  const sim = useMemo(
    () => simulateGraduation(plan.materias, statuses, effectiveOptions),
    [plan.materias, statuses, effectiveOptions]
  );

  const criticalSet = useMemo(() => new Set(sim.criticalChain), [sim.criticalChain]);

  const counts = useMemo(() => {
    let aprobadas = 0;
    let regulares = 0;
    for (const st of statuses.values()) {
      if (st === ESTADOS.APROBADA) aprobadas += 1;
      else if (st === ESTADOS.REGULAR) regulares += 1;
    }
    return {
      aprobadas,
      regulares,
      total: plan.materias.length,
    };
  }, [statuses, plan.materias.length]);

  const bottleneck = useMemo(
    () => getTopBottleneckSubject(plan.materias, statuses),
    [plan.materias, statuses]
  );

  function handleCycleSubject(id) {
    setStatuses((prev) => {
      const next = new Map(prev);
      const current = next.get(id) ?? ESTADOS.PENDIENTE;
      next.set(id, getNextCycleState(current));
      return next;
    });
  }

  function handleApproveYear(year) {
    setStatuses((prev) => {
      const next = new Map(prev);
      for (const m of plan.materias) {
        if (m.anio === year) next.set(m.id, ESTADOS.APROBADA);
      }
      return next;
    });
  }

  async function handleImportProgress(file) {
    try {
      const text = await file.text();
      const parsed = parseProgressJson(text, plan.materias);
      setStatuses(parsed.statuses);
      if (parsed.options) {
        setOptions((prev) => ({ ...prev, ...parsed.options }));
      }
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'No se pudo importar el progreso.');
    }
  }

  function handleResetProgress() {
    if (!window.confirm('¿Reiniciar todas las materias a Pendiente?')) return;
    setStatuses(normalizeStatusMap(plan.materias, {}));
    setOptions((prev) => ({ ...prev, examPlan: {} }));
  }

  function handleToggleExamInTurn(turnKey, subjectId, currentSelectedIds) {
    if (!turnKey) return;
    setOptions((prev) => {
      const currentPlan = prev.examPlan ?? {};
      const baseList = Object.prototype.hasOwnProperty.call(currentPlan, turnKey)
        ? currentPlan[turnKey]
        : currentSelectedIds;
      const exists = baseList.includes(subjectId);
      const nextList = exists
        ? baseList.filter((id) => id !== subjectId)
        : [...baseList, subjectId];
      return {
        ...prev,
        examPlan: {
          ...currentPlan,
          [turnKey]: nextList,
        },
      };
    });
  }

  function handleSetExamTurn(turnKey, ids) {
    if (!turnKey) return;
    setOptions((prev) => ({
      ...prev,
      examPlan: {
        ...(prev.examPlan ?? {}),
        [turnKey]: [...ids],
      },
    }));
  }

  function handleResetExamTurn(turnKey) {
    if (!turnKey) return;
    setOptions((prev) => {
      const nextPlan = { ...(prev.examPlan ?? {}) };
      delete nextPlan[turnKey];
      return { ...prev, examPlan: nextPlan };
    });
  }

  function handleClearAllExamPlans() {
    setOptions((prev) => ({ ...prev, examPlan: {} }));
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        <BentoHeader
          plan={plan}
          sim={sim}
          counts={counts}
          bottleneck={bottleneck}
          viewMode={viewMode}
          onChangeViewMode={(nextMode) => {
            setHoveredId(null);
            setViewMode(nextMode);
          }}
          onExportProgress={() => exportProgressJson(plan, statuses, options)}
          onImportProgress={handleImportProgress}
          onResetProgress={handleResetProgress}
          showSettings={showSettings}
          onToggleSettings={() => setShowSettings((s) => !s)}
          onHoverSubject={setHoveredId}
        />

        {showSettings && (
          <SimSettingsPanel
            options={options}
            effectiveStart={effectiveStart}
            onChange={setOptions}
          />
        )}

        <main>
          {viewMode === 'grid' && (
            <GridView
              materias={plan.materias}
              statuses={statuses}
              criticalSet={criticalSet}
              graphIndex={graphIndex}
              hoveredId={hoveredId}
              onHoverSubject={setHoveredId}
              onCycleSubject={handleCycleSubject}
              onApproveYear={handleApproveYear}
            />
          )}
          {viewMode === 'map' && (
            <DependencyMapView
              materias={plan.materias}
              statuses={statuses}
              criticalSet={criticalSet}
              graphIndex={graphIndex}
              hoveredId={hoveredId}
              onHoverSubject={setHoveredId}
              onCycleSubject={handleCycleSubject}
            />
          )}
          {viewMode === 'timeline' && (
            <TimelineView
              sim={sim}
              materias={plan.materias}
              criticalSet={criticalSet}
              onOpenExamsView={() => {
                setHoveredId(null);
                setViewMode('exams');
              }}
            />
          )}
          {viewMode === 'exams' && (
            <ExamsView
              sim={sim}
              materias={plan.materias}
              criticalSet={criticalSet}
              examPlan={options.examPlan ?? {}}
              onToggleExamInTurn={handleToggleExamInTurn}
              onSetExamTurn={handleSetExamTurn}
              onResetExamTurn={handleResetExamTurn}
              onClearAllExamPlans={handleClearAllExamPlans}
            />
          )}
        </main>
      </div>
    </div>
  );
}
