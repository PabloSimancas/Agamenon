'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const output = require('./output');

function tail(value, limit = 80) {
  return String(value || '').split(/\r?\n/u).slice(-limit).join('\n').trim();
}

function runTest(rootDir, commandLine, profile = 'balanced') {
  if (!commandLine) throw new Error('`test run` requiere --cmd "<comando>".');
  const startedAt = new Date().toISOString();
  const result = spawnSync(commandLine, {
    cwd: rootDir,
    encoding: 'utf8',
    shell: true,
    windowsHide: true,
    timeout: 15 * 60 * 1000,
    maxBuffer: 20 * 1024 * 1024
  });
  const passed = !result.error && result.status === 0;
  const reportDir = path.join(rootDir, 'docs', 'agamenon', 'logs');
  const reportPath = path.join(reportDir, 'test-latest.json');
  const logPath = path.join(reportDir, 'test-latest.log');
  fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(logPath, `${result.stdout || ''}\n${result.stderr || ''}`.trim() + '\n', 'utf8');
  const envelope = {
    schema: output.SCHEMA,
    status: passed ? 'PASS' : result.error ? 'BLOCKED' : 'FAIL',
    decision: passed ? `La suite ${profile} terminó correctamente.` : `La suite ${profile} no habilita el siguiente gate.`,
    recommendation: passed ? 'Continuar con el gate siguiente.' : 'Corregir la causa y repetir la suite.',
    benefits: passed ? ['Conserva evidencia reproducible.', 'Reduce riesgo antes de release.'] : ['Conserva el fallo para diagnóstico.', 'Evita avanzar con evidencia incompleta.'],
    risks: passed ? [] : [{ description: 'El comando de prueba terminó con fallo.', mitigation: 'Consultar el log acotado y reproducir el comando.' }],
    technical_required: false,
    technical_basis: [],
    next_action: passed ? 'Ejecutar el siguiente gate autorizado.' : 'Abrir el log y corregir la causa raíz.',
    evidence: [{ path: path.relative(rootDir, logPath), label: 'log de ejecución' }],
    artifacts: [path.relative(rootDir, reportPath), path.relative(rootDir, logPath)],
    metadata: {
      command: commandLine,
      profile,
      exitCode: result.status,
      startedAt,
      finishedAt: new Date().toISOString(),
      stdoutTail: tail(result.stdout),
      stderrTail: tail(result.stderr)
    }
  };
  fs.writeFileSync(reportPath, `${JSON.stringify(envelope, null, 2)}\n`, 'utf8');
  return { envelope, reportPath, logPath, exitCode: passed ? 0 : result.status || 1 };
}

module.exports = { runTest };
