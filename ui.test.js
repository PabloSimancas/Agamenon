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
  delete value.visualQualityPolicy;
  value.name = 'Demo UI';
  value.intentDocument.status = 'approved';
  value.reviewBoard.status = 'approved';
  value.reviewBoard.version = 1;
  value.reviewBoard.approvalPolicy = 'per-route';
  delete value.reviewBoard.authorityRegistry;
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
    capabilityCheck: { status: 'covered', source: 'docs/ui/capabilities/orders.json', owner: 'demo-team' },
    review: { itemId: 'orders-review', scope: 'route', status: 'approved', owner: 'demo-team', version: 1, approvedBy: 'demo-owner', approvedOn: '2026-08-28' }
  }];
  return value;
}

function approvedIntentHtml() {
  return ui.createIntentTemplate()
    .replace('data-agamenon-intent-status="draft"', 'data-agamenon-intent-status="approved"')
    .replaceAll(' data-agamenon-placeholder="true"', '')
    .replace('src="about:blank"', 'src="references/sample-page-01.png"');
}

function approvedReviewBoardHtml() {
  return ui.createReviewBoardTemplate()
    .replace('data-agamenon-review-version="2"', 'data-agamenon-review-version="1"')
    .replace('data-agamenon-review-item="example-layout-family"', 'data-agamenon-review-item="orders-review"')
    .replace('data-agamenon-review-family="standard-module"', 'data-agamenon-review-family="orders-family"')
    .replace('data-agamenon-review-scope="family"', 'data-agamenon-review-scope="route"')
    .replace('data-agamenon-review-status="draft"', 'data-agamenon-review-status="approved"')
    .replace('data-agamenon-review-item="example-route"', 'data-agamenon-review-item="orders-review"')
    .replace('data-agamenon-review-route="example-route"', 'data-agamenon-review-route="orders"')
    .replace('data-agamenon-review-family="example-family"', 'data-agamenon-review-family="orders-family"')
    .replace('data-agamenon-review-status="draft"', 'data-agamenon-review-status="approved"')
    .replaceAll(' data-agamenon-placeholder="true"', '');
}

function approvedReview() {
  return ui.inspectReviewBoardDocument(approvedReviewBoardHtml());
}

function reusableManifest() {
  const value = ui.createTemplate();
  delete value.visualQualityPolicy;
  value.name = 'Reusable UI';
  value.intentDocument.status = 'approved';
  value.reviewBoard.status = 'approved';
  value.layers = Object.fromEntries(ui.LAYERS.map((layer) => [layer, { source: `docs/ui/${layer}.md`, owner: 'design-team' }]));
  value.routes = [{
    id: 'settings',
    path: '/settings',
    archetype: 'simple-form',
    authority: { kind: 'pattern', source: 'docs/ui/settings-form.html', status: 'approved' },
    authorityLineage: { layoutFamily: 'standard-module', pattern: 'settings-form', shell: 'pos-shell-v1', routeOverride: false },
    contract: 'docs/ui/contracts/settings.json',
    fixture: 'docs/ui/fixtures/settings.json',
    states: [{ id: 'populated' }],
    viewports: [{ id: 'desktop', width: 1280, height: 720 }],
    surfaces: [{ id: 'main', primaryActionCount: 1 }],
    flow: { primaryAction: 'save-settings', actionContext: 'settings-form', recovery: 'retry-without-duplicate' },
    capabilityCheck: { status: 'covered', source: 'docs/ui/capabilities/settings.json', owner: 'design-team' }
  }];
  return value;
}

function approvedReusableReview() {
  return ui.inspectReviewBoardDocument(ui.createReviewBoardTemplate()
    .replaceAll('data-agamenon-review-status="draft"', 'data-agamenon-review-status="approved"')
    .replaceAll(' data-agamenon-placeholder="true"', ''));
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

function visualReview() {
  const file = path.join(__dirname, 'skill', 'agamenon-ui', 'assets', 'templates', 'ui-visual-review.json');
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  value.routeId = 'orders';
  value.intent.approved = true;
  value.authority.approved = true;
  value.authority.itemId = 'orders-review';
  value.authorityLineage = { layoutFamily: 'standard-module', pattern: 'orders-pattern', shell: 'demo-shell', routeOverride: false };
  value.composition.pattern = 'orders-pattern';
  value.composition.semanticGroups[0].id = 'orders-group';
  value.composition.semanticGroups[0].itemIds = ['orders-row'];
  value.composition.contentBudget.status = 'PASS';
  value.composition.contentBudget.deletionPass = true;
  value.composition.contentBudget.redundancyCheck = true;
  value.composition.scanTest.status = 'PASS';
  value.beforeAfter.sameFixture = true;
  value.beforeAfter.sameViewport = true;
  value.behaviorPreserved = true;
  value.functionalInventory = { status: 'PASS', diff: 'No functional behavior changed.' };
  for (const dimension of ui.VISUAL_REVIEW_DIMENSIONS) value.rubric[dimension] = { status: 'PASS', evidence: `Evidence for ${dimension}.` };
  for (const [index, role] of ['composition', 'visual', 'flow'].entries()) {
    value.reviews[role] = { status: 'PASS', independentPass: true, reviewer: `reviewer-${index + 1}`, evidence: `${role} pass.` };
  }
  value.beforeAfter.notes = 'The approved composition preserves the task while clarifying hierarchy.';
  value.status = 'PASS';
  return value;
}

function runCli(cwd, ...args) {
  return spawnSync(process.execPath, [path.join(__dirname, 'agamenon-cli.js'), ...args], { cwd, encoding: 'utf8' });
}

test('la skill UI distribuye el router, la investigación, las subskills y los roles', () => {
  const root = path.join(__dirname, 'skill', 'agamenon-ui');
  const subskills = ['intent', 'research', 'init', 'bootstrap', 'authority', 'showroom', 'expand', 'create', 'foundations', 'primitives', 'components', 'layout', 'patterns', 'flow', 'measure', 'audit', 'verify', 'improve', 'governance'];
  const roles = ['ui-bootstrap-orchestrator.md', 'ui-system-architect.md', 'ui-flow-verifier.md', 'ui-decision-analyst.md', 'ui-layout-flow-architect.md', 'ui-evidence-evaluator.md', 'ui-research-librarian.md', 'ui-showroom-curator.md', 'ui-composition-reviewer.md', 'ui-perceptual-reviewer.md'];
  assert.ok(fs.existsSync(path.join(root, 'SKILL.md')));
  assert.ok(fs.existsSync(path.join(root, 'assets', 'templates', 'ui-intent.html')));
  assert.ok(fs.existsSync(path.join(root, 'assets', 'templates', 'ui-review-board.html')));
  assert.ok(fs.existsSync(path.join(root, 'references', 'research-register.md')));
  assert.ok(fs.existsSync(path.join(root, 'references', 'composition-contract.md')));
  assert.ok(fs.existsSync(path.join(root, 'references', 'visual-quality-contract.md')));
  assert.ok(fs.existsSync(path.join(root, 'assets', 'templates', 'ui-visual-review.json')));
  assert.ok(fs.existsSync(path.join(root, 'scripts', 'validate-visual-review.mjs')));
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

test('ui valida el contrato canónico de calidad visual y composición', () => {
  const approved = visualReview();
  const result = ui.validateVisualReview(approved);
  assert.equal(result.ok, true, result.errors.join('; '));
  assert.equal(result.schema, ui.VISUAL_REVIEW_SCHEMA);

  approved.rubric.hierarchy = { status: 'NOT_RUN', evidence: '' };
  const blocked = ui.validateVisualReview(approved);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.errors.some((error) => /rubric\.hierarchy/iu.test(error)));
});

test('ui aplica el gate visual cuando una manifestación declara el contrato requerido', () => {
  const value = manifest();
  value.visualQualityPolicy = ui.createTemplate().visualQualityPolicy;
  const missingPath = ui.validateManifest(value);
  assert.equal(missingPath.ok, false);
  assert.ok(missingPath.errors.some((error) => /visualReview.*obligatorio/iu.test(error)));

  value.routes[0].visualReview = 'docs/ui/orders-visual-review.json';
  const blocked = ui.creationPlan(value, 'orders', { review: approvedReview() });
  assert.equal(blocked.decision, 'QUALITY_REVIEW_REQUIRED');

  const ready = ui.creationPlan(value, 'orders', { review: approvedReview(), visualReview: ui.validateVisualReview(visualReview()) });
  assert.equal(ready.decision, 'SCREEN_READY');
});

test('ui exige showroom visual aprobado por item y no aprobación masiva implícita', () => {
  const draft = ui.inspectReviewBoardDocument(ui.createReviewBoardTemplate());
  assert.equal(draft.ok, true);
  assert.equal(draft.ready, false);
  assert.ok(draft.readinessErrors.length > 0);

  const approved = approvedReview();
  assert.equal(approved.ok, true, approved.errors.join('; '));
  assert.equal(approved.ready, true);
  assert.deepEqual(approved.approvedItems.map((item) => item.id), ['orders-review']);

  const missing = manifest();
  delete missing.routes[0].review;
  const blocked = ui.creationPlan(missing, 'orders', { review: approved });
  assert.equal(blocked.decision, 'SHOWROOM_REQUIRED');
  assert.equal(blocked.phase, 'showroom');

  const ready = ui.creationPlan(manifest(), 'orders', { review: approved, operation: 'refactor' });
  assert.equal(ready.decision, 'SCREEN_READY');
  assert.equal(ready.operation, 'refactor');

  const batch = manifest();
  batch.routes[0].review.scope = 'batch';
  assert.equal(ui.creationPlan(batch, 'orders', { review: approved }).decision, 'SHOWROOM_REQUIRED');
});

test('ui v2 aprueba layout-family o pattern y deja la ruta como consumidora', () => {
  const value = reusableManifest();
  const review = approvedReusableReview();
  assert.equal(review.ready, true, review.errors.join('; '));
  assert.equal(ui.validateManifest(value, { review }).ok, true);
  assert.equal(ui.creationPlan(value, 'settings', { review, operation: 'refactor' }).decision, 'SCREEN_READY');

  const missingLineage = reusableManifest();
  delete missingLineage.routes[0].authorityLineage;
  assert.equal(ui.validateManifest(missingLineage, { review }).ok, false);

  const routeOverride = reusableManifest();
  routeOverride.routes[0].authorityLineage.routeOverride = true;
  assert.equal(ui.creationPlan(routeOverride, 'settings', { review }).decision, 'SHOWROOM_REQUIRED');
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
  assert.equal(approved.references.visualPages, 1);
  assert.equal(ui.INTENT_MIN_VISUAL_PAGES, 1);
  assert.equal(ui.INTENT_MAX_VISUAL_PAGES, 5);
  for (const invariant of ui.INTENT_REQUIRED_INVARIANTS) assert.equal(approved.invariants[invariant], true, invariant);
});

test('ui exige una página visual real y bloquea más de cinco', () => {
  const withoutVisual = approvedIntentHtml().replace('src="references/sample-page-01.png"', 'src="about:blank"');
  const missing = ui.inspectIntentDocument(withoutVisual);
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.some((error) => /al menos 1 página visual/iu.test(error)));

  const approved = approvedIntentHtml();
  const figure = approved.match(/<figure\b[^>]*data-agamenon-reference=["']true["'][\s\S]*?<\/figure>/iu)?.[0];
  assert.ok(figure);
  const six = approved.replace(figure, figure.repeat(6));
  const tooMany = ui.inspectIntentDocument(six);
  assert.equal(tooMany.ok, false);
  assert.equal(tooMany.references.visualPages, 6);
  assert.ok(tooMany.errors.some((error) => /como máximo 5 páginas/iu.test(error)));
});

test('ui create bloquea una ruta si el brief no está completo y aprobado', () => {
  const value = manifest();
  value.intentDocument.status = 'draft';
  const result = ui.creationPlan(value, 'orders', { review: approvedReview() });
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
  fs.writeFileSync(path.join(cwd, 'docs', 'ui-review-board.html'), approvedReviewBoardHtml(), 'utf8');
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
  assert.equal(ui.creationPlan(withoutAuthority, 'orders', { review: approvedReview() }).decision, 'AUTHORITY_REQUIRED');

  const withoutClassification = manifest();
  delete withoutClassification.routes[0].capabilityCheck;
  assert.equal(ui.creationPlan(withoutClassification, 'orders', { review: approvedReview() }).decision, 'CLASSIFICATION_REQUIRED');

  const open = manifest();
  open.routes[0].capabilityCheck = { status: 'open', source: 'docs/ui/gaps/orders.json', owner: 'demo-team', gap: 'missing pattern' };
  assert.equal(ui.creationPlan(open, 'orders', { review: approvedReview() }).decision, 'EXPANSION_REQUIRED');

  assert.equal(ui.creationPlan(manifest(), 'orders', { review: approvedReview() }).decision, 'SCREEN_READY');
});

test('ui verify exige una evidencia por route × state × viewport', () => {
  const cwd = tempDir();
  const evidenceDir = path.join(cwd, 'evidence');
  fs.mkdirSync(evidenceDir);
  const complete = ui.verifyManifest(manifest(), evidenceDir, { review: approvedReview() });
  assert.equal(complete.status, 'NOT_RUN');
  assert.equal(complete.evidence.missing, 1);

  fs.writeFileSync(path.join(evidenceDir, 'orders-populated-desktop.json'), `${JSON.stringify(evidence(), null, 2)}\n`, 'utf8');
  const verified = ui.verifyManifest(manifest(), evidenceDir, { review: approvedReview() });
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
  assert.ok(fs.existsSync(path.join(cwd, 'docs', 'ui-review-board.html')));
  assert.equal(ui.inspectIntentFile(path.join(cwd, 'docs', 'ui-intent.html')).status, 'draft');
  assert.equal(ui.inspectReviewBoardFile(path.join(cwd, 'docs', 'ui-review-board.html')).status, 'draft');
});

test('CLI ui showroom bloquea el tablero draft antes de una migración', () => {
  const cwd = tempDir();
  const init = runCli(cwd, 'ui', 'init', '--json-out');
  assert.equal(init.status, 0, init.stderr);
  const result = runCli(cwd, 'ui', 'showroom', '--json-out');
  assert.equal(result.status, 1);
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.schema, 'agamenon.result.v1');
  assert.equal(envelope.status, 'BLOCKED');
  assert.equal(envelope.metadata.showroom.schema, ui.SHOWROOM_SCHEMA);
});

test('CLI ui visual-review valida un artefacto y produce result.v1', () => {
  const cwd = tempDir();
  const reviewPath = path.join(cwd, 'visual-review.json');
  fs.writeFileSync(reviewPath, `${JSON.stringify(visualReview(), null, 2)}\n`, 'utf8');
  const result = runCli(cwd, 'ui', 'visual-review', '--file', 'visual-review.json', '--json-out');
  assert.equal(result.status, 0, result.stderr);
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.schema, 'agamenon.result.v1');
  assert.equal(envelope.status, 'PASS');
  assert.equal(envelope.metadata.visualReview.schema, ui.VISUAL_REVIEW_SCHEMA);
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
  fs.writeFileSync(path.join(cwd, 'docs', 'ui-review-board.html'), approvedReviewBoardHtml(), 'utf8');
  const result = runCli(cwd, 'ui', 'create', '--file', 'ui-system.json', '--route', 'orders', '--json-out');
  assert.equal(result.status, 1, result.stderr);
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.status, 'BLOCKED');
  assert.equal(envelope.decision, 'HARNESS_REQUIRED');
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
  fs.writeFileSync(path.join(cwd, 'docs', 'ui-review-board.html'), approvedReviewBoardHtml(), 'utf8');
  fs.writeFileSync(path.join(evidenceDir, 'orders.json'), `${JSON.stringify(evidence(), null, 2)}\n`, 'utf8');
  const result = runCli(cwd, 'ui', 'verify', '--file', 'ui-system.json', '--evidence-dir', 'evidence', '--out', 'ui-report.json', '--json-out');
  assert.equal(result.status, 0, result.stderr);
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.schema, 'agamenon.result.v1');
  assert.equal(envelope.status, 'PASS');
  assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, 'ui-report.json'), 'utf8')).schema, ui.REPORT_SCHEMA);
});
