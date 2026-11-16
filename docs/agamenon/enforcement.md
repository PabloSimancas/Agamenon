# Diseño de enforcement de Agamenon

**Estado:** propuesta de arquitectura para la siguiente evolución de Agamenon.  
**Fecha:** 2026-08-24  
**Alcance:** onboarding, contexto, routing, specs, tests, release, output, improve y agentes.

## Decisión

Agamenon debe aplicar enforcement por capas. Los archivos Markdown, las skills y los prompts deben explicar el flujo y orientar al agente, pero no deben ser la autoridad única. La autoridad debe distribuirse así:

1. **Política declarativa:** JSON canónico de Agamenon.
2. **CLI determinista:** valida estado, transiciones, comandos y evidencia.
3. **Hooks de runtime:** interceptan herramientas y eventos del agente.
4. **CI:** confirma los gates antes de integrar o publicar.
5. **Configuración administrada:** impone restricciones de Codex cuando existe una organización que pueda administrarlas.

La recomendación es construir primero el kernel de enforcement y el enforcement de tests. Convertir Agamenon en plugin puede resolver distribución y composición, pero no concede autoridad adicional por sí mismo.

## Modelo de autoridad

| Capa | Responsabilidad | Fortaleza | Límite |
|---|---|---:|---|
| `AGENTS.md`, skills y contexto | Explicar propósito, precedencia, routing y procedimiento | Baja | El agente puede omitir o interpretar la instrucción |
| `.agamenon/*.json` | Declarar políticas, estados, esquemas y excepciones | Media | Sólo tiene efecto cuando un verificador la lee |
| CLI de Agamenon | Comprobar invariantes y producir evidencia | Alta dentro del repositorio | Debe ser invocado o ejecutado por CI |
| Hooks | Validar antes/después de herramientas y al cerrar una sesión | Alta durante el runtime | Requieren proyecto confiado y no cubren todos los caminos posibles |
| CI y protección de ramas | Autorizar integración y release | Muy alta | No impide por sí sola una edición local incorrecta |
| `requirements.toml` y managed hooks | Imponer restricciones a nivel de organización | Máxima disponible | Requiere administración del entorno; no lo puede instalar un repositorio por sí solo |

Codex usa TOML para su configuración (`config.toml`, perfiles, agentes y requisitos administrados). Agamenon puede conservar sus políticas en JSON, pero debe generar o validar los adaptadores de Codex sin confundir ambos formatos.

El system prompt interno principal de Codex no es una superficie pública para modificación directa. Los agentes personalizados y sus `developer_instructions` sirven para separar roles, no para crear una frontera de seguridad.

## Estado actual

### Onboarding y contexto

`setup init --strict` verifica contexto, política de salida, índice, RTK, Graphify, integración del proyecto y grafo. También instala los bloques administrados en `AGENTS.md`, `CLAUDE.md` y `GEMINI.md`.

Esto garantiza que el arnés esté instalado, pero no garantiza que el runtime vaya a detener una edición que ignore el flujo. El onboarding todavía debe comprobar la política de enforcement, los hooks, la configuración de Codex, la confianza del proyecto y la CI.

La política de contexto debe seguir tratando longitud y carga progresiva como heurísticas. Las reglas críticas sí deben tener una verificación mecánica; el tamaño del Markdown no debe convertirse automáticamente en un gate duro.

`init` instala los adaptadores de runtime de forma idempotente. El perfil activo es deliberadamente `output-only`: Codex y Claude sólo registran `Stop` y `SubagentStop` para validar `last_assistant_message` con la política de output. `SessionStart`, `PreToolUse`, `PostToolUse` y `PermissionRequest` no tienen gates de Agamenon; por tanto, comandos, escrituras, permisos, `commit`, `pull` y `push` no se bloquean desde este runtime. `doctor enforcement` considera suficiente la presencia de los dos eventos de output.

La cobertura de output depende de la versión y del tipo de herramienta; un runtime puede no exponer `Stop` o no entregar `last_assistant_message`. En ese caso, el hook no inventa datos ni activa otros bloqueos: la validación explícita de output/CI sigue disponible por CLI.

### System design UI

El módulo `ui` es una capa determinista adicional del arnés. `skill/agamenon-ui` contiene el método agnóstico y los
roles de agente; `ui.js` valida el brief HTML inicial, el manifiesto de siete capas, las políticas mínimas de layout/flujo y la evidencia
`route × viewport × state × fixture`. El proyecto consumidor aporta la autoridad visual, las rutas, los fixtures y
el adaptador de renderizado. Agamenon no contiene tokens, componentes ni decisiones de negocio de MesaOnce.

La skill ahora enruta subskills de `intent`, `research`, `init`, `bootstrap`, `authority`, `expand`, `create`, `foundations`,
`primitives`, `components`, `layout`, `patterns`, `flow`, `measure`, `audit`, `verify`, `improve` y `governance`. El registro de investigación separa requisitos
normativos, modelos empíricos y heurísticas; así la IA puede fijar límites razonados sin convertir una preferencia
visual o una regla de un proveedor en un gate universal. La investigación queda registrada en
`docs/agamenon/ui-research.md` y en `skill/agamenon-ui/references/research-register.md`.

La regla de creación es explícita: todo flujo empieza por un brief HTML de intención completo y aprobado y toda pantalla pasa por `audit → classify → capability check → authority/bootstrap
→ expand o screen adoption → verify → improve`. Una primitiva aprobada no demuestra una composición aprobada, y una captura visual
no demuestra un flujo de negocio. `ui verify` debe bloquear celdas ausentes, `NOT_RUN`, overflow de página, foco no
alcanzable, acciones fuera de contexto, estados sin feedback y evidencia incompatible con el contrato. Hooks no son
requisito para este módulo; CLI, skill, evidencia y CI son la autoridad única. Los consumidores no deben conservar
otro workflow UI con reglas competidoras.

### Routing

El CLI clasifica `NONE`, `DIRECT`, `MICRO` y `FULL` por riesgo, incertidumbre, transversalidad y número estimado de archivos. El override explícito es útil para diagnóstico, pero `off` no debe poder saltarse gates de seguridad, tests, release o acciones externas.

El routing debe validarse contra el diff real en el momento de escribir, no sólo contra los argumentos iniciales de `route`.

### Specs y planificación

La implementación actual ya tiene invariantes valiosas:

- claims con owner;
- locks y escrituras atómicas;
- WIP por owner y loop;
- dependencias y selección explícita;
- linaje Investigación → Plan → Spec;
- archive repetible y con control de ownership;
- `plan checkpoint` y fronteras `hard`/`soft`.

El hueco es de integración: `plan apply` emite el paquete de contexto, pero no intercepta la siguiente edición. La spec puede existir y el agente todavía puede modificar archivos sin que un hook confirme claim, owner, alcance o ruta.

### Tests

`test diagnose` detecta scripts, frameworks, archivos de test, diseño de negocio y registro de suites. `test design` valida y guarda una matriz `agamenon.test-design.v1` que conecta resultados de negocio con casos unitarios, contractuales, integración, negocio, e2e, seguridad o rendimiento. Cuando recibe `--file`, fusiona la entrada con el diseño canónico por `id`: conserva lo existente, actualiza IDs repetidos y agrega elementos nuevos; un JSON canónico inválido detiene la operación sin sobrescribirlo. `test suites init|list|validate` administra `docs/agamenon/test-suites.json`, schema `agamenon.test-suites.v1`, que declara comandos, archivos, outcomes, dependencias y patrones de impacto. `test plan` mantiene los perfiles de profundidad `fast`, `balanced` y `full`, pero selecciona el alcance como `fast`, `business:<dominio>`, `critical` o `full`; `--impact` resuelve suites business/critical por el diff. `test run` ejecuta el cierre transitivo del alcance —primero dependencias y sin comandos duplicados—, conserva un log, produce `agamenon.result.v1` y escribe un `agamenon.test-receipt.v1` con suites, archivos, outcomes, `diffHash`, timestamps, estado, comandos, allowlist y límites. Los cambios de policy, CI, configuración o dependencias conservan el escalamiento a `full`. En perfil `full`, `release check` exige además diseño y suites válidos. `--cmd` se mantiene como override explícito, pero no evita el recibo fresco, el guard de cierre ni release.

La selección usa el mismo plan en CI y la invalidación por hash del estado actual ya está activa. `init` migra políticas antiguas para añadir allowlist y límites sin reemplazar el resto de la configuración.

### Release, output e improve

`release check` conserva sus comprobaciones explícitas de CLI —doctor, test PASS, recibo, `guard stop`, `output lint` y `package:check` cuando el proyecto lo declara— y no publica por sí mismo. El runtime relajado no ejecuta esos gates de plan, diff, spec o recibo: sólo valida output al detenerse.

`output lint` valida tanto el sobre `agamenon.result.v1` como el artefacto persistente `agamenon.output.v2`. `release check` genera `docs/agamenon/logs/output-latest.json`, CI lo vuelve a validar y los perfiles `executive`, `handoff`, `research` y `diagnostic` se declaran en `.agamenon/output-policy.json`. Los hooks `Stop` y `SubagentStop` leen `last_assistant_message` en Claude y Codex, generan `docs/agamenon/logs/output-runtime-latest.json` y bloquean el cierre si la respuesta no cumple el perfil. Si un runtime no entrega ese campo, el gate determinista de release/CI sigue siendo la autoridad final.

El JSON de política puede conducir el formato, tono, instrucciones y secciones requeridas de cada perfil. No modifica el system prompt interno principal de Codex: esa superficie no es una API pública. Sí controla la política determinista, los bloques administrados de agentes y la representación de salida que el CLI puede validar.

`improve feedback` conserva casos reproducibles y distingue `instance` de `core`. Si el preflight del arnés falla,
el feedback se conserva con estado `BLOCKED` para no perder la causa, pero ninguna transición de planificación puede
continuar. La promoción de un caso a regla global debe requerir repetición, evidencia y una spec aprobada; nunca debe
ocurrir automáticamente por una señal aislada.

El preflight también comprueba `agamenon.cli-provenance.v1`: la CLI activa y el paquete que resolvería
`npx --no-install agamenon` deben ser la misma instalación. `doctor`, `plan validate` y `spec doctor` exponen esta
evidencia. `next`, `claim`, `plan next`, `plan apply`, `plan checkpoint` y la autorización `ui create` fallan cerrado
si el arnés no está verde; las operaciones de diagnóstico y las reparaciones explícitas permanecen disponibles.

## Arquitectura objetivo

### 1. Política de enforcement

Crear `.agamenon/enforcement-policy.json` como fuente única para:

- modo `observe`, `warn` o `block`;
- gates obligatorios por módulo y ruta;
- comandos y suites permitidos;
- registro de suites por nivel, dominio e impacto;
- archivos protegidos;
- evidencia requerida;
- autoridad de excepciones;
- versión y hash de la política.

Añadir `agamenon doctor enforcement` para comprobar presencia, coherencia y deriva de todos los adaptadores.

### 2. Guardas del CLI

Añadir operaciones conceptuales equivalentes a:

- `guard pre-write`: verifica ruta, owner, claim, spec y alcance;
- Las rutas de otros repositorios se aceptan por defecto (`actions.crossRepositoryWrites=allow`) y se registran como `crossRepository`; el fencing del repositorio actual sólo aplica a sus rutas locales.
- `guard post-write`: registra cambios y marca evidencia previa como potencialmente obsoleta;
- `guard stop`: exige test PASS y recibo fresco cuando la policy está en `block`; respeta `warn` cuando no hay test configurado;
- `test plan`: selecciona suites reales a partir del diff y la política.
- `test suites validate`: bloquea rutas inexistentes, outcomes desconocidos, comandos fuera de allowlist y ciclos.

El CLI debe producir recibos con comando, diff/base, hash, timestamps, estado y artefactos. La política debe fallar cerrado sólo en gates críticos y poder operar en modo observación durante la migración.

### 3. Hooks de runtime

Los hooks deben delegar la decisión al CLI:

| Evento | Uso de Agamenon |
|---|---|
| `SessionStart` | Sin gate de Agamenon en el perfil relajado |
| `PreToolUse` | Sin gate de comandos o escrituras en el perfil relajado |
| `PostToolUse` | Sin escaneo de diff ni invalidación en el perfil relajado |
| `Stop` / `SubagentStop` | Validar únicamente el contrato de output |
| `PermissionRequest` | Sin gate de permisos o acciones externas en el perfil relajado |

La instalación debe fusionar hooks existentes. No debe reemplazar hooks de Graphify, plugins u otras integraciones. Los comandos no deben contener rutas absolutas específicas de una máquina.

### 4. Output enforcement

La salida debe separar datos semánticos y presentación. `output artifact` envuelve un `result.v1` sin convertirlo en texto libre; `output render --style-profile <id>` produce la vista elegida y `output lint` valida el artefacto antes de comunicarlo. Los perfiles no sustituyen evidencia ni permiten saltarse gates.

### 5. Test enforcement

La política de tests debe incluir:

- perfiles que representen suites reales;
- jerarquía `fast → business:<dominio> → critical → full`;
- dependencias transitivas y deduplicación de comandos;
- patrones de archivos que disparen cada suite;
- comandos permitidos y límites de tiempo;
- selección basada en el diff;
- hash de los archivos cubiertos;
- invalidación de PASS tras nuevos cambios;
- ejecución equivalente en CI;
- pruebas de bypass para verificar que una suite incompleta no habilita el siguiente gate.

No conviene ejecutar la suite completa después de cada herramienta. Los hooks deben hacer comprobaciones baratas antes de escribir y reservar `critical`/`full` para riesgos cruzados, cierre o CI.

## Roadmap de implementación

### P0 — Kernel de enforcement

Crear la política declarativa, el esquema, el comando `doctor enforcement`, detección de deriva y modos `observe`/`warn`/`block`.

### P1 — Enforcement de tests (completo)

Implementados recibos ligados al diff y al reporte `result.v1`, invalidación de PASS, registro jerárquico de suites, selección por dominio e impacto, allowlist, límites de ejecución, `guard stop`, bloqueo de `release check`, ejecución equivalente en CI y pruebas unitarias/evaluaciones de bypass. Los comandos explícitos quedan identificados como override y siguen sujetos a evidencia.

### P2 — Guardas de specs y escritura (completo dentro de las APIs disponibles)

Las APIs `guard pre-write`, `guard post-write` y `guard stop` siguen disponibles para flujos CLI explícitos, pero no se registran en los runtimes relajados. Codex y Claude sólo ejecutan la validación de output en Stop; los gates de CLI y CI quedan fuera del circuito interactivo.

### P3 — Cierre, release y output (completo)

El runtime actual deja activo únicamente el output enforcement en `Stop`/`SubagentStop`. `guard stop` y `release check` siguen disponibles como comandos explícitos para quien quiera ejecutar el cierre completo; no se invocan automáticamente desde Codex o Claude.

### P4 — Onboarding confiable (completo en instalación local)

`init` y `setup doctor` instalan y validan los adaptadores de Codex y Claude, fusionan sus hooks sin sobrescribir configuración existente y actualizan la policy de enforcement con comandos, límites y la ruta del registro de suites. CI reproduce los perfiles y alcances declarados. La confianza administrada del runtime sigue fuera del alcance de un repositorio.

### P5 — Roles, feedback y distribución

Añadir agentes especializados como separación operativa, promoción controlada de feedback y empaquetado como plugin cuando el kernel ya sea estable. El plugin distribuirá capacidades; la autoridad seguirá en CLI, hooks, CI y configuración administrada.

## Criterios de aceptación

La evolución podrá considerarse funcional cuando:

1. una edición fuera de una spec activa sea bloqueada en modo `block`;
2. un test PASS anterior al último cambio no habilite release;
3. `fast`, `business:<dominio>`, `critical` y `full` ejecuten alcances distintos y declarados, mientras los perfiles conservan profundidad;
4. `test suites validate` detecte archivos inexistentes, outcomes inválidos, comandos no allowlisted y ciclos;
5. `doctor enforcement` detecte hooks ausentes, deriva y configuración no confiable;
6. `release check` no pueda pasar sin evidencia vigente;
7. los hooks de Agamenon se fusionen con Graphify sin sobrescribirlos;
8. CI reproduzca los gates sin depender de la obediencia del agente;
9. cada excepción deje owner, motivo y evidencia.

## Referencias

- [AGENTS.md](../../AGENTS.md)
- [skill/agamenon/SKILL.md](../../skill/agamenon/SKILL.md)
- [docs/agamenon/context-philosophy.md](context-philosophy.md)
- [test-runner.js](../../test-runner.js)
- [test-suites.json](test-suites.json)
- [release.js](../../release.js)
- [Codex hooks](https://learn.chatgpt.com/docs/hooks)
- [Claude Code hooks](https://code.claude.com/docs/en/hooks)
- [Codex configuration](https://learn.chatgpt.com/docs/config-file/config-basic)
- [Codex managed configuration](https://learn.chatgpt.com/docs/enterprise/managed-configuration)
- [Codex custom agents](https://learn.chatgpt.com/docs/agent-configuration/subagents)
