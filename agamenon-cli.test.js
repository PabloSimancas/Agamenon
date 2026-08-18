'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const cli = path.join(__dirname, 'agamenon-cli.js');

function workspace() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'agamenon-'));
}

function run(cwd, ...args) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, AGAMENON_TEST_MODE: '1' }
  });
}

test('init instala los tres triggers y es idempotente', () => {
  const cwd = workspace();
  fs.writeFileSync(
    path.join(cwd, 'gemini.md'),
    '# Regla existente\n\n---\n<RULE[metodo_agamenon_protocol]>\nregla vieja\n</RULE[metodo_agamenon_protocol]>\n',
    'utf8'
  );

  const first = run(cwd, 'init');
  assert.equal(first.status, 0, first.stderr);
  const snapshot = new Map(
    ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md'].map((name) => [
      name,
      fs.readFileSync(path.join(cwd, name), 'utf8')
    ])
  );

  const second = run(cwd, 'init');
  assert.equal(second.status, 0, second.stderr);
  for (const [name, content] of snapshot) {
    const current = fs.readFileSync(path.join(cwd, name), 'utf8');
    assert.equal(current, content);
    assert.equal((current.match(/<!-- AGAMENON:START -->/g) || []).length, 1);
    assert.match(current, /Agamenon v4\.5 — required router/u);
    assert.match(current, /agamenon\.result\.v1/u);
    assert.match(current, /Master Roadmap is marked done/u);
    assert.match(current, /plan checkpoint --id <feature>/u);
    assert.match(current, /## Stack/u);
    assert.match(current, /Reglas y herramientas obligatorias/u);
  }
  assert.match(snapshot.get('GEMINI.md'), /Regla existente/);
  assert.doesNotMatch(snapshot.get('GEMINI.md'), /regla vieja/);
  assert.ok(fs.readdirSync(cwd).includes('GEMINI.md'));
  assert.equal(fs.readdirSync(cwd).includes('gemini.md'), false);
  assert.equal(fs.existsSync(path.join(cwd, 'docs', 'agamenon', '01-roadmap-maestro.md')), false);
});

test('route elige la menor ceremonia suficiente', () => {
  const cwd = workspace();
  assert.match(run(cwd, 'route', '--kind', 'question').stdout, /NONE/);
  assert.match(run(cwd, 'route', '--files', '2').stdout, /DIRECT/);
  assert.match(run(cwd, 'route', '--files', '4').stdout, /MICRO/);
  assert.match(run(cwd, 'route', '--risk', 'high').stdout, /FULL/);
  assert.match(run(cwd, 'route', '--override', 'direct', '--risk', 'high').stdout, /DIRECT/);
});

test('output render produce primero decisión, tabla y siguiente acción', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--no-graph').status, 0);
  const payload = JSON.stringify({
    status: 'PASS',
    decision: 'La versión está lista para producción.',
    recommendation: 'Publicar después de autorización.',
    benefits: ['Cubre los flujos críticos.'],
    risks: [{ description: 'Falta probar carga extrema.', mitigation: 'Ejecutar prueba de carga.' }],
    next_action: 'Solicitar autorización de despliegue.',
    evidence: ['reports/test.json']
  });
  const result = run(cwd, 'output', 'render', '--json', payload);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^\*\*PASS —/u);
  assert.match(result.stdout, /\*\*Beneficios y riesgos\*\*/u);
  assert.match(result.stdout, /\| Beneficios \| Riesgos \|/u);
  assert.match(result.stdout, /\*\*Siguiente acción:\*\*/u);
});

test('output lint rechaza un resultado sin decisión o evidencia', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--no-graph').status, 0);
  const report = path.join(cwd, 'report.json');
  fs.writeFileSync(report, JSON.stringify({ status: 'PASS', recommendation: 'Publicar.' }), 'utf8');
  const result = run(cwd, 'output', 'lint', '--file', report, '--json');
  assert.notEqual(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.ok, false);
  assert.match(parsed.errors.join(' '), /decision|evidence/u);
});

test('test run conserva evidencia y devuelve result.v1', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--no-graph').status, 0);
  const result = run(cwd, 'test', 'run', '--cmd', 'node -e "process.exit(0)"', '--profile', 'fast', '--json-out');
  assert.equal(result.status, 0, result.stderr);
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.schema, 'agamenon.result.v1');
  assert.equal(envelope.status, 'PASS');
  assert.ok(fs.existsSync(path.join(cwd, envelope.evidence[0].path)));
});

test('improve feedback separa la instancia del núcleo', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--no-graph').status, 0);
  const payload = JSON.stringify({
    source: 'pos-demo',
    scope: 'core',
    trigger: 'verify-fallido',
    symptom: 'El reporte quedó ambiguo.',
    reproduction: 'Ejecutar release check.',
    expected: 'La decisión debe ser clara.',
    actual: 'El informe mezcla log y recomendación.',
    evidence: ['docs/agamenon/logs/test-latest.log']
  });
  const result = run(cwd, 'improve', 'feedback', '--json', payload);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /feedback reproducible quedó registrado/u);
  const feedback = JSON.parse(fs.readFileSync(path.join(cwd, 'docs', 'agamenon', 'logs', 'feedback-latest.json'), 'utf8'));
  assert.equal(feedback.schema, 'agamenon.feedback.v1');
  assert.equal(feedback.scope, 'core');
});

test('next reutiliza la micro-spec activa en vez de duplicarla', () => {
  const cwd = workspace();
  const init = run(cwd, 'init', '--full');
  assert.equal(init.status, 0, init.stderr);
  const roadmap = path.join(cwd, 'docs', 'agamenon', '01-roadmap-maestro.md');

  const first = run(cwd, 'next', '--id', '001-001-001', '--owner', 'agent-a');
  assert.equal(first.status, 0, first.stderr);
  const second = run(cwd, 'next', '--id', '001-001-001', '--owner', 'agent-a');
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /Reutilizando/);
  const specs = fs.readdirSync(path.dirname(roadmap)).filter((name) => /-spec-/.test(name));
  assert.equal(specs.length, 1);
});

test('memory reemplaza la cápsula sin acumular sesiones y es idempotente', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--full').status, 0);
  const roadmap = path.join(cwd, 'docs', 'agamenon', '01-roadmap-maestro.md');
  fs.appendFileSync(roadmap, '\n## 6. Sección ajena\nNo modificar.\n', 'utf8');

  const first = run(
    cwd,
    'memory', 'set',
    '--goal', 'Completar autenticación',
    '--next', '001-001-002',
    '--produced', 'AuthService emite access tokens',
    '--decision', 'Refresh tokens se guardan como hash',
    '--risk-item', 'Rotación concurrente',
    '--file-item', 'src/auth/AuthService.js',
    '--verify', 'npm test -- auth'
  );
  assert.equal(first.status, 0, first.stderr);
  const snapshot = fs.readFileSync(roadmap, 'utf8');

  const repeated = run(
    cwd,
    'memory', 'set',
    '--goal', 'Completar autenticación',
    '--next', '001-001-002',
    '--produced', 'AuthService emite access tokens',
    '--decision', 'Refresh tokens se guardan como hash',
    '--risk-item', 'Rotación concurrente',
    '--file-item', 'src/auth/AuthService.js',
    '--verify', 'npm test -- auth'
  );
  assert.equal(repeated.status, 0, repeated.stderr);
  assert.match(repeated.stdout, /sin cambios/i);
  assert.equal(fs.readFileSync(roadmap, 'utf8'), snapshot);

  const second = run(
    cwd,
    'memory', 'set',
    '--goal', 'Cerrar revocación',
    '--next', '001-001-003',
    '--produced', 'Rotación implementada'
  );
  assert.equal(second.status, 0, second.stderr);
  const updated = fs.readFileSync(roadmap, 'utf8');
  assert.match(updated, /Rotación implementada/);
  assert.doesNotMatch(updated, /AuthService emite access tokens/);
  assert.match(updated, /## 6\. Sección ajena\nNo modificar\./);
  assert.equal((updated.match(/AGAMENON:MEMORY:START/g) || []).length, 1);

  const shown = run(cwd, 'memory', 'show');
  assert.equal(shown.status, 0, shown.stderr);
  assert.match(shown.stdout, /Cerrar revocación/);
  assert.doesNotMatch(shown.stdout, /Sección ajena/);
});

test('archive es repetible y rechaza path traversal', () => {
  const cwd = workspace();
  run(cwd, 'init', '--full');
  const docs = path.join(cwd, 'docs', 'agamenon');
  const filename = '001-001-001-spec-login.md';
  fs.writeFileSync(path.join(docs, filename), '# spec\n', 'utf8');

  const first = run(cwd, 'archive', filename);
  assert.equal(first.status, 0, first.stderr);
  const second = run(cwd, 'archive', filename);
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /Ya estaba archivada/);
  const roadmap = fs.readFileSync(path.join(docs, '01-roadmap-maestro.md'), 'utf8');
  const exactLink = `[spec archivada](archive/${filename})`;
  assert.equal(roadmap.split(exactLink).length - 1, 1);

  const traversal = run(cwd, 'archive', '..\\outside.md');
  assert.notEqual(traversal.status, 0);
  assert.match(traversal.stderr, /Nombre inválido/);
});

test('doctor detecta instalación sana', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init').status, 0);
  const result = run(cwd, 'doctor', '--json');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).ok, true);
  assert.equal(JSON.parse(result.stdout).state, 'not-configured');
});

test('setup audit planifica la migración y legacy apply deja doctor verde', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init').status, 0);
  const docs = path.join(cwd, 'docs', 'agamenon');
  const legacyResearch = path.join(docs, 'research', 'AGM-RSH-001-001-inventory.md');
  const legacyPlan = path.join(docs, 'plans', 'AGM-PLAN-001-001-vps-migration.md');
  const legacySpec = path.join(docs, 'archive', 'specs', 'AGM-SPEC-001-001-001-approve-inventory.md');
  const legacyRoadmap = path.join(docs, 'AGM-PLAN-000-000-master-roadmap.md');
  fs.mkdirSync(path.dirname(legacyResearch), { recursive: true });
  fs.mkdirSync(path.dirname(legacyPlan), { recursive: true });
  fs.mkdirSync(path.dirname(legacySpec), { recursive: true });
  fs.writeFileSync(legacyResearch, '# Investigación\n\n<!-- AGAMENON:RSH {"id":"001-001","title":"Inventory"} -->\n', 'utf8');
  fs.writeFileSync(legacyPlan, '# Plan\n\n<!-- AGAMENON:PLAN {"id":"001-001","investigation":"001-001","title":"Migration"} -->\n', 'utf8');
  fs.writeFileSync(legacySpec, '# Spec archivada\n', 'utf8');
  fs.writeFileSync(legacyRoadmap, `# Roadmap\n\n<!-- AGAMENON:MEMORY:START -->\n<!-- AGAMENON:MEMORY:END -->\n\n- [x] **Feature 001-001-001:** aprobar inventario <!-- AGAMENON:ITEM {"loop":null,"priority":10,"deps":[],"owner":null,"research":"001-001","plan":"001-001"} --> ([spec archivada](archive/specs/AGM-SPEC-001-001-001-approve-inventory.md))\n`, 'utf8');

  const audit = run(cwd, 'setup', 'audit', '--json');
  assert.notEqual(audit.status, 0);
  const auditJson = JSON.parse(audit.stdout);
  assert.equal(auditJson.schema, 'agamenon.audit.v1');
  assert.match(auditJson.nextActions.join(' '), /setup migrate --legacy --apply/u);

  const dryRun = run(cwd, 'setup', 'migrate', '--legacy', '--json');
  assert.equal(dryRun.status, 0, dryRun.stderr);
  assert.equal(JSON.parse(dryRun.stdout).apply, false);
  assert.ok(fs.existsSync(legacyResearch));

  const applied = run(cwd, 'setup', 'migrate', '--legacy', '--apply', '--json');
  assert.equal(applied.status, 0, applied.stderr);
  assert.ok(fs.existsSync(path.join(docs, '001-investigacion-inventory.md')));
  assert.ok(fs.existsSync(path.join(docs, '001-001-plan-vps-migration.md')));
  assert.ok(fs.existsSync(path.join(docs, '01-roadmap-maestro.md')));
  assert.ok(fs.existsSync(path.join(docs, 'archive', '001-001-001-spec-approve-inventory.md')));
  assert.equal(fs.existsSync(path.join(docs, 'research')), false);
  assert.equal(fs.existsSync(path.join(docs, 'plans')), false);
  assert.equal(fs.existsSync(path.join(docs, 'archive', 'specs')), false);

  const doctor = run(cwd, 'doctor', '--json');
  assert.equal(doctor.status, 0, doctor.stderr);
  assert.equal(JSON.parse(doctor.stdout).ok, true);
});

test('FULL crea planes concretos y validate comprueba Investigación→Plan→Spec', () => {
  const cwd = workspace();
  const init = run(cwd, 'init', '--full');
  assert.equal(init.status, 0, init.stderr);
  const docs = path.join(cwd, 'docs', 'agamenon');
  assert.ok(fs.existsSync(path.join(docs, '001-001-plan-auth.md')));
  assert.ok(fs.existsSync(path.join(docs, '001-002-plan-status.md')));
  const validation = run(cwd, 'plan', 'validate', '--json');
  assert.equal(validation.status, 0, validation.stderr);
  assert.equal(JSON.parse(validation.stdout).ok, true);
});

test('plan apply emite un paquete determinista y actualiza el estado del plan', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--full').status, 0);
  const next = run(cwd, 'next', '--id', '001-001-001', '--owner', 'agent-a');
  assert.equal(next.status, 0, next.stderr);
  const plan = fs.readFileSync(path.join(cwd, 'docs', 'agamenon', '001-001-plan-auth.md'), 'utf8');
  assert.match(plan, /"status":"active"/);
  assert.match(plan, /"currentSpec":"001-001-001"/);

  const applied = run(cwd, 'plan', 'apply', '--id', '001-001-001', '--owner', 'agent-a', '--json');
  assert.equal(applied.status, 0, applied.stderr);
  const packet = JSON.parse(applied.stdout);
  assert.equal(packet.action, 'APPLY');
  assert.equal(packet.feature.plan, '001-001');
  assert.equal(packet.feature.investigation, '001');
  assert.match(packet.spec.content, /001-001-001 -/);
  assert.match(packet.plan.content, /Plan 001-001/);
});

test('doctor detecta deriva cuando falta el plan referenciado', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--full').status, 0);
  fs.unlinkSync(path.join(cwd, 'docs', 'agamenon', '001-001-plan-auth.md'));
  const result = run(cwd, 'doctor', '--json');
  assert.notEqual(result.status, 0);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, false);
  assert.match(report.checks.find((check) => check.check === 'Linaje Investigación→Plan→Spec').detail, /plan inexistente/);
});

test('doctor detecta un plan que no fue actualizado por el flujo CLI', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--full').status, 0);
  const planPath = path.join(cwd, 'docs', 'agamenon', '001-001-plan-auth.md');
  const stale = fs.readFileSync(planPath, 'utf8').replace(/<!-- AGAMENON:PLAN:STATUS [^>]+ -->/u, '<!-- AGAMENON:PLAN:STATUS {"status":"done","currentSpec":null,"completed":2,"total":2} -->');
  fs.writeFileSync(planPath, stale, 'utf8');
  const result = run(cwd, 'doctor', '--json');
  assert.notEqual(result.status, 0);
  assert.match(JSON.parse(result.stdout).checks.find((check) => check.check === 'Linaje Investigación→Plan→Spec').detail, /estado desactualizado/);
});
