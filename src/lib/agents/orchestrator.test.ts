import http from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runAgents } from "./orchestrator";

type Mode = "valid" | "invalid" | "hide-safety";

let server: http.Server;
let mode: Mode = "valid";
let baseUrl = "";

function mockAnalyst() {
  return {
    category: "seguridad",
    title: "Andamio sin protección en el bloque C",
    summary: "El andamio no tiene baranda y la cuadrilla trabaja en el borde.",
    involved: ["andamio", "baranda", "cuadrilla"],
    missing_info: ["Registro fotográfico."],
    signals: {
      safety_risk: mode !== "hide-safety",
      work_stoppage: true,
      schedule_impact: false,
      cost_impact: false,
      quality_rework: false,
      recurrence: false,
    },
  };
}

function mockRecommendation() {
  return {
    actions: [
      {
        action: "Suspender el trabajo en la zona y delimitar el área.",
        owner_role: "Responsable de seguridad",
        why: "Riesgo para las personas.",
      },
    ],
    suggested_owner_role: "Responsable de seguridad",
    next_step: "Confirmar la suspensión con el residente.",
    verification: ["Registrar evidencia fotográfica."],
    rationale: "La decisión final es del responsable de obra.",
  };
}

beforeAll(async () => {
  server = http.createServer((request, response) => {
    let raw = "";
    request.on("data", (chunk) => {
      raw += chunk;
    });
    request.on("end", () => {
      const body = JSON.parse(raw || "{}") as {
        messages?: Array<{ role: string; content: string }>;
      };
      const system = body.messages?.find((message) => message.role === "system")?.content ?? "";

      if (mode === "invalid") {
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ choices: [{ message: { content: "no es json" } }] }));
        return;
      }

      const payload = system.includes("ANALISTA") ? mockAnalyst() : mockRecommendation();
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) } }] }),
      );
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No se pudo iniciar el mock");
  baseUrl = `http://127.0.0.1:${address.port}/v1`;
  process.env.LLM_API_KEY = "test-key";
  process.env.LLM_MODEL = "mock-model";
  process.env.LLM_BASE_URL = baseUrl;
});

afterAll(async () => {
  delete process.env.LLM_API_KEY;
  delete process.env.LLM_MODEL;
  delete process.env.LLM_BASE_URL;
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

const input = {
  description:
    "En el frente del bloque C, nivel 3, el andamio no tiene baranda. Hay riesgo de caída y se debe detener la actividad.",
  project: "Obra de prueba",
  category: "seguridad" as const,
};

describe("runAgents con LLM", () => {
  it("usa el LLM cuando el JSON es válido y mantiene la prioridad por reglas", async () => {
    mode = "valid";
    const payload = await runAgents(input);

    expect(payload.meta.engine).toBe("llm");
    expect(payload.meta.model).toBe("mock-model");
    expect(payload.analysis.title).toBe("Andamio sin protección en el bloque C");
    expect(payload.priority.priority).toBe("critica");
    expect(payload.recommendation.actions[0].action).toContain("Suspender");
  });

  it("vuelve al motor de reglas si el LLM no devuelve JSON", async () => {
    mode = "invalid";
    const payload = await runAgents(input);

    expect(payload.meta.engine).toBe("reglas");
    expect(payload.meta.note.toLowerCase()).toContain("reglas");
    expect(payload.priority.priority).toBe("critica");
    expect(payload.recommendation.actions.length).toBeGreaterThan(0);
  });

  it("no permite que el LLM oculte una señal de seguridad de las reglas", async () => {
    mode = "hide-safety";
    const payload = await runAgents(input);

    expect(payload.meta.engine).toBe("llm");
    expect(payload.analysis.signals.safety_risk).toBe(true);
    expect(payload.priority.priority).toBe("critica");
  });
});
