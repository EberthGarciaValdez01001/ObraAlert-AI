import { NextResponse } from "next/server";
import { toggleAction } from "@/lib/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "El cuerpo debe ser JSON válido." }, { status: 400 });
  }

  if (typeof body.done !== "boolean") {
    return NextResponse.json({ error: "Indica si la acción está hecha." }, { status: 400 });
  }

  toggleAction(id, body.done);
  return NextResponse.json({ ok: true });
}
