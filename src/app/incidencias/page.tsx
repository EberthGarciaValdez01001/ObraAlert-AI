import Link from "next/link";
import { IncidentRow } from "@/components/incident-row";
import { Clipboard, XIcon } from "@/components/icons";
import { PRIORITY_META, PRIORITY_ORDER, STATUS_META } from "@/lib/format";
import { listIncidents, listProjects } from "@/lib/repo";
import type { Priority, Status } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Incidencias" };

const STATUSES: Status[] = ["pendiente", "en_revision", "en_proceso", "resuelto"];

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function IncidentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const status = first(params.status) || "todas";
  const priority = first(params.priority) || "todas";
  const project = first(params.project) || "todas";
  const q = first(params.q);

  const projects = listProjects();
  const incidents = listIncidents({ status, priority, projectId: project, q });
  const open = incidents.filter((incident) => incident.status !== "resuelto").length;
  const hasFilters = status !== "todas" || priority !== "todas" || project !== "todas" || Boolean(q);

  return (
    <>
      <section className="border-b border-line">
        <div className="shell py-10 lg:py-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="label">Registro de obra</p>
              <h1 className="mt-3 text-4xl font-black uppercase tracking-[-0.02em] sm:text-5xl">
                Incidencias
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
                Todo lo reportado en campo, ordenado por prioridad. Cada fila muestra la sugerencia
                de la IA y la decisión que quedó registrada.
              </p>
            </div>

            <div className="flex items-end gap-6">
              <div className="text-right">
                <p className="text-4xl font-black leading-none">{open}</p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-steel">
                  Abiertas
                </p>
              </div>
              <div className="text-right">
                <p className="text-4xl font-black leading-none">{incidents.length}</p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-steel">
                  En vista
                </p>
              </div>
              <Link href="/incidencias/nueva" className="btn btn-primary">
                Reportar
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="shell py-8">
        <form
          method="get"
          action="/incidencias"
          className="panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-12"
        >
          <div className="lg:col-span-4">
            <label htmlFor="q" className="label">
              Buscar
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Código, título o descripción"
              className="field mt-1.5"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="status" className="label">
              Estado
            </label>
            <select id="status" name="status" defaultValue={status} className="field mt-1.5">
              <option value="todas">Todos</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_META[value].label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="priority" className="label">
              Prioridad
            </label>
            <select id="priority" name="priority" defaultValue={priority} className="field mt-1.5">
              <option value="todas">Todas</option>
              {PRIORITY_ORDER.map((value: Priority) => (
                <option key={value} value={value}>
                  {PRIORITY_META[value].label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="project" className="label">
              Obra
            </label>
            <select id="project" name="project" defaultValue={project} className="field mt-1.5">
              <option value="todas">Todas</option>
              {projects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2 lg:col-span-2">
            <button type="submit" className="btn btn-ink flex-1">
              Filtrar
            </button>
            {hasFilters ? (
              <Link
                href="/incidencias"
                className="btn btn-ghost"
                aria-label="Limpiar filtros"
                title="Limpiar filtros"
              >
                <XIcon className="h-4 w-4" />
              </Link>
            ) : null}
          </div>
        </form>

        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-steel">
            {incidents.length} resultado{incidents.length === 1 ? "" : "s"}
            {hasFilters ? " con filtros" : ""}
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-steel">
            Orden: prioridad y fecha
          </p>
        </div>

        <div className="mt-3 space-y-2.5">
          {incidents.length > 0 ? (
            incidents.map((incident, index) => (
              <IncidentRow
                key={incident.id}
                incident={incident}
                index={index}
                showScore={false}
              />
            ))
          ) : (
            <div className="panel flex flex-col items-center gap-3 px-6 py-16 text-center">
              <Clipboard className="h-8 w-8 text-steel" />
              <p className="text-lg font-semibold">No hay incidencias con esos filtros.</p>
              <p className="max-w-sm text-sm text-steel">
                Ajusta la búsqueda o reporta una incidencia nueva para empezar.
              </p>
              <div className="mt-1 flex gap-2">
                <Link href="/incidencias" className="btn btn-ghost">
                  Limpiar filtros
                </Link>
                <Link href="/incidencias/nueva" className="btn btn-primary">
                  Reportar incidencia
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
