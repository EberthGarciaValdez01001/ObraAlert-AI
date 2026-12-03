import { callLlmJson, getLlmConfig } from "@/lib/agents/llm";
import {
  ANALYST_SYSTEM_PROMPT,
  RECOMMENDER_SYSTEM_PROMPT,
  analystUserPrompt,
  recommenderUserPrompt,
} from "@/lib/agents/prompts";
import {
  analyzeWithRules,
  prioritizeWithRules,
  recommendWithRules,
} from "@/lib/agents/rules";
import type {
  AnalysisPayload,
  AnalysisResult,
  Category,
  RecommendationAction,
  RecommendationResult,
  Signals,
} from "@/lib/types";

const CATEGORIES: Category[] = [
  "materiales",
  "mano_de_obra",
  "planificacion",
  "equipos",
  "calidad",
  "seguridad",
  "otros",
];

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function asStringArray(value: unknown, max = 6): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, max);
}

function asBool(value: unknown): boolean {
  return value === true;
}

function mergeAnalysis(raw: unknown, fallback: AnalysisResult): AnalysisResult | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const category = CATEGORIES.includes(value.category as Category)
    ? (value.category as Category)
    : fallback.category;

  const signalsRaw = (value.signals ?? {}) as Record<string, unknown>;
  const signals: Signals = {
    safety_risk: asBool(signalsRaw.safety_risk),
    work_stoppage: asBool(signalsRaw.work_stoppage),
    schedule_impact: asBool(signalsRaw.schedule_impact),
    cost_impact: asBool(signalsRaw.cost_impact),
    quality_rework: asBool(signalsRaw.quality_rework),
    recurrence: asBool(signalsRaw.recurrence),
  };

  const summary = asString(value.summary);
  const title = asString(value.title);
  if (!summary || !title) return null;

  // Safety net: never let the model hide a safety signal that the rules detected.
  if (fallback.signals.safety_risk) signals.safety_risk = true;

  return {
    category,
    title: title.slice(0, 90),
    summary: summary.slice(0, 600),
    involved: asStringArray(value.involved, 8),
    missing_info: asStringArray(value.missing_info, 6),
    signals,
    confidence: Math.max(fallback.confidence, 0.7),
  };
}

function mergeRecommendation(
  raw: unknown,
  fallback: RecommendationResult,
): RecommendationResult | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;

  const actions: RecommendationAction[] = Array.isArray(value.actions)
    ? value.actions
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
        .map((item) => ({
          action: asString(item.action),
          owner_role: asString(item.owner_role, fallback.suggested_owner_role),
          why: asString(item.why),
        }))
        .filter((item) => item.action.length > 3)
        .slice(0, 5)
    : [];

  if (actions.length === 0) return null;

  return {
    actions,
    suggested_owner_role: asString(value.suggested_owner_role, fallback.suggested_owner_role),
    next_step: asString(value.next_step, actions[0].action),
    verification:
      asStringArray(value.verification, 5).length > 0
        ? asStringArray(value.verification, 5)
        : fallback.verification,
    rationale: asString(value.rationale, fallback.rationale),
    confidence: Math.max(fallback.confidence, 0.7),
  };
}

export function runAgentsWithRules(input: {
  description: string;
  project: string;
  category?: Category | null;
  hasPhoto?: boolean;
  title?: string | null;
}): AnalysisPayload {
  const analysis = analyzeWithRules(input);
  const priority = prioritizeWithRules({ description: input.description, analysis });
  const recommendation = recommendWithRules({
    description: input.description,
    analysis,
    priority,
  });

  return {
    analysis,
    priority,
    recommendation,
    meta: {
      engine: "reglas",
      model: null,
      latency_ms: 0,
      generated_at: new Date().toISOString(),
      note:
        "Análisis generado con el motor determinístico de reglas. No requiere conexión ni clave de API.",
    },
  };
}

export async function runAgents(input: {
  description: string;
  project: string;
  category?: Category | null;
  hasPhoto?: boolean;
  title?: string | null;
}): Promise<AnalysisPayload> {
  const startedAt = Date.now();
  const fallbackAnalysis = analyzeWithRules(input);
  const config = getLlmConfig();

  let analysis = fallbackAnalysis;
  let recommendationFallback: RecommendationResult | null = null;
  let usedLlm = false;
  let model: string | null = null;
  const notes: string[] = [];

  if (config) {
    const analystResponse = await callLlmJson(
      ANALYST_SYSTEM_PROMPT,
      analystUserPrompt({
        description: input.description,
        project: input.project,
        category: input.category,
        hasPhoto: Boolean(input.hasPhoto),
      }),
    );

    if (analystResponse) {
      const merged = mergeAnalysis(analystResponse.data, fallbackAnalysis);
      if (merged) {
        analysis = merged;
        usedLlm = true;
        model = analystResponse.model;
      } else {
        notes.push("El analista devolvió un JSON incompleto; se usó el motor de reglas.");
      }
    } else {
      notes.push("El analista no respondió; se usó el motor de reglas.");
    }
  } else {
    notes.push("Sin LLM configurado: se usó el motor de reglas.");
  }

  // Priority always comes from the deterministic, auditable rule engine.
  const priority = prioritizeWithRules({ description: input.description, analysis });
  recommendationFallback = recommendWithRules({
    description: input.description,
    analysis,
    priority,
  });

  let recommendation = recommendationFallback;

  if (usedLlm) {
    const recommendationResponse = await callLlmJson(
      RECOMMENDER_SYSTEM_PROMPT,
      recommenderUserPrompt({
        description: input.description,
        analysis,
        priority,
        project: input.project,
      }),
    );

    if (recommendationResponse) {
      const merged = mergeRecommendation(recommendationResponse.data, recommendationFallback);
      if (merged) {
        recommendation = merged;
        model = recommendationResponse.model;
      } else {
        notes.push("El recomendador devolvió un JSON incompleto; se usaron las plantillas.");
      }
    } else {
      notes.push("El recomendador no respondió; se usaron las plantillas.");
    }
  }

  return {
    analysis,
    priority,
    recommendation,
    meta: {
      engine: usedLlm ? "llm" : "reglas",
      model: usedLlm ? model : null,
      latency_ms: Date.now() - startedAt,
      generated_at: new Date().toISOString(),
      note:
        notes.length > 0
          ? notes.join(" ")
          : "El analista y el recomendador usaron el LLM. La prioridad se calculó con reglas determinísticas.",
    },
  };
}
