# Fuentes externas para el contrato UI

Estas fuentes son el suelo técnico del módulo agnóstico. La skill no afirma que una recomendación de diseño de
producto sea una obligación normativa: separa requisito externo, modelo empírico, heurística, política de Agamenon
y decisión del consumidor. Para la investigación completa, fuerza de cada fuente y límites de generalización, leer
[research-register.md](research-register.md).

## Requisitos normativos y guías W3C

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) — marco normativo; en particular información/relaciones, secuencia,
  reflow, navegación, input y asistencia.
- [1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow) — a 320 CSS px de ancho y 256 CSS px de
  alto no se debe exigir scroll en dos dimensiones salvo contenido cuya naturaleza lo requiera; el scroll 2D debe
  limitarse a la región necesaria.
- [1.3.2 Meaningful Sequence](https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence) — el orden que
  afecta el significado debe ser determinable programáticamente.
- [2.4.3 Focus Order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) — el orden de foco debe
  preservar significado y operabilidad.
- [2.4.11 Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum) — el foco
  no puede quedar completamente oculto por contenido creado por el autor.
- [2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) — un
  objetivo de puntero debe medir al menos 24×24 CSS px o cumplir una excepción de separación/equivalencia.
- [3.2.3 Consistent Navigation](https://www.w3.org/WAI/WCAG21/Understanding/consistent-navigation) — los
  mecanismos repetidos conservan su orden relativo.
- [3.3.1 Error Identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html) y
  [3.3.2 Labels or Instructions](https://www.w3.org/WAI/WCAG21/Understanding/labels-or-instructions.html) — los
  errores se identifican en texto y la entrada tiene labels/instrucciones.
- [ARIA keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/) y
  [modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) — foco visible, movimiento
  predecible, contención de foco en modal y retorno al contexto.

## Referencias técnicas de CSS y viewport

- [MDN overflow](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow) — diferencia
  entre clipping, scroll container, `overflow-x` y `overflow-y`; base para exigir un dueño de scroll.
- [MDN responsive design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design)
  — el layout debe adaptarse al rango de tamaños; un ancho fijo produce scrollbars y espacio vacío.
- [MDN flex](https://developer.mozilla.org/docs/Web/CSS/flex) — el tamaño mínimo del item puede impedir que flex
  se encoja; el contrato del proyecto debe probar la cadena de sizing.
- [MDN grid layout](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Grids) —
  `minmax()` y columnas mínimas permiten declarar cuándo una grilla refluye.

## Traducción a gates

## Normas de ciclo de vida y diseño

- [ISO 9241-11:2018](https://www.iso.org/standard/63500.html) — usabilidad como efectividad, eficiencia y
  satisfacción en contexto.
- [ISO 9241-210:2019](https://www.iso.org/standard/77520.html) — diseño centrado en la persona durante el ciclo de
  vida.
- [ISO 9241-115:2024](https://www.iso.org/standard/80773.html) — diseño conceptual, interacción, UI y navegación.

## Modelos y evidencia HCI

- [Fitts (1954)](https://www2.psychology.uiowa.edu/faculty/mordkoff/infoproc/pdfs/Fitts%201954.pdf) — distancia y
  tamaño influyen en el apuntado.
- [Hick (1952)](https://doi.org/10.1080/17470215208416600) — alternativas e incertidumbre influyen en el tiempo de
  elección; usar con sus moderadores.
- [Model Human Processor](https://iiif.library.cmu.edu/file/Newell_box00086_fld05937_doc0001/Newell_box00086_fld05937_doc0001.pdf)
  — separar percepción, cognición y ejecución.
- [Model-based UI engineering with design patterns](https://doi.org/10.1016/j.jss.2006.10.037) — patrones como
  bloques para transformar modelos en interfaces concretas.
- [Understanding and Supporting the Design Systems Practice](https://arxiv.org/abs/2205.10713) — conocimiento
  estable, flexibilidad por producto y evolución bottom-up.

Las fuentes anteriores alimentan L1–L7 y F1–F7 de `layout-flow-contract.md` y las subskills del router. Agamenon
valida la declaración y la evidencia; no sustituye el juicio del proyecto sobre qué contenido requiere 2D, qué floor
admite su plataforma o qué acción es primaria.
