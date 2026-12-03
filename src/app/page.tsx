import Link from "next/link";
import { IncidentRow } from "@/components/incident-row";
import { ArrowRight, ArrowUpRight, Brain, Check, Scan } from "@/components/icons";
import { PriorityDot } from "@/components/priority-badge";
import { PRIORITY_META, PRIORITY_ORDER, formatDateTime } from "@/lib/format";
import { getStats, listIncidents } from "@/lib/repo";

export const dynamic = "force-dynamic";

const TODAY = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "America/Lima",
});

export default function DashboardPage() {
  const stats = getStats();
  const incidents = listIncidents({});
  const open = incidents.filter((incident) => incident.status !== "resuelto");
  const queue = open
    .filter((incident) => incident.priority === "critica" || incident.priority === "alta")
    .slice(0, 5);
  const visibleQueue = queue.length > 0 ? queue : open.slice(0, 5);
  const openTotal = stats.open || 1;

  const dateLabel = TODAY.format(new Date()).replace(/^(\w)/, (value) => value.toUpperCase());

  return (
    <>
      <section className="border-b border-line">
        <div className="shell grid gap-10 py-10 lg:grid-cols-12 lg:py-14">
          <div className="lg:col-span-8">
            <div className="flex animate-fade-up flex-wrap items-center gap-3">
              <span className="h-2 w-2 bg-safety" aria-hidden />
              <p className="label text-ink">Centro de despacho</p>
              <span className="hidden h-px flex-1 bg-line sm:block" aria-hidden />
              <p className="label w-full whitespace-nowrap sm:w-auto">{dateLabel}</p>
            </div>

            <h1 className="mt-6 animate-fade-up text-balance text-[2.65rem] font-black uppercase leading-[0.92] tracking-[-0.02em] sm:text-6xl lg:text-[4.5rem]">
              Lo que no
              <br />
              puede esperar<span className="text-safety">.</span>
            </h1>

            <p className="mt-6 max-w-xl animate-fade-up text-[15px] leading-relaxed text-ink-soft animate-delay-1">
              Cada incidencia de obra entra a una cola ordenada por riesgo, bloqueo y cronograma.
              La IA analiza y recomienda; el responsable confirma la prioridad y ejecuta.
            </p>

            <div className="mt-8 flex animate-fade-up flex-wrap items-center gap-3 animate-delay-2">
              <Link href="/incidencias/nueva" className="btn btn-primary">
                Reportar incidencia
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/incidencias" className="btn btn-ghost">
                Ver todas las incidencias
              </Link>
            </div>

            <p className="mt-6 flex animate-fade-up items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-steel animate-delay-3">
              <span className="h-1.5 w-1.5 bg-low" aria-hidden />
              Datos de prueba · Sin información confidencial
            </p>
          </div>

          <aside className="animate-fade-up lg:col-span-4 animate-delay-1">
            <div className="blueprint relative border border-ink/25 p-5">
              <span className="absolute -top-2 left-4 bg-paper px-2 font-mono text-[9px] uppercase tracking-[0.2em] text-steel">
                Ahora en obra
              </span>

              <div className="flex items-end gap-4">
                <span className="text-[5.5rem] font-black leading-[0.8] tracking-[-0.04em]">
                  {String(stats.critical).padStart(2, "0")}
                </span>
                <div className="pb-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-soft">
                    críticas abiertas
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {stats.high} de prioridad alta
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-ink/20 pt-4">
                <div>
                  <p className="text-2xl font-extrabold leading-none">{stats.open}</p>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                    Abiertas
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold leading-none text-safety">
                    {stats.unconfirmed}
                  </p>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                    Sin confirmar
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold leading-none">{stats.resolved_last_7d}</p>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                    Resueltas 7d
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-steel">
              <span>Prioridad = reglas + confirmación humana</span>
              <Link href="/arquitectura" className="inline-flex items-center gap-1 hover:text-ink">
                Ver método
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </p>
          </aside>
        </div>
      </section>

      <section className="shell py-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="label">Cola de atención</p>
                <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-tight">
                  {queue.length > 0 ? "Riesgo alto y crítico" : "Incidencias abiertas"}
                </h2>
              </div>
              <Link
                href="/incidencias"
                className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-steel hover:text-ink"
              >
                {open.length} abiertas · Ver todas
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-5 space-y-2.5">
              {visibleQueue.length > 0 ? (
                visibleQueue.map((incident, index) => (
                  <IncidentRow key={incident.id} incident={incident} index={index} />
                ))
              ) : (
                <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
                  <Check className="h-8 w-8 text-low" />
                  <p className="text-lg font-semibold">No hay incidencias abiertas.</p>
                  <p className="max-w-sm text-sm text-steel">
                    Cuando se reporte un problema, aparecerá aquí con su prioridad y las acciones
                    sugeridas.
                  </p>
                  <Link href="/incidencias/nueva" className="btn btn-ghost mt-1">
                    Reportar la primera
                  </Link>
                </div>
              )}
            </div>

            <div className="mt-5 border border-line bg-paper-raised">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
                <p className="label text-ink">Cómo se prioriza esta cola</p>
                <Link
                  href="/arquitectura"
                  className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-steel hover:text-ink"
                >
                  Ver reglas
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 px-4 py-3">
                {[
                  ["Riesgo", 45],
                  ["Bloqueo", 25],
                  ["Cronograma", 15],
                  ["Calidad", 15],
                  ["Costo", 5],
                  ["Reincidencia", 5],
                  ["Verificable", 5],
                ].map(([label, points]) => (
                  <span
                    key={label}
                    className="inline-flex items-baseline gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-steel"
                  >
                    <span className="font-semibold text-ink">+{points}</span>
                    {label}
                  </span>
                ))}
              </div>
              <p className="border-t border-line/70 px-4 py-2 font-mono text-[9px] uppercase tracking-[0.08em] text-steel">
                Umbrales: 0–19 baja · 20–44 media · 45–69 alta · 70–100 crítica. La IA no cambia el
                puntaje.
              </p>
            </div>
          </div>

          <aside className="space-y-5 lg:col-span-4">
            <div className="panel">
              <div className="panel-head">
                <p className="label text-ink">Tablero de turno</p>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-steel">
                  {stats.total} total
                </span>
              </div>

              <div className="px-4 py-4">
                <div className="data-row">
                  <span className="data-key">Abiertas</span>
                  <span className="data-value">{stats.open}</span>
                </div>
                <div className="data-row">
                  <span className="data-key">Críticas</span>
                  <span className="data-value text-critical">{stats.critical}</span>
                </div>
                <div className="data-row">
                  <span className="data-key">Altas</span>
                  <span className="data-value text-high">{stats.high}</span>
                </div>
                <div className="data-row">
                  <span className="data-key">Prioridad sin confirmar</span>
                  <span className="data-value text-safety">{stats.unconfirmed}</span>
                </div>
                <div className="data-row">
                  <span className="data-key">Resueltas</span>
                  <span className="data-value">{stats.resolved}</span>
                </div>
              </div>

              <div className="border-t border-line px-4 py-4">
                <div className="flex items-center justify-between">
                  <p className="label">Distribución abierta</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                    por prioridad
                  </p>
                </div>
                <div className="mt-3 flex h-2.5 w-full overflow-hidden bg-line/50" aria-hidden>
                  {PRIORITY_ORDER.map((priority) => {
                    const value = stats.byPriority[priority];
                    if (value === 0) return null;
                    return (
                      <span
                        key={priority}
                        style={{
                          width: `${(value / openTotal) * 100}%`,
                          backgroundColor: PRIORITY_META[priority].hex,
                        }}
                      />
                    );
                  })}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {PRIORITY_ORDER.map((priority) => (
                    <div
                      key={priority}
                      className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-steel"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <PriorityDot priority={priority} />
                        {PRIORITY_META[priority].label}
                      </span>
                      <span className="text-ink">{stats.byPriority[priority]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <p className="label text-ink">Cobertura por obra</p>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-steel">
                  abiertas
                </span>
              </div>
              <div className="space-y-4 px-4 py-4">
                {stats.byProject.map((project) => {
                  const max = Math.max(...stats.byProject.map((item) => item.open), 1);
                  return (
                    <div key={project.id}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="truncate text-[13px] font-medium">{project.name}</p>
                        <p className="font-mono text-[11px] text-ink">{project.open}</p>
                      </div>
                      <div className="mt-2 h-1.5 w-full bg-line/50">
                        <div
                          className="h-1.5 bg-ink"
                          style={{ width: `${(project.open / max) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="shell pb-6">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="panel lg:col-span-8">
            <div className="panel-head">
              <p className="label text-ink">Últimos movimientos</p>
              <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-steel">
                bitácora
              </span>
            </div>
            <ol className="divide-y divide-line/70">
              {stats.recentEvents.map((event) => (
                <li key={event.id} className="flex gap-4 px-4 py-3.5">
                  <span className="w-24 shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-steel">
                    {formatDateTime(event.created_at)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-safety">
                      {event.code} · {event.type}
                    </p>
                    <p className="mt-1 text-[13px] leading-snug text-ink-soft">{event.message}</p>
                    <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                      {event.actor}
                    </p>
                  </div>
                </li>
              ))}
              {stats.recentEvents.length === 0 ? (
                <li className="px-4 py-6 text-sm text-steel">Todavía no hay movimientos.</li>
              ) : null}
            </ol>
          </div>

          <div className="lg:col-span-4">
            <div className="border border-ink bg-ink p-5 text-paper">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/50">
                Cómo decide el sistema
              </p>
              <ol className="mt-4 space-y-4">
                {[
                  {
                    icon: Scan,
                    title: "Analiza",
                    text: "Clasifica el reporte, lo resume y detecta información faltante.",
                  },
                  {
                    icon: Brain,
                    title: "Prioriza",
                    text: "Aplica reglas públicas de riesgo, bloqueo y cronograma.",
                  },
                  {
                    icon: Check,
                    title: "Actúa",
                    text: "Recomienda acciones y espera la confirmación del responsable.",
                  },
                ].map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="mt-0.5 font-mono text-[10px] text-safety-light">
                      0{index + 1}
                    </span>
                    <div>
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <step.icon className="h-4 w-4 text-safety-light" />
                        {step.title}
                      </p>
                      <p className="mt-1 text-[13px] leading-snug text-paper/65">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link
                href="/arquitectura"
                className="mt-5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-safety-light hover:text-white"
              >
                Ver arquitectura y contratos
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="panel">
              <div className="panel-head">
                <p className="label text-ink">Ficha técnica</p>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-steel">
                  MVP
                </span>
              </div>
              <div className="px-4 py-2">
                <div className="data-row">
                  <span className="data-key">Prioridad</span>
                  <span className="data-value text-[12px]">Reglas · 7 factores</span>
                </div>
                <div className="data-row">
                  <span className="data-key">IA</span>
                  <span className="data-value text-[12px]">LLM opcional + fallback</span>
                </div>
                <div className="data-row">
                  <span className="data-key">Datos</span>
                  <span className="data-value text-[12px]">SQLite local · prueba</span>
                </div>
                <div className="data-row">
                  <span className="data-key">Pruebas</span>
                  <span className="data-value text-[12px]">14/14</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
