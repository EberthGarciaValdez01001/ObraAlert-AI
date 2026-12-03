import { NextResponse } from "next/server";
import { runAgents } from "@/lib/agents/orchestrator";
import { applyAnalysis, getIncidentDetail } from "@/lib/repo";
import type { Category } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const current = getIncidentDetail(id);
  if (!current) {
    return NextResponse.json({ error: "Incidencia no encontrada." }, { status: 404 });
  }

  try {
    const payload = await runAgents({
      description: current.description,
      project: current.project.name,
      category: (current.category as Category | null) ?? null,
      hasPhoto: Boolean(current.photo_url),
      title: current.title,
    });

    applyAnalysis(id, payload);
    return NextResponse.json({ incident: getIncidentDetail(id), meta: payload.meta });
  } catch (error) {
    console.error("[POST /api/incidents/:id/analyze]", error);
    return NextResponse.json(
      { error: "No se pudo analizar la incidencia. Intenta nuevamente." },
      { status: 500 },
    );
  }
}
