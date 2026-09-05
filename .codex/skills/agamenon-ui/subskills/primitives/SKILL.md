---
name: agamenon-ui-primitives
description: Diseñar primitivas pequeñas, accesibles, deterministas y reutilizables sin introducir reglas de negocio o layout de página.
---

# UI Primitives

Una primitiva encapsula una mecánica repetible: botón, input, icon, focus ring, separator o primitive equivalente de
la plataforma. No es automáticamente una solución porque pueda dibujarse. Debe declarar su gobierno por
foundations/tokens y sus contextos permitidos; la composición de página la decide el pattern superior.

## Contrato de cada primitiva

- propósito y no-propósito;
- API/props con tipos, defaults, composición y extensibilidad segura;
- anatomía y estados: idle, hover, focus, pressed, disabled, loading, invalid y readonly cuando aplique;
- nombre/rol/valor, teclado, pointer, touch y announcements;
- tamaño, hit area, spacing interno y contenido largo;
- tests unitarios/contractuales y fixture de interacción;
- fuente de tokens, versión, owner y política de breaking change;
- `governedBy`: foundations/tokens y, cuando aplique, los patterns/familias que la consumen; nunca una página aislada.

## Regla de frontera

No poner en una primitiva: permisos, fetch, navegación de negocio, decisión de workflow, layout global, scroll de la
página ni copy específico. Si necesita contexto para decidir qué hacer, probablemente es componente o pattern.

La prueba de calidad no es sólo Storybook: debe demostrar que la primitiva sigue operable dentro de un layout y flujo
reales. Si la propuesta visual exige una regla de grupo, jerarquía o frontera, la primitiva debe detenerse y escalar la
decisión a `pattern`/`layout-family`.
