---
name: agamenon-ui-audit
description: Auditar un system design existente y distinguir fallas de foundations, primitivas, componentes, layout, flujo, runtime y gobernanza.
---

# UI Audit

Auditar es inspeccionar sin arreglar a ciegas. Leer el manifiesto, la autoridad, el corpus, los componentes y las
rutas; después reproducir el síntoma con el fixture más pequeño.

## Orden de inspección

1. **Uso:** tarea, usuario, resultado, errores y frecuencia.
2. **Gobernanza:** fuente única, ownership, versiones, aliases, deprecaciones y excepciones.
3. **Foundations/tokens:** contraste, tipografía, ritmo, motion, nombres, tipos y generación.
4. **Primitiva/componente:** API, anatomía, estados, teclado, foco, nombre, disabled/loading/error.
5. **Layout:** sizing, flex/grid containment, min/max, overflow, scroll chain, reflow, sticky/fixed y floor.
6. **Pattern/template:** jerarquía, densidad, contenido real, responsive y composición entre regiones.
7. **Flujo/runtime:** navegación, mutaciones, permisos, feedback, recuperación y persistencia.

## Diagnóstico contra el error de “crear otra primitiva”

- si falla aislada en todos los contextos: foundation o primitive;
- si falla sólo al combinar: component/pattern/layout;
- si el control está lejos, oculto o no tiene resultado: layout/flow;
- si depende de datos, permisos, tiempo o navegación: runtime/negocio;
- si hay dos fuentes o drift: governance.

Cada hallazgo necesita severidad, reproducción, evidencia, capa dueña, owner y próximo test. `ui audit` debe quedar
en PASS estructural aunque el producto tenga brechas; las brechas se reportan, no se ocultan.
