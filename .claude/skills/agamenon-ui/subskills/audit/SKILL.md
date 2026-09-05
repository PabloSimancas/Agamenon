---
name: agamenon-ui-audit
description: Auditar un system design existente y distinguir fallas de foundations, primitivas, componentes, layout, flujo, runtime y gobernanza.
---

# UI Audit

Auditar es inspeccionar sin arreglar a ciegas. Leer el manifiesto, el showroom, la autoridad, el corpus, los componentes
y las rutas; después reproducir el síntoma con el fixture más pequeño. La auditoría siempre precede a `create`, incluso
cuando el usuario pide una pantalla nueva o dice que "no hay nada".

## Orden de inspección

1. **Intención:** brief HTML, objetivo, persona, filosofía, tono, referencias, límites y estado de aprobación.
2. **Uso:** tarea, usuario, resultado, errores y frecuencia.
3. **Gobernanza:** fuente única, ownership, versiones, aliases, deprecaciones y excepciones.
4. **Foundations/tokens:** contraste, tipografía, ritmo, motion, nombres, tipos y generación.
5. **Primitiva/componente:** API, anatomía, estados, teclado, foco, nombre, disabled/loading/error.
6. **Layout:** sizing, flex/grid containment, min/max, overflow, scroll chain, reflow, sticky/fixed y floor.
7. **Pattern/template:** jerarquía, densidad, contenido real, responsive y composición entre regiones.
8. **Flujo/runtime:** navegación, mutaciones, permisos, feedback, recuperación y persistencia.

## Resultado de clasificación

Para cada hallazgo separar `symptom`, `cause`, `layer`, `status` (`covered`, `open`, `entropic`), `owner`,
`evidence` y `nextTest`. Si no existe manifiesto o ruta, registrar `BOOTSTRAP_REQUIRED`; si existe la ruta pero no
su autoridad, registrar `AUTHORITY_REQUIRED`; si falta o no está aprobado el brief, registrar `INTENT_REQUIRED`. No
tratar la ausencia de artefactos como permiso para inventar.

## Diagnóstico contra el error de “crear otra primitiva”

- si falla aislada en todos los contextos: foundation o primitive;
- si falla sólo al combinar: component/pattern/layout;
- si el control está lejos, oculto o no tiene resultado: layout/flow;
- si depende de datos, permisos, tiempo o navegación: runtime/negocio;
- si hay dos fuentes o drift: governance.

Cada hallazgo necesita severidad, reproducción, evidencia, capa dueña, owner y próximo test. `ui audit` debe quedar
en PASS estructural aunque el producto tenga brechas; las brechas se reportan, no se ocultan.
