---
name: agamenon-ui-layout
description: Diseñar y verificar shell, contenedores, grid, reflow, scroll, sizing y reachability para que una página no se rompa.
---

# UI Layout

El layout es un sistema de restricciones de espacio y movimiento. No se valida por una captura bonita: se valida con
contenido, viewport, interacción y scroll reales.

## Invariantes mínimos

1. Existe un viewport/floor declarado y probado; en web incluir 320 CSS px × 256 CSS px como base WCAG.
2. Todo contenido relevante es alcanzable verticalmente; ningún `height`/clipping lo desaparece.
3. El body no obtiene overflow horizontal accidental; cada scroll horizontal tiene un dueño visible y justificado.
4. El scroll 2D queda confinado a tablas, canvas, mapas u otros contenidos cuya naturaleza lo exige.
5. Flex/grid permite encogimiento y wrapping; se prueban `min-width`, `min-height`, intrinsic sizing y overflow.
6. Sticky/fixed/overlay no tapa foco, acciones, mensajes ni el piso de contenido; safe areas y barras cuentan.
7. La jerarquía conserva orden significativo al reflow y el foco sigue una operación comprensible.
8. La acción que modifica un objeto está cerca, visible, alcanzable y asociada a su feedback.
9. Se prueban longitudes, locale, densidad, zoom, permisos, vacío, error y datos máximos.
10. La responsive strategy está declarada: reflow, scroll local, transformación de patrón o excepción.

## Medidas recomendadas

`contentReachable`, `pageHorizontalOverflowFree`, `scrollOwner`, `reflow`, `focusOrder`, `focusNotObscured`,
`actionReachability`, `layoutShift`, `containerMinSize`, `bodyOverflow` y `floorCoverage`.

No imponer una retícula, gap o número de columnas universal: justificarlo por contenido y medirlo.
