"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Brain,
  Camera,
  Check,
  Clock,
  MapPin,
  Scan,
  ShieldCheck,
  Spinner,
  XIcon,
} from "@/components/icons";
import { HazardBar, PriorityStamp, StatusChip } from "@/components/priority-badge";
import {
  CATEGORY_LABEL,
  PRIORITY_META,
  PRIORITY_ORDER,
  STATUS_META,
  formatDateTime,
} from "@/lib/format";
import type {
  IncidentDetail,
  Priority,
  Status,
  User,
} from "@/lib/types";

const STATUSES: Status[] = ["pendiente", "en_revision", "en_proceso", "resuelto"];

type Notice = { kind: "ok" | "error"; message: string } | null;

export function IncidentWorkspace({
  initialIncident,
  users,
}: {
  initialIncident: IncidentDetail;
  users: User[];
}) {
  const [incident, setIncident] = useState<IncidentDetail>(initialIncident);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [note, setNote] = useState("");

  const analysis = incident.analysis;
  const confirmed = Boolean(incident.confirmed_priority);

  async function mutate(
    key: string,
    url: string,
    method: string,
    body?: unknown,
    successMessage?: string,
  ) {
    setBusy(key);
    setNotice(null);
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as {
        incident?: IncidentDetail;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "No se pudo completar la acción.");
      }
      if (data.incident) setIncident(data.incident);
      if (successMessage) setNotice({ kind: "ok", message: successMessage });
      return true;
    } catch (error) {
      setNotice({
        kind: "error",
        message: error instanceof Error ? error.message : "No se pudo completar la acción.",
      });
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function toggleAction(actionId: string, nextDone: boolean) {
    const key = `action-${actionId}`;
    setBusy(key);
    setIncident((current) => ({
      ...current,
      actions: current.actions.map((action) =>
        action.id === actionId ? { ...action, done: nextDone ? 1 : 0 } : action,
      ),
    }));

    try {
      const response = await fetch(`/api/actions/${actionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: nextDone }),
      });
      if (!response.ok) throw new Error("No se pudo actualizar la acción.");
    } catch (error) {
      setIncident((current) => ({
        ...current,
        actions: current.actions.map((action) =>
          action.id === actionId ? { ...action, done: nextDone ? 0 : 1 } : action,
        ),
      }));
      setNotice({
        kind: "error",
        message: error instanceof Error ? error.message : "No se pudo actualizar la acción.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleNote(event: React.FormEvent) {
    event.preventDefault();
    if (note.trim().length < 3) return;
    const ok = await mutate(
      "note",
      `/api/incidents/${incident.id}/notes`,
      "POST",
      { message: note.trim() },
      "Nota registrada en el historial.",
    );
    if (ok) setNote("");
  }

  const doneActions = incident.actions.filter((action) => action.done).length;

  return (
    <>
      {notice ? (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 flex max-w-sm items-start gap-3 border px-4 py-3 text-[13px] shadow-lg ${
            notice.kind === "ok"
              ? "border-low bg-ink text-paper"
              : "border-critical bg-critical text-white"
          }`}
        >
          <span className="mt-0.5">
            {notice.kind === "ok" ? (
              <Check className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
          </span>
          <p className="leading-snug">{notice.message}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="ml-2 opacity-60 hover:opacity-100"
            aria-label="Cerrar aviso"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <section className="border-b border-line">
        <div className="shell py-8 lg:py-10">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-9">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-steel">
                <span className="text-ink">{incident.code}</span>
                <span aria-hidden>·</span>
                <span>{incident.project.name}</span>
                <span aria-hidden>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDateTime(incident.created_at)}
                </span>
              </div>

              <h1 className="mt-3 max-w-3xl text-balance text-3xl font-black leading-[1.05] tracking-[-0.02em] sm:text-4xl">
                {incident.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <StatusChip status={incident.status} />
                <span className="chip">{CATEGORY_LABEL[incident.category ?? "otros"]}</span>
                <span className="chip">
                  <MapPin className="h-3 w-3" />
                  {incident.project.location}
                </span>
                {incident.assignee ? (
                  <span className="chip">A cargo: {incident.assignee.name}</span>
                ) : (
                  <span className="chip border-dashed">Sin responsable</span>
                )}
                {confirmed ? (
                  <span className="chip border-low/50 text-low">
                    <ShieldCheck className="h-3 w-3" />
                    Prioridad confirmada
                  </span>
                ) : (
                  <span className="chip border-safety/50 text-safety">
                    <AlertTriangle className="h-3 w-3" />
                    Prioridad sin confirmar
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-start justify-between gap-4 lg:col-span-3 lg:justify-end">
              <div className="flex flex-col items-end gap-2">
                <PriorityStamp
                  priority={incident.priority}
                  score={incident.priority_source === "ia" ? incident.ai_score : null}
                />
                <button
                  type="button"
                  onClick={() =>
                    mutate(
                      "analyze",
                      `/api/incidents/${incident.id}/analyze`,
                      "POST",
                      undefined,
                      "Análisis actualizado.",
                    )
                  }
                  disabled={busy === "analyze"}
                  className="btn btn-ghost mt-1"
                >
                  {busy === "analyze" ? (
                    <Spinner className="h-3.5 w-3.5" />
                  ) : (
                    <Scan className="h-3.5 w-3.5" />
                  )}
                  {busy === "analyze" ? "Analizando" : "Reanalizar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="shell py-8">
        <div className="grid gap-8 lg:grid-cols-12">
            <article className="panel order-1 lg:col-span-8 lg:col-start-1 lg:row-start-1">
              <div className="panel-head">
                <p className="label text-ink">Reporte original</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-steel">
                  {incident.reported_by}
                </p>
              </div>
              <div className="p-5">
                <p className="text-[15px] leading-relaxed text-ink-soft">{incident.description}</p>

                <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">
                  <div>
                    <dt className="data-key">Obra</dt>
                    <dd className="mt-1 text-sm font-medium">{incident.project.name}</dd>
                  </div>
                  <div>
                    <dt className="data-key">Ubicación</dt>
                    <dd className="mt-1 text-sm font-medium">{incident.project.location}</dd>
                  </div>
                  <div>
                    <dt className="data-key">Reportado por</dt>
                    <dd className="mt-1 text-sm font-medium">{incident.reported_by}</dd>
                  </div>
                  <div>
                    <dt className="data-key">Última actualización</dt>
                    <dd className="mt-1 text-sm font-medium">
                      {formatDateTime(incident.updated_at)}
                    </dd>
                  </div>
                </dl>

                {incident.photo_url ? (
                  <a
                    href={incident.photo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 flex items-center gap-3 border border-line px-3 py-2.5 text-[12px] text-ink-soft hover:border-ink"
                  >
                    <Camera className="h-4 w-4 text-steel" />
                    Ver fotografía adjunta
                    <span className="ml-auto font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                      externo
                    </span>
                  </a>
                ) : null}
              </div>
            </article>

            {analysis ? (
              <article className="panel order-3 lg:col-span-8 lg:col-start-1 lg:row-start-2">
                <div className="panel-head">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-safety" />
                    <p className="label text-ink">Lectura de IA</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <span className="chip border-ink/30">
                      {analysis.meta.engine === "llm" ? "LLM" : "Motor de reglas"}
                    </span>
                    {analysis.meta.model ? (
                      <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                        {analysis.meta.model}
                      </span>
                    ) : null}
                    <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                      {formatDateTime(analysis.meta.generated_at)}
                    </span>
                  </div>
                </div>

                <div className="grid gap-5 border-b border-line p-5 sm:grid-cols-[150px_1fr]">
                  <div className="border border-line bg-paper px-4 py-3">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-steel">
                      Puntaje de reglas
                    </p>
                    <p className="mt-1 text-5xl font-black leading-none tracking-[-0.04em]">
                      {analysis.priority.score}
                      <span className="ml-1 text-base font-semibold text-steel">/100</span>
                    </p>
                    <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                      Confianza {Math.round(analysis.analysis.confidence * 100)}%
                    </p>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="label">Prioridad sugerida</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span
                            className={`text-xl font-extrabold uppercase tracking-tight ${PRIORITY_META[analysis.priority.priority].text}`}
                          >
                            {PRIORITY_META[analysis.priority.priority].label}
                          </span>
                          {analysis.priority.stop_work ? (
                            <span className="chip border-critical text-critical">
                              <AlertTriangle className="h-3 w-3" />
                              Suspensión sugerida
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <p className="max-w-[260px] font-mono text-[9px] uppercase leading-relaxed tracking-[0.08em] text-steel">
                        Calculada por reglas públicas. No la decide el LLM.
                      </p>
                    </div>

                    <div className="mt-4">
                      <div className="relative h-2 w-full bg-line/50">
                        <div className="absolute inset-0 flex" aria-hidden>
                          <span className="h-full bg-low" style={{ width: "20%" }} />
                          <span className="h-full bg-medium" style={{ width: "25%" }} />
                          <span className="h-full bg-high" style={{ width: "25%" }} />
                          <span className="h-full bg-critical" style={{ width: "30%" }} />
                        </div>
                        <span
                          className="absolute -top-1 h-4 w-0.5 bg-ink"
                          style={{ left: `${Math.min(100, analysis.priority.score)}%` }}
                          aria-hidden
                        />
                      </div>
                      <div className="mt-1 flex justify-between font-mono text-[8px] uppercase tracking-[0.08em] text-steel">
                        <span>0</span>
                        <span>20 media</span>
                        <span>45 alta</span>
                        <span>70 crítica</span>
                        <span>100</span>
                      </div>
                    </div>
                  </div>
                </div>

                {analysis.priority.stop_work ? (
                  <div className="flex items-start gap-3 border-b border-critical/30 bg-critical/5 px-5 py-4">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-critical" />
                    <div>
                      <p className="text-sm font-semibold text-critical">
                        El sistema sugiere suspender la actividad y verificar en campo.
                      </p>
                      <p className="mt-1 text-[13px] leading-snug text-ink-soft">
                        Es una alerta, no una orden. El responsable de seguridad debe confirmar la
                        medida antes de reanudar el trabajo.
                      </p>
                    </div>
                  </div>
                ) : null}

                <div className="divide-y divide-line">
                  <AgentSection
                    index="01"
                    title="Analista"
                    subtitle="Comprende y estructura el reporte"
                  >
                    <p className="text-[15px] leading-relaxed text-ink">{analysis.analysis.summary}</p>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="data-key">Categoría detectada</p>
                        <p className="mt-1 text-sm font-semibold">
                          {CATEGORY_LABEL[analysis.analysis.category]}
                        </p>
                      </div>
                      <div>
                        <p className="data-key">Elementos involucrados</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {analysis.analysis.involved.length > 0 ? (
                            analysis.analysis.involved.map((item) => (
                              <span key={item} className="chip">
                                {item}
                              </span>
                            ))
                          ) : (
                            <span className="text-sm text-steel">No identificados.</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {[
                        ["safety_risk", "Riesgo"],
                        ["work_stoppage", "Bloqueo"],
                        ["schedule_impact", "Cronograma"],
                        ["cost_impact", "Costo"],
                        ["quality_rework", "Reproceso"],
                        ["recurrence", "Reincidencia"],
                      ].map(([key, label]) => {
                        const active =
                          analysis.analysis.signals[
                            key as keyof typeof analysis.analysis.signals
                          ];
                        return (
                          <span
                            key={key}
                            className={`chip ${
                              active ? "border-ink bg-ink text-paper" : "border-line text-steel/60"
                            }`}
                          >
                            {active ? "●" : "○"} {label}
                          </span>
                        );
                      })}
                    </div>

                    <div className="mt-5">
                      <p className="data-key">Información faltante para decidir</p>
                      {analysis.analysis.missing_info.length > 0 ? (
                        <ul className="mt-2 space-y-1.5">
                          {analysis.analysis.missing_info.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 text-[13px] leading-snug text-ink-soft"
                            >
                              <span className="mt-1.5 h-1 w-1 shrink-0 bg-safety" aria-hidden />
                              {item}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-[13px] text-steel">
                          El reporte tiene la información mínima.
                        </p>
                      )}
                    </div>
                  </AgentSection>

                  <AgentSection
                    index="02"
                    title="Priorizador"
                    subtitle="Aplica reglas verificables, no intuición"
                  >
                    <div className="space-y-2.5">
                      {analysis.priority.factors.map((factor) => {
                        const active = factor.earned > 0;
                        return (
                          <div
                            key={factor.key}
                            className={`border px-3 py-2.5 ${
                              active ? "border-line bg-paper" : "border-line/60 opacity-60"
                            }`}
                          >
                            <div className="flex items-baseline justify-between gap-3">
                              <p className="text-[13px] font-medium">{factor.label}</p>
                              <p className="shrink-0 font-mono text-[11px] text-steel">
                                <span className={active ? "text-ink" : ""}>
                                  +{factor.earned}
                                </span>
                                /{factor.points}
                              </p>
                            </div>
                            <div className="mt-1.5 h-1 w-full bg-line/50">
                              <div
                                className={`h-1 ${active ? "bg-ink" : "bg-transparent"}`}
                                style={{ width: `${(factor.earned / factor.points) * 100}%` }}
                              />
                            </div>
                            <p className="mt-1.5 font-mono text-[9px] uppercase leading-relaxed tracking-[0.06em] text-steel">
                              {factor.note}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 border-l-2 border-ink pl-3">
                      <p className="label">Justificación</p>
                      <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                        {analysis.priority.rationale}
                      </p>
                    </div>

                    <p className="mt-3 font-mono text-[9px] uppercase leading-relaxed tracking-[0.08em] text-steel">
                      Umbrales: 0–19 baja · 20–44 media · 45–69 alta · 70–100 crítica.
                    </p>
                  </AgentSection>

                  <AgentSection
                    index="03"
                    title="Recomendador"
                    subtitle="Convierte el análisis en acciones"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="data-key">Acciones sugeridas</p>
                      <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                        {doneActions}/{incident.actions.length} hechas
                      </p>
                    </div>

                    <ul className="mt-2 space-y-2">
                      {incident.actions.map((action, index) => {
                        const done = Boolean(action.done);
                        return (
                          <li key={action.id} className="flex items-start gap-3 border border-line px-3 py-3">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={done}
                              aria-label={action.description}
                              disabled={busy === `action-${action.id}`}
                              onClick={() => toggleAction(action.id, !done)}
                              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center border transition-colors ${
                                done
                                  ? "border-low bg-low text-white"
                                  : "border-ink/40 bg-transparent hover:border-ink"
                              }`}
                            >
                              {done ? <Check className="h-3.5 w-3.5" /> : null}
                            </button>
                            <div className="min-w-0">
                              <p
                                className={`text-[13px] leading-snug ${
                                  done ? "text-steel line-through" : "text-ink"
                                }`}
                              >
                                <span className="mr-1.5 font-mono text-[10px] text-steel">
                                  {String(index + 1).padStart(2, "0")}
                                </span>
                                {action.description}
                              </p>
                              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.08em] text-steel">
                                {action.owner_role} · {action.why || "Acción sugerida"}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="border border-ink bg-ink px-3 py-3 text-paper">
                        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-paper/50">
                          Siguiente paso
                        </p>
                        <p className="mt-1 text-[13px] leading-snug">
                          {analysis.recommendation.next_step}
                        </p>
                      </div>
                      <div className="border border-line px-3 py-3">
                        <p className="data-key">Responsable sugerido</p>
                        <p className="mt-1 text-sm font-semibold">
                          {analysis.recommendation.suggested_owner_role}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className="data-key">Cómo verificar el cierre</p>
                      <ul className="mt-2 space-y-1.5">
                        {analysis.recommendation.verification.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-[13px] leading-snug text-ink-soft"
                          >
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-low" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="mt-4 border-t border-line pt-3 text-[12px] leading-relaxed text-steel">
                      {analysis.recommendation.rationale}
                    </p>
                  </AgentSection>
                </div>

                <div className="border-t border-line bg-paper px-5 py-3">
                  <p className="font-mono text-[9px] uppercase leading-relaxed tracking-[0.08em] text-steel">
                    {analysis.meta.note} La decisión final queda en la persona responsable.
                  </p>
                </div>
              </article>
            ) : (
              <article className="panel order-3 p-8 text-center lg:col-span-8 lg:col-start-1 lg:row-start-2">
                <Brain className="mx-auto h-8 w-8 text-steel" />
                <p className="mt-3 text-lg font-semibold">Esta incidencia no tiene análisis.</p>
                <p className="mt-1 text-sm text-steel">
                  Ejecuta los agentes para clasificarla, priorizarla y obtener acciones.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    mutate(
                      "analyze",
                      `/api/incidents/${incident.id}/analyze`,
                      "POST",
                      undefined,
                      "Análisis generado.",
                    )
                  }
                  disabled={busy === "analyze"}
                  className="btn btn-primary mt-4"
                >
                  {busy === "analyze" ? (
                    <Spinner className="h-3.5 w-3.5" />
                  ) : (
                    <Scan className="h-3.5 w-3.5" />
                  )}
                  Analizar ahora
                </button>
              </article>
            )}

            <article className="panel order-4 lg:col-span-8 lg:col-start-1 lg:row-start-3">
              <div className="panel-head">
                <p className="label text-ink">Historial</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-steel">
                  {incident.events.length} movimientos
                </p>
              </div>
              <ol className="divide-y divide-line/70">
                {incident.events.map((event) => (
                  <li key={event.id} className="flex gap-4 px-4 py-3.5">
                    <div className="w-24 shrink-0">
                      <p className="font-mono text-[9px] uppercase tracking-[0.08em] text-steel">
                        {formatDateTime(event.created_at)}
                      </p>
                      <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-safety">
                        {event.type}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] leading-snug text-ink-soft">{event.message}</p>
                      <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                        {event.actor}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </article>

          <aside className="order-2 lg:order-none lg:col-span-4 lg:col-start-9 lg:row-span-3 lg:row-start-1">
            <div className="space-y-5 lg:sticky lg:top-24">
              <div className="panel">
                <div className="panel-head">
                  <p className="label text-ink">Sello de prioridad</p>
                  {incident.confirmed_priority ? (
                    <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-low">
                      confirmada
                    </span>
                  ) : (
                    <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-safety">
                      pendiente
                    </span>
                  )}
                </div>

                <div className="p-4">
                  <p className="text-[13px] leading-snug text-ink-soft">
                    La IA sugiere{" "}
                    <strong className="text-ink">
                      {incident.ai_priority ? PRIORITY_META[incident.ai_priority].label : "—"}
                    </strong>{" "}
                    {typeof incident.ai_score === "number" ? `(${incident.ai_score}/100)` : ""}.
                    Confirma o corrige. Tu decisión es la que ordena la cola.
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {PRIORITY_ORDER.map((priority: Priority) => {
                      const meta = PRIORITY_META[priority];
                      const active = incident.confirmed_priority === priority;
                      return (
                        <button
                          key={priority}
                          type="button"
                          disabled={busy === "priority"}
                          onClick={() =>
                            mutate(
                              "priority",
                              `/api/incidents/${incident.id}`,
                              "PATCH",
                              { confirmedPriority: priority },
                              `Prioridad confirmada como ${meta.label.toLowerCase()}.`,
                            )
                          }
                          className={`border px-2 py-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                            active
                              ? "border-2 font-semibold"
                              : "border-line hover:border-ink"
                          }`}
                          style={
                            active
                              ? { borderColor: meta.hex, color: meta.hex, backgroundColor: `${meta.hex}0D` }
                              : undefined
                          }
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>

                  {incident.confirmed_priority ? (
                    <div className="mt-4 flex items-center gap-4 border-t border-line pt-4">
                      <PriorityStamp priority={incident.confirmed_priority} />
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-steel">
                          Confirmada por
                        </p>
                        <p className="text-sm font-semibold">{incident.confirmed_by}</p>
                        <p className="font-mono text-[9px] uppercase tracking-[0.08em] text-steel">
                          {incident.confirmed_at ? formatDateTime(incident.confirmed_at) : ""}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 border-t border-line pt-3 font-mono text-[9px] uppercase leading-relaxed tracking-[0.08em] text-steel">
                      Sin confirmación humana. La prioridad mostrada es solo una sugerencia.
                    </p>
                  )}

                  {incident.confirmed_priority &&
                  incident.ai_priority &&
                  incident.confirmed_priority !== incident.ai_priority ? (
                    <p className="mt-2 border border-safety/40 bg-safety/5 px-2 py-1.5 font-mono text-[9px] uppercase tracking-[0.08em] text-safety">
                      Corregida por el responsable · IA sugería{" "}
                      {PRIORITY_META[incident.ai_priority].label.toLowerCase()}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <p className="label text-ink">Gestión</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-steel">
                    responsable y estado
                  </p>
                </div>

                <div className="space-y-4 p-4">
                  <div>
                    <label htmlFor="assignee" className="data-key">
                      Responsable
                    </label>
                    <select
                      id="assignee"
                      value={incident.assigned_to ?? ""}
                      disabled={busy === "assignee"}
                      onChange={(event) =>
                        mutate(
                          "assignee",
                          `/api/incidents/${incident.id}`,
                          "PATCH",
                          { assignedTo: event.target.value || null },
                          "Responsable actualizado.",
                        )
                      }
                      className="field mt-1.5"
                    >
                      <option value="">Sin asignar</option>
                      {users.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name} — {user.role}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <p className="data-key">Estado</p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      {STATUSES.map((status) => {
                        const active = incident.status === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            disabled={busy === "status"}
                            onClick={() =>
                              mutate(
                                "status",
                                `/api/incidents/${incident.id}`,
                                "PATCH",
                                { status },
                                `Estado cambiado a ${STATUS_META[status].label.toLowerCase()}.`,
                              )
                            }
                            className={`border px-2 py-2 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                              active
                                ? "border-ink bg-ink text-paper"
                                : "border-line text-ink-soft hover:border-ink"
                            }`}
                          >
                            {STATUS_META[status].label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <form onSubmit={handleNote} className="panel">
                <div className="panel-head">
                  <label htmlFor="note" className="label text-ink">
                    Registrar nota
                  </label>
                  <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-steel">
                    va al historial
                  </span>
                </div>
                <div className="p-4">
                  <textarea
                    id="note"
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    className="field resize-y leading-relaxed"
                    placeholder="Ej. Se verificó en campo y se coordinó con el proveedor."
                  />
                  <button
                    type="submit"
                    disabled={busy === "note" || note.trim().length < 3}
                    className="btn btn-ink mt-2 w-full disabled:opacity-50"
                  >
                    {busy === "note" ? <Spinner className="h-3.5 w-3.5" /> : null}
                    Guardar nota
                  </button>
                </div>
              </form>

              <div className="flex items-start gap-3 border border-line px-4 py-3">
                <HazardBar priority={incident.priority} />
                <div className="text-[12px] leading-snug text-steel">
                  <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink">
                    Criterio de la casa
                  </p>
                  <p className="mt-1">
                    La IA documenta y sugiere. La seguridad y la decisión final son del profesional
                    responsable.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

function AgentSection({
  index,
  title,
  subtitle,
  children,
}: {
  index: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="p-5">
      <div className="mb-3 flex items-baseline gap-3 border-b border-line pb-2">
        <span className="font-mono text-[10px] text-safety">{index}</span>
        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-[0.04em]">{title}</h2>
          <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-steel">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
