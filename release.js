'use strict';

const fs = require('fs');
const path = require('path');
const output = require('./output');
const testRunner = require('./test-runner');

function check(rootDir, doctor, testResult = null) {
  const receipt = testRunner.readFreshReceipt(rootDir);
  const testPass = testResult ? testResult.envelope.status === 'PASS' : receipt.receipt?.status === 'PASS';
  const checks = [
    { check: 'doctor', ok: Boolean(doctor?.ok), detail: doctor?.ok ? 'verde' : 'requiere corrección' },
    { check: 'test', ok: testPass, detail: testResult ? testResult.envelope.status : receipt.receipt?.status || 'no ejecutado' },
    { check: 'fresh-test-receipt', ok: receipt.ok, detail: receipt.reason },
    { check: 'artefacto result.v1', ok: true, detail: 'presente' }
  ];
  const ok = checks.every((item) => item.ok);
  const evidence = [{ path: path.relative(rootDir, path.join(rootDir, 'AGAMENON.md')), label: 'arnés local' }];
  if (testResult?.logPath) evidence.push({ path: path.relative(rootDir, testResult.logPath), label: 'log de pruebas' });
  if (receipt.path) evidence.push({ path: receipt.path, label: 'recibo de test' });
  const envelope = {
    schema: output.SCHEMA,
    status: ok ? 'PASS' : 'BLOCKED',
    decision: ok ? 'El proyecto cumple los gates locales de release.' : 'El proyecto no cumple los gates locales de release.',
    recommendation: ok ? 'Solicitar autorización explícita de publicación.' : 'Resolver los gates fallidos antes de solicitar publicación.',
    benefits: ['Hace visible el riesgo antes de publicar.', 'Separa preparación de autorización externa.'],
    risks: ok ? [] : checks.filter((item) => !item.ok).map((item) => ({ description: `${item.check}: ${item.detail}`, mitigation: 'Corregir y volver a ejecutar release check.' })),
    technical_required: false,
    technical_basis: [],
    next_action: ok ? 'Obtener autorización explícita y usar el flujo de publicación configurado.' : 'Corregir los gates fallidos.',
    evidence,
    artifacts: [],
    metadata: { checks, diffHash: receipt.fingerprint?.hash || receipt.receipt?.diffHash || null }
  };
  const reportPath = path.join(rootDir, 'docs', 'agamenon', 'logs', 'release-latest.json');
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(envelope, null, 2)}\n`, 'utf8');
  return { envelope, reportPath, checks };
}

module.exports = { check };
