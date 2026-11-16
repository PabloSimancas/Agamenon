<!-- AGAMENON:START -->
## Agamenon v4.6 — required router

Classify one route before changing files. An explicit `@agamenon off|direct|micro|full` override wins.

- NONE: answer, explain, review, or diagnose without implementation.
- DIRECT: clear, reversible, low-risk change, usually at most two files.
- MICRO: several steps or 3–5 files whose acceptance criteria should be fixed.
- FULL: new project/feature, cross-cutting work, high uncertainty, security, data, migration, or public API.

Read context on demand. Preserve unrelated changes. Use the narrowest falsifiable check, then widen it with risk. Never commit, push, deploy, archive, or mutate external state unless explicitly authorized. Use a stable owner and explicit selection during concurrent work.

AGENTS.md is the short kernel and map. Apply progressive disclosure through '.agamenon/context-map.json'; keep detailed business, architecture, operations and history rules in their canonical sources instead of duplicating them here.

For Agamenon-planned work, completion is a local state transition: after PASS, archive the active spec with its claim owner so the Master Roadmap is marked done and linked to evidence. If a plan runner is configured, run `plan checkpoint --id <feature>` and obey its result. Do not report the task complete before this closes cleanly. Git commit and push remain separate, explicit user decisions.

Master Roadmap is the global index, not the concrete plan. Use `plan apply --id <feature> --owner <agent> --json` to load the Investigación→Plan→Spec execution packet, and `plan validate` to detect lineage drift.

Before planned work or a UI screen change, run the same canonical CLI: `npx --no-install agamenon setup doctor --json`, `doctor --json`, `spec doctor --json-out` and `plan validate --json`. Any agent-file drift, schema/lineage error, orphan active spec, runner inconsistency or CLI provenance mismatch is a hard stop: diagnose or repair only, then repeat the preflight. Do not open, claim, apply or advance a unit while it is blocked.

Output contract: every operation must produce `agamenon.result.v1`; persisted handoffs use `agamenon.output.v2` and pass `output lint` before communication. Stop/SubagentStop capture `last_assistant_message` in Claude and Codex and block responses that fail the selected profile. Start with decision and recommendation, then a small benefits/risks table, then technical justification only when decision-relevant, then one next action. Executive output is the default, short, non-technical, and free of raw code, logs, traces, dense charts, and ceremonial prose. `@output compact|standard|deep` changes detail only; `@style executive|handoff|research|diagnostic` selects the JSON-driven presentation profile.

For software work, respect architecture boundaries, preserve unrelated worktree changes, and use the narrowest test capable of falsifying the change.
Feedback records reproducible friction as evidence; it never changes rules automatically.

References:
- Method reference: `AGAMENON.md` and the installed package README
- Output contract: `.agamenon/output-policy.json`
- UI system-design method: `skill/agamenon-ui/SKILL.md`; use `agamenon ui` for its contracts and evidence
<!-- AGAMENON:END -->

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

<!-- AGAMENON:PROFILE:START -->
## Agamenon project profile

### Stack
- Node.js/npm
- GitHub Actions

### Reglas y herramientas obligatorias
- Usar Agamenon para enrutar cambios y conservar evidencia.
- Usar RTK para comandos compatibles y Graphify para consultas estructurales.
- Mantener las reglas propias del proyecto fuera de los bloques administrados.

### Context policy
- Este archivo es un kernel y mapa, no una enciclopedia: cargar documentación bajo demanda.
- Objetivo heurístico: ~100 líneas y ~1200 palabras; advertir sobre 140/1800, sin borrar reglas automáticamente.
- Una regla debe tener un dueño canónico; preferir código, esquema, test, lint o policy cuando puedan hacerla determinista.
- Leer '.agamenon/context-map.json' y abrir sólo las fuentes pertinentes a la tarea.
- setup context audit --json detecta candidatos; setup context apply corrige sólo la parte mecánica. La IA puede mover detalle únicamente con destino, procedencia y verificación explícitos.

### Gates y contexto canónico
- Agentes: AGENTS.md, CLAUDE.md, GEMINI.md.
- Índice: AGAMENON.md; política: .agamenon/output-policy.json.
- Filosofía y auditoría: .agamenon/context-policy.json; mapa: .agamenon/context-map.json.
- Grafo: graphify-out/graph.json; instalación: setup doctor --json.
<!-- AGAMENON:PROFILE:END -->
