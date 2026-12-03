import Link from "next/link";
import { HazardBar, PriorityStamp, StatusChip } from "@/components/priority-badge";
import { ChevronRight } from "@/components/icons";
import { CATEGORY_LABEL, relativeFromNow } from "@/lib/format";
import type { IncidentListItem } from "@/lib/types";

export function IncidentRow({
  incident,
  index,
  showScore = true,
}: {
  incident: IncidentListItem;
  index?: number;
  showScore?: boolean;
}) {
  return (
    <Link
      href={`/incidencias/${incident.id}`}
      className="group flex flex-col items-stretch border border-line bg-paper-raised transition-colors hover:border-ink sm:flex-row"
    >
      <HazardBar priority={incident.priority} />

      <div className="flex min-w-0 flex-1 flex-col gap-2 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-steel">
          {typeof index === "number" ? (
            <span className="hidden text-ink sm:inline">{String(index + 1).padStart(2, "0")}</span>
          ) : null}
          <span className="whitespace-nowrap text-ink-soft">{incident.code}</span>
          <span aria-hidden>·</span>
          <span className="truncate">{incident.project_name}</span>
          <span aria-hidden>·</span>
          <span className="whitespace-nowrap">{relativeFromNow(incident.created_at)}</span>
        </div>

        <h3 className="text-balance text-[15px] font-semibold leading-snug text-ink group-hover:text-safety sm:text-base">
          {incident.title}
        </h3>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-steel">
          <span className="chip">{CATEGORY_LABEL[incident.category ?? "otros"]}</span>
          <span className="truncate">
            {incident.assignee_name ? `A cargo: ${incident.assignee_name}` : "Sin responsable asignado"}
          </span>
          {incident.action_total > 0 ? (
            <span className="whitespace-nowrap">
              Acciones {incident.action_done}/{incident.action_total}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 flex-row items-center justify-between gap-2 border-t border-line/70 px-3 py-2.5 sm:flex-col sm:items-end sm:justify-center sm:gap-2 sm:border-l sm:border-t-0 sm:px-4 sm:py-3">
        <PriorityStamp
          priority={incident.priority}
          score={showScore && incident.priority_source === "ia" ? incident.ai_score : undefined}
        />
        <StatusChip status={incident.status} />
      </div>

      <div className="hidden items-center pr-3 text-steel transition-transform group-hover:translate-x-0.5 group-hover:text-safety sm:flex">
        <ChevronRight className="h-4 w-4" />
      </div>
    </Link>
  );
}
