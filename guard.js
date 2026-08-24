'use strict';

const fs = require('fs');
const path = require('path');
const enforcement = require('./enforcement');
const testRunner = require('./test-runner');

const FEATURE_RE = /^\d{3}-\d{3}-\d{3}$/u;
const OWNER_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u;
const ROUTES = new Set(['NONE', 'DIRECT', 'MICRO', 'FULL']);

function relativePath(rootDir, candidate) {
  const absolute = path.resolve(rootDir, candidate);
  const relative = path.relative(rootDir, absolute).replaceAll('\\', '/');
  if (!relative || relative === '..' || relative.startsWith('../') || path.isAbsolute(relative)) return null;
  return relative;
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

function preWrite(rootDir, input) {
  const request = readRequest(input);
  const policyAudit = enforcement.inspectPolicy(rootDir);
  if (!policyAudit.ok) return result('BLOCK', 'La política de enforcement es inválida.', [check(false, 'policy', policyAudit.errors.join(' '), policyAudit.path)]);
  if (request.event !== 'pre-write') return result('BLOCK', `Evento no permitido: ${request.event}.`, [check(false, 'event', 'Se esperaba pre-write.')]);
  if (!ROUTES.has(request.route)) return result('BLOCK', 'La operación debe declarar route=NONE|DIRECT|MICRO|FULL.', [check(false, 'route', 'Route ausente o inválida.')]);
  if (request.route === 'NONE') return result('BLOCK', 'NONE no permite modificar archivos.', [check(false, 'route', 'La ruta NONE es sólo lectura.')]);

  const checks = [check(true, 'policy', 'Política válida.', policyAudit.path)];
  const protectedPatterns = policyAudit.policy.actions?.protectedPaths || [];
  const normalizedPaths = request.paths.map((candidate) => relativePath(rootDir, candidate));
  if (normalizedPaths.some((candidate) => !candidate)) return result('BLOCK', 'Una ruta apunta fuera del repositorio.', checks.concat(check(false, 'paths', 'Path traversal rechazado.')));
  const protectedHit = normalizedPaths.find((candidate) => protectedPatterns.some((pattern) => matchesPattern(pattern, candidate)));
  if (protectedHit && !request.explicitApproval) return result('BLOCK', `${protectedHit} requiere autorización explícita.`, checks.concat(check(false, 'protected-path', 'Archivo protegido.')));
  if (request.tool.toLowerCase() === 'bash' && request.command && /\b(git\s+(commit|push)|npm\s+publish|\bdeploy\b)\b/iu.test(request.command) && !request.explicitApproval) {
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
  const scope = scopeCheck(rootDir, request, spec);
  checks.push(scope);
  if (!scope.ok) return result('BLOCK', scope.detail, checks, { route: request.route, featureId: claim.featureId, owner: claim.owner });
  return result('ALLOW', 'Cambio dentro de una spec reclamada y de su alcance.', checks, { route: request.route, featureId: claim.featureId, owner: claim.owner, claimSource: claim.source, paths: normalizedPaths });
}

function postWrite(rootDir, input = {}) {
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

function stop(rootDir) {
  const policyAudit = enforcement.inspectPolicy(rootDir);
  if (!policyAudit.ok) return result('BLOCK', 'La política de enforcement es inválida.', [check(false, 'policy', policyAudit.errors.join(' '), policyAudit.path)]);
  const fingerprint = testRunner.diffFingerprint(rootDir);
  const checks = [
    check(true, 'policy', 'Política válida.', policyAudit.path),
    check(true, 'diff', fingerprint.files.length ? `Cambios relevantes: ${fingerprint.files.length}.` : 'No hay cambios relevantes en el repositorio.', fingerprint.hash)
  ];
  if (!fingerprint.files.length) return result('ALLOW', 'No hay cambios relevantes; el cierre puede continuar.', checks, { diffHash: fingerprint.hash, changedFiles: [] });
  const receipt = testRunner.readFreshReceipt(rootDir);
  if (policyAudit.policy?.mode !== 'block') {
    if (!receipt.receipt) return result('ALLOW', `La política está en modo ${policyAudit.policy?.mode || 'warn'}; el cierre no bloquea por recibo ausente.`, checks, { diffHash: fingerprint.hash, changedFiles: fingerprint.files, mode: policyAudit.policy?.mode || 'warn' });
  }
  checks.push(check(receipt.ok, 'fresh-test-receipt', receipt.reason, receipt.path));
  if (!receipt.ok) return result('BLOCK', 'El cierre requiere un recibo PASS fresco ligado al diff actual.', checks, { receipt: receipt.receipt || null });
  return result('ALLOW', 'El cierre tiene un recibo PASS fresco ligado al diff actual.', checks, { receipt: receipt.receipt, diffHash: fingerprint.hash, changedFiles: fingerprint.files });
}

module.exports = { postWrite, preWrite, readRequest, specScope, stop };
