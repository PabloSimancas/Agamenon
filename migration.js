'use strict';

const fs = require('node:fs');
const path = require('node:path');

const LEGACY_DIRS = ['research', 'plans', 'specs', 'archive/specs'];

function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 80) || 'migrated';
}

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const result = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...listFiles(absolute));
    else if (entry.isFile()) result.push(absolute);
  }
  return result;
}

function canonicalOperation(docsDir, filePath) {
  const relative = path.relative(docsDir, filePath).split(path.sep).join('/');
  const filename = path.basename(filePath);
  let match = filename.match(/^AGM-RSH-(\d{3})-(\d{3})-(.+)\.md$/iu);
  if (relative.startsWith('research/') && match) {
    return {
      source: relative,
      destination: `${match[1]}-investigacion-${slugify(match[3])}.md`,
      kind: 'investigation',
      investigation: match[1],
      title: match[3].replace(/-/gu, ' ')
    };
  }

  match = filename.match(/^AGM-PLAN-(\d{3})-(\d{3})-(.+)\.md$/iu);
  if (relative.startsWith('plans/') && match) {
    return {
      source: relative,
      destination: `${match[1]}-${match[2]}-plan-${slugify(match[3])}.md`,
      kind: 'plan',
      investigation: match[1],
      plan: `${match[1]}-${match[2]}`,
      title: match[3].replace(/-/gu, ' ')
    };
  }

  match = filename.match(/^AGM-SPEC-(\d{3})-(\d{3})-(\d{3})-(.+)\.md$/iu);
  if (relative.startsWith('archive/specs/') && match) {
    return {
      source: relative,
      destination: `archive/${match[1]}-${match[2]}-${match[3]}-spec-${slugify(match[4])}.md`,
      kind: 'spec-archive',
      investigation: match[1],
      plan: `${match[1]}-${match[2]}`,
      feature: `${match[1]}-${match[2]}-${match[3]}`,
      title: match[4].replace(/-/gu, ' ')
    };
  }

  return null;
}

function planLegacyMigration(rootDir) {
  const docsDir = path.join(rootDir, 'docs', 'agamenon');
  const operations = [];
  const unresolved = [];
  const legacyPaths = [];

  for (const directory of LEGACY_DIRS) {
    const legacyRoot = path.join(docsDir, directory);
    if (!fs.existsSync(legacyRoot)) continue;
    legacyPaths.push(path.relative(rootDir, legacyRoot).split(path.sep).join('/'));
    for (const filePath of listFiles(legacyRoot)) {
      const operation = canonicalOperation(docsDir, filePath);
      if (operation) operations.push(operation);
      else unresolved.push(path.relative(rootDir, filePath).split(path.sep).join('/'));
    }
  }

  const oldRoadmap = path.join(docsDir, 'AGM-PLAN-000-000-master-roadmap.md');
  if (fs.existsSync(oldRoadmap)) {
    operations.push({
      source: 'AGM-PLAN-000-000-master-roadmap.md',
      destination: '01-roadmap-maestro.md',
      kind: 'roadmap',
      title: 'Master Roadmap'
    });
  }

  const conflicts = operations
    .filter((operation) => fs.existsSync(path.join(docsDir, operation.destination)))
    .map((operation) => ({ source: operation.source, destination: operation.destination }));
  return {
    schema: 'agamenon.migration.v1',
    root: rootDir,
    ok: unresolved.length === 0 && conflicts.length === 0,
    legacyPaths,
    operations,
    unresolved,
    conflicts,
    nextAction: operations.length ? 'Revisar y ejecutar `setup migrate --legacy --apply`.' : 'No hay migración legacy pendiente.'
  };
}

function rewriteReferences(content, operations) {
  let updated = content;
  for (const operation of operations) {
    const source = operation.source.replaceAll('\\', '/');
    const destination = operation.destination.replaceAll('\\', '/');
    updated = updated
      .replaceAll(`docs/agamenon/${source}`, `docs/agamenon/${destination}`)
      .replaceAll(`./${source}`, `./${destination}`)
      .replaceAll(source, destination);
  }
  return updated;
}

function normalizeMetadata(content, operation) {
  let updated = content;
  if (operation.kind === 'plan') {
    updated = updated.replace(/("investigation"\s*:\s*")(\d{3})-\d{3}(")/gu, '$1$2$3');
  }
  if (operation.kind === 'roadmap') {
    updated = updated.replace(/"research"\s*:\s*"(\d{3})(?:-\d{3})?"/gu, '"investigation":"$1"');
  }
  if (operation.kind === 'investigation' && !updated.includes('AGAMENON:INVESTIGATION')) {
    const lines = updated.split(/\r?\n/u);
    const marker = `<!-- AGAMENON:INVESTIGATION {"id":"${operation.investigation}","title":"${operation.title}"} -->`;
    lines.splice(Math.min(1, lines.length), 0, '', marker);
    updated = lines.join('\n');
  }
  return updated;
}

function parseRoadmapItems(content) {
  const items = [];
  for (const line of content.split(/\r?\n/u)) {
    const marker = line.match(/<!-- AGAMENON:ITEM\s+(\{.*?\})\s+-->/u);
    if (!marker) continue;
    try {
      const meta = JSON.parse(marker[1]);
      if (!meta.plan) continue;
      items.push({
        id: line.match(/\b(\d{3}-\d{3}-\d{3})\b/u)?.[1] || null,
        plan: String(meta.plan),
        status: /^\s*-\s*\[x\]/iu.test(line) ? 'done' : /^\s*-\s*\[~\]/u.test(line) ? 'claimed' : 'ready'
      });
    } catch (_) {
      // The CLI doctor will report malformed metadata after migration.
    }
  }
  return items;
}

function syncPlanStatuses(rootDir, roadmapContent, operations) {
  const docsDir = path.join(rootDir, 'docs', 'agamenon');
  const items = parseRoadmapItems(roadmapContent);
  const byPlan = new Map();
  for (const item of items) {
    if (!byPlan.has(item.plan)) byPlan.set(item.plan, []);
    byPlan.get(item.plan).push(item);
  }
  const updates = [];
  for (const operation of operations.filter((item) => item.kind === 'plan')) {
    const planItems = byPlan.get(operation.plan) || [];
    const pending = planItems.filter((item) => item.status !== 'done');
    const claimed = planItems.find((item) => item.status === 'claimed');
    const status = {
      status: pending.length ? claimed ? 'active' : 'ready' : 'done',
      currentSpec: claimed?.id || null,
      completed: planItems.length - pending.length,
      total: planItems.length
    };
    const target = path.join(docsDir, operation.destination);
    let content = fs.readFileSync(target, 'utf8');
    const marker = `<!-- AGAMENON:PLAN:STATUS ${JSON.stringify(status)} -->`;
    if (/<!-- AGAMENON:PLAN:STATUS\s+.*?-->/u.test(content)) content = content.replace(/<!-- AGAMENON:PLAN:STATUS\s+.*?-->/u, marker);
    else content = content.replace(/(<!-- AGAMENON:PLAN\s+.*?-->)/u, `$1\n${marker}`);
    fs.writeFileSync(target, `${content.replace(/\n+$/u, '')}\n`, 'utf8');
    updates.push({ path: path.relative(rootDir, target).split(path.sep).join('/'), status });
  }
  return updates;
}

function removeEmptyDirectories(rootDir, relativePaths) {
  const candidates = new Set();
  for (const relative of relativePaths) {
    let current = path.join(rootDir, relative);
    while (current.startsWith(rootDir) && current !== rootDir) {
      candidates.add(current);
      current = path.dirname(current);
    }
  }
  for (const directory of [...candidates].sort((a, b) => b.length - a.length)) {
    if (!fs.existsSync(directory) || !fs.statSync(directory).isDirectory()) continue;
    if (fs.readdirSync(directory).length === 0) fs.rmdirSync(directory);
  }
}

function applyLegacyMigration(rootDir, plan) {
  if (!plan.ok) throw new Error('Migración bloqueada: existen destinos ocupados o archivos legacy no reconocidos.');
  const docsDir = path.join(rootDir, 'docs', 'agamenon');
  const contents = new Map();
  for (const operation of plan.operations) {
    const sourcePath = path.join(docsDir, operation.source);
    let content = fs.readFileSync(sourcePath, 'utf8');
    content = normalizeMetadata(rewriteReferences(content, plan.operations), operation);
    contents.set(operation.destination, content);
  }
  for (const operation of plan.operations) {
    const destinationPath = path.join(docsDir, operation.destination);
    fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
    fs.writeFileSync(destinationPath, contents.get(operation.destination), 'utf8');
  }
  for (const operation of plan.operations) {
    const sourcePath = path.join(docsDir, operation.source);
    if (sourcePath !== path.join(docsDir, operation.destination) && fs.existsSync(sourcePath)) fs.unlinkSync(sourcePath);
  }
  const roadmap = contents.get('01-roadmap-maestro.md') || fs.readFileSync(path.join(docsDir, '01-roadmap-maestro.md'), 'utf8');
  const statusUpdates = syncPlanStatuses(rootDir, roadmap, plan.operations);
  removeEmptyDirectories(rootDir, plan.legacyPaths);
  return { ...plan, applied: true, statusUpdates };
}

module.exports = { applyLegacyMigration, planLegacyMigration, slugify };
