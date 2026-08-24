'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const output = require('./output');

const RECEIPT_SCHEMA = 'agamenon.test-receipt.v1';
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
    const changedFiles = entries.map((entry) => entry.file);
    const untrackedFiles = entries.filter((entry) => entry.raw.startsWith('?? ')).map((entry) => entry.file);
    const parts = ['git', status.stdout || '', diff.stdout || ''];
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

function testPlanEnvelope(plan) {
  return {
    schema: output.SCHEMA,
    status: 'PASS',
    decision: `El plan de test seleccionó el perfil ${plan.profile}.`,
    recommendation: 'Ejecutar `test run` para producir el recibo ligado al diff.',
    benefits: ['Selecciona la suite según los archivos afectados.', 'Permite reproducir el mismo plan en CI.'],
    risks: [],
    technical_required: false,
    technical_basis: [],
    next_action: 'Ejecutar `test run`.',
    evidence: [{ path: plan.policy, label: 'policy de enforcement' }],
    artifacts: [],
    metadata: { plan }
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

module.exports = { diffFingerprint, executionLimits, readFreshReceipt, receiptPath, runCommand, runTest, selectTestPlan, testPlanEnvelope };
