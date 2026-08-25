'use strict';

const fs = require('fs');
const path = require('path');
const output = require('./output');
const testRunner = require('./test-runner');
const guard = require('./guard');

function check(rootDir, doctor, testResult = null) {
  const receipt = testRunner.readFreshReceipt(rootDir);
  const testPass = testResult ? testResult.envelope.status === 'PASS' : receipt.receipt?.status === 'PASS';
  const profile = testResult?.plan?.profile || receipt.receipt?.profile || null;
  const designGate = designCheck(rootDir, profile);
  const closure = guard.stop(rootDir);
  const packageGate = packageCheck(rootDir);
  const checks = [
    { check: 'doctor', ok: Boolean(doctor?.ok), detail: doctor?.ok ? 'verde' : 'requiere corrección' },
    { check: 'test', ok: testPass, detail: testResult ? testResult.envelope.status : receipt.receipt?.status || 'no ejecutado' },
    { check: 'fresh-test-receipt', ok: receipt.ok, detail: receipt.reason },
    { check: 'test-design', ok: designGate.ok, detail: designGate.detail },
    { check: 'guard-stop', ok: closure.decision === 'ALLOW', detail: closure.reason },
    { check: 'package-check', ok: packageGate.ok, detail: packageGate.detail },
    { check: 'artefacto result.v1', ok: true, detail: 'presente' }
  ];
  const evidence = [{ path: path.relative(rootDir, path.join(rootDir, 'AGAMENON.md')), label: 'arnés local' }];
  if (testResult?.logPath) evidence.push({ path: path.relative(rootDir, testResult.logPath), label: 'log de pruebas' });
  if (receipt.path) evidence.push({ path: receipt.path, label: 'recibo de test' });
  if (designGate.path) evidence.push({ path: designGate.path, label: 'diseño de pruebas' });
  const buildEnvelope = (finalChecks, finalStatus = null) => ({
    schema: output.SCHEMA,
    status: finalStatus || (finalChecks.every((item) => item.ok) ? 'PASS' : 'BLOCKED'),
    decision: finalChecks.every((item) => item.ok) ? 'El proyecto cumple los gates locales de release.' : 'El proyecto no cumple los gates locales de release.',
    recommendation: finalChecks.every((item) => item.ok) ? 'Solicitar autorización explícita de publicación.' : 'Resolver los gates fallidos antes de solicitar publicación.',
    benefits: ['Hace visible el riesgo antes de publicar.', 'Separa preparación de autorización externa.'],
    risks: finalChecks.filter((item) => !item.ok).slice(0, 3).map((item) => ({ description: `${item.check}: ${item.detail}`, mitigation: 'Corregir y volver a ejecutar release check.' })),
    technical_required: false,
    technical_basis: [],
    next_action: finalChecks.every((item) => item.ok) ? 'Obtener autorización explícita y usar el flujo de publicación configurado.' : 'Corregir los gates fallidos.',
    evidence,
    artifacts: [],
    metadata: {
      checks: finalChecks,
      diffHash: receipt.fingerprint?.hash || receipt.receipt?.diffHash || null,
      packageCheck: packageGate,
      testDesign: designGate,
      guard: closure.metadata
    }
  });
  const preliminary = buildEnvelope(checks);
  const outputValidation = output.validateEnvelope(preliminary, output.readPolicy(rootDir));
  let renderError = null;
  if (outputValidation.ok) {
    try {
      output.renderExecutive(preliminary, output.readPolicy(rootDir), { profile: 'executive' });
    } catch (error) {
      renderError = error.message;
    }
  }
  const outputOk = outputValidation.ok && !renderError;
  checks.push({ check: 'output-lint', ok: outputOk, detail: outputOk ? 'result.v1 y render ejecutivo válidos' : [...outputValidation.errors, renderError].filter(Boolean).join('; ') });
  const envelope = buildEnvelope(checks);
  const finalValidation = output.validateEnvelope(envelope, output.readPolicy(rootDir));
  if (!finalValidation.ok) {
    checks[checks.length - 1] = { check: 'output-lint', ok: false, detail: finalValidation.errors.join('; ') };
    envelope.status = 'BLOCKED';
  }
  const reportPath = path.join(rootDir, 'docs', 'agamenon', 'logs', 'release-latest.json');
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(envelope, null, 2)}\n`, 'utf8');
  return { envelope, reportPath, checks };
}

function designCheck(rootDir, profile) {
  const policyPath = path.join(rootDir, '.agamenon', 'enforcement-policy.json');
  let policy;
  try { policy = JSON.parse(fs.readFileSync(policyPath, 'utf8')); } catch (error) {
    return { ok: false, required: true, detail: `No se pudo leer la policy de tests: ${error.message}.` };
  }
  const required = Array.isArray(policy.tests?.design?.requiredFor) && policy.tests.design.requiredFor.includes(profile);
  if (!required) return { ok: true, required: false, detail: `No se exige diseño para el perfil ${profile || 'no determinado'}.` };
  const design = testRunner.readTestDesign(rootDir);
  return { ok: design.ok, required: true, path: design.path, detail: design.ok ? design.reason : design.reason };
}

function packageCheck(rootDir) {
  const packagePath = path.join(rootDir, 'package.json');
  if (!fs.existsSync(packagePath)) return { ok: true, applicable: false, detail: 'package.json no aplica.' };
  let packageJson;
  try {
    packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  } catch (error) {
    return { ok: false, applicable: true, detail: `package.json inválido: ${error.message}.` };
  }
  if (!packageJson.scripts?.['package:check']) return { ok: true, applicable: false, detail: 'No hay script package:check declarado.' };
  try {
    const execution = testRunner.runCommand(rootDir, 'npm run package:check');
    const result = execution.result;
    const ok = !result.error && result.status === 0;
    return { ok, applicable: true, detail: ok ? 'package:check PASS.' : `package:check falló (exit ${result.status ?? 'desconocido'}).`, command: execution.command, limits: execution.limits };
  } catch (error) {
    return { ok: false, applicable: true, detail: error.message };
  }
}

module.exports = { check };
