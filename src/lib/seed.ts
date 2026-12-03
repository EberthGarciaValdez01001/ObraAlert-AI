import { getDb, newId } from "@/lib/db";
import { runAgentsWithRules } from "@/lib/agents/orchestrator";
import type { Category, Priority, Status } from "@/lib/types";

interface SeedIncident {
  project: number;
  title: string;
  description: string;
  category: Category;
  reportedBy: string;
  hoursAgo: number;
  status: Status;
  assignedTo?: string;
  confirm?: { priority?: Priority; by: string };
  actionsDone?: number;
  photo?: boolean;
  extraEvents?: Array<{ type: string; message: string; actor: string; hoursAgo: number }>;
}

const PROJECTS = [
  {
    name: "Residencial Los Álamos",
    location: "Santiago de Surco, Lima",
    description: "Torre B de 12 pisos y sótano. Frente activo: estructura y acabados.",
  },
  {
    name: "Ampliación Planta Callao",
    location: "Callao, Provincia Constitucional",
    description: "Ampliación de nave industrial y losa de patio de maniobras.",
  },
  {
    name: "Colegio San Martín",
    location: "Arequipa",
    description: "Mejoramiento de pabellón escolar y áreas comunes. Obra en horario escolar.",
  },
];

const USERS = [
  { name: "Ing. Rosa Quispe", role: "Residente de obra" },
  { name: "Ing. Luis Paredes", role: "Supervisor de calidad" },
  { name: "Carmen Rojas", role: "Encargada de compras" },
  { name: "Tec. Jorge Salas", role: "Responsable de seguridad" },
  { name: "Arq. Diego Ferro", role: "Planificador de obra" },
  { name: "Tec. Marco Vega", role: "Jefe de mantenimiento" },
];

const INCIDENTS: SeedIncident[] = [
  {
    project: 0,
    title: "Andamio sin baranda en el frente del bloque B",
    description:
      "En el frente del bloque B, nivel 4, el andamio perimetral no tiene baranda ni malla de protección. La cuadrilla sigue trabajando en el borde de la losa y hay riesgo de caída. Se debe detener la actividad hasta colocar la protección completa.",
    category: "seguridad",
    reportedBy: "Tec. Jorge Salas",
    hoursAgo: 2,
    status: "en_revision",
    assignedTo: "Tec. Jorge Salas",
    actionsDone: 1,
    extraEvents: [
      {
        type: "nota",
        message:
          "Se delimitó la zona con cinta y se pidió a la cuadrilla bajar del nivel 4 mientras se instala la baranda.",
        actor: "Tec. Jorge Salas",
        hoursAgo: 1,
      },
    ],
  },
  {
    project: 0,
    title: "El proveedor no ha entregado el acero para el vaciado del lunes",
    description:
      "El proveedor todavía no ha entregado el acero que necesitamos para continuar con el vaciado programado del lunes. La cuadrilla no puede continuar con el armado y el retraso ya afecta el cronograma de la semana.",
    category: "materiales",
    reportedBy: "Ing. Rosa Quispe",
    hoursAgo: 6,
    status: "pendiente",
    assignedTo: "Carmen Rojas",
    confirm: { by: "Ing. Rosa Quispe" },
  },
  {
    project: 1,
    title: "Fisuras en el tarrajeo del pasillo del piso 3",
    description:
      "Aparecieron fisuras en el tarrajeo del pasillo del piso 3, junto a la junta entre muros. No hay riesgo visible, pero el acabado no cumple con lo revisado y podría requerir reproceso antes de la entrega.",
    category: "calidad",
    reportedBy: "Ing. Luis Paredes",
    hoursAgo: 27,
    status: "en_proceso",
    assignedTo: "Ing. Luis Paredes",
    confirm: { priority: "media", by: "Ing. Luis Paredes" },
    actionsDone: 2,
  },
  {
    project: 2,
    title: "Compactadora detenida y sin equipo de respaldo",
    description:
      "La compactadora del patio no enciende desde ayer y no tenemos equipo de respaldo. La actividad de compactación está detenida y retrasa el cierre del frente de trabajo.",
    category: "equipos",
    reportedBy: "Arq. Diego Ferro",
    hoursAgo: 31,
    status: "en_proceso",
    assignedTo: "Tec. Marco Vega",
    actionsDone: 1,
  },
  {
    project: 1,
    title: "Actividades del eje C sin frente de trabajo liberado",
    description:
      "Las actividades del eje C siguen pendientes porque el frente no ha sido liberado por el contratista anterior. Esto retrasa la secuencia de la semana y puede afectar el hito de fin de mes.",
    category: "planificacion",
    reportedBy: "Arq. Diego Ferro",
    hoursAgo: 49,
    status: "pendiente",
    actionsDone: 0,
  },
  {
    project: 0,
    title: "Reponer cinta de demarcación en el almacén de obra",
    description:
      "Se solicita reponer la cinta de demarcación del almacén de obra. No afecta actividades programadas; es una observación de orden para mantener el pasillo libre.",
    category: "otros",
    reportedBy: "Carmen Rojas",
    hoursAgo: 74,
    status: "resuelto",
    assignedTo: "Carmen Rojas",
    confirm: { priority: "baja", by: "Ing. Rosa Quispe" },
    actionsDone: 3,
    extraEvents: [
      {
        type: "estado",
        message: "Incidencia marcada como resuelta.",
        actor: "Carmen Rojas",
        hoursAgo: 70,
      },
    ],
  },
];

function isoHoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export function seedDatabase(options: { force?: boolean } = {}): void {
  const db = getDb();
  const existing = db.prepare("SELECT COUNT(*) AS count FROM incidents").get() as {
    count: number;
  };
  if (existing.count > 0 && !options.force) return;

  const projectIds = PROJECTS.map(() => newId());
  const userIds = USERS.map(() => newId());
  const projectIdByName = new Map(PROJECTS.map((project, index) => [project.name, projectIds[index]]));
  const userIdByName = new Map(USERS.map((user, index) => [user.name, userIds[index]]));

  db.exec("BEGIN");
  try {
    db.exec("DELETE FROM events");
    db.exec("DELETE FROM actions");
    db.exec("DELETE FROM incidents");
    db.exec("DELETE FROM users");
    db.exec("DELETE FROM projects");

    const insertProject = db.prepare(
      "INSERT INTO projects (id, name, location, description, created_at) VALUES (?, ?, ?, ?, ?)",
    );
    PROJECTS.forEach((project, index) => {
      insertProject.run(
        projectIds[index],
        project.name,
        project.location,
        project.description,
        isoHoursAgo(24 * 30),
      );
    });

    const insertUser = db.prepare("INSERT INTO users (id, name, role) VALUES (?, ?, ?)");
    USERS.forEach((user, index) => {
      insertUser.run(userIds[index], user.name, user.role);
    });

    const insertIncident = db.prepare(`
      INSERT INTO incidents (
        id, code, project_id, title, description, category, reported_by, photo_url,
        status, priority, priority_source, ai_priority, ai_score, confirmed_priority,
        confirmed_by, confirmed_at, assigned_to, ai_analysis, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertAction = db.prepare(`
      INSERT INTO actions (id, incident_id, description, owner_role, why, done, position, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertEvent = db.prepare(`
      INSERT INTO events (id, incident_id, type, message, actor, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    INCIDENTS.forEach((incident, index) => {
      const id = newId();
      const code = `INC-${String(index + 1).padStart(3, "0")}`;
      const project = PROJECTS[incident.project];
      const createdAt = isoHoursAgo(incident.hoursAgo);
      const payload = runAgentsWithRules({
        description: incident.description,
        project: project.name,
        category: incident.category,
        hasPhoto: Boolean(incident.photo),
        title: incident.title,
      });

      const aiPriority = payload.priority.priority;
      const confirmedPriority = incident.confirm?.priority ?? null;
      const finalPriority = confirmedPriority ?? aiPriority;
      const prioritySource = confirmedPriority ? "humano" : "ia";
      const confirmedAt = confirmedPriority ? isoHoursAgo(incident.hoursAgo - 0.3) : null;
      const assignedTo = incident.assignedTo ? userIdByName.get(incident.assignedTo) ?? null : null;

      insertIncident.run(
        id,
        code,
        projectIdByName.get(project.name) ?? projectIds[0],
        incident.title,
        incident.description,
        payload.analysis.category,
        incident.reportedBy,
        incident.photo ? "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1200" : null,
        incident.status,
        finalPriority,
        prioritySource,
        aiPriority,
        payload.priority.score,
        confirmedPriority,
        incident.confirm?.by ?? null,
        confirmedAt,
        assignedTo,
        JSON.stringify(payload),
        createdAt,
        isoHoursAgo(Math.max(0, incident.hoursAgo - 1)),
      );

      payload.recommendation.actions.forEach((action, actionIndex) => {
        insertAction.run(
          newId(),
          id,
          action.action,
          action.owner_role,
          action.why,
          actionIndex < (incident.actionsDone ?? 0) ? 1 : 0,
          actionIndex,
          createdAt,
        );
      });

      insertEvent.run(
        newId(),
        id,
        "reporte",
        `Incidencia reportada por ${incident.reportedBy}.`,
        incident.reportedBy,
        createdAt,
      );
      insertEvent.run(
        newId(),
        id,
        "analisis",
        `Análisis generado con ${payload.meta.engine === "llm" ? "LLM" : "motor de reglas"}. Prioridad sugerida: ${aiPriority} (${payload.priority.score}/100).`,
        "ObraAlert AI",
        isoHoursAgo(incident.hoursAgo - 0.05),
      );

      if (confirmedPriority) {
        insertEvent.run(
          newId(),
          id,
          "prioridad",
          `Prioridad confirmada como ${confirmedPriority} por ${incident.confirm?.by}.`,
          incident.confirm?.by ?? "Responsable",
          confirmedAt ?? createdAt,
        );
      }

      if (assignedTo) {
        insertEvent.run(
          newId(),
          id,
          "asignacion",
          `Incidencia asignada a ${incident.assignedTo}.`,
          "Ing. Rosa Quispe",
          isoHoursAgo(Math.max(0, incident.hoursAgo - 0.5)),
        );
      }

      if (incident.status !== "pendiente") {
        const statusLabel: Record<Status, string> = {
          pendiente: "pendiente",
          en_revision: "en revisión",
          en_proceso: "en proceso",
          resuelto: "resuelta",
        };
        insertEvent.run(
          newId(),
          id,
          "estado",
          `Incidencia marcada como ${statusLabel[incident.status]}.`,
          assignedTo ? incident.assignedTo ?? "Ing. Rosa Quispe" : "Ing. Rosa Quispe",
          isoHoursAgo(Math.max(0, incident.hoursAgo - 0.8)),
        );
      }

      (incident.extraEvents ?? []).forEach((event) => {
        insertEvent.run(
          newId(),
          id,
          event.type,
          event.message,
          event.actor,
          isoHoursAgo(event.hoursAgo),
        );
      });
    });

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}


