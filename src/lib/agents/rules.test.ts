import { describe, expect, it } from "vitest";
import {
  analyzeWithRules,
  detectCategory,
  prioritizeWithRules,
  recommendWithRules,
} from "./rules";

describe("detectCategory", () => {
  it("detecta seguridad por riesgo de caída", () => {
    expect(
      detectCategory("El andamio no tiene baranda y hay riesgo de caída en el nivel 4."),
    ).toBe("seguridad");
  });

  it("detecta materiales por acero y proveedor", () => {
    expect(
      detectCategory("El proveedor no ha entregado el acero para el vaciado."),
    ).toBe("materiales");
  });

  it("cae en otros cuando no hay señales", () => {
    expect(detectCategory("Se solicita reponer cinta de demarcación del almacén.")).toBe(
      "otros",
    );
  });
});

describe("prioritizeWithRules", () => {
  it("marca como crítica una caída con actividad detenida", () => {
    const description =
      "En el frente del bloque C, nivel 3, el andamio no tiene baranda ni malla. Hay riesgo de caída y se debe detener la actividad hasta colocar la protección.";
    const analysis = analyzeWithRules({ description });
    const result = prioritizeWithRules({ description, analysis });

    expect(result.priority).toBe("critica");
    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.stop_work).toBe(true);
  });

  it("marca como alta una entrega de material que bloquea el vaciado", () => {
    const description =
      "El proveedor no ha entregado el acero para el vaciado programado del viernes. La cuadrilla no puede continuar con el armado y el retraso afecta el cronograma.";
    const analysis = analyzeWithRules({ description });
    const result = prioritizeWithRules({ description, analysis });

    expect(result.priority).toBe("alta");
    expect(result.score).toBeGreaterThanOrEqual(45);
    expect(result.score).toBeLessThan(70);
  });

  it("marca como media una fisura sin riesgo inmediato", () => {
    const description =
      "Aparecieron fisuras en el tarrajeo del pasillo del piso 2. El acabado no cumple y podría requerir reproceso.";
    const analysis = analyzeWithRules({ description });
    const result = prioritizeWithRules({ description, analysis });

    expect(result.priority).toBe("media");
    expect(result.score).toBeGreaterThanOrEqual(20);
    expect(result.score).toBeLessThan(45);
  });

  it("marca como baja una observación menor", () => {
    const description =
      "Se solicita reponer la cinta de demarcación del almacén. No afecta actividades programadas; es una observación de orden.";
    const analysis = analyzeWithRules({ description });
    const result = prioritizeWithRules({ description, analysis });

    expect(result.priority).toBe("baja");
    expect(result.score).toBeLessThan(20);
  });

  it("no eleva la prioridad cuando el reporte niega el riesgo", () => {
    const description =
      "Aparecieron fisuras en el tarrajeo del pasillo del piso 2. No hay riesgo visible, pero el acabado no cumple y podría requerir reproceso.";
    const analysis = analyzeWithRules({ description });
    const result = prioritizeWithRules({ description, analysis });

    expect(analysis.signals.safety_risk).toBe(false);
    expect(result.priority).toBe("media");
  });

  it("es determinístico y la suma de puntos coincide con el puntaje", () => {
    const description = "Riesgo de caída en el andamio del bloque A, nivel 2. Detener la actividad.";
    const analysis = analyzeWithRules({ description });
    const first = prioritizeWithRules({ description, analysis });
    const second = prioritizeWithRules({ description, analysis });

    expect(first).toEqual(second);
    expect(first.factors.reduce((total, factor) => total + factor.earned, 0)).toBe(first.score);
  });
});

describe("recommendWithRules", () => {
  it("prioriza la suspensión cuando hay riesgo y bloqueo", () => {
    const description =
      "El andamio del bloque C no tiene baranda. Hay riesgo de caída y se debe detener la actividad.";
    const analysis = analyzeWithRules({ description });
    const priority = prioritizeWithRules({ description, analysis });
    const recommendation = recommendWithRules({ description, analysis, priority });

    expect(recommendation.actions[0].action.toLowerCase()).toContain("suspender");
    expect(recommendation.suggested_owner_role).toBe("Responsable de seguridad");
  });

  it("no genera más de cinco acciones", () => {
    const description =
      "El proveedor no entregó el acero. Falta ubicación, cantidad y foto.";
    const analysis = analyzeWithRules({ description });
    const priority = prioritizeWithRules({ description, analysis });
    const recommendation = recommendWithRules({ description, analysis, priority });

    expect(recommendation.actions.length).toBeLessThanOrEqual(5);
  });
});
