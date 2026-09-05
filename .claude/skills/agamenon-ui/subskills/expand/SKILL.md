---
name: agamenon-ui-expand
description: Clasificar y cerrar una capacidad reusable faltante antes de implementar una pantalla.
---

# UI Expand

Esta subskill resuelve `EXPANSION_REQUIRED`. Su objetivo es cerrar la brecha más pequeña en la capa dueña, no
producir una variante local para que una pantalla parezca terminada.

## Secuencia

1. Reproducir la necesidad con la misma ruta, estado, viewport y fixture.
2. Enumerar los estados abiertos y entrópicos y sus consumidores.
3. Resolver primero el parent `layout-family`/`pattern` y buscar una fuente, token, componente o constraint existente.
4. Elegir la capa más baja que puede expresar o restringir la mecánica, sin bajar una decisión de composición al
   componente/primitive.
5. Cambiar una única fuente de verdad.
6. Añadir contrato de estados, accesibilidad, tests/evidencia, documentación y adopción objetivo.
7. Verificar consumidores transitivos y migración/deprecación si cambia el contrato.
8. Repetir `agamenon ui create` para liberar la creación de la pantalla.

## Decisión de palanca

- `open` → capability: token, primitive, component, core system o pattern.
- `entropic` → constraint, guideline, SSOT, lint, runtime gate o governance.
- composición rota → layout-family/pattern;
- acción distante o sin resultado → layout/flow;
- evidencia inestable → fixture/adapter/runtime.

No añadir props indefinidamente, no hardcodear valores y no actualizar baselines para ocultar drift.
