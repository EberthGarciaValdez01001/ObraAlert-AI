import type { Category, Priority, Status } from "@/lib/types";

export const PRIORITY_META: Record<
  Priority,
  { label: string; hex: string; text: string; border: string; bg: string; soft: string }
> = {
  critica: {
    label: "Crítica",
    hex: "#A61B1B",
    text: "text-critical",
    border: "border-critical",
    bg: "bg-critical",
    soft: "bg-critical/10",
  },
  alta: {
    label: "Alta",
    hex: "#C4551A",
    text: "text-high",
    border: "border-high",
    bg: "bg-high",
    soft: "bg-high/10",
  },
  media: {
    label: "Media",
    hex: "#9A6A12",
    text: "text-medium",
    border: "border-medium",
    bg: "bg-medium",
    soft: "bg-medium/10",
  },
  baja: {
    label: "Baja",
    hex: "#2E6B4F",
    text: "text-low",
    border: "border-low",
    bg: "bg-low",
    soft: "bg-low/10",
  },
};

export const STATUS_META: Record<Status, { label: string; className: string; dot: string }> = {
  pendiente: {
    label: "Pendiente",
    className: "border-ink/25 text-ink",
    dot: "bg-ink",
  },
  en_revision: {
    label: "En revisión",
    className: "border-blueprint/40 text-blueprint",
    dot: "bg-blueprint",
  },
  en_proceso: {
    label: "En proceso",
    className: "border-safety/50 text-safety",
    dot: "bg-safety",
  },
  resuelto: {
    label: "Resuelto",
    className: "border-low/50 text-low",
    dot: "bg-low",
  },
};

export const CATEGORY_LABEL: Record<Category, string> = {
  materiales: "Materiales",
  mano_de_obra: "Mano de obra",
  planificacion: "Planificación",
  equipos: "Equipos",
  calidad: "Calidad",
  seguridad: "Seguridad",
  otros: "Otros",
};

export const PRIORITY_ORDER: Priority[] = ["critica", "alta", "media", "baja"];

const DATE_FORMAT = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Lima",
});

const DAY_FORMAT = new Intl.DateTimeFormat("es-PE", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  timeZone: "America/Lima",
});

export function formatDateTime(iso: string): string {
  return DATE_FORMAT.format(new Date(iso)).replace(".", "");
}

export function formatDay(iso: string): string {
  return DAY_FORMAT.format(new Date(iso)).replace(".", "");
}

export function relativeFromNow(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(0, Math.round(diffMs / 60000));
  if (minutes < 1) return "ahora";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `hace ${days} d`;
  return formatDay(iso);
}

export function scoreBand(score: number): string {
  if (score >= 70) return "Crítica";
  if (score >= 45) return "Alta";
  if (score >= 20) return "Media";
  return "Baja";
}
