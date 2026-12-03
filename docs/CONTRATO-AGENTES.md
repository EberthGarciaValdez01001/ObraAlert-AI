# Contrato de agentes · ObraAlert AI

Este documento define qué recibe y qué devuelve cada agente, cómo se valida y qué pasa cuando el LLM falla. Es la especificación que permite que frontend, backend e IA trabajen en paralelo sin sorpresas.

## Principios

1. **La prioridad no la decide el LLM.** Se calcula con reglas locales y es reproducible.
2. **El LLM enriquece el análisis y las recomendaciones**, no la clasificación de riesgo.
3. **Si el LLM falla, el producto sigue funcionando.** Toda llamada tiene fallback local.
4. **La persona confirma.** `ai_priority` y `confirmed_priority` se guardan por separado.
5. **Los contratos se validan antes de persistir.** Un JSON incompleto se descarta.

## Flujo

```text
POST /api/incidents
  │
  ├─ 1. Analista (LLM o reglas)
  │     └─ AnalysisResult
  │
  ├─ 2. Priorizador (siempre reglas)
  │     └─ PriorityResult
  │
  ├─ 3. Recomendador (LLM o reglas)
  │     └─ RecommendationResult
  │
  └─ 4. Persistencia + evento de análisis
        └─ AnalysisPayload
```

El orquestador está en `src/lib/agents/orchestrator.ts`. Las reglas y plantillas están en `src/lib/agents/rules.ts`. Los prompts están en `src/lib/agents/prompts.ts`. El cliente del LLM está en `src/lib/agents/llm.ts`.

## 1. Analista

### Entrada

```json
{
  "description": "En el frente del bloque C, nivel 3, el andamio no tiene baranda...",
  "project": "Ampliación Planta Callao",
  "category": "seguridad",
  "hasPhoto": false
}
```

### Salida

```json
{
  "category": "materiales | mano_de_obra | planificacion | equipos | calidad | seguridad | otros",
  "title": "Titular corto, máximo 90 caracteres",
  "summary": "Resumen objetivo de 1 o 2 oraciones",
  "involved": ["andamio", "baranda", "cuadrilla"],
  "missing_info": ["Registro fotográfico del problema."],
  "signals": {
    "safety_risk": true,
    "work_stoppage": true,
    "schedule_impact": false,
    "cost_impact": false,
    "quality_rework": false,
    "recurrence": false
  }
}
```

### Reglas de validación

- `category` debe pertenecer al enum. Si no, se usa la detectada por reglas.
- `title` y `summary` son obligatorios. Si faltan, se descarta la respuesta del LLM.
- Los arrays se recortan a 8 elementos y se eliminan vacíos.
- `signals` se normaliza a booleanos.
- **Red de seguridad:** si las reglas detectaron `safety_risk`, el LLM no puede apagarlo.
- `confidence` se calcula localmente (0.55–0.95) según longitud, señales e involucrados; no la inventa el modelo.

### Fallback local

`analyzeWithRules()` detecta categoría por diccionario, señales por palabras clave (con manejo de negaciones como “no hay riesgo”), elementos involucrados e información faltante.

## 2. Priorizador

### Entrada

`AnalysisResult` + descripción original.

### Salida

```json
{
  "priority": "critica",
  "score": 75,
  "stop_work": true,
  "factors": [
    { "key": "safety_risk", "label": "Riesgo para las personas", "points": 45, "earned": 45, "note": "..." },
    { "key": "work_stoppage", "label": "Bloqueo o paralización", "points": 25, "earned": 25, "note": "..." },
    { "key": "specificity", "label": "Información verificable", "points": 5, "earned": 5, "note": "..." }
  ],
  "rationale": "La prioridad se sustenta en riesgo para las personas...",
  "confidence": 0.95
}
```

### Factores

| `key` | Puntos | Señal |
|---|---:|---|
| `safety_risk` | 45 | Términos de seguridad o categoría seguridad. |
| `work_stoppage` | 25 | La actividad no puede continuar. |
| `schedule_impact` | 15 | Retraso, fecha comprometida o categoría planificación. |
| `quality_rework` | 15 | Fisuras, acabados, reproceso o categoría calidad. |
| `cost_impact` | 5 | Sobrecostos, pérdidas, multas. |
| `recurrence` | 5 | “Nuevamente”, “otra vez”, “recurrente”. |
| `specificity` | 5 | Ubicación, magnitud o día verificable. |

`score = min(100, suma de puntos)`. Umbrales:

- 0–19 → `baja`
- 20–44 → `media`
- 45–69 → `alta`
- 70–100 → `critica`

`stop_work = safety_risk && work_stoppage`. Es una **sugerencia**, no una orden.

## 3. Recomendador

### Entrada

Descripción + `AnalysisResult` + `PriorityResult`.

### Salida

```json
{
  "actions": [
    {
      "action": "Suspender el trabajo en la zona afectada.",
      "owner_role": "Responsable de seguridad",
      "why": "Riesgo para las personas con bloqueo de actividad."
    }
  ],
  "suggested_owner_role": "Responsable de seguridad",
  "next_step": "Delimitar la zona y confirmar la suspensión.",
  "verification": ["Registrar evidencia fotográfica de la verificación."],
  "rationale": "Son sugerencias: el responsable de obra decide y firma."
}
```

### Reglas de validación

- Máximo 5 acciones.
- Cada acción necesita `action`; si falta, se descarta.
- `owner_role` cae al rol sugerido por categoría si el modelo no lo envía.
- `verification` usa la lista local si llega vacía.
- Si no queda ninguna acción válida, se usa el fallback por categoría.

### Fallback por categoría

| Categoría | Rol sugerido | Acciones base |
|---|---|---|
| Materiales | Encargado de compras | Contactar proveedor, revisar actividades dependientes, informar planificación. |
| Mano de obra | Residente de obra | Confirmar cuadrilla, verificar actividad crítica, coordinar refuerzo. |
| Planificación | Planificador de obra | Revisar cronograma, definir secuencia alternativa, comunicar. |
| Equipos | Jefe de mantenimiento | Verificar respaldo, programar reparación, registrar tiempo detenido. |
| Calidad | Supervisor de calidad | Inspeccionar, definir reparación, registrar verificación. |
| Seguridad | Responsable de seguridad | Detener actividad, verificar riesgo, notificar y registrar. |
| Otros | Residente de obra | Verificar en campo, definir acción y evidencia. |

Si `stop_work` es verdadero, se antepone una acción de suspensión. Si falta información, se agrega una acción para completarla.

## 4. Payload persistido

```json
{
  "analysis": { "...": "AnalysisResult" },
  "priority": { "...": "PriorityResult" },
  "recommendation": { "...": "RecommendationResult" },
  "meta": {
    "engine": "llm | reglas",
    "model": "modelo usado o null",
    "latency_ms": 1240,
    "generated_at": "2026-12-05T14:03:00.000Z",
    "note": "El analista y el recomendador usaron el LLM..."
  }
}
```

Se guarda en `incidents.ai_analysis` como JSON. En columnas separadas:

- `ai_priority`: sugerencia de la IA.
- `ai_score`: puntaje 0–100.
- `confirmed_priority`: decisión humana.
- `confirmed_by`, `confirmed_at`: firma y fecha.
- `priority`: prioridad efectiva (confirmada si existe; si no, la sugerida).

## 5. Manejo de errores

| Situación | Comportamiento |
|---|---|
| Sin `LLM_API_KEY` o `LLM_MODEL` | Se usa el motor de reglas. `meta.engine = "reglas"`. |
| HTTP distinto de 2xx | Fallback inmediato. |
| Timeout (>25 s) | Abort + fallback. |
| JSON inválido o incompleto | Se descarta ese agente y se usa su fallback. |
| El analista falla | El priorizador y el recomendador usan las reglas. |
| El recomendador falla | Se usan las plantillas por categoría. |
| Reanálisis | Se preservan las acciones ya marcadas como hechas. |
| Prioridad ya confirmada | El reanálisis actualiza `ai_priority`, pero no pisa `confirmed_priority`. |

## 6. Seguridad y límites

- El prompt del sistema prohíbe certificar seguridad y ordenar trabajos.
- El LLM nunca recibe claves ni datos de otros usuarios.
- No se envían fotografías al modelo; solo un booleano `hasPhoto`.
- La UI muestra el motor usado y el modelo en cada análisis.
- La decisión final siempre es humana y queda auditada en `events`.

## 7. Cómo probar el contrato

```bash
npm test          # reglas y prioridades
npm run seed      # datos de prueba
```

Casos esperados en los seeds:

| Código | Caso | Prioridad | Puntaje |
|---|---|---|---:|
| INC-001 | Andamio sin baranda | crítica | 75 |
| INC-002 | Acero sin entregar | alta | 45 |
| INC-003 | Fisuras en tarrajeo | media | 25 |
| INC-006 | Cinta de demarcación | baja | 0 |
