# Investigación UI de Agamenon

Este documento registra la decisión de arquitectura y apunta al registro detallado que se distribuye junto con la
skill:

- [Registro de investigación y fuentes](../../skill/agamenon-ui/references/research-register.md)
- [Contrato agnóstico de layout y flujo](../../skill/agamenon-ui/references/layout-flow-contract.md)
- [Loop único de creación, bootstrap, autoridad y expansión](../../skill/agamenon-ui/references/creation-loop.md)
- [Brief HTML de intención del cliente](../../skill/agamenon-ui/assets/templates/ui-intent.html)
- [Showroom HTML de revisión y aprobación](../../skill/agamenon-ui/assets/templates/ui-review-board.html)
- [Router de la skill UI](../../skill/agamenon-ui/SKILL.md)

## Decisión

La autoridad visual se revisa en un showroom antes de migrar páginas. Las propuestas para familias faltantes se
presentan como items versionados y la persona responsable debe aprobar o corregir cada item. La aprobación del tablero
no autoriza una migración masiva: la unidad de cambio sigue siendo una ruta, con su propio contract, fixture, estados,
viewports, invariantes y evidencia.

La construcción y el refactor siguen un camino ascendente por ruta: `foundations → tokens → core systems/shell →
primitives → components → patterns → layout/flow → negocio → verify`. Una capacidad faltante se cierra primero en su
capa compartida; cuando no falta, se modifica sólo la composición local de la página.

Agamenon no debe imponer un estilo visual concreto; debe imponer un método para que cada consumidor fabrique,
reproduzca, mida y mejore su propio system design. Cada flujo comienza consumiendo un brief HTML de intención donde
el cliente define objetivo, filosofía, tono, referencias y límites. El brief orienta, pero no define templates,
primitivas, componentes ni autoridad de ruta. La receta se organiza en siete capas y en subskills de ciclo de vida.
La unidad de reproducibilidad sigue siendo:

`route × viewport × state × fixture`

Toda creación de pantalla exige brief aprobado con entre 1 y 5 páginas visuales de muestra reales y usa el loop `audit → classify → capability check → authority/bootstrap
→ expand o screen adoption → verify → improve`. Si falta el brief, la salida es `INTENT_REQUIRED`; si no existe
system design, `BOOTSTRAP_REQUIRED`; si falta autoridad, `AUTHORITY_REQUIRED`; si falta capacidad reusable,
`EXPANSION_REQUIRED`. La pantalla sólo puede comenzar con `SCREEN_READY`.

## Base investigada

La investigación combina WCAG 2.2 y WAI-ARIA APG para requisitos web de accesibilidad e interacción; ISO 9241-11,
210 y 115 para usabilidad, diseño centrado en la persona, UI y navegación; DTCG para intercambio de tokens; Fitts,
Hick y el Model Human Processor para razonar sobre costo de apuntar, elegir y ejecutar; ingeniería UI basada en
modelos/patrones y literatura de design systems para composición y evolución; Nielsen, Atomic Design y SUS como
instrumentos operativos, no como leyes universales.

## Regla de generalización

Sólo se eleva a mínimo transversal la intención que puede traducirse entre plataformas: contenido alcanzable, scroll
con dueño, adaptación sin pérdida de significado, interacción recuperable, nombres/estados/foco operables,
autoridad única, versión y evidencia. Los números concretos de spacing, targets, columnas o viewport deben declarar
plataforma, fuente, contexto y prueba.

## Historial

- 2026-08-28: primera investigación estructurada y familia inicial de subskills.
- 2026-08-28: bootstrap, autoridad única y gate previo a la creación de pantallas.
- 2026-08-28: brief HTML de intención conceptual como entrada obligatoria y separada del system design concreto.
