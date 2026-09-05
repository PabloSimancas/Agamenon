---
name: agamenon-ui-create
description: Crear una pantalla sólo después de auditar, clasificar, resolver autoridad y cerrar las capacidades reutilizables necesarias.
---

# UI Create

Es el punto de entrada obligatorio para crear o refactorizar una página o ruta. No empieza por JSX, markup, CSS ni una
primitive.

## Gate

Ejecutar:

```text
agamenon ui create --file <manifest> --route <route>
# para una ruta existente en refactor
agamenon ui create --file <manifest> --route <route> --mode refactor
```

Después del comando, pero antes de aceptar `SCREEN_READY`, ejecutar la guarda adicional:

```text
node <agamenon-ui-skill-root>/scripts/validate-visual-review.mjs <visual-review.json>
```

El CLI confirma la autoridad mecánica; esta guarda confirma que la propuesta o el refactor no quedó sólo en shell,
tokens y primitivas. Si devuelve `FAIL`, la pantalla no se modifica aunque `ui create` haya devuelto `SCREEN_READY`.

Interpretar la decisión así:

- `BOOTSTRAP_REQUIRED` → cargar `bootstrap` y construir el mínimo system design;
- `INTENT_REQUIRED` → cargar `intent`, completar y aprobar el brief HTML inicial;
- `SHOWROOM_REQUIRED` → cargar `showroom`, preparar o corregir la propuesta y esperar aprobación humana de la family/pattern; sólo esperar aprobación de ruta si existe `routeOverride`;
- `AUTHORITY_REQUIRED` → cargar `authority`, resolver el linaje `route → pattern → layout-family → shell` y detener la implementación;
- `CLASSIFICATION_REQUIRED` → completar la clasificación de reusable capability;
- `EXPANSION_REQUIRED` → cargar `expand` y cerrar la fuente compartida;
- `COMPOSITION_REQUIRED` → cargar `composition-contract` y declarar el patrón, grupos, anatomía, fronteras y presupuesto de copy;
- `COMPOSITION_REVIEW_REQUIRED` → ejecutar la pasada independiente de composición;
- `QUALITY_REVIEW_REQUIRED` → cargar `visual-quality-contract` y completar la rúbrica de la composición completa;
- `PERCEPTUAL_REVIEW_REQUIRED` → ejecutar la pasada independiente de calidad visual;
- `FLOW_REVIEW_REQUIRED` → ejecutar la pasada independiente de tarea, feedback y recuperación;
- `SCREEN_READY` → implementar o refactorizar una sola ruta consumidora;
- `AUDIT_REQUIRED` → reparar el manifiesto y volver al inicio.

## Implementación permitida

Con `SCREEN_READY`, y sólo para la ruta solicitada:

1. leer el brief aprobado, `authorityLineage`, la layout-family, el pattern, fixture, estados, viewports e invariantes;
2. leer el contrato de composición y el contrato visual de calidad; conservar patrón, grupos, anatomía, economía de copy,
   densidad, jerarquía, recorrido e iconografía;
3. preservar comportamiento de negocio, navegación, persistencia, permisos y contratos API;
4. seleccionar la layout-family y el pattern aprobados; después usar foundations, tokens, primitives y components
   compatibles para expresarlos, y sólo entonces resolver layout, flujo y comportamiento de negocio;
5. usar tokens, primitives y components canónicos;
6. no crear composición equivalente local: si el pattern aprobado no alcanza, detenerse y promover una extensión o
   registrar una excepción de ruta antes de implementar;
7. ejecutar las revisiones independientes de composición, visual y flujo antes de aceptar la composición;
8. ejecutar evidencia route-level, no sólo snapshots aislados;
9. cerrar con `agamenon ui verify` y `agamenon ui improve` cuando corresponda, antes de pasar a otra página.

Si durante la implementación aparece una capacidad faltante, volver a `EXPANSION_REQUIRED`; no continuar con un
override local.
