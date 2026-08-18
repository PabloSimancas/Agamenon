<!-- AGAMENON:START -->
## Agamenon v4.5 — required router

Classify one route before changing files. An explicit `@agamenon off|direct|micro|full` override wins.

- NONE: answer, explain, review, or diagnose without implementation.
- DIRECT: clear, reversible, low-risk change, usually at most two files.
- MICRO: several steps or 3–5 files whose acceptance criteria should be fixed.
- FULL: new project/feature, cross-cutting work, high uncertainty, security, data, migration, or public API.

Read context on demand. Preserve unrelated changes. Use the narrowest falsifiable check, then widen it with risk. Never commit, push, deploy, archive, or mutate external state unless explicitly authorized. Use a stable owner and explicit selection during concurrent work.

For Agamenon-planned work, completion is a local state transition: after PASS, archive the active spec with its claim owner so the Master Roadmap is marked done and linked to evidence. If a plan runner is configured, run `plan checkpoint --id <feature>` and obey its result. Do not report the task complete before this closes cleanly. Git commit and push remain separate, explicit user decisions.

Master Roadmap is the global index, not the concrete plan. Use `plan apply --id <feature> --owner <agent> --json` to load the Investigación→Plan→Spec execution packet, and `plan validate` to detect lineage drift.

Output contract: every operation must produce `agamenon.result.v1` and pass `output lint` before communication. Start with decision and recommendation, then a small benefits/risks table, then technical justification only when decision-relevant, then one next action. Executive output is the default, short, non-technical, and free of raw code, logs, traces, dense charts, and ceremonial prose. `@output compact|standard|deep` changes detail only; every mode starts with the executive block.

For software work, respect architecture boundaries, preserve unrelated worktree changes, and use the narrowest test capable of falsifying the change.
Feedback records reproducible friction as evidence; it never changes rules automatically.

References:
- Method reference: `30_agamenon/README.md`
- Output contract: `30_agamenon/output.js`
<!-- AGAMENON:END -->
