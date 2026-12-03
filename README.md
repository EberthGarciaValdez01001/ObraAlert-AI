# ObraAlert AI

**Detectamos. Priorizamos. Actuamos.**

MVP para ConstruThon 2026: gestión de incidencias de obra con agentes de IA y un motor de prioridad verificable. La IA analiza y recomienda; el responsable de obra confirma la prioridad y decide.

![Estado](https://img.shields.io/badge/estado-MVP%20funcional-DF4A17) ![Next.js](https://img.shields.io/badge/Next.js-16-15171A) ![Tests](https://img.shields.io/badge/tests-14%20passing-2E6B4F)

![Panel de ObraAlert AI](docs/panel.png)

---

## 1. El problema

En una obra, las incidencias se reportan por WhatsApp, llamadas o de memoria. Cuando por fin se registran, ya pasaron horas, el frente siguió trabajando y nadie sabe qué atender primero. El problema no es solo ver datos: es **actuar a tiempo**.

ObraAlert AI convierte un reporte de campo en:

1. Un análisis estructurado (categoría, resumen, datos faltantes).
2. Una prioridad calculada con reglas públicas: baja, media, alta o crítica.
3. Acciones concretas con rol responsable y forma de verificar el cierre.
4. Una decisión humana registrada: prioridad confirmada, responsable, estado e historial.

## 2. Demo rápida

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`. La primera vez se crea `data/obraalert.db` con 6 incidencias de prueba. No necesitas base de datos externa ni clave de API.

> Requiere **Node.js 22.5 o superior** (usa `node:sqlite`). Probado con Node 26 y npm 11.

### Recorrido de 90 segundos

1. **Panel**: mira la cola ordenada por prioridad y el contador de “sin confirmar”.
2. **INC-001**: andamio sin baranda, 75/100, crítica, con suspensión sugerida.
3. **Confirmar prioridad**: pulsa “Crítica” en el sello. Observa el sello, el historial y el aviso.
4. **Reportar incidencia**: usa el caso “Seguridad crítica”, envía y mira el análisis completo de los tres agentes.
5. **Gestionar**: asigna responsable, cambia estado, marca una acción como hecha y registra una nota.
6. **Arquitectura**: revisa reglas, contratos JSON y límites de la IA.

## 3. Cómo funciona

```text
Reporte de campo
      │
      ▼
┌─────────────────────────────────────────────┐
│ Orquestador                                │
│ 01 Analista      → clasifica y estructura  │
│ 02 Priorizador   → reglas determinísticas  │
│ 03 Recomendador  → acciones y verificación │
└─────────────────────────────────────────────┘
      │
      ▼
SQLite: proyectos · incidencias · acciones · eventos
      │
      ▼
Panel + sello de prioridad + historial
      │
      ▼
Decisión humana (confirmar / corregir / ejecutar)
```

Con el sello humano, la app guarda la sugerencia de la IA y la decisión final por separado:

![Detalle de incidencia](docs/incidencia.png)

### Los tres agentes

| Agente | Qué hace | Salida |
|---|---|---|
| **Analista** | Comprende el reporte, lo clasifica y detecta vacíos de información. | `category`, `title`, `summary`, `involved`, `missing_info`, `signals` |
| **Priorizador** | Suma puntos por señales verificables. **No usa el LLM.** | `priority`, `score`, `factors`, `rationale`, `stop_work` |
| **Recomendador** | Propone hasta 5 acciones con rol responsable y verificación. | `actions`, `suggested_owner_role`, `next_step`, `verification` |

Contratos completos: [`docs/CONTRATO-AGENTES.md`](docs/CONTRATO-AGENTES.md).

### Reglas de prioridad

| Factor | Puntos |
|---|---:|
| Riesgo para las personas | 45 |
| Bloqueo o paralización | 25 |
| Impacto en cronograma | 15 |
| Calidad y reproceso | 15 |
| Impacto económico | 5 |
| Reincidencia | 5 |
| Información verificable | 5 |

Umbrales: **0–19 baja · 20–44 media · 45–69 alta · 70–100 crítica**. La prioridad es reproducible: se puede recalcular leyendo el reporte. El LLM no puede cambiarla.

## 4. Stack y decisiones

- **Next.js 16 + Tailwind CSS**: una sola app para UI y API, despliegue simple.
- **SQLite (`node:sqlite`)**: cero configuración para la demo y persistencia real. La capa `src/lib/repo.ts` está aislada para migrar a Postgres/Supabase.
- **LLM opcional y compatible con OpenAI**: si hay clave, el analista y el recomendador mejoran la redacción. Si no hay clave, falla o devuelve JSON inválido, todo funciona con el motor de reglas.
- **Sin autenticación**: es un MVP de demo. Se declara como límite y próximo paso.
- **Sin claves en el repo**: `.env.local` está en `.gitignore`; se incluye `.env.example`.

### Configurar el LLM (opcional)

```bash
cp .env.example .env.local
# completa LLM_API_KEY y LLM_MODEL
```

Variables:

| Variable | Uso |
|---|---|
| `LLM_API_KEY` | Clave del proveedor compatible con `chat/completions`. |
| `LLM_BASE_URL` | Endpoint base. Por defecto `https://api.openai.com/v1`. |
| `LLM_MODEL` | Modelo a usar. Obligatorio si hay clave. |
| `DB_PATH` | Ruta alternativa de la base SQLite. |
| `DEMO_ACTOR` | Nombre que firma las acciones en la demo. |
| `SEED_DEMO` | `false` para no cargar datos de prueba automáticamente. |

Si el proveedor no responde en 25 segundos, se usa el fallback local. La UI indica qué motor generó el análisis.

## 5. Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga. |
| `npm run build` | Build de producción. |
| `npm start` | Sirve el build. |
| `npm run seed` | Reinicia la base con los 6 casos de prueba. |
| `npm test` | Tests del motor de prioridad y recomendaciones (Vitest). |
| `npm run lint` | Typecheck con `tsc --noEmit`. |

## 6. Estructura

```text
src/
  app/
    page.tsx                     Panel / centro de despacho
    incidencias/                 Registro, alta y detalle
    arquitectura/                Dossier técnico visible al jurado
    api/                         Endpoints REST
  components/                    UI (sello, fila, workspace, formulario)
  lib/
    agents/
      rules.ts                   Motor determinístico + tests
      prompts.ts                 Prompts y contratos
      llm.ts                     Cliente LLM tolerante a fallos
      orchestrator.ts            Orquestación y validación
    repo.ts                      Repositorio (SQLite)
    seed.ts                      Datos de prueba
    format.ts                    Etiquetas y fechas
docs/
  CONTRATO-AGENTES.md            Contratos JSON y manejo de errores
  GUION-DEMO.md                  Guion de 5 minutos y preguntas del jurado
```

## 7. API

| Método | Ruta | Uso |
|---|---|---|
| `GET` | `/api/projects` | Obras y usuarios. |
| `GET` | `/api/incidents` | Lista con filtros `status`, `priority`, `project`, `q`. |
| `POST` | `/api/incidents` | Crea, analiza y prioriza una incidencia. |
| `GET` | `/api/incidents/:id` | Detalle con análisis, acciones e historial. |
| `PATCH` | `/api/incidents/:id` | Confirma prioridad, asigna responsable, cambia estado o agrega nota. |
| `POST` | `/api/incidents/:id/analyze` | Reejecuta los agentes. |
| `POST` | `/api/incidents/:id/notes` | Agrega una nota al historial. |
| `PATCH` | `/api/actions/:id` | Marca una acción como hecha o la reabre. |

Ejemplo:

```bash
curl -X POST http://localhost:3000/api/incidents \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": "<id>",
    "reportedBy": "Ing. Rosa Quispe",
    "description": "El proveedor no entregó el acero para el vaciado del viernes. La cuadrilla no puede continuar."
  }'
```

## 8. Uso de IA (declaración para las bases)

- **Analista y recomendador**: pueden usar un LLM configurado por el equipo. Se declara el modelo en la UI y en cada análisis guardado (`meta.model`).
- **Priorizador**: 100 % reglas locales en TypeScript. Sin LLM.
- **Fallback**: plantillas locales por categoría y prioridad si no hay clave o la respuesta no cumple el contrato.
- **Validación**: el JSON del LLM se valida y normaliza; una señal de seguridad detectada por reglas no puede ser ocultada por el modelo.
- **Límites**: la IA no certifica seguridad, no ordena trabajos y no reemplaza una inspección. La decisión final es humana.
- **Datos**: solo casos de prueba. No se envían datos personales ni información confidencial.

## 9. Privacidad y seguridad

- Sin claves en el repositorio; `.env*` ignorado.
- Sin datos personales reales en los seeds.
- Entradas acotadas y validadas en las rutas de API.
- SQL parametrizado en todas las consultas.
- El LLM recibe solo la descripción del reporte y el nombre de la obra.

## 10. Límites y próximos pasos

1. Autenticación y roles (reportante, residente, seguridad, calidad).
2. Postgres/Supabase para multiusuario y despliegue serverless.
3. Fotos en almacenamiento de objetos y validación en campo.
4. Notificaciones de prioridad crítica por correo o WhatsApp.
5. Métricas: tiempo de primera respuesta, reincidencia por frente y cierre por responsable.
6. Ajuste de pesos de prioridad por empresa/obra, versionado y auditable.

## 11. Cómo encaja en la rúbrica de ConstruThon

| Criterio | Evidencia en el MVP |
|---|---|
| **A. Problema e impacto (25)** | Cola de atención priorizada, historial y responsables. Casos reales de materiales, seguridad y calidad. |
| **B. Producto que funciona (25)** | Flujo completo: registrar → analizar → confirmar → asignar → cambiar estado → cerrar. Otra persona puede usarlo sin ayuda. |
| **C. Uso de IA (15)** | Tres agentes, contratos JSON, motor de reglas verificable, fallback y declaración de límites. |
| **D. Viabilidad (10)** | Stack gratuito, LLM opcional, SQLite local y ruta clara a Postgres. Costos y límites explicados. |
| **E. Demo (25)** | Guion de 5 minutos con caso nuevo no precargado. Ver `docs/GUION-DEMO.md`. |

## 12. Reparto sugerido del equipo

- **Frontend**: panel, formularios, detalle y sello de prioridad.
- **IA**: prompts, contratos, validación y fallback.
- **Backend/datos**: API, repositorio, estados y reglas.
- **Integración/demo**: pruebas del flujo, datos, README y pitch.

## 13. Declaración de componentes previos

Este repositorio se preparó como **práctica y especificación técnica antes de ConstruThon**, tal como permiten las bases para componentes propios previos. Si se reutiliza total o parcialmente en la entrega, el equipo debe **declararlo en el README y en el formulario de entrega**, indicar qué se construyó durante el evento y agregar la cuenta de AECODE como miembro del repositorio.

Las bases exigen que la solución se construya el sábado 5 de diciembre. Este scaffold no reemplaza ese trabajo: sirve para llegar con decisiones tomadas y practicar el flujo.

## 14. Reiniciar la demo

```bash
npm run seed
```

Si el puerto está ocupado: `npm run dev -- --port 3001`.

Si SQLite queda bloqueado por un proceso anterior, cierra el servidor y vuelve a ejecutar `npm run seed`.

---

Hecho para ConstruThon 2026 · AECODE. Datos de prueba. No usar en obra real sin validación profesional.
