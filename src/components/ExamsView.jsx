import { CalendarCheck2, Check, GraduationCap, RotateCcw } from 'lucide-react';

function extractExamTurns(sim) {
  const turns = [];
  for (const termObj of sim.terms) {
    const prevAvailable = termObj.availablePrevFinals ?? termObj.finalesPrevios ?? [];
    if (prevAvailable.length > 0 && termObj.prevTurnKey) {
      const isDecTurn = Boolean(termObj.isPreStartDec);
      turns.push({
        key: termObj.prevTurnKey,
        title: isDecTurn
          ? `Mesas Nov–Dic ${termObj.year}`
          : termObj.term === 1
          ? `Mesas Feb–Mar ${termObj.year}`
          : `Mesas Jul–Ago ${termObj.year}`,
        subtitle: isDecTurn
          ? 'Mesa Especial Nov + 2° Llamado Dic'
          : termObj.term === 1
          ? '3° Llamado · Previo al 1°C'
          : 'Mesa Esp. Jun/Jul + 1° Llamado',
        availableIds: prevAvailable,
        blockedIds: termObj.blockedPrevFinals ?? [],
        selectedIds: termObj.finalesPrevios,
        isCustom: Boolean(termObj.isPrevCustom),
        editable: true,
      });
    }

    if ((termObj.finalesExtraordinarios?.length ?? 0) > 0) {
      turns.push({
        key: `${termObj.year}-${termObj.term}-extra`,
        title:
          termObj.term === 1
            ? `Mesas Extraordinarias Abr–May ${termObj.year}`
            : `Mesas Extraordinarias Sep–Oct ${termObj.year}`,
        subtitle: '5° semestre en adelante o ≤ 2 materias cursando',
        availableIds: termObj.finalesExtraordinarios,
        blockedIds: [],
        selectedIds: termObj.finalesExtraordinarios,
        isCustom: false,
        editable: false,
        isExtraordinary: true,
      });
    }

    const decAvailable = termObj.availableDecFinals ?? termObj.finalesDiciembre ?? [];
    if (termObj.decTurnKey && decAvailable.length > 0) {
      turns.push({
        key: termObj.decTurnKey,
        title: `Mesas Nov–Dic ${termObj.year}`,
        subtitle: 'Mesa Especial Nov + 2° Llamado Dic',
        availableIds: decAvailable,
        blockedIds: termObj.blockedDecFinals ?? [],
        selectedIds: termObj.finalesDiciembre ?? [],
        isCustom: Boolean(termObj.isDecCustom),
        editable: true,
      });
    }
  }
  return turns;
}

export function ExamsView({
  sim,
  materias,
  criticalSet,
  examPlan = {},
  onToggleExamInTurn,
  onSetExamTurn,
  onResetExamTurn,
  onClearAllExamPlans,
}) {
  const byId = new Map(materias.map((m) => [m.id, m]));
  const examTurns = extractExamTurns(sim);
  const hasCustomTurns = Object.keys(examPlan).length > 0;

  return (
    <div className="space-y-4">
      <section className="bg-[#121215] border border-[#27272A] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Mesas de Examen · Planificación por turno
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Hacé clic en cada final para elegir qué rendir en cada mesa; el resto pasa automáticamente a la siguiente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasCustomTurns && (
            <button
              type="button"
              onClick={onClearAllExamPlans}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#27272A] bg-[#09090B] text-xs font-medium text-zinc-300 hover:text-zinc-100 hover:border-zinc-600 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Restablecer mesas
            </button>
          )}

          {sim.graduationDate && !sim.alreadyGraduated && !sim.blocked && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono tabular-nums text-emerald-400">
              <GraduationCap className="w-3.5 h-3.5" />
              Recibida: {sim.graduationDate.monthLabel}
            </span>
          )}
        </div>
      </section>

      {sim.alreadyGraduated ? (
        <div className="bg-[#121215] border border-[#27272A] rounded-xl p-8 text-center text-sm text-emerald-400">
          ¡Felicitaciones! Ya aprobaste todas las materias del plan.
        </div>
      ) : sim.blocked ? (
        <div className="bg-[#121215] border border-red-500/30 rounded-xl p-6 text-sm text-red-300 space-y-3">
          <p>{sim.blockedReason ?? 'No se pudo generar la planificación con los parámetros actuales.'}</p>
          {hasCustomTurns && (
            <button
              type="button"
              onClick={onClearAllExamPlans}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/40 bg-red-500/10 text-xs font-medium text-red-200 hover:bg-red-500/20 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restablecer mesas a automático
            </button>
          )}
        </div>
      ) : examTurns.length === 0 ? (
        <div className="bg-[#121215] border border-[#27272A] rounded-xl p-8 text-center text-sm text-zinc-400">
          No hay mesas de examen proyectadas con la configuración actual.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {examTurns.map((turn) => {
            const selectedSet = new Set(turn.selectedIds);
            return (
              <article
                key={turn.key}
                className={`bg-[#121215] border rounded-xl p-4 flex flex-col gap-3 ${
                  turn.isExtraordinary ? 'border-sky-500/25' : 'border-[#27272A]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[#27272A]">
                  <div>
                    <div className="flex items-center gap-2">
                      {turn.isExtraordinary && (
                        <CalendarCheck2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      )}
                      <h3 className="text-sm font-semibold text-zinc-100">{turn.title}</h3>
                      {turn.isCustom && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                          Manual
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-zinc-500 mt-0.5">{turn.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-mono tabular-nums text-zinc-300 mr-1">
                      {turn.selectedIds.length}/{turn.availableIds.length}
                    </span>

                    {turn.editable && (
                      <>
                        <button
                          type="button"
                          onClick={() => onSetExamTurn(turn.key, turn.availableIds)}
                          className="px-2 py-0.5 rounded border border-[#27272A] bg-[#09090B] text-[11px] text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition-colors cursor-pointer"
                        >
                          Todas
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetExamTurn(turn.key, [])}
                          className="px-2 py-0.5 rounded border border-[#27272A] bg-[#09090B] text-[11px] text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition-colors cursor-pointer"
                        >
                          Ninguna
                        </button>
                        {turn.isCustom && (
                          <button
                            type="button"
                            onClick={() => onResetExamTurn(turn.key)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#27272A] bg-[#09090B] text-[11px] font-mono text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition-colors cursor-pointer"
                            title="Volver a selección automática"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            Auto
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {turn.availableIds.map((id) => {
                    const mat = byId.get(id);
                    const isSelected = selectedSet.has(id);
                    const isCrit = criticalSet.has(id);

                    if (!turn.editable) {
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/25 text-xs text-sky-200"
                        >
                          <span className="font-mono text-[11px] text-sky-400">
                            #{String(id).padStart(2, '0')}
                          </span>
                          <span>{mat?.nombre ?? ''}</span>
                        </span>
                      );
                    }

                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onToggleExamInTurn(turn.key, id, turn.selectedIds)}
                        aria-pressed={isSelected}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-200 hover:border-amber-400/60'
                            : 'bg-[#09090B] border-[#27272A] text-zinc-500 hover:text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-amber-400 shrink-0" />}
                        <span
                          className={`font-mono text-[11px] ${
                            isSelected ? 'text-amber-400' : 'text-zinc-600'
                          }`}
                        >
                          #{String(id).padStart(2, '0')}
                        </span>
                        {isCrit && (
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-zinc-300 shrink-0"
                            title="Parte del camino crítico"
                          />
                        )}
                        <span>{mat?.nombre ?? ''}</span>
                      </button>
                    );
                  })}
                </div>

                {turn.blockedIds.length > 0 && (
                  <p className="text-[11px] font-mono text-zinc-500 pt-2 border-t border-[#27272A]/60">
                    Requieren aprobar correlativa previa antes de rendir:{' '}
                    {turn.blockedIds.map((id) => `#${String(id).padStart(2, '0')}`).join(', ')}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
