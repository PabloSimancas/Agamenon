# Método Agamenon v4.6

Agamenon es un router de trabajo para agentes de programación. Su objetivo no es producir más documentos: es aplicar la **menor ceremonia que reduzca el riesgo neto**, comunicar primero la decisión y cerrar cada cambio con evidencia ejecutable.

## Distribución por npm

Agamenon se distribuye como la CLI `agamenon`. La instalación canónica es local al repositorio consumidor para que la versión quede fijada y la configuración se genere en ese repositorio:

```bash
npm install --save-dev agamenon
npx --no-install agamenon init
npx --no-install agamenon setup init --strict
```

La instalación global (`npm install --global agamenon`) queda disponible como comodidad, pero no sustituye la dependencia local en CI. La guía completa de publicación está en [docs/agamenon/distribution.md](docs/agamenon/distribution.md).

`npm install` sólo instala la CLI en `node_modules`. Las skills se instalan en el proyecto consumidor al ejecutar `init` o `setup init`: `skill/agamenon` y una skill raíz por cada módulo público (`agamenon-setup`, `agamenon-spec`, `agamenon-test`, `agamenon-release`, `agamenon-improve`, `agamenon-ui` y `agamenon-output`) se copian a `.codex/skills/` y `.claude/skills/`. Repetir `init` las actualiza y conserva las skills ajenas del proyecto.

El diseño de enforcement por capas —política, CLI, hooks, CI y configuración administrada— está documentado en [docs/agamenon/enforcement.md](docs/agamenon/enforcement.md).

Las escrituras dirigidas a otro repositorio están permitidas por defecto y quedan marcadas como `crossRepository`. Para bloquearlas deliberadamente, configura `actions.crossRepositoryWrites` como `block` en `.agamenon/enforcement-policy.json`.

## El cambio central

La versión anterior aplicaba un flujo único y confiaba en que una regla extensa dentro de algún archivo de agente activaría el método. Eso fallaba por cuatro razones:

1. `init` actualizaba sólo los archivos de agente que ya existían; encontrar uno impedía crear los otros.
2. `gemini.md` en minúsculas no es portable a sistemas sensibles a mayúsculas.
3. “Detectar automáticamente” era una expectativa probabilística sin diagnóstico ni prueba de instalación.
4. El flujo completo añadía coste incluso a cambios triviales y mezclaba cierre técnico con `commit/push`.

v4.6 instala el mismo kernel breve y un perfil determinista de proyecto en `AGENTS.md`, `CLAUDE.md` y `GEMINI.md`, configura RTK/Graphify, audita la topología y enruta por riesgo.

## Módulos públicos

Los módulos se pueden ejecutar por separado o encadenar. Todos producen un sobre `agamenon.result.v1`; cuando el resultado debe persistir o pasar a otro operador, `output artifact` lo envuelve en `agamenon.output.v2`. Antes de comunicarlo, `output lint` aplica límites deterministas y `output render --style-profile <id>` genera la vista elegida.

| Módulo | Función | Gate principal |
|---|---|---|
| `setup` | Configura reglas, contexto canónico, integraciones RTK/Graphify, política e índice | arnés, mapa y grafo disponibles |
| `spec` | Valida linaje, alcance, ownership y claims | Investigación→Plan→Spec |
| `test` | Diagnostica, diseña y ejecuta pruebas técnicas y de negocio | diseño válido + exit code + recibo fresco |
| `release` | Comprueba gates locales | no publica sin autorización |
| `improve` | Escanea señales y registra feedback reproducible | feedback.v1 |
| `ui` | Fabrica, audita, mide y mejora un system design agnóstico | contrato + evidencia route × viewport × state × fixture |
| `output` | Valida, envuelve y renderiza la comunicación | result.v1/output.v2 |

## Jerarquía canónica de artefactos

La investigación es el contexto padre permanente; no se convierte en un plan por accidente ni se archiva automáticamente al alcanzar `GO`.

```text
Investigación → Plan concreto → Micro-Spec → implementación/Verify
```

El `Master Roadmap` (`01-roadmap-maestro.md`) es únicamente el índice global y el scheduler. No es el plan concreto de ningún agente. El comando `plan` es el runner; tampoco es un artefacto de plan.

La jerarquía se expresa con IDs y metadatos, sin carpetas globales `plans/` o `specs/`:

```text
docs/agamenon/
├── 01-roadmap-maestro.md
├── 001-investigacion-nombre.md
├── 001-001-plan-nombre.md
├── 001-001-001-spec-nombre.md
├── archive/
└── logs/
```

Cada feature del roadmap debe declarar `investigation` y `plan`. `doctor` rechaza referencias huérfanas o cruzadas,
deriva en `AGENTS.md`/`CLAUDE.md`/`GEMINI.md`, specs activas huérfanas y mezcla entre la CLI activa y el paquete
instalado. Antes de abrir trabajo usa la misma secuencia: `npx --no-install agamenon setup doctor`, `doctor`,
`spec doctor` y `plan validate`. Un `improve feedback` puede registrar un bloqueo, pero no lo convierte en
autorización para continuar.

## Router: NONE, DIRECT, MICRO y FULL

| Ruta | Úsala cuando | Artefactos | Cierre |
|---|---|---|---|
| `NONE` | Preguntar, explicar, revisar o diagnosticar sin pedir cambios | Ninguno | Respuesta sustentada |
| `DIRECT` | Cambio claro, local, reversible, bajo riesgo, normalmente ≤2 archivos | Ninguno | Edición + Verify estrecho |
| `MICRO` | 3–5 archivos, varios pasos o aceptación que conviene fijar | Una micro-spec por owner | Implementación + Verify + archivo |
| `FULL` | Proyecto/feature nueva, transversalidad, alta incertidumbre, seguridad, datos, migraciones o API pública | Investigación selectiva + roadmap + micro-spec | Gates proporcionales al riesgo |

Los conteos de archivos son **heurísticas, no evidencia científica ni límites rígidos**. Seguridad, irreversibilidad e incertidumbre dominan al tamaño. Si un cambio crece o falla dos veces por la misma causa, escala una ruta; si el riesgo desaparece, evita conservar ceremonia.

Overrides inequívocos:

```text
@agamenon off
@agamenon direct
@agamenon micro
@agamenon full
```

## Instalación ligera e idempotente

```bash
# Instala/actualiza triggers y carpetas mínimas; no crea roadmap
node agamenon-cli.js init

# Arnés completo: RTK, Graphify, política de salida y grafo inicial
node agamenon-cli.js setup init --strict

# Audita agentes, integración y topología sin escribir
node agamenon-cli.js setup audit --json

# Audita y aplica la filosofía de contexto del proyecto
node agamenon-cli.js setup context audit --json
node agamenon-cli.js setup context apply --json

# Migra agentes de forma explícita; la modalidad legacy primero muestra un plan
node agamenon-cli.js setup migrate --agents --apply
node agamenon-cli.js setup migrate --legacy --json
node agamenon-cli.js setup migrate --legacy --apply

# Diagnostica carga, capitalización, duplicados y WIP
node agamenon-cli.js doctor

# Diagnostica la base de pruebas y guarda la matriz de confianza del flujo
node agamenon-cli.js test diagnose --json-out
node agamenon-cli.js test design --file docs/agamenon/test-design.json --json-out
node agamenon-cli.js test suites init
node agamenon-cli.js test suites validate --json-out

# Contrato agnóstico para cualquier implementación de UI
node agamenon-cli.js ui init --out docs/ui-system.json --intent docs/ui-intent.html
node agamenon-cli.js ui audit --file docs/ui-system.json
node agamenon-cli.js ui showroom --file docs/ui-system.json
node agamenon-cli.js ui visual-review --file docs/ui/evidence/<route>-visual-review.json
node agamenon-cli.js ui create --file docs/ui-system.json --route <route> --mode create
node agamenon-cli.js ui verify --file docs/ui-system.json --evidence-dir docs/ui/evidence
node agamenon-cli.js ui improve --file docs/agamenon/logs/ui-verify-latest.json

# Sólo para un proyecto que necesita el flujo completo
node agamenon-cli.js init --full
```

Después de `init`, inicia una sesión nueva del agente: Codex, Claude y Gemini construyen su contexto de instrucciones al arrancar o recargar la sesión.

`init` reemplaza un bloque administrado entre marcadores y conserva el resto de cada archivo. Repetirlo con el mismo estado produce los mismos bytes. También migra el bloque XML legado sin duplicarlo.

`init` crea o actualiza `.agamenon/output-policy.json`, `.agamenon/context-policy.json`, `.agamenon/context-map.json`, `.agamenon/enforcement-policy.json`, `docs/agamenon/test-suites.json`, `AGAMENON.md`, las skills de Agamenon y el perfil determinista de proyecto en los archivos de agente. `setup init --strict` instala silenciosamente RTK/Graphify sólo cuando faltan, registra la integración de Graphify en el proyecto y falla cerrado si no puede verificar sus gates. `--no-tools` y `--no-graphify` permiten diagnosticar sin instalar, pero no convierten el setup en PASS cuando falta una integración requerida.

El contexto sigue una regla de kernel y mapa: `AGENTS.md` contiene las instrucciones que cambian decisiones del agente y un mapa breve; `CLAUDE.md` y `GEMINI.md` son entradas de compatibilidad. Las reglas de negocio, arquitectura, operaciones, verificación, seguridad detallada e historial deben vivir en una fuente canónica y cargarse bajo demanda. Los objetivos de aproximadamente 100 líneas/1.200 palabras y las advertencias de 140/1.800 son heurísticos: el auditor marca exceso, pero no borra contenido crítico.

La corrección de contexto es mixta. El CLI normaliza y audita de forma determinista; la IA interpreta el negocio y puede reubicar una regla sólo con destino, procedencia y verificación explícitos. `setup context apply` no elimina ni mueve automáticamente contenido ambiguo: conserva el original y emite acciones para revisión semántica.

La especificación operativa completa está en [docs/agamenon/context-philosophy.md](docs/agamenon/context-philosophy.md).

`setup audit` es de sólo lectura. `setup migrate` requiere `--apply` para escribir; `--legacy` mueve únicamente archivos con nomenclatura reconocible a `docs/agamenon/` y se detiene ante conflictos o archivos no reconocidos.

El módulo de pruebas no considera suficiente que un botón “haga click” o que una función devuelva el valor esperado. La matriz debe declarar qué resultado de negocio cambia, quién lo ejecuta, qué precondiciones tiene, qué estado persistente y feedback debe producir, y cómo se recupera ante rechazo o repetición. La skill especializada está en `skill/agamenon-test/SKILL.md`.

La skill `skill/agamenon-ui/SKILL.md` contiene el know-how agnóstico de system design: siete capas, brief HTML de intención con 1–5 páginas visuales de muestra, showroom con aprobación humana por familia/pattern, bootstrap, autoridad, composición semántica, calidad perceptual, expansión, contratos de layout/flujo, estado, fixtures y evidencia. Su familia de subskills cubre `intent`, `research`, `init`, `bootstrap`, `authority`, `showroom`, `expand`, `create`, `foundations`, `primitives`, `components`, `layout`, `patterns`, `flow`, `measure`, `audit`, `verify`, `improve` y `governance`. Toda pantalla debe pasar por `agamenon ui create` después de consumir un brief completo y un item del showroom aprobado; el artefacto `agamenon.ui-visual-review.v1` cierra composición, calidad perceptual y flujo antes de liberar una ruta. La investigación está registrada en `docs/agamenon/ui-research.md` y `skill/agamenon-ui/references/research-register.md`, separando normas, modelos empíricos y heurísticas. No contiene los tokens, componentes ni decisiones de negocio de ningún producto. El proyecto consumidor implementa su adaptador y sus rutas; `ui verify` valida el resultado medido. Los roles de agente están en `skill/agamenon-ui/agents/` y no requieren hooks.

### Suites por nivel e impacto

Agamenon separa el perfil de ejecución del alcance de negocio. `fast|balanced|full` conserva profundidad, límites y triggers; `fast`, `business:<dominio>`, `critical` y `full` seleccionan qué se ejecuta. El registro canónico está en `docs/agamenon/test-suites.json`.

```text
fast → business:<dominio> → critical → full
```

Cada suite declara comandos allowlisted, archivos de automatización, outcomes, dependencias y `pathPatterns`. El cierre transitivo ejecuta primero las dependencias y deduplica comandos. Para un cambio de compras:

```bash
# Sólo compras y las dependencias declaradas, por ejemplo inventario y contabilidad
node agamenon-cli.js test plan --domain compras --json-out
node agamenon-cli.js test run --domain compras --json-out

# Resolver por los paths del diff
node agamenon-cli.js test run --impact --json-out

# Recorrer toda la regresión
node agamenon-cli.js test run --suite full --json-out
```

`test suites validate` bloquea suites con archivos inexistentes, outcomes desconocidos, comandos fuera de allowlist o dependencias circulares. Los cambios de policy, CI, configuración o dependencias conservan el escalamiento automático a `full`; la selección por dominio no elimina el gate de evidencia fresca.

### Salida ejecutiva obligatoria

La salida comienza por estado, decisión y recomendación; continúa con una tabla breve de beneficios y riesgos; añade justificación técnica sólo si cambia la decisión; y termina con una acción siguiente. El perfil ejecutivo limita palabras, filas y líneas, prohíbe código/logs crudos y conserva el detalle como artefacto.

```bash
node agamenon-cli.js output policy
node agamenon-cli.js output prompt --style-profile handoff
node agamenon-cli.js output lint --file docs/agamenon/logs/test-latest.json
node agamenon-cli.js output render --file docs/agamenon/logs/test-latest.json
node agamenon-cli.js output artifact --file docs/agamenon/logs/test-latest.json --kind change --style-profile handoff --out output-latest.json
```

Claude y Codex ejecutan el mismo `agamenon-hook` en `Stop` y `SubagentStop`. El hook
captura `last_assistant_message`, lo valida con el perfil configurado y persiste
`docs/agamenon/logs/output-runtime-latest.json`; si falla, devuelve `decision: block`
para que el agente corrija la respuesta antes de detenerse.

## Uso operativo

El agente normalmente clasifica con la tabla anterior. Para probar una decisión de forma mecánica:

```bash
node agamenon-cli.js route --files 1 --risk low
node agamenon-cli.js route --files 4
node agamenon-cli.js route --risk high
node agamenon-cli.js route --kind review
```

### Dos topologías de ejecución dentro del Master Roadmap

- **Spec independiente:** no comparte continuidad material con otra spec.
- **Loop inline:** agrupa specs relacionadas, dependencias y una cápsula reemplazable. No crea una capa documental adicional.

Cada feature usa un comentario mecánico:

```markdown
- [ ] **Feature 001-001-001:** Crear token <!-- AGAMENON:ITEM {"loop":"auth","priority":10,"deps":[],"owner":null} -->
```

Estados: `[ ]` lista, `[~]` reclamada y `[x]` terminada.

### Selección y concurrencia

Todo agente usa un owner estable:

```bash
# Inspeccionar loops
node agamenon-cli.js loop list

# Selección explícita preferida
node agamenon-cli.js next --id 001-001-001 --owner agent-auth

# Siguiente elegible dentro de un loop
node agamenon-cli.js next --loop auth --owner agent-auth

# Automático deliberado: prioridad ascendente y luego orden del plan
node agamenon-cli.js next --auto --owner agent-auth
```

`next` sin selector sólo avanza si existe una candidata única. Con varias, las lista y termina con código 2 sin mutar el plan.

Para reservar antes de crear la spec:

```bash
node agamenon-cli.js claim --id 001-001-001 --owner agent-auth
node agamenon-cli.js spec claim release --id 001-001-001 --owner agent-auth
```

Un owner sólo puede mantener un claim. Un loop secuencial admite un claim; `parallel="true"` permite distintos owners, respetando dependencias y WIP por owner. En un loop paralelo la cápsula se actualiza en la barrera, cuando no queda ningún claim, para evitar *lost updates*. Las escrituras usan `.agamenon.lock` y reemplazo atómico.

### Flujo de una spec dentro de loop

```bash
# Carga únicamente la cápsula del loop
node agamenon-cli.js memory show --loop auth

# Reclama una tarea elegible y crea/reutiliza su spec
node agamenon-cli.js next --loop auth --owner agent-auth

# Ejecuta la prueba y limita la salida transferida al contexto
node agamenon-cli.js filter "npm test"

# Reemplaza sólo la memoria del loop
node agamenon-cli.js memory set --loop auth --owner agent-auth \
  --goal "Completar autenticación" \
  --next "001-001-002" \
  --produced "AuthService ya emite access tokens" \
  --decision "Refresh tokens se almacenan como hash" \
  --risk-item "Falta validar rotación concurrente" \
  --file-item "src/auth/AuthService.js" \
  --verify "npm test -- auth"

# Sólo después de Verify verde
node agamenon-cli.js archive 001-001-001-spec-login.md --owner agent-auth

# Flujo modular operativo
node agamenon-cli.js spec doctor
node agamenon-cli.js test run --domain <dominio> --json-out
node agamenon-cli.js improve scan
node agamenon-cli.js release check --cmd "npm test"
```

`memory set` conserva intactas las demás cápsulas y secciones. No guarda fechas, transcripciones ni logs; Git ya proporciona historial. `archive` valida ownership, nunca sobrescribe conflictos y puede repetirse si la spec ya estaba archivada.

## Runner secuencial de todo el plan

El runner termina cada unidad antes de avanzar: un loop completo cuenta como una unidad y cada spec independiente como otra. Dentro del loop respeta dependencias y prioridad; entre unidades respeta el orden del Master Roadmap.

### Política hard: aislamiento real asistido

```bash
node agamenon-cli.js plan configure \
  --mode hard --boundary loop --owner runner-main

node agamenon-cli.js plan next
# plan apply --id <feature> --owner <agente> --json
# implementar → Verify → memory set → archive
node agamenon-cli.js plan checkpoint --id 001-001-001
```

`plan apply` emite un paquete determinista con la investigación, el plan, la spec activa, el alcance, las dependencias y las condiciones de parada. Guía la implementación; no ejecuta código ni sustituye al agente.

En `boundary=spec`, cada spec devuelve `CLEAR_REQUIRED`. En `boundary=loop`, las specs del mismo loop devuelven `CONTINUE` y la frontera del loop devuelve `CLEAR_REQUIRED`.

Al recibirlo, el agente se detiene. El usuario ejecuta `/clear` o abre otra sesión y reanuda con:

```bash
node agamenon-cli.js plan status
node agamenon-cli.js plan next
```

### Política soft: ejecución continua en la misma sesión

```bash
node agamenon-cli.js plan configure \
  --mode soft --boundary spec --owner runner-main
```

En cada frontera devuelve:

```text
SOFT_RESET
NEXT auth/001-001-002
```

El puntero tiene como máximo 50 caracteres. No es un resumen técnico ni borra el chat: indica dónde rehidratar. El agente deja de usar deliberadamente la trayectoria anterior y carga únicamente reglas, estado del Master Roadmap, plan, cápsula correspondiente, micro-spec y código/tests JIT.

Con `boundary=loop`, conserva continuidad dentro del loop y emite `SOFT_RESET` al cambiar de loop o pasar a una spec independiente.

### Checkpoint seguro

`plan checkpoint` sólo permite avanzar cuando:

- la feature está `[x]` y archivada;
- no queda su archivo activo;
- `doctor` está verde;
- si continúa el mismo loop, su cápsula declara exactamente la siguiente spec.

`plan validate` comprueba el linaje Investigación→Plan→Spec sin requerir un runner configurado. `doctor` además comprueba el estado derivado del plan cada vez que un claim, release o archive modifica el roadmap.

## Feedback remoto futuro

La captura local de feedback ya existe como `agamenon.feedback.v1`. El envío a un Hub y la API remota están deliberadamente documentados, pero no implementados; sus límites y criterios de activación están en [docs/agamenon/feedback-future.md](docs/agamenon/feedback-future.md).

Transiciones posibles:

```text
CONTINUE
CLEAR_REQUIRED
SOFT_RESET
PLAN_COMPLETE
```

La configuración del runner vive inline en el Master Roadmap como `AGAMENON:EXECUTION`; no se crea otra capa documental.

## Invariantes

1. La petición explícita del usuario manda sobre el router.
2. No se crean documentos para `NONE` o `DIRECT`.
3. Hay como máximo una micro-spec reclamada por owner.
4. Un loop secuencial tiene WIP 1; el paralelismo debe declararse explícitamente.
5. Nunca se selecciona silenciosamente la primera tarea cuando hay ambigüedad.
6. La memoria global y cada memoria de loop expresan sólo estado vigente; nunca se anexan por sesión.
7. La verificación es proporcional al riesgo y debe poder falsar el cambio.
8. No se archiva con Verify fallido.
9. No hay `commit`, `push`, deploy ni mutaciones externas implícitas.
10. No se introducen credenciales; cambios de seguridad/datos son `FULL`.
11. El CLI debe ser repetible, no destructivo ante conflictos y silencioso por defecto.
12. `SOFT_RESET` nunca se presenta como borrado real del contexto.
13. `CLEAR_REQUIRED` es una barrera: el agente debe detenerse hasta una sesión limpia.

## Estructura

```text
docs/agamenon/
├── 01-roadmap-maestro.md       # índice global; sólo en FULL
├── XXX-investigacion-*.md       # contexto padre
├── XXX-YYY-plan-*.md            # plan concreto
├── XXX-YYY-ZZZ-spec-*.md        # una por owner; claims viven en el roadmap
├── archive/
└── logs/
```

La fundamentación, sus límites y los flujos comparados están en [08-evidencia-y-diseno-v4.md](08-evidencia-y-diseno-v4.md). Las cifras antiguas de “0 tokens” y “85% de ahorro” se retiraron: sin telemetría comparable eran afirmaciones no verificadas. El CLI reduce I/O y salida visible, pero una llamada de herramienta y su resultado no cuestan literalmente cero tokens.

## Verificación del propio método

```bash
node --test 30_agamenon/agamenon-cli.test.js
node --test 30_agamenon/agamenon-cli.eval.js
node agamenon-cli.js doctor
```
