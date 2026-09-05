# Registro de investigación: creación, reproducción y evolución de UI

**Estado:** base de conocimiento operativa para Agamenon UI  
**Actualizado:** 2026-08-28  
**Alcance:** principios agnósticos para foundations, primitivas, componentes, layout, patrones, flujo,
medición, versionamiento y mejora. No define colores, framework, marca ni reglas de negocio.

## Cómo se usa este registro

Agamenon debe distinguir tres niveles antes de convertir una afirmación en un gate:

1. **Normativo:** una norma o especificación externa define conformidad. Es `MUST` sólo dentro de su alcance
   declarado; por ejemplo, WCAG aplica a contenido web, no automáticamente a una aplicación nativa.
2. **Empírico/modelo:** una investigación explica un comportamiento humano o una técnica de ingeniería. Es
   `SHOULD INFORM`; se convierte en umbral sólo si el proyecto declara contexto, población y evidencia.
3. **Heurístico/operativo:** una práctica experta ayuda a decidir, pero no es ley universal. Es `RECOMMENDED`,
   con excepción documentada y prueba alternativa.

La regla de Agamenon es: no convertir una preferencia visual, una escala de spacing o una arquitectura de carpetas
en requisito universal sin fuente, contexto y mecanismo de verificación.

## Registro de fuentes

| ID | Fuente | Nivel | Qué aporta | Traducción a Agamenon |
|---|---|---|---|---|
| N-01 | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Normativo web | Perceptible, operable, comprensible y robusto; incluye reflow, foco, contraste, errores y targets. | Foundations y gates web; declarar plataforma y nivel de conformidad. |
| N-02 | [Meaningful Sequence](https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence) | Normativo web | El orden sólo es obligatorio cuando cambiarlo altera el significado. | Separar orden visual, DOM/lectura y flujo de tarea; verificar el que sea semánticamente relevante. |
| N-03 | [Focus Order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order) | Normativo web | El foco debe preservar significado y operabilidad. | Auditar tab order, foco tras mutaciones y foco no obstruido. |
| N-04 | [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/) | Guía técnica W3C | Los widgets no nativos deben implementar interacción de teclado y foco. | Componentes y patrones declaran teclado, escape, roving focus y recuperación. |
| N-05 | [APG dialog modal](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) | Guía técnica W3C | El modal contiene el foco, deja cerrar y devuelve el contexto al origen. | Probar overlay, scroll del modal, inert background y retorno de foco. |
| N-06 | [Design Tokens Format 2025.10](https://www.w3.org/community/reports/design-tokens/CG-FINAL-format-20251028/) | Especificación comunitaria | Formato JSON interoperable para intercambiar tokens entre herramientas. No es W3C Standard. | Tokens como datos versionables, tipados, con alias, descripción y fuente única. |
| N-07 | [ISO 9241-11:2018](https://www.iso.org/standard/63500.html) | Norma HCI | Usabilidad es un resultado de uso: efectividad, eficiencia y satisfacción en contexto. | Medir tareas y contexto; no declarar calidad sólo por apariencia o reutilización. |
| N-08 | [ISO 9241-210:2019](https://www.iso.org/standard/77520.html) | Norma HCD | Actividades centradas en la persona durante todo el ciclo de vida. | Init, audit e improve deben volver al contexto de uso y repetir medición. |
| N-09 | [ISO 9241-115:2024](https://www.iso.org/standard/80773.html) | Norma de diseño | Orienta diseño conceptual, interacción, UI y navegación. | El layout y la navegación parten de tareas, no de la tecnología disponible. |
| M-01 | [Fitts (1954)](https://www2.psychology.uiowa.edu/faculty/mordkoff/infoproc/pdfs/Fitts%201954.pdf) | Modelo experimental | Tiempo de apuntar depende de distancia y tamaño del objetivo. | Medir distancia/target y localidad de acciones; no imponer 44/48 px como ley universal. |
| M-02 | [Hick (1952)](https://doi.org/10.1080/17470215208416600) y [revisión](https://pubmed.ncbi.nlm.nih.gov/28434379/) | Modelo experimental | El tiempo de elección crece con alternativas e incertidumbre; hay límites y moderadores. | Revisar menús, toolbars y decisiones; reducir opciones cuando la tarea lo justifique. |
| M-03 | [Model Human Processor](https://iiif.library.cmu.edu/file/Newell_box00086_fld05937_doc0001/Newell_box00086_fld05937_doc0001.pdf) | Modelo cognitivo | Percepción, cognición y motor interactúan en tareas de UI. | Separar carga visual, decisión, memoria y ejecución al diagnosticar fricción. |
| M-04 | [Model-based UI engineering with design patterns](https://doi.org/10.1016/j.jss.2006.10.037) | Ingeniería HCI | Patrones pueden construir y transformar modelos hasta artefactos concretos. | Patterns y templates son decisiones de composición, no simples primitivas grandes. |
| M-05 | [Understanding and Supporting the Design Systems Practice](https://arxiv.org/abs/2205.10713) | Estudio exploratorio | Los sistemas deben capturar conocimiento estable y seguir siendo flexibles; se observa evolución bottom-up. | Promover componentes desde productos reales, pero consolidarlos con autoridad y contrato. |
| M-06 | [Design patterns for user interface for mobile applications](https://doi.org/10.1016/j.advengsoft.2009.01.017) | Investigación de patrones | Agrupar problemas por áreas facilita encontrar soluciones recurrentes. | Indexar patterns por problema/tarea, no sólo por nombre de componente. |
| H-01 | [Nielsen: 10 heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) | Heurística experta | Estado visible, control, consistencia, prevención y recuperación de errores, entre otras. | Inspección experta; no sustituye prueba con personas ni evidencia runtime. |
| H-02 | [Atomic Design](https://atomicdesign.bradfrost.com/outline/) | Modelo operativo | Átomos, moléculas, organismos, templates y páginas conectan abstracción con contexto. | Usar como vocabulario de composición, no como jerarquía rígida ni prueba de calidad. |
| Q-01 | [SUS: A quick and dirty usability scale](https://hci-studies.org/methods-and-measures/downloads/SUS_Brooke1996.pdf) | Instrumento | Medida breve y agnóstica de percepción global de usabilidad. | Medir satisfacción con contexto, muestra y fecha; reportar incertidumbre. |
| R-01 | [Systematic literature review on UI design for web applications](https://jtec.utem.edu.my/jtec/article/view/2918/2045) | Revisión | Organiza problemas y propuestas de la literatura de UI web. | Usar como mapa de búsqueda, no como autoridad normativa aislada. |
| G-01 | [Apple HIG — Layout](https://developer.apple.com/design/human-interface-guidelines/layout) | Guía oficial de práctica | Alineación, proximidad, jerarquía, agrupación lógica y divulgación progresiva mejoran comprensión y escaneabilidad. | `SHOULD INFORM`: declarar la jerarquía, la relación entre elementos y el primer recorrido; no copiar valores de plataforma. |
| G-02 | [Microsoft Fluent 2 — Layout](https://fluent2.microsoft.design/layout) | Guía oficial de sistema | La proximidad comunica relación; el espacio crea grupos y foco; los espaciadores no deben aplicarse ciegamente si rompen el patrón. | `SHOULD INFORM`: declarar relaciones, ritmo por nivel y motivos de densidad; permitir excepciones justificadas. |
| G-03 | [Material Design — Settings](https://m1.material.io/patterns/settings.html) | Guía oficial de patrón | Settings debe ser organizado, predecible y manejable; se priorizan y agrupan opciones; los labels deben ser breves. | `RECOMMENDED`: clasificar `settings-list` o `settings-form`, ordenar por frecuencia/riesgo y registrar grupos semánticos. |
| G-04 | [Material Design — Structure](https://m1.material.io/layout/structure.html) | Guía oficial de layout | Hay que evitar demasiadas regiones; las cards se reservan para separar contenido o aportar comportamiento que lo justifique. | `RECOMMENDED`: no usar cards, bordes o fondos como sustituto de una composición semántica. |
| G-05 | [Carbon — Forms pattern](https://carbondesignsystem.com/patterns/forms-pattern/) | Guía oficial de sistema | Agrupar tareas relacionadas, seguir un orden predecible, pedir sólo información necesaria y revelar inputs cuando son relevantes. | `SHOULD INFORM`: exigir orden de grupos, economía de contenido y disclosure declarado. |
| G-06 | [Carbon — Form usage](https://carbondesignsystem.com/components/form/usage/) | Guía oficial de componentes | Labels concisos, helper text sólo cuando es necesario y anatomía distinguible de header, body y footer. | `SHOULD INFORM`: separar label, ayuda, valor/control y acción; validar una anatomía común de filas. |
| G-07 | [GOV.UK — Question pages](https://design-system.service.gov.uk/patterns/question-pages/) | Guía oficial de servicio | Hint text debe ser una frase corta; una explicación larga debe vivir en contenido apropiado, no junto a cada control. | `SHOULD INFORM`: exigir presupuesto de copy, roles y prueba de borrado; bloquear ayuda repetida o extensa. |
| N-10 | [W3C — Meaningful Sequence](https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence) | Normativo web | Cuando el orden afecta significado, el orden programático debe preservarlo. | `MUST` dentro de web/WCAG: validar orden de contenido, DOM y composición significativa. |
| N-11 | [W3C — Focus Order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) | Normativo web | El foco debe preservar significado y operabilidad, y no saltar entre grupos sin razón. | `MUST` dentro de web/WCAG: comparar secuencia visual, DOM y foco. |

## Lo que sí puede ser un mínimo universal

Estas reglas son transversales en intención; el adaptador debe expresar cómo se verifican en web, desktop, mobile,
canvas o controles nativos:

- toda pantalla tiene una tarea, resultado esperado, contexto y usuario definidos;
- el contenido importante y la acción que lo modifica son alcanzables en el viewport/floor declarado;
- cada scroll tiene un dueño, el overflow accidental no oculta contenido y el 2D sólo existe donde la naturaleza del
  contenido lo exige;
- la geometría se prueba con contenido realista: longitudes, idioma, densidad, permisos, error y ausencia de datos;
- el orden que comunica significado y el orden de interacción preservan la tarea;
- toda mutación tiene estado de espera, éxito, error, feedback y recuperación apropiada;
- los controles tienen nombre, estado, foco y mecanismo de interacción perceptibles para sus modalidades;
- las decisiones de estilo, componentes y patrones tienen una fuente, owner, versión y ruta de migración;
- una captura aislada no es evidencia suficiente: la unidad mínima es `route × viewport × state × fixture`.

### Mínimo transversal de composición

Estas reglas describen relaciones, no estilos concretos:

- toda pantalla debe declarar el patrón de página antes de escoger componentes;
- toda pantalla debe declarar sus grupos semánticos, propósito, miembros, orden y frontera;
- cada familia de elementos hermanos debe compartir una anatomía reconocible;
- cada texto visible debe tener rol, información nueva y resultado de una prueba de borrado;
- espacio, divisor, título, superficie y disclosure deben tener una responsabilidad declarada;
- el primer recorrido debe poder explicarse como contexto → decisión → acción → resultado;
- una revisión independiente debe evaluar la composición completa, no sólo el shell o las primitivas.

## Lo que no debe fijarse como ley universal

No existe una fuente que obligue a usar exactamente una retícula de 4/8, un spacing concreto, un número fijo de
columnas, una paleta, una tipografía, `44 px`, `48 px`, Atomic Design o una única forma de nombrar componentes.
Agamenon puede recomendar esos valores, pero exige declarar el contexto, medir el efecto y permitir una excepción
con owner, fecha de expiración y evidencia alternativa.

## Modelo de decisión derivado

Antes de crear una primitiva, recorrer en este orden:

1. **Tarea:** ¿qué intenta completar la persona y qué resultado demuestra éxito?
2. **Contexto:** ¿qué datos, permisos, dispositivo, idioma, densidad y estado existen?
3. **Patrón:** ¿la página es una lista de settings, un formulario, un master-detail, datos densos u otra composición ya gobernada?
4. **Composición:** ¿qué grupos existen, qué relación expresa cada frontera y qué anatomía se repite?
5. **Contenido:** ¿qué textos son necesarios, cuáles compiten y qué desaparece en la prueba de borrado?
6. **Interacción:** ¿la acción está cerca del objeto, tiene feedback, evita errores y permite recuperar?
7. **Capacidad:** sólo si el fallo es mecánico, falta un primitive/component/pattern nuevo.
8. **Evidencia:** ¿qué medida, tarea, inspección o fixture falsará la decisión?

Esta secuencia protege contra el error observado en un proyecto consumidor: perfeccionar un botón o tarjeta mientras el shell,
el scroll, el layout o el flujo de negocio permanecen rotos.
