import type { Priority, Status } from "@/lib/types";
import { PRIORITY_META, STATUS_META } from "@/lib/format";

export function PriorityStamp({
  priority,
  score,
  rotate = true,
}: {
  priority: Priority;
  score?: number | null;
  rotate?: boolean;
}) {
  const meta = PRIORITY_META[priority];
  return (
    <span
      className={`inline-flex flex-col items-center border-2 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase leading-tight tracking-[0.16em] ${meta.text}`}
      style={{
        borderColor: meta.hex,
        borderRadius: 2,
        transform: rotate ? "rotate(-3deg)" : "none",
      }}
    >
      <span>{meta.label}</span>
      {typeof score === "number" ? (
        <span className="text-[9px] tracking-[0.12em] opacity-70">{score}/100</span>
      ) : null}
    </span>
  );
}

export function StatusChip({ status }: { status: Status }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] ${meta.className}`}
      style={{ borderRadius: 2 }}
    >
      <span className={`h-1.5 w-1.5 ${meta.dot}`} aria-hidden />
      {meta.label}
    </span>
  );
}

export function HazardBar({ priority }: { priority: Priority }) {
  return (
    <span
      aria-hidden
      className="hazard block h-1.5 w-full shrink-0 sm:h-auto sm:w-1.5 sm:self-stretch"
      style={{ color: PRIORITY_META[priority].hex }}
    />
  );
}

export function PriorityDot({ priority }: { priority: Priority }) {
  return (
    <span
      className="inline-block h-2 w-2"
      style={{ backgroundColor: PRIORITY_META[priority].hex }}
      aria-hidden
    />
  );
}
