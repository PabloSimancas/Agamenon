# UI Authority Hierarchy

La aprobación humana debe fijar decisiones reutilizables, no convertir cada página en una nueva fuente visual.
Una página puede ser evidencia de un patrón; sólo es autoridad de ruta cuando introduce una excepción explícita.
El registro activo del proyecto es la única fuente de promoción. El consumidor debe declarar la ruta de ese registro,
que prevalece sobre contratos o manifiestos históricos que conserven una aprobación anterior.

## Niveles

```text
intent
  → foundations / tokens
  → shell / layout-family
  → pattern / template
  → route composition
  → components / primitives
  → route × state × viewport × fixture evidence
```

- **Intent:** dirección conceptual, tono, densidad y confort globales. Requiere aprobación del brief.
- **Layout-family:** esqueleto espacial reusable: shell, contenedor, columnas, superficies, scroll, reflow y alcanzabilidad.
  Requiere aprobación humana antes de reutilizarse ampliamente.
- **Pattern/template:** composición reusable para una tarea: grupos semánticos, anatomía repetida, fronteras, jerarquía,
  copy, acciones y estados. Requiere aprobación humana y una page real como evidencia.
- **Route composition:** instancia de un pattern con contenido, permisos, datos y flujo concretos. Requiere contrato
  de adopción y evidencia; no requiere una nueva aprobación visual si conserva el linaje aprobado.
- **Component/primitive:** capacidad mecánica y accesible gobernada por foundations/tokens y, cuando es compuesta, por
  sus families/patterns consumidores. Tiene contrato técnico, estados, pruebas y evidencia en contexto; no puede definir
  por sí sola la composición de la página.

## Regla de aprobación

El showroom aprueba `scope="family"` para una `familyKind` de `layout-family` o `pattern`. `scope="route"` queda
reservado para una ruta que crea una familia/pattern nuevo, se desvía de la autoridad o tiene un flujo cuya
composición no puede expresarse con las autoridades existentes. `scope="batch"` sólo prepara una capa y nunca es aprobación.

Cada ruta debe registrar este linaje:

```text
route → pattern → layout-family → shell → foundations/tokens
```

Si falta un eslabón, la ruta queda bloqueada. Si una primitive o component necesita una regla de composición que no
proviene de su pattern consumidor, la brecha se escala a `pattern` o `layout-family`; no se resuelve con una variante local.

Un reset de autoridad retira el baseline anterior de forma lógica, conserva sus artefactos como historial y devuelve
las propuestas a `candidate`. Ningún registro histórico puede reactivarse sin nueva aprobación reusable.

## Criterio de promoción

Una composición nacida en una ruta se promueve a pattern sólo cuando tiene una segunda necesidad real o cuando se
declara desde el inicio como solución reusable y su contrato incluye usos, no usos, variantes permitidas,
anti-ejemplos, estados y evidencia. El mockup de la primera ruta permanece como exemplar, no como autoridad exclusiva.

