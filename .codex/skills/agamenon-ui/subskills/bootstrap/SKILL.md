---
name: agamenon-ui-bootstrap
description: Construir el mínimo system design reproducible cuando no existe sistema, ruta, autoridad o capacidad suficiente.
---

# UI Bootstrap

Usar cuando el audit devuelve `BOOTSTRAP_REQUIRED`, cuando la primera ruta no puede expresarse o cuando no existe
autoridad suficiente para comenzar. El bootstrap empieza consumiendo el brief HTML de intención del cliente; no es
una galería ni una excusa para dejar un sistema paralelo.

## Entrega mínima

1. brief de intención completo y aprobado: objetivo, persona, filosofía, tono, dirección visual, referencias y límites;
2. contexto de usuario, tarea, plataforma y riesgo derivado del brief;
3. mapa de estados y matriz `route × viewport × state × fixture`;
4. propuesta del showroom revisada y aprobada por la persona responsable;
5. autoridad aprobada o draft detenido en `AUTHORITY_REQUIRED`;
6. foundations, tokens y core layout suficientes para el primer caso;
7. primitives/components sólo para estados reales;
8. un pattern/template y una ruta representativa;
9. governance, owner, fuente única, versión y gates;
10. evidencia route-level de la primera ruta.

Construir bottom-up, pero de forma vertical: `foundations → tokens → core systems/shell → primitives → components →
patterns → layout/flow → negocio`. Cerrar primero una ruta real y sus dependencias, no completar toda la biblioteca
antes de probar composición y flujo. Un item `batch` sólo prepara una capa compartida; no aprueba migraciones masivas.

## Criterio de salida

No devolver `SCREEN_READY` si faltan brief aprobado, autoridad reusable de family/pattern o `routeOverride` revisado,
`authorityLineage`, capabilityCheck, fixture,
estados o viewports. La
primera ruta debe demostrar que el sistema puede expresar la tarea y que no deja roto el layout general.
