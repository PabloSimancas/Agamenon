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

1. estructura: manifest, owners, schemas y expected cells;
2. foundations/components: names, states, tokens, contrast, keyboard y target;
3. layout: reachability, body overflow, local scroll, reflow, floor, clipping y action locality;
4. flow: task completion, loading/empty/error, feedback, recovery, repeatability y navigation;
5. governance: authority, fixture stability, version, diff hash y exception policy.

`PASS` exige todas las assertions requeridas. `FAIL` exige fallas concretas. `NOT_RUN` es bloqueo por ausencia de
evidencia o capacidad; no es PASS parcial.

Ejecutar `agamenon ui verify`; después conservar el reporte y ejecutar `agamenon ui improve` si no hay PASS.
