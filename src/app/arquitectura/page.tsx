import Link from "next/link";
import { ArrowRight, Brain, Check, Layers, Scan, ShieldCheck } from "@/components/icons";
import { PriorityDot } from "@/components/priority-badge";
import { PRIORITY_META, PRIORITY_ORDER } from "@/lib/format";

export const metadata = { title: "Arquitectura y agentes" };

const ANALYST_CONTRACT = `{
  "category": "seguridad",
  "title": "Andamio sin baranda en el bloque C",
  "summary": "El andamio perimetral no tiene baranda ni malla...",
  "involved": ["andamio", "baranda", "cuadrilla"],
  "missing_info": ["Registro fotográfico del problema."],
  "signals": {
    "safety_risk": true,
    "work_stoppage": true,
    "schedule_impact": false,
    "cost_impact": false,
    "quality_rework": false,
    "recurrence": false
  }
}`;

const PRIORITY_CONTRACT = `{
  "priority": "critica",
  "score": 75,
  "stop_work": true,
  "factors": [
    { "key": "safety_risk",   "points": 45, "earned": 45 },
    { "key": "work_stoppage", "points": 25, "earned": 25 },
    { "key": "specificity",   "points": 5,  "earned": 5  }
  ],
  "rationale": "La prioridad se sustenta en riesgo para las personas..."
}`;

const RECOMMENDATION_CONTRACT = `{
  "actions": [
    {
      "action": "Suspender el trabajo en la zona afectada.",
      "owner_role": "Responsable de seguridad",
      "why": "Riesgo para las personas con bloqueo de actividad."
    }
  ],
  "suggested_owner_role": "Responsable de seguridad",
  "next_step": "Delimitar la zona y confirmar la suspensión.",
  "verification": ["Registrar evidencia fotográfica de la verificación."],
  "rationale": "Son sugerencias: el responsable de obra decide y firma."
}`;

const RULES = [
  { label: "Riesgo para las personas", points: 45, note: "Términos de seguridad o categoría seguridad." },
  { label: "Bloqueo o paralización", points: 25, note: "La actividad no puede continuar." },
  { label: "Impacto en cronograma", points: 15, note: "Retraso o fecha comprometida." },
  { label: "Calidad y reproceso", points: 15, note: "Trabajo ejecutado que debe rehacerse." },
  { label: "Impacto económico", points: 5, note: "Sobrecostos, multas o penalidades." },
  { label: "Reincidencia", points: 5, note: "El problema ya ocurrió antes." },
  { label: "Información verificable", points: 5, note: "Ubicación, magnitud o fecha concreta." },
];

const STACK = [
  {
    layer: "Interfaz",
    tool: "Next.js 16 + Tailwind CSS",
    detail: "Panel, registro, detalle y esta documentación. Server Components para leer datos.",
  },
  {
    layer: "Dominio",
    tool: "TypeScript + motor de reglas",
    detail: "Prioridad determinística, contratos JSON y validación de respuestas del LLM.",
  },
  {
    layer: "Agentes",
    tool: "LLM compatible con OpenAI (opcional)",
    detail: "Analista y recomendador. Si no hay clave o falla, se usan plantillas locales.",
  },
  {
    layer: "Persistencia",
    tool: "SQLite (node:sqlite)",
    detail: "Proyectos, incidencias, acciones y eventos. Capa de repositorio lista para Postgres.",
  },
  {
    layer: "Entrega",
    tool: "GitHub + app funcionando",
    detail: "Un comando para correr, datos de prueba incluidos y sin claves en el repositorio.",
  },
];

export default function ArchitecturePage() {
  return (
    <>
      <section className="border-b border-line">
        <div className="shell py-10 lg:py-14">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="label">Dossier técnico</p>
              <h1 className="mt-4 text-balance text-4xl font-black uppercase leading-[0.95] tracking-[-0.02em] sm:text-6xl">
                Un agente que
                <br />
                no decide por ti<span className="text-safety">.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
                ObraAlert AI separa tres responsabilidades: comprender el reporte, calcular la
                prioridad con reglas públicas y recomendar acciones. La persona confirma la
                prioridad y ejecuta. Cada resultado se puede explicar y verificar.
              </p>
            </div>

            <div className="lg:col-span-4">
              <div className="blueprint border border-ink/25 p-5">
                <p className="label">Principio de diseño</p>
                <p className="mt-3 text-2xl font-extrabold leading-tight">
                  La IA sugiere.
                  <br />
                  La persona firma.
                </p>
                <ul className="mt-4 space-y-2 border-t border-ink/20 pt-4 text-[12px] leading-snug text-ink-soft">
                  <li className="flex gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-low" />
                    Prioridad calculada sin LLM.
                  </li>
                  <li className="flex gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-low" />
                    Análisis original y decisión humana guardados por separado.
                  </li>
                  <li className="flex gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-low" />
                    Sin claves ni datos personales en el repositorio.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="shell py-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="label">Flujo</p>
            <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-tight">
              Del reporte a la acción
            </h2>
          </div>
          <p className="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-steel sm:block">
            Orquestador + 3 agentes + reglas
          </p>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-5">
          {[
            {
              icon: Scan,
              step: "Entrada",
              title: "Reporte de campo",
              text: "Obra, descripción, reportante y foto opcional.",
            },
            {
              icon: Brain,
              step: "Agente 01",
              title: "Analista",
              text: "Categoría, resumen, involucrados, datos faltantes y señales.",
            },
            {
              icon: ShieldCheck,
              step: "Motor",
              title: "Priorizador",
              text: "Suma puntos por riesgo, bloqueo, cronograma y calidad.",
            },
            {
              icon: Check,
              step: "Agente 03",
              title: "Recomendador",
              text: "Acciones concretas, rol responsable y verificación.",
            },
            {
              icon: Layers,
              step: "Humano",
              title: "Decisión",
              text: "El responsable confirma o corrige. Queda en el historial.",
            },
          ].map((item) => (
            <div key={item.title} className="panel flex flex-col p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-safety">
                  {item.step}
                </span>
                <item.icon className="h-4 w-4 text-steel" />
              </div>
              <p className="mt-3 text-sm font-bold">{item.title}</p>
              <p className="mt-1 text-[12px] leading-snug text-ink-soft">{item.text}</p>
            </div>
          ))}
        </div>

        <p className="mt-3 font-mono text-[9px] uppercase leading-relaxed tracking-[0.08em] text-steel">
          La prioridad se calcula siempre con el motor de reglas. El LLM puede enriquecer el análisis
          y las recomendaciones, pero no puede cambiar el puntaje.
        </p>
      </section>

      <section className="border-y border-line bg-paper-raised">
        <div className="shell py-10">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="label">Reglas publicadas</p>
              <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-tight">
                Cómo se calcula la prioridad
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                Siete señales, puntos fijos y umbrales explícitos. Cualquier persona puede reproducir
                el resultado leyendo el reporte. Los pesos se ajustan por configuración, no por
                prompt.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {PRIORITY_ORDER.map((priority) => (
                  <span key={priority} className="chip">
                    <PriorityDot priority={priority} />
                    {PRIORITY_META[priority].label}
                  </span>
                ))}
              </div>
              <div className="mt-4 border border-line bg-paper p-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-steel">
                  Umbrales
                </p>
                <p className="mt-1 text-sm">
                  0–19 baja · 20–44 media · 45–69 alta · 70–100 crítica
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="panel">
                <div className="panel-head">
                  <p className="label text-ink">Factores y puntos</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                    máximo 100
                  </p>
                </div>
                <ul className="divide-y divide-line/70">
                  {RULES.map((rule) => (
                    <li key={rule.label} className="flex items-center gap-4 px-4 py-3">
                      <span className="w-10 shrink-0 font-mono text-sm font-semibold text-ink">
                        +{rule.points}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium">{rule.label}</p>
                        <p className="text-[11px] leading-snug text-steel">{rule.note}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="shell py-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="label">Contratos</p>
            <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-tight">
              Qué devuelve cada agente
            </h2>
          </div>
          <p className="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-steel sm:block">
            JSON validado antes de guardar
          </p>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          {[
            { title: "01 · Analista", code: ANALYST_CONTRACT },
            { title: "02 · Priorizador", code: PRIORITY_CONTRACT },
            { title: "03 · Recomendador", code: RECOMMENDATION_CONTRACT },
          ].map((contract) => (
            <div key={contract.title} className="panel flex flex-col">
              <div className="panel-head">
                <p className="label text-ink">{contract.title}</p>
                <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                  JSON
                </span>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-[10px] leading-relaxed text-ink-soft">
                {contract.code}
              </pre>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line">
        <div className="shell py-10">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="label">Uso de IA</p>
              <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-tight">
                Dónde interviene y dónde no
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                El repositorio declara qué parte corre en cada herramienta, como piden las bases.
                Sin clave de API, la aplicación funciona igual con el motor de reglas.
              </p>
              <div className="mt-5 border border-ink bg-ink p-4 text-paper">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/50">
                  Límites explícitos
                </p>
                <ul className="mt-3 space-y-2 text-[12px] leading-snug text-paper/80">
                  <li>No certifica la seguridad de una obra.</li>
                  <li>No ordena trabajos ni reemplaza una inspección.</li>
                  <li>No inventa datos: si falta información, la lista.</li>
                  <li>No cambia la prioridad calculada por reglas.</li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="space-y-3">
                {STACK.map((item) => (
                  <div key={item.layer} className="panel flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:gap-6">
                    <p className="w-28 shrink-0 font-mono text-[9px] uppercase tracking-[0.12em] text-safety">
                      {item.layer}
                    </p>
                    <div>
                      <p className="text-sm font-semibold">{item.tool}</p>
                      <p className="mt-0.5 text-[12px] leading-snug text-ink-soft">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="shell py-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="label">Datos</p>
            <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-tight">
              Cuatro tablas, una decisión trazable
            </h2>
            <div className="mt-4 overflow-x-auto border border-line bg-paper-raised">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-paper">
                    <th className="px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-steel">
                      Tabla
                    </th>
                    <th className="px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-steel">
                      Qué guarda
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["projects", "Obra, ubicación y descripción."],
                    ["incidents", "Reporte, prioridad IA, prioridad confirmada, estado y foto."],
                    ["actions", "Acciones sugeridas, rol responsable y si se ejecutaron."],
                    ["events", "Bitácora: análisis, prioridad, asignación, estado y notas."],
                  ].map(([table, detail]) => (
                    <tr key={table} className="border-b border-line/70 last:border-b-0">
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-ink">
                        {table}
                      </td>
                      <td className="px-3 py-2.5 text-ink-soft">{detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 font-mono text-[9px] uppercase leading-relaxed tracking-[0.08em] text-steel">
              En incidents se guardan por separado ai_priority y confirmed_priority. Eso permite
              auditar qué sugirió la IA y qué decidió la persona.
            </p>
          </div>

          <div className="lg:col-span-5">
            <p className="label">Viabilidad</p>
            <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-tight">
              Qué falta para un piloto
            </h2>
            <ul className="mt-4 space-y-3">
              {[
                "Reemplazar SQLite por Postgres o Supabase para multiusuario.",
                "Autenticación con roles: reportante, residente, seguridad y calidad.",
                "Carga de fotos a almacenamiento y validación en campo.",
                "Notificaciones por correo o WhatsApp para prioridad crítica.",
                "Tablero de indicadores por obra y tiempo de primera respuesta.",
              ].map((item, index) => (
                <li key={item} className="flex gap-3">
                  <span className="font-mono text-[10px] text-safety">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="text-[13px] leading-snug text-ink-soft">{item}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-[12px] leading-relaxed text-steel">
              Costo del MVP: hosting y base de datos gratuitos o de bajo costo; el LLM es opcional y
              se puede limitar por incidencia. El motor de reglas no tiene costo por uso.
            </p>
          </div>
        </div>
      </section>

      <section className="shell pb-12">
        <div className="flex flex-col items-start justify-between gap-4 border border-ink bg-paper-raised px-5 py-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-lg font-extrabold uppercase tracking-tight">
              Ver el flujo completo en una incidencia
            </p>
            <p className="mt-1 text-[13px] text-ink-soft">
              Reporta un caso nuevo y observa cómo cambia la prioridad y el sello humano.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/incidencias/nueva" className="btn btn-primary">
              Reportar incidencia
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/incidencias" className="btn btn-ghost">
              Ver registro
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
