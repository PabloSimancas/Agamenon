# Graph Report - Agamenon  (2026-08-18)

## Corpus Check
- 30 files · ~23,111 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 356 nodes · 557 edges · 27 communities (23 shown, 4 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 20 edges (avg confidence: 0.5)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0c7d2967`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- agamenon-cli.js
- output.js
- Base de evidencia y diseño de Agamenón v4
- agamenon-cli.eval.js
- Método Agamenon v4.5
- 4. Inventario Vivo de Micro-Features FDD (Nivel 3 - ÍNDICE VIVO)
- agamenon-cli.test.js
- setup.js
- files
- test-runner.js
- improve.js
- Fase 0: Investigación, Glosario y Viabilidad Técnica
- Fase 2: Micro-Spec Atómica JIT: [ID Feature XXX-YYY-ZZZ] - <Acción> <Resultado> <Conector> <Objeto>
- Fase 3: Verificación, archivado y entrega (v4)
- Activación de Agamenón v4
- Plan {{PLAN_ID}}: {{PLAN_TITLE}}
- Agamenon
- Fase 00: Inicialización de proyecto FULL (v4)
- Fase Meta: Matriz de Acción & Feedback Doble Nivel (v3)
- Operación ligera y presupuesto de contexto
- Agamenon
- AGENTS.md
- CLAUDE.md
- GEMINI.md
- resolveItemLineage
- RTK.md
- package-check.js

## God Nodes (most connected - your core abstractions)
1. `commandPlan()` - 23 edges
2. `parseItems()` - 19 edges
3. `commandNext()` - 18 edges
4. `files` - 16 edges
5. `hasFlag()` - 15 edges
6. `option()` - 13 edges
7. `resolveItemLineage()` - 13 edges
8. `Método Agamenon v4.5` - 13 edges
9. `atomicWrite()` - 12 edges
10. `updatePlanStatus()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `createOrReuseSpec()` --calls--> `atomicWrite()`  [EXTRACTED]
  agamenon-cli.js → agamenon-cli.js  _Bridges community 0 → community 24_

## Import Cycles
- None detected.

## Communities (27 total, 4 thin omitted)

### Community 0 - "agamenon-cli.js"
Cohesion: 0.07
Nodes (84): acquireLock(), AGENT_FILES, archiveDir, args, atomicWrite(), buildApplyPacket(), bullets(), canonicalizeCase() (+76 more)

### Community 1 - "output.js"
Cohesion: 0.12
Nodes (22): cleanText(), containsRawTechnical(), DEFAULT_POLICY, ensurePolicy(), fs, lintMarkdown(), normalizeEnvelope(), normalizeEvidence() (+14 more)

### Community 2 - "Base de evidencia y diseño de Agamenón v4"
Cohesion: 0.07
Nodes (24): Base de evidencia y diseño de Agamenón v4, Conclusión, Contrato operativo de v4.4, Decisión mínima, Estado de las afirmaciones, Evidencia científica y empírica primaria, Evidencia sobre SDD y flujos observados, Extensión v4.1: loops y concurrencia (+16 more)

### Community 3 - "agamenon-cli.eval.js"
Cohesion: 0.18
Nodes (12): activeSpecs(), assert, cli, fs, os, path, roadmap(), roadmapPath() (+4 more)

### Community 4 - "Método Agamenon v4.5"
Cohesion: 0.10
Nodes (20): Checkpoint seguro, Distribución por npm, Dos topologías de ejecución dentro del Master Roadmap, El cambio central, Estructura, Feedback remoto futuro, Flujo de una spec dentro de loop, Instalación ligera e idempotente (+12 more)

### Community 5 - "4. Inventario Vivo de Micro-Features FDD (Nivel 3 - ÍNDICE VIVO)"
Cohesion: 0.09
Nodes (22): 1. Filosofía y Reglas Intocables / Invariantes (Nivel 1), 2. Vocabulario de Límites de Integración (Arquitectura), 3. Módulos del Dominio (DDD) y Decisiones en Cuarentena, 4. Inventario Vivo de Micro-Features FDD (Nivel 3 - ÍNDICE VIVO), 5. Memoria operativa global — reemplazable, Contexto mínimo, Contexto mínimo, Cuarentena de Decisiones Abiertas (+14 more)

### Community 6 - "agamenon-cli.test.js"
Cohesion: 0.20
Nodes (7): assert, cli, fs, os, path, { spawnSync }, test

### Community 7 - "setup.js"
Cohesion: 0.27
Nodes (10): commandExists(), fs, inspectProject(), output, path, runQuiet(), setupProject(), { spawnSync } (+2 more)

### Community 8 - "files"
Cohesion: 0.06
Nodes (33): bin, agamenon, description, engines, node, files, name, private (+25 more)

### Community 9 - "test-runner.js"
Cohesion: 0.33
Nodes (6): fs, output, path, runTest(), { spawnSync }, tail()

### Community 10 - "improve.js"
Cohesion: 0.29
Nodes (6): fs, output, path, recordFeedback(), { spawnSync }, writeJson()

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

### Community 16 - "Agamenon"
Cohesion: 0.29
Nodes (6): Agamenon, Contratos mínimos, Distribución, Flujo, Límites, Regla de salida

### Community 17 - "Fase 00: Inicialización de proyecto FULL (v4)"
Cohesion: 0.40
Nodes (4): Criterio de éxito, Estructura FULL, Fase 00: Inicialización de proyecto FULL (v4), Instalación

### Community 18 - "Fase Meta: Matriz de Acción & Feedback Doble Nivel (v3)"
Cohesion: 0.40
Nodes (4): 1. Clasificación del Feedback: Doble Nivel, 2. Matriz de Acción & Protocolo de Remediación (Los 6 Disparadores), 3. Registro de Mejoras del Método (`docs/agamenon/logs/metodo-improvements.md`), Fase Meta: Matriz de Acción & Feedback Doble Nivel (v3)

### Community 19 - "Operación ligera y presupuesto de contexto"
Cohesion: 0.40
Nodes (4): Comandos, Defaults ligeros, Operación ligera y presupuesto de contexto, Qué medir

### Community 20 - "Agamenon"
Cohesion: 0.50
Nodes (3): Agamenon, Contrato de salida, Orden de uso

### Community 24 - "resolveItemLineage"
Cohesion: 0.24
Nodes (13): createOrReuseSpec(), findActiveSpec(), findInvestigationFile(), findPlanFile(), listArtifacts(), parseArtifactMarker(), parseInvestigationArtifact(), parsePlanArtifact() (+5 more)

### Community 26 - "package-check.js"
Cohesion: 0.25
Nodes (7): errors, fs, packageJson, packed, path, requiredFiles, { spawnSync }

## Knowledge Gaps
- **176 isolated node(s):** `assert`, `fs`, `os`, `path`, `{ spawn, spawnSync }` (+171 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Método Agamenon v4.5` connect `Método Agamenon v4.5` to `Base de evidencia y diseño de Agamenón v4`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **What connects `assert`, `fs`, `os` to the rest of the system?**
  _176 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `agamenon-cli.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06511627906976744 - nodes in this community are weakly interconnected._
- **Should `output.js` be split into smaller, more focused modules?**
  _Cohesion score 0.1225071225071225 - nodes in this community are weakly interconnected._
- **Should `Base de evidencia y diseño de Agamenón v4` be split into smaller, more focused modules?**
  _Cohesion score 0.07142857142857142 - nodes in this community are weakly interconnected._
- **Should `Método Agamenon v4.5` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `4. Inventario Vivo de Micro-Features FDD (Nivel 3 - ÍNDICE VIVO)` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._