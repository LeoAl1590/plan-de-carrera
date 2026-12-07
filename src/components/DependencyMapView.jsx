import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { ESTADOS, canEnroll, getMissingPrereqs } from '../../js/simulator.js';
import { SubjectCard } from './SubjectCard.jsx';

export function DependencyMapView({
  materias,
  statuses,
  criticalSet,
  graphIndex,
  hoveredId,
  onHoverSubject,
  onCycleSubject,
}) {
  const canvasRef = useRef(null);
  const nodeRefs = useRef(new Map());
  const [edges, setEdges] = useState([]);
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  const [compactZoom, setCompactZoom] = useState(false);

  const semesters = useMemo(() => {
    const map = new Map();
    for (const m of materias) {
      if (!map.has(m.semestre)) map.set(m.semestre, []);
      map.get(m.semestre).push(m);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [materias]);

  const measureEdges = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const canvasRect = canvas.getBoundingClientRect();
    const scale = compactZoom ? 0.85 : 1;

    const nextEdges = [];
    for (const m of materias) {
      const targetEl = nodeRefs.current.get(m.id);
      if (!targetEl) continue;
      const targetRect = targetEl.getBoundingClientRect();
      const x2 = (targetRect.left - canvasRect.left) / scale;
      const y2 = (targetRect.top - canvasRect.top + targetRect.height / 2) / scale;

      const prereqs = graphIndex.prereqsById.get(m.id) ?? new Set();
      for (const reqId of prereqs) {
        const sourceEl = nodeRefs.current.get(reqId);
        if (!sourceEl) continue;
        const sourceRect = sourceEl.getBoundingClientRect();
        const x1 = (sourceRect.right - canvasRect.left) / scale;
        const y1 = (sourceRect.top - canvasRect.top + sourceRect.height / 2) / scale;

        const dx = Math.max(28, (x2 - x1) * 0.5);
        const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
        nextEdges.push({ from: reqId, to: m.id, path });
      }
    }

    setSvgSize({
      width: canvas.scrollWidth,
      height: canvas.scrollHeight,
    });
    setEdges(nextEdges);
  }, [materias, graphIndex, compactZoom]);

  useLayoutEffect(() => {
    measureEdges();
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const observer = new ResizeObserver(() => measureEdges());
    observer.observe(canvas);
    window.addEventListener('resize', measureEdges);
    document.fonts?.ready?.then(() => measureEdges());
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measureEdges);
    };
  }, [measureEdges]);

  const hoveredPrereqs = hoveredId ? graphIndex.prereqsById.get(hoveredId) : null;
  const hoveredDependents = hoveredId ? graphIndex.dependentsById.get(hoveredId) : null;

  function getHoverRelation(id) {
    if (!hoveredId) return null;
    if (id === hoveredId) return 'self';
    if (hoveredPrereqs?.has(id)) return 'prereq';
    if (hoveredDependents?.has(id)) return 'dependent';
    return null;
  }

  return (
    <section className="bg-[#121215] border border-[#27272A] rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-[#27272A]">
        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          <span className="font-medium text-zinc-200">Mapa de correlativas</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-sky-400 rounded-full" />
            Requisito previo
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-violet-400 rounded-full" />
            Destraba
          </span>
          <span className="text-zinc-500 hidden sm:inline">
            Pasá el cursor sobre una materia para trazar su árbol
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCompactZoom((z) => !z)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#27272A] bg-[#09090B] text-xs font-mono text-zinc-300 hover:border-zinc-600 transition-colors cursor-pointer"
        >
          {compactZoom ? (
            <>
              <ZoomIn className="w-3.5 h-3.5" />
              100%
            </>
          ) : (
            <>
              <ZoomOut className="w-3.5 h-3.5" />
              85%
            </>
          )}
        </button>
      </div>

      <div className="overflow-x-auto pb-2">
        <div
          ref={canvasRef}
          style={
            compactZoom
              ? { transform: 'scale(0.85)', transformOrigin: 'top left' }
              : undefined
          }
          className="relative inline-flex gap-7 min-w-max py-2 px-1"
        >
          {/* Capa SVG de líneas conectoras */}
          <svg
            width={svgSize.width}
            height={svgSize.height}
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
          >
            {edges.map((edge) => {
              const isIncoming = hoveredId !== null && edge.to === hoveredId;
              const isOutgoing = hoveredId !== null && edge.from === hoveredId;
              const isHighlighted = isIncoming || isOutgoing;

              let stroke = '#27272A';
              let strokeOpacity = hoveredId ? 0.08 : 0.45;
              let strokeWidth = 1.25;

              if (isIncoming) {
                stroke = '#38BDF8';
                strokeOpacity = 0.9;
                strokeWidth = 2;
              } else if (isOutgoing) {
                stroke = '#A78BFA';
                strokeOpacity = 0.9;
                strokeWidth = 2;
              }

              return (
                <path
                  key={`${edge.from}-${edge.to}`}
                  d={edge.path}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity={strokeOpacity}
                  strokeWidth={strokeWidth}
                  className={isHighlighted ? 'transition-opacity duration-150' : ''}
                />
              );
            })}
          </svg>

          {/* Columnas por Semestre */}
          {semesters.map(([sem, items]) => (
            <div key={sem} className="relative z-10 w-52 shrink-0 flex flex-col gap-2.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 px-1 pb-1 border-b border-[#27272A]/70">
                Semestre {sem}
              </div>

              <div className="flex flex-col gap-2.5">
                {items.map((m) => {
                  const st = statuses.get(m.id) ?? ESTADOS.PENDIENTE;
                  const enabled = canEnroll(m, statuses);
                  const { missingDebiles, missingFuertes } = getMissingPrereqs(m, statuses);
                  const relation = getHoverRelation(m.id);

                  return (
                    <div
                      key={m.id}
                      ref={(el) => {
                        if (el) nodeRefs.current.set(m.id, el);
                        else nodeRefs.current.delete(m.id);
                      }}
                    >
                      <SubjectCard
                        materia={m}
                        status={st}
                        isEnabled={enabled}
                        missingCount={missingDebiles.length + missingFuertes.length}
                        isCritical={criticalSet.has(m.id)}
                        hoverRelation={relation}
                        isDimmed={Boolean(hoveredId) && !relation}
                        onCycle={onCycleSubject}
                        onHover={onHoverSubject}
                        compact
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
