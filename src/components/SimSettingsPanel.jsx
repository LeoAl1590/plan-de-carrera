export function SimSettingsPanel({ options, onChange }) {
  function update(key, value) {
    onChange({ ...options, [key]: value });
  }

  return (
    <section className="bg-[#121215] border border-[#27272A] rounded-xl p-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 items-end">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-zinc-400">Año inicio</span>
          <input
            type="number"
            min={2024}
            max={2045}
            value={options.startYear}
            onChange={(e) => update('startYear', Number(e.target.value) || 2027)}
            className="h-8 px-2.5 rounded-lg bg-[#09090B] border border-[#27272A] text-xs font-mono tabular-nums text-zinc-100 focus:outline-none focus:border-zinc-500"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-zinc-400">Cuatrimestre</span>
          <select
            value={options.startTerm}
            onChange={(e) => update('startTerm', Number(e.target.value) === 2 ? 2 : 1)}
            className="h-8 px-2 rounded-lg bg-[#09090B] border border-[#27272A] text-xs text-zinc-100 focus:outline-none focus:border-zinc-500"
          >
            <option value={1}>1°C (Mar–Jun)</option>
            <option value={2}>2°C (Ago–Nov)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-zinc-400">Máx. materias/cuatri</span>
          <input
            type="number"
            min={1}
            max={12}
            value={options.maxMateriasPerTerm}
            onChange={(e) =>
              update('maxMateriasPerTerm', Math.max(1, Number(e.target.value) || 6))
            }
            className="h-8 px-2.5 rounded-lg bg-[#09090B] border border-[#27272A] text-xs font-mono tabular-nums text-zinc-100 focus:outline-none focus:border-zinc-500"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-zinc-400">Finales por turno</span>
          <select
            value={options.maxFinalsPerTurn === null ? 'unlimited' : String(options.maxFinalsPerTurn)}
            onChange={(e) =>
              update(
                'maxFinalsPerTurn',
                e.target.value === 'unlimited' ? null : Number(e.target.value)
              )
            }
            className="h-8 px-2 rounded-lg bg-[#09090B] border border-[#27272A] text-xs text-zinc-100 focus:outline-none focus:border-zinc-500"
          >
            <option value="unlimited">Sin límite</option>
            <option value="1">1 final</option>
            <option value="2">2 finales</option>
            <option value="3">3 finales</option>
            <option value="4">4 finales</option>
            <option value="5">5 finales</option>
          </select>
        </label>

        <label className="flex items-center gap-2 h-8 cursor-pointer col-span-2 sm:col-span-2 lg:col-span-1">
          <input
            type="checkbox"
            checked={Boolean(options.respectTermParity)}
            onChange={(e) => update('respectTermParity', e.target.checked)}
            className="rounded border-[#27272A] bg-[#09090B] accent-zinc-200"
          />
          <span className="text-xs text-zinc-300">Respetar dictado</span>
        </label>

        <label className="flex items-center gap-2 h-8 cursor-pointer col-span-2 sm:col-span-2 lg:col-span-1">
          <input
            type="checkbox"
            checked={Boolean(options.clearFinalsBeforeStart)}
            onChange={(e) => update('clearFinalsBeforeStart', e.target.checked)}
            className="rounded border-[#27272A] bg-[#09090B] accent-zinc-200"
          />
          <span className="text-xs text-zinc-300">Rendir finales antes</span>
        </label>

        <label
          className="flex items-center gap-2 h-8 cursor-pointer col-span-2 sm:col-span-4 lg:col-span-2"
          title="Abril/Mayo y Septiembre/Octubre (5° semestre en adelante o ≤ 2 materias)"
        >
          <input
            type="checkbox"
            checked={Boolean(options.includeExtraordinaryTurns)}
            onChange={(e) => update('includeExtraordinaryTurns', e.target.checked)}
            className="rounded border-[#27272A] bg-[#09090B] accent-zinc-200"
          />
          <span className="text-xs text-zinc-300">
            Incluir mesas extraordinarias (Abr/May/Sep/Oct)
          </span>
        </label>
      </div>
    </section>
  );
}
