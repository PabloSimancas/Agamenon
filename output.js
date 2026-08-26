'use strict';

const fs = require('fs');
const path = require('path');

const SCHEMA = 'agamenon.result.v1';
const ARTIFACT_SCHEMA = 'agamenon.output.v2';
const ARTIFACT_VERSION = 2;
const RENDERER_VERSION = 'output-v2';
const STATUSES = new Set(['PASS', 'FAIL', 'BLOCKED', 'NOT_RUN']);
const PROFILES = new Set(['executive', 'standard', 'deep']);
const OUTPUT_KINDS = new Set(['answer', 'change', 'diagnose', 'decision', 'research', 'blocked']);
const OUTPUT_MODES = new Set(['compact', 'standard', 'deep']);
const STYLE_FORMATS = new Set(['executive', 'handoff', 'research', 'diagnostic']);

const DEFAULT_STYLE_PROFILES = Object.freeze({
  executive: Object.freeze({
    format: 'executive',
    tone: 'direct',
    instruction: 'Lead with the decision, then show only material benefits, risks, evidence, and the next action.',
    required: []
  }),
  handoff: Object.freeze({
    format: 'handoff',
    tone: 'operational',
    instruction: 'Make the result, verification status, and material limits explicit for the next operator.',
    required: ['Resultado', 'Verificación']
  }),
  research: Object.freeze({
    format: 'research',
    tone: 'evidence-first',
    instruction: 'Separate the conclusion, claim-level evidence, and uncertainty.',
    required: ['Conclusión', 'Evidencia', 'Incertidumbre']
  }),
  diagnostic: Object.freeze({
    format: 'diagnostic',
    tone: 'diagnostic',
    instruction: 'Separate cause, observed evidence, and the next action.',
    required: ['Causa', 'Evidencia', 'Siguiente acción']
  })
});

const DEFAULT_POLICY = Object.freeze({
  schema: SCHEMA,
  profile: 'executive',
  styleProfile: 'executive',
  maxWords: 120,
  maxLines: 14,
  maxBenefits: 3,
  maxRisks: 3,
  maxTableRows: 4,
  maxTechnicalLines: 3,
  allowCode: false,
  requireEvidence: true,
  executiveFirst: true,
  styleProfiles: DEFAULT_STYLE_PROFILES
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

function validateStyleProfiles(profiles) {
  const errors = [];
  if (!profiles || typeof profiles !== 'object' || Array.isArray(profiles)) {
    return { ok: false, errors: ['styleProfiles debe ser un objeto.'] };
  }
  for (const [name, profile] of Object.entries(profiles)) {
    if (!/^[a-z][a-z0-9-]{1,31}$/u.test(name)) errors.push(`styleProfiles.${name} tiene un id inválido.`);
    if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
      errors.push(`styleProfiles.${name} debe ser un objeto.`);
      continue;
    }
    if (!STYLE_FORMATS.has(profile.format)) errors.push(`styleProfiles.${name}.format no es compatible.`);
    if (typeof profile.tone !== 'string' || !profile.tone.trim()) errors.push(`styleProfiles.${name}.tone es obligatorio.`);
    if (typeof profile.instruction !== 'string' || !profile.instruction.trim()) errors.push(`styleProfiles.${name}.instruction es obligatorio.`);
    if (!Array.isArray(profile.required) || profile.required.some((item) => typeof item !== 'string' || !item.trim())) {
      errors.push(`styleProfiles.${name}.required debe ser un arreglo de encabezados.`);
    }
  }
  return { ok: errors.length === 0, errors };
}

function validatePolicy(policy = DEFAULT_POLICY) {
  const effective = { ...DEFAULT_POLICY, ...policy };
  const errors = [];
  if (effective.schema !== SCHEMA) errors.push(`schema debe ser ${SCHEMA}.`);
  if (!PROFILES.has(effective.profile)) errors.push(`profile inválido: ${effective.profile}.`);
  if (!effective.styleProfiles || !effective.styleProfiles[effective.styleProfile]) {
    errors.push(`styleProfile inválido: ${effective.styleProfile}.`);
  }
  for (const [key, minimum] of [['maxWords', 20], ['maxLines', 4], ['maxBenefits', 0], ['maxRisks', 0], ['maxTableRows', 1], ['maxTechnicalLines', 0]]) {
    if (!Number.isInteger(effective[key]) || effective[key] < minimum) errors.push(`${key} debe ser un entero mayor o igual a ${minimum}.`);
  }
  for (const key of ['allowCode', 'requireEvidence', 'executiveFirst']) {
    if (typeof effective[key] !== 'boolean') errors.push(`${key} debe ser booleano.`);
  }
  const styles = validateStyleProfiles(effective.styleProfiles);
  errors.push(...styles.errors);
  return { ok: errors.length === 0, errors, warnings: [] };
}

function readPolicy(rootDir) {
  const target = policyPath(rootDir);
  if (!fs.existsSync(target)) return { ...DEFAULT_POLICY, styleProfiles: { ...DEFAULT_STYLE_PROFILES } };
  const parsed = JSON.parse(fs.readFileSync(target, 'utf8'));
  const policy = {
    ...DEFAULT_POLICY,
    ...parsed,
    styleProfiles: { ...DEFAULT_STYLE_PROFILES, ...(parsed.styleProfiles || {}) },
    schema: SCHEMA
  };
  const validation = validatePolicy(policy);
  if (!validation.ok) throw new Error(`Política de output inválida: ${validation.errors.join('; ')}`);
  return policy;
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

function evidenceText(value) {
  return value.evidence.length
    ? value.evidence.slice(0, 3).map((item) => item.label ? `${item.label} (${item.path})` : item.path).join(', ')
    : 'No informada';
}

function renderExecutive(input, policy = DEFAULT_POLICY, options = {}) {
  const source = input?.schema === ARTIFACT_SCHEMA ? input.result : input;
  const result = validateEnvelope(source, policy);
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
  if (value.evidence.length) lines.push('', `Evidencia: ${evidenceText(value)}`);
  if (options.details && value.artifacts.length) lines.push(`Artefactos: ${value.artifacts.slice(0, 5).join(', ')}`);

  const rendered = lines.join('\n');
  const lint = lintMarkdown(rendered, effective, { styleProfile: 'executive' });
  if (!lint.ok) throw new Error(`Salida renderizada inválida: ${lint.errors.join('; ')}`);
  return rendered;
}

function renderStructured(input, policy, styleProfile) {
  const source = input?.schema === ARTIFACT_SCHEMA ? input.result : input;
  const result = validateEnvelope(source, policy);
  if (!result.ok) throw new Error(`Resultado inválido: ${result.errors.join('; ')}`);
  const value = result.value;
  const style = policy.styleProfiles[styleProfile];
  const risks = value.risks.length ? value.risks.map((risk) => `- ${risk.description}${risk.mitigation ? ` Mitigación: ${risk.mitigation}` : ''}`) : ['- No informados'];
  const evidence = [`- Estado: ${statusLabel(value.status)}`, `- Evidencia: ${evidenceText(value)}`];

  if (style.format === 'handoff') {
    return [
      `## ${style.required[0]}`,
      value.decision,
      '',
      value.recommendation,
      '',
      `## ${style.required[1]}`,
      ...evidence,
      '',
      '## Límites',
      ...risks,
      '',
      `Siguiente acción: ${value.next_action}`
    ].join('\n');
  }
  if (style.format === 'research') {
    return [
      `## ${style.required[0]}`,
      value.decision,
      '',
      value.recommendation,
      '',
      `## ${style.required[1]}`,
      ...evidence,
      '',
      `## ${style.required[2]}`,
      ...risks
    ].join('\n');
  }
  return [
    `## ${style.required[0]}`,
    value.decision,
    '',
    `## ${style.required[1]}`,
    ...evidence,
    '',
    `## ${style.required[2]}`,
    value.next_action
  ].join('\n');
}

function styleInstruction(policy = DEFAULT_POLICY, styleProfile) {
  const effective = { ...DEFAULT_POLICY, ...policy, styleProfiles: { ...DEFAULT_STYLE_PROFILES, ...(policy.styleProfiles || {}) } };
  const selected = styleProfile || effective.styleProfile || 'executive';
  const style = effective.styleProfiles[selected];
  if (!style) throw new Error(`Perfil de estilo inválido: ${selected}`);
  const required = style.required.length ? `Secciones requeridas: ${style.required.join(', ')}.` : 'No añadas secciones ceremoniales.';
  return [`Perfil de salida: ${selected}.`, `Formato: ${style.format}. Tono: ${style.tone}.`, style.instruction, required].join(' ');
}

function renderOutput(input, policy = DEFAULT_POLICY, options = {}) {
  const effective = { ...DEFAULT_POLICY, ...policy, styleProfiles: { ...DEFAULT_STYLE_PROFILES, ...(policy.styleProfiles || {}) } };
  if (input?.schema === ARTIFACT_SCHEMA && typeof input.rendered === 'string') {
    const validation = validateArtifact(input, effective);
    if (!validation.ok) throw new Error(`Artefacto output.v2 inválido: ${validation.errors.join('; ')}`);
    return input.rendered;
  }
  const styleProfile = options.styleProfile || effective.styleProfile || 'executive';
  const style = effective.styleProfiles[styleProfile];
  if (!style) throw new Error(`Perfil de estilo inválido: ${styleProfile}`);
  if (style.format === 'executive') return renderExecutive(input, effective, options);
  const rendered = renderStructured(input, effective, styleProfile);
  const lint = lintMarkdown(rendered, effective, { styleProfile });
  if (!lint.ok) throw new Error(`Salida renderizada inválida: ${lint.errors.join('; ')}`);
  return rendered;
}

function normalizedHeading(value) {
  return String(value).trim().toLocaleLowerCase('en').normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

function lintMarkdown(markdown, policy = DEFAULT_POLICY, options = {}) {
  const effective = { ...DEFAULT_POLICY, ...policy, styleProfiles: { ...DEFAULT_STYLE_PROFILES, ...(policy.styleProfiles || {}) } };
  const styleProfile = options.styleProfile || effective.styleProfile || 'executive';
  const style = effective.styleProfiles[styleProfile] || DEFAULT_STYLE_PROFILES.executive;
  const text = String(markdown || '').trim();
  const errors = [];
  if (!text) errors.push('salida vacía');

  if (style.format === 'executive') {
    if (!/^\*\*(PASS|FAIL|BLOCKED|NOT RUN)\s+—/u.test(text)) errors.push('la salida no comienza con estado y recomendación');
    if (!text.includes('**Decisión:**')) errors.push('falta la sección Decisión');
    if (!text.includes('**Beneficios y riesgos**')) errors.push('falta la sección Beneficios y riesgos');
    if (!text.includes('**Siguiente acción:**')) errors.push('falta la siguiente acción');
  } else {
    const headings = new Set([...text.matchAll(/^#{1,6}\s+(.+?)\s*$/gmu)].map((match) => normalizedHeading(match[1])));
    for (const required of style.required) if (!headings.has(normalizedHeading(required))) errors.push(`falta la sección ${required}`);
  }

  if (/```|(?:Error|Exception|Traceback)[:\s]/u.test(text) && !effective.allowCode) errors.push('contiene código, traza o log crudo');
  if (wordCount(text) > effective.maxWords) errors.push(`supera el máximo de ${effective.maxWords} palabras`);
  if (text.split(/\r?\n/u).length > effective.maxLines) errors.push(`supera el máximo de ${effective.maxLines} líneas`);
  const tableRows = text.split(/\r?\n/u).filter((line) => /^\|/u.test(line)).length - 2;
  if (tableRows > effective.maxTableRows) errors.push(`la tabla supera ${effective.maxTableRows} filas`);
  return { ok: errors.length === 0, errors, warnings: [] };
}

function normalizeArtifact(input = {}, options = {}) {
  const existing = input.schema === ARTIFACT_SCHEMA ? input : null;
  const result = existing ? existing.result : (input.result?.schema === SCHEMA ? input.result : input);
  const metadata = { ...(existing?.metadata || {}), ...(options.metadata || {}) };
  if (options.diffHash !== undefined) metadata.diffHash = cleanText(options.diffHash);
  if (options.requestId !== undefined) metadata.requestId = cleanText(options.requestId);
  const artifact = {
    schema: ARTIFACT_SCHEMA,
    version: ARTIFACT_VERSION,
    operation: cleanText(options.operation || existing?.operation || input.operation || 'manual') || 'manual',
    kind: cleanText(options.kind || existing?.kind || input.kind || 'answer').toLowerCase(),
    mode: cleanText(options.mode || existing?.mode || input.mode || 'compact').toLowerCase(),
    style_profile: cleanText(options.styleProfile || existing?.style_profile || input.style_profile || 'executive').toLowerCase(),
    producer: {
      name: cleanText(options.producer?.name || existing?.producer?.name || 'agamenon') || 'agamenon',
      version: cleanText(options.producer?.version || existing?.producer?.version || 'unknown') || 'unknown',
      renderer: RENDERER_VERSION
    },
    result: normalizeEnvelope(result),
    metadata
  };
  const rendered = options.rendered !== undefined ? options.rendered : existing?.rendered ?? input.rendered;
  if (rendered !== undefined) artifact.rendered = String(rendered);
  return artifact;
}

function createArtifact(input, options = {}) {
  return normalizeArtifact(input, options);
}

function validateArtifact(input, policy = DEFAULT_POLICY, options = {}) {
  const raw = input && typeof input === 'object' ? input : {};
  const value = normalizeArtifact(input);
  const errors = [];
  const warnings = [];
  if (raw.schema !== ARTIFACT_SCHEMA) errors.push(`schema debe ser ${ARTIFACT_SCHEMA}`);
  if (raw.version !== ARTIFACT_VERSION) errors.push(`version debe ser ${ARTIFACT_VERSION}`);
  if (!value.operation) errors.push('operation es obligatorio');
  if (!OUTPUT_KINDS.has(value.kind)) errors.push(`kind inválido: ${value.kind}`);
  if (!OUTPUT_MODES.has(value.mode)) errors.push(`mode inválido: ${value.mode}`);
  const effective = { ...DEFAULT_POLICY, ...policy, styleProfiles: { ...DEFAULT_STYLE_PROFILES, ...(policy.styleProfiles || {}) } };
  if (!effective.styleProfiles[value.style_profile]) errors.push(`style_profile inválido: ${value.style_profile}`);
  if (!raw.producer || typeof raw.producer !== 'object' || !raw.producer.name || !raw.producer.version || raw.producer.renderer !== RENDERER_VERSION) {
    errors.push('producer debe declarar name, version y renderer output-v2');
  }
  if (options.requireDiffHash && !cleanText(value.metadata.diffHash)) errors.push('metadata.diffHash es obligatorio para este gate');
  const result = validateEnvelope(value.result, effective);
  errors.push(...result.errors);
  warnings.push(...result.warnings);
  if (value.rendered !== undefined) {
    if (typeof value.rendered !== 'string' || !value.rendered.trim()) errors.push('rendered debe ser texto no vacío.');
    else {
      const renderedLint = lintMarkdown(value.rendered, effective, { styleProfile: value.style_profile });
      errors.push(...renderedLint.errors.map((error) => `rendered: ${error}`));
      warnings.push(...renderedLint.warnings.map((warning) => `rendered: ${warning}`));
    }
  }
  return { ok: errors.length === 0, errors, warnings, value, result: result.value };
}

function finalizeAssistantMessage(message, policy = DEFAULT_POLICY, options = {}) {
  const effective = { ...DEFAULT_POLICY, ...policy, styleProfiles: { ...DEFAULT_STYLE_PROFILES, ...(policy.styleProfiles || {}) } };
  const styleProfile = options.styleProfile || effective.styleProfile || 'executive';
  const rendered = String(message ?? '');
  const lint = lintMarkdown(rendered, effective, { styleProfile });
  const evidencePath = cleanText(options.transcriptPath || 'runtime:last_assistant_message') || 'runtime:last_assistant_message';
  const status = lint.ok ? 'PASS' : 'BLOCKED';
  const artifact = createArtifact({
    schema: SCHEMA,
    status,
    decision: lint.ok ? 'La respuesta final cumple el contrato de salida.' : 'La respuesta final no cumple el contrato de salida.',
    recommendation: lint.ok ? 'Comunicar la respuesta final.' : 'Corregir la respuesta final y volver a intentar el cierre.',
    benefits: lint.ok ? ['La respuesta es verificable antes de comunicarla.'] : [],
    risks: lint.errors.slice(0, 3).map((error) => ({ description: error, mitigation: 'Aplicar el perfil de salida configurado.' })),
    technical_required: false,
    technical_basis: [],
    next_action: lint.ok ? 'Continuar con el siguiente paso autorizado.' : 'Emitir una respuesta que cumpla el perfil configurado.',
    evidence: [{ path: evidencePath, label: 'respuesta final del asistente' }],
    artifacts: [],
    metadata: { capture: 'last_assistant_message', lintErrors: lint.errors, lintWarnings: lint.warnings }
  }, {
    operation: options.operation || 'runtime.stop',
    kind: options.kind || 'answer',
    mode: options.mode || 'compact',
    styleProfile,
    rendered,
    producer: options.producer || { name: 'agamenon-runtime', version: options.version || 'unknown' },
    metadata: {
      source: options.source || 'assistant-final',
      sessionId: options.sessionId || null,
      turnId: options.turnId || null,
      model: options.model || null,
      transcriptPath: options.transcriptPath || null,
      agentTranscriptPath: options.agentTranscriptPath || null
    }
  });
  const validation = validateArtifact(artifact, effective);
  return { ok: lint.ok && validation.ok, artifact, lint, validation, errors: [...lint.errors, ...validation.errors] };
}

function artifactPath(rootDir, filename = 'output-latest.json') {
  if (path.isAbsolute(filename) || filename.split(/[\\/]/u).includes('..')) throw new Error('El nombre del artefacto debe permanecer dentro del repositorio.');
  return path.join(rootDir, 'docs', 'agamenon', 'logs', filename);
}

function writeArtifact(rootDir, artifact, filename = 'output-latest.json') {
  const target = artifactPath(rootDir, filename);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(artifact, null, 2)}\n`, 'utf8');
  return target;
}

function parseInput({ json, file, stdin }) {
  if (json) return JSON.parse(json);
  if (file) return JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  if (stdin) return JSON.parse(stdin);
  throw new Error('Proporciona --json, --file o --stdin.');
}

module.exports = {
  ARTIFACT_SCHEMA,
  ARTIFACT_VERSION,
  DEFAULT_POLICY,
  DEFAULT_STYLE_PROFILES,
  OUTPUT_KINDS,
  OUTPUT_MODES,
  RENDERER_VERSION,
  SCHEMA,
  artifactPath,
  createArtifact,
  ensurePolicy,
  finalizeAssistantMessage,
  lintMarkdown,
  normalizeArtifact,
  normalizeEnvelope,
  parseInput,
  policyPath,
  readPolicy,
  renderExecutive,
  renderOutput,
  styleInstruction,
  validateArtifact,
  validateEnvelope,
  validatePolicy,
  writeArtifact
};
