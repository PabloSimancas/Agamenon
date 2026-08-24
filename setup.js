'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const output = require('./output');
const migration = require('./migration');
const enforcement = require('./enforcement');

const INDEX_START = '<!-- AGAMENON:INDEX:START -->';
const INDEX_END = '<!-- AGAMENON:INDEX:END -->';
const RTK_START = '<!-- AGAMENON:RTK:START -->';
const RTK_END = '<!-- AGAMENON:RTK:END -->';
const PROFILE_START = '<!-- AGAMENON:PROFILE:START -->';
const PROFILE_END = '<!-- AGAMENON:PROFILE:END -->';

const TOOL_INSTALLERS = {
  rtk: [
    { command: 'cargo', args: ['install', '--git', 'https://github.com/rtk-ai/rtk', '--branch', 'master', 'rtk'] }
  ],
  graphify: [
    { command: 'uv', args: ['tool', 'install', '--upgrade', 'graphifyy'] },
    { command: 'pipx', args: ['install', '--force', 'graphifyy'] },
    { command: 'python', args: ['-m', 'pip', 'install', '--user', '--upgrade', 'graphifyy'] },
    { command: 'python3', args: ['-m', 'pip', 'install', '--user', '--upgrade', 'graphifyy'] }
  ]
};

function commandExists(command) {
  const result = spawnSync(command, ['--version'], {
    encoding: 'utf8',
    shell: true,
    windowsHide: true,
    timeout: 15000,
    maxBuffer: 1024 * 1024
  });
  return {
    command,
    ok: !result.error && result.status === 0,
    version: `${result.stdout || ''}\n${result.stderr || ''}`.trim().split(/\r?\n/u)[0] || null,
    error: result.error?.message || (result.status !== 0 ? `exit ${result.status}` : null)
  };
}

function runQuiet(command, commandArgs, cwd, { shell = true } = {}) {
  const result = spawnSync(command, commandArgs, {
    cwd,
    encoding: 'utf8',
    shell,
    windowsHide: true,
    timeout: 120000,
    maxBuffer: 10 * 1024 * 1024
  });
  return {
    ok: !result.error && result.status === 0,
    status: result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    error: result.error?.message || null
  };
}

function installTool(name, rootDir, { allowInstall = true } = {}) {
  const commandName = name === 'rtk' ? (process.env.AGAMENON_RTK || 'rtk') : (process.env.AGAMENON_GRAPHIFY || 'graphify');
  const before = commandExists(commandName);
  if (before.ok) return { ...before, installed: false, attempts: [] };
  if (!allowInstall || process.env.AGAMENON_TEST_MODE === '1') {
    return { ...before, installed: false, attempts: [], install: 'skipped' };
  }

  const attempts = [];
  for (const installer of TOOL_INSTALLERS[name] || []) {
    if (!commandExists(installer.command).ok) continue;
    const result = runQuiet(installer.command, installer.args, rootDir);
    attempts.push({ command: installer.command, status: result.status, ok: result.ok, error: result.error || result.stderr.trim() || null });
    if (result.ok) {
      const after = commandExists(commandName);
      return { ...after, installed: after.ok, attempts };
    }
  }
  return {
    ...commandExists(commandName),
    installed: false,
    attempts,
    install: attempts.length ? 'failed' : 'blocked',
    installHint: name === 'rtk'
      ? 'Instala Rust/Cargo o el binario oficial de RTK y vuelve a ejecutar setup init.'
      : 'Instala uv, pipx o Python con pip y vuelve a ejecutar setup init.'
  };
}

function detectProjectProfile(rootDir) {
  const names = new Set(fs.readdirSync(rootDir, { withFileTypes: true }).map((entry) => entry.name.toLowerCase()));
  const stack = [];
  if (names.has('package.json')) stack.push('Node.js/npm');
  if (names.has('pyproject.toml') || names.has('requirements.txt')) stack.push('Python');
  if (names.has('dockerfile') || names.has('compose.yaml') || names.has('docker-compose.yml')) stack.push('Docker');
  if (fs.existsSync(path.join(rootDir, '.github', 'workflows'))) stack.push('GitHub Actions');
  if ([...names].some((name) => name.endsWith('.sql'))) stack.push('SQL');
  if (!stack.length) stack.push('stack por determinar');
  return {
    stack,
    rootAgents: ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md'],
    canonicalDocs: ['AGAMENON.md', 'RTK.md', '.agamenon/output-policy.json', 'graphify-out/graph.json'],
    mandatory: ['Agamenon', 'RTK', 'Graphify']
  };
}

function projectProfileBlock(rootDir) {
  const profile = detectProjectProfile(rootDir);
  return `${PROFILE_START}
## Agamenon project profile

### Stack
${profile.stack.map((item) => `- ${item}`).join('\n')}

### Reglas y herramientas obligatorias
- Usar Agamenon para enrutar cambios y conservar evidencia.
- Usar RTK para comandos compatibles y Graphify para consultas estructurales.
- Mantener las reglas propias del proyecto fuera de los bloques administrados.

### Gates y contexto canónico
- Agentes: ${profile.rootAgents.join(', ')}.
- Índice: AGAMENON.md; política: .agamenon/output-policy.json.
- Grafo: graphify-out/graph.json; instalación: setup doctor --json.
${PROFILE_END}`;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

function upsertProjectProfile(filePath, rootDir) {
  let content = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
  const block = projectProfileBlock(rootDir);
  const managed = new RegExp(`${escapeRegex(PROFILE_START)}[\\s\\S]*?${escapeRegex(PROFILE_END)}`, 'gu');
  content = content.replace(managed, '').replaceAll(PROFILE_START, '').replaceAll(PROFILE_END, '').trimEnd();
  content = `${content}${content ? '\n\n' : ''}${block}`.trim();
  fs.writeFileSync(filePath, `${content}\n`, 'utf8');
}

function agentAudit(rootDir) {
  return ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md'].map((wantedName) => {
    const filePath = path.join(rootDir, wantedName);
    const content = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
    const profiles = (content.match(new RegExp(escapeRegex(PROFILE_START), 'gu')) || []).length;
    return {
      file: wantedName,
      exists: Boolean(content),
      router: content.includes('<!-- AGAMENON:START -->') && content.includes('<!-- AGAMENON:END -->'),
      profile: profiles === 1 && content.includes(PROFILE_END),
      ok: Boolean(content) && content.includes('<!-- AGAMENON:START -->') && content.includes('<!-- AGAMENON:END -->') && profiles === 1 && content.includes(PROFILE_END)
    };
  });
}

function upsertIndex(rootDir) {
  const target = path.join(rootDir, 'AGAMENON.md');
  const block = `${INDEX_START}
# Agamenon

Agamenon es el arnés operativo del proyecto. Este índice se consulta bajo demanda; las reglas obligatorias viven en los archivos de agente.

## Orden de uso

1. setup: instala y diagnostica el arnés.
2. setup audit/migrate: audita y migra agentes o topología sólo con acción explícita.
3. spec: fija alcance, contexto y criterios de aceptación.
4. test: ejecuta perfiles de prueba y conserva evidencia.
5. release: comprueba gates antes de publicar.
6. improve: registra fricción y propone cambios al núcleo.
7. output: valida y renderiza la comunicación ejecutiva.

## Contrato de salida

Toda operación produce agamenon.result.v1 y pasa por output lint antes de comunicarse. La salida empieza por decisión y recomendación; después muestra beneficios y riesgos; la justificación técnica aparece únicamente cuando cambia la decisión.

Comandos frecuentes desde un repositorio con la dependencia instalada:

npx --no-install agamenon setup doctor --json
npx --no-install agamenon output policy
npx --no-install agamenon output render --file report.json
${INDEX_END}`;
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const start = current.indexOf(INDEX_START);
  const end = current.indexOf(INDEX_END);
  const next = start !== -1 && end > start
    ? `${current.slice(0, start).trimEnd()}\n\n${block}${current.slice(end + INDEX_END.length)}`.trim()
    : `${current.trimEnd()}${current.trimEnd() ? '\n\n' : ''}${block}`.trim();
  fs.writeFileSync(target, `${next}\n`, 'utf8');
  return target;
}

function upsertRtkGuide(rootDir) {
  const target = path.join(rootDir, 'RTK.md');
  const block = `${RTK_START}
# RTK — Rust Token Killer

Usar RTK para comandos compatibles y reducir la salida transferida al contexto. Consultar rtk rewrite "<comando>" cuando no exista un equivalente evidente. Ejecutar directamente solo cuando se necesite la salida íntegra.

Ejemplos: rtk git status, rtk npm test, rtk read <archivo>, rtk gain --history.
${RTK_END}`;
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const start = current.indexOf(RTK_START);
  const end = current.indexOf(RTK_END);
  const next = start !== -1 && end > start
    ? `${current.slice(0, start).trimEnd()}\n\n${block}${current.slice(end + RTK_END.length)}`.trim()
    : `${current.trimEnd()}${current.trimEnd() ? '\n\n' : ''}${block}`.trim();
  fs.writeFileSync(target, `${next}\n`, 'utf8');
  return target;
}

function setupProject(rootDir, { buildGraph = true, strict = false, installTools = true, wireGraphify = true } = {}) {
  if (process.env.AGAMENON_TEST_MODE === '1') buildGraph = false;
  const enforcementSetup = enforcement.ensurePolicy(rootDir);
  const enforcementAdapters = enforcement.ensureAdapters(rootDir);
  const enforcementAudit = enforcement.inspectPolicy(rootDir);
  const policy = output.ensurePolicy(rootDir);
  const index = upsertIndex(rootDir);
  const rtkGuide = upsertRtkGuide(rootDir);
  const rtk = installTool('rtk', rootDir, { allowInstall: installTools });
  const graphify = installTool('graphify', rootDir, { allowInstall: installTools });
  const integrations = { rtk, graphify, graphifyProject: { ok: true, state: 'not-run' } };

  if (rtk.ok && process.env.AGAMENON_TEST_MODE !== '1') runQuiet(rtk.command, ['init', '--codex', '--no-patch', '--ultra-compact'], rootDir);
  if (graphify.ok && wireGraphify && process.env.AGAMENON_TEST_MODE !== '1') {
    const graphifyProject = runQuiet(graphify.command, ['install', '--project', '--platform', 'codex'], rootDir);
    integrations.graphifyProject = {
      ok: graphifyProject.ok,
      state: graphifyProject.ok ? 'installed' : 'failed',
      error: graphifyProject.ok ? null : (graphifyProject.stderr || graphifyProject.error || `exit ${graphifyProject.status}`).trim()
    };
  }

  let graph = { ok: false, state: 'not-run', error: null };
  const graphPath = path.join(rootDir, 'graphify-out', 'graph.json');
  if (!buildGraph) {
    graph = { ok: fs.existsSync(graphPath), state: fs.existsSync(graphPath) ? 'present' : 'skipped', error: null };
  } else if (!graphify.ok) {
    graph = { ok: false, state: 'tool-unavailable', error: graphify.error };
  } else if (fs.existsSync(graphPath)) {
    // The process already runs from rootDir. Using a relative path avoids
    // Windows shell parsing errors when the project path contains spaces.
    const update = runQuiet(graphify.command, ['update', '.'], rootDir);
    graph = { ok: update.ok && fs.existsSync(graphPath), state: update.ok ? 'updated' : 'update-failed', error: update.ok ? null : (update.stderr || update.error || `exit ${update.status}`).trim() };
  } else {
    const extract = runQuiet(graphify.command, ['extract', '.', '--code-only', '--no-viz'], rootDir);
    graph = { ok: extract.ok && fs.existsSync(graphPath), state: extract.ok ? 'created' : 'extract-failed', error: extract.ok ? null : (extract.stderr || extract.error || `exit ${extract.status}`).trim() };
  }

  const checks = [
    { check: 'Enforcement kernel', ok: enforcementAudit.ok, detail: enforcementSetup.path },
    { check: 'Enforcement adapters', ok: enforcementAdapters.ok, detail: enforcementAdapters.codex.path },
    { check: 'output-policy', ok: fs.existsSync(policy), detail: policy },
    { check: 'AGAMENON.md', ok: fs.existsSync(index), detail: index },
    { check: 'RTK.md', ok: fs.existsSync(rtkGuide), detail: rtkGuide },
    { check: 'RTK', ok: rtk.ok, detail: rtk.version || rtk.error || 'no disponible' },
    { check: 'Graphify', ok: graphify.ok, detail: graphify.version || graphify.error || 'no disponible' },
    { check: 'Graphify project integration', ok: integrations.graphifyProject.ok, detail: integrations.graphifyProject.state + (integrations.graphifyProject.error ? `: ${integrations.graphifyProject.error}` : '') },
    { check: 'Grafo inicial', ok: graph.ok, detail: graph.state + (graph.error ? `: ${graph.error}` : '') }
  ];
  const result = { ok: checks.every((item) => item.ok), root: rootDir, policy, index, integrations, graph, enforcement: { ...enforcementSetup, audit: enforcementAudit, adapters: enforcementAdapters }, checks };
  if (strict && !result.ok) throw new Error(`Setup incompleto: ${checks.filter((item) => !item.ok).map((item) => item.check).join(', ')}`);
  return result;
}

function inspectProject(rootDir) {
  const policy = output.policyPath(rootDir);
  const index = path.join(rootDir, 'AGAMENON.md');
  const rtkGuide = path.join(rootDir, 'RTK.md');
  const graph = path.join(rootDir, 'graphify-out', 'graph.json');
  const enforcementAudit = enforcement.inspectPolicy(rootDir);
  const rtk = commandExists(process.env.AGAMENON_RTK || 'rtk');
  const graphify = commandExists(process.env.AGAMENON_GRAPHIFY || 'graphify');
  const graphifySkillCandidates = [
    path.join(rootDir, '.agents', 'skills', 'graphify', 'SKILL.md'),
    path.join(rootDir, '.codex', 'skills', 'graphify', 'SKILL.md'),
    path.join(rootDir, '.claude', 'skills', 'graphify', 'SKILL.md')
  ];
  const graphifySkill = graphifySkillCandidates.find((candidate) => fs.existsSync(candidate)) || null;
  const checks = [
    { check: 'Enforcement kernel', ok: enforcementAudit.ok, detail: enforcementAudit.ok ? enforcementAudit.path : enforcementAudit.errors.join(' ') },
    { check: 'Enforcement adapters', ok: enforcementAudit.adapters.codex.configured && enforcementAudit.adapters.claude.configured, detail: enforcementAudit.adapters.codex.configured && enforcementAudit.adapters.claude.configured ? 'Codex y Claude PreToolUse' : 'ausente; ejecuta init' },
    { check: 'output-policy', ok: fs.existsSync(policy), detail: fs.existsSync(policy) ? policy : 'ausente' },
    { check: 'AGAMENON.md', ok: fs.existsSync(index), detail: fs.existsSync(index) ? index : 'ausente' },
    { check: 'RTK.md', ok: fs.existsSync(rtkGuide), detail: fs.existsSync(rtkGuide) ? rtkGuide : 'ausente' },
    { check: 'RTK', ok: rtk.ok, detail: rtk.version || rtk.error || 'no disponible' },
    { check: 'Graphify', ok: graphify.ok, detail: graphify.version || graphify.error || 'no disponible' },
    { check: 'Graphify project integration', ok: Boolean(graphifySkill) || process.env.AGAMENON_TEST_MODE === '1', detail: graphifySkill || (process.env.AGAMENON_TEST_MODE === '1' ? 'test mode' : 'ausente; ejecuta setup init') },
    { check: 'Grafo inicial', ok: fs.existsSync(graph), detail: fs.existsSync(graph) ? graph : 'ausente' }
  ];
  return { ok: checks.every((item) => item.ok), root: rootDir, checks, rtk, graphify, graph: fs.existsSync(graph) ? graph : null };
}

function auditProject(rootDir) {
  const legacy = migration.planLegacyMigration(rootDir);
  const agents = agentAudit(rootDir);
  const setup = inspectProject(rootDir);
  return {
    schema: 'agamenon.audit.v1',
    root: rootDir,
    ok: setup.ok && agents.every((agent) => agent.ok) && legacy.ok,
    agents,
    setup,
    legacy,
    nextActions: [
      ...(agents.some((agent) => !agent.profile) ? ['setup migrate --agents --apply'] : []),
      ...(legacy.operations.length ? ['setup migrate --legacy --apply'] : [])
    ]
  };
}

function migrateAgents(rootDir) {
  const files = [];
  for (const wantedName of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
    const filePath = path.join(rootDir, wantedName);
    if (!fs.existsSync(filePath)) continue;
    upsertProjectProfile(filePath, rootDir);
    files.push(wantedName);
  }
  return { schema: 'agamenon.agent-migration.v1', ok: files.length === 3, files };
}

module.exports = {
  INDEX_END,
  INDEX_START,
  PROFILE_END,
  PROFILE_START,
  RTK_END,
  RTK_START,
  agentAudit,
  auditProject,
  commandExists,
  detectProjectProfile,
  inspectProject,
  installTool,
  migrateAgents,
  migration,
  projectProfileBlock,
  upsertProjectProfile,
  setupProject,
  upsertIndex,
  upsertRtkGuide
};
