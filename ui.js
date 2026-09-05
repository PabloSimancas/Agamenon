'use strict';

const fs = require('fs');
const path = require('path');

const SYSTEM_SCHEMA = 'agamenon.ui-system.v1';
const INTENT_SCHEMA = 'agamenon.ui-intent.v1';
const EVIDENCE_SCHEMA = 'agamenon.ui-evidence.v1';
const REPORT_SCHEMA = 'agamenon.ui-report.v1';
const AUDIT_SCHEMA = 'agamenon.ui-audit.v1';
const CREATE_SCHEMA = 'agamenon.ui-create.v1';
const REVIEW_BOARD_SCHEMA = 'agamenon.ui-review-board.v1';
const SHOWROOM_SCHEMA = 'agamenon.ui-showroom.v1';
const VISUAL_REVIEW_SCHEMA = 'agamenon.ui-visual-review.v1';

const LAYERS = ['foundations', 'tokens', 'coreSystems', 'components', 'patterns', 'guidelines', 'governance'];
const ROUTE_ARCHETYPES = new Set(['simple-form', 'master-detail', 'card-grid', 'dense-data', 'board', 'dashboard', 'custom']);
const AUTHORITY_KINDS = new Set(['mockup', 'template', 'pattern', 'layout-family', 'route-exception', 'pending', 'reference', 'approved-runtime']);
const CAPABILITY_STATUSES = new Set(['covered', 'open', 'entropic']);
const VIEWPORT_CONTRACTS = new Set(['responsive-reflow', 'fixed-floor', 'native-adaptive']);
const EVIDENCE_STATUSES = new Set(['PASS', 'FAIL', 'NOT_RUN']);
const INTENT_STATUSES = new Set(['draft', 'approved']);
const REVIEW_BOARD_STATUSES = new Set(['draft', 'approved', 'v2-partial-approval', 'reset-v2-pending-first-approval']);
const REVIEW_ITEM_STATUSES = new Set(['draft', 'pending', 'changes-requested', 'approved']);
const REVIEW_SCOPES = new Set(['route', 'family', 'batch']);
const REVIEW_BOARD_POLICIES = new Set(['per-route', 'per-family-or-pattern']);
const INTENT_MIN_VISUAL_PAGES = 1;
const INTENT_MAX_VISUAL_PAGES = 5;
const VISUAL_REVIEW_DIMENSIONS = [
  'orientation', 'composition', 'patternFit', 'hierarchy', 'copyNecessity', 'grouping', 'boundaryGrammar', 'density', 'scanPath', 'rhythm',
  'controlCoherence', 'controlSizing', 'contentFit', 'firstViewport', 'iconGrammar', 'actionLocality', 'flowContinuity', 'functionalPreservation'
];
const INTENT_REQUIRED_SECTIONS = [
  'project-objective',
  'audience-context',
  'design-philosophy',
  'tone-voice',
  'visual-direction',
  'reference-gallery',
  'general-invariants',
  'boundaries',
  'approval'
];
const INTENT_REQUIRED_INVARIANTS = [
  'content-reachable',
  'scroll-ownership',
  'horizontal-overflow',
  'reflow',
  'focus-visibility',
  'action-context',
  'feedback-recovery',
  'state-coverage'
];
const INTENT_TEMPLATE_PATH = path.join(__dirname, 'skill', 'agamenon-ui', 'assets', 'templates', 'ui-intent.html');
const REVIEW_BOARD_TEMPLATE_PATH = path.join(__dirname, 'skill', 'agamenon-ui', 'assets', 'templates', 'ui-review-board.html');
const REQUIRED_ASSERTIONS = [
  'contentReachable',
  'pageHorizontalOverflowFree',
  'localScrollOwned',
  'reflow',
  'sourceOrderMeaningful',
  'focusOrder',
  'focusNotObscured',
  'targetSize',
  'primaryActionReachable',
  'actionContext',
  'feedbackVisible',
  'recoveryDeclared',
  'stateRendered',
  'authorityMatch'
];

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function uniqueStrings(values) {
  const seen = new Set();
  const duplicates = [];
  for (const value of values) {
    if (seen.has(value)) duplicates.push(value);
    seen.add(value);
  }
  return { values: [...seen], duplicates };
}

function cellKey(routeId, stateId, viewportId) {
  return `${routeId}::${stateId}::${viewportId}`;
}

function relative(rootDir, filePath) {
  return path.relative(rootDir, filePath).replaceAll('\\', '/');
}

function readJson(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  try {
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`${filePath}: JSON inválido: ${error.message}`);
  }
}

function validateVisualReview(document) {
  const errors = [];
  if (!isObject(document)) errors.push('El artefacto de revisión visual debe ser un objeto JSON.');
  if (!isObject(document)) return { schema: VISUAL_REVIEW_SCHEMA, version: 1, ok: false, status: 'FAIL', errors, document };
  if (document.schema !== VISUAL_REVIEW_SCHEMA) errors.push(`schema debe ser ${VISUAL_REVIEW_SCHEMA}.`);
  if (document.version !== 1) errors.push('version debe ser 1.');
  if (!nonEmptyString(document.routeId)) errors.push('routeId es obligatorio.');
  if (!['create', 'refactor'].includes(document.mode)) errors.push('mode debe ser create o refactor.');
  if (!['delegated', 'separate-pass'].includes(document.reviewMode)) errors.push('reviewMode debe ser delegated o separate-pass.');
  if (document.intent?.approved !== true) errors.push('intent.approved debe ser true.');
  if (document.authority?.approved !== true) errors.push('authority.approved debe ser true.');
  if (!['family', 'route'].includes(document.authority?.scope)) errors.push('authority.scope debe ser family o route.');
  if (!nonEmptyString(document.authority?.itemId)) errors.push('authority.itemId es obligatorio.');
  if (document.authority?.scope === 'family' && !['layout-family', 'pattern'].includes(document.authority?.familyKind)) errors.push('authority.familyKind debe ser layout-family o pattern para scope family.');

  const lineage = document.authorityLineage;
  for (const key of ['layoutFamily', 'pattern', 'shell']) if (!nonEmptyString(lineage?.[key])) errors.push(`authorityLineage.${key} es obligatorio.`);
  if (typeof lineage?.routeOverride !== 'boolean') errors.push('authorityLineage.routeOverride debe ser boolean.');
  if (lineage?.routeOverride === true) {
    for (const key of ['reason', 'owner', 'expiresOn', 'alternativeEvidence']) if (!nonEmptyString(lineage?.[key])) errors.push(`authorityLineage.${key} es obligatorio para routeOverride.`);
    if (document.authority?.scope !== 'route') errors.push('routeOverride=true requiere authority.scope=route.');
  }

  const task = document.task;
  for (const key of ['primary', 'firstDecision', 'nextAction', 'scanNarrative']) if (!nonEmptyString(task?.[key])) errors.push(`task.${key} es obligatorio.`);
  const regions = document.density?.regions;
  if (!Array.isArray(regions) || !regions.length) errors.push('density.regions es obligatorio.');
  else regions.forEach((region, index) => {
    if (!['compact', 'comfortable', 'expanded'].includes(region?.mode)) errors.push(`density.regions[${index}].mode no es válido.`);
    if (!nonEmptyString(region?.reason)) errors.push(`density.regions[${index}].reason es obligatorio.`);
  });
  if (!nonEmptyString(document.visualWeights?.dominant)) errors.push('visualWeights.dominant es obligatorio.');

  const composition = document.composition;
  if (!nonEmptyString(composition?.pattern)) errors.push('composition.pattern es obligatorio.');
  if (!Array.isArray(composition?.hierarchy) || composition.hierarchy.length < 3) errors.push('composition.hierarchy debe declarar al menos página → grupo → unidad/control.');
  const groups = composition?.semanticGroups;
  if (!Array.isArray(groups) || !groups.length) errors.push('composition.semanticGroups es obligatorio.');
  else {
    const groupIds = new Set();
    const memberIds = new Set();
    groups.forEach((group, index) => {
      if (!nonEmptyString(group?.id)) errors.push(`composition.semanticGroups[${index}].id es obligatorio.`);
      if (groupIds.has(group?.id)) errors.push(`composition.semanticGroups[${index}].id está duplicado.`);
      groupIds.add(group?.id);
      if (!nonEmptyString(group?.purpose)) errors.push(`composition.semanticGroups[${index}].purpose es obligatorio.`);
      if (!Array.isArray(group?.itemIds) || !group.itemIds.length) errors.push(`composition.semanticGroups[${index}].itemIds es obligatorio.`);
      else group.itemIds.forEach((itemId) => {
        if (!nonEmptyString(itemId)) errors.push(`composition.semanticGroups[${index}].itemIds contiene un id vacío.`);
        if (memberIds.has(itemId)) errors.push(`composition.semanticGroups reutiliza el miembro ${itemId} sin relación compartida declarada.`);
        memberIds.add(itemId);
      });
      if (!Number.isInteger(group?.order)) errors.push(`composition.semanticGroups[${index}].order es obligatorio.`);
      if (!['compact', 'comfortable', 'expanded'].includes(group?.density)) errors.push(`composition.semanticGroups[${index}].density no es válido.`);
      if (!['proximity', 'divider', 'heading', 'surface', 'disclosure'].includes(group?.boundary)) errors.push(`composition.semanticGroups[${index}].boundary no es válido.`);
      if (group?.boundary === 'surface' && !nonEmptyString(group?.boundaryReason)) errors.push(`composition.semanticGroups[${index}].boundaryReason es obligatorio para surface.`);
    });
  }
  const row = composition?.rowAnatomy;
  if (row?.shared !== true) errors.push('composition.rowAnatomy.shared debe ser true.');
  for (const key of ['label', 'helper', 'valueOrControl', 'state', 'action']) if (!nonEmptyString(row?.[key])) errors.push(`composition.rowAnatomy.${key} es obligatorio.`);
  for (const key of ['withinGroup', 'betweenGroups', 'semanticOrder']) {
    const value = composition?.relationships?.[key];
    if (!(Array.isArray(value) ? value.length > 0 : nonEmptyString(value))) errors.push(`composition.relationships.${key} es obligatorio.`);
  }
  const boundary = composition?.boundaryPolicy;
  if (boundary?.oneMechanismPerLevel !== true) errors.push('composition.boundaryPolicy.oneMechanismPerLevel debe ser true.');
  if (!nonEmptyString(boundary?.default)) errors.push('composition.boundaryPolicy.default es obligatorio.');
  if (!['none', 'selective', 'structural'].includes(boundary?.surfaceUsage)) errors.push('composition.boundaryPolicy.surfaceUsage no es válido.');
  if (boundary?.surfaceUsage !== 'none' && !nonEmptyString(boundary?.surfaceReason)) errors.push('composition.boundaryPolicy.surfaceReason es obligatorio cuando existe surface usage.');
  const budget = composition?.contentBudget;
  if (budget?.status !== 'PASS') errors.push('composition.contentBudget.status debe ser PASS.');
  if (budget?.deletionPass !== true) errors.push('composition.contentBudget.deletionPass debe ser true.');
  if (budget?.redundancyCheck !== true) errors.push('composition.contentBudget.redundancyCheck debe ser true.');
  if (!Array.isArray(budget?.roles) || !budget.roles.length) errors.push('composition.contentBudget.roles es obligatorio.');
  else budget.roles.forEach((role, index) => {
    if (!nonEmptyString(role?.role)) errors.push(`composition.contentBudget.roles[${index}].role es obligatorio.`);
    if (!Number.isInteger(role?.count) || role.count < 0) errors.push(`composition.contentBudget.roles[${index}].count debe ser un entero no negativo.`);
    if (!nonEmptyString(role?.keepReason)) errors.push(`composition.contentBudget.roles[${index}].keepReason es obligatorio.`);
  });
  const scan = composition?.scanTest;
  if (scan?.status !== 'PASS') errors.push('composition.scanTest.status debe ser PASS.');
  for (const key of ['firstGlance', 'firstDecision', 'nextAction', 'evidence']) if (!nonEmptyString(scan?.[key])) errors.push(`composition.scanTest.${key} es obligatorio.`);

  const beforeAfter = document.beforeAfter;
  if (beforeAfter?.sameFixture !== true) errors.push('beforeAfter.sameFixture debe ser true.');
  if (beforeAfter?.sameViewport !== true) errors.push('beforeAfter.sameViewport debe ser true.');
  for (const key of ['authority', 'implemented']) if (!nonEmptyString(beforeAfter?.[key])) errors.push(`beforeAfter.${key} es obligatorio.`);
  if (document.mode === 'refactor' && !nonEmptyString(beforeAfter?.current)) errors.push('beforeAfter.current es obligatorio para refactor.');

  for (const dimension of VISUAL_REVIEW_DIMENSIONS) {
    const item = document.rubric?.[dimension];
    if (item?.status !== 'PASS' && !(item?.status === 'NA' && nonEmptyString(item?.reason))) errors.push(`rubric.${dimension}.status debe ser PASS o NA con reason.`);
    if (!nonEmptyString(item?.evidence)) errors.push(`rubric.${dimension}.evidence es obligatorio.`);
  }
  if (document.reviewMode === 'delegated') {
    const reviewers = ['composition', 'visual', 'flow'].map((role) => document.reviews?.[role]?.reviewer).filter(nonEmptyString);
    if (new Set(reviewers).size !== 3) errors.push('reviewMode delegated requiere tres revisores distintos para composition, visual y flow.');
  }
  for (const role of ['composition', 'visual', 'flow']) {
    const review = document.reviews?.[role];
    if (review?.status !== 'PASS') errors.push(`reviews.${role}.status debe ser PASS.`);
    if (review?.independentPass !== true) errors.push(`reviews.${role}.independentPass debe ser true.`);
    if (!nonEmptyString(review?.reviewer)) errors.push(`reviews.${role}.reviewer es obligatorio.`);
    if (!nonEmptyString(review?.evidence)) errors.push(`reviews.${role}.evidence es obligatorio.`);
  }
  if (document.mode === 'refactor') {
    if (document.behaviorPreserved !== true) errors.push('behaviorPreserved debe ser true para un refactor.');
    if (document.functionalInventory?.status !== 'PASS') errors.push('functionalInventory.status debe ser PASS.');
    if (!nonEmptyString(document.functionalInventory?.diff)) errors.push('functionalInventory.diff es obligatorio.');
  }
  if (!nonEmptyString(beforeAfter?.notes)) errors.push('beforeAfter.notes es obligatorio.');
  asArray(document.exceptions).forEach((exception, index) => {
    for (const key of ['id', 'scope', 'reason', 'owner', 'expiresOn', 'alternativeEvidence']) if (!nonEmptyString(exception?.[key])) errors.push(`exceptions[${index}].${key} es obligatorio.`);
  });
  if (document.status !== 'PASS') errors.push('status debe ser PASS.');
  return { schema: VISUAL_REVIEW_SCHEMA, version: 1, ok: errors.length === 0, status: errors.length ? 'FAIL' : 'PASS', errors, document };
}

function validateVisualReviewFile(filePath) {
  try {
    const result = validateVisualReview(readJson(filePath));
    return { ...result, file: filePath };
  } catch (error) {
    return { schema: VISUAL_REVIEW_SCHEMA, version: 1, ok: false, status: 'FAIL', errors: [error.message], document: null, file: filePath };
  }
}

function writeText(filePath, content, { overwrite = false } = {}) {
  if (fs.existsSync(filePath) && !overwrite) throw new Error(`El archivo ya existe: ${filePath}. Usa --force para reemplazarlo.`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.tmp-${process.pid}`;
  fs.writeFileSync(tempPath, content, 'utf8');
  try {
    fs.renameSync(tempPath, filePath);
  } catch (error) {
    try { fs.unlinkSync(tempPath); } catch (_) { /* best effort */ }
    throw error;
  }
  return filePath;
}

function createIntentTemplate() {
  return fs.readFileSync(INTENT_TEMPLATE_PATH, 'utf8');
}

function createReviewBoardTemplate() {
  return fs.readFileSync(REVIEW_BOARD_TEMPLATE_PATH, 'utf8');
}

function htmlText(value) {
  return String(value || '')
    .replace(/<!--[\s\S]*?-->/gu, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/giu, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/giu, ' ')
    .replace(/<[^>]+>/gu, ' ')
    .replace(/&nbsp;/giu, ' ')
    .replace(/&amp;/giu, '&')
    .replace(/&lt;/giu, '<')
    .replace(/&gt;/giu, '>')
    .replace(/\s+/gu, ' ')
    .trim();
}

function htmlAttribute(openingTag, name) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  return String(openingTag || '').match(new RegExp(`\\b${escapedName}=["']([^"']*)["']`, 'iu'))?.[1] || null;
}

function intentSection(html, sectionId) {
  const escapedId = sectionId.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const expression = new RegExp(`<section\\b[^>]*data-agamenon-section=["']${escapedId}["'][^>]*>([\\s\\S]*?)<\\/section>`, 'iu');
  return String(html || '').match(expression);
}

function intentReferenceFigures(html) {
  const expression = /<figure\b[^>]*data-agamenon-reference=["']true["'][^>]*>([\s\S]*?)<\/figure>/giu;
  return [...String(html || '').matchAll(expression)].map((match) => {
    const body = match[1];
    const placeholder = /data-agamenon-placeholder=["']true["']/iu.test(match[0]);
    const hasImage = /<img\b[^>]*\bsrc=["'](?!about:blank["'])(?!["'])[^"']+["']/iu.test(body);
    const hasLink = /<a\b[^>]*\bhref=["'](?!#)(?!javascript:)(?!["'])[^"']+["']/iu.test(body);
    return { placeholder, visual: hasImage || hasLink };
  });
}

function inspectIntentDocument(content, filePath = null) {
  const html = String(content || '');
  const errors = [];
  const sections = {};
  const root = html.match(/<html\b([^>]*)>/iu)?.[1] || '';
  const schema = root.match(/data-agamenon-intent-schema=["']([^"']+)["']/iu)?.[1] || null;
  const documentVersion = root.match(/data-agamenon-intent-version=["']([^"']+)["']/iu)?.[1] || null;
  const status = root.match(/data-agamenon-intent-status=["']([^"']+)["']/iu)?.[1] || null;

  if (!/^\s*<!doctype\s+html\b/iu.test(html)) errors.push('El brief debe comenzar con <!doctype html>.');
  if (!/<html\b[\s\S]*<\/html>/iu.test(html)) errors.push('El brief debe contener un documento HTML completo.');
  if (schema !== INTENT_SCHEMA) errors.push(`data-agamenon-intent-schema debe ser ${INTENT_SCHEMA}.`);
  if (documentVersion !== '1') errors.push('data-agamenon-intent-version debe ser 1.');
  if (!INTENT_STATUSES.has(status)) errors.push('data-agamenon-intent-status debe ser draft o approved.');

  for (const sectionId of INTENT_REQUIRED_SECTIONS) {
    const match = intentSection(html, sectionId);
    if (!match) {
      errors.push(`Falta la sección obligatoria ${sectionId}.`);
      sections[sectionId] = { present: false, complete: false, words: 0 };
      continue;
    }
    const body = match[1];
    const placeholder = /data-agamenon-placeholder=["']true["']/iu.test(body);
    const text = htmlText(body);
    const complete = !placeholder && text.length > 0;
    if (placeholder || !complete) errors.push(`La sección ${sectionId} todavía no está completada.`);
    sections[sectionId] = { present: true, complete, words: text ? text.split(/\s+/u).length : 0 };
  }

  const generalInvariantSection = intentSection(html, 'general-invariants')?.[1] || '';
  const invariants = {};
  for (const invariantId of INTENT_REQUIRED_INVARIANTS) {
    const escapedId = invariantId.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
    const present = new RegExp(`data-agamenon-invariant=["']${escapedId}["']`, 'iu').test(generalInvariantSection);
    invariants[invariantId] = present;
    if (!present) errors.push(`Falta la invariante general ${invariantId} en el brief.`);
  }

  const imageCount = (html.match(/<img\b/giu) || []).length;
  const referenceSection = intentSection(html, 'reference-gallery')?.[1] || '';
  const references = intentReferenceFigures(referenceSection);
  const referenceCount = references.length;
  const visualPageCount = references.filter((reference) => !reference.placeholder && reference.visual).length;
  if (referenceCount < INTENT_MIN_VISUAL_PAGES) {
    errors.push('El brief debe incluir al menos ' + INTENT_MIN_VISUAL_PAGES + ' página visual de muestra real en reference-gallery.');
  }
  if (referenceCount > INTENT_MAX_VISUAL_PAGES) {
    errors.push('El brief permite como máximo ' + INTENT_MAX_VISUAL_PAGES + ' páginas visuales de muestra en reference-gallery.');
  }
  references.forEach((reference, index) => {
    if (!reference.placeholder && !reference.visual) errors.push('La referencia visual ' + (index + 1) + ' debe incluir una imagen con src real o un enlace.');
  });
  if (visualPageCount < INTENT_MIN_VISUAL_PAGES) {
    errors.push('El brief debe incluir al menos ' + INTENT_MIN_VISUAL_PAGES + ' página visual de muestra no-placeholder.');
  }
  if (status === 'draft' && errors.length === 0) errors.push('El brief está completo, pero debe aprobarse antes de crear una pantalla.');
  const result = {
    schema: INTENT_SCHEMA,
    version: 1,
    file: filePath,
    documentVersion,
    status,
    ok: errors.length === 0,
    ready: errors.length === 0 && status === 'approved',
    errors,
    sections,
    invariants,
    references: { figures: referenceCount, visualPages: visualPageCount, images: imageCount }
  };
  return result;
}

function inspectIntentFile(filePath) {
  if (!filePath || !fs.existsSync(filePath)) {
    return {
      schema: INTENT_SCHEMA,
      version: 1,
      file: filePath,
      status: null,
      ok: false,
      ready: false,
      errors: ['El documento HTML de intención no existe.'],
      sections: {},
      invariants: {},
      references: { figures: 0, images: 0 }
    };
  }
  try {
    return inspectIntentDocument(fs.readFileSync(filePath, 'utf8'), filePath);
  } catch (error) {
    return {
      schema: INTENT_SCHEMA,
      version: 1,
      file: filePath,
      status: null,
      ok: false,
      ready: false,
      errors: [error.message],
      sections: {},
      invariants: {},
      references: { figures: 0, images: 0 }
    };
  }
}

function inspectReviewBoardDocument(content, filePath = null) {
  const html = String(content || '');
  const errors = [];
  const readinessErrors = [];
  const root = html.match(/<html\b([^>]*)>/iu)?.[1] || '';
  const schema = htmlAttribute(root, 'data-agamenon-review-board');
  const documentVersion = htmlAttribute(root, 'data-agamenon-review-version');
  const status = htmlAttribute(root, 'data-agamenon-review-status');
  const items = [];

  if (!/^\s*<!doctype\s+html\b/iu.test(html)) errors.push('El showroom debe comenzar con <!doctype html>.');
  if (!/<html\b[\s\S]*<\/html>/iu.test(html)) errors.push('El showroom debe contener un documento HTML completo.');
  if (schema !== REVIEW_BOARD_SCHEMA) errors.push(`data-agamenon-review-board debe ser ${REVIEW_BOARD_SCHEMA}.`);
  if (!['1', '2'].includes(documentVersion)) errors.push('data-agamenon-review-version debe ser 1 o 2.');
  if (!REVIEW_BOARD_STATUSES.has(status)) errors.push('data-agamenon-review-status debe ser draft, approved, v2-partial-approval o reset-v2-pending-first-approval.');

  const itemExpression = /<[a-z][^>]*\bdata-agamenon-review-item=["'][^"']+["'][^>]*>/giu;
  for (const match of html.matchAll(itemExpression)) {
    const openingTag = match[0];
    const item = {
      id: htmlAttribute(openingTag, 'data-agamenon-review-item'),
      route: htmlAttribute(openingTag, 'data-agamenon-review-route'),
      family: htmlAttribute(openingTag, 'data-agamenon-review-family'),
      kind: htmlAttribute(openingTag, 'data-agamenon-review-kind'),
      familyKind: htmlAttribute(openingTag, 'data-agamenon-review-family-kind'),
      scope: htmlAttribute(openingTag, 'data-agamenon-review-scope'),
      status: htmlAttribute(openingTag, 'data-agamenon-review-status'),
      source: htmlAttribute(openingTag, 'data-agamenon-review-source'),
      placeholder: htmlAttribute(openingTag, 'data-agamenon-placeholder') === 'true'
    };
    const label = `showroom item ${item.id || '(sin id)'}`;
    if (!nonEmptyString(item.id)) errors.push(`${label} requiere data-agamenon-review-item.`);
    if (!nonEmptyString(item.route) && !nonEmptyString(item.family)) errors.push(`${label} requiere route o family.`);
    if (!REVIEW_SCOPES.has(item.scope)) errors.push(`${label} requiere scope route, family o batch.`);
    if (!REVIEW_ITEM_STATUSES.has(item.status)) errors.push(`${label} requiere status draft, pending, changes-requested o approved.`);
    if (item.scope === 'family' && !['layout-family', 'pattern'].includes(item.familyKind)) errors.push(`${label} requiere family-kind layout-family o pattern.`);
    if (!nonEmptyString(item.source)) errors.push(`${label} requiere source.`);
    if (item.placeholder) readinessErrors.push(`${label} todavía es una propuesta placeholder.`);
    if (item.status !== 'approved') readinessErrors.push(`${label} todavía no tiene aprobación humana.`);
    items.push(item);
  }
  if (!items.length) errors.push('El showroom debe declarar al menos un item visual revisable.');
  const ids = uniqueStrings(items.map((item) => item.id).filter(nonEmptyString));
  if (ids.duplicates.length) errors.push(`Items de showroom duplicados: ${ids.duplicates.join(', ')}.`);
  if (status !== 'approved') readinessErrors.push('El showroom completo todavía no está aprobado por la persona responsable.');

  return {
    schema: REVIEW_BOARD_SCHEMA,
    version: 1,
    file: filePath,
    documentVersion,
    status,
    ok: errors.length === 0,
    ready: errors.length === 0 && readinessErrors.length === 0,
    errors,
    readinessErrors,
    items,
    approvedItems: items.filter((item) => item.status === 'approved' && !item.placeholder)
  };
}

function inspectReviewBoardFile(filePath) {
  if (!filePath || !fs.existsSync(filePath)) {
    return {
      schema: REVIEW_BOARD_SCHEMA,
      version: 1,
      file: filePath,
      status: null,
      ok: false,
      ready: false,
      errors: ['El showroom HTML de revisión no existe.'],
      readinessErrors: [],
      items: [],
      approvedItems: []
    };
  }
  try {
    return inspectReviewBoardDocument(fs.readFileSync(filePath, 'utf8'), filePath);
  } catch (error) {
    return {
      schema: REVIEW_BOARD_SCHEMA,
      version: 1,
      file: filePath,
      status: null,
      ok: false,
      ready: false,
      errors: [error.message],
      readinessErrors: [],
      items: [],
      approvedItems: []
    };
  }
}

function validateIntentReference(manifest, errors) {
  const intent = manifest.intentDocument;
  if (!isObject(intent)) {
    errors.push('intentDocument es obligatorio: el flujo UI requiere un brief HTML inicial.');
    return;
  }
  for (const key of ['path', 'format', 'status', 'owner']) if (!nonEmptyString(intent[key])) errors.push(`intentDocument.${key} es obligatorio.`);
  if (intent.format !== 'html') errors.push('intentDocument.format debe ser html.');
  if (!INTENT_STATUSES.has(intent.status)) errors.push('intentDocument.status debe ser draft o approved.');
  if (intent.version !== 1) errors.push('intentDocument.version debe ser 1.');
}

function validateReviewBoardReference(manifest, errors) {
  const reviewBoard = manifest.reviewBoard;
  if (!isObject(reviewBoard)) {
    errors.push('reviewBoard es obligatorio: el flujo UI requiere un showroom HTML de revisión humana.');
    return;
  }
  for (const key of ['path', 'format', 'status', 'owner']) if (!nonEmptyString(reviewBoard[key])) errors.push(`reviewBoard.${key} es obligatorio.`);
  if (reviewBoard.format !== 'html') errors.push('reviewBoard.format debe ser html.');
  if (!REVIEW_BOARD_STATUSES.has(reviewBoard.status)) errors.push('reviewBoard.status debe ser draft, approved, v2-partial-approval o reset-v2-pending-first-approval.');
  if (![1, 2].includes(reviewBoard.version)) errors.push('reviewBoard.version debe ser 1 o 2.');
  if (!REVIEW_BOARD_POLICIES.has(reviewBoard.approvalPolicy)) errors.push('reviewBoard.approvalPolicy debe ser per-route o per-family-or-pattern.');
  if (reviewBoard.approvalPolicy === 'per-family-or-pattern' && !nonEmptyString(manifest.authorityRegistry || reviewBoard.authorityRegistry)) {
    errors.push('reviewBoard v2 requiere authorityRegistry.');
  }
}

function intentForManifest(manifest, rootDir) {
  const reference = manifest?.intentDocument;
  if (!isObject(reference) || !nonEmptyString(reference.path)) return inspectIntentFile(null);
  return inspectIntentFile(path.resolve(rootDir || process.cwd(), reference.path));
}

function reviewForManifest(manifest, rootDir) {
  const reference = manifest?.reviewBoard;
  if (!isObject(reference) || !nonEmptyString(reference.path)) return inspectReviewBoardFile(null);
  return inspectReviewBoardFile(path.resolve(rootDir || process.cwd(), reference.path));
}

function authorityRegistryForManifest(manifest, rootDir) {
  const reference = manifest?.authorityRegistry
    || manifest?.reviewBoard?.authorityRegistry
    || manifest?.governance?.authorityRegistry;
  if (!nonEmptyString(reference)) return { declared: false, path: null, value: null, errors: [] };
  const filePath = path.resolve(rootDir || process.cwd(), reference);
  if (!fs.existsSync(filePath)) return { declared: true, path: filePath, value: null, errors: ['El authority registry declarado no existe.'] };
  try {
    return { declared: true, path: filePath, value: readJson(filePath), errors: [] };
  } catch (error) {
    return { declared: true, path: filePath, value: null, errors: [error.message] };
  }
}

function authorityRegistryErrors(registry) {
  if (!registry?.declared) return [];
  const errors = [...asArray(registry.errors)];
  const value = registry.value;
  if (!isObject(value)) return errors;
  if (value.schema !== 'agamenon.ui-authority-registry.v2') errors.push('authorityRegistry.schema debe ser agamenon.ui-authority-registry.v2.');
  if (value.version !== 2) errors.push('authorityRegistry.version debe ser 2.');
  if (value.status !== 'active') errors.push('authorityRegistry.status debe ser active.');
  if (!isObject(value.reset) || value.reset.automaticCarryover !== false) errors.push('authorityRegistry.reset.automaticCarryover debe ser false.');
  if (!isObject(value.activeAuthorities)) errors.push('authorityRegistry.activeAuthorities es obligatorio.');
  else for (const key of ['layoutFamilies', 'patterns', 'routeExceptions']) if (!Array.isArray(value.activeAuthorities[key])) errors.push(`authorityRegistry.activeAuthorities.${key} debe ser un array.`);
  return errors;
}

function authorityRegistryActiveItems(registry) {
  const active = registry?.value?.activeAuthorities;
  if (!isObject(active)) return [];
  return [...asArray(active.layoutFamilies), ...asArray(active.patterns), ...asArray(active.routeExceptions)];
}

function authorityRegistryRouteErrors(route, registry) {
  if (!registry?.declared || !registry.value || route?.authority?.status !== 'approved') return [];
  const activeItems = authorityRegistryActiveItems(registry);
  const itemId = route.authority.itemId;
  const item = activeItems.find((candidate) => candidate?.id === itemId);
  if (!item) return [`La ruta ${route.id || '(sin id)'} declara una autoridad approved que no está en activeAuthorities.`];
  if (route.authority.kind === 'route-exception' && !activeItems.some((candidate) => candidate.id === itemId && candidate.route === route.path)) {
    return [`La excepción de ruta ${route.id || '(sin id)'} no coincide con activeAuthorities.routeExceptions.`];
  }
  return [];
}

function intentErrors(intent) {
  if (!intent) return [];
  return asArray(intent.errors).map((error) => `intentDocument: ${error}`);
}

function writeJson(filePath, value, { overwrite = false } = {}) {
  if (fs.existsSync(filePath) && !overwrite) throw new Error(`El archivo ya existe: ${filePath}. Usa --force para reemplazarlo.`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.tmp-${process.pid}`;
  fs.writeFileSync(tempPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  try {
    fs.renameSync(tempPath, filePath);
  } catch (error) {
    try { fs.unlinkSync(tempPath); } catch (_) { /* best effort */ }
    throw error;
  }
  return filePath;
}

function createTemplate() {
  const layers = Object.fromEntries(LAYERS.map((layer) => [layer, {
    source: `docs/ui/${layer}.md`,
    owner: 'project-owner'
  }]));
  return {
    schema: SYSTEM_SCHEMA,
    version: 1,
    name: 'Project UI system',
    scope: 'system',
    platform: 'web',
    intentDocument: {
      path: 'docs/ui-intent.html',
      format: 'html',
      status: 'draft',
      owner: 'project-owner',
      version: 1
    },
    reviewBoard: {
      path: 'docs/ui-review-board.html',
      format: 'html',
      status: 'draft',
      owner: 'project-owner',
      version: 2,
      approvalPolicy: 'per-family-or-pattern',
      authorityRegistry: 'docs/ui-authority-registry.json',
      authorityModel: {
        humanApprovalScopes: ['family'],
        familyKinds: ['layout-family', 'pattern'],
        routeMode: 'conformance-by-lineage',
        routeReviewTriggers: ['new-layout-family', 'new-pattern', 'pattern-deviation', 'unexpressible-flow'],
        componentMode: 'technical-contract-and-in-context-evidence',
        primitiveMode: 'foundation-token-contract-and-in-context-evidence'
      }
    },
    layers,
    layoutPolicy: {
      viewport: {
        contract: 'responsive-reflow',
        minWidthCssPx: 320,
        minHeightCssPx: 256,
        tested: [{ id: 'minimum', width: 320, height: 256 }, { id: 'desktop', width: 1280, height: 720 }]
      },
      scroll: {
        pageHorizontal: 'forbidden',
        pageVertical: 'must-be-reachable',
        localHorizontal: 'allowed-when-two-dimensional',
        localVertical: 'allowed-when-overflow',
        ownership: 'declared-per-surface'
      },
      focus: {
        sourceOrderMeaningful: true,
        orderMeaningful: true,
        visible: true,
        notObscured: true
      },
      interaction: {
        minimumTargetCssPx: 24,
        primaryActionPerSurface: 1,
        actionContextDeclared: true
      },
      reflow: {
        required: true,
        exceptions: []
      }
    },
    flowPolicy: {
      requiredAsyncStates: ['loading', 'error'],
      requiredDataStates: ['empty', 'populated'],
      feedbackOnStateChange: true,
      recoveryDeclared: true,
      mutationRepeatSemantics: 'declared-per-mutation'
    },
    visualQualityPolicy: {
      schema: VISUAL_REVIEW_SCHEMA,
      required: true,
      requiredDimensions: [...VISUAL_REVIEW_DIMENSIONS],
      compositionContract: 'references/composition-contract.md',
      independentReviewRoles: ['composition', 'visual', 'flow'],
      independentPassRequired: true,
      beforeAfterSameFixture: true,
      beforeAfterSameViewport: true,
      visualOnlyRefactorPreservesBehavior: true
    },
    creationPolicy: {
      defaultLoop: ['audit', 'intent', 'showroom', 'classify', 'capability-check', 'authority-or-bootstrap', 'quality-contract', 'composition-review', 'expand-or-screen', 'perceptual-flow-review', 'verify', 'improve'],
      emptySystemDecision: 'BOOTSTRAP_REQUIRED',
      missingAuthorityDecision: 'AUTHORITY_REQUIRED',
      missingCapabilityDecision: 'EXPANSION_REQUIRED'
    },
    routes: [],
    verification: {
      evidenceSchema: EVIDENCE_SCHEMA,
      evidenceDir: 'docs/ui/evidence',
      adapter: 'project-owned',
      commands: []
    }
  };
}

function validateLayers(manifest, errors) {
  if (!isObject(manifest.layers)) {
    errors.push('layers debe ser un objeto con las siete capas del system design.');
    return;
  }
  for (const layer of LAYERS) {
    const value = manifest.layers[layer];
    if (!isObject(value) || !nonEmptyString(value.source) || !nonEmptyString(value.owner)) {
      errors.push(`layers.${layer} requiere source y owner.`);
    }
  }
}

function validateViewport(viewport, label, errors) {
  if (!isObject(viewport)) {
    errors.push(`${label} debe ser un objeto.`);
    return;
  }
  if (!nonEmptyString(viewport.id)) errors.push(`${label}.id es obligatorio.`);
  for (const dimension of ['width', 'height']) {
    if (!Number.isInteger(viewport[dimension]) || viewport[dimension] <= 0) errors.push(`${label}.${dimension} debe ser un entero positivo.`);
  }
}

function validateLayoutPolicy(manifest, errors) {
  const policy = manifest.layoutPolicy;
  if (!isObject(policy)) {
    errors.push('layoutPolicy es obligatorio.');
    return;
  }
  const viewport = policy.viewport;
  if (!isObject(viewport) || !VIEWPORT_CONTRACTS.has(viewport.contract)) {
    errors.push('layoutPolicy.viewport.contract debe ser responsive-reflow, fixed-floor o native-adaptive.');
  } else {
    for (const dimension of ['minWidthCssPx', 'minHeightCssPx']) {
      if (!Number.isInteger(viewport[dimension]) || viewport[dimension] <= 0) errors.push(`layoutPolicy.viewport.${dimension} debe ser un entero positivo.`);
    }
    const tested = asArray(viewport.tested);
    if (!tested.length) errors.push('layoutPolicy.viewport.tested requiere al menos un viewport.');
    tested.forEach((item, index) => validateViewport(item, `layoutPolicy.viewport.tested[${index}]`, errors));
    const ids = uniqueStrings(tested.map((item) => item?.id).filter(nonEmptyString));
    if (ids.duplicates.length) errors.push(`Viewport duplicado: ${ids.duplicates.join(', ')}.`);
  }

  const scroll = policy.scroll;
  const expectedScroll = {
    pageHorizontal: 'forbidden',
    pageVertical: 'must-be-reachable',
    localHorizontal: 'allowed-when-two-dimensional',
    localVertical: 'allowed-when-overflow',
    ownership: 'declared-per-surface'
  };
  if (!isObject(scroll)) errors.push('layoutPolicy.scroll es obligatorio.');
  else for (const [key, expected] of Object.entries(expectedScroll)) if (scroll[key] !== expected) errors.push(`layoutPolicy.scroll.${key} debe ser ${expected}.`);

  const focus = policy.focus;
  if (!isObject(focus)) errors.push('layoutPolicy.focus es obligatorio.');
  else for (const key of ['sourceOrderMeaningful', 'orderMeaningful', 'visible', 'notObscured']) if (focus[key] !== true) errors.push(`layoutPolicy.focus.${key} debe ser true.`);

  const interaction = policy.interaction;
  if (!isObject(interaction)) errors.push('layoutPolicy.interaction es obligatorio.');
  else {
    if (!Number.isInteger(interaction.minimumTargetCssPx) || interaction.minimumTargetCssPx < 24) errors.push('layoutPolicy.interaction.minimumTargetCssPx debe ser al menos 24.');
    if (interaction.primaryActionPerSurface !== 1) errors.push('layoutPolicy.interaction.primaryActionPerSurface debe ser 1.');
    if (interaction.actionContextDeclared !== true) errors.push('layoutPolicy.interaction.actionContextDeclared debe ser true.');
  }

  const reflow = policy.reflow;
  if (!isObject(reflow) || reflow.required !== true || !Array.isArray(reflow.exceptions)) errors.push('layoutPolicy.reflow requiere required=true y exceptions[].');
  else reflow.exceptions.forEach((item, index) => {
    if (!isObject(item) || !nonEmptyString(item.id) || !nonEmptyString(item.reason) || !nonEmptyString(item.scope)) errors.push(`layoutPolicy.reflow.exceptions[${index}] requiere id, scope y reason.`);
  });
}

function validateFlowPolicy(manifest, errors) {
  const policy = manifest.flowPolicy;
  if (!isObject(policy)) {
    errors.push('flowPolicy es obligatorio.');
    return;
  }
  for (const key of ['requiredAsyncStates', 'requiredDataStates']) {
    if (!Array.isArray(policy[key]) || policy[key].some((value) => !nonEmptyString(value))) errors.push(`flowPolicy.${key} debe ser un arreglo de estados.`);
  }
  if (!asArray(policy.requiredAsyncStates).includes('loading') || !asArray(policy.requiredAsyncStates).includes('error')) errors.push('flowPolicy.requiredAsyncStates debe incluir loading y error.');
  if (policy.feedbackOnStateChange !== true) errors.push('flowPolicy.feedbackOnStateChange debe ser true.');
  if (policy.recoveryDeclared !== true) errors.push('flowPolicy.recoveryDeclared debe ser true.');
  if (policy.mutationRepeatSemantics !== 'declared-per-mutation') errors.push('flowPolicy.mutationRepeatSemantics debe ser declared-per-mutation.');
}

function validateVisualQualityPolicy(manifest, errors, warnings) {
  const policy = manifest.visualQualityPolicy;
  if (!isObject(policy)) {
    warnings.push('visualQualityPolicy no está declarado; las rutas nuevas deben añadir un artefacto agamenon.ui-visual-review.v1.');
    return;
  }
  if (policy.schema !== VISUAL_REVIEW_SCHEMA) errors.push(`visualQualityPolicy.schema debe ser ${VISUAL_REVIEW_SCHEMA}.`);
  if (policy.required !== true) errors.push('visualQualityPolicy.required debe ser true.');
  if (!Array.isArray(policy.requiredDimensions) || JSON.stringify(policy.requiredDimensions) !== JSON.stringify(VISUAL_REVIEW_DIMENSIONS)) errors.push('visualQualityPolicy.requiredDimensions no coincide con el contrato visual canónico.');
  if (!nonEmptyString(policy.compositionContract)) errors.push('visualQualityPolicy.compositionContract es obligatorio.');
  if (JSON.stringify(policy.independentReviewRoles) !== JSON.stringify(['composition', 'visual', 'flow'])) errors.push('visualQualityPolicy.independentReviewRoles debe declarar composition, visual y flow.');
  for (const key of ['independentPassRequired', 'beforeAfterSameFixture', 'beforeAfterSameViewport', 'visualOnlyRefactorPreservesBehavior']) if (policy[key] !== true) errors.push(`visualQualityPolicy.${key} debe ser true.`);
}

function validateCreationPolicy(manifest, errors) {
  const policy = manifest.creationPolicy;
  const expectedLoop = ['audit', 'intent', 'showroom', 'classify', 'capability-check', 'authority-or-bootstrap', 'quality-contract', 'composition-review', 'expand-or-screen', 'perceptual-flow-review', 'verify', 'improve'];
  if (!isObject(policy)) {
    errors.push('creationPolicy es obligatorio para aplicar el loop UI por defecto.');
    return;
  }
  if (!Array.isArray(policy.defaultLoop) || JSON.stringify(policy.defaultLoop) !== JSON.stringify(expectedLoop)) {
    errors.push('creationPolicy.defaultLoop debe declarar audit → intent → showroom → classify → capability-check → authority-or-bootstrap → quality-contract → composition-review → expand-or-screen → perceptual-flow-review → verify → improve.');
  }
  for (const key of ['emptySystemDecision', 'missingAuthorityDecision', 'missingCapabilityDecision']) {
    if (!nonEmptyString(policy[key])) errors.push(`creationPolicy.${key} es obligatorio.`);
  }
  if (policy.emptySystemDecision !== 'BOOTSTRAP_REQUIRED') errors.push('creationPolicy.emptySystemDecision debe ser BOOTSTRAP_REQUIRED.');
  if (policy.missingAuthorityDecision !== 'AUTHORITY_REQUIRED') errors.push('creationPolicy.missingAuthorityDecision debe ser AUTHORITY_REQUIRED.');
  if (policy.missingCapabilityDecision !== 'EXPANSION_REQUIRED') errors.push('creationPolicy.missingCapabilityDecision debe ser EXPANSION_REQUIRED.');
}

function validateRoute(route, index, errors, cells, approvalPolicy = 'per-route', visualReviewRequired = false) {
  const label = `routes[${index}]`;
  if (!isObject(route)) {
    errors.push(`${label} debe ser un objeto.`);
    return;
  }
  for (const key of ['id', 'path', 'contract', 'fixture']) if (!nonEmptyString(route[key])) errors.push(`${label}.${key} es obligatorio.`);
  if (!ROUTE_ARCHETYPES.has(route.archetype)) errors.push(`${label}.archetype no es válido.`);
  if (visualReviewRequired && !nonEmptyString(route.visualReview)) errors.push(`${label}.visualReview es obligatorio cuando visualQualityPolicy.required=true.`);
  else if (route.visualReview !== undefined && !nonEmptyString(route.visualReview)) errors.push(`${label}.visualReview debe ser una ruta al artefacto ${VISUAL_REVIEW_SCHEMA}.`);

  const review = route.review;
  const reusableApproval = approvalPolicy === 'per-family-or-pattern';
  if (reusableApproval) {
    if (review !== undefined && (!isObject(review)
      || !nonEmptyString(review.itemId)
      || !REVIEW_SCOPES.has(review.scope)
      || !REVIEW_ITEM_STATUSES.has(review.status)
      || !nonEmptyString(review.owner)
      || ![1, 2].includes(review.version))) {
      errors.push(`${label}.review v2 requiere itemId, scope, status, owner y version 1 o 2.`);
    } else if (review?.scope === 'family' && !['layout-family', 'pattern'].includes(review.familyKind)) {
      errors.push(`${label}.review.familyKind debe ser layout-family o pattern para scope family.`);
    } else if (review?.scope === 'route' && route.authorityLineage?.routeOverride !== true) {
      errors.push(`${label}.review scope route requiere authorityLineage.routeOverride=true.`);
    }
    const lineage = route.authorityLineage;
    for (const key of ['layoutFamily', 'pattern', 'shell']) if (!nonEmptyString(lineage?.[key])) errors.push(`${label}.authorityLineage.${key} es obligatorio en v2.`);
    if (typeof lineage?.routeOverride !== 'boolean') errors.push(`${label}.authorityLineage.routeOverride debe ser boolean en v2.`);
  } else if (!isObject(review)
    || !nonEmptyString(review.itemId)
    || !REVIEW_SCOPES.has(review.scope)
    || !REVIEW_ITEM_STATUSES.has(review.status)
    || !nonEmptyString(review.owner)
    || review.version !== 1) {
    errors.push(`${label}.review requiere itemId, scope, status, owner y version=1.`);
  } else if (review.status === 'approved' && (!nonEmptyString(review.approvedBy) || !nonEmptyString(review.approvedOn))) {
    errors.push(`${label}.review aprobado requiere approvedBy y approvedOn.`);
  }

  if (!isObject(route.authority) || !AUTHORITY_KINDS.has(route.authority.kind) || !nonEmptyString(route.authority.source)) errors.push(`${label}.authority requiere kind, source y una autoridad aprobable.`);
  else if (reusableApproval ? !['approved', 'pending'].includes(route.authority.status) : route.authority.status !== 'approved') errors.push(`${label}.authority.status debe ser approved o pending según el estado de la autoridad.`);

  const stateValues = asArray(route.states).map((state) => typeof state === 'string' ? { id: state } : state);
  if (!stateValues.length) errors.push(`${label}.states requiere al menos un estado.`);
  const stateIds = uniqueStrings(stateValues.map((state) => state?.id).filter(nonEmptyString));
  if (stateIds.duplicates.length) errors.push(`${label} tiene estados duplicados: ${stateIds.duplicates.join(', ')}.`);
  stateValues.forEach((state, stateIndex) => {
    if (!isObject(state) || !nonEmptyString(state.id)) errors.push(`${label}.states[${stateIndex}] requiere id.`);
  });

  const viewports = asArray(route.viewports);
  if (!viewports.length) errors.push(`${label}.viewports requiere al menos un viewport.`);
  const viewportIds = uniqueStrings(viewports.map((viewport) => viewport?.id).filter(nonEmptyString));
  if (viewportIds.duplicates.length) errors.push(`${label} tiene viewports duplicados: ${viewportIds.duplicates.join(', ')}.`);
  viewports.forEach((viewport, viewportIndex) => validateViewport(viewport, `${label}.viewports[${viewportIndex}]`, errors));

  if (!isObject(route.flow)) errors.push(`${label}.flow es obligatorio.`);
  else {
    for (const key of ['primaryAction', 'actionContext', 'recovery']) if (!nonEmptyString(route.flow[key])) errors.push(`${label}.flow.${key} es obligatorio.`);
  }

  const capability = route.capabilityCheck;
  if (!isObject(capability) || !CAPABILITY_STATUSES.has(capability.status) || !nonEmptyString(capability.source) || !nonEmptyString(capability.owner)) {
    errors.push(`${label}.capabilityCheck requiere status (covered|open|entropic), source y owner.`);
  } else if (capability.status !== 'covered' && !nonEmptyString(capability.gap)) {
    errors.push(`${label}.capabilityCheck.gap es obligatorio cuando status no es covered.`);
  }

  const surfaces = asArray(route.surfaces);
  if (!surfaces.length) errors.push(`${label}.surfaces requiere al menos una superficie.`);
  surfaces.forEach((surface, surfaceIndex) => {
    if (!isObject(surface) || !nonEmptyString(surface.id) || !Number.isInteger(surface.primaryActionCount) || surface.primaryActionCount < 0 || surface.primaryActionCount > 1) {
      errors.push(`${label}.surfaces[${surfaceIndex}] requiere id y primaryActionCount entre 0 y 1.`);
    }
  });

  for (const state of stateValues) for (const viewport of viewports) if (nonEmptyString(state?.id) && nonEmptyString(viewport?.id)) {
    const key = cellKey(route.id, state.id, viewport.id);
    cells.push({ key, routeId: route.id, path: route.path, state: state.id, viewport: viewport.id, width: viewport.width, height: viewport.height });
  }
}

function reusableBoardItemForRoute(review, route, declaration = null) {
  const items = asArray(review?.items);
  if (declaration?.itemId) {
    return items.find((candidate) => candidate.id === declaration.itemId) || null;
  }
  const lineage = route?.authorityLineage || {};
  return items.find((candidate) => candidate.scope === 'family'
    && candidate.familyKind === 'pattern'
    && candidate.family === lineage.pattern)
    || items.find((candidate) => candidate.scope === 'family'
      && candidate.familyKind === 'layout-family'
      && candidate.family === lineage.layoutFamily)
    || null;
}

function reviewGateErrors(manifest, review, route = null) {
  const errors = [];
  if (!review || !review.ok) {
    errors.push('REVIEW_BOARD_INVALID_OR_MISSING');
    return errors;
  }
  const reusableApproval = manifest?.reviewBoard?.approvalPolicy === 'per-family-or-pattern';
  const routes = route ? [route] : asArray(manifest?.routes);
  for (const item of routes) {
    const routeLabel = item?.id || '(ruta sin id)';
    const declaration = item?.review;
    if (reusableApproval) {
      const lineage = item?.authorityLineage || {};
      const boardItem = reusableBoardItemForRoute(review, item, declaration);
      if (declaration?.scope === 'batch') errors.push(`ROUTE_REVIEW_BATCH_SCOPE_NOT_ALLOWED:${routeLabel}`);
      if (declaration?.scope === 'route' && lineage.routeOverride !== true) errors.push(`ROUTE_REVIEW_ROUTE_SCOPE_WITHOUT_OVERRIDE:${routeLabel}`);
      if (lineage.routeOverride === true) {
        if (!isObject(declaration) || declaration.scope !== 'route') errors.push(`ROUTE_OVERRIDE_REVIEW_REQUIRED:${routeLabel}`);
      }
      if (!boardItem) {
        errors.push(`FAMILY_OR_PATTERN_AUTHORITY_MISSING:${routeLabel}:${lineage.pattern || lineage.layoutFamily || '(sin linaje)'}`);
        continue;
      }
      if (boardItem.scope === 'batch') errors.push(`ROUTE_REVIEW_BATCH_ITEM_NOT_ALLOWED:${routeLabel}:${boardItem.id}`);
      if (!['layout-family', 'pattern'].includes(boardItem.familyKind)) errors.push(`FAMILY_OR_PATTERN_REVIEW_KIND_MISSING:${routeLabel}:${boardItem.id}`);
      if (boardItem.familyKind === 'pattern' && boardItem.family !== lineage.pattern) errors.push(`FAMILY_OR_PATTERN_REVIEW_LINEAGE_MISMATCH:${routeLabel}:${boardItem.id}`);
      if (boardItem.familyKind === 'layout-family' && boardItem.family !== lineage.layoutFamily) errors.push(`FAMILY_OR_PATTERN_REVIEW_LINEAGE_MISMATCH:${routeLabel}:${boardItem.id}`);
      if (declaration && declaration.scope !== 'family' && declaration.scope !== 'route') errors.push(`FAMILY_OR_PATTERN_REVIEW_SCOPE_INVALID:${routeLabel}:${boardItem.id}`);
      if (declaration?.status && declaration.status !== 'approved') errors.push(`FAMILY_OR_PATTERN_REVIEW_NOT_APPROVED:${routeLabel}`);
      if (boardItem.status !== 'approved' || boardItem.placeholder) errors.push(`FAMILY_OR_PATTERN_REVIEW_ITEM_NOT_APPROVED:${routeLabel}:${boardItem.id}`);
      if (nonEmptyString(boardItem.route) && boardItem.route !== item.id) errors.push(`ROUTE_REVIEW_ITEM_ROUTE_MISMATCH:${routeLabel}:${boardItem.id}`);
      continue;
    }
    if (!isObject(declaration)) {
      errors.push(`ROUTE_REVIEW_DECLARATION_MISSING:${routeLabel}`);
      continue;
    }
    if (declaration.scope === 'batch') errors.push(`ROUTE_REVIEW_BATCH_SCOPE_NOT_ALLOWED:${routeLabel}`);
    if (declaration.status !== 'approved') errors.push(`${reusableApproval ? 'FAMILY_OR_PATTERN' : 'ROUTE'}_REVIEW_NOT_APPROVED:${routeLabel}`);
    const boardItem = review.items.find((candidate) => candidate.id === declaration.itemId);
    if (!boardItem) {
      errors.push(`${reusableApproval ? 'FAMILY_OR_PATTERN' : 'ROUTE'}_REVIEW_ITEM_MISSING:${routeLabel}:${declaration.itemId || '(sin item)'}`);
      continue;
    }
    if (boardItem.scope === 'batch') errors.push(`ROUTE_REVIEW_BATCH_ITEM_NOT_ALLOWED:${routeLabel}:${boardItem.id}`);
    if (reusableApproval && declaration.scope === 'family' && !['layout-family', 'pattern'].includes(boardItem.familyKind)) {
      errors.push(`FAMILY_OR_PATTERN_REVIEW_KIND_MISSING:${routeLabel}:${boardItem.id}`);
    }
    if (boardItem.status !== 'approved' || boardItem.placeholder) errors.push(`${reusableApproval ? 'FAMILY_OR_PATTERN' : 'ROUTE'}_REVIEW_ITEM_NOT_APPROVED:${routeLabel}:${boardItem.id}`);
    if (nonEmptyString(boardItem.route) && boardItem.route !== item.id) errors.push(`ROUTE_REVIEW_ITEM_ROUTE_MISMATCH:${routeLabel}:${boardItem.id}`);
  }
  return errors;
}

function validateManifest(manifest, { intent = null, review = null, authorityRegistry = undefined } = {}) {
  const errors = [];
  const warnings = [];
  const cells = [];
  if (!isObject(manifest)) errors.push('El manifiesto debe ser un objeto JSON.');
  if (!isObject(manifest)) return { schema: AUDIT_SCHEMA, ok: false, errors, warnings, metrics: { routes: 0, states: 0, viewports: 0, expectedCells: 0 }, cells, manifest };
  if (manifest.schema !== SYSTEM_SCHEMA) errors.push(`schema debe ser ${SYSTEM_SCHEMA}.`);
  if (manifest.version !== 1) errors.push('version debe ser 1.');
  for (const key of ['name', 'scope', 'platform']) if (!nonEmptyString(manifest[key])) errors.push(`${key} es obligatorio.`);
  if (!['system', 'product', 'screen', 'component', 'pattern'].includes(manifest.scope)) errors.push('scope no es válido.');
  validateIntentReference(manifest, errors);
  validateReviewBoardReference(manifest, errors);
  if (intent) errors.push(...intentErrors(intent));
  if (review) errors.push(...asArray(review.errors).map((error) => `reviewBoard: ${error}`));
  errors.push(...authorityRegistryErrors(authorityRegistry).map((error) => `authorityRegistry: ${error}`));
  validateLayers(manifest, errors);
  validateLayoutPolicy(manifest, errors);
  validateFlowPolicy(manifest, errors);
  validateVisualQualityPolicy(manifest, errors, warnings);
  validateCreationPolicy(manifest, errors);
  if (!isObject(manifest.verification) || manifest.verification.evidenceSchema !== EVIDENCE_SCHEMA || !nonEmptyString(manifest.verification.evidenceDir) || !nonEmptyString(manifest.verification.adapter)) errors.push('verification requiere evidenceSchema, evidenceDir y adapter.');

  const routes = asArray(manifest.routes);
  if (!routes.length) warnings.push('No hay rutas declaradas; el system design no puede demostrar composición ni flujo.');
  const routeIds = uniqueStrings(routes.map((route) => route?.id).filter(nonEmptyString));
  if (routeIds.duplicates.length) errors.push(`Rutas duplicadas: ${routeIds.duplicates.join(', ')}.`);
  routes.forEach((route, index) => {
    validateRoute(route, index, errors, cells, manifest.reviewBoard?.approvalPolicy, manifest.visualQualityPolicy?.required === true);
    errors.push(...authorityRegistryRouteErrors(route, authorityRegistry).map((error) => `routes[${index}]: ${error}`));
  });
  const cellIds = uniqueStrings(cells.map((cell) => cell.key));
  if (cellIds.duplicates.length) errors.push(`Celdas route/state/viewport duplicadas: ${cellIds.duplicates.join(', ')}.`);
  const metrics = {
    routes: routes.length,
    states: new Set(cells.map((cell) => `${cell.routeId}::${cell.state}`)).size,
    viewports: new Set(cells.map((cell) => `${cell.routeId}::${cell.viewport}`)).size,
    expectedCells: cells.length
  };
  return { schema: AUDIT_SCHEMA, ok: errors.length === 0, errors, warnings, metrics, cells, manifest, intent, review };
}

function auditFile(filePath, rootDir = process.cwd()) {
  try {
    const manifest = readJson(filePath);
    return validateManifest(manifest, {
      intent: intentForManifest(manifest, rootDir),
      review: reviewForManifest(manifest, rootDir),
      authorityRegistry: authorityRegistryForManifest(manifest, rootDir)
    });
  } catch (error) {
    return { schema: AUDIT_SCHEMA, ok: false, errors: [error.message], warnings: [], metrics: { routes: 0, states: 0, viewports: 0, expectedCells: 0 }, cells: [], manifest: null };
  }
}

function creationPlan(manifest, routeId, { intent = null, review = null, authorityRegistry = undefined, visualReview = null, operation = 'create' } = {}) {
  const base = { schema: CREATE_SCHEMA, version: 1, routeId: routeId || null, operation, decision: null, phase: null, blockers: [], audit: null, intent, review, visualReview, next: null };
  if (!isObject(manifest)) {
    return { ...base, decision: 'BOOTSTRAP_REQUIRED', phase: 'bootstrap', blockers: ['SYSTEM_MANIFEST_MISSING'], next: 'Ejecutar `agamenon ui init` y completar el contexto semántico antes de crear una pantalla.' };
  }

  const audit = validateManifest(manifest, { intent, review, authorityRegistry });
  const routes = asArray(manifest.routes);
  const withAudit = (value) => ({ ...value, audit: { ok: audit.ok, errors: audit.errors, warnings: audit.warnings, metrics: audit.metrics, intent: audit.intent, review: audit.review } });

  if (!routes.length) {
    return withAudit({ ...base, decision: 'BOOTSTRAP_REQUIRED', phase: 'bootstrap', blockers: ['SYSTEM_EMPTY'], next: 'Definir usuario, tarea, autoridad, fixture y la primera ruta representativa; después construir el system design mínimo.' });
  }

  const intentReady = isObject(manifest.intentDocument)
    && manifest.intentDocument.status === 'approved'
    && (!intent || intent.ready === true);
  if (!intentReady) {
    const blocker = !isObject(manifest.intentDocument)
      ? 'INTENT_DOCUMENT_DECLARATION_MISSING'
      : intent && !intent.ready
        ? 'INTENT_DOCUMENT_NOT_READY'
        : 'INTENT_DOCUMENT_NOT_APPROVED';
    return withAudit({ ...base, decision: 'INTENT_REQUIRED', phase: 'intent', blockers: [blocker], next: 'Completar y aprobar el brief HTML inicial; volver a ejecutar `agamenon ui audit` y después `agamenon ui create`.' });
  }

  const route = routes.find((item) => item?.id === routeId);
  if (!route) {
    return withAudit({ ...base, decision: 'AUTHORITY_REQUIRED', phase: 'authority', blockers: ['ROUTE_NOT_DECLARED'], next: 'Registrar la nueva ruta con autoridad aprobada, contract, fixture, estados y viewports antes de implementarla.' });
  }

  const showroomBlockers = reviewGateErrors(manifest, review, route);
  if (showroomBlockers.length) {
    return withAudit({ ...base, decision: 'SHOWROOM_REQUIRED', phase: 'showroom', blockers: showroomBlockers, next: 'Abrir el showroom, cargar la autoridad o propuesta de la ruta, obtener aprobación humana explícita y registrar el item aprobado antes de migrar esta página.' });
  }

  const authority = route.authority;
  if (!isObject(authority) || !AUTHORITY_KINDS.has(authority.kind) || !nonEmptyString(authority.source) || authority.status !== 'approved') {
    return withAudit({ ...base, decision: 'AUTHORITY_REQUIRED', phase: 'authority', blockers: ['AUTHORITY_MISSING_OR_UNAPPROVED'], next: 'Crear o actualizar la autoridad visual, obtener aprobación explícita y registrarla en la entrada de la ruta.' });
  }

  const capability = route.capabilityCheck;
  if (!isObject(capability) || !CAPABILITY_STATUSES.has(capability.status) || !nonEmptyString(capability.source) || !nonEmptyString(capability.owner)) {
    return withAudit({ ...base, decision: 'CLASSIFICATION_REQUIRED', phase: 'classify', blockers: ['CAPABILITY_CLASSIFICATION_MISSING'], next: 'Clasificar la brecha como covered, open o entropic y registrar su owner y fuente antes de crear la pantalla.' });
  }
  if (capability.status !== 'covered') {
    return withAudit({ ...base, decision: 'EXPANSION_REQUIRED', phase: 'expand', blockers: [`CAPABILITY_${capability.status.toUpperCase()}`], next: 'Cerrar primero la capacidad reusable o el constraint/SSOT en su capa dueña y volver a ejecutar `agamenon ui create`.' });
  }

  if (audit.errors.length) {
    return withAudit({ ...base, decision: 'AUDIT_REQUIRED', phase: 'audit', blockers: audit.errors, next: 'Corregir el manifiesto y repetir `agamenon ui audit` antes de crear la pantalla.' });
  }

  if (nonEmptyString(route.visualReview) && (!visualReview || !visualReview.ok)) {
    const blockers = visualReview?.errors?.length ? visualReview.errors.map((error) => `VISUAL_REVIEW:${error}`) : ['QUALITY_REVIEW_REQUIRED'];
    return withAudit({ ...base, decision: 'QUALITY_REVIEW_REQUIRED', phase: 'quality-contract', blockers, next: `Completar y aprobar el artefacto ${VISUAL_REVIEW_SCHEMA} declarado por la ruta antes de implementarla.` });
  }

  return withAudit({ ...base, decision: 'SCREEN_READY', phase: 'screen', next: `${operation === 'refactor' ? 'Refactorizar' : 'Implementar'} una sola ruta, de foundations/tokens/core systems hacia primitives, components, patterns, layout y flujo; después ejecutar \`agamenon ui verify\`.` });
}

function creationPlanFile(filePath, routeId, rootDir = process.cwd(), { operation = 'create' } = {}) {
  if (!fs.existsSync(filePath)) return creationPlan(null, routeId, { operation });
  try {
    const manifest = readJson(filePath);
    const route = asArray(manifest.routes).find((item) => item?.id === routeId);
    const visualReview = nonEmptyString(route?.visualReview)
      ? validateVisualReviewFile(path.resolve(rootDir, route.visualReview))
      : null;
    return creationPlan(manifest, routeId, {
      intent: intentForManifest(manifest, rootDir),
      review: reviewForManifest(manifest, rootDir),
      authorityRegistry: authorityRegistryForManifest(manifest, rootDir),
      visualReview,
      operation
    });
  } catch (error) {
    return {
      schema: CREATE_SCHEMA,
      version: 1,
      routeId: routeId || null,
      operation,
      decision: 'AUDIT_REQUIRED',
      phase: 'audit',
      blockers: ['SYSTEM_MANIFEST_INVALID', error.message],
      audit: null,
      next: 'Reparar el manifiesto JSON y repetir `agamenon ui audit`.'
    };
  }
}

function showroomFile(filePath, rootDir = process.cwd()) {
  try {
    const manifest = readJson(filePath);
    const intent = intentForManifest(manifest, rootDir);
    const review = reviewForManifest(manifest, rootDir);
    const audit = validateManifest(manifest, { intent, review, authorityRegistry: authorityRegistryForManifest(manifest, rootDir) });
    const routes = asArray(manifest.routes);
    const routeChecks = routes.map((route) => {
      const blockers = reviewGateErrors(manifest, review, route);
      return {
        routeId: route?.id || null,
        itemId: route?.review?.itemId || null,
        status: blockers.length ? 'BLOCKED' : 'APPROVED',
        blockers
      };
    });
    const failures = [...audit.errors, ...routeChecks.flatMap((check) => check.blockers.map((blocker) => `routes.${check.routeId}: ${blocker}`))];
    if (!routes.length && review.ok) failures.push('REVIEW_BOARD_SCOPE_UNDECLARED');
    return {
      schema: SHOWROOM_SCHEMA,
      version: 1,
      status: failures.length ? 'BLOCKED' : 'PASS',
      ready: failures.length === 0,
      manifest: audit.metrics,
      board: review,
      routes: routeChecks,
      failures,
      warnings: audit.warnings,
      next: failures.length
        ? 'Corregir el tablero o la aprobación de la ruta; ejecutar `agamenon ui showroom` nuevamente antes de cualquier migración masiva.'
        : 'Aprobar y migrar una ruta por vez; después de cada ruta ejecutar verify y conservar su evidencia.'
    };
  } catch (error) {
    return {
      schema: SHOWROOM_SCHEMA,
      version: 1,
      status: 'FAIL',
      ready: false,
      manifest: { routes: 0, states: 0, viewports: 0, expectedCells: 0 },
      board: null,
      routes: [],
      failures: [error.message],
      warnings: [],
      next: 'Reparar el manifiesto y repetir `agamenon ui showroom`.'
    };
  }
}

function validateEvidence(evidence, expected) {
  const errors = [];
  if (!isObject(evidence)) errors.push('La evidencia debe ser un objeto JSON.');
  if (!isObject(evidence)) return { ok: false, errors, evidence };
  if (evidence.schema !== EVIDENCE_SCHEMA) errors.push(`schema debe ser ${EVIDENCE_SCHEMA}.`);
  if (evidence.version !== 1) errors.push('version debe ser 1.');
  if (!nonEmptyString(evidence.routeId) || !nonEmptyString(evidence.state)) errors.push('routeId y state son obligatorios.');
  if (!isObject(evidence.viewport) || !nonEmptyString(evidence.viewport.id) || !Number.isInteger(evidence.viewport.width) || !Number.isInteger(evidence.viewport.height)) errors.push('viewport requiere id, width y height.');
  if (!isObject(evidence.fixture) || !nonEmptyString(evidence.fixture.id)) errors.push('fixture.id es obligatorio.');
  if (!EVIDENCE_STATUSES.has(evidence.status)) errors.push(`status debe ser ${[...EVIDENCE_STATUSES].join(', ')}.`);
  if (expected) {
    if (evidence.routeId !== expected.routeId) errors.push(`routeId no coincide: se esperaba ${expected.routeId}.`);
    if (evidence.state !== expected.state) errors.push(`state no coincide: se esperaba ${expected.state}.`);
    if (evidence.viewport?.id !== expected.viewport) errors.push(`viewport.id no coincide: se esperaba ${expected.viewport}.`);
    if (evidence.viewport?.width !== expected.width || evidence.viewport?.height !== expected.height) errors.push('Las dimensiones del viewport no coinciden con el contrato.');
  }
  if (evidence.status === 'NOT_RUN' && !nonEmptyString(evidence.blocker)) errors.push('Una evidencia NOT_RUN requiere blocker.');
  if (evidence.status === 'FAIL' && !asArray(evidence.failures).length) errors.push('Una evidencia FAIL requiere failures[].');
  if (evidence.status === 'PASS') {
    if (!isObject(evidence.assertions)) errors.push('Una evidencia PASS requiere assertions.');
    else for (const key of REQUIRED_ASSERTIONS) if (evidence.assertions[key] !== true) errors.push(`La aserción ${key} debe ser true para PASS.`);
    if (asArray(evidence.geometry?.checks).some((check) => check?.pass !== true)) errors.push('Todas las comprobaciones de geometry deben pasar para PASS.');
  }
  return { ok: errors.length === 0, errors, evidence };
}

function listEvidenceFiles(evidenceDir) {
  if (!fs.existsSync(evidenceDir)) return [];
  return fs.readdirSync(evidenceDir).filter((name) => name.toLowerCase().endsWith('.json')).map((name) => path.join(evidenceDir, name));
}

function verifyManifest(manifest, evidenceDir, options = {}) {
  const intent = options.intent || (options.rootDir ? intentForManifest(manifest, options.rootDir) : null);
  const review = options.review || (options.rootDir ? reviewForManifest(manifest, options.rootDir) : null);
  const authorityRegistry = options.authorityRegistry || (options.rootDir ? authorityRegistryForManifest(manifest, options.rootDir) : undefined);
  const audit = validateManifest(manifest, { intent, review, authorityRegistry });
  const failures = [...audit.errors, ...reviewGateErrors(manifest, review)];
  const visualReviews = [];
  const visualRoot = options.rootDir || process.cwd();
  for (const route of asArray(manifest?.routes)) {
    if (!nonEmptyString(route?.visualReview)) continue;
    const filePath = path.resolve(visualRoot, route.visualReview);
    const validation = validateVisualReviewFile(filePath);
    visualReviews.push({ routeId: route.id, file: relative(visualRoot, filePath), ...validation });
    if (!validation.ok) failures.push(...validation.errors.map((error) => `${relative(visualRoot, filePath)}: ${error}`));
  }
  const warnings = [...audit.warnings];
  const expected = new Map(audit.cells.map((cell) => [cell.key, cell]));
  const actual = new Map();
  const ignoredFiles = [];
  for (const filePath of listEvidenceFiles(evidenceDir)) {
    let evidence;
    try { evidence = readJson(filePath); } catch (error) { failures.push(error.message); continue; }
    if (evidence?.schema !== EVIDENCE_SCHEMA) {
      ignoredFiles.push(relative(process.cwd(), filePath));
      continue;
    }
    const key = cellKey(evidence.routeId, evidence.state, evidence.viewport?.id);
    if (actual.has(key)) failures.push(`Evidencia duplicada para ${key}.`);
    actual.set(key, { filePath, evidence, validation: validateEvidence(evidence, expected.get(key)) });
    if (!expected.has(key)) failures.push(`Evidencia fuera del manifiesto: ${relative(process.cwd(), filePath)} (${key}).`);
    else if (!actual.get(key).validation.ok) failures.push(...actual.get(key).validation.errors.map((error) => `${relative(process.cwd(), filePath)}: ${error}`));
  }

  const cells = audit.cells.map((cell) => {
    const entry = actual.get(cell.key);
    if (!entry) return { ...cell, status: 'NOT_RUN', blocker: 'EVIDENCE_MISSING', file: null, failures: [] };
    return { ...cell, status: entry.evidence.status, blocker: entry.evidence.blocker || null, file: relative(process.cwd(), entry.filePath), failures: asArray(entry.evidence.failures) };
  });
  const missing = cells.filter((cell) => cell.status === 'NOT_RUN' && cell.blocker === 'EVIDENCE_MISSING');
  const notRun = cells.filter((cell) => cell.status === 'NOT_RUN');
  const failed = cells.filter((cell) => cell.status === 'FAIL');
  const passed = cells.filter((cell) => cell.status === 'PASS');
  const status = failures.length || failed.length ? 'FAIL' : notRun.length || !cells.length ? 'NOT_RUN' : passed.length === cells.length ? 'PASS' : 'FAIL';
  if (ignoredFiles.length) warnings.push(`Se ignoraron ${ignoredFiles.length} JSON que no eran evidencia UI.`);
  return {
    schema: REPORT_SCHEMA,
    version: 1,
    status,
    manifest: audit.metrics,
    evidence: { directory: relative(process.cwd(), evidenceDir), expected: cells.length, passed: passed.length, failed: failed.length, notRun: notRun.length, missing: missing.length },
    cells,
    visualQuality: {
      required: manifest?.visualQualityPolicy?.required === true,
      expected: visualReviews.length,
      passed: visualReviews.filter((review) => review.ok).length,
      failed: visualReviews.filter((review) => !review.ok).length,
      reviews: visualReviews
    },
    failures,
    warnings,
    ignoredFiles,
    audit
  };
}

function recommendationsFor(report) {
  const counts = new Map();
  const add = (category, lever, action, evidence) => {
    const key = `${category}:${action}`;
    const current = counts.get(key) || { category, lever, action, evidence: new Set(), count: 0 };
    current.count += 1;
    current.evidence.add(evidence);
    counts.set(key, current);
  };
  for (const failure of asArray(report.audit?.errors)) {
    const text = String(failure);
    if (/intentDocument|brief HTML|brief está/iu.test(text)) {
      add('intent', 'authority', 'Completar y aprobar el brief HTML inicial antes de modificar rutas o ampliar el system design.', 'intent-document');
    }
  }
  for (const failure of asArray(report.failures)) {
    const text = String(failure);
    if (/visual|composition|rubric|density|hierarchy|scanPath|quality/iu.test(text)) {
      add('perceptual-quality', 'composition-or-review', 'Completar la composición semántica y la revisión visual independiente antes de volver a validar la ruta.', 'visual-quality-review');
    }
  }
  for (const cell of asArray(report.cells)) {
    for (const failure of asArray(cell.failures)) {
      const text = String(failure);
      if (/overflow|scroll|reflow|contentReachable/iu.test(text)) add('core-layout', 'constraint', 'Revisar el dueño del scroll, el reflow y la alcanzabilidad del contenido en la composición de la ruta.', cell.key);
      else if (/action|feedback|recovery|state/iu.test(text)) add('flow', 'constraint', 'Revisar el flujo de tarea: acción primaria, feedback, estados y recuperación junto al resultado de negocio.', cell.key);
      else if (/focus|target|order/iu.test(text)) add('foundation-or-component', 'constraint', 'Revisar orden semántico, foco visible/no obstruido y tamaño de interacción en la superficie.', cell.key);
      else add('governance-or-authority', 'governance', 'Revisar autoridad, contrato, fixture y evidencia antes de tocar primitivas.', cell.key);
    }
    if (cell.status === 'NOT_RUN') add('runtime-evidence', 'fixture', 'Construir o desbloquear el fixture determinista y capturar la celda route/state/viewport.', cell.key);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).map((item) => ({ ...item, evidence: [...item.evidence].slice(0, 8) }));
}

function improveReport(report) {
  if (!isObject(report) || report.schema !== REPORT_SCHEMA) return { ok: false, errors: [`schema debe ser ${REPORT_SCHEMA}.`], recommendations: [] };
  const recommendations = recommendationsFor(report);
  return { ok: true, errors: [], recommendations, status: report.status, evidence: report.evidence, next: recommendations[0]?.action || 'No hay acciones nuevas; mantener la verificación.' };
}

function envelope(status, decision, recommendation, nextAction, benefits, risks, metadata, evidence = []) {
  return {
    schema: 'agamenon.result.v1',
    status,
    decision,
    recommendation,
    benefits,
    risks,
    technical_required: true,
    technical_basis: ['El contrato separa foundations/tokens/core systems/components/patterns/guidelines/governance.', 'La unidad de prueba es route × viewport × state × fixture.', 'El adaptador del proyecto aporta mediciones; Agamenon valida la evidencia sin asumir framework.'],
    next_action: nextAction,
    evidence,
    artifacts: [],
    metadata
  };
}

function auditEnvelope(result, filePath) {
  const empty = result.metrics.routes === 0 && result.metrics.expectedCells === 0;
  return envelope(
    empty ? 'BLOCKED' : result.ok ? 'PASS' : 'FAIL',
    empty ? 'El system design está vacío y requiere bootstrap.' : result.ok ? 'El contrato agnóstico de UI es estructuralmente válido.' : 'El contrato agnóstico de UI tiene brechas que impiden reproducirlo.',
    empty ? 'Completar el contexto, la autoridad y la primera ruta antes de implementar.' : result.ok ? 'Usar el contrato para generar fixtures y evidencia por ruta.' : 'Cerrar primero las capas, las políticas y las rutas declaradas.',
    empty ? 'Ejecutar `agamenon ui create --file <manifest> --route <route>` después de registrar la primera ruta.' : result.ok ? 'Ejecutar `agamenon ui verify --file <manifest> --evidence-dir <dir>`.' : 'Corregir el manifiesto y repetir `agamenon ui audit`.',
    ['Hace explícita la separación entre sistema y proyecto consumidor.', 'Detecta rutas y estados sin contrato antes de construir componentes.'],
    result.warnings.slice(0, 3).map((warning) => ({ description: warning, mitigation: 'Declarar la decisión o ampliar el manifiesto.' })),
    { audit: result },
    filePath ? [{ path: filePath, label: 'Manifiesto UI' }] : []
  );
}

function createEnvelope(result, filePath) {
  const ready = result.decision === 'SCREEN_READY';
  const next = result.next || 'Resolver el bloqueo y repetir `agamenon ui create`.';
  return envelope(
    ready ? 'PASS' : 'BLOCKED',
    ready ? 'La ruta cumple las precondiciones para crear la pantalla.' : result.decision,
    ready ? 'La pantalla puede implementarse como consumer del system design aprobado.' : 'La pantalla no debe implementarse todavía; el loop exige cerrar la fase previa.',
    next,
    ['Evita construir primero una pantalla sin autoridad ni capacidad reusable.', 'Deja explícita la separación entre bootstrap, expansión y adopción de ruta.'],
    result.blockers.slice(0, 3).map((description) => ({ description, mitigation: next })),
    { creation: result },
    filePath ? [{ path: filePath, label: 'Manifiesto UI' }] : []
  );
}

function verifyEnvelope(result, filePath) {
  const status = result.status;
  const risks = [...result.failures, ...result.warnings].slice(0, 3).map((description) => ({ description, mitigation: 'Corregir la fuente o capturar la evidencia faltante.' }));
  return envelope(
    status,
    status === 'PASS' ? 'La implementación UI tiene evidencia completa para el alcance declarado.' : 'La implementación UI aún no tiene una prueba reproducible completa.',
    status === 'PASS' ? 'Mantener el gate en CI y repetirlo cuando cambie el diff.' : status === 'NOT_RUN' ? 'Resolver fixtures y bloqueadores; NOT RUN no es un PASS parcial.' : 'Corregir las celdas FAIL y volver a capturar evidencia fresca.',
    status === 'PASS' ? 'Registrar el resultado en el cierre del cambio.' : 'Ejecutar nuevamente `agamenon ui verify` después de corregir o desbloquear.',
    ['Distingue fallo de layout, flujo, fundamento y runtime.', 'Evita declarar correcto un componente aislado cuando la ruta falla.'],
    risks,
    { report: result },
    filePath ? [{ path: filePath, label: 'Reporte UI' }] : []
  );
}

function showroomEnvelope(result, filePath) {
  const status = result.status === 'PASS' ? 'PASS' : 'BLOCKED';
  const evidence = [];
  if (filePath) evidence.push({ path: filePath, label: 'Manifiesto UI' });
  if (result.board?.file) evidence.push({ path: result.board.file, label: 'Showroom de revisión visual' });
  return envelope(
    status,
    status === 'PASS' ? 'El showroom tiene aprobación humana suficiente para el alcance declarado.' : 'La migración queda bloqueada hasta cerrar la revisión visual humana.',
    status === 'PASS' ? 'Migrar y verificar una ruta por vez, conservando la autoridad aprobada.' : 'Corregir las propuestas, aprobar el tablero y registrar cada item en su ruta antes de tocar código masivo.',
    result.next,
    ['Hace visible la autoridad antes de cambiar páginas.', 'Evita que una propuesta visual o una captura aislada se convierta en aprobación implícita.'],
    [...result.failures, ...result.warnings].slice(0, 3).map((description) => ({ description, mitigation: result.next })),
    { showroom: result },
    evidence
  );
}

function visualReviewEnvelope(result, filePath) {
  const status = result.ok ? 'PASS' : 'FAIL';
  const next = result.ok
    ? 'Conservar el artefacto junto con la evidencia de runtime y ejecutar `agamenon ui verify`.'
    : `Completar el artefacto ${VISUAL_REVIEW_SCHEMA} y repetir la validación.`;
  return envelope(
    status,
    result.ok ? 'La revisión visual, de composición y de flujo está completa.' : 'La revisión visual, de composición y de flujo no puede cerrar la ruta.',
    result.ok ? 'Usar esta revisión como gate de calidad antes de implementar o refactorizar la ruta.' : 'Corregir los bloqueos antes de crear o refactorizar la ruta.',
    next,
    ['Evita confundir coherencia técnica con calidad perceptual.', 'Hace visible el patrón, la composición, la economía de copy, la densidad, el recorrido y la preservación funcional.'],
    result.errors.slice(0, 3).map((description) => ({ description, mitigation: next })),
    { visualReview: result },
    filePath ? [{ path: filePath, label: 'Revisión visual UI' }] : []
  );
}

function improveEnvelope(result, filePath) {
  const status = result.ok ? 'PASS' : 'FAIL';
  return envelope(
    status,
    result.ok ? 'Las brechas UI quedaron clasificadas por capa y palanca.' : 'El reporte UI no tiene el contrato esperado.',
    result.ok ? 'Atacar primero la recomendación con mayor frecuencia y no crear una primitiva si el problema es composición o flujo.' : 'Generar el reporte con `agamenon ui verify --out <reporte.json>`.',
    result.ok ? result.next : 'Corregir el schema del reporte y repetir `agamenon ui improve`.',
    ['Convierte síntomas visuales en decisiones de capa.', 'Prioriza constraints, capacidades, fixtures o gobernanza con evidencia.'],
    result.errors.map((description) => ({ description, mitigation: 'Usar un reporte producido por `ui verify`.' })),
    { improvement: result },
    filePath ? [{ path: filePath, label: 'Reporte UI' }] : []
  );
}

module.exports = {
  AUDIT_SCHEMA,
  CREATE_SCHEMA,
  EVIDENCE_SCHEMA,
  INTENT_MAX_VISUAL_PAGES,
  INTENT_MIN_VISUAL_PAGES,
  INTENT_REQUIRED_INVARIANTS,
  INTENT_REQUIRED_SECTIONS,
  INTENT_SCHEMA,
  INTENT_STATUSES,
  LAYERS,
  REPORT_SCHEMA,
  REVIEW_BOARD_SCHEMA,
  SHOWROOM_SCHEMA,
  VISUAL_REVIEW_DIMENSIONS,
  VISUAL_REVIEW_SCHEMA,
  REQUIRED_ASSERTIONS,
  SYSTEM_SCHEMA,
  auditEnvelope,
  auditFile,
  authorityRegistryForManifest,
  authorityRegistryErrors,
  createTemplate,
  createIntentTemplate,
  createReviewBoardTemplate,
  creationPlan,
  creationPlanFile,
  createEnvelope,
  envelope,
  improveEnvelope,
  improveReport,
  inspectIntentDocument,
  inspectIntentFile,
  inspectReviewBoardDocument,
  inspectReviewBoardFile,
  readJson,
  relative,
  reviewForManifest,
  reviewGateErrors,
  showroomEnvelope,
  showroomFile,
  validateEvidence,
  validateVisualReview,
  validateVisualReviewFile,
  validateManifest,
  verifyEnvelope,
  verifyManifest,
  visualReviewEnvelope,
  writeText,
  writeJson
};
