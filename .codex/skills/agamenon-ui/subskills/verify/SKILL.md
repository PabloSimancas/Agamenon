---
name: agamenon-ui-verify
description: Ejecutar evidencia reproducible de rutas, estados, viewports, fixtures, layout, interacción y flujo.
---

# UI Verify

`ui verify` es el gate de cierre. El adaptador del consumidor renderiza y mide; Agamenon valida el contrato y la
completitud. No inventar DOM, screenshots ni resultados que el adaptador no entregó.

## Celda de evidencia

Cada combinación `route × viewport × state × fixture` debe registrar: autoridad, adapter/version/hash, environment,
acciones ejecutadas, medidas, assertions, screenshot/video opcional, timestamp y status.

## Capas de verificación

1. **V0 — Intent, reusable authority and coverage:** brief HTML aprobado y consumido, layout-family/pattern aprobado,
   `authorityLineage` completo, ruta inventariada, estados, viewports, fixtures, hashes y excepciones declaradas;
2. **V1 — Shell and pattern adoption:** adopción estática/runtime del shell, layout-family y pattern, sin equivalentes
   locales; una aprobación de ruta sólo es válida si existe `routeOverride` declarado;
3. **V2 — Structural geometry:** origen de contenido, gutters, sizing, superficies, orden, overflow, scroll y reflow;
4. **V3 — Perceptual quality:** rúbrica de orientación, composición, pattern fit, jerarquía, agrupación, fronteras,
   densidad, recorrido, ritmo, sizing,
   contenido, primer viewport, iconografía, localidad de acción y continuidad de flujo;
5. **V4 — Rendered comparison:** comparación visual determinista con mismas fuentes, locale, theme, fixture y
   animaciones deshabilitadas; máscaras mínimas y justificadas;
6. **V5 — Regression and governance:** consumidores, tokens, componentes, rutas no listadas, excepciones, baselines y
   CI.

Componentes y foundations se comprueban dentro de V0–V2: names, states, tokens, contrast, keyboard y target. El
flujo y la comprensión se comprueban dentro de V2–V5: task completion, scan path, loading/empty/error, feedback,
recovery, repeatability, navigation y revisiones independientes de composición, visual y flujo.

`PASS` exige todas las assertions requeridas y la aprobación de las pasadas de composición, visual y de flujo. `FAIL` exige fallas
concretas. `NOT_RUN` es bloqueo por ausencia de evidencia o capacidad; no es PASS parcial. Una captura no puede
sustituir la rúbrica ni demostrar por sí sola confort o comprensión.

Ejecutar además `node <agamenon-ui-skill-root>/scripts/validate-visual-review.mjs <visual-review.json>` y conservar
su resultado `agamenon.result.v1` junto con la evidencia de la ruta.

Ejecutar `agamenon ui verify`; después conservar el reporte y ejecutar `agamenon ui improve` si no hay PASS.
