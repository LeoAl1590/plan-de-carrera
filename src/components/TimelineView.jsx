import { CalendarCheck2, Check, GraduationCap, RotateCcw } from 'lucide-react';

function ExamTurnBlock({
  title,
  turnKey,
  availableIds,
  selectedIds,
  isCustom,
  byId,
  onToggleExam,
  onResetTurn,
}) {
  if (!availableIds || availableIds.length === 0) return null;
  const selectedSet = new Set(selectedIds);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400/90">
            {title}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-zinc-500">
            {selectedIds.length}/{availableIds.length} a rendir
          </span>
          {isCustom && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
              Manual
            </span>
          )}
        </div>

        {isCustom && (
          <button
            type="button"
            onClick={() => onResetTurn(turnKey)}
            className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            title="Volver a selección automática en esta mesa"
          >
            <RotateCcw className="w-3 h-3" />
            Auto
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {availableIds.map((id) => {
          const mat = byId.get(id);
          const isSelected = selectedSet.has(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => onToggleExam(turnKey, id, selectedIds)}
              aria-pressed={isSelected}
              title={
                isSelected
                  ? 'Clic para posponer este final a la siguiente mesa'
                  : 'Clic para rendir este final en esta mesa'
              }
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
              <span>{mat?.nombre ?? ''}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TimelineView({
  sim,
  materias,
  criticalSet,
  examPlan = {},
  onToggleExamInTurn,
  onResetExamTurn,
  onClearAllExamPlans,
}) {
  const byId = new Map(materias.map((m) => [m.id, m]));
  const hasCustomTurns = Object.keys(examPlan).length > 0;

  return (
    <div className="space-y-4">
      {/* Referencia compacta del calendario FI UNSJ */}
      <section className="bg-[#121215] border border-[#27272A] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Cronograma estimado · Calendario FI UNSJ
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Hacé clic en cada final para elegir qué materias rendir en cada mesa (el resto pasa a la mesa siguiente).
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
          <p>{sim.blockedReason ?? 'No se pudo generar un cronograma con los parámetros actuales.'}</p>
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
      ) : (
        <div className="space-y-3">
          {sim.terms
            .filter(
              (termObj) =>
                (termObj.availablePrevFinals?.length ?? termObj.finalesPrevios.length) > 0 ||
                termObj.cursado.length > 0 ||
                (termObj.finalesExtraordinarios?.length ?? 0) > 0 ||
                (termObj.availableDecFinals?.length ?? termObj.finalesDiciembre?.length ?? 0) > 0
            )
            .map((termObj, idx) => {
              const hasExtra = (termObj.finalesExtraordinarios?.length ?? 0) > 0;
              const prevAvailable = termObj.availablePrevFinals ?? termObj.finalesPrevios;
              const decAvailable = termObj.availableDecFinals ?? termObj.finalesDiciembre ?? [];

              return (
                <article
                  key={`${termObj.year}-${termObj.term}-${idx}`}
                  className={`bg-[#121215] border rounded-xl p-4 transition-colors ${
                    termObj.soloFinales
                      ? 'border-amber-500/30 bg-amber-500/[0.03]'
                      : 'border-[#27272A]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#27272A]">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono tabular-nums px-2 py-0.5 rounded bg-[#18181B] border border-[#27272A] text-zinc-400">
                        #{idx + 1}
                      </span>
                      <h3 className="text-sm font-semibold text-zinc-100">{termObj.label}</h3>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-zinc-400">
                      {termObj.termDates && <span>{termObj.termDates}</span>}
                      <span className="text-zinc-600">·</span>
                      <span className="text-zinc-300">
                        {termObj.soloFinales
                          ? `${termObj.finalesPrevios.length} ${
                              termObj.finalesPrevios.length === 1 ? 'final' : 'finales'
                            }`
                          : `${termObj.cursado.length} a cursar`}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <ExamTurnBlock
                      title={termObj.examWindowLabel ?? 'Finales previos'}
                      turnKey={termObj.prevTurnKey}
                      availableIds={prevAvailable}
                      selectedIds={termObj.finalesPrevios}
                      isCustom={Boolean(termObj.isPrevCustom)}
                      byId={byId}
                      onToggleExam={onToggleExamInTurn}
                      onResetTurn={onResetExamTurn}
                    />

                    {termObj.cursado.length > 0 && (
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 mb-1.5">
                          Cursado del cuatrimestre
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {termObj.cursado.map((id) => {
                            const mat = byId.get(id);
                            const isCrit = criticalSet.has(id);
                            return (
                              <span
                                key={id}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs ${
                                  isCrit
                                    ? 'bg-[#18181B] border-zinc-500 text-zinc-100 font-medium'
                                    : 'bg-[#09090B] border-[#27272A] text-zinc-300'
                                }`}
                              >
                                <span className="font-mono text-[11px] text-zinc-500">
                                  #{String(id).padStart(2, '0')}
                                </span>
                                <span>{mat?.nombre ?? ''}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {hasExtra && (
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-wider text-sky-400/90 mb-1.5 flex items-center gap-1">
                          <CalendarCheck2 className="w-3 h-3" />
                          Mesas extraordinarias ({termObj.term === 1 ? 'Abr–May' : 'Sep–Oct'})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {termObj.finalesExtraordinarios.map((id) => {
                            const mat = byId.get(id);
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
                          })}
                        </div>
                      </div>
                    )}

                    {termObj.decTurnKey && (
                      <ExamTurnBlock
                        title={`Mesas Nov–Dic ${termObj.year} (Esp. + 2° Llamado)`}
                        turnKey={termObj.decTurnKey}
                        availableIds={decAvailable}
                        selectedIds={termObj.finalesDiciembre ?? []}
                        isCustom={Boolean(termObj.isDecCustom)}
                        byId={byId}
                        onToggleExam={onToggleExamInTurn}
                        onResetTurn={onResetExamTurn}
                      />
                    )}
                  </div>
                </article>
              );
            })}
        </div>
      )}
    </div>
  );
}
