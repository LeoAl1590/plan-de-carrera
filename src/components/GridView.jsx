import { useEffect, useMemo, useState } from 'react';
import { CheckCheck, Search } from 'lucide-react';
import { ESTADOS, canEnroll, getMissingPrereqs } from '../../js/simulator.js';
import { SubjectCard } from './SubjectCard.jsx';

const FILTERS = [
  { id: 'todas', label: 'Todas' },
  { id: 'habilitadas', label: 'Habilitadas' },
  { id: 'regulares', label: 'Regulares' },
  { id: 'aprobadas', label: 'Aprobadas' },
  { id: 'bloqueadas', label: 'Bloqueadas' },
];

function normalizeText(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function GridView({
  materias,
  statuses,
  criticalSet,
  graphIndex,
  hoveredId,
  onHoverSubject,
  onCycleSubject,
  onApproveYear,
}) {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('todas');

  const years = useMemo(() => {
    const set = new Set(materias.map((m) => m.anio));
    return [...set].sort((a, b) => a - b);
  }, [materias]);

  const q = normalizeText(search.trim());

  const hoveredPrereqs = hoveredId ? graphIndex.prereqsById.get(hoveredId) : null;
  const hoveredDependents = hoveredId ? graphIndex.dependentsById.get(hoveredId) : null;

  function getHoverRelation(id) {
    if (!hoveredId) return null;
    if (id === hoveredId) return 'self';
    if (hoveredPrereqs?.has(id)) return 'prereq';
    if (hoveredDependents?.has(id)) return 'dependent';
    return null;
  }

  const visibleSubjects = useMemo(() => {
    return materias.filter((m) => {
      const st = statuses.get(m.id) ?? ESTADOS.PENDIENTE;
      const enabled = st === ESTADOS.PENDIENTE && canEnroll(m, statuses);
      const locked = st === ESTADOS.PENDIENTE && !enabled;

      if (activeFilter === 'habilitadas' && !enabled) return false;
      if (activeFilter === 'regulares' && st !== ESTADOS.REGULAR) return false;
      if (activeFilter === 'aprobadas' && st !== ESTADOS.APROBADA) return false;
      if (activeFilter === 'bloqueadas' && !locked) return false;

      if (q) {
        const hay = `${m.id} ${normalizeText(m.nombre)}`;
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [materias, statuses, activeFilter, q]);

  useEffect(() => {
    if (hoveredId !== null && !visibleSubjects.some((m) => m.id === hoveredId)) {
      onHoverSubject(null);
    }
  }, [hoveredId, visibleSubjects, onHoverSubject]);

  return (
    <div className="space-y-4">
      {/* Barra de búsqueda y filtros */}
      <div className="bg-[#121215] border border-[#27272A] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar materia por nombre o código..."
            className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#09090B] border border-[#27272A] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filtrar materias">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                activeFilter === f.id
                  ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                  : 'bg-[#09090B] text-zinc-400 border-[#27272A] hover:text-zinc-200 hover:border-zinc-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grilla por Año y Cuatrimestre */}
      {visibleSubjects.length === 0 ? (
        <div className="bg-[#121215] border border-[#27272A] rounded-xl p-8 text-center text-sm text-zinc-400">
          No hay materias que coincidan con el filtro actual.
        </div>
      ) : (
        <div className="space-y-4">
          {years.map((year) => {
            const yearItems = visibleSubjects.filter((m) => m.anio === year);
            if (yearItems.length === 0) return null;

            const allYear = materias.filter((m) => m.anio === year);
            const approvedCount = allYear.filter(
              (m) => statuses.get(m.id) === ESTADOS.APROBADA
            ).length;

            const firstTerm = yearItems.filter((m) => m.semestre % 2 === 1);
            const secondTerm = yearItems.filter((m) => m.semestre % 2 === 0);

            return (
              <section
                key={year}
                className="bg-[#121215] border border-[#27272A] rounded-xl p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#27272A]">
                  <div className="flex items-center gap-3">
                    <h2 className="text-sm font-semibold text-zinc-100">{year}° Año</h2>
                    <span className="text-xs font-mono tabular-nums text-zinc-500">
                      {approvedCount}/{allYear.length} aprobadas
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onApproveYear(year)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#27272A] bg-[#09090B] text-[11px] font-medium text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/30 transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Aprobar año
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* 1° Cuatrimestre del año */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 px-0.5">
                      1° Cuatrimestre · Sem {year * 2 - 1}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {firstTerm.map((m) => {
                        const st = statuses.get(m.id) ?? ESTADOS.PENDIENTE;
                        const enabled = canEnroll(m, statuses);
                        const { missingDebiles, missingFuertes } = getMissingPrereqs(m, statuses);
                        const relation = getHoverRelation(m.id);
                        return (
                          <SubjectCard
                            key={m.id}
                            materia={m}
                            status={st}
                            isEnabled={enabled}
                            missingCount={missingDebiles.length + missingFuertes.length}
                            isCritical={criticalSet.has(m.id)}
                            hoverRelation={relation}
                            isDimmed={Boolean(hoveredId) && !relation}
                            onCycle={onCycleSubject}
                            onHover={onHoverSubject}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* 2° Cuatrimestre del año */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 px-0.5">
                      2° Cuatrimestre · Sem {year * 2}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {secondTerm.map((m) => {
                        const st = statuses.get(m.id) ?? ESTADOS.PENDIENTE;
                        const enabled = canEnroll(m, statuses);
                        const { missingDebiles, missingFuertes } = getMissingPrereqs(m, statuses);
                        const relation = getHoverRelation(m.id);
                        return (
                          <SubjectCard
                            key={m.id}
                            materia={m}
                            status={st}
                            isEnabled={enabled}
                            missingCount={missingDebiles.length + missingFuertes.length}
                            isCritical={criticalSet.has(m.id)}
                            hoverRelation={relation}
                            isDimmed={Boolean(hoveredId) && !relation}
                            onCycle={onCycleSubject}
                            onHover={onHoverSubject}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
