'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const enforcement = require('./enforcement');
const output = require('./output');
const testRunner = require('./test-runner');

const FEATURE_RE = /^\d{3}-\d{3}-\d{3}$/u;
const OWNER_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u;
const ROUTES = new Set(['NONE', 'DIRECT', 'MICRO', 'FULL']);
const CHECKPOINT_SCHEMA = 'agamenon.plan-checkpoint.v1';
const RUNTIME_OUTPUT_FILENAME = 'output-runtime-latest.json';
const MUTATING_COMMAND_RE = /(?:^|[;&|])\s*(?:echo|printf|set-content|add-content|out-file|sed\s+-i|perl\s+-i|python(?:3)?\b.*(?:open\s*\([^)]*["']w|write_text|write_bytes|rename|unlink)|node\b.*(?:writeFile|appendFile|rename|unlink|mkdir|copyFile)(?:Sync)?|ruby\b.*(?:File\.write|File\.open)|git\s+(?:apply|merge|cherry-pick|checkout|restore|reset)|npm\s+(?:install|uninstall|update)|pnpm\s+(?:install|add|remove|update)|yarn\s+(?:add|remove|install)|mv|move|copy|cp|rm|del|remove-item)\b/iu;
const EXTERNAL_COMMAND_RE = /(?:^|[;&|])\s*(?:git\s+(?:commit|push)|npm\s+publish|pnpm\s+publish|yarn\s+publish|docker\s+push|terraform\s+apply|kubectl\s+apply|deploy|release\s+publish)\b/iu;
const HIGH_RISK_COMMAND_RE = /(?:^|[;&|])\s*(?:git\s+(?:clean|merge|cherry-pick|checkout|restore|reset)|(?:rm|del|remove-item)\b)/iu;
const LOCAL_WORKFLOW_COMMAND_RE = /(?:^|[;&|])\s*(?:npm\s+(?:ci|install|uninstall|update)|pnpm\s+(?:install|add|remove|update)|yarn\s+(?:add|remove|install))(?!\s+(?:-g|--global)\b)/iu;
const READ_ONLY_TOOL_RE = /^(?:read|grep|glob|search|list|ls|find|rg|pwd|cd)$/iu;

function pathInfo(rootDir, candidate) {
  const absolute = path.resolve(rootDir, candidate);
  const relative = path.relative(rootDir, absolute).replaceAll('\\', '/');
  const inside = relative === '' || (!relative.startsWith('../') && !path.isAbsolute(relative));
  return {
    absolute,
    relative: relative || null,
    external: !inside
  };
}

function relativePath(rootDir, candidate) {
  const resolved = pathInfo(rootDir, candidate);
  return resolved.external ? null : resolved.relative;
}

function normalizeGitCommand(command) {
  return String(command || '').replace(/(^|[;&|])\s*git\s+-C\s+(?:"[^"]+"|'[^']+'|\S+)\s+/giu, '$1git ');
}

function stripQuotedText(command) {
  return String(command || '').replace(/"(?:\\.|[^"\\])*"|'(?:''|[^'])*'|`(?:\\.|[^`\\])*`/gu, ' ');
}

function isSafeGitBranchCommand(command) {
  const normalized = String(command || '').trim();
  if (!normalized || /[;&|<>]/u.test(normalized)) return false;
  const git = normalized.match(/^git(?:\s+-C\s+(?:"[^"]+"|'[^']+'|\S+))?\s+(.+)$/iu);
  if (!git) return false;
  return /^(?:switch\s+(?:-c|--create)\s+\S.*|checkout\s+(?:-b|--orphan)\s+\S.*|branch\s+(?!(?:-d|-D|--delete|-m|-M|--move|--copy|-c|-C|--force)\b)\S.*)$/iu.test(git[1].trim());
}

function isMutatingCommand(command) {
  const normalized = normalizeGitCommand(command);
  return MUTATING_COMMAND_RE.test(String(command || '')) || MUTATING_COMMAND_RE.test(normalized);
}

function isLocalWorkflowCommand(command) {
  const normalized = normalizeGitCommand(command);
  return LOCAL_WORKFLOW_COMMAND_RE.test(String(command || '')) || LOCAL_WORKFLOW_COMMAND_RE.test(normalized);
}

function shouldInspectPostWrite(input = {}) {
  const tool = String(input.tool || '').trim();
  if (READ_ONLY_TOOL_RE.test(tool)) return false;
  const command = String(input.command || '').trim();
  if (command) return isMutatingCommand(command);
  return Array.isArray(input.paths) && input.paths.length > 0;
}

function readRequest(input = {}) {
  const paths = Array.isArray(input.paths) ? input.paths.map(String).filter(Boolean) : [];
  return {
    event: String(input.event || 'pre-write'),
    tool: String(input.tool || 'unknown'),
    paths,
    command: input.command ? String(input.command) : null,
    route: input.route ? String(input.route).toUpperCase() : null,
    owner: input.owner ? String(input.owner) : null,
    featureId: input.featureId ? String(input.featureId) : null,
    explicitApproval: input.explicitApproval === true
  };
}

function result(decision, reason, checks, metadata = {}) {
  return {
    schema: 'agamenon.guard.v1',
    decision,
    reason,
    checks,
    evidence: checks.filter((check) => check.evidence).map((check) => check.evidence),
    metadata
  };
}

function check(ok, name, detail, evidence = null) {
  return { name, ok, detail, ...(evidence ? { evidence } : {}) };
}

function runtimeOutputKey(input, message) {
  if (!input?.turnId || typeof message !== 'string') return null;
  return crypto.createHash('sha256')
    .update([input.runtime || 'hook', input.sessionId || '', input.turnId, message].map(String).join('\0'))
    .digest('hex');
}

function readRuntimeArtifact(rootDir) {
  const target = output.artifactPath(rootDir, RUNTIME_OUTPUT_FILENAME);
  if (!fs.existsSync(target)) return null;
  try {
    return JSON.parse(fs.readFileSync(target, 'utf8'));
  } catch (_) {
    return null;
  }
}

function parseRoadmap(rootDir) {
  const roadmapPath = path.join(rootDir, 'docs', 'agamenon', '01-roadmap-maestro.md');
  if (!fs.existsSync(roadmapPath)) return { path: roadmapPath, items: [] };
  const content = fs.readFileSync(roadmapPath, 'utf8');
  const items = [];
  const pattern = /^\s*-\s*\[([ xX~])\]\s*(?:\*\*)?(?:Feature\s+)?(\d{3}-\d{3}-\d{3})(?:\*\*)?.*?<!-- AGAMENON:ITEM ([\s\S]*?) -->/gimu;
  for (const match of content.matchAll(pattern)) {
    let meta;
    try {
      meta = JSON.parse(match[3]);
    } catch (_) {
      meta = null;
    }
    items.push({
      id: match[2],
      status: match[1].toLowerCase() === 'x' ? 'done' : match[1] === '~' ? 'claimed' : 'ready',
      meta
    });
  }
  return { path: roadmapPath, items };
}

function findSpec(rootDir, featureId) {
  const docsDir = path.join(rootDir, 'docs', 'agamenon');
  if (!fs.existsSync(docsDir)) return null;
  const filename = fs.readdirSync(docsDir).find((name) => new RegExp(`^${featureId}-spec-[a-z0-9][a-z0-9-]*\\.md$`, 'u').test(name));
  if (!filename) return null;
  const specPath = path.join(docsDir, filename);
  return { filename, path: specPath, content: fs.readFileSync(specPath, 'utf8') };
}

function specScope(spec) {
  if (!spec) return { allowed: [], protected: [] };
  const section = spec.content.match(/^## 2\..*?\r?\n([\s\S]*?)(?=\r?\n## |(?![\s\S]))/imu)?.[1] || '';
  const allowed = [];
  const protectedPaths = [];
  let current = 'allowed';
  for (const line of section.split(/\r?\n/u)) {
    if (/INTOCABLE|Fuera de límite/iu.test(line)) current = 'protected';
    const matches = [...line.matchAll(/`([^`]+)`/gu)].map((match) => match[1].trim());
    for (const value of matches) {
      if (!value || value.includes('/al/archivo') || value.includes('ruta/')) continue;
      (current === 'protected' ? protectedPaths : allowed).push(value.replace(/^\[[^\]]+\]\s*/u, ''));
    }
  }
  return { allowed, protected: protectedPaths };
}

function matchesPattern(pattern, candidate) {
  const normalized = pattern.replaceAll('\\', '/').replace(/^\.\//u, '');
  if (normalized.endsWith('/**')) return candidate.startsWith(normalized.slice(0, -3));
  if (!normalized.includes('*')) return normalized === candidate;
  const regex = new RegExp(`^${normalized.split('*').map((part) => part.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('.*')}$`, 'u');
  return regex.test(candidate);
}

function scopeCheck(rootDir, request, spec) {
  const paths = request.paths.map((candidate) => relativePath(rootDir, candidate));
  if (paths.some((candidate) => !candidate)) return check(false, 'paths', 'Existe una ruta fuera del repositorio.');
  if (!paths.length) return check(false, 'paths', 'La operación no declara archivos afectados.');
  const scope = specScope(spec);
  const protectedHit = paths.find((candidate) => scope.protected.some((pattern) => matchesPattern(pattern, candidate)));
  if (protectedHit) return check(false, 'spec-scope', `${protectedHit} está declarado como INTOCABLE en la spec.`, spec.path);
  if (!scope.allowed.length) return check(false, 'spec-scope', 'La spec no declara archivos modificables en su sección de fencing.', spec.path);
  const outside = paths.find((candidate) => !scope.allowed.some((pattern) => matchesPattern(pattern, candidate)));
  return outside
    ? check(false, 'spec-scope', `${outside} está fuera del alcance declarado en la spec.`, spec.path)
    : check(true, 'spec-scope', 'Todos los archivos están dentro del alcance declarado.', spec.path);
}

function resolveClaim(request, roadmap) {
  const claims = roadmap.items.filter((item) => item.status === 'claimed' && item.meta?.owner);
  if (request.featureId && request.owner) return { featureId: request.featureId, owner: request.owner, source: 'request' };
  if (claims.length !== 1) return { featureId: request.featureId, owner: request.owner, source: 'ambiguous' };
  return {
    featureId: request.featureId || claims[0].id,
    owner: request.owner || claims[0].meta.owner,
    source: 'active-claim'
  };
}

function findActiveSpecs(rootDir) {
  const docsDir = path.join(rootDir, 'docs', 'agamenon');
  if (!fs.existsSync(docsDir)) return [];
  return fs.readdirSync(docsDir).filter((name) => /^\d{3}-\d{3}-\d{3}-spec-[a-z0-9][a-z0-9-]*\.md$/u.test(name));
}

function sessionStart(rootDir) {
  const audit = enforcement.inspectPolicy(rootDir);
  if (!audit.ok) return result('BLOCK', 'Agamenon no puede iniciar: la policy es inválida.', [check(false, 'policy', audit.errors.join(' '), audit.path)]);
  const adaptersReady = audit.adapters.codex.configured && audit.adapters.claude.configured;
  const adapterCheck = check(adaptersReady, 'adapters', adaptersReady ? 'Codex y Claude tienen todos los eventos instalados.' : 'Faltan eventos de runtime en Codex o Claude.');
  if (!adaptersReady && audit.policy?.mode === 'block') return result('BLOCK', 'Agamenon no puede iniciar porque faltan controles de runtime.', [check(true, 'policy', 'Policy válida.', audit.path), adapterCheck], { adapters: audit.adapters });
  return result('ALLOW', 'Agamenon inició con la policy y los adaptadores disponibles.', [check(true, 'policy', 'Policy válida.', audit.path), adapterCheck], { adapters: audit.adapters, warnings: audit.warnings });
}

function preCommand(rootDir, input = {}) {
  const command = String(input.command || '').trim();
  const commandForRules = normalizeGitCommand(command);
  const riskCommand = stripQuotedText(command);
  const riskCommandForRules = stripQuotedText(commandForRules);
  const audit = enforcement.inspectPolicy(rootDir);
  if (!audit.ok) return result('BLOCK', 'La política de enforcement es inválida.', [check(false, 'policy', audit.errors.join(' '), audit.path)]);
  const baseChecks = [check(true, 'policy', 'Política válida.', audit.path)];
  if (!command) return result('BLOCK', 'El comando no fue declarado; no se puede autorizar.', baseChecks.concat(check(false, 'command', 'Falta command.')));
  if (isSafeGitBranchCommand(command)) {
    return result('ALLOW', 'Creación de rama Git local permitida.', baseChecks.concat(check(true, 'git-branch', 'La operación sólo crea o cambia a una rama nueva.')), { command, mutation: true, gitBranch: true });
  }
  if ((EXTERNAL_COMMAND_RE.test(riskCommand) || EXTERNAL_COMMAND_RE.test(riskCommandForRules)) && input.explicitApproval !== true) {
    return result('BLOCK', 'El comando tiene efectos externos y requiere aprobación explícita.', baseChecks.concat(check(false, 'external-effect', command)));
  }
  if ((HIGH_RISK_COMMAND_RE.test(riskCommand) || HIGH_RISK_COMMAND_RE.test(riskCommandForRules)) && input.explicitApproval !== true) {
    return result('BLOCK', 'El comando puede destruir o reemplazar trabajo y requiere aprobación explícita.', baseChecks.concat(check(false, 'high-risk-command', command)));
  }
  if (isLocalWorkflowCommand(command) || isLocalWorkflowCommand(commandForRules)) {
    return result('ALLOW', 'Workflow local permitido; el cierre seguirá verificando el diff y el recibo de tests.', baseChecks.concat(check(true, 'local-workflow', 'Gestor de paquetes local; no requiere declarar rutas.')), { command, mutation: true, localWorkflow: true });
  }
  if (!isMutatingCommand(command)) return result('ALLOW', 'Comando de lectura o verificación; no modifica el repositorio según las reglas conocidas.', baseChecks.concat(check(true, 'command', 'Comando no mutante.')), { command, mutation: false });
  const paths = Array.isArray(input.paths) ? input.paths.map(String).filter(Boolean) : [];
  if (!paths.length && input.explicitApproval !== true) return result('BLOCK', 'El comando puede modificar archivos, pero no declara cuáles; requiere rutas o aprobación explícita.', baseChecks.concat(check(false, 'command-scope', 'No hay paths verificables.')), { command, mutation: true });
  const route = input.route || (paths.length > 5 ? 'FULL' : paths.length > 2 ? 'MICRO' : 'DIRECT');
  return preWrite(rootDir, { ...input, event: 'pre-write', tool: input.tool || 'bash', command, paths, route });
}

function readCheckpoint(rootDir) {
  const target = path.join(rootDir, 'docs', 'agamenon', 'logs', 'plan-checkpoint-latest.json');
  const relative = path.relative(rootDir, target).replaceAll('\\', '/');
  if (!fs.existsSync(target)) return { ok: false, path: relative, checkpoint: null, reason: 'No existe un checkpoint de plan.' };
  try {
    const checkpoint = JSON.parse(fs.readFileSync(target, 'utf8'));
    if (checkpoint.schema !== CHECKPOINT_SCHEMA || checkpoint.status !== 'PASS') return { ok: false, path: relative, checkpoint, reason: 'El checkpoint de plan no está en estado PASS.' };
    if (!checkpoint.featureId || !checkpoint.diffHash || !Array.isArray(checkpoint.artifacts) || !checkpoint.artifacts.length) {
      return { ok: false, path: relative, checkpoint, reason: 'El checkpoint no declara featureId, diffHash y artifacts.' };
    }
    const missingArtifact = checkpoint.artifacts.find((artifact) => {
      const absolute = path.resolve(rootDir, String(artifact));
      const artifactRelative = path.relative(rootDir, absolute);
      return !artifactRelative || artifactRelative === '..' || artifactRelative.startsWith(`..${path.sep}`) || !fs.existsSync(absolute);
    });
    if (missingArtifact) return { ok: false, path: relative, checkpoint, reason: `El artifact del checkpoint no existe: ${missingArtifact}.` };
    return { ok: true, path: relative, checkpoint, reason: 'Checkpoint PASS verificable.' };
  } catch (error) {
    return { ok: false, path: relative, checkpoint: null, reason: `El checkpoint es JSON inválido: ${error.message}.` };
  }
}

function readArchiveReceipt(rootDir) {
  const target = path.join(rootDir, 'docs', 'agamenon', 'logs', 'spec-archive-latest.json');
  const relative = path.relative(rootDir, target).replaceAll('\\', '/');
  if (!fs.existsSync(target)) return { ok: false, path: relative, receipt: null, reason: 'No existe un recibo de archive de spec.' };
  try {
    const receipt = JSON.parse(fs.readFileSync(target, 'utf8'));
    if (receipt.schema !== 'agamenon.spec-archive.v1' || receipt.status !== 'PASS') return { ok: false, path: relative, receipt, reason: 'El recibo de archive no está en estado PASS.' };
    if (!receipt.featureId || !receipt.diffHash || !Array.isArray(receipt.allowedPaths) || !Array.isArray(receipt.artifacts) || !receipt.artifacts.length) return { ok: false, path: relative, receipt, reason: 'El recibo de archive no declara alcance ni artifacts verificables.' };
    const missingArtifact = receipt.artifacts.find((artifact) => {
      const absolute = path.resolve(rootDir, String(artifact));
      const artifactRelative = path.relative(rootDir, absolute);
      return !artifactRelative || artifactRelative === '..' || artifactRelative.startsWith(`..${path.sep}`) || !fs.existsSync(absolute);
    });
    if (missingArtifact) return { ok: false, path: relative, receipt, reason: `El artifact del archive no existe: ${missingArtifact}.` };
    return { ok: true, path: relative, receipt, reason: 'Archive PASS verificable.' };
  } catch (error) {
    return { ok: false, path: relative, receipt: null, reason: `El recibo de archive es JSON inválido: ${error.message}.` };
  }
}

function baselineFiles(rootDir, featureId) {
  const target = path.join(rootDir, 'docs', 'agamenon', 'logs', `claim-${featureId}.json`);
  if (!fs.existsSync(target)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(target, 'utf8'));
    return Array.isArray(parsed.files) ? parsed.files.map(String) : [];
  } catch (_) {
    return [];
  }
}

function plannedClosure(rootDir, fingerprint, policy) {
  const roadmap = parseRoadmap(rootDir);
  if (!roadmap.items.length) return { ok: true, checks: [check(true, 'planning', 'Sin Master Roadmap; checkpoint no aplica.')], metadata: { configured: false } };

  const checks = [];
  const activeSpecs = findActiveSpecs(rootDir);
  const claimed = roadmap.items.filter((item) => item.status === 'claimed');
  const missingSpec = claimed.find((item) => !activeSpecs.some((name) => name.startsWith(`${item.id}-spec-`)));
  if (missingSpec) {
    checks.push(check(false, 'active-spec', `${missingSpec.id} está reclamada pero no tiene spec activa.`, roadmap.path));
    return { ok: false, checks, metadata: { configured: true, claimed: claimed.map((item) => item.id) } };
  }
  if (claimed.length) {
    const active = claimed.map((item) => `${item.id} (${item.meta?.owner || 'sin owner'})`).join(', ');
    checks.push(check(false, 'spec-closure', `La spec activa debe archivarse antes de cerrar: ${active}.`, roadmap.path));
    return { ok: policy?.mode !== 'block', checks, metadata: { configured: true, claimed: claimed.map((item) => item.id) } };
  }
  checks.push(check(true, 'spec-closure', 'No hay claims ni specs activas pendientes.', roadmap.path));

  const executionLine = fs.readFileSync(roadmap.path, 'utf8').match(/<!-- AGAMENON:EXECUTION (\{[\s\S]*?\}) -->/u);
  if (!executionLine) {
    const completed = roadmap.items.filter((item) => item.status === 'done');
    if (!completed.length) return { ok: true, checks, metadata: { configured: true, checkpointRequired: false } };
    const archive = readArchiveReceipt(rootDir);
    const latest = archive.receipt;
    const feature = completed.find((item) => item.id === latest?.featureId);
    const matchesDiff = Boolean(latest && latest.diffHash === fingerprint.hash);
    const relevantChanged = fingerprint.files.filter((file) => !baselineFiles(rootDir, latest?.featureId).includes(file) && !/^(?:\.agamenon\/|docs\/agamenon\/|graphify-out\/|\.codex\/|\.claude\/|AGENTS\.md$|CLAUDE\.md$|GEMINI\.md$)/iu.test(file));
    const outOfScope = latest?.allowedPaths?.length ? relevantChanged.filter((file) => !latest.allowedPaths.some((pattern) => matchesPattern(pattern, file))) : relevantChanged;
    const valid = archive.ok && Boolean(feature) && matchesDiff && outOfScope.length === 0;
    checks.push(check(valid, 'final-spec-scope', valid ? 'El diff final respeta la spec archivada.' : `${archive.reason}${outOfScope.length ? ` Fuera de alcance: ${outOfScope.join(', ')}.` : ''}`, archive.path));
    return { ok: valid, checks, metadata: { configured: true, checkpointRequired: false, outOfScope } };
  }
  let execution;
  try {
    execution = JSON.parse(executionLine[1]);
  } catch (_) {
    checks.push(check(false, 'runner', 'La configuración del runner no es JSON válido.', roadmap.path));
    return { ok: false, checks, metadata: { configured: true } };
  }
  const completed = roadmap.items.filter((item) => item.status === 'done' && item.meta?.plan);
  if (!completed.length) return { ok: true, checks, metadata: { configured: true, checkpointRequired: false, owner: execution.owner } };
  const checkpoint = readCheckpoint(rootDir);
  const latest = checkpoint.checkpoint;
  const featureIds = new Set(completed.map((item) => item.id));
  const matchesFeature = Boolean(latest && featureIds.has(latest.featureId));
  const matchesDiff = Boolean(latest && latest.diffHash === fingerprint.hash);
  const matchesOwner = !execution.owner || !latest || latest.owner === execution.owner;
  const valid = checkpoint.ok && matchesFeature && matchesDiff && matchesOwner;
  const detail = !checkpoint.ok
    ? checkpoint.reason
    : !matchesFeature ? 'El checkpoint no corresponde a una feature completada.'
      : !matchesDiff ? 'El checkpoint quedó obsoleto por cambios posteriores.'
        : !matchesOwner ? 'El checkpoint pertenece a otro owner.'
          : checkpoint.reason;
  const allowedPaths = Array.isArray(latest?.allowedPaths) ? latest.allowedPaths : [];
  const relevantChanged = fingerprint.files.filter((file) => !baselineFiles(rootDir, latest?.featureId).includes(file) && !/^(?:\.agamenon\/|docs\/agamenon\/|graphify-out\/|\.codex\/|\.claude\/|AGENTS\.md$|CLAUDE\.md$|GEMINI\.md$)/iu.test(file));
  const outOfScope = allowedPaths.length ? relevantChanged.filter((file) => !allowedPaths.some((pattern) => matchesPattern(pattern, file))) : [];
  const scopeValid = outOfScope.length === 0;
  if (!scopeValid) checks.push(check(false, 'final-spec-scope', `El diff final contiene archivos fuera de la spec: ${outOfScope.join(', ')}.`, checkpoint.path));
  checks.push(check(valid && scopeValid, 'plan-checkpoint', scopeValid ? detail : 'El checkpoint no puede cerrar cambios fuera del alcance.', checkpoint.path));
  return { ok: valid && scopeValid, checks, metadata: { configured: true, checkpointRequired: true, owner: execution.owner, featureId: latest?.featureId || null, outOfScope } };
}

function preWrite(rootDir, input) {
  const request = readRequest(input);
  const policyAudit = enforcement.inspectPolicy(rootDir);
  if (!policyAudit.ok) return result('BLOCK', 'La política de enforcement es inválida.', [check(false, 'policy', policyAudit.errors.join(' '), policyAudit.path)]);
  if (request.event !== 'pre-write') return result('BLOCK', `Evento no permitido: ${request.event}.`, [check(false, 'event', 'Se esperaba pre-write.')]);
  if (!ROUTES.has(request.route)) return result('BLOCK', 'La operación debe declarar route=NONE|DIRECT|MICRO|FULL.', [check(false, 'route', 'Route ausente o inválida.')]);
  if (request.route === 'NONE') return result('BLOCK', 'NONE no permite modificar archivos.', [check(false, 'route', 'La ruta NONE es sólo lectura.')]);

  const checks = [check(true, 'policy', 'Política válida.', policyAudit.path)];
  const protectedPatterns = policyAudit.policy.actions?.protectedPaths || [];
  const resolvedPaths = request.paths.map((candidate) => pathInfo(rootDir, candidate));
  const invalidPath = resolvedPaths.some((resolved) => !resolved.relative && !resolved.external);
  if (invalidPath) return result('BLOCK', 'La ruta apunta al root del repositorio o no es un archivo válido.', checks.concat(check(false, 'paths', 'Ruta no verificable.')));
  const externalPaths = resolvedPaths.filter((resolved) => resolved.external);
  const localPaths = resolvedPaths.filter((resolved) => !resolved.external).map((resolved) => resolved.relative);
  const normalizedPaths = resolvedPaths.map((resolved) => resolved.relative || resolved.absolute.replaceAll('\\', '/'));
  if (externalPaths.length && policyAudit.policy.actions?.crossRepositoryWrites === 'block') {
    return result('BLOCK', 'Las escrituras entre repositorios están deshabilitadas por la policy.', checks.concat(check(false, 'cross-repository', 'actions.crossRepositoryWrites=block.')));
  }
  if (externalPaths.length && !localPaths.length) {
    return result('ALLOW', 'Escritura entre repositorios permitida.', checks.concat(check(true, 'cross-repository', `Se permiten ${externalPaths.length} ruta(s) fuera del repositorio actual.`)), {
      route: request.route,
      paths: normalizedPaths,
      externalPaths: externalPaths.map((resolved) => resolved.absolute.replaceAll('\\', '/')),
      crossRepository: true
    });
  }
  const protectedHit = localPaths.find((candidate) => protectedPatterns.some((pattern) => matchesPattern(pattern, candidate)));
  if (protectedHit && !request.explicitApproval) return result('BLOCK', `${protectedHit} requiere autorización explícita.`, checks.concat(check(false, 'protected-path', 'Archivo protegido.')));
  if (request.tool.toLowerCase() === 'bash' && request.command && /\b(git\s+(commit|push)|npm\s+publish|\bdeploy\b)\b/iu.test(normalizeGitCommand(request.command)) && !request.explicitApproval) {
    return result('BLOCK', 'La acción externa requiere autorización explícita.', checks.concat(check(false, 'external-effect', 'Comando externo bloqueado.')));
  }
  if (request.route === 'DIRECT') return result('ALLOW', 'Cambio DIRECT válido; no requiere spec formal.', checks.concat(check(true, 'route', 'DIRECT permite continuar.')), { route: request.route, paths: normalizedPaths });

  const roadmap = parseRoadmap(rootDir);
  const claim = resolveClaim(request, roadmap);
  if (!OWNER_RE.test(claim.owner || '')) return result('BLOCK', 'MICRO/FULL requiere un owner válido.', checks.concat(check(false, 'owner', 'Owner ausente o inválido.')));
  if (!FEATURE_RE.test(claim.featureId || '')) return result('BLOCK', 'MICRO/FULL requiere featureId válido.', checks.concat(check(false, 'feature', 'Feature ausente o inválida.')));
  const item = roadmap.items.find((candidate) => candidate.id === claim.featureId);
  if (!item || item.status !== 'claimed' || item.meta?.owner !== claim.owner) {
    return result('BLOCK', 'La feature no está reclamada por el owner indicado.', checks.concat(check(false, 'claim', 'Claim/owner inválido.', roadmap.path)), { route: request.route, featureId: claim.featureId, owner: claim.owner });
  }
  const spec = findSpec(rootDir, claim.featureId);
  if (!spec) return result('BLOCK', 'Falta la micro-spec activa.', checks.concat(check(false, 'active-spec', 'No existe spec activa.', roadmap.path)));
  checks.push(check(true, 'claim', 'Claim y owner válidos.', roadmap.path));
  checks.push(check(true, 'active-spec', `Spec activa: ${spec.filename}.`, spec.path));
  const scope = scopeCheck(rootDir, { ...request, paths: localPaths }, spec);
  checks.push(scope);
  if (!scope.ok) return result('BLOCK', scope.detail, checks, { route: request.route, featureId: claim.featureId, owner: claim.owner });
  return result('ALLOW', 'Cambio dentro de una spec reclamada y de su alcance.', checks, { route: request.route, featureId: claim.featureId, owner: claim.owner, claimSource: claim.source, paths: normalizedPaths, crossRepository: externalPaths.length > 0 });
}

function postWrite(rootDir, input = {}) {
  if (!shouldInspectPostWrite(input)) {
    return result('ALLOW', 'Post-write ligero: la herramienta o el comando no puede modificar archivos.', [], { event: 'post-write', skipped: true, changedFiles: [] });
  }
  const policyAudit = enforcement.inspectPolicy(rootDir);
  if (!policyAudit.ok) return result('BLOCK', 'La política de enforcement es inválida.', [check(false, 'policy', policyAudit.errors.join(' '), policyAudit.path)]);
  const fingerprint = testRunner.diffFingerprint(rootDir);
  const checks = [
    check(true, 'policy', 'Política válida.', policyAudit.path),
    check(true, 'diff', fingerprint.files.length ? `Cambios detectados: ${fingerprint.files.length}.` : 'No hay cambios relevantes en el repositorio.', fingerprint.hash)
  ];
  if (!fingerprint.files.length) {
    return result('ALLOW', 'Post-write sin cambios relevantes; no hay evidencia que invalidar.', checks, { event: 'post-write', diffHash: fingerprint.hash, changedFiles: [] });
  }
  const receipt = testRunner.readFreshReceipt(rootDir);
  checks.push(check(receipt.ok, 'fresh-test-receipt', receipt.ok ? receipt.reason : 'El recibo anterior queda invalidado por el cambio posterior.', receipt.path));
  return result(
    'ALLOW',
    receipt.ok ? 'Post-write conserva un recibo fresco.' : 'Post-write invalidó la evidencia previa; el cierre deberá ejecutar el plan de tests otra vez.',
    checks,
    {
      event: 'post-write',
      diffHash: fingerprint.hash,
      changedFiles: fingerprint.files,
      evidenceInvalidated: !receipt.ok,
      requiresFreshReceipt: policyAudit.policy?.mode === 'block'
    }
  );
}

function outputArtifactCheck(rootDir, input, policy) {
  const candidate = input?.outputArtifact || input?.output_artifact;
  if (!candidate) return null;
  try {
    let artifact = candidate;
    if (typeof candidate === 'string') {
      const relative = relativePath(rootDir, candidate);
      if (!relative) return check(false, 'output-artifact', 'La ruta del artefacto output.v2 sale del repositorio.');
      const target = path.join(rootDir, relative);
      artifact = JSON.parse(fs.readFileSync(target, 'utf8'));
    }
    const validation = output.validateArtifact(artifact, policy);
    return check(validation.ok, 'output-artifact', validation.ok ? 'Artefacto output.v2 válido.' : validation.errors.join('; '));
  } catch (error) {
    return check(false, 'output-artifact', `No se pudo validar el artefacto output.v2: ${error.message}`);
  }
}

function runtimeOutputCheck(rootDir, input, policy) {
  if (typeof input?.lastAssistantMessage !== 'string') return null;
  const requestKey = input.runtimeOutputKey || runtimeOutputKey(input, input.lastAssistantMessage);
  const existing = requestKey ? readRuntimeArtifact(rootDir) : null;
  if (existing?.metadata?.runtimeOutputKey === requestKey) {
    const artifactFile = output.artifactPath(rootDir, RUNTIME_OUTPUT_FILENAME);
    return {
      check: check(true, 'output-runtime', 'La respuesta final ya estaba capturada para este turno; se omitió la escritura duplicada.', path.relative(rootDir, artifactFile).replaceAll('\\', '/')),
      artifactPath: path.relative(rootDir, artifactFile).replaceAll('\\', '/'),
      deduplicated: true
    };
  }
  const finalized = output.finalizeAssistantMessage(input.lastAssistantMessage, policy, {
    operation: input.event === 'SubagentStop' ? 'runtime.subagent-stop' : 'runtime.stop',
    source: input.runtime || 'hook',
    sessionId: input.sessionId,
    turnId: input.turnId,
    model: input.model,
    transcriptPath: input.transcriptPath,
    agentTranscriptPath: input.agentTranscriptPath,
    version: require('./package.json').version
  });
  if (!finalized.ok) {
    return { check: check(false, 'output-runtime', `La respuesta final no cumple el perfil de salida: ${finalized.errors.join('; ')}`), artifactPath: null };
  }
  if (requestKey) finalized.artifact.metadata.runtimeOutputKey = requestKey;
  const artifactFile = output.writeArtifact(rootDir, finalized.artifact, RUNTIME_OUTPUT_FILENAME);
  return {
    check: check(true, 'output-runtime', 'La respuesta final fue capturada y validada como output.v2.', path.relative(rootDir, artifactFile).replaceAll('\\', '/')),
    artifactPath: path.relative(rootDir, artifactFile).replaceAll('\\', '/')
  };
}

function stop(rootDir, input = {}) {
  const policyAudit = enforcement.inspectPolicy(rootDir);
  if (!policyAudit.ok) return result('BLOCK', 'La política de enforcement es inválida.', [check(false, 'policy', policyAudit.errors.join(' '), policyAudit.path)]);
  const fingerprint = testRunner.diffFingerprint(rootDir);
  const checks = [
    check(true, 'policy', 'Política válida.', policyAudit.path),
    check(true, 'diff', fingerprint.files.length ? `Cambios relevantes: ${fingerprint.files.length}.` : 'No hay cambios relevantes en el repositorio.', fingerprint.hash)
  ];
  const artifactCheck = outputArtifactCheck(rootDir, input, output.readPolicy(rootDir));
  if (artifactCheck) {
    checks.push(artifactCheck);
    if (!artifactCheck.ok) return result('BLOCK', 'El cierre requiere un artefacto output.v2 válido.', checks, { diffHash: fingerprint.hash });
  }
  const runtime = runtimeOutputCheck(rootDir, input, output.readPolicy(rootDir));
  if (runtime) {
    checks.push(runtime.check);
    if (!runtime.check.ok) return result('BLOCK', 'El cierre requiere una respuesta final que cumpla el perfil de salida.', checks, { diffHash: fingerprint.hash });
  }
  const planning = plannedClosure(rootDir, fingerprint, policyAudit.policy);
  checks.push(...planning.checks);
  if (!planning.ok) return result('BLOCK', 'El cierre requiere cerrar la spec y el plan antes de detenerse.', checks, planning.metadata);
  if (!fingerprint.files.length) return result('ALLOW', 'No hay cambios relevantes; el cierre puede continuar.', checks, { diffHash: fingerprint.hash, changedFiles: [] });
  const receipt = testRunner.readFreshReceipt(rootDir);
  if (policyAudit.policy?.mode !== 'block') {
    if (!receipt.receipt) return result('ALLOW', `La política está en modo ${policyAudit.policy?.mode || 'warn'}; el cierre no bloquea por recibo ausente.`, checks, { diffHash: fingerprint.hash, changedFiles: fingerprint.files, mode: policyAudit.policy?.mode || 'warn' });
  }
  checks.push(check(receipt.ok, 'fresh-test-receipt', receipt.reason, receipt.path));
  if (!receipt.ok) return result('BLOCK', 'El cierre requiere un recibo PASS fresco ligado al diff actual.', checks, { receipt: receipt.receipt || null });
  return result('ALLOW', 'El cierre tiene un recibo PASS fresco ligado al diff actual.', checks, { receipt: receipt.receipt, diffHash: fingerprint.hash, changedFiles: fingerprint.files });
}

function outputOnlyStop(rootDir, input = {}) {
  let policy;
  try {
    policy = output.readPolicy(rootDir);
  } catch (error) {
    return result('BLOCK', 'La validación de output está mal configurada.', [check(false, 'output-policy', error.message)]);
  }
  const checks = [];
  const artifactCheck = outputArtifactCheck(rootDir, input, policy);
  if (artifactCheck) {
    checks.push(artifactCheck);
    if (!artifactCheck.ok) return result('BLOCK', 'La respuesta final no cumple el contrato de output.', checks);
  }
  const runtime = runtimeOutputCheck(rootDir, input, policy);
  if (runtime) {
    checks.push(runtime.check);
    if (!runtime.check.ok) return result('BLOCK', 'La respuesta final no cumple el contrato de output.', checks);
  }
  if (!checks.length) checks.push(check(true, 'output-only', 'No hay respuesta final adjunta; no se ejecutan otros gates de runtime.'));
  return result('ALLOW', 'Runtime relajado: sólo queda activa la validación de output.', checks, { outputOnly: true });
}

module.exports = { outputOnlyStop, plannedClosure, postWrite, preCommand, preWrite, readRequest, readCheckpoint, sessionStart, specScope, stop };
