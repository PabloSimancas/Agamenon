'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const output = require('./output');
const migration = require('./migration');
const context = require('./context');
const enforcement = require('./enforcement');
const testRunner = require('./test-runner');

const INDEX_START = '<!-- AGAMENON:INDEX:START -->';
const INDEX_END = '<!-- AGAMENON:INDEX:END -->';
const RTK_START = '<!-- AGAMENON:RTK:START -->';
const RTK_END = '<!-- AGAMENON:RTK:END -->';
const PROFILE_START = '<!-- AGAMENON:PROFILE:START -->';
const PROFILE_END = '<!-- AGAMENON:PROFILE:END -->';
const PUBLIC_MODULE_SKILLS = [
  'agamenon-setup',
  'agamenon-spec',
  'agamenon-test',
  'agamenon-release',
  'agamenon-improve',
  'agamenon-ui',
  'agamenon-output'
];
const AGAMENON_SKILLS = ['agamenon', ...PUBLIC_MODULE_SKILLS];
const SKILL_TARGETS = {
  codex: path.join('.codex', 'skills'),
  claude: path.join('.claude', 'skills')
};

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

function installSkills(rootDir) {
  const sourceRoot = path.join(__dirname, 'skill');
  const installed = [];
  const errors = [];

  for (const [runtime, relativeTargetRoot] of Object.entries(SKILL_TARGETS)) {
    for (const skillName of AGAMENON_SKILLS) {
      const source = path.join(sourceRoot, skillName);
      const target = path.join(rootDir, relativeTargetRoot, skillName);
      try {
        if (!fs.existsSync(source)) throw new Error(`Falta la skill empaquetada: ${skillName}.`);
        fs.cpSync(source, target, { recursive: true, force: true });
        installed.push({ runtime, skill: skillName, path: path.relative(rootDir, target).replaceAll('\\', '/') });
      } catch (error) {
        errors.push(`${runtime}/${skillName}: ${error.message}`);
      }
    }
  }

  return {
    schema: 'agamenon.skills-install.v1',
    ok: errors.length === 0,
    runtimes: Object.keys(SKILL_TARGETS),
    skills: AGAMENON_SKILLS,
    publicModuleSkills: PUBLIC_MODULE_SKILLS,
    installed,
    errors
  };
}

function inspectSkills(rootDir) {
  const files = [];
  const missing = [];
  for (const [runtime, relativeTargetRoot] of Object.entries(SKILL_TARGETS)) {
    for (const skillName of AGAMENON_SKILLS) {
      const relativePath = path.join(relativeTargetRoot, skillName, 'SKILL.md');
      const absolutePath = path.join(rootDir, relativePath);
      if (fs.existsSync(absolutePath)) files.push({ runtime, skill: skillName, path: relativePath.replaceAll('\\', '/') });
      else missing.push({ runtime, skill: skillName, path: relativePath.replaceAll('\\', '/') });
    }
  }
  return {
    schema: 'agamenon.skills-audit.v1',
    ok: missing.length === 0,
    runtimes: Object.keys(SKILL_TARGETS),
    skills: AGAMENON_SKILLS,
    publicModuleSkills: PUBLIC_MODULE_SKILLS,
    files,
    missing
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
    canonicalDocs: [
      'AGAMENON.md',
      'RTK.md',
      '.agamenon/output-policy.json',
      '.agamenon/context-policy.json',
      '.agamenon/context-map.json',
      'graphify-out/graph.json'
    ],
    mandatory: ['Agamenon', 'RTK', 'Graphify']
  };
}

function projectProfileBlock(rootDir) {
  const profile = detectProjectProfile(rootDir);
  const contextProfile = context.projectContextSummary(rootDir);
  return `${PROFILE_START}
## Agamenon project profile

### Stack
${profile.stack.map((item) => `- ${item}`).join('\n')}

### Reglas y herramientas obligatorias
- Usar Agamenon para enrutar cambios y conservar evidencia.
- Usar RTK para comandos compatibles y Graphify para consultas estructurales.
- Mantener las reglas propias del proyecto fuera de los bloques administrados.

### Context policy
- Este archivo es un kernel y mapa, no una enciclopedia: cargar documentación bajo demanda.
- Objetivo heurístico: ~${contextProfile.targetLines} líneas y ~${contextProfile.targetWords} palabras; advertir sobre ${contextProfile.warningLines}/${contextProfile.warningWords}, sin borrar reglas automáticamente.
- Una regla debe tener un dueño canónico; preferir código, esquema, test, lint o policy cuando puedan hacerla determinista.
- Leer '.agamenon/context-map.json' y abrir sólo las fuentes pertinentes a la tarea.
- setup context audit --json detecta candidatos; setup context apply corrige sólo la parte mecánica. La IA puede mover detalle únicamente con destino, procedencia y verificación explícitos.

### Gates y contexto canónico
- Agentes: ${profile.rootAgents.join(', ')}.
- Índice: AGAMENON.md; política: .agamenon/output-policy.json.
- Filosofía y auditoría: .agamenon/context-policy.json; mapa: .agamenon/context-map.json.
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
    const contextPolicy = content.includes('### Context policy')
      && content.includes('.agamenon/context-map.json');
    return {
      file: wantedName,
      exists: Boolean(content),
      router: content.includes('<!-- AGAMENON:START -->') && content.includes('<!-- AGAMENON:END -->'),
      profile: profiles === 1 && content.includes(PROFILE_END),
      context: contextPolicy,
      ok: Boolean(content) && content.includes('<!-- AGAMENON:START -->') && content.includes('<!-- AGAMENON:END -->') && profiles === 1 && content.includes(PROFILE_END) && contextPolicy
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
2. setup context: audita y aplica la filosofía de contexto, el mapa y la estructura de agentes.
3. setup audit/migrate: audita y migra agentes o topología sólo con acción explícita.
4. spec: fija alcance, contexto y criterios de aceptación.
5. test: ejecuta perfiles de prueba y conserva evidencia.
6. release: comprueba gates antes de publicar.
7. improve: registra fricción y propone cambios al núcleo.
8. output: valida y renderiza la comunicación ejecutiva.
9. enforcement: consulta el diseño de capas, estado actual y roadmap de enforcement.
10. ui: fabrica y verifica un system design agnóstico con evidencia de rutas, estados y viewports.

La fuente canónica del diseño de enforcement es [docs/agamenon/enforcement.md](docs/agamenon/enforcement.md).

## Contrato de salida

Toda operación produce agamenon.result.v1 y, cuando necesita persistencia o handoff, lo envuelve en agamenon.output.v2 antes de comunicarse. La salida empieza por decisión y recomendación; después muestra beneficios y riesgos; la justificación técnica aparece únicamente cuando cambia la decisión. Los perfiles de estilo se declaran en \`.agamenon/output-policy.json\` y se seleccionan con \`--style-profile\` o \`@style\`.

Comandos frecuentes desde un repositorio con la dependencia instalada:

npx --no-install agamenon setup doctor --json
npx --no-install agamenon setup context audit --json
npx --no-install agamenon output policy
npx --no-install agamenon output prompt --style-profile handoff
npx --no-install agamenon output render --file report.json
npx --no-install agamenon output artifact --file report.json --kind change --style-profile handoff --out output-latest.json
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
  const contextSetup = context.ensureContextArtifacts(rootDir);
  const enforcementSetup = enforcement.ensurePolicy(rootDir);
  const suiteRegistrySetup = testRunner.ensureSuiteRegistry(rootDir);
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

  const skills = installSkills(rootDir);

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
    { check: 'Contexto canónico', ok: contextSetup.audit.policy.exists && contextSetup.audit.map.exists, detail: `${contextSetup.policy}; ${contextSetup.map}` },
    { check: 'Enforcement kernel', ok: enforcementAudit.ok, detail: enforcementSetup.path },
    { check: 'Test suites', ok: Boolean(suiteRegistrySetup.registry), detail: suiteRegistrySetup.path },
    { check: 'Enforcement adapters', ok: enforcementAdapters.ok, detail: `${enforcementAdapters.codex.path}; ${enforcementAdapters.claude.path}` },
    { check: 'output-policy', ok: fs.existsSync(policy), detail: policy },
    { check: 'AGAMENON.md', ok: fs.existsSync(index), detail: index },
    { check: 'RTK.md', ok: fs.existsSync(rtkGuide), detail: rtkGuide },
    { check: 'RTK', ok: rtk.ok, detail: rtk.version || rtk.error || 'no disponible' },
    { check: 'Graphify', ok: graphify.ok, detail: graphify.version || graphify.error || 'no disponible' },
    { check: 'Skills Agamenon', ok: skills.ok, detail: skills.ok ? `${skills.installed.length} instalaciones de skill` : skills.errors.join(' ') },
    { check: 'Graphify project integration', ok: integrations.graphifyProject.ok, detail: integrations.graphifyProject.state + (integrations.graphifyProject.error ? `: ${integrations.graphifyProject.error}` : '') },
    { check: 'Grafo inicial', ok: graph.ok, detail: graph.state + (graph.error ? `: ${graph.error}` : '') }
  ];
  const result = { ok: checks.every((item) => item.ok), root: rootDir, policy, index, integrations, skills, graph, context: contextSetup, suiteRegistry: suiteRegistrySetup, enforcement: { ...enforcementSetup, audit: enforcementAudit, adapters: enforcementAdapters }, checks };
  if (strict && !result.ok) throw new Error(`Setup incompleto: ${checks.filter((item) => !item.ok).map((item) => item.check).join(', ')}`);
  return result;
}

function inspectProject(rootDir) {
  const policy = output.policyPath(rootDir);
  const index = path.join(rootDir, 'AGAMENON.md');
  const rtkGuide = path.join(rootDir, 'RTK.md');
  const graph = path.join(rootDir, 'graphify-out', 'graph.json');
  const contextPolicy = path.join(rootDir, context.CONTEXT_POLICY_PATH);
  const contextMap = path.join(rootDir, context.CONTEXT_MAP_PATH);
  const enforcementAudit = enforcement.inspectPolicy(rootDir);
  let suiteRegistry = { ok: false, path: 'docs/agamenon/test-suites.json', reason: 'No existe un registro de suites.' };
  try {
    const suiteAudit = testRunner.readSuiteRegistry(rootDir);
    suiteRegistry = { ok: suiteAudit.ok, path: suiteAudit.path, reason: suiteAudit.reason, missing: suiteAudit.missing === true };
  } catch (error) {
    suiteRegistry.reason = error.message;
  }
  const rtk = commandExists(process.env.AGAMENON_RTK || 'rtk');
  const graphify = commandExists(process.env.AGAMENON_GRAPHIFY || 'graphify');
  const graphifySkillCandidates = [
    path.join(rootDir, '.agents', 'skills', 'graphify', 'SKILL.md'),
    path.join(rootDir, '.codex', 'skills', 'graphify', 'SKILL.md'),
    path.join(rootDir, '.claude', 'skills', 'graphify', 'SKILL.md')
  ];
  const graphifySkill = graphifySkillCandidates.find((candidate) => fs.existsSync(candidate)) || null;
  const skills = inspectSkills(rootDir);
  const checks = [
    { check: 'Contexto canónico', ok: fs.existsSync(contextPolicy) && fs.existsSync(contextMap), detail: fs.existsSync(contextPolicy) && fs.existsSync(contextMap) ? `${contextPolicy}; ${contextMap}` : 'ausente; ejecuta setup context apply' },
    { check: 'Enforcement kernel', ok: enforcementAudit.ok, detail: enforcementAudit.ok ? enforcementAudit.path : enforcementAudit.errors.join(' ') },
    { check: 'Test suites', ok: suiteRegistry.ok, detail: suiteRegistry.ok ? suiteRegistry.path : suiteRegistry.reason },
    { check: 'Enforcement adapters', ok: enforcementAudit.adapters.codex.configured && enforcementAudit.adapters.claude.configured, detail: enforcementAudit.adapters.codex.configured && enforcementAudit.adapters.claude.configured ? 'Codex y Claude: SessionStart, PreToolUse, PostToolUse, PermissionRequest, Stop y SubagentStop' : 'ausente; ejecuta init' },
    { check: 'output-policy', ok: fs.existsSync(policy), detail: fs.existsSync(policy) ? policy : 'ausente' },
    { check: 'AGAMENON.md', ok: fs.existsSync(index), detail: fs.existsSync(index) ? index : 'ausente' },
    { check: 'RTK.md', ok: fs.existsSync(rtkGuide), detail: fs.existsSync(rtkGuide) ? rtkGuide : 'ausente' },
    { check: 'RTK', ok: rtk.ok, detail: rtk.version || rtk.error || 'no disponible' },
    { check: 'Graphify', ok: graphify.ok, detail: graphify.version || graphify.error || 'no disponible' },
    { check: 'Skills Agamenon', ok: skills.ok, detail: skills.ok ? `${skills.files.length} archivos de skill disponibles` : `ausentes: ${skills.missing.map((item) => item.path).join(', ')}` },
    { check: 'Graphify project integration', ok: Boolean(graphifySkill) || process.env.AGAMENON_TEST_MODE === '1', detail: graphifySkill || (process.env.AGAMENON_TEST_MODE === '1' ? 'test mode' : 'ausente; ejecuta setup init') },
    { check: 'Grafo inicial', ok: fs.existsSync(graph), detail: fs.existsSync(graph) ? graph : 'ausente' }
  ];
  return { ok: checks.every((item) => item.ok), root: rootDir, checks, rtk, graphify, skills, suiteRegistry, graph: fs.existsSync(graph) ? graph : null };
}

function auditProject(rootDir) {
  const legacy = migration.planLegacyMigration(rootDir);
  const agents = agentAudit(rootDir);
  const setup = inspectProject(rootDir);
  const contextAudit = context.auditContext(rootDir);
  return {
    schema: 'agamenon.audit.v1',
    root: rootDir,
    ok: setup.ok && agents.every((agent) => agent.ok) && contextAudit.ok && legacy.ok,
    agents,
    setup,
    context: contextAudit,
    legacy,
    nextActions: [
      ...(agents.some((agent) => !agent.profile) ? ['setup migrate --agents --apply'] : []),
      ...(!contextAudit.ok ? ['setup context apply'] : []),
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

function finalizeSetup(rootDir, result) {
  const agents = agentAudit(rootDir);
  const contextAudit = context.auditContext(rootDir);
  const next = {
    ...result,
    agents,
    context: { ...(result.context || {}), audit: contextAudit },
    contextAudit,
    ok: Boolean(result.ok) && agents.every((agent) => agent.ok) && contextAudit.ok
  };
  return next;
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
  inspectSkills,
  installSkills,
  installTool,
  finalizeSetup,
  migrateAgents,
  context,
  enforcement,
  migration,
  projectProfileBlock,
  upsertProjectProfile,
  setupProject,
  upsertIndex,
  upsertRtkGuide
};
