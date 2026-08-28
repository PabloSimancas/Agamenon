'use strict';

const fs = require('fs');
const path = require('path');

const SYSTEM_SCHEMA = 'agamenon.ui-system.v1';
const INTENT_SCHEMA = 'agamenon.ui-intent.v1';
const EVIDENCE_SCHEMA = 'agamenon.ui-evidence.v1';
const REPORT_SCHEMA = 'agamenon.ui-report.v1';
const AUDIT_SCHEMA = 'agamenon.ui-audit.v1';
const CREATE_SCHEMA = 'agamenon.ui-create.v1';

const LAYERS = ['foundations', 'tokens', 'coreSystems', 'components', 'patterns', 'guidelines', 'governance'];
const ROUTE_ARCHETYPES = new Set(['simple-form', 'master-detail', 'card-grid', 'dense-data', 'board', 'dashboard', 'custom']);
const AUTHORITY_KINDS = new Set(['mockup', 'template', 'pattern', 'reference', 'approved-runtime']);
const CAPABILITY_STATUSES = new Set(['covered', 'open', 'entropic']);
const VIEWPORT_CONTRACTS = new Set(['responsive-reflow', 'fixed-floor', 'native-adaptive']);
const EVIDENCE_STATUSES = new Set(['PASS', 'FAIL', 'NOT_RUN']);
const INTENT_STATUSES = new Set(['draft', 'approved']);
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

function intentSection(html, sectionId) {
  const escapedId = sectionId.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const expression = new RegExp(`<section\\b[^>]*data-agamenon-section=["']${escapedId}["'][^>]*>([\\s\\S]*?)<\\/section>`, 'iu');
  return String(html || '').match(expression);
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
  const referenceCount = (html.match(/<figure\b[^>]*data-agamenon-reference=["']true["'][^>]*>/giu) || []).length;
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
    references: { figures: referenceCount, images: imageCount }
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

function intentForManifest(manifest, rootDir) {
  const reference = manifest?.intentDocument;
  if (!isObject(reference) || !nonEmptyString(reference.path)) return inspectIntentFile(null);
  return inspectIntentFile(path.resolve(rootDir || process.cwd(), reference.path));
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
    creationPolicy: {
      defaultLoop: ['audit', 'classify', 'capability-check', 'authority-or-bootstrap', 'expand-or-screen', 'verify', 'improve'],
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

function validateCreationPolicy(manifest, errors) {
  const policy = manifest.creationPolicy;
  const expectedLoop = ['audit', 'classify', 'capability-check', 'authority-or-bootstrap', 'expand-or-screen', 'verify', 'improve'];
  if (!isObject(policy)) {
    errors.push('creationPolicy es obligatorio para aplicar el loop UI por defecto.');
    return;
  }
  if (!Array.isArray(policy.defaultLoop) || JSON.stringify(policy.defaultLoop) !== JSON.stringify(expectedLoop)) {
    errors.push('creationPolicy.defaultLoop debe declarar audit → classify → capability-check → authority-or-bootstrap → expand-or-screen → verify → improve.');
  }
  for (const key of ['emptySystemDecision', 'missingAuthorityDecision', 'missingCapabilityDecision']) {
    if (!nonEmptyString(policy[key])) errors.push(`creationPolicy.${key} es obligatorio.`);
  }
  if (policy.emptySystemDecision !== 'BOOTSTRAP_REQUIRED') errors.push('creationPolicy.emptySystemDecision debe ser BOOTSTRAP_REQUIRED.');
  if (policy.missingAuthorityDecision !== 'AUTHORITY_REQUIRED') errors.push('creationPolicy.missingAuthorityDecision debe ser AUTHORITY_REQUIRED.');
  if (policy.missingCapabilityDecision !== 'EXPANSION_REQUIRED') errors.push('creationPolicy.missingCapabilityDecision debe ser EXPANSION_REQUIRED.');
}

function validateRoute(route, index, errors, cells) {
  const label = `routes[${index}]`;
  if (!isObject(route)) {
    errors.push(`${label} debe ser un objeto.`);
    return;
  }
  for (const key of ['id', 'path', 'contract', 'fixture']) if (!nonEmptyString(route[key])) errors.push(`${label}.${key} es obligatorio.`);
  if (!ROUTE_ARCHETYPES.has(route.archetype)) errors.push(`${label}.archetype no es válido.`);

  if (!isObject(route.authority) || !AUTHORITY_KINDS.has(route.authority.kind) || !nonEmptyString(route.authority.source)) errors.push(`${label}.authority requiere kind, source y una autoridad aprobable.`);
  else if (route.authority.status !== 'approved') errors.push(`${label}.authority.status debe ser approved para cerrar la ruta.`);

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

function validateManifest(manifest, { intent = null } = {}) {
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
  if (intent) errors.push(...intentErrors(intent));
  validateLayers(manifest, errors);
  validateLayoutPolicy(manifest, errors);
  validateFlowPolicy(manifest, errors);
  validateCreationPolicy(manifest, errors);
  if (!isObject(manifest.verification) || manifest.verification.evidenceSchema !== EVIDENCE_SCHEMA || !nonEmptyString(manifest.verification.evidenceDir) || !nonEmptyString(manifest.verification.adapter)) errors.push('verification requiere evidenceSchema, evidenceDir y adapter.');

  const routes = asArray(manifest.routes);
  if (!routes.length) warnings.push('No hay rutas declaradas; el system design no puede demostrar composición ni flujo.');
  const routeIds = uniqueStrings(routes.map((route) => route?.id).filter(nonEmptyString));
  if (routeIds.duplicates.length) errors.push(`Rutas duplicadas: ${routeIds.duplicates.join(', ')}.`);
  routes.forEach((route, index) => validateRoute(route, index, errors, cells));
  const cellIds = uniqueStrings(cells.map((cell) => cell.key));
  if (cellIds.duplicates.length) errors.push(`Celdas route/state/viewport duplicadas: ${cellIds.duplicates.join(', ')}.`);
  const metrics = {
    routes: routes.length,
    states: new Set(cells.map((cell) => `${cell.routeId}::${cell.state}`)).size,
    viewports: new Set(cells.map((cell) => `${cell.routeId}::${cell.viewport}`)).size,
    expectedCells: cells.length
  };
  return { schema: AUDIT_SCHEMA, ok: errors.length === 0, errors, warnings, metrics, cells, manifest, intent };
}

function auditFile(filePath, rootDir = process.cwd()) {
  try {
    const manifest = readJson(filePath);
    return validateManifest(manifest, { intent: intentForManifest(manifest, rootDir) });
  } catch (error) {
    return { schema: AUDIT_SCHEMA, ok: false, errors: [error.message], warnings: [], metrics: { routes: 0, states: 0, viewports: 0, expectedCells: 0 }, cells: [], manifest: null };
  }
}

function creationPlan(manifest, routeId, { intent = null } = {}) {
  const base = { schema: CREATE_SCHEMA, version: 1, routeId: routeId || null, decision: null, phase: null, blockers: [], audit: null, intent, next: null };
  if (!isObject(manifest)) {
    return { ...base, decision: 'BOOTSTRAP_REQUIRED', phase: 'bootstrap', blockers: ['SYSTEM_MANIFEST_MISSING'], next: 'Ejecutar `agamenon ui init` y completar el contexto semántico antes de crear una pantalla.' };
  }

  const audit = validateManifest(manifest, { intent });
  const routes = asArray(manifest.routes);
  const withAudit = (value) => ({ ...value, audit: { ok: audit.ok, errors: audit.errors, warnings: audit.warnings, metrics: audit.metrics, intent: audit.intent } });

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

  return withAudit({ ...base, decision: 'SCREEN_READY', phase: 'screen', next: 'Implementar la pantalla consumiendo la autoridad, el shell, el patrón y las capacidades declaradas; después ejecutar `agamenon ui verify`.' });
}

function creationPlanFile(filePath, routeId, rootDir = process.cwd()) {
  if (!fs.existsSync(filePath)) return creationPlan(null, routeId);
  try {
    const manifest = readJson(filePath);
    return creationPlan(manifest, routeId, { intent: intentForManifest(manifest, rootDir) });
  } catch (error) {
    return {
      schema: CREATE_SCHEMA,
      version: 1,
      routeId: routeId || null,
      decision: 'AUDIT_REQUIRED',
      phase: 'audit',
      blockers: ['SYSTEM_MANIFEST_INVALID', error.message],
      audit: null,
      next: 'Reparar el manifiesto JSON y repetir `agamenon ui audit`.'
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
  const audit = validateManifest(manifest, { intent });
  const failures = [...audit.errors];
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
  INTENT_REQUIRED_INVARIANTS,
  INTENT_REQUIRED_SECTIONS,
  INTENT_SCHEMA,
  INTENT_STATUSES,
  LAYERS,
  REPORT_SCHEMA,
  REQUIRED_ASSERTIONS,
  SYSTEM_SCHEMA,
  auditEnvelope,
  auditFile,
  createTemplate,
  createIntentTemplate,
  creationPlan,
  creationPlanFile,
  createEnvelope,
  envelope,
  improveEnvelope,
  improveReport,
  inspectIntentDocument,
  inspectIntentFile,
  readJson,
  relative,
  validateEvidence,
  validateManifest,
  verifyEnvelope,
  verifyManifest,
  writeText,
  writeJson
};
