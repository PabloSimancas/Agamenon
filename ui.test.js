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
    flow: { primaryAction: 'create-order', actionContext: 'order-list', recovery: 'retry-without-duplicate' }
  }];
  return value;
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
  const subskills = ['research', 'init', 'foundations', 'primitives', 'components', 'layout', 'patterns', 'flow', 'measure', 'audit', 'verify', 'improve', 'governance'];
  const roles = ['ui-system-architect.md', 'ui-flow-verifier.md', 'ui-decision-analyst.md', 'ui-layout-flow-architect.md', 'ui-evidence-evaluator.md', 'ui-research-librarian.md'];
  assert.ok(fs.existsSync(path.join(root, 'SKILL.md')));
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
});

test('CLI ui verify escribe el reporte y pasa con evidencia completa', () => {
  const cwd = tempDir();
  const manifestPath = path.join(cwd, 'ui-system.json');
  const evidenceDir = path.join(cwd, 'evidence');
  fs.mkdirSync(evidenceDir);
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest(), null, 2)}\n`, 'utf8');
  fs.writeFileSync(path.join(evidenceDir, 'orders.json'), `${JSON.stringify(evidence(), null, 2)}\n`, 'utf8');
  const result = runCli(cwd, 'ui', 'verify', '--file', 'ui-system.json', '--evidence-dir', 'evidence', '--out', 'ui-report.json', '--json-out');
  assert.equal(result.status, 0, result.stderr);
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.schema, 'agamenon.result.v1');
  assert.equal(envelope.status, 'PASS');
  assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, 'ui-report.json'), 'utf8')).schema, ui.REPORT_SCHEMA);
});
