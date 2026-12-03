import Link from "next/link";
import { NewIncidentForm } from "@/components/new-incident-form";
import { ArrowUpRight, Brain, Check, Scan, ShieldCheck } from "@/components/icons";
import { listProjects } from "@/lib/repo";

export const dynamic = "force-dynamic";

export const metadata = { title: "Reportar incidencia" };

export default function NewIncidentPage() {
  const projects = listProjects();

  return (
    <>
      <section className="border-b border-line">
        <div className="shell py-10 lg:py-12">
          <Link
            href="/incidencias"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-steel hover:text-ink"
          >
            ← Volver a incidencias
          </Link>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="label">Parte de obra</p>
              <h1 className="mt-3 text-4xl font-black uppercase tracking-[-0.02em] sm:text-5xl">
                Reportar incidencia
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
                Describe qué pasó y qué actividad está afectada. El sistema clasifica el reporte,
                calcula la prioridad con reglas y propone acciones. Tú confirmas la decisión.
              </p>
            </div>
            <span className="chip">
              <span className="h-1.5 w-1.5 bg-low" aria-hidden />
              Datos de prueba
            </span>
          </div>
        </div>
      </section>

      <section className="shell py-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <NewIncidentForm projects={projects} />
          </div>

          <aside className="space-y-5 lg:col-span-5">
            <div className="border border-ink bg-ink p-5 text-paper">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/50">
                Qué pasa al enviar
              </p>
              <ol className="mt-4 space-y-4">
                {[
                  {
                    icon: Scan,
                    title: "Analista",
                    text: "Clasifica, resume e identifica la información que falta.",
                  },
                  {
                    icon: Brain,
                    title: "Priorizador",
                    text: "Aplica reglas públicas de riesgo, bloqueo y cronograma.",
                  },
                  {
                    icon: Check,
                    title: "Recomendador",
                    text: "Propone acciones con rol responsable y forma de verificar.",
                  },
                ].map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="mt-0.5 font-mono text-[10px] text-safety-light">0{index + 1}</span>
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
              <p className="mt-5 border-t border-paper/15 pt-4 text-[12px] leading-relaxed text-paper/60">
                La IA no certifica seguridad ni decide por ti. Deja la prioridad y la acción final
                en manos del responsable de obra.
              </p>
            </div>

            <div className="panel p-5">
              <p className="flex items-center gap-2 label text-ink">
                <ShieldCheck className="h-4 w-4" />
                Antes de enviar
              </p>
              <ul className="mt-3 space-y-2.5 text-[13px] leading-snug text-ink-soft">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 bg-safety" aria-hidden />
                  Indica la ubicación: piso, bloque, eje o frente de trabajo.
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 bg-safety" aria-hidden />
                  Explica qué actividad está detenida o en riesgo.
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 bg-safety" aria-hidden />
                  No incluyas nombres, teléfonos ni datos personales reales.
                </li>
              </ul>
              <Link
                href="/arquitectura"
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-steel hover:text-ink"
              >
                Cómo se calcula la prioridad
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
