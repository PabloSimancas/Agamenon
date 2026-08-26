# Graph Report - Agamenon  (2026-08-26)

## Corpus Check
- 56 files · ~61,074 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 907 nodes · 1355 edges · 55 communities (51 shown, 4 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 83 edges (avg confidence: 0.51)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d4aad09c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- agamenon-cli.js
- output.js
- enforcement.md
- agamenon-cli.eval.js
- Método Agamenon v4.6
- 4. Inventario Vivo de Micro-Features FDD (Nivel 3 - ÍNDICE VIVO)
- properties
- setup.js
- files
- What You Must Do When Invoked
- properties
- Fase 0: Investigación, Glosario y Viabilidad Técnica
- Fase 2: Micro-Spec Atómica JIT: [ID Feature XXX-YYY-ZZZ] - <Acción> <Resultado> <Conector> <Objeto>
- Fase 3: Verificación, archivado y entrega (v4)
- Activación de Agamenón v4
- Plan {{PLAN_ID}}: {{PLAN_TITLE}}
- enforcement-policy.json
- Fase 00: Inicialización de proyecto FULL (v4)
- Fase Meta: Matriz de Acción & Feedback Doble Nivel (v3)
- Operación ligera y presupuesto de contexto
- Diseño de enforcement de Agamenon
- enforcement.js
- Agamenon project profile
- Agamenon project profile
- Base de evidencia y diseño de Agamenón v4
- RTK.md
- guard.js
- context.js
- graphify reference: extra exports and benchmark
- graphify reference: query, path, explain
- agamenon-hook.js
- graphify reference: add a URL and watch a folder
- graphify reference: commit hook and native CLAUDE.md integration
- graphify reference: incremental update and cluster-only
- graphify reference: GitHub clone and cross-repo merge
- graphify reference: transcribe video and audio
- extraction-spec.md
- agamenon-cli.test.js
- migration.js
- tests
- allowed
- authority
- Agamenon Testing
- lifecycle
- Agamenon project profile
- test-runner.js
- requires
- requires
- requires
- Filosofía de contexto de Agamenon
- Agamenon
- Distribución y despliegue de Agamenon
- requiredAfter
- Feedback de instancias y Agamenon Hub — diseño futuro
- Contrato operativo de v4.4

## God Nodes (most connected - your core abstractions)
1. `commandPlan()` - 25 edges
2. `files` - 24 edges
3. `parseItems()` - 19 edges
4. `commandNext()` - 19 edges
5. `atomicWrite()` - 15 edges
6. `hasFlag()` - 15 edges
7. `option()` - 13 edges
8. `resolveItemLineage()` - 13 edges
9. `Método Agamenon v4.6` - 13 edges
10. `path` - 12 edges

## Surprising Connections (you probably didn't know these)
- `removeEmptyDirectories()` --indirect_call--> `relative()`  [INFERRED]
  migration.js → context.js

## Import Cycles
- None detected.

## Communities (55 total, 4 thin omitted)

### Community 0 - "agamenon-cli.js"
Cohesion: 0.06
Nodes (103): acquireLock(), AGENT_FILES, archiveDir, args, atomicWrite(), buildApplyPacket(), bullets(), canonicalizeCase() (+95 more)

### Community 1 - "output.js"
Cohesion: 0.11
Nodes (35): artifactPath(), cleanText(), containsRawTechnical(), createArtifact(), DEFAULT_POLICY, DEFAULT_STYLE_PROFILES, ensurePolicy(), evidenceText() (+27 more)

### Community 2 - "enforcement.md"
Cohesion: 0.22
Nodes (3): Agamenon, Contrato de salida, Orden de uso

### Community 3 - "agamenon-cli.eval.js"
Cohesion: 0.16
Nodes (13): activeSpecs(), assert, cli, fs, guard, os, path, roadmap() (+5 more)

### Community 4 - "Método Agamenon v4.6"
Cohesion: 0.10
Nodes (20): Checkpoint seguro, Distribución por npm, Dos topologías de ejecución dentro del Master Roadmap, El cambio central, Estructura, Feedback remoto futuro, Flujo de una spec dentro de loop, Instalación ligera e idempotente (+12 more)

### Community 5 - "4. Inventario Vivo de Micro-Features FDD (Nivel 3 - ÍNDICE VIVO)"
Cohesion: 0.09
Nodes (22): 1. Filosofía y Reglas Intocables / Invariantes (Nivel 1), 2. Vocabulario de Límites de Integración (Arquitectura), 3. Módulos del Dominio (DDD) y Decisiones en Cuarentena, 4. Inventario Vivo de Micro-Features FDD (Nivel 3 - ÍNDICE VIVO), 5. Memoria operativa global — reemplazable, Contexto mínimo, Contexto mínimo, Cuarentena de Decisiones Abiertas (+14 more)

### Community 6 - "properties"
Cohesion: 0.05
Nodes (43): items, type, properties, type, minLength, type, properties, required (+35 more)

### Community 7 - "setup.js"
Cohesion: 0.12
Nodes (27): AGAMENON_SKILLS, agentAudit(), auditProject(), commandExists(), context, detectProjectProfile(), enforcement, escapeRegex() (+19 more)

### Community 8 - "files"
Cohesion: 0.04
Nodes (48): bin, agamenon, agamenon-hook, bugs, url, description, engines, node (+40 more)

### Community 9 - "What You Must Do When Invoked"
Cohesion: 0.08
Nodes (24): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+16 more)

### Community 10 - "properties"
Cohesion: 0.05
Nodes (40): properties, type, additionalProperties, type, enum, type, $id, evidence (+32 more)

### Community 11 - "Fase 0: Investigación, Glosario y Viabilidad Técnica"
Cohesion: 0.29
Nodes (6): 1. Definición del Problema y Solución Básica, 2. Glosario de Conceptos Técnicos del Proyecto (Aprender Creando), 3. Selección de Stack Técnico y Servicios Externos, 4. Evaluación de Viabilidad y Decisión (GO / NO-GO), 5. Transición al Plan, Fase 0: Investigación, Glosario y Viabilidad Técnica

### Community 12 - "Fase 2: Micro-Spec Atómica JIT: [ID Feature XXX-YYY-ZZZ] - <Acción> <Resultado> <Conector> <Objeto>"
Cohesion: 0.29
Nodes (6): 1. Propósito y Entregable (1 Párrafo), 2. Límite de Alcance de Archivos (Fencing / Cercado), 3. Barrera de Verificación Mecánica (Verify), 4. Condiciones de Parada (STOP IF), 5. Transición a Fase 3, Fase 2: Micro-Spec Atómica JIT: [ID Feature XXX-YYY-ZZZ] - <Acción> <Resultado> <Conector> <Objeto>

### Community 13 - "Fase 3: Verificación, archivado y entrega (v4)"
Cohesion: 0.29
Nodes (6): 1. Cierre técnico obligatorio, 2. Git sólo por petición explícita, 3. Push y despliegue sólo por petición explícita, 4. Retroalimentación proporcional, Criterio de éxito, Fase 3: Verificación, archivado y entrega (v4)

### Community 14 - "Activación de Agamenón v4"
Cohesion: 0.33
Nodes (5): Activación de Agamenón v4, Clasificación mecánica opcional, Contrato de cierre, Instalación y diagnóstico, Lenguaje explícito

### Community 15 - "Plan {{PLAN_ID}}: {{PLAN_TITLE}}"
Cohesion: 0.33
Nodes (5): Alcance del plan, Dependencias y decisiones, Investigación padre, Plan {{PLAN_ID}}: {{PLAN_TITLE}}, Specs hijas

### Community 16 - "enforcement-policy.json"
Cohesion: 0.07
Nodes (28): actions, crossRepositoryWrites, disallowedWithoutApproval, externalEffects, protectedPaths, evidence, directory, receiptSchema (+20 more)

### Community 17 - "Fase 00: Inicialización de proyecto FULL (v4)"
Cohesion: 0.40
Nodes (4): Criterio de éxito, Estructura FULL, Fase 00: Inicialización de proyecto FULL (v4), Instalación

### Community 18 - "Fase Meta: Matriz de Acción & Feedback Doble Nivel (v3)"
Cohesion: 0.40
Nodes (4): 1. Clasificación del Feedback: Doble Nivel, 2. Matriz de Acción & Protocolo de Remediación (Los 6 Disparadores), 3. Registro de Mejoras del Método (`docs/agamenon/logs/metodo-improvements.md`), Fase Meta: Matriz de Acción & Feedback Doble Nivel (v3)

### Community 19 - "Operación ligera y presupuesto de contexto"
Cohesion: 0.40
Nodes (4): Comandos, Defaults ligeros, Operación ligera y presupuesto de contexto, Qué medir

### Community 20 - "Diseño de enforcement de Agamenon"
Cohesion: 0.08
Nodes (24): 1. Política de enforcement, 2. Guardas del CLI, 3. Hooks de runtime, 4. Output enforcement, 5. Test enforcement, Arquitectura objetivo, Criterios de aceptación, Decisión (+16 more)

### Community 21 - "enforcement.js"
Cohesion: 0.14
Nodes (30): adapterHookCommand(), adapterStatus(), CLAUDE_SETTINGS_PATH, CODEX_HOOK_PATH, commandText(), defaultPolicy(), defaultProfiles(), defaultSchema() (+22 more)

### Community 22 - "Agamenon project profile"
Cohesion: 0.29
Nodes (6): Agamenon project profile, Agamenon v4.6 — required router, Context policy, Gates y contexto canónico, Reglas y herramientas obligatorias, Stack

### Community 23 - "Agamenon project profile"
Cohesion: 0.29
Nodes (6): Agamenon project profile, Agamenon v4.6 — required router, Context policy, Gates y contexto canónico, Reglas y herramientas obligatorias, Stack

### Community 24 - "Base de evidencia y diseño de Agamenón v4"
Cohesion: 0.22
Nodes (9): Base de evidencia y diseño de Agamenón v4, Conclusión, Estado de las afirmaciones, Evidencia científica y empírica primaria, Evidencia sobre SDD y flujos observados, Extensión v4.1: loops y concurrencia, Extensión v4.2: fronteras hard y soft, Por qué fallaba el trigger de v3.1 (+1 more)

### Community 26 - "guard.js"
Cohesion: 0.12
Nodes (39): baselineFiles(), check(), crypto, enforcement, findActiveSpecs(), findSpec(), fs, isLocalWorkflowCommand() (+31 more)

### Community 27 - "context.js"
Cohesion: 0.14
Nodes (30): analyzeAgent(), auditContext(), canonicalSources(), classifySection(), clonePolicy(), CONTEXT_MAP_PATH, CONTEXT_POLICY_PATH, contextActions() (+22 more)

### Community 28 - "graphify reference: extra exports and benchmark"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 29 - "graphify reference: query, path, explain"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 30 - "agamenon-hook.js"
Cohesion: 0.06
Nodes (40): required, blockLifecycle(), crypto, deny(), deriveRoute(), fs, guard, main() (+32 more)

### Community 31 - "graphify reference: add a URL and watch a folder"
Cohesion: 0.50
Nodes (3): For /graphify add, For --watch, graphify reference: add a URL and watch a folder

### Community 32 - "graphify reference: commit hook and native CLAUDE.md integration"
Cohesion: 0.50
Nodes (3): For git commit hook, For native CLAUDE.md integration, graphify reference: commit hook and native CLAUDE.md integration

### Community 33 - "graphify reference: incremental update and cluster-only"
Cohesion: 0.50
Nodes (3): For --cluster-only, For --update (incremental re-extraction), graphify reference: incremental update and cluster-only

### Community 37 - "agamenon-cli.test.js"
Cohesion: 0.17
Nodes (9): assert, cli, fs, guard, os, output, path, { spawnSync } (+1 more)

### Community 38 - "migration.js"
Cohesion: 0.23
Nodes (13): applyLegacyMigration(), canonicalOperation(), fs, LEGACY_DIRS, listFiles(), normalizeMetadata(), parseRoadmapItems(), path (+5 more)

### Community 39 - "tests"
Cohesion: 0.07
Nodes (27): commands, minimumBusinessOutcomes, minimumCases, path, commands, commands, maxBufferBytes, timeoutMs (+19 more)

### Community 40 - "allowed"
Cohesion: 0.29
Nodes (8): requiredFor, spec, allowed, requiredFor, DIRECT, FULL, MICRO, NONE

### Community 41 - "authority"
Cohesion: 0.17
Nodes (13): authority, ciRequired, failClosed, overrides, source, verifier, allowed, cannotBypass (+5 more)

### Community 42 - "Agamenon Testing"
Cohesion: 0.10
Nodes (17): Contrato de flujo de negocio, Criterio de confianza, Ejemplo: botón “Confirmar compra”, Plantilla, Matriz de pruebas de Agamenon, Mínimo por resultado crítico, Regla de selección, Revisión antes de ejecutar (+9 more)

### Community 43 - "lifecycle"
Cohesion: 0.33
Nodes (6): lifecycle, onboarding, release, route, noneAllowsWrites, requiredBeforeWrite

### Community 44 - "Agamenon project profile"
Cohesion: 0.25
Nodes (7): Agamenon project profile, Agamenon v4.6 — required router, Context policy, Gates y contexto canónico, graphify, Reglas y herramientas obligatorias, Stack

### Community 45 - "test-runner.js"
Cohesion: 0.12
Nodes (33): collectFiles(), commandText(), crypto, DEFAULT_LIMITS, DESIGN_PATH, designPath(), diagnose(), diffFingerprint() (+25 more)

### Community 46 - "requires"
Cohesion: 0.25
Nodes (8): evidence, requires, requires, active-spec, claim, owner, reason, scope

### Community 47 - "requires"
Cohesion: 0.40
Nodes (5): requires, doctor.enforcement, setup.audit, setup.context.audit, setup.doctor

### Community 48 - "requires"
Cohesion: 0.40
Nodes (5): requires, checkpoint, doctor, output-lint, test-pass

### Community 49 - "Filosofía de contexto de Agamenon"
Cohesion: 0.25
Nodes (8): Decisión, Evidencia y límites, Filosofía de contexto de Agamenon, Jerarquía, Longitud y carga, Protocolo de `init`, Qué debe permanecer en el kernel, Qué debe salir del kernel

### Community 50 - "Agamenon"
Cohesion: 0.25
Nodes (8): Agamenon, Contratos mínimos, Distribución, Filosofía de contexto, Flujo, Init con corrección de contexto, Límites, Regla de salida

### Community 51 - "Distribución y despliegue de Agamenon"
Cohesion: 0.29
Nodes (7): Configuración externa pendiente, Decisión, Distribución y despliegue de Agamenon, Instalación canónica por repositorio, Instalación global opcional, Límites, Publicación

### Community 52 - "requiredAfter"
Cohesion: 0.33
Nodes (6): test, receiptMustBeFresh, requiredAfter, code, config, test

### Community 53 - "Feedback de instancias y Agamenon Hub — diseño futuro"
Cohesion: 0.33
Nodes (5): Contrato previsto, Criterios de activación, Feedback de instancias y Agamenon Hub — diseño futuro, Primera implementación futura: GitHub como Hub, Segunda implementación futura: API Hub

### Community 62 - "Contrato operativo de v4.4"
Cohesion: 0.50
Nodes (4): Contrato operativo de v4.4, Decisión mínima, Idempotencia y resiliencia, Presupuesto de contexto

## Knowledge Gaps
- **452 isolated node(s):** `$schema`, `version`, `mode`, `source`, `verifier` (+447 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `path` connect `agamenon-hook.js` to `agamenon-cli.js`, `output.js`, `setup.js`, `test-runner.js`, `enforcement.js`, `guard.js`, `context.js`?**
  _High betweenness centrality (0.133) - this node is a cross-community bridge._
- **Why does `required` connect `agamenon-hook.js` to `properties`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Why does `design` connect `properties` to `agamenon-hook.js`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **What connects `$schema`, `version`, `mode` to the rest of the system?**
  _452 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `agamenon-cli.js` be split into smaller, more focused modules?**
  _Cohesion score 0.056043956043956046 - nodes in this community are weakly interconnected._
- **Should `output.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10796221322537113 - nodes in this community are weakly interconnected._
- **Should `Método Agamenon v4.6` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._