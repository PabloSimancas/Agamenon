---
name: agamenon-ui
description: >-
  Fabricar, reproducir, medir y mejorar un system design agnóstico al proyecto. Separa foundations, tokens,
  layout, componentes, patrones, flujo de usuario, evidencia runtime y gobernanza; usa la CLI como arnés y
  permite que cada proyecto aporte su propio adaptador de renderizado y fixtures.
---

# Agamenon UI

Esta skill contiene el know-how agnóstico de un system design. No es un design system visual concreto y no
elige colores, componentes, framework, plataforma ni dominio por el proyecto consumidor. El proyecto consumidor
define esos valores; Agamenon define la receta, los contratos, las preguntas y los gates.

## Frontera de responsabilidad

Agamenon owns:

- el modelo de siete capas y la regla de una fuente/propietario por decisión;
- la enumeración de estados y la unidad de prueba `route × viewport × state × fixture`;
- los invariantes mínimos de layout, interacción, accesibilidad y flujo;
- el contrato para que un adaptador del proyecto produzca evidencia medible;
- la clasificación de una brecha: foundation, token, core layout, componente, patrón, flujo/negocio, runtime o gobernanza;
- la validación y el reporte reproducible mediante `agamenon ui`.

El proyecto consumidor owns:

- su autoridad visual, vocabulario, tokens, componentes, patrones y reglas de negocio;
- el registro real de rutas, permisos, sesión, datos, locale, fuentes y plataforma;
- el adaptador que abre la aplicación, ejecuta acciones y mide el DOM, canvas o controles nativos;
- la evidencia producida por ese adaptador.

No se debe copiar una implementación concreta dentro de esta skill. Una regla que dependa de POS, React,
Tailwind, Electron o una marca pertenece al proyecto consumidor o a su adaptador.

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
| Evidencia de conocimiento | `research` | Fuente, fuerza, alcance, limitación y gate derivado. |
| Inicio | `init` | Contexto, capas, owners, rutas, estados, fixtures y plan de medida. |
| Arquitectura | `foundations`, `primitives`, `components`, `layout`, `patterns`, `flow` | Decisiones expertas por capa sin mezclar negocio con mecánica. |
| Medición | `measure` | Métricas de efectividad, eficiencia, satisfacción, accesibilidad y robustez. |
| Ciclo operativo | `audit`, `verify`, `improve`, `governance` | Diagnóstico, evidencia, corrección y evolución versionada. |

El agente debe cargar sólo la subskill que corresponda al momento y las referencias que ésta indique. No tratar
Atomic Design, una escala de spacing o una regla de un proveedor como ley universal.

## Método obligatorio

1. **Caracterizar:** enumerar data, interacción, selección, densidad, viewport, locale, permisos y estado del sistema.
2. **Medir la brecha:** marcar cada estado como `covered`, `entropic` o `open`.
3. **Elegir palanca:** `open` necesita capacidad; `entropic` necesita constraint y consolidación de SSOT.
4. **Asignar owner:** colocar cada decisión en una sola capa.
5. **Nombrar enforcement:** componente, token, lint, test, evidencia runtime, CI o revisión explícita.
6. **Investigar:** cuando una regla no sea obvia, consultar el registro de fuentes y clasificarla como normativa,
   empírica o heurística antes de fijarla.
7. **Verificar:** repetir el mapa y no declarar completo mientras queden celdas sin prueba.

## El problema que esta skill evita

Una primitiva puede estar perfecta y la página seguir rota. Antes de crear o refactorizar una primitiva, el agente
debe preguntar:

- ¿el fallo está en la mecánica del componente o en su composición?
- ¿quién es el dueño del scroll vertical y horizontal?
- ¿el contenido y la acción principal siguen alcanzables en el viewport mínimo?
- ¿el orden visual, semántico y de foco conserva el flujo de la tarea?
- ¿qué ocurre en loading, empty, error, restricted, offline, submitting, success y retry?
- ¿la acción está junto al objeto que modifica y tiene feedback y recuperación declarados?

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

Las reglas de WCAG son el suelo. Una implementación puede elevarlo, por ejemplo a 44–48 px, pero debe declarar
ese valor en su propio contrato.

La base de investigación, sus niveles de evidencia y las excepciones a la universalidad están en
[research-register.md](references/research-register.md). Los números de viewport o target se aplican sólo dentro
del alcance de su fuente; el proyecto debe declarar la traducción para su plataforma.

## CLI del arnés

La CLI crea y valida el contrato, pero no finge renderizar una aplicación que no conoce:

```text
agamenon ui init --out docs/ui-system.json
agamenon ui audit --file docs/ui-system.json
agamenon ui verify --file docs/ui-system.json --evidence-dir docs/ui/evidence
agamenon ui improve --file docs/agamenon/logs/ui-verify-latest.json
```

`ui verify` exige una evidencia por cada combinación declarada de ruta, estado y viewport. El adaptador del
proyecto debe emitir `agamenon.ui-evidence.v1`; `NOT_RUN` es un bloqueo, no un PASS parcial. El reporte conserva
la diferencia entre fallo de layout, flujo, foundation, runtime y gobernanza.

## Autoridad y reproducibilidad

Cada ruta necesita authority, contract, fixture, states y viewports. Cada fixture debe declarar cómo estabiliza
datos, reloj, locale, fuentes, red, identidad, permisos y sesión operativa. El hash del diff y la versión del
adaptador deben viajar en la evidencia del proyecto.

No se acepta actualizar baselines para ocultar drift. Una excepción necesita id, alcance, motivo, owner, fecha de
expiración y prueba alternativa. Si falta autoridad o fixture, el agente se detiene y devuelve
`EXPANSION_REQUIRED` o `NOT_RUN` con el bloqueo concreto.

## Roles de agente

Los perfiles de [ui-system-architect.md](agents/ui-system-architect.md) y
[ui-flow-verifier.md](agents/ui-flow-verifier.md), junto con
[ui-decision-analyst.md](agents/ui-decision-analyst.md),
[ui-layout-flow-architect.md](agents/ui-layout-flow-architect.md) y
[ui-evidence-evaluator.md](agents/ui-evidence-evaluator.md), son roles reutilizables, no implementaciones de
MesaOnce. Separan diseño del corpus, elección de palanca, composición/flujo y evaluación de evidencia. Pueden
delegar al adaptador del proyecto, pero no inventan componentes, autoridades ni reglas de negocio.

## Fuentes mínimas

Las fuentes normativas y técnicas que fundamentan el contrato están registradas en
[external-requirements.md](references/external-requirements.md). Si una plataforma necesita una regla adicional,
se agrega como política del consumidor o como nueva fuente explícita; no se presenta como requisito universal sin
evidencia.

## Hooks

No se requiere ningún hook para usar esta skill. La autoridad es CLI + evidencia del proyecto + CI. Los hooks
pueden integrarse en el futuro como aceleradores, pero no forman parte del contrato actual.
