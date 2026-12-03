import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IncidentWorkspace } from "@/components/incident-workspace";
import { getIncidentDetail, listUsers } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const incident = getIncidentDetail(id);
  if (!incident) return { title: "Incidencia no encontrada" };
  return { title: `${incident.code} · ${incident.title}` };
}

export default async function IncidentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const incident = getIncidentDetail(id);
  if (!incident) notFound();
  const users = listUsers();

  return (
    <>
      <div className="border-b border-line">
        <div className="shell py-4">
          <Link
            href="/incidencias"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-steel hover:text-ink"
          >
            ← Registro de incidencias
          </Link>
        </div>
      </div>

      <IncidentWorkspace initialIncident={incident} users={users} />
    </>
  );
}
