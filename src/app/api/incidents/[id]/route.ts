import { NextResponse } from "next/server";
import {
  addNote,
  assignIncident,
  changeStatus,
  confirmPriority,
  getIncidentDetail,
} from "@/lib/repo";
import type { Priority, Status } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRIORITIES: Priority[] = ["critica", "alta", "media", "baja"];
const STATUSES: Status[] = ["pendiente", "en_revision", "en_proceso", "resuelto"];
const DEFAULT_ACTOR = process.env.DEMO_ACTOR ?? "Ing. Rosa Quispe";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const incident = getIncidentDetail(id);
  if (!incident) {
    return NextResponse.json({ error: "Incidencia no encontrada." }, { status: 404 });
  }
  return NextResponse.json({ incident });
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const current = getIncidentDetail(id);
  if (!current) {
    return NextResponse.json({ error: "Incidencia no encontrada." }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "El cuerpo debe ser JSON válido." }, { status: 400 });
  }

  const actor = typeof body.actor === "string" && body.actor.trim() ? body.actor.trim() : DEFAULT_ACTOR;

  try {
    if (typeof body.confirmedPriority === "string") {
      if (!PRIORITIES.includes(body.confirmedPriority as Priority)) {
        return NextResponse.json({ error: "Prioridad inválida." }, { status: 400 });
      }
      confirmPriority(id, body.confirmedPriority as Priority, actor);
    }

    if (typeof body.assignedTo === "string" || body.assignedTo === null) {
      assignIncident(id, body.assignedTo === "" || body.assignedTo === null ? null : String(body.assignedTo), actor);
    }

    if (typeof body.status === "string") {
      if (!STATUSES.includes(body.status as Status)) {
        return NextResponse.json({ error: "Estado inválido." }, { status: 400 });
      }
      changeStatus(id, body.status as Status, actor);
    }

    if (typeof body.note === "string" && body.note.trim().length > 1) {
      addNote(id, body.note.trim().slice(0, 1200), actor);
    }

    return NextResponse.json({ incident: getIncidentDetail(id) });
  } catch (error) {
    console.error("[PATCH /api/incidents/:id]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la incidencia." },
      { status: 500 },
    );
  }
}
