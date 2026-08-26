'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const output = require('./output');

const RECEIPT_SCHEMA = 'agamenon.test-receipt.v1';
const DESIGN_SCHEMA = 'agamenon.test-design.v1';
const DESIGN_PATH = path.join('docs', 'agamenon', 'test-design.json');
const IGNORED_PREFIXES = ['docs/agamenon/logs/', 'graphify-out/'];
const DEFAULT_LIMITS = Object.freeze({ timeoutMs: 15 * 60 * 1000, maxBufferBytes: 20 * 1024 * 1024 });

function normalizedPath(rootDir, filePath) {
  return path.relative(rootDir, filePath).replaceAll('\\', '/');
}

function ignoredPath(relativePath) {
  return IGNORED_PREFIXES.some((prefix) => relativePath === prefix.slice(0, -1) || relativePath.startsWith(prefix));
}

function collectFiles(rootDir, currentDir = rootDir, files = []) {
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true }).sort((left, right) => left.name.localeCompare(right.name))) {
    const absolute = path.join(currentDir, entry.name);
    const relative = normalizedPath(rootDir, absolute);
    if (ignoredPath(relative) || entry.name === '.git' || entry.name === 'node_modules') continue;
    if (entry.isDirectory()) collectFiles(rootDir, absolute, files);
    else if (entry.isFile()) files.push(relative);
  }
  return files;
}

function git(rootDir, args) {
  return spawnSync('git', args, { cwd: rootDir, encoding: 'utf8', windowsHide: true, maxBuffer: 20 * 1024 * 1024 });
}

function hashParts(parts) {
  const hash = crypto.createHash('sha256');
  for (const part of parts) {
    if (Buffer.isBuffer(part)) hash.update(part);
    else hash.update(String(part));
    hash.update('\0');
  }
  return hash.digest('hex');
}

function diffFingerprint(rootDir) {
  const status = git(rootDir, ['status', '--porcelain=v1', '--untracked-files=all', '--']);
  const diff = git(rootDir, ['diff', '--no-ext-diff', '--binary', 'HEAD', '--', '.', ':(exclude)docs/agamenon/logs/**', ':(exclude)graphify-out/**']);
  if (status.status === 0 && diff.status === 0) {
    const statusLines = String(status.stdout || '').split(/\r?\n/u).filter(Boolean);
    const entries = statusLines.map((line) => ({ raw: line, file: line.slice(3).trim().replace(/^"|"$/gu, '') })).filter((entry) => entry.file && !ignoredPath(entry.file));
    const relevantStatus = entries.map((entry) => entry.raw);
    const changedFiles = entries.map((entry) => entry.file);
    const untrackedFiles = entries.filter((entry) => entry.raw.startsWith('?? ')).map((entry) => entry.file);
    const parts = ['git', relevantStatus.join('\n'), diff.stdout || ''];
    for (const file of untrackedFiles) {
      const absolute = path.join(rootDir, file);
      if (fs.existsSync(absolute) && fs.statSync(absolute).isFile()) parts.push(file, fs.readFileSync(absolute));
    }
    return { hash: hashParts(parts), files: changedFiles, source: 'git' };
  }

  const files = collectFiles(rootDir);
  const parts = ['filesystem'];
  for (const file of files) {
    const absolute = path.join(rootDir, file);
    parts.push(file, fs.readFileSync(absolute));
  }
  return { hash: hashParts(parts), files, source: 'filesystem' };
}

function receiptPath(rootDir) {
  return path.join(rootDir, 'docs', 'agamenon', 'logs', 'test-receipt-latest.json');
}

function readFreshReceipt(rootDir) {
  const target = receiptPath(rootDir);
  const relative = path.relative(rootDir, target);
  if (!fs.existsSync(target)) return { ok: false, path: relative, reason: 'No existe un recibo de test.' };
  let receipt;
  try {
    receipt = JSON.parse(fs.readFileSync(target, 'utf8'));
  } catch (error) {
    return { ok: false, path: relative, reason: `El recibo de test es JSON inválido: ${error.message}.` };
  }
  const required = ['command', 'commands', 'diffHash', 'startedAt', 'finishedAt', 'status', 'artifacts', 'source'];
  const missing = required.filter((field) => receipt[field] === undefined || receipt[field] === null || receipt[field] === '');
  if (receipt.schema !== RECEIPT_SCHEMA) return { ok: false, path: relative, receipt, reason: `Schema de recibo inválido: se esperaba ${RECEIPT_SCHEMA}.` };
  if (missing.length) return { ok: false, path: relative, receipt, reason: `El recibo no contiene: ${missing.join(', ')}.` };
  if (receipt.status !== 'PASS') return { ok: false, path: relative, receipt, reason: `El último test terminó en ${receipt.status}.` };
  if (!Array.isArray(receipt.artifacts) || receipt.artifacts.length === 0) return { ok: false, path: relative, receipt, reason: 'El recibo no declara artifacts verificables.' };
  if (!Array.isArray(receipt.commands) || receipt.commands.length === 0) return { ok: false, path: relative, receipt, reason: 'El recibo no declara comandos reproducibles.' };
  const missingArtifact = receipt.artifacts.find((artifact) => {
    const absolute = path.resolve(rootDir, String(artifact));
    const artifactRelative = path.relative(rootDir, absolute);
    return !artifactRelative || artifactRelative === '..' || artifactRelative.startsWith(`..${path.sep}`) || !fs.existsSync(absolute);
  });
  if (missingArtifact) return { ok: false, path: relative, receipt, reason: `El artifact declarado no existe o está fuera del repositorio: ${missingArtifact}.` };
  const reportArtifact = receipt.artifacts.find((artifact) => /test-latest\.json$/u.test(String(artifact)));
  if (!reportArtifact) return { ok: false, path: relative, receipt, reason: 'El recibo no declara el reporte result.v1 de test.' };
  try {
    const report = JSON.parse(fs.readFileSync(path.resolve(rootDir, reportArtifact), 'utf8'));
    if (report.schema !== output.SCHEMA || report.status !== 'PASS') return { ok: false, path: relative, receipt, reason: 'El reporte result.v1 no confirma un test PASS.' };
    if (report.metadata?.diffHash !== receipt.diffHash || JSON.stringify(report.metadata?.commands || []) !== JSON.stringify(receipt.commands)) {
      return { ok: false, path: relative, receipt, reason: 'El reporte result.v1 no coincide con el recibo.' };
    }
  } catch (error) {
    return { ok: false, path: relative, receipt, reason: `No se pudo verificar el reporte de test: ${error.message}.` };
  }
  if (receipt.source !== 'explicit-command') {
    const { policy } = readTestPolicy(rootDir);
    const allowed = new Set(Array.isArray(policy.tests?.allowedCommands) ? policy.tests.allowedCommands.map((command) => String(command).trim()) : []);
    const unauthorized = receipt.commands.find((command) => !allowed.has(String(command).trim()));
    if (unauthorized) return { ok: false, path: relative, receipt, reason: `El recibo usa un comando fuera de allowlist: ${unauthorized}.` };
  }
  const current = diffFingerprint(rootDir);
  if (receipt.diffHash !== current.hash) return { ok: false, path: relative, receipt, fingerprint: current, reason: 'El recibo quedó obsoleto: el diff actual no coincide.' };
  return { ok: true, path: relative, receipt, fingerprint: current, reason: 'Recibo PASS fresco y ligado al diff actual.' };
}

function tail(value, limit = 80) {
  return String(value || '').split(/\r?\n/u).slice(-limit).join('\n').trim();
}

function matchesPath(pattern, candidate) {
  const normalizedPattern = String(pattern || '').replaceAll('\\', '/').replace(/^\.\//u, '');
  const normalizedCandidate = String(candidate || '').replaceAll('\\', '/');
  let source = normalizedPattern.replace(/[.+^${}()|[\]\\]/gu, '\\$&');
  source = source.replace(/\*\*\//gu, '(?:.*/)?').replace(/\*\*/gu, '.*').replace(/\*/gu, '[^/]*');
  return new RegExp(`^${source}$`, 'u').test(normalizedCandidate);
}

function commandText(command) {
  if (typeof command === 'string') return command;
  if (!Array.isArray(command) || !command.length) return '';
  return command.map((part) => {
    const value = String(part);
    return /[\s"']/u.test(value) ? `"${value.replaceAll('"', '\\"')}"` : value;
  }).join(' ');
}

function readTestPolicy(rootDir) {
  const policyPath = path.join(rootDir, '.agamenon', 'enforcement-policy.json');
  if (!fs.existsSync(policyPath)) throw new Error('Falta .agamenon/enforcement-policy.json; ejecuta init.');
  try {
    return { policyPath, policy: JSON.parse(fs.readFileSync(policyPath, 'utf8')) };
  } catch (error) {
    throw new Error(`La policy de enforcement es JSON inválido: ${error.message}.`);
  }
}

function designPath(rootDir, policy = null) {
  return path.join(rootDir, policy?.tests?.design?.path || DESIGN_PATH);
}

function validateDesign(input = {}, policy = {}) {
  const value = input && typeof input === 'object' ? input : {};
  const errors = [];
  const levels = new Set(['unit', 'contract', 'integration', 'business', 'e2e', 'security', 'performance']);
  if (value.schema !== DESIGN_SCHEMA) errors.push(`schema debe ser ${DESIGN_SCHEMA}.`);
  if (value.version !== 1) errors.push('version debe ser 1.');
  for (const field of ['title', 'objective']) if (typeof value[field] !== 'string' || !value[field].trim()) errors.push(`${field} es obligatorio.`);
  if (!['DIRECT', 'MICRO', 'FULL'].includes(value.route)) errors.push('route debe ser DIRECT, MICRO o FULL.');
  if (!Array.isArray(value.businessOutcomes)) errors.push('businessOutcomes debe ser un arreglo.');
  if (!Array.isArray(value.cases)) errors.push('cases debe ser un arreglo.');
  const minimumOutcomes = Number.isInteger(policy.tests?.design?.minimumBusinessOutcomes) ? policy.tests.design.minimumBusinessOutcomes : 0;
  const minimumCases = policy.tests?.design?.minimumCases || {};
  if (Array.isArray(value.businessOutcomes) && value.businessOutcomes.length < minimumOutcomes) errors.push(`Se requieren al menos ${minimumOutcomes} resultado(s) de negocio.`);
  const caseCounts = {};
  const outcomeIds = new Set();
  for (const outcome of value.businessOutcomes || []) {
    if (!outcome?.id || !outcome?.actor || !outcome?.outcome || !outcome?.acceptance) errors.push('Cada resultado de negocio requiere id, actor, outcome y acceptance.');
    else if (outcomeIds.has(String(outcome.id))) errors.push(`Resultado de negocio duplicado: ${outcome.id}.`);
    else outcomeIds.add(String(outcome.id));
  }
  const caseIds = new Set();
  for (const testCase of value.cases || []) {
    if (!testCase?.id || !levels.has(testCase.level) || !testCase?.objective || !testCase?.expected || !testCase?.automation) {
      errors.push('Cada caso requiere id, level válido, objective, expected y automation.');
    }
    if (testCase?.id && caseIds.has(String(testCase.id))) errors.push(`Caso de prueba duplicado: ${testCase.id}.`);
    else if (testCase?.id) caseIds.add(String(testCase.id));
    if (testCase?.level === 'business' && (!testCase.businessOutcome || !outcomeIds.has(String(testCase.businessOutcome)))) {
      errors.push(`El caso de negocio ${testCase.id || '(sin id)'} debe referenciar un businessOutcome válido.`);
    }
    if (testCase?.level) caseCounts[testCase.level] = (caseCounts[testCase.level] || 0) + 1;
  }
  for (const [level, minimum] of Object.entries(minimumCases)) {
    if (Number(minimum) > 0 && (caseCounts[level] || 0) < Number(minimum)) errors.push(`Se requieren al menos ${minimum} caso(s) de nivel ${level}.`);
  }
  return { ok: errors.length === 0, errors, value, caseCounts };
}

function readTestDesign(rootDir) {
  const { policy } = readTestPolicy(rootDir);
  const target = designPath(rootDir, policy);
  const relative = path.relative(rootDir, target).replaceAll('\\', '/');
  if (!fs.existsSync(target)) return { ok: false, path: relative, design: null, reason: 'No existe un diseño de pruebas de negocio.' };
  try {
    const design = JSON.parse(fs.readFileSync(target, 'utf8'));
    const validation = validateDesign(design, policy);
    return { ok: validation.ok, path: relative, design, validation, reason: validation.ok ? 'Diseño de pruebas válido.' : validation.errors.join(' ') };
  } catch (error) {
    return { ok: false, path: relative, design: null, reason: `El diseño de pruebas es JSON inválido: ${error.message}.` };
  }
}

function mergeArrayValues(existing, incoming) {
  const result = Array.isArray(existing) ? existing.map((item) => item) : [];
  const positions = new Map();
  for (let index = 0; index < result.length; index += 1) {
    const item = result[index];
    const key = item && typeof item === 'object' && item.id !== undefined
      ? `id:${String(item.id)}`
      : `value:${JSON.stringify(item)}`;
    if (!positions.has(key)) positions.set(key, index);
  }
  for (const item of Array.isArray(incoming) ? incoming : []) {
    const key = item && typeof item === 'object' && item.id !== undefined
      ? `id:${String(item.id)}`
      : `value:${JSON.stringify(item)}`;
    const position = positions.get(key);
    if (position === undefined) {
      positions.set(key, result.length);
      result.push(item);
    } else if (item && typeof item === 'object' && !Array.isArray(item) && result[position] && typeof result[position] === 'object' && !Array.isArray(result[position])) {
      result[position] = { ...result[position], ...item };
    }
  }
  return result;
}

function mergeTestDesign(existing, incoming) {
  if (!existing) return { ...incoming, schema: DESIGN_SCHEMA, version: 1 };
  const design = { ...existing, ...incoming, schema: DESIGN_SCHEMA, version: 1 };
  for (const key of new Set([...Object.keys(existing), ...Object.keys(incoming)])) {
    if (Array.isArray(existing[key]) || Array.isArray(incoming[key])) {
      design[key] = mergeArrayValues(existing[key], incoming[key]);
    }
  }
  return design;
}

function writeTestDesign(rootDir, input) {
  const { policy } = readTestPolicy(rootDir);
  const target = designPath(rootDir, policy);
  let existing = null;
  if (fs.existsSync(target)) {
    try {
      existing = JSON.parse(fs.readFileSync(target, 'utf8'));
    } catch (error) {
      throw new Error(`No se actualizó el diseño canónico porque su JSON es inválido: ${error.message}.`);
    }
  }
  const design = mergeTestDesign(existing, input);
  const validation = validateDesign(design, policy);
  if (!validation.ok) throw new Error(validation.errors.join(' '));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(design, null, 2)}\n`, 'utf8');
  return {
    path: path.relative(rootDir, target).replaceAll('\\', '/'),
    design,
    validation,
    merged: Boolean(existing)
  };
}

function diagnose(rootDir) {
  const { policy } = readTestPolicy(rootDir);
  const packagePath = path.join(rootDir, 'package.json');
  let packageJson = {};
  if (fs.existsSync(packagePath)) {
    try { packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8')); } catch (_) { packageJson = {}; }
  }
  const files = collectFiles(rootDir);
  const testFiles = files.filter((file) => /(?:^|\/)(?:test|tests|__tests__|e2e|spec)(?:\/|\.)/iu.test(file) || /\.(?:test|spec)\.[a-z0-9]+$/iu.test(file));
  const scripts = packageJson.scripts || {};
  const frameworks = [
    ['node:test', files.some((file) => file.endsWith('.test.js')) || /node --test/iu.test(Object.values(scripts).join(' '))],
    ['jest', /jest/iu.test(Object.values(scripts).join(' ')) || files.some((file) => /jest\.config/iu.test(file))],
    ['vitest', /vitest/iu.test(Object.values(scripts).join(' ')) || files.some((file) => /vitest\.config/iu.test(file))],
    ['playwright', /playwright/iu.test(Object.values(scripts).join(' ')) || files.some((file) => /playwright/iu.test(file))],
    ['cypress', /cypress/iu.test(Object.values(scripts).join(' ')) || files.some((file) => /cypress/iu.test(file))]
  ].filter(([, found]) => found).map(([name]) => name);
  const design = readTestDesign(rootDir);
  const gaps = [];
  if (!scripts.test) gaps.push('Falta script test.');
  if (!testFiles.length) gaps.push('No se detectaron archivos de prueba.');
  if (!design.ok) gaps.push(design.reason);
  return {
    schema: 'agamenon.test-diagnosis.v1',
    scripts: Object.keys(scripts),
    frameworks,
    testFiles: testFiles.slice(0, 200),
    testFileCount: testFiles.length,
    design,
    gaps,
    recommendations: [
      'Cubrir lógica con unit y contratos.',
      'Cubrir integraciones reales con datos representativos.',
      'Definir resultados de negocio y casos que representen el flujo del usuario final.',
      'Agregar al menos un caso negativo y uno de repetición/idempotencia para cada flujo crítico.'
    ],
    policy: policy.tests?.design || null
  };
}

function diagnoseEnvelope(diagnosis) {
  const status = diagnosis.gaps.length ? 'BLOCKED' : 'PASS';
  return {
    schema: output.SCHEMA,
    status,
    decision: status === 'PASS' ? 'La base de pruebas tiene diagnóstico suficiente.' : 'La base de pruebas tiene brechas antes de confiar en el flujo.',
    recommendation: status === 'PASS' ? 'Diseñar y ejecutar la matriz apropiada para el cambio.' : 'Resolver las brechas y crear el diseño de pruebas de negocio.',
    benefits: ['Hace visibles las capas que faltan.', 'Evita confundir pruebas unitarias con confianza de usuario final.'],
    risks: diagnosis.gaps.slice(0, 3).map((gap) => ({ description: gap, mitigation: 'Ejecutar test diagnose y test design después de corregir.' })),
    technical_required: false,
    technical_basis: [],
    next_action: status === 'PASS' ? 'Ejecutar `test design` para el flujo que se va a cambiar.' : 'Corregir las brechas del diagnóstico.',
    evidence: [{ path: 'package.json', label: 'scripts del proyecto' }],
    artifacts: [],
    metadata: { diagnosis }
  };
}

function designEnvelope(result) {
  return {
    schema: output.SCHEMA,
    status: 'PASS',
    decision: 'El diseño de pruebas técnicas y de negocio quedó validado.',
    recommendation: 'Crear o actualizar los casos automatizados descritos en la matriz.',
    benefits: ['Relaciona cada prueba con un resultado de negocio.', 'Define cobertura mínima por nivel.', 'Permite revisar el flujo desde la perspectiva del usuario.'],
    risks: [],
    technical_required: false,
    technical_basis: [],
    next_action: 'Ejecutar `test plan` y `test run` después de implementar los casos.',
    evidence: [{ path: result.path, label: 'diseño de pruebas' }],
    artifacts: [result.path],
    metadata: { design: result.design, caseCounts: result.validation.caseCounts, mergedExisting: result.merged === true }
  };
}

function selectTestPlan(rootDir, requestedProfile = null) {
  const { policyPath, policy } = readTestPolicy(rootDir);
  const profiles = policy.tests?.profiles || {};
  const fingerprint = diffFingerprint(rootDir);
  const profileNames = ['fast', 'balanced', 'full'];
  if (requestedProfile && !profileNames.includes(requestedProfile)) throw new Error(`Perfil inválido: ${requestedProfile}. Usa fast, balanced o full.`);

  let profile = requestedProfile || 'fast';
  const matchedTriggers = [];
  if (!requestedProfile) {
    for (const trigger of Array.isArray(policy.tests?.triggers) ? policy.tests.triggers : []) {
      if (!profileNames.includes(trigger?.profile) || !Array.isArray(trigger.paths)) continue;
      const matches = fingerprint.files.filter((file) => trigger.paths.some((pattern) => matchesPath(pattern, file)));
      if (matches.length) {
        matchedTriggers.push({ profile: trigger.profile, paths: trigger.paths, matches });
        if (profileNames.indexOf(trigger.profile) > profileNames.indexOf(profile)) profile = trigger.profile;
      }
    }
  }

  const definition = profiles[profile];
  const commands = Array.isArray(definition?.commands) ? definition.commands.map(commandText).filter(Boolean) : [];
  if (!commands.length) throw new Error(`El perfil ${profile} no tiene comandos declarados en ${path.relative(rootDir, policyPath)}.`);
  const allowed = new Set(Array.isArray(policy.tests?.allowedCommands) ? policy.tests.allowedCommands.map((command) => String(command).trim()) : []);
  const unauthorized = commands.filter((command) => !allowed.has(command));
  if (unauthorized.length) throw new Error(`El perfil ${profile} contiene comandos fuera de allowlist: ${unauthorized.join(', ')}.`);
  const limits = executionLimits(policy);
  return {
    schema: 'agamenon.test-plan.v1',
    profile,
    commands,
    changedFiles: fingerprint.files,
    diffHash: fingerprint.hash,
    fingerprintSource: fingerprint.source,
    matchedTriggers,
    source: requestedProfile ? 'explicit-profile' : 'policy-triggers',
    policy: path.relative(rootDir, policyPath),
    allowedCommands: [...allowed],
    limits
  };
}

function testPlanEnvelope(plan, rootDir = process.cwd()) {
  let design = null;
  try { design = readTestDesign(rootDir); } catch (_) { design = null; }
  return {
    schema: output.SCHEMA,
    status: 'PASS',
    decision: `El plan de test seleccionó el perfil ${plan.profile}.`,
    recommendation: plan.profile === 'full' && !design?.ok ? 'Crear `test design` antes de solicitar release; luego ejecutar `test run`.' : 'Ejecutar `test run` para producir el recibo ligado al diff.',
    benefits: ['Selecciona la suite según los archivos afectados.', 'Permite reproducir el mismo plan en CI.'],
    risks: [],
    technical_required: false,
    technical_basis: [],
    next_action: 'Ejecutar `test run`.',
    evidence: [{ path: plan.policy, label: 'policy de enforcement' }],
    artifacts: [],
    metadata: { plan, design }
  };
}

function executionLimits(policy = {}) {
  const limits = policy.tests?.limits || {};
  return {
    timeoutMs: Number.isInteger(limits.timeoutMs) && limits.timeoutMs >= 1000 ? limits.timeoutMs : DEFAULT_LIMITS.timeoutMs,
    maxBufferBytes: Number.isInteger(limits.maxBufferBytes) && limits.maxBufferBytes >= 1024 ? limits.maxBufferBytes : DEFAULT_LIMITS.maxBufferBytes
  };
}

function executeCommand(rootDir, commandLine, limits = DEFAULT_LIMITS) {
  return spawnSync(commandLine, {
    cwd: rootDir,
    encoding: 'utf8',
    shell: true,
    windowsHide: true,
    timeout: limits.timeoutMs,
    maxBuffer: limits.maxBufferBytes
  });
}

function runCommand(rootDir, commandLine, options = {}) {
  const { policy } = readTestPolicy(rootDir);
  const limits = executionLimits(policy);
  const command = commandText(commandLine);
  const allowed = new Set(Array.isArray(policy.tests?.allowedCommands) ? policy.tests.allowedCommands.map((value) => String(value).trim()) : []);
  if (options.requireAllowlist !== false && !allowed.has(command)) {
    throw new Error(`Comando fuera de allowlist: ${command}.`);
  }
  return { result: executeCommand(rootDir, command, limits), command, limits, allowlisted: allowed.has(command) };
}

function runTest(rootDir, commandLine = null, profile = null) {
  const explicitCommand = Boolean(commandLine);
  const explicitFingerprint = explicitCommand ? diffFingerprint(rootDir) : null;
  const plan = explicitCommand
    ? {
        schema: 'agamenon.test-plan.v1',
        profile: profile || 'balanced',
        commands: [commandLine],
        changedFiles: explicitFingerprint.files,
        diffHash: explicitFingerprint.hash,
        fingerprintSource: explicitFingerprint.source,
        matchedTriggers: [],
        source: 'explicit-command',
        policy: path.join('.agamenon', 'enforcement-policy.json'),
        limits: executionLimits(readTestPolicy(rootDir).policy),
        allowedCommands: readTestPolicy(rootDir).policy.tests?.allowedCommands || []
      }
    : selectTestPlan(rootDir, profile);
  const startedAt = new Date().toISOString();
  const outputs = [];
  let failure = null;
  for (const command of plan.commands) {
    const result = executeCommand(rootDir, command, plan.limits);
    outputs.push({ command, stdout: result.stdout || '', stderr: result.stderr || '', status: result.status, error: result.error?.message || null });
    if (result.error || result.status !== 0) {
      failure = result;
      break;
    }
  }
  const stdout = outputs.map((item) => `[${item.command}]\n${item.stdout}`).join('\n');
  const stderr = outputs.map((item) => `[${item.command}]\n${item.stderr}`).join('\n');
  const passed = !failure;
  const reportDir = path.join(rootDir, 'docs', 'agamenon', 'logs');
  const reportPath = path.join(reportDir, 'test-latest.json');
  const logPath = path.join(reportDir, 'test-latest.log');
  const receiptFilePath = receiptPath(rootDir);
  fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(logPath, `${stdout}\n${stderr}`.trim() + '\n', 'utf8');
  const finishedAt = new Date().toISOString();
  const fingerprint = diffFingerprint(rootDir);
  const command = plan.commands.join(' && ');
  const receipt = {
    schema: RECEIPT_SCHEMA,
    command,
    commands: plan.commands,
    profile: plan.profile,
    diffHash: fingerprint.hash,
    changedFiles: fingerprint.files,
    startedAt,
    finishedAt,
    status: passed ? 'PASS' : failure.error ? 'BLOCKED' : 'FAIL',
    artifacts: [path.relative(rootDir, reportPath), path.relative(rootDir, logPath)],
    source: plan.source,
    limits: plan.limits
  };
  const envelope = {
    schema: output.SCHEMA,
    status: passed ? 'PASS' : failure.error ? 'BLOCKED' : 'FAIL',
    decision: passed ? `La suite ${plan.profile} terminó correctamente.` : `La suite ${plan.profile} no habilita el siguiente gate.`,
    recommendation: passed ? 'Continuar con el gate siguiente.' : 'Corregir la causa y repetir la suite.',
    benefits: passed ? ['Conserva evidencia reproducible.', 'Reduce riesgo antes de release.'] : ['Conserva el fallo para diagnóstico.', 'Evita avanzar con evidencia incompleta.'],
    risks: passed ? [] : [{ description: 'La ejecución del plan de prueba terminó con fallo.', mitigation: 'Consultar el log acotado y reproducir el comando.' }],
    technical_required: false,
    technical_basis: [],
    next_action: passed ? 'Ejecutar el siguiente gate autorizado.' : 'Abrir el log y corregir la causa raíz.',
    evidence: [{ path: path.relative(rootDir, logPath), label: 'log de ejecución' }, { path: path.relative(rootDir, receiptFilePath), label: 'recibo ligado al diff' }],
    artifacts: [path.relative(rootDir, reportPath), path.relative(rootDir, logPath), path.relative(rootDir, receiptFilePath)],
    metadata: {
      command,
      commands: plan.commands,
      profile: plan.profile,
      exitCode: failure ? failure.status : 0,
      startedAt,
      finishedAt,
      diffHash: fingerprint.hash,
      changedFiles: fingerprint.files,
      receipt: path.relative(rootDir, receiptFilePath),
      plan,
      stdoutTail: tail(stdout),
      stderrTail: tail(stderr)
    }
  };
  fs.writeFileSync(reportPath, `${JSON.stringify(envelope, null, 2)}\n`, 'utf8');
  fs.writeFileSync(receiptFilePath, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');
  return { envelope, receipt, receiptPath: receiptFilePath, reportPath, logPath, plan, exitCode: passed ? 0 : failure.status || 1 };
}

module.exports = { DESIGN_PATH, DESIGN_SCHEMA, designEnvelope, diagnose, diagnoseEnvelope, diffFingerprint, executionLimits, mergeTestDesign, readFreshReceipt, readTestDesign, receiptPath, runCommand, runTest, selectTestPlan, testPlanEnvelope, validateDesign, writeTestDesign };
