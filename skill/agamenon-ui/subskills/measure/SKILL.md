---
name: agamenon-ui-measure
description: Definir métricas de UI y evidencia suficiente para medir efectividad, eficiencia, satisfacción, accesibilidad y regresión.
---

# UI Measure

Medir es definir antes qué falsaría una decisión. ISO 9241-11 obliga a pensar en efectividad, eficiencia y
satisfacción dentro de un contexto; una captura no mide ninguna de las tres por sí sola.

## Panel mínimo por tarea

- **Efectividad:** task success, completion, error rate, recovery rate, content reachability.
- **Eficiencia:** time-on-task, steps, backtracks, target distance/size, decision alternatives, latency tolerance.
- **Satisfacción:** SUS u otro instrumento declarado, comentario y confianza, con muestra y fecha.
- **Accesibilidad:** keyboard path, focus order/visibility, names, contrast, target size, zoom/reflow.
- **Robustez:** long content, locale, empty/error/offline, permissions, reload and repeated mutation.
- **Visual/structural:** overflow, scroll ownership, layout shift, clipping, density and screenshot diff.

Reportar población, tarea, fixture, viewport, plataforma, adapter version, hash, sample size y limitaciones.

No usar una métrica aislada como autorización. Una mejora visual que empeora task success no es una mejora.
