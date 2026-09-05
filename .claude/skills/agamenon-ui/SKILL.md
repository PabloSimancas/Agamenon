---
name: agamenon-ui
description: >-
  Auditar, clasificar, bootstrapear, ampliar, crear, reproducir, medir y mejorar un system design agnóstico al
  proyecto. Obliga a resolver autoridad y capacidad reusable antes de crear una pantalla; usa la CLI como arnés y
  permite que cada proyecto aporte su propio adaptador de renderizado y fixtures.
---

# Agamenon UI

Esta skill contiene el know-how agnóstico de un system design. No es un design system visual concreto y no
elige colores, componentes, framework, plataforma ni dominio por el proyecto consumidor. El proyecto consumidor
define esos valores; Agamenon define la receta, los contratos, las preguntas y los gates.

Esta es la única autoridad de Agamenon para fabricar, evolucionar, verificar o refactorizar UI. Los consumidores
pueden conservar tokens, componentes, patterns, rutas y adaptadores propios, pero no pueden mantener otra skill,
workflow o corpus paralelo que defina el proceso de UI.

## Frontera de responsabilidad

Agamenon owns:

- el brief inicial de intención conceptual del cliente y su consumo trazable antes de crear UI;
- el modelo de siete capas y la regla de una fuente/propietario por decisión;
- la enumeración de estados y la unidad de prueba `route × viewport × state × fixture`;
- los invariantes mínimos de layout, interacción, accesibilidad y flujo;
- el contrato transversal de calidad perceptual: comprensión, jerarquía, agrupación, densidad, ritmo, pesos,
  iconografía y confort visual;
- el contrato de composición semántica: patrón de página, grupos, anatomía repetida, economía de copy y fronteras;
- el contrato para que un adaptador del proyecto produzca evidencia medible;
- la clasificación de una brecha: foundation, token, core layout, componente, patrón, flujo/negocio, runtime o gobernanza;
- la validación y el reporte reproducible mediante `agamenon ui`.

El proyecto consumidor owns:

- su autoridad visual, vocabulario, tokens, componentes, patrones y reglas de negocio;
- el registro real de rutas, permisos, sesión, datos, locale, fuentes y plataforma;
- el adaptador que abre la aplicación, ejecuta acciones y mide el DOM, canvas o controles nativos;
- la evidencia producida por ese adaptador.

Cuando el consumidor declara un registro activo de autoridades, ese registro es la única fuente de qué layout-family
o pattern está promovido. El consumidor debe declarar su registro activo: todo contrato, mockup o
manifiesto que no figure en `activeAuthorities` se trata como historial o candidate, aunque conserve una aprobación
histórica en su propio archivo. No existe carryover implícito al cambiar de modelo.

No se debe copiar una implementación concreta dentro de esta skill. Una regla que dependa de POS, React,
Tailwind, Electron o una marca pertenece al proyecto consumidor o a su adaptador.

## Dónde se aprueba la UI

La aprobación humana se concentra en decisiones reutilizables: `layout-family` y `pattern/template`. Una ruta es una
instancia de esas decisiones, no una nueva autoridad visual por defecto. Debe declarar y demostrar el linaje
`route → pattern → layout-family → shell → foundations/tokens`.

Las primitivas y componentes pertenecen a un nivel inferior: se aprueban mediante contrato técnico, accesibilidad,
estados, pruebas y evidencia en el pattern consumidor. No pueden inventar por sí solos la jerarquía o la composición
de una página. Si necesitan una regla que no heredan de su pattern, la brecha se escala a `pattern` o `layout-family`.

La revisión humana de una ruta sólo se exige cuando crea una familia/pattern nuevo, se desvía de la autoridad o
introduce un flujo cuya composición no puede expresarse con el sistema aprobado. El detalle operativo está en
[authority-hierarchy](references/authority-hierarchy.md).

## Brief inicial de intención

Todo flujo UI comienza con `docs/ui-intent.html`, creado por `agamenon ui init` y completado por el cliente o la
persona responsable del producto. El brief registra objetivo macro, usuario y contexto, filosofía, tono, dirección
visual, densidad y confort esperados, de 1 a 5 páginas visuales de muestra, límites y aprobación. Debe existir al menos una página visual real y no
puede contener más de cinco; las imágenes se consumen como evidencia de intención: el agente debe
traducirlas a texto sobre qué comunican, qué conservar, qué evitar y por qué.

El brief es una guía conceptual, no un template de pantalla ni una autoridad visual de ruta. Incluye el suelo
general de layout y flujo de Agamenon, pero no define tokens, primitivas, componentes, grids ni CSS. `ui audit`,
`ui create`, `ui verify` y las subskills deben leerlo; una ruta no puede llegar a `SCREEN_READY` sin un brief HTML
completo y aprobado. La subskill especializada está en [intent](subskills/intent/SKILL.md).

## Las siete capas

1. **Foundations:** accesibilidad, ergonomía, tipografía, ritmo, movimiento y contraste.
2. **Tokens:** valores nombrados, con una única fuente y salidas generadas.
3. **Core systems:** shell, layout, grid, sizing, overflow, scroll, theme y build wiring.
4. **Components:** primitivas con API, anatomía, estados y mecánica encapsulada.
5. **Patterns:** composiciones sancionadas de página, sección y flujo.
6. **Guidelines:** decisiones de cuándo, dónde, cuál y por qué.
7. **Governance:** ownership, autoridad, versionado, adopción, excepciones y gates.

Las capas inferiores proveen; las superiores referencian. Ninguna capa debe reescribir una decisión de otra.

## Familia de subskills

Esta skill es el router. Las instrucciones especializadas viven en `subskills/` para mantener la carga progresiva:

| Momento | Subskill | Resultado principal |
|---|---|---|
| Intención inicial | `intent` | Brief HTML del cliente, referencias traducidas y límites conceptuales aprobados. |
| Evidencia de conocimiento | `research` | Fuente, fuerza, alcance, limitación y gate derivado. |
| Inicio | `init` | Contexto, capas, owners, rutas, estados, fixtures y plan de medida. |
| System design vacío | `bootstrap` | Mínimo system design vertical y primera ruta reproducible. |
| Autoridad | `authority` | Layout-family/pattern aprobado, linaje de ruta, contrato, manifest, hash e invariantes. |
| Showroom | `showroom` | Tablero visual para revisar y aprobar layout-families/patterns; las rutas sólo aparecen por excepción. |
| Calidad perceptual | referencia `visual-quality-contract` | Rúbrica de comprensión, densidad, jerarquía, recorrido ocular, ritmo, iconos y confort. |
| Composición de página | referencia `composition-contract` | Patrón, grupos semánticos, anatomía repetida, relaciones, fronteras y presupuesto de contenido. |
| Capacidad | `expand` | Capacidad reusable o constraint cerrado en su fuente única. |
| Creación de pantalla | `create` | Gate obligatorio antes de modificar una página o ruta. |
| Arquitectura | `foundations`, `primitives`, `components`, `layout`, `patterns`, `flow` | Decisiones expertas por capa sin mezclar negocio con mecánica. |
| Medición | `measure` | Métricas de efectividad, eficiencia, satisfacción, accesibilidad y robustez. |
| Ciclo operativo | `audit`, `verify`, `improve`, `governance` | Diagnóstico, evidencia, corrección y evolución versionada. |

El agente debe cargar sólo la subskill que corresponda al momento y las referencias que ésta indique. No tratar
Atomic Design, una escala de spacing o una regla de un proveedor como ley universal.

## Método obligatorio

Antes de emitir una autorización de pantalla o iniciar una migración, la skill debe consumir el preflight global de
Agamenon con la misma CLI: `npx --no-install agamenon setup doctor --json`, `doctor --json`, `spec doctor --json-out` y
`plan validate --json`. Si falla, la salida es `HARNESS_REQUIRED` y sólo se puede registrar o reparar el bloqueo;
no se modifica la página ni se abre una unidad planificada. Este gate es independiente del audit visual: un contrato
UI válido no compensa un arnés global inconsistente.

1. **Caracterizar:** enumerar data, interacción, selección, densidad, viewport, locale, permisos y estado del sistema.
2. **Modelar comprensión:** declarar tarea, primer recorrido, patrón de página, grupos semánticos, anatomía repetida,
   pesos visuales, acción principal, siguiente decisión e impacto de una lectura lenta o errónea.
3. **Medir la brecha:** marcar cada estado como `covered`, `entropic` o `open`.
4. **Elegir palanca:** `open` necesita capacidad; `entropic` necesita constraint y consolidación de SSOT.
5. **Asignar owner:** colocar cada decisión en una sola capa.
6. **Nombrar enforcement:** componente, token, lint, test, evidencia runtime, CI o revisión explícita.
7. **Investigar:** cuando una regla no sea obvia, consultar el registro de fuentes y clasificarla como normativa,
   empírica o heurística antes de fijarla.
8. **Verificar:** repetir el mapa y no declarar completo mientras queden celdas sin prueba.

## Loop por defecto para toda pantalla

Toda solicitud de crear, cambiar o refactorizar una página debe ejecutar el siguiente loop, aunque el usuario sólo
pida "hacer la pantalla". La aprobación del showroom es humana y explícita: se aprueban familias de layout y patterns;
una página sólo se aprueba como excepción cuando no puede consumir una autoridad existente.

```text
AUDIT → INTENT → SHOWROOM → CLASSIFY → CAPABILITY CHECK → AUTHORITY GATE
      → QUALITY CONTRACT → COMPOSITION REVIEW → EXPAND o SCREEN ADOPTION → PERCEPTUAL + FLOW REVIEW
      → VERIFY → IMPROVE → AUDIT
```

La orden determinista de entrada es:

```text
agamenon ui init --out docs/ui-system.json --intent docs/ui-intent.html
agamenon ui create --file docs/ui-system.json --route <route>
```

`SCREEN_READY` es la única salida que permite modificar la pantalla. Además de los gates técnicos, exige el contrato
`agamenon.ui-visual-review.v1` con composición declarada, sus dimensiones aplicables y sus pasadas de composición,
visual y flujo completas. Si falta showroom aprobado, la ruta queda en
`SHOWROOM_REQUIRED`; si falta autoridad, la ruta queda en
`AUTHORITY_REQUIRED`; si falta el brief inicial, queda en `INTENT_REQUIRED`; si la necesidad es `open` o `entropic`,
queda en `EXPANSION_REQUIRED`; si aún no se sabe si la capacidad existe, queda en `CLASSIFICATION_REQUIRED`; si falta
la composición o su evidencia, queda en `COMPOSITION_REQUIRED`; si falta la rúbrica o su evidencia, queda en
`QUALITY_REVIEW_REQUIRED`; si falta la pasada de composición, visual o de flujo, queda en
`COMPOSITION_REVIEW_REQUIRED`, `PERCEPTUAL_REVIEW_REQUIRED` o `FLOW_REVIEW_REQUIRED`. La
`SCREEN_READY` exige una autoridad aprobada de `layout-family`/`pattern` y un contrato de adopción de ruta; no exige un
item de showroom de ruta cuando la ruta es conforme. La pantalla nunca puede resolver esos bloqueos con CSS, markup,
tokens o componentes locales.

El contrato detallado de estados, handoffs, promoción y bootstrap está en
[creation-loop.md](references/creation-loop.md). Las reglas de arquitectura provenientes del corpus de System
Design se aplican allí, en [visual-quality-contract.md](references/visual-quality-contract.md) y en las subskills
`bootstrap`, `authority`, `expand` y `create`. La composición está detallada en
[composition-contract.md](references/composition-contract.md); no se mantiene un segundo
workflow por proyecto.

## Bootstrap y modos de creación

Cuando `ui audit` encuentra un sistema vacío, no es un PASS de diseño: es `BOOTSTRAP_REQUIRED`. El agente debe
consumir primero el brief de intención, definir contexto, estado espacial y autoridad; construir un mínimo vertical de
`foundations → tokens → core systems → components → patterns → guidelines → governance`; implementar una ruta
representativa y verificarla completa.

Cuando el sistema existe, el audit distingue entre evolución sana, reparación/refactor y refound. En todos los casos
se mantiene el mismo loop de ruta; sólo cambia la profundidad de la expansión, migración y regresión. Para una
solicitud nueva, no se construye toda la biblioteca especulativa antes de probar una ruta real.

## Showroom y migración controlada

El showroom (`agamenon.ui-review-board.v1`) es un artefacto de conversación, no una segunda fuente de tokens ni un
template. Carga autoridades aprobadas directamente y muestra propuestas para familias que todavía no tienen una
composición sancionada. Antes de una migración amplia se debe:

1. revisar las autoridades existentes de layout-family y pattern;
2. preparar propuestas para las familias/patterns faltantes;
3. mostrar una page real como exemplar, con contenido real, grupos, densidad, primer viewport, acción y estado alterno;
4. recibir aprobación o correcciones explícitas de la persona responsable sobre la autoridad reusable;
5. registrar `contract`, `authority`, `fixture`, estados, viewports, invariantes y `visual-quality-contract`;
6. registrar en cada ruta el linaje y verificar una ruta consumidora antes de continuar.

El manifiesto enlaza cada ruta con una autoridad reusable, `pattern`, `layoutFamily`, owner, versión y evidencia de
adopción. Una ruta conforme no necesita un nuevo recibo humano; una desviación debe declarar `routeOverride` y volver
al showroom. La aprobación de una familia no autoriza una migración ciega: la implementación y la verificación siguen
siendo ruta por ruta. `agamenon ui showroom` hace visible el alcance pendiente y `ui create --mode create|refactor`
detiene la ruta cuando falta linaje o autoridad.

Si el proyecto ejecuta un reset de autoridad, primero debe retirar lógicamente el baseline anterior, conservarlo como
historial y dejar el registro activo sin authorities promovidas. Las propuestas reaparecen como `candidate` y sólo
entran en `activeAuthorities` después de una nueva aprobación humana y su validación determinista.

## Camino de construcción hacia arriba

Una ruta nueva y un refactor usan el mismo camino, con una diferencia de diagnóstico: crear parte del contrato; refactor
parte de la auditoría del comportamiento actual. En ambos casos el orden recomendado es:

`foundations → tokens → core systems/shell → layout-family → pattern → primitives/components ligados al pattern → composición de la ruta → layout/flow → visual quality review → comportamiento de negocio → verify`.

Si la causa pertenece a una capa compartida, se amplía primero esa capa y se verifica a sus consumidores. Si la ruta
consume un pattern aprobado, su composición debe demostrar conformidad y no crear un equivalente local. Sólo si la
composición es realmente única puede quedar como excepción explícita. Cada página cierra contrato, evidencia y
regresión antes de comenzar la siguiente; `batch` prepara capas, pero nunca concede migración implícita.

## El problema que esta skill evita

Una primitiva puede estar perfecta y la página seguir rota. Antes de crear o refactorizar una primitiva, el agente
debe preguntar:

- ¿el fallo está en la mecánica del componente o en su composición?
- ¿quién es el dueño del scroll vertical y horizontal?
- ¿el contenido y la acción principal siguen alcanzables en el viewport mínimo?
- ¿el orden visual, semántico y de foco conserva el flujo de la tarea?
- ¿qué ocurre en loading, empty, error, restricted, offline, submitting, success y retry?
- ¿la acción está junto al objeto que modifica y tiene feedback y recuperación declarados?
- ¿se entiende el objetivo, el primer paso y la siguiente acción sin recorrer toda la pantalla?
- ¿la densidad está elegida por región o sólo heredada de controles grandes y gaps por defecto?
- ¿qué bloque domina, cuáles apoyan y cuáles deben permanecer silenciosos?
- ¿el orden de mirada coincide con la tarea y el contenido relacionado se percibe como una unidad?
- ¿qué patrón de página se está usando y cuál es el propósito de cada grupo semántico?
- ¿qué frontera expresa cada espacio, divisor, título, superficie o disclosure?
- ¿las filas hermanas comparten anatomía y columna de control, aunque cambie el tipo de control?
- ¿cada texto visible tiene un rol y sobrevive una prueba de borrado sin competir con su vecino?
- ¿la pantalla conserva el lenguaje de iconos, pesos y ritmo de su autoridad, o sólo comparte tokens?

Si la respuesta apunta a composición, flujo o runtime, no se debe crear otra primitiva como solución por defecto.

## Contrato mínimo de layout y flujo

El contrato completo está en [layout-flow-contract.md](references/layout-flow-contract.md). Como mínimo, toda
implementación debe declarar y demostrar:

- un viewport/floor probado y reflow; para web, la referencia base es 320 CSS px de ancho y 256 CSS px de alto;
- scroll vertical alcanzable, sin overflow horizontal del body; el scroll horizontal queda confinado a regiones que
  realmente requieren dos dimensiones;
- contención explícita de flex/grid y ningún contenido importante oculto por clipping;
- orden significativo de contenido y foco, foco visible/no obstruido y objetivos de puntero de al menos 24 CSS px;
- una acción primaria por superficie como máximo, ubicada junto al contexto que modifica;
- labels/instrucciones, errores accionables, feedback de cambios y recuperación/reintento de mutaciones;
- estados y excepciones declarados, no inferidos desde una captura aislada.
- una rúbrica de calidad perceptual con evidencia de orientación, jerarquía, agrupación, densidad, recorrido, ritmo,
  sizing, contenido, primer viewport, iconografía, localidad de acción y continuidad de flujo;
- una comparación antes/autoridad/después con el mismo fixture y viewport cuando el trabajo sea un refactor;
- dos pasadas separadas, visual y de flujo, antes de declarar satisfactoria la composición.

Las reglas de WCAG son el suelo. Una implementación puede elevarlo, por ejemplo a 44–48 px, pero debe declarar
ese valor en su propio contrato.

La base de investigación, sus niveles de evidencia y las excepciones a la universalidad están en
[research-register.md](references/research-register.md). Los números de viewport o target se aplican sólo dentro
del alcance de su fuente; el proyecto debe declarar la traducción para su plataforma.

## CLI del arnés

La CLI crea y valida el contrato, pero no finge renderizar una aplicación que no conoce:

```text
agamenon ui init --out docs/ui-system.json --intent docs/ui-intent.html
agamenon ui audit --file docs/ui-system.json
agamenon ui create --file docs/ui-system.json --route <route>
agamenon ui verify --file docs/ui-system.json --evidence-dir docs/ui/evidence
agamenon ui improve --file docs/agamenon/logs/ui-verify-latest.json
```

`ui verify` exige una evidencia por cada combinación declarada de ruta, estado y viewport. El adaptador del
proyecto debe emitir `agamenon.ui-evidence.v1`; `NOT_RUN` es un bloqueo, no un PASS parcial. El reporte conserva
la diferencia entre fallo de layout, flujo, foundation, runtime y gobernanza.

## Autoridad y reproducibilidad

Cada ruta necesita authority lineage, contract, fixture, states y viewports. Cada fixture debe declarar cómo estabiliza
datos, reloj, locale, fuentes, red, identidad, permisos y sesión operativa. El hash del diff y la versión del
adaptador deben viajar en la evidencia del proyecto.

No se acepta actualizar baselines para ocultar drift. Una excepción necesita id, alcance, motivo, owner, fecha de
expiración y prueba alternativa. Si falta autoridad o fixture, el agente se detiene y devuelve
`EXPANSION_REQUIRED` o `NOT_RUN` con el bloqueo concreto.

## Roles de agente

Los perfiles de [ui-bootstrap-orchestrator.md](agents/ui-bootstrap-orchestrator.md),
[ui-system-architect.md](agents/ui-system-architect.md) y
[ui-flow-verifier.md](agents/ui-flow-verifier.md), junto con
[ui-perceptual-reviewer.md](agents/ui-perceptual-reviewer.md),
[ui-composition-reviewer.md](agents/ui-composition-reviewer.md),
[ui-decision-analyst.md](agents/ui-decision-analyst.md),
[ui-layout-flow-architect.md](agents/ui-layout-flow-architect.md) y
[ui-evidence-evaluator.md](agents/ui-evidence-evaluator.md), son roles reutilizables, no implementaciones de
el proyecto consumidor. Separan diseño del corpus, elección de palanca, composición/flujo y evaluación de evidencia. Pueden
delegar al adaptador del proyecto, pero no inventan componentes, autoridades ni reglas de negocio.

## Fuentes mínimas

Las fuentes normativas y técnicas que fundamentan el contrato están registradas en
[external-requirements.md](references/external-requirements.md) y
[research-register.md](references/research-register.md). Si una plataforma necesita una regla adicional,
se agrega como política del consumidor o como nueva fuente explícita; no se presenta como requisito universal sin
evidencia.

## Hooks

No se requiere ningún hook para usar esta skill. La autoridad es CLI + evidencia del proyecto + CI. Los hooks
pueden integrarse en el futuro como aceleradores, pero no forman parte del contrato actual. Un hook no puede sustituir
el gate `ui create` ni autorizar una pantalla sin autoridad o expansión cerrada.
