'use strict';

const fs = require('fs');
const path = require('path');

const SCHEMA = 'agamenon.result.v1';
const STATUSES = new Set(['PASS', 'FAIL', 'BLOCKED', 'NOT_RUN']);
const PROFILES = new Set(['executive', 'standard', 'deep']);

const DEFAULT_POLICY = Object.freeze({
  schema: SCHEMA,
  profile: 'executive',
  maxWords: 120,
  maxLines: 14,
  maxBenefits: 3,
  maxRisks: 3,
  maxTableRows: 4,
  maxTechnicalLines: 3,
  allowCode: false,
  requireEvidence: true,
  executiveFirst: true
});

function policyPath(rootDir) {
  return path.join(rootDir, '.agamenon', 'output-policy.json');
}

function ensurePolicy(rootDir) {
  const target = policyPath(rootDir);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!fs.existsSync(target)) {
    fs.writeFileSync(target, `${JSON.stringify(DEFAULT_POLICY, null, 2)}\n`, 'utf8');
  }
  return target;
}

function readPolicy(rootDir) {
  const target = policyPath(rootDir);
  if (!fs.existsSync(target)) return { ...DEFAULT_POLICY };
  const parsed = JSON.parse(fs.readFileSync(target, 'utf8'));
  return { ...DEFAULT_POLICY, ...parsed, schema: SCHEMA };
}

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function list(value) {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function normalizeRisk(value) {
  if (typeof value === 'string') return { description: cleanText(value), severity: 'medium', mitigation: '' };
  return {
    description: cleanText(value?.description),
    severity: cleanText(value?.severity || 'medium').toLowerCase(),
    mitigation: cleanText(value?.mitigation)
  };
}

function normalizeEvidence(value) {
  if (typeof value === 'string') return { path: cleanText(value), label: '' };
  return { path: cleanText(value?.path), label: cleanText(value?.label) };
}

function normalizeEnvelope(input = {}) {
  const technicalRequired = input.technical_required === true || input.technicalRequired === true;
  return {
    schema: input.schema || SCHEMA,
    status: cleanText(input.status || 'NOT_RUN').toUpperCase(),
    decision: cleanText(input.decision),
    recommendation: cleanText(input.recommendation),
    benefits: list(input.benefits).map(cleanText).filter(Boolean),
    risks: list(input.risks).map(normalizeRisk).filter((risk) => risk.description),
    technical_required: technicalRequired,
    technical_basis: list(input.technical_basis || input.technicalBasis).map(cleanText).filter(Boolean),
    next_action: cleanText(input.next_action || input.nextAction),
    evidence: list(input.evidence).map(normalizeEvidence).filter((item) => item.path),
    artifacts: list(input.artifacts).map(cleanText).filter(Boolean),
    metadata: input.metadata && typeof input.metadata === 'object' ? input.metadata : {}
  };
}

function wordCount(value) {
  const text = String(value || '').trim();
  return text ? text.split(/\s+/u).length : 0;
}

function containsRawTechnical(value) {
  return /```|(?:Error|Exception|Traceback)[:\s]|at\s+[\w$.]+\s+\(/u.test(String(value || ''));
}

function validateEnvelope(input, policy = DEFAULT_POLICY) {
  const value = normalizeEnvelope(input);
  const errors = [];
  const warnings = [];
  const effective = { ...DEFAULT_POLICY, ...policy };

  if (value.schema !== SCHEMA) errors.push(`schema debe ser ${SCHEMA}`);
  if (!STATUSES.has(value.status)) errors.push(`status inválido: ${value.status || '(vacío)'}`);
  if (!value.decision) errors.push('decision es obligatorio');
  if (!value.recommendation) errors.push('recommendation es obligatorio');
  if (!value.next_action) errors.push('next_action es obligatorio');
  if (effective.requireEvidence && value.status !== 'NOT_RUN' && !value.evidence.length) {
    errors.push('evidence es obligatorio para resultados ejecutados');
  }
  if (value.benefits.length > effective.maxBenefits) errors.push(`benefits supera el máximo de ${effective.maxBenefits}`);
  if (value.risks.length > effective.maxRisks) errors.push(`risks supera el máximo de ${effective.maxRisks}`);
  if (value.technical_basis.length > effective.maxTechnicalLines) errors.push(`technical_basis supera el máximo de ${effective.maxTechnicalLines}`);
  if (!value.technical_required && value.technical_basis.length) warnings.push('technical_basis no se mostrará en perfil executive sin technical_required=true');

  const textFields = [value.decision, value.recommendation, value.next_action, ...value.benefits, ...value.risks.map((risk) => `${risk.description} ${risk.mitigation}`), ...value.technical_basis];
  if (!effective.allowCode && textFields.some(containsRawTechnical)) errors.push('la salida contiene código, traza o log crudo');

  const roughWords = textFields.reduce((total, item) => total + wordCount(item), 0);
  if (roughWords > effective.maxWords * 1.5) warnings.push(`el contenido semántico supera aproximadamente ${effective.maxWords} palabras`);

  return { ok: errors.length === 0, errors, warnings, value };
}

function statusLabel(status) {
  return status === 'NOT_RUN' ? 'NOT RUN' : status;
}

function renderRisks(value) {
  const benefits = value.benefits.length ? value.benefits : ['No informado'];
  const risks = value.risks.length
    ? value.risks.map((risk) => `${risk.description}${risk.mitigation ? ` Mitigación: ${risk.mitigation}` : ''}`)
    : ['No informado'];
  const rows = Math.max(benefits.length, risks.length);
  const lines = ['| Beneficios | Riesgos |', '|---|---|'];
  for (let index = 0; index < rows; index += 1) lines.push(`| ${benefits[index] || ''} | ${risks[index] || ''} |`);
  return lines.join('\n');
}

function renderExecutive(input, policy = DEFAULT_POLICY, options = {}) {
  const result = validateEnvelope(input, policy);
  if (!result.ok) throw new Error(`Resultado inválido: ${result.errors.join('; ')}`);
  const value = result.value;
  const effective = { ...DEFAULT_POLICY, ...policy };
  const profile = options.profile || effective.profile || 'executive';
  if (!PROFILES.has(profile)) throw new Error(`Perfil inválido: ${profile}`);

  const lines = [
    `**${statusLabel(value.status)} — ${value.recommendation}**`,
    '',
    `**Decisión:** ${value.decision}`,
    '',
    '**Beneficios y riesgos**',
    renderRisks(value)
  ];

  if ((profile !== 'executive' || options.details) && value.technical_required && value.technical_basis.length) {
    lines.push('', '**Justificación técnica**', ...value.technical_basis.map((item) => `- ${item}`));
  }

  lines.push('', `**Siguiente acción:** ${value.next_action}`);
  if (value.evidence.length) lines.push('', `Evidencia: ${value.evidence.slice(0, 3).map((item) => item.label ? `${item.label} (${item.path})` : item.path).join(', ')}`);
  if (options.details && value.artifacts.length) lines.push(`Artefactos: ${value.artifacts.slice(0, 5).join(', ')}`);

  const rendered = lines.join('\n');
  const lint = lintMarkdown(rendered, effective);
  if (!lint.ok) throw new Error(`Salida renderizada inválida: ${lint.errors.join('; ')}`);
  return rendered;
}

function lintMarkdown(markdown, policy = DEFAULT_POLICY) {
  const effective = { ...DEFAULT_POLICY, ...policy };
  const text = String(markdown || '').trim();
  const errors = [];
  if (!text) errors.push('salida vacía');
  if (!/^\*\*(PASS|FAIL|BLOCKED|NOT RUN)\s+—/u.test(text)) errors.push('la salida no comienza con estado y recomendación');
  if (!text.includes('**Decisión:**')) errors.push('falta la sección Decisión');
  if (!text.includes('**Beneficios y riesgos**')) errors.push('falta la sección Beneficios y riesgos');
  if (!text.includes('**Siguiente acción:**')) errors.push('falta la siguiente acción');
  if (/```|(?:Error|Exception|Traceback)[:\s]/u.test(text) && !effective.allowCode) errors.push('contiene código, traza o log crudo');
  if (wordCount(text) > effective.maxWords) errors.push(`supera el máximo de ${effective.maxWords} palabras`);
  if (text.split(/\r?\n/u).length > effective.maxLines) errors.push(`supera el máximo de ${effective.maxLines} líneas`);
  const tableRows = text.split(/\r?\n/u).filter((line) => /^\|/u.test(line)).length - 2;
  if (tableRows > effective.maxTableRows) errors.push(`la tabla supera ${effective.maxTableRows} filas`);
  return { ok: errors.length === 0, errors, warnings: [] };
}

function parseInput({ json, file, stdin }) {
  if (json) return JSON.parse(json);
  if (file) return JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  if (stdin) return JSON.parse(stdin);
  throw new Error('Proporciona --json, --file o --stdin.');
}

module.exports = {
  DEFAULT_POLICY,
  SCHEMA,
  ensurePolicy,
  lintMarkdown,
  normalizeEnvelope,
  parseInput,
  policyPath,
  readPolicy,
  renderExecutive,
  validateEnvelope
};
