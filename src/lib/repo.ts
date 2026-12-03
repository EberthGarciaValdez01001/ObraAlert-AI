import { getDb, newId, nowIso } from "@/lib/db";
import { seedDatabase } from "@/lib/seed";
import type {
  AnalysisPayload,
  DashboardStats,
  Incident,
  IncidentAction,
  IncidentDetail,
  IncidentEvent,
  IncidentListItem,
  Priority,
  Project,
  Status,
  User,
} from "@/lib/types";

const globalForReady = globalThis as unknown as { __obraalertReady?: boolean };

function plain<T>(row: unknown): T {
  return { ...(row as object) } as T;
}

function plainAll<T>(rows: unknown[]): T[] {
  return rows.map((row) => plain<T>(row));
}

export function ensureReady(): void {
  getDb();
  if (globalForReady.__obraalertReady) return;
  if (process.env.SEED_DEMO !== "false") {
    seedDatabase();
  }
  globalForReady.__obraalertReady = true;
}

function parseAnalysis(value: string | null): AnalysisPayload | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as AnalysisPayload;
  } catch {
    return null;
  }
}

const STATUS_LABEL: Record<Status, string> = {
  pendiente: "pendiente",
  en_revision: "en revisión",
  en_proceso: "en proceso",
  resuelto: "resuelta",
};

export function listProjects(): Project[] {
  ensureReady();
  return plainAll<Project>(getDb().prepare("SELECT * FROM projects ORDER BY name").all());
}

export function listUsers(): User[] {
  ensureReady();
  return plainAll<User>(getDb().prepare("SELECT * FROM users ORDER BY name").all());
}

export function getProject(id: string): Project | null {
  ensureReady();
  const row = getDb().prepare("SELECT * FROM projects WHERE id = ?").get(id);
  return row ? plain<Project>(row) : null;
}

export function getIncident(id: string): Incident | null {
  ensureReady();
  const row = getDb().prepare("SELECT * FROM incidents WHERE id = ?").get(id);
  return row ? plain<Incident>(row) : null;
}

export function getIncidentDetail(id: string): IncidentDetail | null {
  ensureReady();
  const db = getDb();
  const incident = getIncident(id);
  if (!incident) return null;

  const project = getProject(incident.project_id);
  if (!project) return null;

  const assignee = incident.assigned_to
    ? (() => {
        const row = db.prepare("SELECT * FROM users WHERE id = ?").get(incident.assigned_to);
        return row ? plain<User>(row) : null;
      })()
    : null;

  const actions = plainAll<IncidentAction>(
    db.prepare("SELECT * FROM actions WHERE incident_id = ? ORDER BY position ASC").all(id),
  );

  const events = plainAll<IncidentEvent>(
    db.prepare("SELECT * FROM events WHERE incident_id = ? ORDER BY created_at DESC").all(id),
  );

  return {
    ...incident,
    project,
    assignee,
    actions,
    events,
    analysis: parseAnalysis(incident.ai_analysis),
  };
}

export function listIncidents(filters: {
  status?: string;
  priority?: string;
  projectId?: string;
  q?: string;
}): IncidentListItem[] {
  ensureReady();
  const clauses: string[] = [];
  const params: Array<string> = [];

  if (filters.status && filters.status !== "todas") {
    clauses.push("i.status = ?");
    params.push(filters.status);
  }
  if (filters.priority && filters.priority !== "todas") {
    clauses.push("i.priority = ?");
    params.push(filters.priority);
  }
  if (filters.projectId && filters.projectId !== "todas") {
    clauses.push("i.project_id = ?");
    params.push(filters.projectId);
  }
  if (filters.q) {
    clauses.push("(i.title LIKE ? OR i.description LIKE ? OR i.code LIKE ?)");
    const like = `%${filters.q}%`;
    params.push(like, like, like);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const sql = `
    SELECT i.*, p.name AS project_name, u.name AS assignee_name,
      (SELECT COUNT(*) FROM actions a WHERE a.incident_id = i.id) AS action_total,
      (SELECT COUNT(*) FROM actions a WHERE a.incident_id = i.id AND a.done = 1) AS action_done
    FROM incidents i
    JOIN projects p ON p.id = i.project_id
    LEFT JOIN users u ON u.id = i.assigned_to
    ${where}
    ORDER BY
      CASE i.priority WHEN 'critica' THEN 0 WHEN 'alta' THEN 1 WHEN 'media' THEN 2 ELSE 3 END,
      i.created_at DESC
  `;

  return plainAll<IncidentListItem>(getDb().prepare(sql).all(...params));
}

export function nextIncidentCode(): string {
  ensureReady();
  const row = getDb()
    .prepare("SELECT MAX(CAST(SUBSTR(code, 5) AS INTEGER)) AS maxCode FROM incidents")
    .get() as { maxCode: number | null };
  return `INC-${String((row.maxCode ?? 0) + 1).padStart(3, "0")}`;
}

export function createIncident(input: {
  projectId: string;
  title: string;
  description: string;
  category: string | null;
  reportedBy: string;
  photoUrl: string | null;
}): Incident {
  ensureReady();
  const db = getDb();
  const id = newId();
  const now = nowIso();
  const code = nextIncidentCode();

  db.prepare(
    `INSERT INTO incidents (
      id, code, project_id, title, description, category, reported_by, photo_url,
      status, priority, priority_source, ai_priority, ai_score, confirmed_priority,
      confirmed_by, confirmed_at, assigned_to, ai_analysis, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', 'baja', 'ia', NULL, NULL, NULL, NULL, NULL, NULL, NULL, ?, ?)`,
  ).run(
    id,
    code,
    input.projectId,
    input.title,
    input.description,
    input.category,
    input.reportedBy,
    input.photoUrl,
    now,
    now,
  );

  addEvent(id, "reporte", `Incidencia reportada por ${input.reportedBy}.`, input.reportedBy);
  return getIncident(id) as Incident;
}

export function applyAnalysis(incidentId: string, payload: AnalysisPayload): void {
  ensureReady();
  const db = getDb();
  const now = nowIso();
  const current = getIncident(incidentId);
  const finalPriority = current?.confirmed_priority ?? payload.priority.priority;

  db.prepare(
    `UPDATE incidents
     SET title = ?, category = ?, priority = ?, ai_priority = ?, ai_score = ?,
         ai_analysis = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    payload.analysis.title,
    payload.analysis.category,
    finalPriority,
    payload.priority.priority,
    payload.priority.score,
    JSON.stringify(payload),
    now,
    incidentId,
  );

  const previous = db
    .prepare("SELECT description, done FROM actions WHERE incident_id = ?")
    .all(incidentId) as unknown as Array<{ description: string; done: number }>;
  const doneByDescription = new Map(previous.map((action) => [action.description, action.done]));

  db.prepare("DELETE FROM actions WHERE incident_id = ?").run(incidentId);
  const insertAction = db.prepare(
    `INSERT INTO actions (id, incident_id, description, owner_role, why, done, position, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  payload.recommendation.actions.forEach((action, index) => {
    insertAction.run(
      newId(),
      incidentId,
      action.action,
      action.owner_role,
      action.why,
      doneByDescription.get(action.action) ?? 0,
      index,
      now,
    );
  });

  addEvent(
    incidentId,
    "analisis",
    `Análisis generado con ${payload.meta.engine === "llm" ? `LLM (${payload.meta.model})` : "motor de reglas"}. Prioridad sugerida: ${payload.priority.priority} (${payload.priority.score}/100).`,
    "ObraAlert AI",
  );
}

export function addEvent(
  incidentId: string,
  type: IncidentEvent["type"],
  message: string,
  actor: string,
): void {
  ensureReady();
  getDb()
    .prepare(
      "INSERT INTO events (id, incident_id, type, message, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(newId(), incidentId, type, message, actor, nowIso());
}

export function confirmPriority(
  incidentId: string,
  priority: Priority,
  actor: string,
): Incident | null {
  ensureReady();
  const db = getDb();
  const current = getIncident(incidentId);
  if (!current) return null;

  db.prepare(
    `UPDATE incidents
     SET priority = ?, priority_source = 'humano', confirmed_priority = ?,
         confirmed_by = ?, confirmed_at = ?, updated_at = ?
     WHERE id = ?`,
  ).run(priority, priority, actor, nowIso(), nowIso(), incidentId);

  addEvent(
    incidentId,
    "prioridad",
    current.confirmed_priority === priority
      ? `Prioridad ${priority} reconfirmada por ${actor}.`
      : `Prioridad confirmada como ${priority} por ${actor}. Sugerencia de IA: ${current.ai_priority}.`,
    actor,
  );

  return getIncident(incidentId);
}

export function assignIncident(incidentId: string, userId: string | null, actor: string): Incident | null {
  ensureReady();
  const db = getDb();
  const user = userId
    ? ((db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as unknown as User) ?? null)
    : null;

  db.prepare("UPDATE incidents SET assigned_to = ?, updated_at = ? WHERE id = ?").run(
    userId,
    nowIso(),
    incidentId,
  );

  addEvent(
    incidentId,
    "asignacion",
    user ? `Incidencia asignada a ${user.name} (${user.role}).` : "Asignación retirada.",
    actor,
  );

  return getIncident(incidentId);
}

export function changeStatus(incidentId: string, status: Status, actor: string): Incident | null {
  ensureReady();
  const db = getDb();
  const current = getIncident(incidentId);
  if (!current) return null;

  db.prepare("UPDATE incidents SET status = ?, updated_at = ? WHERE id = ?").run(
    status,
    nowIso(),
    incidentId,
  );

  addEvent(
    incidentId,
    "estado",
    `Estado cambiado de ${STATUS_LABEL[current.status]} a ${STATUS_LABEL[status]}.`,
    actor,
  );

  return getIncident(incidentId);
}

export function addNote(incidentId: string, message: string, actor: string): void {
  addEvent(incidentId, "nota", message, actor);
}

export function toggleAction(actionId: string, done: boolean): void {
  ensureReady();
  const db = getDb();
  const action = db.prepare("SELECT * FROM actions WHERE id = ?").get(actionId) as unknown as
    | IncidentAction
    | undefined;
  if (!action) return;

  db.prepare("UPDATE actions SET done = ? WHERE id = ?").run(done ? 1 : 0, actionId);
  addEvent(
    action.incident_id,
    "accion",
    done
      ? `Acción marcada como hecha: ${action.description}`
      : `Acción reabierta: ${action.description}`,
    "Responsable de obra",
  );
}

export function getStats(): DashboardStats {
  ensureReady();
  const db = getDb();

  const counts = db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status != 'resuelto' THEN 1 ELSE 0 END) AS open,
        SUM(CASE WHEN status != 'resuelto' AND priority = 'critica' THEN 1 ELSE 0 END) AS critical,
        SUM(CASE WHEN status != 'resuelto' AND priority = 'alta' THEN 1 ELSE 0 END) AS high,
        SUM(CASE WHEN status = 'resuelto' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN status = 'resuelto' AND updated_at >= ? THEN 1 ELSE 0 END) AS resolved_last_7d,
        SUM(CASE WHEN status != 'resuelto' AND confirmed_priority IS NULL THEN 1 ELSE 0 END) AS unconfirmed
      FROM incidents`,
    )
    .get(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()) as {
    total: number;
    open: number;
    critical: number;
    high: number;
    resolved: number;
    resolved_last_7d: number;
    unconfirmed: number;
  };

  const byPriorityRows = db
    .prepare(
      "SELECT priority, COUNT(*) AS count FROM incidents WHERE status != 'resuelto' GROUP BY priority",
    )
    .all() as unknown as Array<{ priority: Priority; count: number }>;

  const byPriority: Record<Priority, number> = { critica: 0, alta: 0, media: 0, baja: 0 };
  byPriorityRows.forEach((row) => {
    byPriority[row.priority] = row.count;
  });

  const byProject = db
    .prepare(
      `SELECT p.id, p.name,
        SUM(CASE WHEN i.status != 'resuelto' THEN 1 ELSE 0 END) AS open,
        SUM(CASE WHEN i.status != 'resuelto' AND i.priority = 'critica' THEN 1 ELSE 0 END) AS critical,
        COUNT(i.id) AS total
      FROM projects p
      LEFT JOIN incidents i ON i.project_id = p.id
      GROUP BY p.id
      ORDER BY open DESC, p.name ASC`,
    )
    .all() as unknown as DashboardStats["byProject"];

  const recentEvents = db
    .prepare(
      `SELECT e.*, i.code, i.title
       FROM events e
       JOIN incidents i ON i.id = e.incident_id
       ORDER BY e.created_at DESC
       LIMIT 8`,
    )
    .all() as unknown as DashboardStats["recentEvents"];

  return {
    total: counts.total ?? 0,
    open: counts.open ?? 0,
    critical: counts.critical ?? 0,
    high: counts.high ?? 0,
    resolved: counts.resolved ?? 0,
    resolved_last_7d: counts.resolved_last_7d ?? 0,
    unconfirmed: counts.unconfirmed ?? 0,
    byPriority,
    byProject,
    recentEvents,
  };
}
