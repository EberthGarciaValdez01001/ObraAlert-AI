import { NextResponse } from "next/server";
import { runAgents } from "@/lib/agents/orchestrator";
import { getProject } from "@/lib/repo";
import { applyAnalysis, createIncident, getIncidentDetail, listIncidents } from "@/lib/repo";
import type { Category } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CATEGORIES: Category[] = [
  "materiales",
  "mano_de_obra",
  "planificacion",
  "equipos",
  "calidad",
  "seguridad",
  "otros",
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const incidents = listIncidents({
    status: searchParams.get("status") ?? undefined,
    priority: searchParams.get("priority") ?? undefined,
    projectId: searchParams.get("project") ?? undefined,
    q: searchParams.get("q") ?? undefined,
  });
  return NextResponse.json({ incidents });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "El cuerpo debe ser JSON válido." }, { status: 400 });
  }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const reportedBy = typeof body.reportedBy === "string" ? body.reportedBy.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const photoUrl = typeof body.photoUrl === "string" ? body.photoUrl.trim() : "";
  const categoryInput = typeof body.category === "string" ? body.category : "";
  const category = CATEGORIES.includes(categoryInput as Category)
    ? (categoryInput as Category)
    : null;

  if (!projectId) {
    return NextResponse.json({ error: "Selecciona una obra." }, { status: 400 });
  }
  if (!getProject(projectId)) {
    return NextResponse.json({ error: "La obra no existe." }, { status: 400 });
  }
  if (description.length < 12) {
    return NextResponse.json(
      { error: "Describe el problema con al menos 12 caracteres." },
      { status: 400 },
    );
  }
  if (!reportedBy) {
    return NextResponse.json({ error: "Indica quién reporta la incidencia." }, { status: 400 });
  }
  if (photoUrl && !/^https?:\/\//i.test(photoUrl)) {
    return NextResponse.json(
      { error: "La fotografía debe ser un enlace http(s)." },
      { status: 400 },
    );
  }

  try {
    const project = getProject(projectId);
    if (!project) {
      return NextResponse.json({ error: "La obra no existe." }, { status: 400 });
    }

    const incident = createIncident({
      projectId,
      title: title || "Incidencia sin titular",
      description,
      category,
      reportedBy,
      photoUrl: photoUrl || null,
    });

    const payload = await runAgents({
      description,
      project: project.name,
      category,
      hasPhoto: Boolean(photoUrl),
      title: title || null,
    });

    applyAnalysis(incident.id, payload);
    const detail = getIncidentDetail(incident.id);

    return NextResponse.json({ incident: detail }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/incidents]", error);
    return NextResponse.json(
      { error: "No se pudo registrar la incidencia. Intenta nuevamente." },
      { status: 500 },
    );
  }
}
