#!/usr/bin/env node

/**
 * Agamenon CLI v4.6
 *
 * Operaciones deterministas y de bajo ruido para instalar el router, diagnosticarlo,
 * clasificar cambios, crear una micro-spec, verificar y archivar.
 * Cero dependencias externas.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const output = require('./output');
const setup = require('./setup');
const testRunner = require('./test-runner');
const improveModule = require('./improve');
const releaseModule = require('./release');
const enforcement = require('./enforcement');
const guard = require('./guard');
const uiModule = require('./ui');

const VERSION = require('./package.json').version;
const rootDir = process.cwd();
const methodDir = __dirname;
const docsDir = path.join(rootDir, 'docs', 'agamenon');
const archiveDir = path.join(docsDir, 'archive');
const logsDir = path.join(docsDir, 'logs');
const roadmapPath = path.join(docsDir, '01-roadmap-maestro.md');
const args = process.argv.slice(2);
const command = args[0];
const START = '<!-- AGAMENON:START -->';
const END = '<!-- AGAMENON:END -->';
const MEMORY_START = '<!-- AGAMENON:MEMORY:START -->';
const MEMORY_END = '<!-- AGAMENON:MEMORY:END -->';
const LOOP_START_PREFIX = '<!-- AGAMENON:LOOP:START';
const LOOP_END_PREFIX = '<!-- AGAMENON:LOOP:END';
const LOOP_MEMORY_START_PREFIX = '<!-- AGAMENON:LOOP:MEMORY:START';
const LOOP_MEMORY_END_PREFIX = '<!-- AGAMENON:LOOP:MEMORY:END';
const ITEM_PREFIX = '<!-- AGAMENON:ITEM ';
const EXECUTION_PREFIX = '<!-- AGAMENON:EXECUTION ';
const PLAN_PREFIX = '<!-- AGAMENON:PLAN ';
const PLAN_STATUS_PREFIX = '<!-- AGAMENON:PLAN:STATUS ';
const lockPath = path.join(docsDir, '.agamenon.lock');
const LEGACY_RULE = /<RULE\[metodo_agamenon_protocol\]>[\s\S]*?<\/RULE\[metodo_agamenon_protocol\]>/g;
const SPEC_RE = /^(\d{3}-\d{3}-\d{3})-spec-[a-z0-9][a-z0-9-]*\.md$/;
const PLAN_RE = /^(\d{3}-\d{3})-plan-[a-z0-9][a-z0-9-]*\.md$/;
const INVESTIGATION_RE = /^(\d{3})-investigacion-[a-z0-9][a-z0-9-]*\.md$/;
const AGENT_FILES = ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md'];
const CLI_PROVENANCE_SCHEMA = 'agamenon.cli-provenance.v1';
const HARNESS_SCHEMA = 'agamenon.harness.v1';

const ROUTING_KERNEL = `${START}
## Agamenon v4.6 — required router

Classify one route before changing files. An explicit \`@agamenon off|direct|micro|full\` override wins.

- NONE: answer, explain, review, or diagnose without implementation.
- DIRECT: clear, reversible, low-risk change, usually at most two files.
- MICRO: several steps or 3–5 files whose acceptance criteria should be fixed.
- FULL: new project/feature, cross-cutting work, high uncertainty, security, data, migration, or public API.

Read context on demand. Preserve unrelated changes. Use the narrowest falsifiable check, then widen it with risk. Never commit, push, deploy, archive, or mutate external state unless explicitly authorized. Use a stable owner and explicit selection during concurrent work.

AGENTS.md is the short kernel and map. Apply progressive disclosure through '.agamenon/context-map.json'; keep detailed business, architecture, operations and history rules in their canonical sources instead of duplicating them here.

For Agamenon-planned work, completion is a local state transition: after PASS, archive the active spec with its claim owner so the Master Roadmap is marked done and linked to evidence. If a plan runner is configured, run \`plan checkpoint --id <feature>\` and obey its result. Do not report the task complete before this closes cleanly. Git commit and push remain separate, explicit user decisions.

Master Roadmap is the global index, not the concrete plan. Use \`plan apply --id <feature> --owner <agent> --json\` to load the Investigación→Plan→Spec execution packet, and \`plan validate\` to detect lineage drift.

Before planned work or a UI screen change, run the same canonical CLI: \`npx --no-install agamenon setup doctor --json\`, \`doctor --json\`, \`spec doctor --json-out\` and \`plan validate --json\`. Any agent-file drift, schema/lineage error, orphan active spec, runner inconsistency or CLI provenance mismatch is a hard stop: diagnose or repair only, then repeat the preflight. Do not open, claim, apply or advance a unit while it is blocked.

Output contract: every operation must produce \`agamenon.result.v1\`; persisted handoffs use \`agamenon.output.v2\` and pass \`output lint\` before communication. Stop/SubagentStop capture \`last_assistant_message\` in Claude and Codex and block responses that fail the selected profile. Start with decision and recommendation, then a small benefits/risks table, then technical justification only when decision-relevant, then one next action. Executive output is the default, short, non-technical, and free of raw code, logs, traces, dense charts, and ceremonial prose. \`@output compact|standard|deep\` changes detail only; \`@style executive|handoff|research|diagnostic\` selects the JSON-driven presentation profile.

For software work, respect architecture boundaries, preserve unrelated worktree changes, and use the narrowest test capable of falsifying the change.
Feedback records reproducible friction as evidence; it never changes rules automatically.

References:
- Method reference: \`AGAMENON.md\` and the installed package README
- Output contract: \`.agamenon/output-policy.json\`
- UI system-design method: \`skill/agamenon-ui/SKILL.md\`; use \`agamenon ui\` for its contracts and evidence
${END}`;

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function atomicWrite(filePath, content) {
  ensureDir(path.dirname(filePath));
  const tempPath = `${filePath}.tmp-${process.pid}`;
  fs.writeFileSync(tempPath, content, 'utf8');
  try {
    fs.renameSync(tempPath, filePath);
  } catch (error) {
    try {
      fs.unlinkSync(tempPath);
    } catch (_) {
      // Best-effort cleanup only.
    }
    throw error;
  }
}

function findCaseInsensitiveFile(wantedName) {
  const match = fs.readdirSync(rootDir).find((name) => name.toLowerCase() === wantedName.toLowerCase());
  return match ? path.join(rootDir, match) : path.join(rootDir, wantedName);
}

function canonicalizeCase(filePath, wantedName) {
  if (!fs.existsSync(filePath) || path.basename(filePath) === wantedName) return filePath;
  const canonicalPath = path.join(rootDir, wantedName);
  const tempPath = path.join(rootDir, `.agamenon-case-${process.pid}-${wantedName}`);
  fs.renameSync(filePath, tempPath);
  fs.renameSync(tempPath, canonicalPath);
  return canonicalPath;
}

function upsertManagedBlock(filePath) {
  let content = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
  content = content.replace(LEGACY_RULE, '\n').trimEnd();
  const startIndex = content.indexOf(START);
  const endIndex = content.indexOf(END);

  if (startIndex !== -1 && endIndex > startIndex) {
    const afterEnd = endIndex + END.length;
    content = `${content.slice(0, startIndex).trimEnd()}\n\n${ROUTING_KERNEL}${content.slice(afterEnd)}`.trim();
  } else {
    content = `${content}${content ? '\n\n' : ''}${ROUTING_KERNEL}`.trim();
  }
  atomicWrite(filePath, `${content}\n`);
}

function installAgentRules() {
  const installed = [];
  for (const wantedName of AGENT_FILES) {
    const filePath = canonicalizeCase(findCaseInsensitiveFile(wantedName), wantedName);
    upsertManagedBlock(filePath);
    installed.push(path.basename(filePath));
  }
  setup.migrateAgents(rootDir);
  return installed;
}

function hasFlag(flag) {
  return args.includes(flag);
}

function option(name, fallback = undefined) {
  const index = args.indexOf(name);
  return index !== -1 && args[index + 1] !== undefined ? args[index + 1] : fallback;
}

function options(name) {
  const values = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === name && args[index + 1] !== undefined) values.push(args[index + 1]);
  }
  return values;
}

function relativePath(filePath) {
  return path.relative(rootDir, filePath).replaceAll('\\', '/');
}

function validLoopId(value) {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,47}$/.test(value);
}

function validOwner(value) {
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(value);
}

function validInvestigationId(value) {
  return typeof value === 'string' && /^\d{3}$/.test(value);
}

function validPlanId(value) {
  return typeof value === 'string' && /^\d{3}-\d{3}$/.test(value);
}

function validFeatureId(value) {
  return typeof value === 'string' && /^\d{3}-\d{3}-\d{3}$/.test(value);
}

function acquireLock() {
  ensureDir(docsDir);
  try {
    const fd = fs.openSync(lockPath, 'wx');
    fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, createdAt: new Date().toISOString() }), 'utf8');
    return fd;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const ageMs = Date.now() - fs.statSync(lockPath).mtimeMs;
    if (ageMs > 30000) {
      fs.unlinkSync(lockPath);
      const fd = fs.openSync(lockPath, 'wx');
      fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, recovered: true }), 'utf8');
      return fd;
    }
    throw new Error('Master Roadmap ocupado por otro proceso; reintenta.');
  }
}

function withLock(task) {
  let fd;
  try {
    fd = acquireLock();
    return task();
  } finally {
    if (fd !== undefined) {
      fs.closeSync(fd);
      if (fs.existsSync(lockPath)) fs.unlinkSync(lockPath);
    }
  }
}

function parseAttributes(line) {
  const attributes = {};
  for (const match of line.matchAll(/([a-z]+)="([^"]*)"/g)) attributes[match[1]] = match[2];
  return attributes;
}

function parseLoops(content) {
  const lines = content.split(/\r?\n/);
  const loops = new Map();
  loops.errors = [];
  let current = null;
  lines.forEach((line, index) => {
    if (line.includes(LOOP_START_PREFIX)) {
      const attrs = parseAttributes(line);
      const duplicate = validLoopId(attrs.id) && loops.has(attrs.id);
      if (!validLoopId(attrs.id) || current || duplicate) {
        current = { id: attrs.id || '', invalid: true, startLine: index, endLine: null, parallel: false };
        loops.errors.push(!validLoopId(attrs.id) ? `Loop inválido en línea ${index + 1}` : duplicate ? `Loop duplicado: ${attrs.id}` : `Loop anidado en línea ${index + 1}`);
      } else {
        current = {
          id: attrs.id,
          invalid: false,
          startLine: index,
          endLine: null,
          parallel: attrs.parallel === 'true'
        };
      }
      if (current.id) loops.set(current.id, current);
      return;
    }
    if (line.includes(LOOP_END_PREFIX) && current) {
      const attrs = parseAttributes(line);
      if (attrs.id !== current.id) current.invalid = true;
      current.endLine = index;
      current = null;
    }
  });
  if (current) {
    current.invalid = true;
    loops.errors.push(`Loop sin cierre: ${current.id || `línea ${current.startLine + 1}`}`);
  }
  return loops;
}

function defaultItemMeta(loop = null) {
  return { loop, priority: 100, deps: [], owner: null, investigation: null, plan: null };
}

function parseItemMetadata(line, loop) {
  const start = line.indexOf(ITEM_PREFIX);
  if (start === -1) return defaultItemMeta(loop);
  const end = line.indexOf('-->', start);
  if (end === -1) throw new Error('Comentario AGAMENON:ITEM sin cierre.');
  const json = line.slice(start + ITEM_PREFIX.length, end).trim();
  const parsed = JSON.parse(json);
  return {
    loop: parsed.loop ?? loop ?? null,
    priority: Number.isFinite(Number(parsed.priority)) ? Number(parsed.priority) : 100,
    deps: Array.isArray(parsed.deps) ? parsed.deps.map(String) : [],
    owner: parsed.owner ? String(parsed.owner) : null,
    investigation: parsed.investigation ? String(parsed.investigation) : null,
    plan: parsed.plan ? String(parsed.plan) : null
  };
}

function parseItems(content) {
  const lines = content.split(/\r?\n/);
  const items = [];
  const seen = new Set();
  let currentLoop = null;
  lines.forEach((line, lineIndex) => {
    if (line.includes(LOOP_START_PREFIX)) {
      currentLoop = parseAttributes(line).id || null;
      return;
    }
    if (line.includes(LOOP_END_PREFIX)) {
      currentLoop = null;
      return;
    }
    const match = line.match(/^\s*-\s*\[([ xX~])\]\s*(?:\*\*)?(?:Feature\s+)?(\d{3}-\d{3}-\d{3})(?:\*\*)?\s*:?\s*(.*)$/i);
    if (!match) return;
    const id = match[2];
    const rawTitle = match[3].replace(/\s*<!-- AGAMENON:ITEM[\s\S]*$/, '');
    const title = rawTitle
      .replace(/`/g, '')
      .replace(/<([^>]+)>/g, '$1')
      .replace(/\*\*/g, '')
      .trim() || 'cambio';
    const token = match[1].toLowerCase();
    const status = token === 'x' ? 'done' : token === '~' ? 'claimed' : 'ready';
    let meta;
    let error = null;
    try {
      meta = parseItemMetadata(line, currentLoop);
    } catch (caught) {
      meta = defaultItemMeta(currentLoop);
      error = caught.message;
    }
    if (seen.has(id)) error = `ID duplicado: ${id}`;
    seen.add(id);
    items.push({ id, title, status, line, lineIndex, meta, containerLoop: currentLoop, error });
  });
  return { lines, items };
}

function serializeMeta(meta) {
  const compact = {
    loop: meta.loop || null,
    priority: Number(meta.priority) || 100,
    deps: Array.isArray(meta.deps) ? meta.deps : [],
    owner: meta.owner || null,
    investigation: meta.investigation || null,
    plan: meta.plan || null
  };
  return `${ITEM_PREFIX}${JSON.stringify(compact)} -->`;
}

function replaceItemLine(item, status, meta, suffix = '') {
  const token = status === 'done' ? 'x' : status === 'claimed' ? '~' : ' ';
  let line = item.line
    .replace(/^\s*-\s*\[[ xX~]\]/, (match) => match.replace(/\[[ xX~]\]/, `[${token}]`))
    .replace(/\s*<!-- AGAMENON:ITEM[\s\S]*?-->/, '');
  line = `${line.trimEnd()} ${serializeMeta(meta)}`;
  if (suffix && !line.includes(suffix)) line += ` ${suffix}`;
  return line;
}

function itemEligible(item, items) {
  if (item.status !== 'ready') return false;
  const states = new Map(items.map((candidate) => [candidate.id, candidate.status]));
  return item.meta.deps.every((dependency) => states.get(dependency) === 'done');
}

function listArtifacts(pattern) {
  if (!fs.existsSync(docsDir)) return [];
  return fs.readdirSync(docsDir).filter((name) => pattern.test(name));
}

function findInvestigationFile(id) {
  return listArtifacts(INVESTIGATION_RE).find((name) => name.startsWith(`${id}-investigacion-`)) || null;
}

function findPlanFile(id) {
  return listArtifacts(PLAN_RE).find((name) => name.startsWith(`${id}-plan-`)) || null;
}

function findActiveSpec(id) {
  return listArtifacts(SPEC_RE).find((name) => name.startsWith(`${id}-spec-`)) || null;
}

function parseArtifactMarker(content, prefix, label) {
  const line = content.split(/\r?\n/).find((candidate) => candidate.includes(prefix));
  if (!line) throw new Error(`Falta marcador ${label}.`);
  const start = line.indexOf(prefix);
  const end = line.indexOf('-->', start);
  if (end === -1) throw new Error(`Marcador ${label} sin cierre.`);
  try {
    return JSON.parse(line.slice(start + prefix.length, end).trim());
  } catch (error) {
    throw new Error(`Marcador ${label} inválido: ${error.message}`);
  }
}

function parsePlanArtifact(filename) {
  const content = fs.readFileSync(path.join(docsDir, filename), 'utf8');
  const meta = parseArtifactMarker(content, PLAN_PREFIX, 'AGAMENON:PLAN');
  if (!validPlanId(meta.id) || !validInvestigationId(meta.investigation)) {
    throw new Error(`${filename} tiene un plan o investigación inválidos.`);
  }
  const statusLine = content.split(/\r?\n/).find((line) => line.includes(PLAN_STATUS_PREFIX));
  let status = null;
  if (statusLine) {
    const start = statusLine.indexOf(PLAN_STATUS_PREFIX);
    const end = statusLine.indexOf('-->', start);
    try {
      status = JSON.parse(statusLine.slice(start + PLAN_STATUS_PREFIX.length, end).trim());
    } catch (error) {
      throw new Error(`${filename} tiene un estado de plan inválido: ${error.message}`);
    }
  }
  return { filename, path: path.join(docsDir, filename), content, meta, status };
}

function parseInvestigationArtifact(filename) {
  const content = fs.readFileSync(path.join(docsDir, filename), 'utf8');
  return { filename, path: path.join(docsDir, filename), content };
}

function planItems(content, planId) {
  return parseItems(content).items.filter((item) => item.meta.plan === planId);
}

function planDerivedStatus(content, planId) {
  const items = planItems(content, planId);
  if (!items.length) return { status: 'orphan', currentSpec: null, completed: 0, total: 0 };
  const claimed = items.find((item) => item.status === 'claimed');
  const pending = items.filter((item) => item.status !== 'done');
  return {
    status: pending.length ? claimed ? 'active' : 'ready' : 'done',
    currentSpec: claimed?.id || null,
    completed: items.length - pending.length,
    total: items.length
  };
}

function updatePlanStatus(planId, roadmapContent) {
  const filename = findPlanFile(planId);
  if (!filename) throw new Error(`Falta el artefacto del plan ${planId}.`);
  const artifact = parsePlanArtifact(filename);
  const derived = planDerivedStatus(roadmapContent, planId);
  const marker = `${PLAN_STATUS_PREFIX}${JSON.stringify(derived)} -->`;
  const lines = artifact.content.split(/\r?\n/);
  const index = lines.findIndex((line) => line.includes(PLAN_STATUS_PREFIX));
  if (index >= 0) lines[index] = marker;
  else {
    const planLine = lines.findIndex((line) => line.includes(PLAN_PREFIX));
    if (planLine < 0) throw new Error(`Falta marcador AGAMENON:PLAN en ${filename}.`);
    lines.splice(planLine + 1, 0, marker);
  }
  const updated = `${lines.join('\n').replace(/\n+$/, '')}\n`;
  if (updated !== artifact.content) atomicWrite(artifact.path, updated);
  return { ...artifact, content: updated, derived };
}

function validatePlanning(content) {
  const { items } = parseItems(content);
  const errors = [];
  const plans = new Map();
  for (const filename of listArtifacts(PLAN_RE)) {
    try {
      const artifact = parsePlanArtifact(filename);
      if (plans.has(artifact.meta.id)) errors.push(`Plan duplicado: ${artifact.meta.id}.`);
      plans.set(artifact.meta.id, artifact);
    } catch (error) {
      errors.push(error.message);
    }
  }
  const investigations = new Map();
  for (const filename of listArtifacts(INVESTIGATION_RE)) investigations.set(filename.slice(0, 3), filename);
  for (const item of items) {
    if (!validInvestigationId(item.meta.investigation)) errors.push(`${item.id} no tiene investigación válida.`);
    else if (!investigations.has(item.meta.investigation)) errors.push(`${item.id} apunta a investigación inexistente: ${item.meta.investigation}.`);
    if (!validPlanId(item.meta.plan)) errors.push(`${item.id} no tiene plan válido.`);
    else if (!plans.has(item.meta.plan)) errors.push(`${item.id} apunta a plan inexistente: ${item.meta.plan}.`);
    else if (plans.get(item.meta.plan).meta.investigation !== item.meta.investigation) errors.push(`${item.id} cruza investigación y plan incompatibles.`);
  }
  for (const [id, artifact] of plans) {
    const children = items.filter((item) => item.meta.plan === id);
    if (!children.length) errors.push(`${artifact.filename} no tiene features en el Master Roadmap.`);
    if (artifact.meta.investigation !== artifact.meta.id.slice(0, 3)) errors.push(`${artifact.filename} tiene investigación incompatible.`);
    const derived = planDerivedStatus(content, id);
    if (!artifact.status || artifact.status.status !== derived.status || artifact.status.currentSpec !== derived.currentSpec || artifact.status.completed !== derived.completed || artifact.status.total !== derived.total) {
      errors.push(`${artifact.filename} tiene estado desactualizado; ejecuta el flujo CLI.`);
    }
  }
  return { ok: errors.length === 0, errors, plans: plans.size, investigations: investigations.size };
}

function resolveItemLineage(item) {
  if (!validInvestigationId(item.meta.investigation)) throw new Error(`${item.id} no tiene investigación válida.`);
  if (!validPlanId(item.meta.plan)) throw new Error(`${item.id} no tiene plan válido.`);
  const investigationName = findInvestigationFile(item.meta.investigation);
  if (!investigationName) throw new Error(`Falta la investigación ${item.meta.investigation} para ${item.id}.`);
  const planName = findPlanFile(item.meta.plan);
  if (!planName) throw new Error(`Falta el plan ${item.meta.plan} para ${item.id}.`);
  const plan = parsePlanArtifact(planName);
  if (plan.meta.investigation !== item.meta.investigation) throw new Error(`El plan ${item.meta.plan} no pertenece a la investigación ${item.meta.investigation}.`);
  return { investigation: parseInvestigationArtifact(investigationName), plan };
}

function scaffoldFull() {
  const templates = [
    ['01-fase-0-investigacion-y-aprendizaje.md', '001-investigacion-inicial.md'],
    ['02-fase-1-roadmap-maestro-vivo.md', '01-roadmap-maestro.md']
  ];
  const created = [];
  for (const [sourceName, targetName] of templates) {
    const source = path.join(methodDir, sourceName);
    const target = path.join(docsDir, targetName);
    if (!fs.existsSync(target)) {
      fs.copyFileSync(source, target);
      created.push(path.relative(rootDir, target));
    }
  }
  const planTemplatePath = path.join(methodDir, 'plan-template.md');
  const planArtifacts = [
    ['001-001-plan-auth.md', '001-001', '001', 'Usuarios y autenticación', 'Completar el flujo básico de autenticación.', '- `001-001-001` — Crear el token JWT de acceso.\n- `001-001-002` — Renderizar el formulario de Login.'],
    ['001-002-plan-status.md', '001-002', '001', 'Página pública de estado', 'Publicar una página mínima de estado del servicio.', '- `001-002-001` — Crear la página pública de estado.']
  ];
  for (const [targetName, id, investigation, title, goal, specs] of planArtifacts) {
    const target = path.join(docsDir, targetName);
    if (!fs.existsSync(target)) {
      let content = fs.readFileSync(planTemplatePath, 'utf8');
      content = content
        .replaceAll('{{PLAN_ID}}', id)
        .replaceAll('{{INVESTIGATION_ID}}', investigation)
        .replaceAll('{{PLAN_TITLE}}', title)
        .replaceAll('{{PLAN_GOAL}}', goal)
        .replaceAll('{{PLAN_SPECS}}', specs);
      atomicWrite(target, content);
      created.push(path.relative(rootDir, target));
    }
  }
  const roadmap = path.join(docsDir, '01-roadmap-maestro.md');
  if (fs.existsSync(roadmap)) {
    const roadmapContent = fs.readFileSync(roadmap, 'utf8');
    for (const [, planId] of planArtifacts) updatePlanStatus(planId, roadmapContent);
  }
  return created;
}

function classifyRoute() {
  const override = (option('--override', 'auto') || 'auto').toLowerCase();
  if (['off', 'direct', 'micro', 'full'].includes(override)) {
    return { lane: override === 'off' ? 'NONE' : override.toUpperCase(), reason: 'override explícito' };
  }

  const kind = (option('--kind', 'code') || 'code').toLowerCase();
  const files = Number.parseInt(option('--files', '1'), 10);
  const risk = (option('--risk', 'low') || 'low').toLowerCase();
  const uncertainty = (option('--uncertainty', 'low') || 'low').toLowerCase();
  const crossCutting = hasFlag('--cross-cutting');

  if (['question', 'explain', 'review', 'diagnose'].includes(kind)) {
    return { lane: 'NONE', reason: 'no se pidió implementación' };
  }
  if (risk === 'high' || uncertainty === 'high' || crossCutting || kind === 'project') {
    return { lane: 'FULL', reason: 'riesgo, incertidumbre o alcance transversal' };
  }
  if (Number.isFinite(files) && files > 2) {
    return { lane: files <= 5 ? 'MICRO' : 'FULL', reason: `alcance estimado de ${files} archivos` };
  }
  return { lane: 'DIRECT', reason: 'cambio claro, local y de bajo riesgo' };
}

function realPathOrPath(candidate) {
  try {
    return fs.realpathSync(candidate);
  } catch (_) {
    return path.resolve(candidate);
  }
}

function packageManifest(packageDir) {
  const manifestPath = path.join(packageDir, 'package.json');
  if (!fs.existsSync(manifestPath)) return null;
  try {
    return { path: manifestPath, ...JSON.parse(fs.readFileSync(manifestPath, 'utf8')) };
  } catch (_) {
    return { path: manifestPath, name: null, version: null };
  }
}

function cliProvenance() {
  const activePath = path.resolve(__filename);
  const activeRoot = path.resolve(methodDir);
  const activeManifest = packageManifest(activeRoot) || {};
  let installedPath = null;
  let installedRoot = null;
  let installedManifest = null;
  let resolutionError = null;
  try {
    const packageJsonPath = require.resolve('agamenon/package.json', { paths: [rootDir] });
    installedPath = path.resolve(packageJsonPath);
    installedRoot = path.dirname(installedPath);
    installedManifest = packageManifest(installedRoot) || {};
  } catch (error) {
    resolutionError = error.code || error.message;
  }

  const samePackage = Boolean(installedRoot && realPathOrPath(activeRoot) === realPathOrPath(installedRoot));
  const repositorySource = activeManifest.name === 'agamenon' && realPathOrPath(rootDir) === realPathOrPath(activeRoot);
  const noInstalledPackage = !installedRoot;
  const ok = samePackage || noInstalledPackage;
  let detail;
  if (samePackage) {
    detail = `CLI canónica ${installedManifest.version || VERSION} (${installedRoot}).`;
  } else if (noInstalledPackage && repositorySource) {
    detail = `CLI del repositorio Agamenon ${activeManifest.version || VERSION}; no hay paquete instalado competidor.`;
  } else if (noInstalledPackage) {
    detail = `No se resolvió un paquete instalado; se está usando ${activePath}.`;
  } else {
    detail = `CLI activa ${activeManifest.version || VERSION} (${activeRoot}) ≠ paquete instalado ${installedManifest.version || 'desconocido'} (${installedRoot}). Usa npx --no-install agamenon.`;
  }

  return {
    schema: CLI_PROVENANCE_SCHEMA,
    ok,
    source: samePackage ? 'installed-canonical' : repositorySource ? 'repository' : noInstalledPackage ? 'unresolved-installed-package' : 'mismatch',
    active: { path: activePath, root: activeRoot, version: activeManifest.version || VERSION },
    installed: installedRoot ? { path: installedPath, root: installedRoot, version: installedManifest.version || null } : null,
    samePackage,
    resolutionError,
    detail,
    nextAction: ok ? null : 'Cierra la ejecución y repite todos los comandos con npx --no-install agamenon; no mezcles una CLI local con otra instalada.'
  };
}

function harnessGate(action = 'operación') {
  const health = doctor();
  const failed = health.checks.filter((check) => !check.ok);
  return {
    schema: HARNESS_SCHEMA,
    action,
    ok: health.ok,
    status: health.ok ? 'PASS' : 'BLOCKED',
    cli: health.cli,
    checks: health.checks,
    blockers: failed.map((check) => `${check.check}: ${check.detail}`),
    nextAction: health.ok
      ? null
      : 'Resolver todos los checks fallidos y volver a ejecutar el preflight con la misma CLI canónica antes de continuar.'
  };
}

function requireCanonicalCli(action) {
  const provenance = cliProvenance();
  if (!provenance.ok) {
    throw new Error(`${action} bloqueado: ${provenance.detail} ${provenance.nextAction}`);
  }
  return provenance;
}

function requireHarness(action) {
  const gate = harnessGate(action);
  if (!gate.ok) {
    throw new Error(`${action} bloqueado por el arnés: ${gate.blockers.join(' | ')}. ${gate.nextAction}`);
  }
  return gate;
}

function doctor() {
  const checks = [];
  const cli = cliProvenance();
  checks.push({
    check: 'CLI canónica',
    ok: cli.ok,
    detail: cli.detail
  });
  const legacyFolders = ['research', 'plans', 'specs'].filter((name) => fs.existsSync(path.join(docsDir, name)));
  checks.push({
    check: 'Topología documental',
    ok: legacyFolders.length === 0,
    detail: legacyFolders.length ? `carpetas legadas detectadas: ${legacyFolders.join(', ')}; migra a IDs Investigación→Plan→Spec` : 'sin carpetas globales legacy'
  });
  for (const wantedName of AGENT_FILES) {
    const filePath = findCaseInsensitiveFile(wantedName);
    const exists = fs.existsSync(filePath);
    const content = exists ? fs.readFileSync(filePath, 'utf8') : '';
    const exactCase = exists && path.basename(filePath) === wantedName;
    const blocks = content.split(START).length - 1;
    const currentVersion = content.includes('Agamenon v4.6 — required router');
    const profile = content.includes(setup.PROFILE_START) && content.includes(setup.PROFILE_END);
    checks.push({
      check: wantedName,
      ok: exists && exactCase && blocks === 1 && content.includes(END) && currentVersion && profile,
      detail: !exists ? 'ausente' : !exactCase ? `capitalización incorrecta: ${path.basename(filePath)}` : blocks !== 1 ? `${blocks} bloques administrados` : !currentVersion ? 'versión obsoleta' : !profile ? 'perfil de proyecto ausente' : 'activo'
    });
  }

  const configuredPolicy = output.policyPath(rootDir);
  let outputPolicyValid = false;
  let outputPolicyDetail = 'ausente; ejecuta init';
  if (fs.existsSync(configuredPolicy)) {
    try {
      const parsedPolicy = JSON.parse(fs.readFileSync(configuredPolicy, 'utf8'));
      const policyValidation = output.validatePolicy(parsedPolicy);
      outputPolicyValid = policyValidation.ok;
      outputPolicyDetail = policyValidation.ok ? path.relative(rootDir, configuredPolicy) : policyValidation.errors.join(' ');
    } catch (error) {
      outputPolicyDetail = `JSON inválido: ${error.message}`;
    }
  }
  checks.push({
    check: 'Esquema de política de salida',
    ok: outputPolicyValid,
    detail: outputPolicyDetail
  });
  const contextAudit = setup.context.auditContext(rootDir);
  checks.push({
    check: 'Esquema de contexto',
    ok: contextAudit.ok,
    detail: contextAudit.ok ? 'policy y map válidos' : contextAudit.errors.map((error) => error.message || error).join(' ')
  });
  const indexPath = path.join(rootDir, 'AGAMENON.md');
  const indexContent = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : '';
  checks.push({
    check: 'Índice AGAMENON.md',
    ok: indexContent.includes('<!-- AGAMENON:INDEX:START -->') && indexContent.includes('<!-- AGAMENON:INDEX:END -->'),
    detail: indexContent ? 'activo' : 'ausente; ejecuta init'
  });

  if (fs.existsSync(roadmapPath)) {
    const roadmap = fs.readFileSync(roadmapPath, 'utf8');
    const { items } = parseItems(roadmap);
    const loops = parseLoops(roadmap);
    const planning = validatePlanning(roadmap);
    checks.push({
      check: 'Linaje Investigación→Plan→Spec',
      ok: planning.ok,
      detail: planning.ok ? `${planning.investigations} investigación(es), ${planning.plans} plan(es)` : planning.errors.join(' ')
    });
    const memoryBlocks = roadmap.split(MEMORY_START).length - 1;
    checks.push({
      check: 'Memoria global',
      ok: memoryBlocks === 1 && roadmap.includes(MEMORY_END),
      detail: memoryBlocks === 1 ? 'cápsula reemplazable activa' : `${memoryBlocks} cápsula(s); se requiere exactamente 1`
    });

    const invalidItems = items.filter((item) =>
      item.error ||
      (item.meta.loop && !loops.has(item.meta.loop)) ||
      (item.containerLoop && item.meta.loop !== item.containerLoop) ||
      (item.status === 'claimed' && !item.meta.owner) ||
      (item.status !== 'claimed' && item.meta.owner)
    );
    const invalidLoops = [...loops.values()].filter((loop) => {
      const start = `${LOOP_MEMORY_START_PREFIX} id="${loop.id}" -->`;
      const end = `${LOOP_MEMORY_END_PREFIX} id="${loop.id}" -->`;
      return loop.invalid || roadmap.split(start).length - 1 !== 1 || roadmap.split(end).length - 1 !== 1;
    });
    checks.push({
      check: 'Esquema',
      ok: invalidItems.length === 0 && invalidLoops.length === 0 && loops.errors.length === 0,
      detail: `${items.length} item(s), ${loops.size} loop(s), ${invalidItems.length + invalidLoops.length + loops.errors.length} error(es)`
    });
    const executionCount = roadmap.split(EXECUTION_PREFIX).length - 1;
    if (executionCount) {
      const execution = parseExecution(roadmap);
      checks.push({
        check: 'Runner',
        ok: !execution.error && Boolean(execution.config),
        detail: execution.error || `${execution.config.mode}/${execution.config.boundary} owner=${execution.config.owner}`
      });
    }

    const claimed = items.filter((item) => item.status === 'claimed');
    const owners = new Map();
    for (const item of claimed) owners.set(item.meta.owner, (owners.get(item.meta.owner) || 0) + 1);
    const ownerViolations = [...owners.values()].filter((count) => count > 1).length;
    let loopViolations = 0;
    for (const loop of loops.values()) {
      if (!loop.parallel && claimed.filter((item) => item.meta.loop === loop.id).length > 1) loopViolations += 1;
    }
    checks.push({
      check: 'WIP',
      ok: ownerViolations === 0 && loopViolations === 0,
      detail: `${claimed.length} claim(s), ${ownerViolations} owner(es) duplicado(s), ${loopViolations} loop(s) excedido(s)`
    });

    const activeSpecs = listArtifacts(SPEC_RE);
    const claimedIds = new Set(claimed.map((item) => item.id));
    const orphans = activeSpecs.filter((name) => !claimedIds.has(name.slice(0, 11)));
    checks.push({
      check: 'Specs activas',
      ok: orphans.length === 0,
      detail: `${activeSpecs.length} activa(s), ${orphans.length} huérfana(s)`
    });
  } else {
    checks.push({ check: 'Planificación', ok: true, state: 'not-configured', detail: 'sin Master Roadmap; ejecuta init --full cuando el proyecto requiera planificación' });
    checks.push({ check: 'WIP', ok: true, detail: 'sin Master Roadmap' });
  }

  const ok = checks.every((item) => item.ok);
  return { ok, version: VERSION, state: fs.existsSync(roadmapPath) ? 'configured' : 'not-configured', cli, checks, note: 'Reinicia la sesión del agente después de instalar o actualizar reglas.' };
}

function oneLine(value, field) {
  const text = String(value ?? '').replace(/\r?\n+/g, ' ').trim();
  if (text.includes(MEMORY_START) || text.includes(MEMORY_END)) {
    throw new Error(`${field} contiene un marcador reservado.`);
  }
  return text;
}

function normalizeMemory(input = {}) {
  const arrays = ['produced', 'decisions', 'risks', 'files', 'avoid'];
  const result = {
    goal: oneLine(input.goal, 'goal'),
    next: oneLine(input.next, 'next'),
    verify: oneLine(input.verify, 'verify')
  };
  for (const field of arrays) {
    const values = Array.isArray(input[field])
      ? input[field]
      : input[field] === undefined ? [] : [input[field]];
    result[field] = values.map((value) => oneLine(value, field)).filter(Boolean);
  }
  return result;
}

function bullets(values) {
  return values.length ? values.map((value) => `- ${value}`).join('\n') : '- Ninguno.';
}

function memoryMarkers(loopId = null) {
  return loopId
    ? {
        start: `${LOOP_MEMORY_START_PREFIX} id="${loopId}" -->`,
        end: `${LOOP_MEMORY_END_PREFIX} id="${loopId}" -->`
      }
    : { start: MEMORY_START, end: MEMORY_END };
}

function renderMemory(input = {}, loopId = null) {
  const memory = normalizeMemory(input);
  const markers = memoryMarkers(loopId);
  return `${markers.start}
${loopId ? `### Memoria del loop \`${loopId}\` — reemplazable` : '## 5. Memoria operativa global — reemplazable'}

> Esta cápsula representa el estado vigente para continuar. Se reemplaza al cerrar cada spec; no se anexan sesiones ni logs.

- **Objetivo actual:** ${memory.goal || 'No definido.'}
- **Siguiente spec:** ${memory.next || 'No definida.'}
- **Verify vigente:** ${memory.verify || 'No definido.'}

### Estado producido
${bullets(memory.produced)}

### Decisiones vigentes
${bullets(memory.decisions)}

### Riesgos pendientes
${bullets(memory.risks)}

### Contexto mínimo
${bullets(memory.files)}

### No volver a explorar
${bullets(memory.avoid)}
${markers.end}`;
}

function replaceMemory(content, block, loopId = null) {
  const markers = memoryMarkers(loopId);
  const start = content.indexOf(markers.start);
  const end = content.indexOf(markers.end);
  if (start !== -1 && end > start) {
    return `${content.slice(0, start).trimEnd()}\n\n${block}${content.slice(end + markers.end.length)}`.trimEnd() + '\n';
  }

  if (loopId) throw new Error(`El loop ${loopId} no tiene cápsula inline.`);
  const legacyHeading = /^## 5\. Registro Vivo de Memoria[^\n]*\n/im;
  const legacyMatch = legacyHeading.exec(content);
  if (legacyMatch) {
    const afterHeading = legacyMatch.index + legacyMatch[0].length;
    const nextHeading = content.slice(afterHeading).search(/^## \d+\./m);
    const legacyEnd = nextHeading === -1 ? content.length : afterHeading + nextHeading;
    return `${content.slice(0, legacyMatch.index).trimEnd()}\n\n${block}\n${content.slice(legacyEnd).trimStart()}`.trimEnd() + '\n';
  }
  return `${content.trimEnd()}\n\n${block}\n`;
}

function memoryInput() {
  const json = option('--json');
  const file = option('--file');
  if (json) return JSON.parse(json);
  if (file) return JSON.parse(fs.readFileSync(path.resolve(rootDir, file), 'utf8'));
  if (hasFlag('--stdin')) return JSON.parse(fs.readFileSync(0, 'utf8'));
  return {
    goal: option('--goal', ''),
    next: option('--next', ''),
    verify: option('--verify', ''),
    produced: options('--produced'),
    decisions: options('--decision'),
    risks: options('--risk-item'),
    files: options('--file-item'),
    avoid: options('--avoid')
  };
}

function commandMemory() {
  if (!fs.existsSync(roadmapPath)) {
    console.error('[Agamenón] Falta docs/agamenon/01-roadmap-maestro.md.');
    process.exitCode = 1;
    return;
  }
  const action = args[1] || 'show';
  const loopId = option('--loop', null);
  if (loopId && !validLoopId(loopId)) {
    console.error('[Agamenón] ID de loop inválido.');
    process.exitCode = 1;
    return;
  }
  const content = fs.readFileSync(roadmapPath, 'utf8');
  if (loopId && !parseLoops(content).has(loopId)) {
    console.error(`[Agamenón] Loop inexistente: ${loopId}.`);
    process.exitCode = 1;
    return;
  }
  const markers = memoryMarkers(loopId);
  if (action === 'show') {
    const start = content.indexOf(markers.start);
    const end = content.indexOf(markers.end);
    if (start === -1 || end <= start) {
      console.error(`[Agamenón] No existe la cápsula ${loopId ? `del loop ${loopId}` : 'global'}.`);
      process.exitCode = 1;
      return;
    }
    console.log(content.slice(start, end + markers.end.length));
    return;
  }
  if (!['set', 'clear'].includes(action)) {
    console.error('[Agamenón] Usa `memory show`, `memory set` o `memory clear`.');
    process.exitCode = 1;
    return;
  }
  try {
    requireHarness(`memory ${action}`);
    withLock(() => {
      const latest = fs.readFileSync(roadmapPath, 'utf8');
      if (loopId) {
        const loop = parseLoops(latest).get(loopId);
        const claimed = parseItems(latest).items.filter((item) => item.meta.loop === loopId && item.status === 'claimed');
        const owner = option('--owner', process.env.AGAMENON_OWNER);
        if (loop.parallel && claimed.length) {
          throw new Error(`Loop paralelo ${loopId}: actualiza memoria sólo en la barrera cuando no queden claims.`);
        }
        if (!loop.parallel && claimed.length === 1 && claimed[0].meta.owner !== owner) {
          throw new Error(`La memoria de ${loopId} pertenece temporalmente a ${claimed[0].meta.owner}; indica su --owner.`);
        }
      }
      const block = renderMemory(action === 'clear' ? {} : memoryInput(), loopId);
      const updated = replaceMemory(latest, block, loopId);
      if (updated === latest) {
        console.log('[Agamenón] Memoria sin cambios.');
        return;
      }
      atomicWrite(roadmapPath, updated);
      console.log(`[Agamenón] Memoria ${action === 'clear' ? 'limpiada' : 'reemplazada'}${loopId ? ` del loop ${loopId}` : ''}; no se acumuló historial.`);
    });
  } catch (error) {
    console.error(`[Agamenón] Memoria inválida: ${error.message}`);
    process.exitCode = 1;
  }
}

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'cambio';
}

function sortedCandidates(items) {
  return [...items].sort((a, b) => a.meta.priority - b.meta.priority || a.lineIndex - b.lineIndex);
}

function parseExecution(content) {
  const lines = content.split(/\r?\n/);
  const matches = lines
    .map((line, lineIndex) => ({ line, lineIndex }))
    .filter(({ line }) => line.includes(EXECUTION_PREFIX));
  if (matches.length !== 1) return { config: null, lineIndex: matches[0]?.lineIndex ?? -1, error: `${matches.length} configuraciones de ejecución` };
  try {
    const start = matches[0].line.indexOf(EXECUTION_PREFIX);
    const end = matches[0].line.indexOf('-->', start);
    const config = JSON.parse(matches[0].line.slice(start + EXECUTION_PREFIX.length, end).trim());
    if (!['hard', 'soft'].includes(config.mode)) throw new Error('mode inválido');
    if (!['spec', 'loop'].includes(config.boundary)) throw new Error('boundary inválido');
    if (!validOwner(config.owner)) throw new Error('owner inválido');
    return { config, lineIndex: matches[0].lineIndex, error: null };
  } catch (error) {
    return { config: null, lineIndex: matches[0].lineIndex, error: error.message };
  }
}

function upsertExecution(content, config) {
  const line = `${EXECUTION_PREFIX}${JSON.stringify(config)} -->`;
  const parsed = parseExecution(content);
  if (parsed.lineIndex >= 0) {
    const lines = content.split(/\r?\n/);
    lines[parsed.lineIndex] = line;
    return `${lines.join('\n').replace(/\n+$/, '')}\n`;
  }
  const memoryIndex = content.indexOf(MEMORY_START);
  if (memoryIndex !== -1) {
    return `${content.slice(0, memoryIndex).trimEnd()}\n\n${line}\n\n${content.slice(memoryIndex)}`.trimEnd() + '\n';
  }
  return `${content.trimEnd()}\n\n${line}\n`;
}

function executionUnits(content) {
  const loops = parseLoops(content);
  const { items } = parseItems(content);
  const units = [];
  for (const loop of loops.values()) {
    units.push({
      key: `loop:${loop.id}`,
      type: 'loop',
      id: loop.id,
      lineIndex: loop.startLine,
      items: items.filter((item) => item.meta.loop === loop.id)
    });
  }
  for (const item of items.filter((candidate) => !candidate.meta.loop)) {
    units.push({
      key: `spec:${item.id}`,
      type: 'spec',
      id: item.id,
      lineIndex: item.lineIndex,
      items: [item]
    });
  }
  return units.sort((a, b) => a.lineIndex - b.lineIndex);
}

function nextPlanSelection(content, owner) {
  const units = executionUnits(content);
  for (const unit of units) {
    const pending = unit.items.filter((item) => item.status !== 'done');
    if (!pending.length) continue;
    const owned = pending.find((item) => item.status === 'claimed' && item.meta.owner === owner);
    if (owned) return { item: owned, unit };
    const foreign = pending.find((item) => item.status === 'claimed' && item.meta.owner !== owner);
    if (foreign) throw new Error(`Unidad ${unit.key} bloqueada por ${foreign.meta.owner} en ${foreign.id}.`);
    const candidate = sortedCandidates(pending.filter((item) => itemEligible(item, parseItems(content).items)))[0];
    if (!candidate) {
      const deps = [...new Set(pending.flatMap((item) => item.meta.deps))];
      throw new Error(`Unidad ${unit.key} bloqueada por dependencias: ${deps.join(', ') || 'sin tarea elegible'}.`);
    }
    return { item: candidate, unit };
  }
  return null;
}

function unitForItem(content, id) {
  return executionUnits(content).find((unit) => unit.items.some((item) => item.id === id)) || null;
}

function resumePointer(selection) {
  if (!selection) return 'PLAN COMPLETE';
  const scope = selection.unit.type === 'loop' ? selection.unit.id : 'solo';
  return `NEXT ${scope}/${selection.item.id}`.slice(0, 50);
}

function buildApplyPacket(content, id, owner) {
  if (!validFeatureId(id)) throw new Error('`spec apply` requiere un ID XXX-YYY-ZZZ válido.');
  if (!validOwner(owner)) throw new Error('`spec apply` requiere --owner estable.');
  const item = parseItems(content).items.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Feature inexistente: ${id}.`);
  if (item.status !== 'claimed' || item.meta.owner !== owner) {
    throw new Error(`${id} debe estar reclamada por ${owner} antes de aplicar la spec.`);
  }
  const lineage = resolveItemLineage(item);
  const activeName = findActiveSpec(id);
  if (!activeName) throw new Error(`Falta la spec activa de ${id}; ejecuta plan next primero.`);
  const specPath = path.join(docsDir, activeName);
  const specContent = fs.readFileSync(specPath, 'utf8');
  const planStatus = planDerivedStatus(content, item.meta.plan);
  return {
    action: 'APPLY',
    owner,
    feature: {
      id: item.id,
      title: item.title,
      status: item.status,
      loop: item.meta.loop,
      dependencies: item.meta.deps,
      investigation: item.meta.investigation,
      plan: item.meta.plan
    },
    investigation: { id: item.meta.investigation, path: lineage.investigation.path, content: lineage.investigation.content },
    plan: { id: item.meta.plan, path: lineage.plan.path, status: planStatus, content: lineage.plan.content },
    spec: { id, path: specPath, content: specContent },
    instructions: [
      'Implementa únicamente el alcance de la spec activa.',
      'Ejecuta el Verify definido en la spec y conserva evidencia del resultado.',
      'Si aparece un archivo fuera de alcance o una dependencia nueva, detente.',
      'Tras Verify verde, actualiza la memoria vigente y archiva con el mismo owner.'
    ]
  };
}

function memoryNextValue(content, loopId) {
  const markers = memoryMarkers(loopId);
  const start = content.indexOf(markers.start);
  const end = content.indexOf(markers.end);
  if (start === -1 || end <= start) return null;
  const block = content.slice(start, end);
  return block.match(/^- \*\*Siguiente spec:\*\*\s*(.+)$/m)?.[1]?.replace(/\.$/, '').trim() || null;
}

function findArchived(id) {
  if (!fs.existsSync(archiveDir)) return null;
  return fs.readdirSync(archiveDir).find((name) => name.startsWith(`${id}-spec-`) && SPEC_RE.test(name)) || null;
}

function completeItem(content, id, filename, owner = null) {
  const model = parseItems(content);
  const item = model.items.find((candidate) => candidate.id === id);
  if (!item) return { content, changed: false };
  if (item.status === 'claimed' && item.meta.owner !== owner) {
    throw new Error(`La spec ${id} pertenece a ${item.meta.owner}; usa su owner para archivar.`);
  }
  if (item.status === 'done') return { content, changed: false };
  const meta = { ...item.meta, owner: null };
  const link = `([spec archivada](archive/${filename}))`;
  model.lines[item.lineIndex] = replaceItemLine(item, 'done', meta, link);
  return { content: `${model.lines.join('\n').replace(/\n+$/, '')}\n`, changed: true };
}

function reconcileArchived(content) {
  let updated = content;
  let changed = false;
  for (const item of parseItems(content).items) {
    if (item.status === 'done') continue;
    const archived = findArchived(item.id);
    if (!archived) continue;
    const result = completeItem(updated, item.id, archived, item.meta.owner);
    updated = result.content;
    changed ||= result.changed;
    if (result.changed && item.meta.plan) updatePlanStatus(item.meta.plan, updated);
  }
  return { content: updated, changed };
}

function claimInContent(content, id, owner) {
  if (!validOwner(owner)) throw new Error('Owner inválido; usa letras, números, punto, guion o guion bajo.');
  const model = parseItems(content);
  const loops = parseLoops(content);
  const item = model.items.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Feature inexistente: ${id}.`);
  if (item.error) throw new Error(item.error);
  if (item.status === 'done') throw new Error(`Feature ya completada: ${id}.`);
  if (item.status === 'claimed') {
    if (item.meta.owner !== owner) throw new Error(`Feature reclamada por ${item.meta.owner}.`);
    return { content, item, changed: false };
  }
  if (!itemEligible(item, model.items)) {
    const pending = item.meta.deps.filter((dep) => model.items.find((candidate) => candidate.id === dep)?.status !== 'done');
    throw new Error(`Dependencias pendientes: ${pending.join(', ') || 'desconocidas'}.`);
  }
  const owned = model.items.find((candidate) => candidate.status === 'claimed' && candidate.meta.owner === owner);
  if (owned) throw new Error(`WIP del owner ${owner} ocupado por ${owned.id}.`);
  if (item.meta.loop) {
    const loop = loops.get(item.meta.loop);
    if (!loop) throw new Error(`Loop inexistente: ${item.meta.loop}.`);
    const occupied = model.items.find((candidate) =>
      candidate.status === 'claimed' &&
      candidate.meta.loop === item.meta.loop
    );
    if (occupied && !loop.parallel) throw new Error(`Loop ${item.meta.loop} ocupado por ${occupied.meta.owner} en ${occupied.id}.`);
  }
  const meta = { ...item.meta, owner };
  model.lines[item.lineIndex] = replaceItemLine(item, 'claimed', meta);
  const updatedItem = { ...item, status: 'claimed', meta };
  return {
    content: `${model.lines.join('\n').replace(/\n+$/, '')}\n`,
    item: updatedItem,
    changed: true
  };
}

function commandLoop() {
  if (!fs.existsSync(roadmapPath)) {
    console.error('[Agamenón] Falta Master Roadmap.');
    process.exitCode = 1;
    return;
  }
  const action = args[1] || 'list';
  if (action !== 'list') {
    console.error('[Agamenón] Por ahora usa `loop list`; los loops se definen inline en el Master Roadmap.');
    process.exitCode = 1;
    return;
  }
  const content = fs.readFileSync(roadmapPath, 'utf8');
  const loops = parseLoops(content);
  const { items } = parseItems(content);
  if (!loops.size) {
    console.log('[Agamenón] No hay loops.');
    return;
  }
  for (const loop of loops.values()) {
    const members = items.filter((item) => item.meta.loop === loop.id);
    const counts = ['ready', 'claimed', 'done'].map((status) => members.filter((item) => item.status === status).length);
    console.log(`${loop.id} parallel=${loop.parallel} ready=${counts[0]} claimed=${counts[1]} done=${counts[2]}`);
  }
}

function commandClaim() {
  const id = option('--id');
  const owner = option('--owner', process.env.AGAMENON_OWNER);
  if (!id || !owner) {
    console.error('[Agamenón] `claim` requiere --id y --owner (o AGAMENON_OWNER).');
    process.exitCode = 1;
    return;
  }
  try {
    requireHarness('claim');
    withLock(() => {
      const content = fs.readFileSync(roadmapPath, 'utf8');
      const result = claimInContent(content, id, owner);
      resolveItemLineage(result.item);
      if (result.changed) atomicWrite(roadmapPath, result.content);
      updatePlanStatus(result.item.meta.plan, result.content);
      if (result.changed) writeClaimBaseline(id, owner);
      console.log(`[Agamenón] ${id} reclamada por ${owner}${result.changed ? '' : ' (ya pertenecía al owner)'}.`);
    });
  } catch (error) {
    console.error(`[Agamenón] Claim rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function commandSpecClaimRelease() {
  const id = option('--id');
  const owner = option('--owner', process.env.AGAMENON_OWNER);
  if (!id || !owner) {
    console.error('[Agamenón] `release` requiere --id y --owner.');
    process.exitCode = 1;
    return;
  }
  try {
    requireCanonicalCli('spec claim release');
    withLock(() => {
      const content = fs.readFileSync(roadmapPath, 'utf8');
      const model = parseItems(content);
      const item = model.items.find((candidate) => candidate.id === id);
      if (!item) throw new Error(`Feature inexistente: ${id}.`);
      if (item.status !== 'claimed') {
        console.log(`[Agamenón] ${id} no estaba reclamada.`);
        return;
      }
      if (item.meta.owner !== owner) throw new Error(`Feature pertenece a ${item.meta.owner}.`);
      const active = fs.existsSync(docsDir)
        ? fs.readdirSync(docsDir).find((name) => name.startsWith(`${id}-spec-`) && SPEC_RE.test(name))
        : null;
      if (active) throw new Error(`Existe ${active}; archívala antes de liberar el claim.`);
      model.lines[item.lineIndex] = replaceItemLine(item, 'ready', { ...item.meta, owner: null });
      const updated = `${model.lines.join('\n').replace(/\n+$/, '')}\n`;
      atomicWrite(roadmapPath, updated);
      updatePlanStatus(item.meta.plan, updated);
      console.log(`[Agamenón] ${id} liberada por ${owner}.`);
    });
  } catch (error) {
    console.error(`[Agamenón] Release rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function commandInit() {
  try {
    requireCanonicalCli('init');
  } catch (error) {
    console.error(`[Agamenón] Init rechazado: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  ensureDir(docsDir);
  ensureDir(archiveDir);
  ensureDir(logsDir);
  const setupResult = setup.setupProject(rootDir, {
    buildGraph: !hasFlag('--no-graph'),
    strict: false,
    installTools: !hasFlag('--no-tools'),
    wireGraphify: !hasFlag('--no-graphify')
  });
  const installed = installAgentRules();
  const finalizedSetup = setup.finalizeSetup(rootDir, setupResult);
  const created = hasFlag('--full') ? scaffoldFull() : [];
  console.log(`[Agamenon] Router v${VERSION} instalado: ${installed.join(', ')}.`);
  console.log(`[Agamenon] Setup ${finalizedSetup.ok ? 'PASS' : 'INCOMPLETE'}: ${finalizedSetup.checks.filter((item) => item.ok).length}/${finalizedSetup.checks.length} gates; agentes=${finalizedSetup.agents.filter((agent) => agent.ok).length}/${finalizedSetup.agents.length}.`);
  if (created.length) console.log(`[Agamenon] FULL creado: ${created.join(', ')}.`);
  if (!hasFlag('--full')) console.log('[Agamenon] Inicio ligero: sin investigación ni roadmap. Usa `init --full` si realmente los necesitas.');
  console.log('[Agamenon] Reinicia la sesión del agente para cargar las reglas.');
  if (!finalizedSetup.ok && hasFlag('--strict')) process.exitCode = 1;
}

function commandRoute() {
  const result = classifyRoute();
  if (hasFlag('--json')) {
    console.log(JSON.stringify(result));
  } else {
    console.log(`[Agamenón] ${result.lane}: ${result.reason}.`);
  }
}

function commandDoctor() {
  if (args[1] === 'enforcement') {
    const result = enforcement.inspectPolicy(rootDir);
    if (hasFlag('--json')) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(`${result.ok ? 'PASS' : 'FAIL'} enforcement: ${result.path}`);
      for (const error of result.errors) console.log(`FAIL ${error}`);
      for (const warning of result.warnings) console.log(`WARN ${warning}`);
      for (const [name, adapter] of Object.entries(result.adapters)) console.log(`${adapter.present ? 'OK' : 'WARN'} adapter ${name}`);
    }
    if (!result.ok) process.exitCode = 1;
    return;
  }
  const result = doctor();
  if (hasFlag('--json')) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const item of result.checks) {
      console.log(`${item.ok ? 'OK' : 'FAIL'} ${item.check}: ${item.detail}`);
    }
    console.log(result.note);
  }
  if (!result.ok) process.exitCode = 1;
}

function commandGuard() {
  const action = args[1] || 'pre-write';
  try {
    if (action === 'stop') {
      const result = guard.stop(rootDir);
      console.log(JSON.stringify(result, null, 2));
      if (result.decision !== 'ALLOW') process.exitCode = 1;
      return;
    }
    if (action === 'post-write') {
      const result = guard.postWrite(rootDir, inputForOutput());
      console.log(JSON.stringify(result, null, 2));
      if (result.decision === 'BLOCK') process.exitCode = 1;
      return;
    }
    if (action !== 'pre-write') throw new Error('Usa `guard pre-write --json <payload>`, `guard post-write` o `guard stop`.');
    const request = inputForOutput();
    const result = guard.preWrite(rootDir, request);
    console.log(JSON.stringify(result, null, 2));
    if (result.decision !== 'ALLOW') process.exitCode = 1;
  } catch (error) {
    console.log(JSON.stringify({
      schema: 'agamenon.guard.v1',
      decision: 'BLOCK',
      reason: error.message,
      checks: [],
      evidence: [],
      metadata: {}
    }, null, 2));
    process.exitCode = 1;
  }
}

function createOrReuseSpec(selected, owner) {
  resolveItemLineage(selected);
  const active = findActiveSpec(selected.id);
  if (active) {
    console.log(`[Agamenón] Reutilizando ${active}; owner=${owner}.`);
    return active;
  }
  const filename = `${selected.id}-spec-${slugify(selected.title)}.md`;
  const target = path.join(docsDir, filename);
  const templatePath = path.join(methodDir, '03-fase-2-micro-spec-atomica.md');
  let content = fs.readFileSync(templatePath, 'utf8');
  content = content
    .replace(/\[ID Feature XXX-YYY-ZZZ\]/g, selected.id)
    .replace(/<Acción> <Resultado> <Conector> <Objeto>/g, selected.title);
  atomicWrite(target, content);
  console.log(`[Agamenón] Micro-spec creada: docs/agamenon/${filename}; owner=${owner}; loop=${selected.meta.loop || 'standalone'}.`);
  return filename;
}

function commandNext() {
  if (!fs.existsSync(roadmapPath)) {
    console.error('[Agamenón] Falta docs/agamenon/01-roadmap-maestro.md. Usa `init --full` o DIRECT.');
    process.exitCode = 1;
    return;
  }
  const owner = option('--owner', process.env.AGAMENON_OWNER);
  const selectedId = option('--id');
  const selectedLoop = option('--loop');
  const auto = hasFlag('--auto');
  if (!validOwner(owner)) {
    console.error('[Agamenón] `next` requiere --owner estable o AGAMENON_OWNER.');
    process.exitCode = 1;
    return;
  }
  if (selectedLoop && !validLoopId(selectedLoop)) {
    console.error('[Agamenón] ID de loop inválido.');
    process.exitCode = 1;
    return;
  }
  if ([Boolean(selectedId), Boolean(selectedLoop), auto].filter(Boolean).length > 1) {
    console.error('[Agamenón] Usa sólo uno: --id, --loop o --auto.');
    process.exitCode = 1;
    return;
  }
  ensureDir(archiveDir);
  try {
    requireHarness('next');
    let selected;
    withLock(() => {
      let content = fs.readFileSync(roadmapPath, 'utf8');
      const reconciled = reconcileArchived(content);
      content = reconciled.content;
      const model = parseItems(content);
      const loops = parseLoops(content);
      if (selectedLoop && !loops.has(selectedLoop)) throw new Error(`Loop inexistente: ${selectedLoop}.`);

      const owned = model.items.find((item) => item.status === 'claimed' && item.meta.owner === owner);
      if (selectedId) {
        selected = model.items.find((item) => item.id === selectedId);
        if (!selected) throw new Error(`Feature inexistente: ${selectedId}.`);
      } else if (owned) {
        if (selectedLoop && owned.meta.loop !== selectedLoop) {
          throw new Error(`Owner ${owner} ya tiene WIP ${owned.id} fuera del loop ${selectedLoop}.`);
        }
        selected = owned;
      } else {
        let candidates = model.items.filter((item) => itemEligible(item, model.items));
        if (selectedLoop) candidates = candidates.filter((item) => item.meta.loop === selectedLoop);
        candidates = sortedCandidates(candidates);
        if (!candidates.length) throw new Error(selectedLoop ? `No hay tareas elegibles en ${selectedLoop}.` : 'No hay tareas elegibles.');
        if (!selectedLoop && !auto && candidates.length > 1) {
          console.error('[Agamenón] Selección ambigua; elige --id, --loop o --auto:');
          for (const item of candidates) {
            console.error(`  ${item.id} loop=${item.meta.loop || 'standalone'} priority=${item.meta.priority} ${item.title}`);
          }
          process.exitCode = 2;
          if (reconciled.changed) atomicWrite(roadmapPath, content);
          return;
        }
        selected = candidates[0];
      }
      if (!selected) return;
      const claimed = claimInContent(content, selected.id, owner);
      resolveItemLineage(claimed.item);
      if (claimed.changed || reconciled.changed) atomicWrite(roadmapPath, claimed.content);
      updatePlanStatus(claimed.item.meta.plan, claimed.content);
      if (claimed.changed) writeClaimBaseline(claimed.item.id, owner);
      selected = claimed.item;
    });
    if (!selected) return;

    createOrReuseSpec(selected, owner);
  } catch (error) {
    console.error(`[Agamenón] Next rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function commandPlan() {
  const action = args[1] || 'status';
  if (!fs.existsSync(roadmapPath)) {
    if (action === 'validate') {
      const harness = harnessGate('plan validate');
      const result = {
        action: 'VALIDATE',
        ok: harness.ok,
        configured: false,
        state: 'not-configured',
        errors: harness.blockers,
        plans: 0,
        investigations: 0,
        harness
      };
      console.log(hasFlag('--json') ? JSON.stringify(result, null, 2) : `[Agamenón] ${result.ok ? 'VALID (not-configured)' : 'INVALID'} ${result.errors.join(' ')}`);
      if (!result.ok) process.exitCode = 1;
      return;
    }
    console.error('[Agamenón] Falta Master Roadmap.');
    process.exitCode = 1;
    return;
  }
  try {
    if (action === 'configure') {
      requireCanonicalCli('plan configure');
      const mode = option('--mode');
      const boundary = option('--boundary', 'loop');
      const owner = option('--owner', process.env.AGAMENON_OWNER);
      if (!['hard', 'soft'].includes(mode)) throw new Error('Usa --mode hard|soft.');
      if (!['spec', 'loop'].includes(boundary)) throw new Error('Usa --boundary spec|loop.');
      if (!validOwner(owner)) throw new Error('Owner inválido o ausente.');
      withLock(() => {
        const content = fs.readFileSync(roadmapPath, 'utf8');
        const foreign = parseItems(content).items.find((item) => item.status === 'claimed' && item.meta.owner !== owner);
        if (foreign) throw new Error(`Existe claim de ${foreign.meta.owner} en ${foreign.id}; no cambies el runner durante WIP.`);
        const updated = upsertExecution(content, { mode, boundary, owner });
        if (updated !== content) atomicWrite(roadmapPath, updated);
      });
      console.log(`[Agamenón] Runner configurado: mode=${mode} boundary=${boundary} owner=${owner}.`);
      return;
    }

    const content = fs.readFileSync(roadmapPath, 'utf8');
    if (action === 'validate') {
      const planning = validatePlanning(content);
      const harness = harnessGate('plan validate');
      const harnessErrors = harness.blockers;
      const errors = [...planning.errors, ...harnessErrors];
      const result = { action: 'VALIDATE', ...planning, ok: planning.ok && harness.ok, errors, harness };
      console.log(hasFlag('--json') ? JSON.stringify(result, null, 2) : `[Agamenón] ${result.ok ? 'VALID' : 'INVALID'} ${errors.join(' ')}`);
      if (!result.ok) process.exitCode = 1;
      return;
    }
    if (action === 'apply') {
      requireHarness('plan apply');
      const featureId = option('--id');
      const owner = option('--owner', process.env.AGAMENON_OWNER);
      const packet = buildApplyPacket(content, featureId, owner);
      if (hasFlag('--json')) console.log(JSON.stringify(packet, null, 2));
      else {
        console.log(`[Agamenón] APPLY ${packet.feature.id}`);
        console.log(`Investigación: ${path.relative(rootDir, packet.investigation.path)}`);
        console.log(`Plan: ${path.relative(rootDir, packet.plan.path)} (${packet.plan.status.status})`);
        console.log(`Spec: ${path.relative(rootDir, packet.spec.path)}`);
        console.log('Implementa → Verify → memory set → archive → plan checkpoint.');
      }
      return;
    }
    const execution = parseExecution(content);
    if (execution.error || !execution.config) throw new Error(`Configura el runner con \`plan configure\`: ${execution.error}.`);
    const config = execution.config;

    if (action === 'status') {
      const harness = harnessGate('plan status');
      if (!harness.ok) {
        const result = {
          mode: config.mode,
          boundary: config.boundary,
          owner: config.owner,
          status: 'blocked',
          pointer: 'HARNESS BLOCKED',
          blocked: harness.blockers.join(' | '),
          harness
        };
        console.log(hasFlag('--json') ? JSON.stringify(result, null, 2) : `[Agamenón] BLOCKED ${result.blocked}`);
        process.exitCode = 1;
        return;
      }
      let selection = null;
      let blocked = null;
      try {
        selection = nextPlanSelection(content, config.owner);
      } catch (error) {
        blocked = error.message;
      }
      const result = {
        mode: config.mode,
        boundary: config.boundary,
        owner: config.owner,
        status: blocked ? 'blocked' : selection ? 'ready' : 'complete',
        pointer: selection ? resumePointer(selection) : 'PLAN COMPLETE',
        blocked
      };
      console.log(hasFlag('--json') ? JSON.stringify(result, null, 2) : `[Agamenón] ${result.status.toUpperCase()} ${result.pointer}${blocked ? ` — ${blocked}` : ''}`);
      if (blocked) process.exitCode = 1;
      return;
    }

    if (action === 'next') {
      requireHarness('plan next');
      let selected = null;
      withLock(() => {
        let latest = fs.readFileSync(roadmapPath, 'utf8');
        const reconciled = reconcileArchived(latest);
        latest = reconciled.content;
        const latestExecution = parseExecution(latest);
        if (latestExecution.error || !latestExecution.config) throw new Error('Configuración de runner inválida.');
        const selection = nextPlanSelection(latest, latestExecution.config.owner);
        if (!selection) {
          if (reconciled.changed) atomicWrite(roadmapPath, latest);
          return;
        }
        const claimed = claimInContent(latest, selection.item.id, latestExecution.config.owner);
        resolveItemLineage(claimed.item);
        if (claimed.changed || reconciled.changed) atomicWrite(roadmapPath, claimed.content);
        updatePlanStatus(claimed.item.meta.plan, claimed.content);
        if (claimed.changed) writeClaimBaseline(claimed.item.id, latestExecution.config.owner);
        selected = claimed.item;
      });
      if (!selected) {
        console.log('[Agamenón] PLAN_COMPLETE');
        return;
      }
      console.log(`[Agamenón] ${resumePointer({ item: selected, unit: unitForItem(fs.readFileSync(roadmapPath, 'utf8'), selected.id) })}`);
      createOrReuseSpec(selected, config.owner);
      return;
    }

    if (action === 'checkpoint') {
      requireHarness('plan checkpoint');
      const completedId = option('--id');
      if (!completedId) throw new Error('`plan checkpoint` requiere --id.');
      const model = parseItems(content);
      const completed = model.items.find((item) => item.id === completedId);
      if (!completed) throw new Error(`Feature inexistente: ${completedId}.`);
      if (completed.status !== 'done') throw new Error(`${completedId} aún no está archivada/completada.`);
      const archived = findArchived(completedId);
      if (!archived || !completed.line.includes(`archive/${archived}`)) {
        throw new Error(`${completedId} está marcada [x], pero no tiene un archivo enlazado y verificable en archive/.`);
      }
      const active = fs.existsSync(docsDir)
        ? fs.readdirSync(docsDir).find((name) => name.startsWith(`${completedId}-spec-`) && SPEC_RE.test(name))
        : null;
      if (active) throw new Error(`Aún existe spec activa: ${active}.`);
      const completedUnit = unitForItem(content, completedId);
      const nextSelection = nextPlanSelection(content, config.owner);
      if (!nextSelection) {
        const result = { action: 'PLAN_COMPLETE', pointer: 'PLAN COMPLETE', nextCommand: null };
        writeCheckpointReceipt(completedId, config.owner, result, archived);
        console.log(hasFlag('--json') ? JSON.stringify(result) : '[Agamenón] PLAN_COMPLETE');
        return;
      }
      if (completed.meta.loop && nextSelection.unit.key === completedUnit.key) {
        const recordedNext = memoryNextValue(content, completed.meta.loop);
        if (recordedNext !== nextSelection.item.id) {
          throw new Error(`Cápsula ${completed.meta.loop} debe declarar Siguiente spec: ${nextSelection.item.id}; registra ${recordedNext || 'vacío'}.`);
        }
      }
      const boundaryReached = config.boundary === 'spec' || completedUnit.key !== nextSelection.unit.key;
      const transition = boundaryReached
        ? config.mode === 'hard' ? 'CLEAR_REQUIRED' : 'SOFT_RESET'
        : 'CONTINUE';
      const pointer = resumePointer(nextSelection);
      const result = {
        action: transition,
        pointer,
        nextCommand: 'node 30_agamenon/agamenon-cli.js plan next'
      };
      writeCheckpointReceipt(completedId, config.owner, result, archived);
      if (hasFlag('--json')) {
        console.log(JSON.stringify(result));
      } else {
        console.log(`[Agamenón] ${transition}`);
        console.log(pointer);
        if (transition === 'CLEAR_REQUIRED') console.log('Detente: el usuario debe ejecutar /clear o abrir una sesión nueva.');
        if (transition === 'SOFT_RESET') console.log('Reset lógico: no afirmes borrar contexto; rehidrata sólo desde Master Roadmap, cápsula, plan y siguiente spec.');
        console.log(`Resume: ${result.nextCommand}`);
      }
      return;
    }

    throw new Error('Usa `plan configure`, `plan status`, `plan next`, `plan apply`, `plan validate` o `plan checkpoint`.');
  } catch (error) {
    console.error(`[Agamenón] Plan rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function writeCheckpointReceipt(featureId, owner, transition, archivedSpec) {
  const target = path.join(logsDir, 'plan-checkpoint-latest.json');
  const fingerprint = testRunner.diffFingerprint(rootDir);
  const receipt = {
    schema: 'agamenon.plan-checkpoint.v1',
    status: 'PASS',
    featureId,
    owner,
    action: transition.action,
    pointer: transition.pointer,
    diffHash: fingerprint.hash,
    createdAt: new Date().toISOString(),
    allowedPaths: (() => {
      const archivedPath = path.join(archiveDir, archivedSpec);
      return fs.existsSync(archivedPath) ? guard.specScope({ path: archivedPath, content: fs.readFileSync(archivedPath, 'utf8') }).allowed : [];
    })(),
    artifacts: [
      path.relative(rootDir, roadmapPath).replaceAll('\\', '/'),
      path.join('docs', 'agamenon', 'archive', archivedSpec).replaceAll('\\', '/')
    ]
  };
  ensureDir(logsDir);
  atomicWrite(target, `${JSON.stringify(receipt, null, 2)}\n`);
  return target;
}

function writeClaimBaseline(featureId, owner) {
  const target = path.join(logsDir, `claim-${featureId}.json`);
  const fingerprint = testRunner.diffFingerprint(rootDir);
  ensureDir(logsDir);
  atomicWrite(target, `${JSON.stringify({ schema: 'agamenon.claim-baseline.v1', featureId, owner, files: fingerprint.files, hash: fingerprint.hash, createdAt: new Date().toISOString() }, null, 2)}\n`);
}

function writeArchiveReceipt(featureId, owner, filename, specContent) {
  const target = path.join(logsDir, 'spec-archive-latest.json');
  const fingerprint = testRunner.diffFingerprint(rootDir);
  const scope = guard.specScope({ path: path.join(archiveDir, filename), content: specContent });
  ensureDir(logsDir);
  atomicWrite(target, `${JSON.stringify({
    schema: 'agamenon.spec-archive.v1',
    status: 'PASS',
    featureId,
    owner,
    diffHash: fingerprint.hash,
    allowedPaths: scope.allowed,
    artifacts: [path.relative(rootDir, roadmapPath).replaceAll('\\', '/'), path.join('docs', 'agamenon', 'archive', filename).replaceAll('\\', '/')],
    createdAt: new Date().toISOString()
  }, null, 2)}\n`);
}

function commandArchive() {
  const filename = args[1];
  if (!filename || path.basename(filename) !== filename || !SPEC_RE.test(filename)) {
    console.error('[Agamenón] Nombre inválido. Usa XXX-YYY-ZZZ-spec-nombre.md sin rutas.');
    process.exitCode = 1;
    return;
  }
  ensureDir(archiveDir);
  const source = path.join(docsDir, filename);
  const target = path.join(archiveDir, filename);
  const id = filename.slice(0, 11);
  const owner = option('--owner', process.env.AGAMENON_OWNER);
  try {
    requireCanonicalCli('archive');
    withLock(() => {
      const roadmap = fs.existsSync(roadmapPath) ? fs.readFileSync(roadmapPath, 'utf8') : null;
      const roadmapItem = roadmap ? parseItems(roadmap).items.find((candidate) => candidate.id === id) : null;
      if (roadmap) {
        const item = roadmapItem;
        if (item?.status === 'claimed' && !owner) throw new Error(`La spec está reclamada por ${item.meta.owner}; indica --owner.`);
        if (item?.status === 'claimed' && item.meta.owner !== owner) throw new Error(`La spec pertenece a ${item.meta.owner}.`);
        if (item) resolveItemLineage(item);
      }

      if (!fs.existsSync(source) && fs.existsSync(target)) {
        if (roadmap) {
          const completed = completeItem(roadmap, id, filename, owner || null);
          if (completed.changed) atomicWrite(roadmapPath, completed.content);
          if (roadmapItem?.meta.plan) updatePlanStatus(roadmapItem.meta.plan, completed.content);
        }
        writeArchiveReceipt(id, owner || roadmapItem?.meta.owner || null, filename, fs.readFileSync(target, 'utf8'));
        console.log(`[Agamenón] Ya estaba archivada: docs/agamenon/archive/${filename}`);
        return;
      }
      if (!fs.existsSync(source)) throw new Error(`No existe docs/agamenon/${filename}.`);
      if (fs.existsSync(target)) throw new Error(`Conflicto: ya existe archive/${filename}; no se sobrescribió.`);

      const sourceContent = fs.readFileSync(source, 'utf8');
      fs.renameSync(source, target);
      if (roadmap) {
        const completed = completeItem(roadmap, id, filename, owner || null);
        if (completed.changed) atomicWrite(roadmapPath, completed.content);
        if (roadmapItem?.meta.plan) updatePlanStatus(roadmapItem.meta.plan, completed.content);
      }
      writeArchiveReceipt(id, owner || roadmapItem?.meta.owner || null, filename, sourceContent);
      console.log(`[Agamenón] Archivada: docs/agamenon/archive/${filename}`);
    });
  } catch (error) {
    console.error(`[Agamenón] Archive rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function tail(value, limit) {
  return String(value || '').split(/\r?\n/).slice(-limit).join('\n').trim();
}

function commandFilter() {
  const shellCommand = args[1];
  if (!shellCommand) {
    console.error('[Agamenón] Proporciona un comando entre comillas.');
    process.exitCode = 1;
    return;
  }
  const result = spawnSync(shellCommand, {
    cwd: rootDir,
    encoding: 'utf8',
    shell: true,
    maxBuffer: 10 * 1024 * 1024
  });
  if (result.error) {
    console.error(`[Agamenón] No se pudo ejecutar Verify: ${result.error.message}`);
    process.exitCode = 1;
    return;
  }
  const output = result.status === 0
    ? tail(result.stdout, 25)
    : tail(`${result.stdout || ''}\n${result.stderr || ''}`, 40);
  if (output) console.log(output);
  console.log(`[Agamenón] Verify ${result.status === 0 ? 'VERDE' : 'FALLÓ'} (exit ${result.status}).`);
  if (result.status !== 0) process.exitCode = result.status || 1;
}

function inputForOutput() {
  const stdin = hasFlag('--stdin') ? fs.readFileSync(0, 'utf8') : undefined;
  return output.parseInput({
    json: option('--json'),
    file: option('--file'),
    stdin
  });
}

function commandOutput() {
  const action = args[1] || 'policy';
  try {
    if (action === 'policy') {
      const policy = output.readPolicy(rootDir);
      console.log(hasFlag('--json') ? JSON.stringify(policy, null, 2) : `Agamenon output: profile=${policy.profile} maxWords=${policy.maxWords} maxLines=${policy.maxLines}`);
      return;
    }
    if (action === 'lint') {
      const file = option('--file');
      if (!file) throw new Error('`output lint` requiere --file.');
      const target = path.resolve(rootDir, file);
      const content = fs.readFileSync(target, 'utf8');
      let result;
      if (/\.json$/iu.test(target)) {
        const parsed = JSON.parse(content);
        const policy = output.readPolicy(rootDir);
        result = parsed.schema === output.ARTIFACT_SCHEMA
          ? output.validateArtifact(parsed, policy)
          : output.validateEnvelope(parsed, policy);
      } else result = output.lintMarkdown(content, output.readPolicy(rootDir));
      console.log(hasFlag('--json') ? JSON.stringify(result, null, 2) : `${result.ok ? 'PASS' : 'FAIL'} output lint${result.errors.length ? `: ${result.errors.join('; ')}` : ''}`);
      if (!result.ok) process.exitCode = 1;
      return;
    }
    if (action === 'render') {
      const payload = inputForOutput();
      const policy = output.readPolicy(rootDir);
      const profile = option('--profile', policy.profile);
      const styleProfile = option('--style-profile', policy.styleProfile);
      console.log(output.renderOutput(payload, policy, { profile, styleProfile, details: hasFlag('--details') }));
      return;
    }
    if (action === 'prompt') {
      const policy = output.readPolicy(rootDir);
      const styleProfile = option('--style-profile', policy.styleProfile);
      const prompt = output.styleInstruction(policy, styleProfile);
      console.log(hasFlag('--json') ? JSON.stringify({ styleProfile, prompt }, null, 2) : prompt);
      return;
    }
    if (action === 'artifact') {
      const payload = inputForOutput();
      const policy = output.readPolicy(rootDir);
      const artifact = output.createArtifact(payload, {
        operation: option('--operation', 'manual'),
        kind: option('--kind', 'answer'),
        mode: option('--mode', 'compact'),
        styleProfile: option('--style-profile', policy.styleProfile),
        diffHash: option('--diff-hash'),
        requestId: option('--request-id'),
        producer: { name: 'agamenon-cli', version: VERSION }
      });
      const validation = output.validateArtifact(artifact, policy);
      if (!validation.ok) throw new Error(validation.errors.join('; '));
      const filename = option('--out');
      const artifactFile = filename ? output.writeArtifact(rootDir, artifact, filename) : null;
      const result = { ...artifact, ...(artifactFile ? { artifactFile: path.relative(rootDir, artifactFile).replaceAll('\\', '/') } : {}) };
      console.log(hasFlag('--json') || artifactFile ? JSON.stringify(result, null, 2) : output.renderOutput(artifact, policy, { styleProfile: artifact.style_profile }));
      return;
    }
    throw new Error('Usa `output policy`, `output prompt`, `output lint --file <reporte>`, `output render --file <reporte>` o `output artifact --file <reporte>`.');
  } catch (error) {
    console.error(`[Agamenon] Output rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function commandSetup() {
  const action = args[1] || 'doctor';
  try {
    const contextAction = args[2] || 'audit';
    const diagnostic = action === 'doctor' || action === 'audit'
      || (action === 'context' && ['audit', 'plan'].includes(contextAction))
      || (action === 'migrate' && !hasFlag('--apply'));
    if (!diagnostic) requireCanonicalCli(`setup ${action}`);
    if (action === 'context') {
      if (contextAction === 'audit' || contextAction === 'plan') {
        const result = setup.context.auditContext(rootDir);
        if (hasFlag('--json')) console.log(JSON.stringify(result, null, 2));
        else {
          console.log(`${result.ok ? 'PASS' : 'FAIL'} context audit`);
          for (const error of result.errors) console.log(`FAIL ${error.code}: ${error.message}`);
          for (const warning of result.warnings.slice(0, 12)) console.log(`WARN ${warning.code}: ${warning.message}`);
          if (result.nextActions.length) console.log(`Next: ${result.nextActions.join(' → ')}`);
        }
        if (!result.ok) process.exitCode = 1;
        return;
      }
      if (contextAction === 'apply') {
        const artifacts = setup.context.ensureContextArtifacts(rootDir);
        const installed = installAgentRules();
        const agents = setup.migrateAgents(rootDir);
        const result = { ...artifacts, installed, agents, audit: setup.context.auditContext(rootDir) };
        if (hasFlag('--json')) console.log(JSON.stringify(result, null, 2));
        else console.log(`${result.audit.ok ? 'PASS' : 'INCOMPLETE'} context apply: ${result.policy}, ${result.map}`);
        if (!result.audit.ok) process.exitCode = 1;
        return;
      }
      throw new Error('Usa `setup context audit|plan|apply [--json]`.');
    }
    if (action === 'init') {
      const result = setup.setupProject(rootDir, {
        buildGraph: !hasFlag('--no-graph'),
        strict: false,
        installTools: !hasFlag('--no-tools'),
        wireGraphify: !hasFlag('--no-graphify')
      });
      installAgentRules();
      const finalized = setup.finalizeSetup(rootDir, result);
      finalized.cli = cliProvenance();
      console.log(hasFlag('--json') ? JSON.stringify(finalized, null, 2) : `[Agamenon] Setup ${finalized.ok ? 'PASS' : 'INCOMPLETE'}: ${finalized.checks.filter((item) => item.ok).length}/${finalized.checks.length} gates; agentes=${finalized.agents.filter((agent) => agent.ok).length}/${finalized.agents.length}.`);
      if (!finalized.ok && hasFlag('--strict')) process.exitCode = 1;
      return;
    }
    if (action === 'audit') {
      const base = setup.auditProject(rootDir);
      const cli = cliProvenance();
      const result = {
        ...base,
        ok: base.ok && cli.ok,
        cli,
        nextActions: [...base.nextActions, ...(cli.ok ? [] : [cli.nextAction])]
      };
      if (hasFlag('--json')) console.log(JSON.stringify(result, null, 2));
      else {
        console.log(`${result.ok ? 'PASS' : 'FAIL'} setup audit`);
        for (const agent of result.agents) console.log(`${agent.ok ? 'OK' : 'FAIL'} ${agent.file}: router=${agent.router} profile=${agent.profile} context=${agent.context}`);
        console.log(`${result.context.ok ? 'OK' : 'FAIL'} context: ${result.context.errors.length} error(s), ${result.context.warnings.length} warning(s)`);
        console.log(`${result.legacy.ok ? 'OK' : 'FAIL'} legacy topology: ${result.legacy.operations.length} operation(s), ${result.legacy.unresolved.length} unresolved, ${result.legacy.conflicts.length} conflict(s)`);
        if (result.nextActions.length) console.log(`Next: ${result.nextActions.join(' → ')}`);
      }
      if (!result.ok) process.exitCode = 1;
      return;
    }
    if (action === 'migrate') {
      const wantsAgents = hasFlag('--agents');
      const wantsLegacy = hasFlag('--legacy');
      if (wantsAgents === wantsLegacy) throw new Error('Usa exactamente una modalidad: --agents o --legacy.');
      if (wantsAgents) {
        const result = hasFlag('--apply') ? setup.migrateAgents(rootDir) : {
          schema: 'agamenon.agent-migration.v1',
          apply: false,
          files: AGENT_FILES.filter((name) => fs.existsSync(path.join(rootDir, name))),
          nextAction: 'Revisar y ejecutar `setup migrate --agents --apply`.'
        };
        console.log(hasFlag('--json') ? JSON.stringify(result, null, 2) : `${result.apply === false ? 'PLAN' : 'APPLIED'} agent migration: ${(result.files || []).join(', ')}`);
        return;
      }
      const plan = setup.migration.planLegacyMigration(rootDir);
      const result = hasFlag('--apply') ? setup.migration.applyLegacyMigration(rootDir, plan) : { ...plan, apply: false };
      console.log(hasFlag('--json') ? JSON.stringify(result, null, 2) : `${hasFlag('--apply') ? 'APPLIED' : 'PLAN'} legacy migration: ${result.operations.length} operation(s).`);
      if (!result.ok) process.exitCode = 1;
      return;
    }
    if (action === 'doctor') {
      const base = setup.inspectProject(rootDir);
      const cli = cliProvenance();
      const result = {
        ...base,
        ok: base.ok && cli.ok,
        cli,
        checks: [...base.checks, { check: 'CLI canónica', ok: cli.ok, detail: cli.detail }]
      };
      console.log(hasFlag('--json') ? JSON.stringify(result, null, 2) : result.checks.map((item) => `${item.ok ? 'OK' : 'FAIL'} ${item.check}: ${item.detail}`).join('\n'));
      if (!result.ok) process.exitCode = 1;
      return;
    }
    throw new Error('Usa `setup init [--strict]`, `setup context audit|apply`, `setup audit`, `setup migrate --agents|--legacy [--apply]` o `setup doctor [--json]`.');
  } catch (error) {
    console.error(`[Agamenon] Setup rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function showEnvelope(envelope, asJson = false, details = false) {
  const policy = output.readPolicy(rootDir);
  const validation = output.validateEnvelope(envelope, policy);
  if (!validation.ok) throw new Error(`Resultado inválido: ${validation.errors.join('; ')}`);
  if (asJson) console.log(JSON.stringify(validation.value, null, 2));
  else console.log(output.renderExecutive(validation.value, policy, { profile: 'executive', details }));
}

function commandTestSuites() {
  const action = args[2] || 'list';
  try {
    if (action === 'init') {
      const result = testRunner.ensureSuiteRegistry(rootDir);
      showEnvelope(testRunner.suiteInitEnvelope(result), hasFlag('--json-out'), hasFlag('--details'));
      return;
    }
    if (action === 'list' || action === 'validate') {
      const result = testRunner.readSuiteRegistry(rootDir);
      showEnvelope(testRunner.suiteListEnvelope(result), hasFlag('--json-out'), hasFlag('--details'));
      if (!result.ok) process.exitCode = 1;
      return;
    }
    throw new Error('Usa `test suites init`, `test suites list` o `test suites validate`.');
  } catch (error) {
    console.error(`[Agamenon] Test suites rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function testSelector() {
  const suite = option('--suite');
  const domain = option('--domain', option('--business'));
  const level = option('--level');
  const impact = hasFlag('--impact');
  if (impact && (suite || domain || level)) throw new Error('Usa --impact o un selector explícito (--suite/--domain/--level), no ambos.');
  return { suite, domain, level, impact };
}

function commandTest() {
  const action = args[1] || 'run';
  try {
    if (action === 'suites') {
      commandTestSuites();
      return;
    }
    if (action === 'diagnose') {
      const diagnosis = testRunner.diagnose(rootDir);
      const envelope = testRunner.diagnoseEnvelope(diagnosis);
      showEnvelope(envelope, hasFlag('--json-out'), hasFlag('--details'));
      if (envelope.status !== 'PASS') process.exitCode = 1;
      return;
    }
    if (action === 'design') {
      const payload = inputForOutput();
      const result = testRunner.writeTestDesign(rootDir, payload);
      showEnvelope(testRunner.designEnvelope(result), hasFlag('--json-out'), hasFlag('--details'));
      return;
    }
    if (action === 'plan') {
      const plan = testRunner.selectTestPlan(rootDir, option('--profile'), testSelector());
      showEnvelope(testRunner.testPlanEnvelope(plan, rootDir), hasFlag('--json-out'), hasFlag('--details'));
      return;
    }
    if (action !== 'run') throw new Error('Usa `test diagnose`, `test design --json <matriz>`, `test suites init|list|validate`, `test plan [--suite <id>|--domain <dominio>|--impact]` o `test run [--cmd "<comando>"] [--suite <id>|--domain <dominio>|--impact] [--profile fast|balanced|full]`.');
    const commandLine = option('--cmd');
    const selector = testSelector();
    if (commandLine && (selector.suite || selector.domain || selector.level || selector.impact)) throw new Error('Usa --cmd o un selector de suites, no ambos.');
    const profile = option('--profile', commandLine ? 'balanced' : null);
    const result = testRunner.runTest(rootDir, commandLine, profile, selector);
    showEnvelope(result.envelope, hasFlag('--json-out'), hasFlag('--details'));
    if (result.exitCode !== 0) process.exitCode = result.exitCode;
  } catch (error) {
    console.error(`[Agamenon] Test rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function commandImprove() {
  const action = args[1] || 'scan';
  try {
    if (action === 'scan') {
      const gate = harnessGate('improve scan');
      const result = improveModule.scan(rootDir, gate);
      showEnvelope(result.envelope, hasFlag('--json-out'), hasFlag('--details'));
      if (!gate.ok) process.exitCode = 1;
      return;
    }
    if (action === 'feedback') {
      const input = inputForOutput();
      const gate = harnessGate('improve feedback');
      const result = improveModule.recordFeedback(rootDir, { ...input, harness: gate });
      const blocked = !gate.ok;
      const envelope = {
        schema: output.SCHEMA,
        status: blocked ? 'BLOCKED' : 'PASS',
        decision: blocked
          ? 'El feedback quedó registrado como bloqueo; no autoriza continuar el trabajo.'
          : 'El feedback reproducible quedó registrado.',
        recommendation: blocked
          ? 'Reparar el arnés global y repetir el preflight antes de abrir, reclamar o aplicar una spec.'
          : result.feedback.scope === 'core' ? 'Evaluar un cambio al núcleo mediante una spec.' : 'Corregir primero la instancia y conservar este registro.',
        benefits: ['Conserva el caso y su evidencia.', 'Evita convertir una intuición en una regla global.'],
        risks: blocked ? [{ description: gate.blockers[0], mitigation: 'Resolver todos los checks fallidos y repetir con la misma CLI.' }] : [],
        technical_required: false,
        technical_basis: [],
        next_action: blocked
          ? gate.nextAction
          : result.feedback.scope === 'core' ? 'Abrir una mejora del núcleo con owner y criterios de aceptación.' : 'Aplicar la corrección local y volver a probar.',
        evidence: [{ path: path.relative(rootDir, result.target), label: 'feedback registrado' }],
        artifacts: [path.relative(rootDir, result.target)],
        metadata: { feedback: result.feedback, harness: gate }
      };
      showEnvelope(envelope, hasFlag('--json-out'), hasFlag('--details'));
      if (blocked) process.exitCode = 1;
      return;
    }
    throw new Error('Usa `improve scan` o `improve feedback --json <payload>`.');
  } catch (error) {
    console.error(`[Agamenon] Improve rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function commandUi() {
  const action = args[1] || 'help';
  try {
    if (action === 'init') {
      const target = path.resolve(rootDir, option('--out', 'docs/ui-system.json'));
      const intentTarget = path.resolve(rootDir, option('--intent', 'docs/ui-intent.html'));
      const reviewTarget = path.resolve(rootDir, option('--review-board', 'docs/ui-review-board.html'));
      const overwrite = hasFlag('--force');
      if (!overwrite && fs.existsSync(target)) throw new Error(`El archivo ya existe: ${target}. Usa --force para reemplazarlo.`);
      if (!overwrite && fs.existsSync(intentTarget)) throw new Error(`El archivo ya existe: ${intentTarget}. Usa --force para reemplazarlo.`);
      if (!overwrite && fs.existsSync(reviewTarget)) throw new Error(`El archivo ya existe: ${reviewTarget}. Usa --force para reemplazarlo.`);
      const template = uiModule.createTemplate();
      template.intentDocument.path = relativePath(intentTarget);
      template.reviewBoard.path = relativePath(reviewTarget);
      uiModule.writeJson(target, template, { overwrite });
      uiModule.writeText(intentTarget, uiModule.createIntentTemplate(), { overwrite });
      uiModule.writeText(reviewTarget, uiModule.createReviewBoardTemplate(), { overwrite });
      const file = relativePath(target);
      const intentFile = relativePath(intentTarget);
      const reviewFile = relativePath(reviewTarget);
      const envelope = uiModule.envelope(
        'PASS',
        'El contrato UI, el brief HTML y el showroom de revisión fueron creados.',
        'Completar y aprobar la intención macro y después revisar/aprobar el showroom por familia o ruta antes de migrar páginas.',
        'Editar el brief y el showroom; sólo después registrar rutas con `review.itemId` aprobado y ejecutar `agamenon ui audit --file <manifest>`.',
        ['Separa la filosofía del cliente de templates, primitivas y componentes.', 'Hace visible la decisión visual antes de cualquier cambio masivo.', 'Conserva el flujo de ruta por ruta y la evidencia reproducible.'],
        [],
        { action: 'init', file, intentDocument: intentFile, reviewBoard: reviewFile },
        [{ path: file, label: 'Manifiesto UI' }, { path: intentFile, label: 'Brief HTML de intención' }, { path: reviewFile, label: 'Showroom de revisión visual' }]
      );
      showEnvelope(envelope, hasFlag('--json-out'), hasFlag('--details'));
      return;
    }
    if (action === 'audit') {
      const target = path.resolve(rootDir, option('--file', 'docs/ui-system.json'));
      const result = uiModule.auditFile(target, rootDir);
      const envelope = uiModule.auditEnvelope(result, relativePath(target));
      showEnvelope(envelope, hasFlag('--json-out'), hasFlag('--details'));
      if (!result.ok || result.metrics.expectedCells === 0) process.exitCode = 1;
      return;
    }
    if (action === 'create') {
      const manifestFile = option('--file', 'docs/ui-system.json');
      const routeId = option('--route');
      if (!routeId) throw new Error('`ui create` requiere --route <route>.');
      const manifestPath = path.resolve(rootDir, manifestFile);
      const operation = option('--mode', option('--operation', 'create'));
      if (!['create', 'refactor'].includes(operation)) throw new Error('`ui create --mode` debe ser create o refactor.');
      const result = uiModule.creationPlanFile(manifestPath, routeId, rootDir, { operation });
      const harness = result.decision === 'SCREEN_READY' ? harnessGate(`ui create ${routeId}`) : null;
      const envelope = uiModule.createEnvelope(result, relativePath(manifestPath));
      if (harness && !harness.ok) {
        envelope.status = 'BLOCKED';
        envelope.decision = 'HARNESS_REQUIRED';
        envelope.recommendation = 'Reparar el arnés global antes de modificar la pantalla, aunque la ruta UI ya tenga autoridad y capacidad reusable.';
        envelope.next_action = harness.nextAction;
        envelope.risks = harness.blockers.slice(0, 3).map((description) => ({ description, mitigation: harness.nextAction }));
        envelope.metadata = { ...envelope.metadata, harness };
      }
      showEnvelope(envelope, hasFlag('--json-out'), hasFlag('--details'));
      if (result.decision !== 'SCREEN_READY' || (harness && !harness.ok)) process.exitCode = 1;
      return;
    }
    if (action === 'showroom') {
      const manifestFile = option('--file', 'docs/ui-system.json');
      const manifestPath = path.resolve(rootDir, manifestFile);
      const result = uiModule.showroomFile(manifestPath, rootDir);
      const envelope = uiModule.showroomEnvelope(result, relativePath(manifestPath));
      showEnvelope(envelope, hasFlag('--json-out'), hasFlag('--details'));
      if (result.status !== 'PASS') process.exitCode = 1;
      return;
    }
    if (action === 'visual-review') {
      const reviewFile = option('--file');
      if (!reviewFile) throw new Error('`ui visual-review` requiere --file <artefacto>.');
      const reviewPath = path.resolve(rootDir, reviewFile);
      const result = uiModule.validateVisualReviewFile(reviewPath);
      const envelope = uiModule.visualReviewEnvelope(result, relativePath(reviewPath));
      showEnvelope(envelope, hasFlag('--json-out'), hasFlag('--details'));
      if (!result.ok) process.exitCode = 1;
      return;
    }
    if (action === 'verify') {
      const manifestFile = option('--file');
      if (!manifestFile) throw new Error('`ui verify` requiere --file <manifest>.');
      const manifestPath = path.resolve(rootDir, manifestFile);
      const manifest = uiModule.readJson(manifestPath);
      const evidenceDir = path.resolve(rootDir, option('--evidence-dir', manifest.verification?.evidenceDir || 'docs/ui/evidence'));
      const result = uiModule.verifyManifest(manifest, evidenceDir, { rootDir });
      const reportPath = path.resolve(rootDir, option('--out', 'docs/agamenon/logs/ui-verify-latest.json'));
      uiModule.writeJson(reportPath, result, { overwrite: true });
      const envelope = uiModule.verifyEnvelope(result, relativePath(reportPath));
      showEnvelope(envelope, hasFlag('--json-out'), hasFlag('--details'));
      if (result.status !== 'PASS') process.exitCode = 1;
      return;
    }
    if (action === 'improve') {
      const reportFile = option('--file');
      if (!reportFile) throw new Error('`ui improve` requiere --file <reporte>.');
      const reportPath = path.resolve(rootDir, reportFile);
      const result = uiModule.improveReport(uiModule.readJson(reportPath));
      const envelope = uiModule.improveEnvelope(result, relativePath(reportPath));
      showEnvelope(envelope, hasFlag('--json-out'), hasFlag('--details'));
      if (!result.ok) process.exitCode = 1;
      return;
    }
    throw new Error('Usa `ui init`, `ui audit --file <manifest>`, `ui showroom --file <manifest>`, `ui visual-review --file <artefacto>`, `ui create --file <manifest> --route <route> [--mode create|refactor]`, `ui verify --file <manifest> [--evidence-dir <dir>]` o `ui improve --file <reporte>`.');
  } catch (error) {
    console.error(`[Agamenón] UI rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function commandSpec() {
  const action = args[1] || 'doctor';
  if (action === 'claim' && args[2] === 'release') {
    commandSpecClaimRelease();
    return;
  }
  if (action === 'next') {
    commandNext();
    return;
  }
  if (action === 'apply' || action === 'validate' || action === 'status' || action === 'configure' || action === 'checkpoint') {
    commandPlan();
    return;
  }
  if (action === 'doctor') {
    const configured = fs.existsSync(roadmapPath);
    const planning = configured
      ? validatePlanning(fs.readFileSync(roadmapPath, 'utf8'))
      : { ok: true, errors: [] };
    const harness = harnessGate('spec doctor');
    const errors = [...planning.errors, ...harness.blockers];
    const clean = planning.ok && harness.ok;
    const envelope = {
      schema: output.SCHEMA,
      status: !configured && clean ? 'NOT_RUN' : clean ? 'PASS' : 'FAIL',
      decision: !clean
        ? 'El arnés global o la estructura de especificación tienen bloqueos; no se puede avanzar.'
        : !configured
          ? 'No hay planificación configurada; no se evaluaron specs.'
          : 'La estructura de especificación y el arnés son consistentes.',
      recommendation: !clean
        ? 'Corregir todos los bloqueos del arnés y el linaje Investigación→Plan→Spec antes de implementar.'
        : !configured
          ? 'Si el trabajo requiere planificación, ejecutar `init --full` y volver a auditar.'
          : 'Continuar con la siguiente spec elegible.',
      benefits: ['Reduce trabajo fuera de alcance.', 'Mantiene contexto y ownership verificables.'],
      risks: errors.slice(0, 3).map((item) => ({ description: item, mitigation: 'Ejecutar spec doctor después de corregir.' })),
      technical_required: false,
      technical_basis: [],
      next_action: !clean
        ? harness.nextAction || 'Reparar los artefactos señalados.'
        : !configured
          ? 'Continuar con bootstrap o ejecutar `init --full` cuando se necesite un plan.'
          : 'Seleccionar una spec con `spec next`.',
      evidence: configured
        ? [{ path: path.relative(rootDir, roadmapPath), label: 'Master Roadmap' }]
        : [{ path: path.relative(rootDir, path.join(rootDir, '.agamenon', 'context-map.json')), label: 'Contexto canónico; Master Roadmap no configurado' }],
      artifacts: [],
      metadata: { ...planning, errors, harness }
    };
    showEnvelope(envelope, hasFlag('--json-out'), hasFlag('--details'));
    if (!planning.ok || !harness.ok) process.exitCode = 1;
    return;
  }
  console.error('[Agamenon] Spec desconocida. Usa spec doctor, spec next, spec apply o spec claim release.');
  process.exitCode = 1;
}

function commandRelease() {
  const action = args[1] || 'check';
  try {
    if (hasFlag('--id')) {
      commandSpecClaimRelease();
      return;
    }
    if (action === 'check') {
      const testResult = option('--cmd') ? testRunner.runTest(rootDir, option('--cmd'), option('--profile', 'balanced')) : null;
      const result = releaseModule.check(rootDir, doctor(), testResult);
      showEnvelope(result.envelope, hasFlag('--json-out'), hasFlag('--details'));
      if (result.envelope.status !== 'PASS') process.exitCode = 1;
      return;
    }
    if (action === 'publish') throw new Error('La publicación requiere autorización explícita y un adaptador de destino; release no publica implícitamente.');
    throw new Error('Usa `release check [--cmd "<suite>"]` o solicita un adaptador de publicación autorizado.');
  } catch (error) {
    console.error(`[Agamenon] Release rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}

function printHelp() {
  console.log(`Agamenon CLI v${VERSION}

  init [--full]     Instala/actualiza reglas, perfil, salida ejecutiva e índice; --full añade plantillas de planificación.
  setup init        Configura RTK, Graphify, integración de proyecto, política y grafo inicial.
  setup context     Audita o aplica la filosofía de contexto y el mapa canónico: audit|plan|apply.
  setup audit       Audita agentes, herramientas y topología sin escribir.
  setup migrate     Migra agentes o documentos legacy; requiere --apply para escribir.
  setup doctor      Comprueba el arnés de instalación.
  output policy     Muestra la política determinista de comunicación.
  output lint       Valida un JSON result.v1/output.v2 o Markdown renderizado: --file <reporte>.
  output render     Renderiza salida según perfil: --file|--json|--stdin [--style-profile <id>].
  output prompt     Materializa la instrucción del perfil para un adaptador: [--style-profile <id>].
  output artifact   Envuelve un result.v1 en output.v2: --file|--json|--stdin [--out <nombre>].
  spec doctor       Valida el linaje Investigación→Plan→Spec.
  spec next         Alias de selección de la siguiente spec.
  spec claim release Libera un claim sin ocupar el módulo release.
  test diagnose     Diagnostica scripts, frameworks, archivos y brechas de confianza.
  test design       Valida y guarda una matriz técnica, de negocio y de usuario: --json|--file|--stdin.
  test suites init   Crea el registro de suites por nivel e impacto.
  test suites list   Lista la jerarquía y dependencias declaradas.
  test suites validate Valida archivos, outcomes, comandos y dependencias.
  test plan         Selecciona por perfil o alcance: --suite <id>|--domain <dominio>|--level <nivel>|--impact.
  test run          Ejecuta el plan o una suite: [--cmd "<comando>"] [--suite <id>|--domain <dominio>|--impact] [--profile fast|balanced|full].
  ui init            Crea contrato, brief HTML de intención y showroom visual: --out <manifest> [--intent <html>] [--review-board <html>] [--force].
  ui audit           Valida brief, showroom, capas, políticas, rutas, estados y viewports: --file <manifest>.
  ui showroom        Audita la revisión/aprobación visual humana por ruta o familia antes de migrar: --file <manifest>.
  ui visual-review   Valida composición, calidad perceptual y flujo: --file <artefacto>.
  ui create          Ejecuta el gate de intención → showroom → audit → classify → authority → quality contract; una ruta por vez: --file <manifest> --route <route> [--mode create|refactor].
  ui verify          Valida brief, showroom y evidencia route × viewport × state × fixture: --file <manifest> [--evidence-dir <dir>] [--out <reporte>].
  ui improve         Clasifica brechas de layout, flujo, fundamentos, runtime y gobernanza: --file <reporte>.
  improve scan      Busca señales reproducibles sin modificar el código.
  improve feedback  Registra feedback.v1 de una instancia o del núcleo.
  release check     Evalúa gates locales y el recibo fresco; no publica por sí solo.
  doctor [--json]   Comprueba triggers, linaje Investigación→Plan→Spec, claims y WIP.
  doctor enforcement Comprueba la política kernel y sus adaptadores: [--json].
  guard pre-write  Autoriza o bloquea una escritura: --json <payload> o --stdin.
  guard post-write Registra la invalidación de evidencia después de una escritura.
  guard stop       Bloquea el cierre si falta un recibo PASS fresco ligado al diff.
  route [opciones]  Clasifica NONE/DIRECT/MICRO/FULL.
    --kind code|question|review|diagnose|project
    --files N --risk low|high --uncertainty low|high --cross-cutting
    --override off|direct|micro|full
  loop list         Lista loops inline y sus estados.
  memory show       Lee sólo la cápsula global o añade --loop <id>.
  memory set        Reemplaza la cápsula; acepta --json, --file, --stdin o:
    [--loop id] --goal --next --verify --produced --decision --risk-item --file-item --avoid
  memory clear      Restablece una cápsula vacía sin borrar el Master Roadmap.
  claim             Reserva sin crear spec: --id <feature> --owner <agente>.
  spec claim release Libera un claim sin spec activa: --id <feature> --owner <agente>.
  next              Reclama y crea/reutiliza una micro-spec; requiere --owner.
    --id <feature> | --loop <id> | --auto
  plan configure    Configura runner secuencial:
    --mode hard|soft --boundary spec|loop --owner <agente>
  plan status       Muestra el próximo puntero o bloqueo.
  plan next         Reclama la siguiente spec respetando unidades del plan.
  plan apply        Emite el paquete determinista de contexto para implementar una spec:
    --id <feature> --owner <agente> [--json]
  plan validate     Valida el linaje y los artefactos sin requerir runner.
  plan checkpoint   Tras archivar: --id <feature>; devuelve
    CONTINUE, CLEAR_REQUIRED, SOFT_RESET o PLAN_COMPLETE.
  filter "<cmd>"    Ejecuta Verify y muestra sólo la cola útil.
  archive <spec>    Archiva de forma repetible; usa --owner si está reclamada.
`);
}

switch (command) {
  case 'init': commandInit(); break;
  case 'setup': commandSetup(); break;
  case 'output': commandOutput(); break;
  case 'spec': commandSpec(); break;
  case 'test': commandTest(); break;
  case 'ui': commandUi(); break;
  case 'improve': commandImprove(); break;
  case 'release': commandRelease(); break;
  case 'doctor': commandDoctor(); break;
  case 'guard': commandGuard(); break;
  case 'route': commandRoute(); break;
  case 'loop': commandLoop(); break;
  case 'memory': commandMemory(); break;
  case 'claim': commandClaim(); break;
  case 'next': commandNext(); break;
  case 'plan': commandPlan(); break;
  case 'filter': commandFilter(); break;
  case 'archive': commandArchive(); break;
  case '--version':
  case '-v': console.log(VERSION); break;
  default: printHelp();
}
