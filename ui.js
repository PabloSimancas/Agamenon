'use strict';

const fs = require('fs');
const path = require('path');

const SYSTEM_SCHEMA = 'agamenon.ui-system.v1';
const EVIDENCE_SCHEMA = 'agamenon.ui-evidence.v1';
const REPORT_SCHEMA = 'agamenon.ui-report.v1';
const AUDIT_SCHEMA = 'agamenon.ui-audit.v1';

const LAYERS = ['foundations', 'tokens', 'coreSystems', 'components', 'patterns', 'guidelines', 'governance'];
const ROUTE_ARCHETYPES = new Set(['simple-form', 'master-detail', 'card-grid', 'dense-data', 'board', 'dashboard', 'custom']);
const AUTHORITY_KINDS = new Set(['mockup', 'template', 'pattern', 'reference', 'approved-runtime']);
const VIEWPORT_CONTRACTS = new Set(['responsive-reflow', 'fixed-floor', 'native-adaptive']);
const EVIDENCE_STATUSES = new Set(['PASS', 'FAIL', 'NOT_RUN']);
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

function validateManifest(manifest) {
  const errors = [];
  const warnings = [];
  const cells = [];
  if (!isObject(manifest)) errors.push('El manifiesto debe ser un objeto JSON.');
  if (!isObject(manifest)) return { schema: AUDIT_SCHEMA, ok: false, errors, warnings, metrics: { routes: 0, states: 0, viewports: 0, expectedCells: 0 }, cells, manifest };
  if (manifest.schema !== SYSTEM_SCHEMA) errors.push(`schema debe ser ${SYSTEM_SCHEMA}.`);
  if (manifest.version !== 1) errors.push('version debe ser 1.');
  for (const key of ['name', 'scope', 'platform']) if (!nonEmptyString(manifest[key])) errors.push(`${key} es obligatorio.`);
  if (!['system', 'product', 'screen', 'component', 'pattern'].includes(manifest.scope)) errors.push('scope no es válido.');
  validateLayers(manifest, errors);
  validateLayoutPolicy(manifest, errors);
  validateFlowPolicy(manifest, errors);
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
  return { schema: AUDIT_SCHEMA, ok: errors.length === 0, errors, warnings, metrics, cells, manifest };
}

function auditFile(filePath) {
  try {
    return validateManifest(readJson(filePath));
  } catch (error) {
    return { schema: AUDIT_SCHEMA, ok: false, errors: [error.message], warnings: [], metrics: { routes: 0, states: 0, viewports: 0, expectedCells: 0 }, cells: [], manifest: null };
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

function verifyManifest(manifest, evidenceDir) {
  const audit = validateManifest(manifest);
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
  return envelope(
    result.ok && result.metrics.expectedCells > 0 ? 'PASS' : 'FAIL',
    result.ok ? 'El contrato agnóstico de UI es estructuralmente válido.' : 'El contrato agnóstico de UI tiene brechas que impiden reproducirlo.',
    result.ok && result.metrics.expectedCells > 0 ? 'Usar el contrato para generar fixtures y evidencia por ruta.' : 'Cerrar primero las capas, las políticas y las rutas declaradas.',
    result.ok && result.metrics.expectedCells > 0 ? 'Ejecutar `agamenon ui verify --file <manifest> --evidence-dir <dir>`.' : 'Corregir el manifiesto y repetir `agamenon ui audit`.',
    ['Hace explícita la separación entre sistema y proyecto consumidor.', 'Detecta rutas y estados sin contrato antes de construir componentes.'],
    result.warnings.slice(0, 3).map((warning) => ({ description: warning, mitigation: 'Declarar la decisión o ampliar el manifiesto.' })),
    { audit: result },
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
  EVIDENCE_SCHEMA,
  LAYERS,
  REPORT_SCHEMA,
  REQUIRED_ASSERTIONS,
  SYSTEM_SCHEMA,
  auditEnvelope,
  auditFile,
  createTemplate,
  envelope,
  improveEnvelope,
  improveReport,
  readJson,
  relative,
  validateEvidence,
  validateManifest,
  verifyEnvelope,
  verifyManifest,
  writeJson
};
