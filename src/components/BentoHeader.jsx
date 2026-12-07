import { useRef } from 'react';
import {
  Calendar,
  CalendarClock,
  ClipboardCheck,
  Download,
  GitBranch,
  LayoutGrid,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  Zap,
} from 'lucide-react';

export function BentoHeader({
  plan,
  sim,
  counts,
  bottleneck,
  viewMode,
  onChangeViewMode,
  onExportProgress,
  onImportProgress,
  onResetProgress,
  showSettings,
  onToggleSettings,
  onHoverSubject,
}) {
  const importRef = useRef(null);

  const total = counts.total || 1;
  const approvedExactPct = (counts.aprobadas / total) * 100;
  const regularExactPct = (counts.regulares / total) * 100;
  const approvedPct = Math.round(approvedExactPct);

  // SVG Ring metrics
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const approvedDash = (counts.aprobadas / total) * circumference;

  let heroTitle = '—';
  let heroSub = 'Calculando proyección...';

  if (sim.alreadyGraduated) {
    heroTitle = '¡Recibido!';
    heroSub = `Completaste las ${counts.total} materias del plan`;
  } else if (sim.blocked) {
    heroTitle = 'Bloqueada';
    heroSub = sim.blockedReason ?? 'Revisá los parámetros de simulación';
  } else {
    heroTitle = sim.graduationDate?.monthLabel ?? '—';
    const n = sim.totalTermsToGraduate;
    if (n === 0) {
      heroSub = '0 cuatrimestres de cursado · Solo finales pendientes';
    } else {
      heroSub = `${n} ${n === 1 ? 'cuatrimestre' : 'cuatrimestres'} restantes · Fin cursado ${
        sim.endOfCoursework?.monthLabel ?? ''
      }`;
    }
  }

  return (
    <header className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      {/* 1. Hero Card (ocupa 2 columnas en desktop) */}
      <section className="lg:col-span-2 bg-[#121215] border border-[#27272A] rounded-xl p-5 flex flex-col justify-between min-h-[148px]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
            <Calendar className="w-3.5 h-3.5 text-zinc-500" />
            Fecha estimada de recibida
          </span>
          <span className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-md bg-[#18181B] border border-[#27272A] text-zinc-400 truncate max-w-[220px]">
            {plan.metadata.career}
          </span>
        </div>

        <div className="mt-3">
          <div className="text-3xl sm:text-5xl font-bold tracking-tight text-zinc-50 font-mono tabular-nums leading-none">
            {heroTitle}
          </div>
          <p className="mt-2.5 text-xs sm:text-sm text-zinc-400 font-mono tabular-nums">
            {heroSub}
          </p>
        </div>
      </section>

      {/* 2. Tarjeta de Progreso */}
      <section className="bg-[#121215] border border-[#27272A] rounded-xl p-5 flex flex-col justify-between min-h-[148px]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-medium text-zinc-400 block">Progreso total</span>
            <div className="text-2xl font-bold text-zinc-100 font-mono tabular-nums mt-1">
              {approvedPct}%
            </div>
          </div>

          <svg className="w-12 h-12 -rotate-90 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="#27272A"
              strokeWidth="4"
            />
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="#34D399"
              strokeWidth="4"
              strokeDasharray={`${approvedDash} ${circumference}`}
              strokeLinecap="round"
              className="transition-all duration-300"
            />
          </svg>
        </div>

        <div className="mt-3">
          <div className="h-1.5 w-full rounded-full bg-[#18181B] border border-[#27272A]/80 overflow-hidden flex">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${approvedExactPct}%` }}
            />
            <div
              className="h-full bg-amber-500/80 transition-all duration-300"
              style={{ width: `${regularExactPct}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-400">
            <span>
              <strong className="text-emerald-400 font-medium">{counts.aprobadas}</strong> aprob.
            </span>
            <span>
              <strong className="text-amber-400 font-medium">{counts.regulares}</strong> reg.
            </span>
            <span>
              <strong className="text-zinc-200 font-medium">{counts.total}</strong> tot.
            </span>
          </div>
        </div>
      </section>

      {/* 3. Tarjeta de Cuello de Botella */}
      <section
        onMouseEnter={() => bottleneck && onHoverSubject(bottleneck.materia.id)}
        onMouseLeave={() => onHoverSubject(null)}
        className="bg-[#121215] border border-[#27272A] hover:border-zinc-700 rounded-xl p-5 flex flex-col justify-between min-h-[148px] transition-colors"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Cuello de botella
          </span>
          {bottleneck && (
            <span className="text-[11px] font-mono tabular-nums text-zinc-500">
              #{String(bottleneck.materia.id).padStart(2, '0')}
            </span>
          )}
        </div>

        {bottleneck ? (
          <div className="mt-2">
            <div className="text-sm font-semibold text-zinc-100 line-clamp-2 leading-snug">
              {bottleneck.materia.nombre}
            </div>
            <p className="mt-2 text-xs font-mono tabular-nums text-zinc-400">
              {bottleneck.isFinalOnly ? 'Rendir final · ' : 'Habilitada · '}
              <span className="text-zinc-200">
                Destraba {bottleneck.unlocksCount}{' '}
                {bottleneck.unlocksCount === 1 ? 'materia' : 'materias'}
              </span>
            </p>
          </div>
        ) : (
          <div className="mt-2">
            <div className="text-sm font-medium text-zinc-300">Sin bloqueos activos</div>
            <p className="mt-1 text-xs text-zinc-500">
              Todas las materias habilitadas están al día.
            </p>
          </div>
        )}
      </section>

      {/* 4. Tarjeta de Acciones Rápidas (barra Bento completa) */}
      <section className="md:col-span-2 lg:col-span-4 bg-[#121215] border border-[#27272A] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        {/* View Mode Toggle */}
        <div
          className="inline-flex items-center p-0.5 rounded-lg bg-[#09090B] border border-[#27272A]"
          role="group"
          aria-label="Cambiar vista del plan"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('grid')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#18181B] text-zinc-100 border border-[#27272A]'
                : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Grilla por Año y Cuatrimestre
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('map')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'map'
                ? 'bg-[#18181B] text-zinc-100 border border-[#27272A]'
                : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Mapa de Correlativas
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('timeline')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'timeline'
                ? 'bg-[#18181B] text-zinc-100 border border-[#27272A]'
                : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            Cronograma
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('exams')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'exams'
                ? 'bg-[#18181B] text-zinc-100 border border-[#27272A]'
                : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Mesas de Examen
          </button>
        </div>

        {/* Acciones de progreso */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onExportProgress}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#27272A] bg-[#09090B] text-xs font-medium text-zinc-300 hover:text-zinc-100 hover:border-zinc-600 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-zinc-400" />
            Exportar
          </button>

          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#27272A] bg-[#09090B] text-xs font-medium text-zinc-300 hover:text-zinc-100 hover:border-zinc-600 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-zinc-400" />
            Importar
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportProgress(file);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={onToggleSettings}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              showSettings
                ? 'border-zinc-500 bg-[#18181B] text-zinc-100'
                : 'border-[#27272A] bg-[#09090B] text-zinc-300 hover:text-zinc-100 hover:border-zinc-600'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
            Parámetros
          </button>

          <button
            type="button"
            onClick={onResetProgress}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#27272A] bg-[#09090B] text-xs font-medium text-zinc-400 hover:text-red-400 hover:border-red-500/40 transition-colors cursor-pointer"
            title="Reiniciar todas las materias a Pendiente"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reiniciar
          </button>
        </div>
      </section>
    </header>
  );
}
