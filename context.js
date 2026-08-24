'use strict';

const fs = require('fs');
const path = require('path');

const POLICY_SCHEMA = 'agamenon.context-policy.v1';
const MAP_SCHEMA = 'agamenon.context-map.v1';
const AUDIT_SCHEMA = 'agamenon.context-audit.v1';
const CONTEXT_POLICY_PATH = path.join('.agamenon', 'context-policy.json');
const CONTEXT_MAP_PATH = path.join('.agamenon', 'context-map.json');
const PROFILE_START = '<!-- AGAMENON:PROFILE:START -->';
const PROFILE_END = '<!-- AGAMENON:PROFILE:END -->';

const DEFAULT_POLICY = {
  schema: POLICY_SCHEMA,
  version: 1,
  philosophy: {
    rootFile: 'kernel-and-map',
    loading: 'progressive-disclosure',
    ruleOwnership: 'one-rule-one-canonical-owner',
    enforcement: 'prefer-code-schema-test-lint-policy-over-prose'
  },
  rootAgent: {
    targetLines: 100,
    targetWords: 1200,
    warningLines: 140,
    warningWords: 1800,
    hardFailure: false,
    note: 'Heuristics, not universal limits; preserve decision-critical constraints.'
  },
  requiredSections: [
    'mission-and-sources',
    'precedence-and-authority',
    'route-and-safety',
    'evidence-and-verification',
    'project-overlays'
  ],
  prohibitedAsRootDefault: [
    'full manuals',
    'historical transcripts or session logs',
    'duplicated canonical rules',
    'unverified claims',
    'rules without trigger, action, verification, owner and escalation path'
  ],
  ruleFields: ['trigger', 'requiredAction', 'verification', 'ownerOrSource', 'exceptionOrEscalation'],
  placement: {
    keepInRoot: [
      'mission and non-negotiable purpose',
      'instruction precedence and authority',
      'route, safety and external-side-effect guardrails',
      'evidence and verification gates',
      'short project map and overlays'
    ],
    moveToCanonical: {
      domain: 'docs/domain, docs/business or docs/product',
      architecture: 'docs/architecture or ARCHITECTURE.md',
      operations: 'docs/runbooks, docs/operations or RUNBOOK.md',
      verification: 'package.json, pyproject.toml, Makefile, scripts or CI workflows',
      security: 'docs/security, docs/policies or SECURITY.md',
      history: 'docs/incidents, docs/agamenon/archive or the project history system'
    },
    ambiguity: 'Preserve the source and report the conflict; never delete or relocate an unclear rule automatically.'
  }
};

const SOURCE_CANDIDATES = {
  architecture: ['docs/architecture', 'docs/ARCHITECTURE.md', 'ARCHITECTURE.md'],
  domain: ['docs/domain', 'docs/business', 'docs/product'],
  decisions: ['docs/adr', 'docs/decisions'],
  operations: ['docs/runbooks', 'docs/operations', 'RUNBOOK.md'],
  reference: ['docs/reference', 'docs/references'],
  incidents: ['docs/incidents', 'docs/incident'],
  security: ['docs/security', 'docs/policies', 'SECURITY.md'],
  activeWork: ['docs/agamenon', 'agamenon', 'docs/plans', 'docs/specs'],
  verification: ['package.json', 'pyproject.toml', 'Makefile', 'scripts', '.github/workflows']
};

const ROOT_KEEP_CATEGORIES = ['mission', 'sources'];
const MOVE_CATEGORIES = ['domain', 'architecture', 'operations', 'verification', 'security', 'history'];

const RULE_PATTERN = /\b(must|never|always|required|mandatory|invariant|source of truth|canonical|debe|nunca|siempre|obligatorio|invariante|fuente de verdad|can[oó]nic[ao])\b/iu;
const HISTORY_PATTERN = /\b(transcript|conversation|session log|chat history|transcripci[oó]n|conversaci[oó]n|log de sesi[oó]n)\b/iu;
const SECRET_PATTERN = /(api[_ -]?key|token|secret|password|passwd|private[_ -]?key|authorization|BEGIN [A-Z ]+ KEY)/iu;

function clonePolicy() {
  return JSON.parse(JSON.stringify(DEFAULT_POLICY));
}

function relative(rootDir, filePath) {
  return path.relative(rootDir, filePath).split(path.sep).join('/');
}

function readText(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (_) {
    return '';
  }
}

function readJson(filePath) {
  try {
    return JSON.parse(readText(filePath));
  } catch (_) {
    return null;
  }
}

function writeJsonIfChanged(filePath, value) {
  const next = `${JSON.stringify(value, null, 2)}\n`;
  if (readText(filePath) === next) return false;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, next, 'utf8');
  return true;
}

function wordCount(text) {
  return text.trim() ? text.trim().split(/\s+/u).length : 0;
}

function headings(text) {
  return text.split(/\r?\n/u)
    .map((line, index) => {
      const match = /^(#{1,6})\s+(.+)$/u.exec(line);
      return match ? { line: index + 1, level: match[1].length, title: match[2].trim() } : null;
    })
    .filter(Boolean);
}

function classifySection(title, body) {
  const value = `${title} ${body}`.toLowerCase();
  if (/graphify|rtk|tool|herramienta|harness|arn[eé]s/iu.test(title)) return 'sources';
  if (/domain|business|fiscal|accounting|tax|negocio|contable|tribut/iu.test(value)) return 'domain';
  if (/architecture|stack|schema|database|backend|frontend|arquitectura|base de datos/iu.test(value)) return 'architecture';
  if (/deploy|release|operation|vps|production|despliegue|operaci[oó]n/iu.test(value)) return 'operations';
  if (/test|verify|lint|e2e|prueba|verific/iu.test(value)) return 'verification';
  if (/security|secret|credential|privacy|seguridad|credencial|privacidad/iu.test(value)) return 'security';
  if (/source|canonical|truth|fuente|can[oó]nic/iu.test(value)) return 'sources';
  if (/history|transcript|conversation|session|historial|transcripci[oó]n|conversaci[oó]n/iu.test(value)) return 'history';
  if (/mission|purpose|objective|identidad|prop[oó]sito|objetivo/iu.test(value)) return 'mission';
  return 'other';
}

function sectionBodies(text, sectionHeadings) {
  return sectionHeadings.map((heading, index) => {
    const next = sectionHeadings[index + 1];
    const lines = text.split(/\r?\n/u);
    const body = lines.slice(heading.line, next ? next.line - 1 : lines.length).join('\n');
    return { ...heading, body, category: classifySection(heading.title, body) };
  });
}

function redactCandidate(line) {
  if (SECRET_PATTERN.test(line)) return '[redacted sensitive-looking rule]';
  return line.trim().slice(0, 180);
}

function ruleCandidates(text) {
  return text.split(/\r?\n/u).map((line, index) => {
    if (!RULE_PATTERN.test(line) || line.trim().startsWith('```')) return null;
    return { line: index + 1, sample: redactCandidate(line) };
  }).filter(Boolean).slice(0, 80);
}

function maskManagedBlocks(text) {
  return text.replace(/<!-- AGAMENON:START -->[\s\S]*?<!-- AGAMENON:END -->|<!-- AGAMENON:PROFILE:START -->[\s\S]*?<!-- AGAMENON:PROFILE:END -->/gu, (block) => block.replace(/[^\r\n]/gu, ' '));
}

function existingPath(rootDir, candidate) {
  const target = path.join(rootDir, candidate);
  return fs.existsSync(target) ? candidate.replace(/\\/gu, '/') : null;
}

function canonicalSources(rootDir) {
  return Object.entries(SOURCE_CANDIDATES).map(([category, candidates]) => ({
    category,
    paths: candidates.map((candidate) => existingPath(rootDir, candidate)).filter(Boolean)
  })).filter((item) => item.paths.length > 0);
}

function sourceForCategory(sources, category) {
  return sources.find((item) => item.category === category)?.paths[0] || null;
}

function sectionForLine(sections, line) {
  return [...sections].reverse().find((section) => section.line <= line) || null;
}

function contextActions(fileName, agent, sources, policy) {
  const actions = [];
  const moveTargets = policy.placement?.moveToCanonical || DEFAULT_POLICY.placement.moveToCanonical;
  for (const section of agent.headings) {
    if (!MOVE_CATEGORIES.includes(section.category)) continue;
    const target = sourceForCategory(sources, section.category);
    actions.push({
      action: target ? 'MOVE_OR_LINK' : 'DECLARE_CANONICAL_SOURCE',
      file: fileName,
      from: { line: section.line, heading: section.title, category: section.category },
      target: target || moveTargets[section.category] || null,
      rule: 'Preserve the rule, add provenance, and keep only a short link or gate in the root agent file.',
      safeToAutomate: false
    });
  }
  for (const candidate of agent.ruleCandidates) {
    const section = sectionForLine(agent.headings, candidate.line);
    if (!section || ROOT_KEEP_CATEGORIES.includes(section.category)) continue;
    const target = sourceForCategory(sources, section.category);
    actions.push({
      action: 'REVIEW_RULE_OWNER',
      file: fileName,
      from: { line: candidate.line, sample: candidate.sample, category: section.category },
      target: target || moveTargets[section.category] || null,
      rule: 'A rule needs a trigger, required action, verification, owner/source and exception/escalation.',
      safeToAutomate: false
    });
  }
  if (agent.warnings.some((warning) => warning.code === 'ROOT_AGENT_TOO_LONG' || warning.code === 'ROOT_AGENT_ABOVE_TARGET')) {
    actions.push({
      action: 'COMPACT_KERNEL',
      file: fileName,
      target: 'AGENTS.md as kernel and map; nested or canonical documents for detail',
      rule: 'Treat line and word budgets as heuristics. Do not remove decision-critical constraints.',
      safeToAutomate: false
    });
  }
  return actions;
}

function contextMap(rootDir, policy = clonePolicy()) {
  const sources = canonicalSources(rootDir);
  return {
    schema: MAP_SCHEMA,
    version: 1,
    rootAgent: 'AGENTS.md',
    agentFiles: [
      { file: 'AGENTS.md', role: 'kernel-and-map', precedence: 'project-root' },
      { file: 'CLAUDE.md', role: 'compatibility-entrypoint', precedence: 'consumer-specific' },
      { file: 'GEMINI.md', role: 'compatibility-entrypoint', precedence: 'consumer-specific' }
    ],
    policy: CONTEXT_POLICY_PATH.replace(/\\/gu, '/'),
    loading: {
      always: ['AGENTS.md'],
      justInTime: sources.map((item) => item.category),
      excludedByDefault: ['docs/agamenon/archive', 'docs/archive', 'node_modules', 'dist', 'build']
    },
    sources,
    placement: policy.placement,
    policySummary: {
      targetLines: policy.rootAgent.targetLines,
      targetWords: policy.rootAgent.targetWords,
      warningLines: policy.rootAgent.warningLines,
      warningWords: policy.rootAgent.warningWords
    }
  };
}

function analyzeAgent(rootDir, fileName, policy) {
  const filePath = path.join(rootDir, fileName);
  const text = readText(filePath);
  const lineCount = text ? text.split(/\r?\n/u).length - (text.endsWith('\n') ? 1 : 0) : 0;
  const words = wordCount(text);
  const editableText = maskManagedBlocks(text);
  const sections = sectionBodies(editableText, headings(editableText));
  const warnings = [];
  const errors = [];
  const contextMarkers = [
    '<!-- AGAMENON:PROFILE:START -->',
    '<!-- AGAMENON:PROFILE:END -->'
  ];

  if (!text) errors.push({ code: 'MISSING_AGENT_FILE', message: `${fileName} no existe o está vacío.` });
  if (lineCount > policy.rootAgent.warningLines || words > policy.rootAgent.warningWords) {
    warnings.push({
      code: 'ROOT_AGENT_TOO_LONG',
      message: `${fileName} supera el umbral de advertencia (${lineCount} líneas, ${words} palabras).`,
      recommendation: 'Mover detalle a una fuente canónica y conservar un enlace en el kernel.'
    });
  } else if (lineCount > policy.rootAgent.targetLines || words > policy.rootAgent.targetWords) {
    warnings.push({
      code: 'ROOT_AGENT_ABOVE_TARGET',
      message: `${fileName} supera el objetivo heurístico (${lineCount} líneas, ${words} palabras).`,
      recommendation: 'Revisar si cada regla cambia una decisión del agente.'
    });
  }
  if ((text.match(/<!-- AGAMENON:PROFILE:START -->/gu) || []).length !== 1
      || (text.match(/<!-- AGAMENON:PROFILE:END -->/gu) || []).length !== 1) {
    errors.push({ code: 'PROFILE_BLOCK_INVALID', message: `${fileName} no tiene exactamente un bloque de perfil administrado.` });
  }
  if (HISTORY_PATTERN.test(text)) {
    warnings.push({
      code: 'HISTORY_IN_ROOT',
      message: `${fileName} contiene señales de historial o transcripción.`,
      recommendation: 'Conservar decisiones vigentes; mover la transcripción a un artefacto histórico.'
    });
  }
  if (!/canonical|source of truth|fuente de verdad|can[oó]nic/iu.test(text)) {
    warnings.push({
      code: 'SOURCE_MAP_MISSING',
      message: `${fileName} no declara un mapa claro de fuentes canónicas.`,
      recommendation: 'Usar el mapa generado en .agamenon/context-map.json.'
    });
  }

  return {
    file: fileName,
    exists: Boolean(text),
    lines: lineCount,
    words,
    headings: sections.map(({ line, level, title, category }) => ({ line, level, title, category })),
    categories: [...new Set(sections.map((section) => section.category))],
    ruleCandidates: ruleCandidates(editableText),
    contextMarkers,
    warnings,
    errors,
    status: errors.length ? 'FAIL' : warnings.length ? 'WARN' : 'PASS'
  };
}

function auditContext(rootDir) {
  const policyPath = path.join(rootDir, CONTEXT_POLICY_PATH);
  const mapPath = path.join(rootDir, CONTEXT_MAP_PATH);
  const policy = readJson(policyPath) || clonePolicy();
  const agents = ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md'].map((fileName) => analyzeAgent(rootDir, fileName, policy));
  const errors = agents.flatMap((agent) => agent.errors.map((error) => ({ file: agent.file, ...error })));
  const warnings = agents.flatMap((agent) => agent.warnings.map((warning) => ({ file: agent.file, ...warning })));
  const sources = canonicalSources(rootDir);
  const actions = agents.flatMap((agent) => contextActions(agent.file, agent, sources, policy));
  if (!sources.some((item) => item.category === 'domain')) {
    warnings.push({ code: 'DOMAIN_SOURCE_NOT_DETECTED', message: 'No se detectó una fuente canónica de dominio.', recommendation: 'Declarar el documento de reglas de negocio o confirmar que aún no existe.' });
  }
  if (!sources.some((item) => item.category === 'verification')) {
    warnings.push({ code: 'VERIFICATION_SOURCE_NOT_DETECTED', message: 'No se detectó una fuente canónica de verificación.', recommendation: 'Declarar comandos ejecutables de test, lint o build.' });
  }
  if (!fs.existsSync(policyPath)) errors.push({ code: 'CONTEXT_POLICY_MISSING', message: 'Falta .agamenon/context-policy.json.' });
  if (!fs.existsSync(mapPath)) errors.push({ code: 'CONTEXT_MAP_MISSING', message: 'Falta .agamenon/context-map.json.' });

  return {
    schema: AUDIT_SCHEMA,
    version: 1,
    root: rootDir,
    ok: errors.length === 0,
    policy: { path: relative(rootDir, policyPath), exists: fs.existsSync(policyPath), value: policy },
    map: { path: relative(rootDir, mapPath), exists: fs.existsSync(mapPath), sources },
    agents,
    actions,
    errors,
    warnings,
    nextActions: [
      ...(errors.some((error) => /CONTEXT_POLICY_MISSING|CONTEXT_MAP_MISSING/iu.test(error.code)) ? ['Ejecutar `setup context apply` para generar la política y el mapa.'] : []),
      ...(warnings.some((warning) => /ROOT_AGENT|HISTORY_IN_ROOT/iu.test(warning.code)) ? ['Revisar la compactación semántica del kernel con las fuentes canónicas detectadas.'] : [])
    ]
  };
}

function ensureContextArtifacts(rootDir) {
  const policyPath = path.join(rootDir, CONTEXT_POLICY_PATH);
  const mapPath = path.join(rootDir, CONTEXT_MAP_PATH);
  const existingPolicy = readJson(policyPath);
  const policy = existingPolicy && existingPolicy.schema === POLICY_SCHEMA
    ? { ...clonePolicy(), ...existingPolicy, rootAgent: { ...clonePolicy().rootAgent, ...(existingPolicy.rootAgent || {}) } }
    : clonePolicy();
  const map = contextMap(rootDir, policy);
  const policyChanged = writeJsonIfChanged(policyPath, policy);
  const mapChanged = writeJsonIfChanged(mapPath, map);
  return {
    schema: 'agamenon.context-setup.v1',
    policy: relative(rootDir, policyPath),
    map: relative(rootDir, mapPath),
    changed: policyChanged || mapChanged,
    policyChanged,
    mapChanged,
    audit: auditContext(rootDir)
  };
}

function projectContextSummary(rootDir) {
  const policy = readJson(path.join(rootDir, CONTEXT_POLICY_PATH)) || clonePolicy();
  const sources = canonicalSources(rootDir);
  return {
    policyPath: CONTEXT_POLICY_PATH.replace(/\\/gu, '/'),
    mapPath: CONTEXT_MAP_PATH.replace(/\\/gu, '/'),
    targetLines: policy.rootAgent.targetLines,
    targetWords: policy.rootAgent.targetWords,
    warningLines: policy.rootAgent.warningLines,
    warningWords: policy.rootAgent.warningWords,
    sourceCategories: sources.map((item) => item.category)
  };
}

module.exports = {
  AUDIT_SCHEMA,
  CONTEXT_MAP_PATH,
  CONTEXT_POLICY_PATH,
  DEFAULT_POLICY,
  MAP_SCHEMA,
  POLICY_SCHEMA,
  PROFILE_END,
  PROFILE_START,
  auditContext,
  canonicalSources,
  contextMap,
  ensureContextArtifacts,
  projectContextSummary
};
