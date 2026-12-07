import { CalendarCheck2, ClipboardCheck, GraduationCap } from 'lucide-react';

export function TimelineView({ sim, materias, criticalSet, onOpenExamsView }) {
  const byId = new Map(materias.map((m) => [m.id, m]));

  return (
    <div className="space-y-4">
      {/* Referencia compacta del calendario FI UNSJ */}
      <section className="bg-[#121215] border border-[#27272A] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Cronograma estimado · Calendario FI UNSJ
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5 font-mono tabular-nums">
            1°C Mar–Jun · 2°C Ago–Nov · Ordinarios Feb/Mar, Jul/Ago, Nov/Dic · Especiales Jun/Jul, Nov
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenExamsView && (
            <button
              type="button"
              onClick={onOpenExamsView}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#27272A] bg-[#09090B] text-xs font-medium text-zinc-300 hover:text-zinc-100 hover:border-zinc-600 transition-colors cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-amber-400" />
              Planificar mesas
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
        <div className="bg-[#121215] border border-red-500/30 rounded-xl p-6 text-sm text-red-300">
          {sim.blockedReason ?? 'No se pudo generar un cronograma con los parámetros actuales.'}
        </div>
      ) : (
        <div className="space-y-3">
          {sim.terms
            .filter(
              (termObj) =>
                termObj.finalesPrevios.length > 0 ||
                termObj.cursado.length > 0 ||
                (termObj.finalesExtraordinarios?.length ?? 0) > 0 ||
                (termObj.finalesDiciembre?.length ?? 0) > 0
            )
            .map((termObj, idx) => {
              const hasExtra = (termObj.finalesExtraordinarios?.length ?? 0) > 0;
              const hasDec = (termObj.finalesDiciembre?.length ?? 0) > 0;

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
                    {termObj.finalesPrevios.length > 0 && (
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400/90 mb-1.5">
                          {termObj.examWindowLabel ?? 'Finales previos'}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {termObj.finalesPrevios.map((id) => {
                            const mat = byId.get(id);
                            return (
                              <span
                                key={id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200"
                              >
                                <span className="font-mono text-[11px] text-amber-400">
                                  #{String(id).padStart(2, '0')}
                                </span>
                                <span>{mat?.nombre ?? ''}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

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

                    {hasDec && (
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-wider text-amber-400/90 mb-1.5">
                          Mesas Nov–Dic {termObj.year} (Esp. + 2° Llamado)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {termObj.finalesDiciembre.map((id) => {
                            const mat = byId.get(id);
                            return (
                              <span
                                key={id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200"
                              >
                                <span className="font-mono text-[11px] text-amber-400">
                                  #{String(id).padStart(2, '0')}
                                </span>
                                <span>{mat?.nombre ?? ''}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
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
