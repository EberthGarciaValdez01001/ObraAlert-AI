"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Camera, MapPin, Spinner } from "@/components/icons";
import { CATEGORY_LABEL } from "@/lib/format";
import type { Category, Project } from "@/lib/types";

const CATEGORIES: Category[] = [
  "materiales",
  "mano_de_obra",
  "planificacion",
  "equipos",
  "calidad",
  "seguridad",
  "otros",
];

const EXAMPLES: Array<{
  label: string;
  title: string;
  category: Category;
  description: string;
}> = [
  {
    label: "Seguridad crítica",
    title: "Andamio sin baranda en el bloque C",
    category: "seguridad",
    description:
      "En el frente del bloque C, nivel 3, el andamio perimetral no tiene baranda ni malla de protección. La cuadrilla sigue trabajando en el borde de la losa y hay riesgo de caída. Se debe detener la actividad hasta colocar la protección completa.",
  },
  {
    label: "Materiales atrasados",
    title: "Acero sin entregar para el vaciado del viernes",
    category: "materiales",
    description:
      "El proveedor no ha entregado el acero para el vaciado programado del viernes. La cuadrilla no puede continuar con el armado y el retraso ya afecta el cronograma de la semana.",
  },
  {
    label: "Calidad media",
    title: "Fisuras en el tarrajeo del pasillo",
    category: "calidad",
    description:
      "Aparecieron fisuras en el tarrajeo del pasillo del piso 2, junto a la junta entre muros. No hay riesgo visible, pero el acabado no cumple con lo revisado y podría requerir reproceso antes de la entrega.",
  },
];

export function NewIncidentForm({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [reportedBy, setReportedBy] = useState("Ing. Rosa Quispe");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [error, setError] = useState("");

  const pending = status === "submitting";

  function applyExample(example: (typeof EXAMPLES)[number]) {
    setTitle(example.title);
    setCategory(example.category);
    setDescription(example.description);
    setError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!projectId) {
      setError("Selecciona la obra donde ocurrió la incidencia.");
      return;
    }
    if (description.trim().length < 12) {
      setError("Describe el problema con al menos 12 caracteres.");
      return;
    }

    setStatus("submitting");
    try {
      const response = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          reportedBy: reportedBy.trim(),
          title: title.trim(),
          description: description.trim(),
          category: category || null,
          photoUrl: photoUrl.trim(),
        }),
      });

      const data = (await response.json()) as {
        incident?: { id: string };
        error?: string;
      };

      if (!response.ok || !data.incident) {
        throw new Error(data.error ?? "No se pudo registrar la incidencia.");
      }

      router.push(`/incidencias/${data.incident.id}`);
      router.refresh();
    } catch (submitError) {
      setStatus("error");
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo registrar la incidencia. Intenta nuevamente.",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="panel">
      <div className="panel-head">
        <p className="label text-ink">Datos del reporte</p>
        <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-steel">
          Campos con * obligatorios
        </p>
      </div>

      <div className="space-y-5 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="project" className="label">
              Obra *
            </label>
            <select
              id="project"
              required
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
              className="field mt-1.5"
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="reportedBy" className="label">
              Quién reporta *
            </label>
            <input
              id="reportedBy"
              required
              value={reportedBy}
              onChange={(event) => setReportedBy(event.target.value)}
              className="field mt-1.5"
              placeholder="Nombre y rol"
            />
          </div>
        </div>

        <div>
          <label htmlFor="title" className="label">
            Titular breve <span className="normal-case tracking-normal">(opcional)</span>
          </label>
          <input
            id="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="field mt-1.5"
            placeholder="Ej. Andamio sin baranda en el bloque C"
            maxLength={90}
          />
          <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
            Si lo dejas vacío, el analista propone uno.
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="description" className="label">
              Qué pasó *
            </label>
            <span
              className={`font-mono text-[9px] uppercase tracking-[0.1em] ${
                description.trim().length < 12 ? "text-steel" : "text-low"
              }`}
            >
              {description.trim().length} caracteres
            </span>
          </div>
          <textarea
            id="description"
            required
            rows={7}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="field mt-1.5 resize-y leading-relaxed"
            placeholder="Incluye ubicación (piso, bloque, eje), qué actividad está afectada y desde cuándo ocurre."
          />
          <p className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-snug text-steel">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Un reporte con ubicación y actividad afectada permite priorizar mejor.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="label">
              Categoría
            </label>
            <select
              id="category"
              value={category}
              onChange={(event) => setCategory(event.target.value as Category | "")}
              className="field mt-1.5"
            >
              <option value="">Detectar automáticamente</option>
              {CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {CATEGORY_LABEL[value]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="photoUrl" className="label">
              Foto (enlace opcional)
            </label>
            <div className="relative mt-1.5">
              <Camera className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel" />
              <input
                id="photoUrl"
                type="url"
                value={photoUrl}
                onChange={(event) => setPhotoUrl(event.target.value)}
                className="field pl-9"
                placeholder="https://..."
              />
            </div>
          </div>
        </div>

        <div className="border-t border-line pt-4">
          <p className="label">Probar con un caso de demo</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example.label}
                type="button"
                onClick={() => applyExample(example)}
                className="chip hover:border-ink hover:text-ink"
              >
                {example.label}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="border border-critical bg-critical/5 px-3 py-2.5 text-[13px] leading-snug text-critical"
          >
            {error}
          </div>
        ) : null}

        {pending ? (
          <div className="blueprint border border-ink/25 p-4" aria-live="polite">
            <div className="relative h-1 w-full overflow-hidden bg-ink/10">
              <span className="absolute inset-y-0 left-0 w-1/3 animate-scan bg-safety" />
            </div>
            <ul className="mt-4 space-y-2">
              {["Analista: clasifica y resume", "Priorizador: aplica reglas", "Recomendador: propone acciones"].map(
                (step, index) => (
                  <li
                    key={step}
                    className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft"
                    style={{ animationDelay: `${index * 120}ms` }}
                  >
                    <Spinner className="h-3.5 w-3.5 text-safety" />
                    {step}
                  </li>
                ),
              )}
            </ul>
            <p className="mt-3 text-[12px] text-steel">
              Esto puede tomar unos segundos si el LLM está configurado. Sin LLM, el motor de reglas
              responde de inmediato.
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
              Se guarda el análisis de IA y tu decisión por separado.
            </p>
            <button type="submit" className="btn btn-primary" disabled={pending}>
              Registrar y analizar
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
