import type {
  AnalysisResult,
  Category,
  Priority,
  PriorityFactor,
  PriorityResult,
  RecommendationAction,
  RecommendationResult,
  Signals,
} from "@/lib/types";

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const CATEGORY_KEYWORDS: Record<Category, string[]> = {
  materiales: [
    "acero",
    "cemento",
    "concreto",
    "agregado",
    "ladrillo",
    "bloqueta",
    "tuberia",
    "proveedor",
    "material",
    "entrega",
    "desabastecimiento",
    "stock",
    "llegado",
    "suministro",
    "fierro",
    "varilla",
  ],
  mano_de_obra: [
    "cuadrilla",
    "personal",
    "obrero",
    "operario",
    "contratista",
    "ausencia",
    "falta de personal",
    "turno",
    "mano de obra",
    "rotacion",
  ],
  planificacion: [
    "cronograma",
    "programacion",
    "plazo",
    "retraso",
    "actividad",
    "hito",
    "lookahead",
    "secuencia",
    "planificacion",
    "paralizacion",
  ],
  equipos: [
    "maquinaria",
    "equipo",
    "mezcladora",
    "grua",
    "excavadora",
    "compactadora",
    "generador",
    "falla",
    "mantenimiento",
    "herramienta",
  ],
  calidad: [
    "fisura",
    "grieta",
    "tarrajeo",
    "vaciado",
    "curado",
    "resistencia",
    "acabado",
    "desnivel",
    "vibrado",
    "calidad",
    "reproceso",
    "observacion",
  ],
  seguridad: [
    "seguridad",
    "peligro",
    "riesgo",
    "caida",
    "derrumbe",
    "colapso",
    "electric",
    "cable",
    "incendio",
    "gas",
    "herido",
    "accidente",
    "andamio",
    "baranda",
    "epp",
    "casco",
    "arnes",
    "excavacion",
    "sin senalizar",
    "sismo",
  ],
  otros: [],
};

const SAFETY_KEYWORDS = [
  "peligro",
  "riesgo",
  "caida",
  "derrumbe",
  "colapso",
  "electric",
  "cable",
  "incendio",
  "gas",
  "herido",
  "accidente",
  "andamio",
  "baranda",
  "epp",
  "arnes",
  "sin proteccion",
  "sin senalizar",
  "sismo",
  "terremoto",
  "estructural",
  "sobrecarga",
];

const SEVERE_SAFETY_KEYWORDS = [
  "caida",
  "derrumbe",
  "colapso",
  "electric",
  "incendio",
  "gas",
  "herido",
  "accidente",
  "sismo",
  "terremoto",
  "estructural",
];

const STOPPAGE_KEYWORDS = [
  "detener",
  "paraliz",
  "no se puede continuar",
  "no podemos continuar",
  "no puede continuar",
  "no pueden continuar",
  "no se puede avanzar",
  "no se puede trabajar",
  "suspend",
  "bloquea",
  "bloqueado",
  "frenado",
  "sin acceso",
  "inoperativo",
  "no operativo",
  "no enciende",
  "no arranca",
];

const SCHEDULE_KEYWORDS = [
  "retraso",
  "demora",
  "no llego",
  "no ha llegado",
  "no han entregado",
  "fecha de entrega",
  "cronograma",
  "plazo",
  "vaciado programado",
  "hito",
  "atraso",
  "pendiente",
];

const COST_KEYWORDS = [
  "sobrecosto",
  "costo",
  "perdida",
  "danado",
  "dano",
  "reproceso",
  "alquiler",
  "multa",
  "penalidad",
];

const QUALITY_KEYWORDS = [
  "fisura",
  "grieta",
  "desnivel",
  "acabado",
  "reproceso",
  "no cumple",
  "calidad",
  "resquicio",
  "filtracion",
];

const RECURRENCE_KEYWORDS = [
  "nuevamente",
  "otra vez",
  "recurrente",
  "tercera vez",
  "segunda vez",
  "siempre",
  "cada semana",
];

const INVOLVED_TERMS = [
  "acero",
  "cemento",
  "concreto",
  "encofrado",
  "andamio",
  "baranda",
  "cable",
  "tablero electrico",
  "grua",
  "mezcladora",
  "compactadora",
  "generador",
  "fisura",
  "tarrajeo",
  "tuberia",
  "proveedor",
  "cuadrilla",
  "contratista",
  "bloque",
  "piso",
  "frente",
  "zona",
  "almacen",
];

function hasAny(text: string, keywords: string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}

const NEGATED_SAFETY =
  /\b(?:no\s+(?:hay|existe|se\s+observa|se\s+detecta|representa|presenta|implica)|sin)\s+(?:un\s+|una\s+)?(?:riesgo|peligro)\b/g;

/** Removes explicit negations such as "no hay riesgo" before keyword matching. */
function stripNegatedSafety(text: string): string {
  return text.replace(NEGATED_SAFETY, " ");
}

function matchedTerms(text: string, terms: string[]): string[] {
  return terms.filter((term) => text.includes(term));
}

export function detectCategory(text: string): Category {
  const normalized = stripNegatedSafety(normalizeText(text));
  let best: Category = "otros";
  let bestScore = 0;

  (Object.keys(CATEGORY_KEYWORDS) as Category[]).forEach((category) => {
    const score = CATEGORY_KEYWORDS[category].filter((keyword) =>
      normalized.includes(keyword),
    ).length;
    if (score > bestScore) {
      bestScore = score;
      best = category;
    }
  });

  return best;
}

export function detectSignals(text: string, category: Category): Signals {
  const normalized = normalizeText(text);
  const safetyText = stripNegatedSafety(normalized);
  const safetyHit = hasAny(safetyText, SAFETY_KEYWORDS);
  const severeHit = hasAny(safetyText, SEVERE_SAFETY_KEYWORDS);

  return {
    safety_risk: safetyHit || category === "seguridad",
    work_stoppage:
      hasAny(normalized, STOPPAGE_KEYWORDS) || (severeHit && safetyHit),
    schedule_impact:
      hasAny(normalized, SCHEDULE_KEYWORDS) || category === "planificacion",
    cost_impact: hasAny(normalized, COST_KEYWORDS),
    quality_rework:
      hasAny(normalized, QUALITY_KEYWORDS) || category === "calidad",
    recurrence: hasAny(normalized, RECURRENCE_KEYWORDS),
  };
}

function firstSentences(text: string, maxLength = 260): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const sentences = clean.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
  const value = sentences || clean;
  return value.length > maxLength ? `${value.slice(0, maxLength - 1).trim()}…` : value;
}

function titleFromDescription(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const first = clean.split(/(?<=[.!?])\s+/)[0] ?? clean;
  const short = first.length > 72 ? `${first.slice(0, 69).trim()}…` : first;
  return short.charAt(0).toUpperCase() + short.slice(1);
}

export function analyzeWithRules(input: {
  description: string;
  category?: Category | null;
  hasPhoto?: boolean;
  title?: string | null;
}): AnalysisResult {
  const normalized = normalizeText(input.description);
  const category = input.category ?? detectCategory(input.description);
  const signals = detectSignals(input.description, category);
  const involved = Array.from(new Set(matchedTerms(normalized, INVOLVED_TERMS))).slice(0, 6);

  const missing: string[] = [];
  if (!hasAny(normalized, ["piso", "nivel", "bloque", "zona", "frente", "eje", "sector"])) {
    missing.push("Ubicación exacta dentro de la obra (piso, bloque, eje o zona).");
  }
  if (!hasAny(normalized, ["hoy", "ayer", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo", "fecha", "manana"])) {
    missing.push("Fecha o momento en que se detectó el problema.");
  }
  if (!input.hasPhoto) {
    missing.push("Registro fotográfico del problema.");
  }
  if (!hasAny(normalized, ["cantidad", "metros", "m2", "m3", "unidades", "lote", "toneladas"])) {
    missing.push("Cantidad o magnitud afectada (metros, unidades, lotes).");
  }
  if (input.description.trim().length < 45) {
    missing.push("Mayor detalle del contexto: qué se estaba ejecutando y desde cuándo.");
  }

  const confidence = Math.min(
    0.95,
    0.55 +
      (normalized.length > 80 ? 0.2 : 0) +
      (involved.length > 0 ? 0.1 : 0) +
      (signals.safety_risk || signals.schedule_impact ? 0.1 : 0),
  );

  return {
    category,
    title: input.title?.trim() || titleFromDescription(input.description),
    summary: firstSentences(input.description),
    involved,
    missing_info: missing.slice(0, 4),
    signals,
    confidence: Number(confidence.toFixed(2)),
  };
}

const FACTOR_DEFS: Array<{
  key: keyof Signals | "specificity";
  label: string;
  points: number;
  note: string;
  active: (signals: Signals, text: string) => boolean;
}> = [
  {
    key: "safety_risk",
    label: "Riesgo para las personas",
    points: 45,
    note: "Se detectaron términos de seguridad o la categoría es seguridad.",
    active: (signals) => signals.safety_risk,
  },
  {
    key: "work_stoppage",
    label: "Bloqueo o paralización",
    points: 25,
    note: "El reporte indica que una actividad no puede continuar.",
    active: (signals) => signals.work_stoppage,
  },
  {
    key: "schedule_impact",
    label: "Impacto en cronograma",
    points: 15,
    note: "Hay señales de retraso o dependencia de una fecha comprometida.",
    active: (signals) => signals.schedule_impact,
  },
  {
    key: "cost_impact",
    label: "Impacto económico",
    points: 5,
    note: "Se mencionan sobrecostos, pérdidas, multas o penalidades.",
    active: (signals) => signals.cost_impact,
  },
  {
    key: "quality_rework",
    label: "Calidad y reproceso",
    points: 15,
    note: "El problema puede exigir rehacer o corregir trabajo ejecutado.",
    active: (signals) => signals.quality_rework,
  },
  {
    key: "recurrence",
    label: "Reincidencia",
    points: 5,
    note: "El reporte sugiere que el problema ya ocurrió antes.",
    active: (signals) => signals.recurrence,
  },
  {
    key: "specificity",
    label: "Información verificable",
    points: 5,
    note: "El reporte incluye ubicación o magnitud que permite actuar.",
    active: (_signals, text) =>
      [
        "piso",
        "nivel",
        "bloque",
        "zona",
        "frente",
        "eje",
        "metros",
        "unidades",
        "lote",
        "lunes",
        "martes",
        "miercoles",
        "jueves",
        "viernes",
        "sabado",
        "domingo",
      ].some((term) => text.includes(term)),
  },
];

export function prioritizeWithRules(input: {
  description: string;
  analysis: AnalysisResult;
}): PriorityResult {
  const normalized = normalizeText(input.description);
  const signals = input.analysis.signals;

  const factors: PriorityFactor[] = FACTOR_DEFS.map((definition) => {
    const active = definition.active(signals, normalized);
    return {
      key: definition.key,
      label: definition.label,
      points: definition.points,
      earned: active ? definition.points : 0,
      note: definition.note,
    };
  });

  const raw = factors.reduce((total, factor) => total + factor.earned, 0);
  const score = Math.min(100, raw);

  let priority: Priority = "baja";
  if (score >= 70) priority = "critica";
  else if (score >= 45) priority = "alta";
  else if (score >= 20) priority = "media";

  const activeLabels = factors
    .filter((factor) => factor.earned > 0)
    .map((factor) => factor.label.toLowerCase());

  const rationale =
    activeLabels.length === 0
      ? "No se detectaron señales de riesgo, bloqueo o impacto relevante. Se sugiere seguimiento ordinario y verificar la información faltante."
      : `La prioridad se sustenta en ${activeLabels.join(", ")}. El puntaje es determinístico: ${score}/100 con las reglas publicadas. La IA no certifica la seguridad de la obra; el responsable debe confirmar o corregir.`;

  return {
    priority,
    score,
    factors,
    rationale,
    stop_work: signals.safety_risk && signals.work_stoppage,
    confidence: input.analysis.confidence,
  };
}

const OWNER_BY_CATEGORY: Record<Category, string> = {
  materiales: "Encargado de compras",
  mano_de_obra: "Residente de obra",
  planificacion: "Planificador de obra",
  equipos: "Jefe de mantenimiento",
  calidad: "Supervisor de calidad",
  seguridad: "Responsable de seguridad",
  otros: "Residente de obra",
};

const ACTIONS_BY_CATEGORY: Record<Category, string[]> = {
  materiales: [
    "Contactar al proveedor y confirmar la nueva fecha de entrega.",
    "Revisar qué actividades dependen del material y reprogramarlas.",
    "Informar al responsable de planificación y al residente de obra.",
  ],
  mano_de_obra: [
    "Confirmar la disponibilidad real de la cuadrilla para el turno.",
    "Verificar si el faltante afecta una actividad crítica del día.",
    "Coordinar con el contratista el refuerzo o la reprogramación.",
  ],
  planificacion: [
    "Revisar el cronograma y ubicar las actividades afectadas.",
    "Definir una alternativa de secuencia o un nuevo frente de trabajo.",
    "Comunicar el cambio al residente y al cliente interno.",
  ],
  equipos: [
    "Verificar el estado del equipo y si existe una unidad de respaldo.",
    "Programar el mantenimiento o la reparación con el responsable técnico.",
    "Registrar el tiempo detenido y el impacto en la actividad.",
  ],
  calidad: [
    "Inspeccionar el elemento afectado y delimitar su alcance.",
    "Definir si requiere reparación, refuerzo o aceptación con observación.",
    "Registrar la verificación y la firma del supervisor de calidad.",
  ],
  seguridad: [
    "Detener la actividad en la zona afectada y delimitar el área.",
    "Verificar la condición de riesgo y aplicar la medida de control.",
    "Notificar al responsable de seguridad y registrar la inspección.",
  ],
  otros: [
    "Verificar el hecho reportado en campo con el responsable del frente.",
    "Definir una acción concreta, responsable y fecha de cierre.",
    "Registrar la evidencia de la verificación.",
  ],
};

export function recommendWithRules(input: {
  description: string;
  analysis: AnalysisResult;
  priority: PriorityResult;
}): RecommendationResult {
  const category = input.analysis.category;
  const base = ACTIONS_BY_CATEGORY[category];
  const actions: RecommendationAction[] = base.map((action) => ({
    action,
    owner_role: OWNER_BY_CATEGORY[category],
    why: "Acción estándar para esta categoría de incidencia.",
  }));

  if (input.priority.stop_work) {
    actions.unshift({
      action:
        "Suspender el trabajo en la zona y no reanudar hasta que el responsable de seguridad lo autorice.",
      owner_role: "Responsable de seguridad",
      why: "El reporte combina riesgo para las personas con bloqueo de la actividad.",
    });
  }

  if (input.analysis.missing_info.length > 0) {
    actions.push({
      action: `Completar la información faltante antes de cerrar: ${input.analysis.missing_info
        .map((item) => item.replace(/\.$/, ""))
        .join("; ")}.`,
      owner_role: OWNER_BY_CATEGORY[category],
      why: "Sin estos datos la decisión no se puede verificar en campo.",
    });
  }

  return {
    actions: actions.slice(0, 5),
    suggested_owner_role: OWNER_BY_CATEGORY[category],
    next_step: input.priority.stop_work
      ? "Delimitar la zona y confirmar la suspensión con el responsable de seguridad."
      : actions[0]?.action ?? "Verificar el reporte en campo.",
    verification: [
      "Confirmar la ubicación exacta y el estado actual en campo.",
      "Registrar evidencia fotográfica de la verificación.",
      "Dejar constancia de quién autorizó la medida y cuándo.",
    ],
    rationale:
      "Las acciones se derivan de la categoría, la prioridad calculada y la información faltante. Son sugerencias: el responsable de obra decide y firma.",
    confidence: input.analysis.confidence,
  };
}
