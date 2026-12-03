# Guion de demo · ObraAlert AI

Objetivo: demostrar en 5 minutos que el producto **funciona**, que la IA **aporta valor verificable** y que la **decisión queda en la persona**. Sin diapositivas: la app es la presentación.

## Antes de empezar (checklist)

- [ ] `npm run seed` ejecutado. 6 incidencias cargadas.
- [ ] `npm run dev` corriendo y `http://localhost:3000` abierto.
- [ ] Sin LLM configurado para que la demo sea instantánea y determinística (o con LLM probado y clave válida).
- [ ] Pestañas abiertas: Panel, INC-001, Nueva incidencia. La pestaña de arquitectura es opcional.
- [ ] Zoom al 100 %, ventana 1440×900. Fuente legible.
- [ ] Notificaciones del sistema silenciadas.
- [ ] Un caso nuevo **no precargado** listo para escribir o pegar.
- [ ] Plan B: si falla la red, la app funciona igual con reglas. Si falla el servidor, tener capturas del flujo.

## Guion de 5 minutos

### 0:00–0:45 · El problema

**Pantalla:** Panel.

**Decir:**
> “En obra, las incidencias se reportan por WhatsApp y se pierden. No falta información: falta decidir qué atender primero. Un andamio sin baranda y un proveedor retrasado no pueden tener la misma prioridad. ObraAlert ordena la cola por riesgo, bloqueo y cronograma.”

**Señalar:** la cola, el contador de críticas, el “sin confirmar”.

### 0:45–1:30 · La solución

**Pantalla:** Panel → INC-001.

**Decir:**
> “Cada reporte entra a tres agentes. El analista lo entiende; el priorizador aplica reglas públicas; el recomendador propone acciones. La prioridad no la inventa el modelo: se calcula con puntos y umbrales que cualquiera puede revisar.”

**Señalar:** el puntaje 75/100, los factores +45/+25/+5 y la alerta de suspensión.

### 1:30–2:30 · Demostración real (caso nuevo)

**Pantalla:** “Reportar incidencia”.

**Acción:** pulsa el caso **“Seguridad crítica”** y luego **“Registrar y analizar”**.

**Decir:**
> “Este caso no está precargado. Reporto un andamio sin baranda en el bloque C, nivel 3. La app lo clasifica, detecta el riesgo, calcula 75/100 y propone suspender la actividad.”

**Señalar:** el análisis aparece completo en segundos. El motor usado se muestra en la cabecera (“Motor de reglas” o el modelo LLM).

### 2:30–3:30 · Agentes y explicabilidad

**Pantalla:** detalle de la incidencia nueva.

**Decir:**
> “El analista encontró categoría, elementos y datos faltantes. El priorizador muestra exactamente qué sumó: riesgo 45, bloqueo 25, información verificable 5. El recomendador propone acciones con rol responsable y cómo verificar el cierre.”

**Señalar:** “Información faltante” y la lista de acciones. Marca una acción como hecha.

### 3:30–4:30 · La decisión humana

**Pantalla:** sello de prioridad y gestión.

**Acción:** pulsa **“Crítica”** en el sello. Luego asigna un responsable y cambia el estado a **“En proceso”**.

**Decir:**
> “La IA sugiere, pero no firma. El residente confirma la prioridad. Si no está de acuerdo, la corrige: el sistema guarda la sugerencia y la decisión por separado. Todo queda en el historial.”

**Señalar:** el sello, el nombre y la hora, el aviso de confirmación, el historial.

### 4:30–5:00 · Impacto y cierre

**Pantalla:** Panel.

**Decir:**
> “Con esto, una obra sabe qué atender primero, quién es responsable y qué falta verificar. El piloto cuesta casi cero: corre en SQLite, el LLM es opcional y la migración a Postgres está aislada. Detectamos, priorizamos y actuamos; la decisión sigue siendo del profesional.”

## Preguntas del jurado y respuestas

**¿La IA decide la prioridad?**
No. La prioridad la calcula un motor de reglas en TypeScript, con puntos y umbrales públicos. El LLM solo redacta el análisis y las recomendaciones. La persona confirma o corrige.

**¿Qué pasa si el LLM se equivoca o no hay internet?**
Se usa el fallback local: plantillas por categoría y el mismo motor de reglas. La app funciona sin clave de API. La UI indica qué motor se usó.

**¿Cómo evitan que alucine?**
Contratos JSON validados, campos obligatorios, listas acotadas y una red de seguridad: si las reglas detectan riesgo de seguridad, el modelo no puede apagarlo. Además, el LLM no recibe la prioridad como algo que pueda cambiar.

**¿Cómo se calcula el 75/100?**
Riesgo 45 + bloqueo 25 + información verificable 5. Los umbrales están publicados en la app y en el README. Cualquiera puede recalcularlo.

**¿Esto reemplaza al residente o al supervisor?**
No. Reduce el tiempo de triaje y deja trazabilidad. No certifica seguridad ni ordena trabajos. La decisión y la firma son humanas.

**¿Qué pasa con los datos?**
Solo datos de prueba. No se envían fotos al modelo, no hay claves en el repo y las consultas son parametrizadas. Para un piloto se agregaría autenticación y Postgres.

**¿Cuánto cuesta operarlo?**
Hosting y base de datos gratuitos o de bajo costo. El motor de reglas no tiene costo por uso. El LLM es opcional y se puede limitar por incidencia. El piloto necesita autenticación y almacenamiento de fotos.

**¿Qué falta para producción?**
Roles y autenticación, Postgres, fotos en object storage, notificaciones críticas, métricas de tiempo de respuesta y validación en campo con el residente.

**¿Es solo un dashboard?**
No. El sistema ejecuta el flujo completo: analiza, prioriza, recomienda, asigna, cambia estado, registra notas y conserva el historial. El dashboard es la vista, no el producto.

**¿Cómo lo construyeron en 8 horas?**
El alcance está acotado a 4 módulos. La prioridad es determinística, los agentes comparten un contrato y hay fallback. El equipo puede trabajar en paralelo: UI, agentes, datos y demo.

## Plan de respaldo

| Falla | Acción |
|---|---|
| LLM lento o caído | La app ya usa reglas. No digas “falló”: muestra el badge “Motor de reglas”. |
| Puerto ocupado | `npm run dev -- --port 3001` |
| Base corrupta | `npm run seed` y recarga. |
| No carga la app | Ten capturas de panel, detalle y sello. Explica el flujo con ellas. |
| Se acaba el tiempo | Salta la nota y el cambio de estado; prioriza sello + caso nuevo. |

## Reparto durante la demo

- **Persona 1 (conduce):** comparte pantalla, hace clics y cuenta la historia.
- **Persona 2 (apoyo):** vigila el tiempo, responde preguntas técnicas y tiene el plan B.
- **Persona 3 (si hay):** registra preguntas del jurado y prepara datos.
- **Persona 4 (si hay):** controla el chat de Zoom y el tiempo de 5 + 3 minutos.

## Frases que conviene evitar

- “La IA decide la prioridad.” → “La IA analiza; las reglas priorizan; la persona decide.”
- “Es 100 % automático.” → “Automatiza el triaje; la decisión queda en el responsable.”
- “Funciona para cualquier obra.” → “Funciona para obras con supervisión y reportes de campo; el piloto lo valida.”
