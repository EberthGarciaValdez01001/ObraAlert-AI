import { NextResponse } from "next/server";
import { addNote, getIncidentDetail } from "@/lib/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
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

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < 3) {
    return NextResponse.json({ error: "Escribe una nota más descriptiva." }, { status: 400 });
  }

  const actor =
    typeof body.actor === "string" && body.actor.trim()
      ? body.actor.trim()
      : process.env.DEMO_ACTOR ?? "Ing. Rosa Quispe";

  addNote(id, message.slice(0, 1200), actor);
  return NextResponse.json({ incident: getIncidentDetail(id) }, { status: 201 });
}
