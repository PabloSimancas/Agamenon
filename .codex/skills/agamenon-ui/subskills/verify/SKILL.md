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

1. **V0 — Intent, authority and coverage:** brief HTML aprobado y consumido, ruta inventariada, autoridad aprobada, estados, viewports, fixtures, hashes y
   excepciones declaradas;
2. **V1 — Shell and pattern adoption:** adopción estática/runtime del shell y pattern, sin equivalentes locales;
3. **V2 — Structural geometry:** origen de contenido, gutters, sizing, superficies, orden, overflow, scroll y reflow;
4. **V3 — Rendered comparison:** comparación visual determinista con mismas fuentes, locale, theme, fixture y
   animaciones deshabilitadas; máscaras mínimas y justificadas;
5. **V4 — Regression and governance:** consumidores, tokens, componentes, rutas no listadas, excepciones, baselines y
   CI.

Componentes y foundations se comprueban dentro de V0–V2: names, states, tokens, contrast, keyboard y target. El
flujo se comprueba dentro de V2–V4: task completion, loading/empty/error, feedback, recovery, repeatability y
navigation.

`PASS` exige todas las assertions requeridas. `FAIL` exige fallas concretas. `NOT_RUN` es bloqueo por ausencia de
evidencia o capacidad; no es PASS parcial.

Ejecutar `agamenon ui verify`; después conservar el reporte y ejecutar `agamenon ui improve` si no hay PASS.
