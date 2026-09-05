---
name: agamenon-ui-layout
description: Diseñar y verificar shell, contenedores, grid, reflow, scroll, sizing y reachability para que una página no se rompa.
---

# UI Layout

El layout es un sistema de restricciones de espacio y movimiento. No se valida por una captura bonita: se valida con
contenido, viewport, interacción y scroll reales.

## Layout-family frente a composición de ruta

Una `layout-family` es la unidad reusable que puede aprobarse visualmente: define shell, contenedor, columnas,
superficies, scroll, reflow, sizing y reachability. Una ruta sólo selecciona esa familia y demuestra adopción.
La composición semántica —grupos, jerarquía, fronteras, orden y acciones— pertenece al `pattern` que consume la familia.

No se debe aprobar un layout aislado como una colección de posiciones ni una página como layout universal. Si una ruta
necesita otra relación espacial recurrente, se propone una nueva layout-family o pattern; si es única, se registra como
`routeOverride` con alcance, motivo, owner, expiración y evidencia.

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
11. La página tiene una densidad deliberada por región; no se usa el tamaño de la primitiva ni un gap genérico como
    sustituto de composición.
12. El recorrido visual conecta orientación, decisión, acción y feedback; la acción no queda separada por espacio
    decorativo o por una columna accidental.
13. La composición declara qué espacio, divisor, título o superficie expresa cada relación; no se usa una superficie
    para compensar una agrupación o jerarquía ausente.
14. Las unidades hermanas comparten alineación y anatomía; controles de contenido distinto no rompen la columna o el
    ritmo sin una razón explícita.

## Medidas recomendadas

`contentReachable`, `pageHorizontalOverflowFree`, `scrollOwner`, `reflow`, `focusOrder`, `focusNotObscured`,
`actionReachability`, `layoutShift`, `containerMinSize`, `bodyOverflow`, `floorCoverage`, `densityByRegion`,
`scanPath`, `firstViewportTaskVisible` y `primaryActionDistance`.

No imponer una retícula, gap o número de columnas universal: justificarlo por contenido y medirlo.
