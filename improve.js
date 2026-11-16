'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const output = require('./output');

const FEEDBACK_SCHEMA = 'agamenon.feedback.v1';

function writeJson(rootDir, filename, value) {
  const dir = path.join(rootDir, 'docs', 'agamenon', 'logs');
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, filename);
  fs.writeFileSync(target, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  return target;
}

function recordFeedback(rootDir, input) {
  const feedback = {
    schema: FEEDBACK_SCHEMA,
    source: String(input.source || 'unknown').trim(),
    scope: ['instance', 'core'].includes(input.scope) ? input.scope : 'instance',
    trigger: String(input.trigger || 'unknown').trim(),
    symptom: String(input.symptom || '').trim(),
    reproduction: String(input.reproduction || '').trim(),
    expected: String(input.expected || '').trim(),
    actual: String(input.actual || '').trim(),
    evidence: Array.isArray(input.evidence) ? input.evidence : input.evidence ? [input.evidence] : [],
    proposedChange: String(input.proposedChange || input.proposed_change || '').trim(),
    harness: input.harness || null,
    createdAt: new Date().toISOString()
  };
  const errors = ['source', 'trigger', 'symptom', 'reproduction', 'expected', 'actual'].filter((field) => !feedback[field]).map((field) => `${field} es obligatorio`);
  if (errors.length) throw new Error(`Feedback inválido: ${errors.join('; ')}`);
  const target = writeJson(rootDir, 'feedback-latest.json', feedback);
  return { feedback, target, errors: [] };
}

function blockerEvidence(harness) {
  return (harness?.checks || [])
    .filter((check) => !check.ok)
    .slice(0, 3)
    .map((check) => ({ path: check.evidence || 'doctor --json', label: check.check }));
}

function blockedEnvelope(rootDir, harness, operation = 'improve') {
  const reportPath = path.join(rootDir, 'docs', 'agamenon', 'logs', 'improve-latest.json');
  const blockers = harness?.blockers || ['El arnés no está disponible.'];
  const envelope = {
    schema: output.SCHEMA,
    status: 'BLOCKED',
    decision: `La operación ${operation} quedó bloqueada por el estado global del arnés.`,
    recommendation: 'Registrar el bloqueo como evidencia, reparar el arnés y repetir el preflight con la misma CLI canónica.',
    benefits: ['Evita abrir trabajo sobre contexto inconsistente.', 'Conserva la causa exacta para una reparación reproducible.'],
    risks: [{ description: blockers[0], mitigation: 'Resolver los checks fallidos antes de continuar.' }],
    technical_required: false,
    technical_basis: [],
    next_action: harness?.nextAction || 'Ejecutar setup doctor, doctor y plan validate con la misma CLI.',
    evidence: blockerEvidence(harness),
    artifacts: [path.relative(rootDir, reportPath)],
    metadata: { harness, blockers }
  };
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(envelope, null, 2)}\n`, 'utf8');
  return { envelope, reportPath };
}

function scan(rootDir, harness = null) {
  if (harness && !harness.ok) return blockedEnvelope(rootDir, harness, 'improve scan');
  const git = spawnSync('git', ['status', '--short'], { cwd: rootDir, encoding: 'utf8', shell: true, windowsHide: true });
  const statusLines = String(git.stdout || '').split(/\r?\n/u).filter(Boolean);
  const candidates = [];
  const ignored = new Set(['node_modules', '.git', 'graphify-out', '.agamenon']);
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ignored.has(entry.name) || entry.name.startsWith('.')) continue;
      const target = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(target);
      else if (/\.(js|jsx|ts|tsx|py|go|rs|java|md)$/iu.test(entry.name)) {
        const content = fs.readFileSync(target, 'utf8');
        const matches = content.match(/\b(TODO|FIXME|HACK|XXX)\b/gu) || [];
        if (matches.length) candidates.push({ path: path.relative(rootDir, target), markers: matches.length });
      }
    }
  }
  walk(rootDir);
  const reportPath = path.join(rootDir, 'docs', 'agamenon', 'logs', 'improve-latest.json');
  const envelope = {
    schema: output.SCHEMA,
    status: candidates.length ? 'PASS' : 'NOT_RUN',
    decision: candidates.length ? `Se detectaron ${candidates.length} archivo(s) con marcadores de deuda.` : 'No hay señales automáticas suficientes para priorizar una mejora.',
    recommendation: candidates.length ? 'Revisar los candidatos y convertir solo los reproducibles en feedback.' : 'Registrar feedback cuando exista fricción reproducible.',
    benefits: ['Convierte fricción observable en trabajo priorizable.', 'Evita cambiar el núcleo por intuición.'],
    risks: candidates.length ? [{ description: 'Un marcador puede ser intencional o falso positivo.', mitigation: 'Confirmar con evidencia antes de modificar.' }] : [],
    technical_required: false,
    technical_basis: [],
    next_action: candidates.length ? 'Abrir los candidatos y registrar feedback reproducible.' : 'Continuar la operación y capturar el próximo incidente reproducible.',
    evidence: candidates.length ? candidates.slice(0, 3).map((item) => ({ path: item.path, label: 'candidato' })) : statusLines.slice(0, 3).map((line) => ({ path: line, label: 'git status' })),
    artifacts: [path.relative(rootDir, reportPath)],
    metadata: { changedFiles: statusLines.length, candidates, ...(harness ? { harness } : {}) }
  };
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(envelope, null, 2)}\n`, 'utf8');
  return { envelope, reportPath };
}

module.exports = { FEEDBACK_SCHEMA, blockedEnvelope, recordFeedback, scan };
