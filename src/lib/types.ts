export type Priority = "critica" | "alta" | "media" | "baja";

export type Status = "pendiente" | "en_revision" | "en_proceso" | "resuelto";

export type Category =
  | "materiales"
  | "mano_de_obra"
  | "planificacion"
  | "equipos"
  | "calidad"
  | "seguridad"
  | "otros";

export type AgentEngine = "reglas" | "llm";

export interface Project {
  id: string;
  name: string;
  location: string;
  description: string;
  created_at: string;
}

export interface User {
  id: string;
  name: string;
  role: string;
}

export interface Incident {
  id: string;
  code: string;
  project_id: string;
  title: string;
  description: string;
  category: Category | null;
  reported_by: string;
  photo_url: string | null;
  status: Status;
  priority: Priority;
  priority_source: "ia" | "humano";
  ai_priority: Priority | null;
  ai_score: number | null;
  confirmed_priority: Priority | null;
  confirmed_by: string | null;
  confirmed_at: string | null;
  assigned_to: string | null;
  ai_analysis: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentAction {
  id: string;
  incident_id: string;
  description: string;
  owner_role: string;
  why: string;
  done: number;
  position: number;
  created_at: string;
}

export interface IncidentEvent {
  id: string;
  incident_id: string;
  type:
    | "reporte"
    | "analisis"
    | "prioridad"
    | "asignacion"
    | "estado"
    | "nota"
    | "accion";
  message: string;
  actor: string;
  created_at: string;
}

export interface IncidentDetail extends Incident {
  project: Project;
  assignee: User | null;
  actions: IncidentAction[];
  events: IncidentEvent[];
  analysis: AnalysisPayload | null;
}

export interface IncidentListItem extends Incident {
  project_name: string;
  assignee_name: string | null;
  action_total: number;
  action_done: number;
}

export interface Signals {
  safety_risk: boolean;
  work_stoppage: boolean;
  schedule_impact: boolean;
  cost_impact: boolean;
  quality_rework: boolean;
  recurrence: boolean;
}

export interface AnalysisResult {
  category: Category;
  title: string;
  summary: string;
  involved: string[];
  missing_info: string[];
  signals: Signals;
  confidence: number;
}

export interface PriorityFactor {
  key: string;
  label: string;
  points: number;
  earned: number;
  note: string;
}

export interface PriorityResult {
  priority: Priority;
  score: number;
  factors: PriorityFactor[];
  rationale: string;
  stop_work: boolean;
  confidence: number;
}

export interface RecommendationAction {
  action: string;
  owner_role: string;
  why: string;
}

export interface RecommendationResult {
  actions: RecommendationAction[];
  suggested_owner_role: string;
  next_step: string;
  verification: string[];
  rationale: string;
  confidence: number;
}

export interface AnalysisPayload {
  analysis: AnalysisResult;
  priority: PriorityResult;
  recommendation: RecommendationResult;
  meta: {
    engine: AgentEngine;
    model: string | null;
    latency_ms: number;
    generated_at: string;
    note: string;
  };
}

export interface DashboardStats {
  total: number;
  open: number;
  critical: number;
  high: number;
  resolved: number;
  resolved_last_7d: number;
  unconfirmed: number;
  byPriority: Record<Priority, number>;
  byProject: Array<{
    id: string;
    name: string;
    open: number;
    critical: number;
    total: number;
  }>;
  recentEvents: Array<IncidentEvent & { code: string; title: string }>;
}
