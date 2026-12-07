import { CheckCircle2, Lock } from 'lucide-react';
import { ESTADOS } from '../../js/simulator.js';

export function SubjectCard({
  materia,
  status,
  isEnabled,
  missingCount,
  isCritical,
  hoverRelation,
  isDimmed,
  onCycle,
  onHover,
  compact = false,
}) {
  const isApproved = status === ESTADOS.APROBADA;
  const isRegular = status === ESTADOS.REGULAR;
  const isLocked = status === ESTADOS.PENDIENTE && !isEnabled;
  const isClickable = !isLocked;

  let bgClass = 'bg-[#18181B]';
  let borderClass = 'border-zinc-700 hover:border-zinc-500';
  let textClass = 'text-zinc-100';
  let cursorClass = 'cursor-pointer';

  if (isApproved) {
    bgClass = 'bg-emerald-500/10';
    borderClass = 'border-emerald-500/30';
    textClass = 'text-emerald-400';
  } else if (isRegular) {
    bgClass = 'bg-amber-500/10';
    borderClass = 'border-amber-500/30';
  } else if (isLocked) {
    bgClass = 'bg-[#09090B]';
    borderClass = 'border-zinc-800/60';
    textClass = 'text-zinc-400';
    cursorClass = 'cursor-not-allowed';
  }

  let opacityClass = isLocked ? 'opacity-40' : 'opacity-100';
  let ringClass = '';

  if (hoverRelation === 'self') {
    opacityClass = 'opacity-100';
    borderClass = 'border-zinc-400';
    ringClass = 'ring-1 ring-zinc-300/80';
  } else if (hoverRelation === 'prereq') {
    opacityClass = 'opacity-100';
    borderClass = 'border-sky-400/50';
    ringClass = 'ring-1 ring-sky-400/70';
  } else if (hoverRelation === 'dependent') {
    opacityClass = 'opacity-100';
    borderClass = 'border-violet-400/50';
    ringClass = 'ring-1 ring-violet-400/70';
  } else if (isDimmed) {
    opacityClass = 'opacity-25';
  }

  const code = String(materia.id).padStart(2, '0');

  return (
    <button
      type="button"
      onClick={() => {
        if (isClickable) onCycle(materia.id);
      }}
      onMouseEnter={() => onHover(materia.id)}
      onMouseLeave={() => onHover(null)}
      aria-disabled={!isClickable}
      title={
        isLocked
          ? `Bloqueada: faltan ${missingCount} correlativa${missingCount === 1 ? '' : 's'}`
          : 'Clic para rotar estado: Pendiente → Regular → Aprobada'
      }
      className={`group w-full text-left rounded-xl border transition-[opacity,border-color,background-color,box-shadow] duration-150 ${
        compact ? 'p-2.5' : 'p-3'
      } ${bgClass} ${borderClass} ${textClass} ${cursorClass} ${opacityClass} ${ringClass}`}
    >
      <div className="h-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-mono tabular-nums text-zinc-500 shrink-0 leading-none">
            #{code}
          </span>

          {isCritical && !isApproved && (
            <span
              className="w-1.5 h-1.5 rounded-full bg-zinc-300 shrink-0"
              title="Parte del camino crítico"
            />
          )}

          {hoverRelation === 'prereq' && (
            <span className="text-[10px] leading-none font-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
              Requisito
            </span>
          )}
          {hoverRelation === 'dependent' && (
            <span className="text-[10px] leading-none font-mono px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
              Destraba
            </span>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-1">
          {isApproved && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          {isRegular && (
            <span className="text-[10px] leading-none font-mono font-medium px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/25">
              Regular
            </span>
          )}
          {isLocked && <Lock className="w-3.5 h-3.5 text-zinc-500" />}
        </div>
      </div>

      <div
        className={`mt-1.5 font-medium leading-snug ${
          compact ? 'text-xs line-clamp-2' : 'text-[13px]'
        } ${isApproved ? 'text-emerald-300' : isLocked ? 'text-zinc-400' : 'text-zinc-100'}`}
      >
        {materia.nombre}
      </div>

      {!compact && (
        <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-500">
          <span>Sem {materia.semestre}</span>
          {isLocked ? (
            <span>
              Faltan {missingCount} corr.
            </span>
          ) : isApproved ? (
            <span className="text-emerald-400/80">Aprobada</span>
          ) : isRegular ? (
            <span className="text-amber-400/80">Falta final</span>
          ) : (
            <span className="text-zinc-400 group-hover:text-zinc-200 transition-colors">
              Habilitada
            </span>
          )}
        </div>
      )}
    </button>
  );
}
