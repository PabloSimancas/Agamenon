# Investigación UI de Agamenon

Este documento registra la decisión de arquitectura y apunta al registro detallado que se distribuye junto con la
skill:

- [Registro de investigación y fuentes](../../skill/agamenon-ui/references/research-register.md)
- [Contrato agnóstico de layout y flujo](../../skill/agamenon-ui/references/layout-flow-contract.md)
- [Router de la skill UI](../../skill/agamenon-ui/SKILL.md)

## Decisión

Agamenon no debe imponer un estilo visual concreto; debe imponer un método para que cada consumidor fabrique,
reproduzca, mida y mejore su propio system design. La receta se organiza en siete capas y en subskills de ciclo de
vida. La unidad de reproducibilidad sigue siendo:

`route × viewport × state × fixture`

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
