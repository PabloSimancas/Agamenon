'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');
const ui = require('./ui');

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'agamenon-ui-'));
}

function manifest() {
  const value = ui.createTemplate();
  value.name = 'Demo UI';
  value.intentDocument.status = 'approved';
  value.layers = Object.fromEntries(ui.LAYERS.map((layer) => [layer, { source: `docs/ui/${layer}.md`, owner: 'demo-team' }]));
  value.routes = [{
    id: 'orders',
    path: '/orders',
    archetype: 'master-detail',
    authority: { kind: 'pattern', source: 'docs/ui/orders-pattern.html', status: 'approved' },
    contract: 'docs/ui/contracts/orders.json',
    fixture: 'docs/ui/fixtures/orders.json',
    states: [{ id: 'populated' }],
    viewports: [{ id: 'desktop', width: 1280, height: 720 }],
    surfaces: [{ id: 'main', primaryActionCount: 1 }],
    flow: { primaryAction: 'create-order', actionContext: 'order-list', recovery: 'retry-without-duplicate' },
    capabilityCheck: { status: 'covered', source: 'docs/ui/capabilities/orders.json', owner: 'demo-team' }
  }];
  return value;
}

function approvedIntentHtml() {
  return ui.createIntentTemplate()
    .replace('data-agamenon-intent-status="draft"', 'data-agamenon-intent-status="approved"')
    .replaceAll(' data-agamenon-placeholder="true"', '');
}

function evidence() {
  return {
    schema: ui.EVIDENCE_SCHEMA,
    version: 1,
    routeId: 'orders',
    state: 'populated',
    viewport: { id: 'desktop', width: 1280, height: 720 },
    fixture: { id: 'orders-seed-v1' },
    source: { commit: 'abc123', diffHash: 'diff-1', adapterVersion: 'adapter-1' },
    status: 'PASS',
    assertions: Object.fromEntries(ui.REQUIRED_ASSERTIONS.map((key) => [key, true])),
    geometry: { checks: [{ id: 'content-region-visible', pass: true }] }
  };
}

function runCli(cwd, ...args) {
  return spawnSync(process.execPath, [path.join(__dirname, 'agamenon-cli.js'), ...args], { cwd, encoding: 'utf8' });
}

test('la skill UI distribuye el router, la investigación, las subskills y los roles', () => {
  const root = path.join(__dirname, 'skill', 'agamenon-ui');
  const subskills = ['intent', 'research', 'init', 'bootstrap', 'authority', 'expand', 'create', 'foundations', 'primitives', 'components', 'layout', 'patterns', 'flow', 'measure', 'audit', 'verify', 'improve', 'governance'];
  const roles = ['ui-bootstrap-orchestrator.md', 'ui-system-architect.md', 'ui-flow-verifier.md', 'ui-decision-analyst.md', 'ui-layout-flow-architect.md', 'ui-evidence-evaluator.md', 'ui-research-librarian.md'];
  assert.ok(fs.existsSync(path.join(root, 'SKILL.md')));
  assert.ok(fs.existsSync(path.join(root, 'assets', 'templates', 'ui-intent.html')));
  assert.ok(fs.existsSync(path.join(root, 'references', 'research-register.md')));
  for (const subskill of subskills) assert.ok(fs.existsSync(path.join(root, 'subskills', subskill, 'SKILL.md')), subskill);
  for (const role of roles) assert.ok(fs.existsSync(path.join(root, 'agents', role)), role);
});

test('cada módulo público tiene una única skill raíz con su nombre', () => {
  const modules = ['setup', 'spec', 'test', 'release', 'improve', 'ui', 'output'];
  for (const moduleName of modules) {
    const root = path.join(__dirname, 'skill', `agamenon-${moduleName}`);
    assert.ok(fs.existsSync(path.join(root, 'SKILL.md')), moduleName);
    assert.ok(fs.existsSync(path.join(root, 'agents', 'openai.yaml')), moduleName);
  }
  assert.equal(fs.existsSync(path.join(__dirname, 'skill', 'agamenon-testing', 'SKILL.md')), false);
});

test('ui valida el contrato agnóstico de siete capas y rutas', () => {
  const result = ui.validateManifest(manifest());
  assert.equal(result.ok, true, result.errors.join('; '));
  assert.deepEqual(result.metrics, { routes: 1, states: 1, viewports: 1, expectedCells: 1 });
});

test('ui exige un brief HTML inicial, separado de la autoridad de cada ruta', () => {
  const draft = ui.inspectIntentDocument(ui.createIntentTemplate());
  assert.equal(draft.schema, ui.INTENT_SCHEMA);
  assert.equal(draft.ready, false);
  assert.ok(draft.errors.length > 0);

  const approved = ui.inspectIntentDocument(approvedIntentHtml());
  assert.equal(approved.ok, true, approved.errors.join('; '));
  assert.equal(approved.ready, true);
  assert.equal(approved.references.images, 1);
  for (const invariant of ui.INTENT_REQUIRED_INVARIANTS) assert.equal(approved.invariants[invariant], true, invariant);
});

test('ui create bloquea una ruta si el brief no está completo y aprobado', () => {
  const value = manifest();
  value.intentDocument.status = 'draft';
  const result = ui.creationPlan(value, 'orders');
  assert.equal(result.decision, 'INTENT_REQUIRED');
  assert.equal(result.phase, 'intent');
});

test('ui audit y create consumen el brief HTML real del proyecto', () => {
  const cwd = tempDir();
  const manifestPath = path.join(cwd, 'ui-system.json');
  fs.mkdirSync(path.join(cwd, 'docs'), { recursive: true });
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest(), null, 2)}\n`, 'utf8');

  const missing = ui.creationPlanFile(manifestPath, 'orders', cwd);
  assert.equal(missing.decision, 'INTENT_REQUIRED');

  fs.writeFileSync(path.join(cwd, 'docs', 'ui-intent.html'), approvedIntentHtml(), 'utf8');
  const ready = ui.creationPlanFile(manifestPath, 'orders', cwd);
  assert.equal(ready.decision, 'SCREEN_READY');
  assert.equal(ready.intent.ready, true);
});

test('ui audit bloquea el sistema vacío como bootstrap, no como PASS de diseño', () => {
  const result = ui.validateManifest(ui.createTemplate());
  assert.equal(result.ok, true);
  assert.equal(result.metrics.expectedCells, 0);
  const envelope = ui.auditEnvelope(result, 'ui-system.json');
  assert.equal(envelope.status, 'BLOCKED');
  assert.match(envelope.decision, /bootstrap/i);
});

test('ui create exige el loop previo y clasifica sus bloqueos', () => {
  const missing = ui.creationPlan(null, 'orders');
  assert.equal(missing.decision, 'BOOTSTRAP_REQUIRED');

  const empty = ui.creationPlan(ui.createTemplate(), 'orders');
  assert.equal(empty.decision, 'BOOTSTRAP_REQUIRED');

  const withoutAuthority = manifest();
  withoutAuthority.routes[0].authority.status = 'draft';
  assert.equal(ui.creationPlan(withoutAuthority, 'orders').decision, 'AUTHORITY_REQUIRED');

  const withoutClassification = manifest();
  delete withoutClassification.routes[0].capabilityCheck;
  assert.equal(ui.creationPlan(withoutClassification, 'orders').decision, 'CLASSIFICATION_REQUIRED');

  const open = manifest();
  open.routes[0].capabilityCheck = { status: 'open', source: 'docs/ui/gaps/orders.json', owner: 'demo-team', gap: 'missing pattern' };
  assert.equal(ui.creationPlan(open, 'orders').decision, 'EXPANSION_REQUIRED');

  assert.equal(ui.creationPlan(manifest(), 'orders').decision, 'SCREEN_READY');
});

test('ui verify exige una evidencia por route × state × viewport', () => {
  const cwd = tempDir();
  const evidenceDir = path.join(cwd, 'evidence');
  fs.mkdirSync(evidenceDir);
  const complete = ui.verifyManifest(manifest(), evidenceDir);
  assert.equal(complete.status, 'NOT_RUN');
  assert.equal(complete.evidence.missing, 1);

  fs.writeFileSync(path.join(evidenceDir, 'orders-populated-desktop.json'), `${JSON.stringify(evidence(), null, 2)}\n`, 'utf8');
  const verified = ui.verifyManifest(manifest(), evidenceDir);
  assert.equal(verified.status, 'PASS');
  assert.equal(verified.evidence.passed, 1);
  assert.equal(verified.evidence.notRun, 0);
});

test('ui improve clasifica NOT_RUN como brecha de fixture', () => {
  const result = ui.improveReport({
    schema: ui.REPORT_SCHEMA,
    status: 'NOT_RUN',
    evidence: { expected: 1, passed: 0, failed: 0, notRun: 1, missing: 1 },
    cells: [{ routeId: 'orders', state: 'populated', viewport: 'desktop', status: 'NOT_RUN', blocker: 'EVIDENCE_MISSING', failures: [] }],
    failures: [],
    warnings: []
  });
  assert.equal(result.ok, true);
  assert.equal(result.recommendations[0].lever, 'fixture');
});

test('CLI ui init crea un manifiesto y produce result.v1', () => {
  const cwd = tempDir();
  const result = runCli(cwd, 'ui', 'init', '--out', 'docs/ui-system.json', '--json-out');
  assert.equal(result.status, 0, result.stderr);
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.schema, 'agamenon.result.v1');
  assert.equal(envelope.status, 'PASS');
  assert.ok(fs.existsSync(path.join(cwd, 'docs', 'ui-system.json')));
  assert.ok(fs.existsSync(path.join(cwd, 'docs', 'ui-intent.html')));
  assert.equal(ui.inspectIntentFile(path.join(cwd, 'docs', 'ui-intent.html')).status, 'draft');
});

test('CLI ui create bloquea antes de crear una pantalla', () => {
  const cwd = tempDir();
  const result = runCli(cwd, 'ui', 'create', '--file', 'docs/ui-system.json', '--route', 'orders', '--json-out');
  assert.equal(result.status, 1);
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.schema, 'agamenon.result.v1');
  assert.equal(envelope.status, 'BLOCKED');
  assert.equal(envelope.decision, 'BOOTSTRAP_REQUIRED');
});

test('CLI ui create libera sólo una ruta clasificada como covered', () => {
  const cwd = tempDir();
  const manifestPath = path.join(cwd, 'ui-system.json');
  fs.mkdirSync(path.join(cwd, 'docs'), { recursive: true });
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest(), null, 2)}\n`, 'utf8');
  fs.writeFileSync(path.join(cwd, 'docs', 'ui-intent.html'), approvedIntentHtml(), 'utf8');
  const result = runCli(cwd, 'ui', 'create', '--file', 'ui-system.json', '--route', 'orders', '--json-out');
  assert.equal(result.status, 0, result.stderr);
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.status, 'PASS');
  assert.equal(envelope.decision, 'La ruta cumple las precondiciones para crear la pantalla.');
  assert.equal(envelope.metadata.creation.decision, 'SCREEN_READY');
});

test('CLI ui verify escribe el reporte y pasa con evidencia completa', () => {
  const cwd = tempDir();
  const manifestPath = path.join(cwd, 'ui-system.json');
  const evidenceDir = path.join(cwd, 'evidence');
  fs.mkdirSync(evidenceDir);
  fs.mkdirSync(path.join(cwd, 'docs'), { recursive: true });
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest(), null, 2)}\n`, 'utf8');
  fs.writeFileSync(path.join(cwd, 'docs', 'ui-intent.html'), approvedIntentHtml(), 'utf8');
  fs.writeFileSync(path.join(evidenceDir, 'orders.json'), `${JSON.stringify(evidence(), null, 2)}\n`, 'utf8');
  const result = runCli(cwd, 'ui', 'verify', '--file', 'ui-system.json', '--evidence-dir', 'evidence', '--out', 'ui-report.json', '--json-out');
  assert.equal(result.status, 0, result.stderr);
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.schema, 'agamenon.result.v1');
  assert.equal(envelope.status, 'PASS');
  assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, 'ui-report.json'), 'utf8')).schema, ui.REPORT_SCHEMA);
});
