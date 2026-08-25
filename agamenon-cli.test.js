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
    assert.match(current, /Agamenon v4\.6 — required router/u);
    assert.match(current, /agamenon\.result\.v1/u);
    assert.match(current, /Master Roadmap is marked done/u);
    assert.match(current, /plan checkpoint --id <feature>/u);
    assert.match(current, /## Stack/u);
    assert.match(current, /Reglas y herramientas obligatorias/u);
    assert.match(current, /### Context policy/u);
    assert.match(current, /\.agamenon\/context-map\.json/u);
  }
  assert.match(snapshot.get('GEMINI.md'), /Regla existente/);
  assert.doesNotMatch(snapshot.get('GEMINI.md'), /regla vieja/);
  assert.ok(fs.readdirSync(cwd).includes('GEMINI.md'));
  assert.equal(fs.readdirSync(cwd).includes('gemini.md'), false);
  assert.equal(fs.existsSync(path.join(cwd, 'docs', 'agamenon', '01-roadmap-maestro.md')), false);
  assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, '.agamenon', 'context-policy.json'), 'utf8')).schema, 'agamenon.context-policy.v1');
  const contextMap = JSON.parse(fs.readFileSync(path.join(cwd, '.agamenon', 'context-map.json'), 'utf8'));
  assert.equal(contextMap.schema, 'agamenon.context-map.v1');
  assert.equal(contextMap.rootAgent, 'AGENTS.md');
});

test('setup context audita y aplica la parte mecánica sin ocultar ambigüedad', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--no-graph').status, 0);
  const audit = run(cwd, 'setup', 'context', 'audit', '--json');
  assert.equal(audit.status, 0, audit.stderr);
  const auditJson = JSON.parse(audit.stdout);
  assert.equal(auditJson.schema, 'agamenon.context-audit.v1');
  assert.ok(Array.isArray(auditJson.actions));
  assert.equal(auditJson.errors.length, 0);

  fs.appendFileSync(path.join(cwd, 'AGENTS.md'), '\n## Reglas del negocio\nSiempre aplicar la política fiscal particular.\n', 'utf8');
  const changed = run(cwd, 'setup', 'context', 'apply', '--json');
  assert.equal(changed.status, 0, changed.stderr);
  const applied = JSON.parse(changed.stdout);
  assert.equal(applied.audit.ok, true);
  assert.ok(applied.audit.actions.some((action) => action.action === 'MOVE_OR_LINK' || action.action === 'DECLARE_CANONICAL_SOURCE' || action.action === 'REVIEW_RULE_OWNER'));
  assert.match(fs.readFileSync(path.join(cwd, 'AGENTS.md'), 'utf8'), /Reglas del negocio/u);
});

test('setup init reporta la auditoría final después de instalar los agentes', () => {
  const cwd = workspace();
  const result = run(cwd, 'setup', 'init', '--no-graph', '--no-tools', '--no-graphify', '--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.contextAudit.ok, true);
  assert.equal(report.agents.length, 3);
  assert.ok(report.agents.every((agent) => agent.ok && agent.context));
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
  const receiptPath = path.join(cwd, 'docs', 'agamenon', 'logs', 'test-receipt-latest.json');
  const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
  assert.equal(receipt.schema, 'agamenon.test-receipt.v1');
  assert.equal(receipt.status, 'PASS');
  assert.match(receipt.diffHash, /^[a-f0-9]{64}$/u);
});

test('test diagnose y test design convierten brechas de confianza en una matriz validada', () => {
  const cwd = workspace();
  fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({ scripts: { test: 'node -e "process.exit(0)"' } }, null, 2), 'utf8');
  fs.mkdirSync(path.join(cwd, 'tests'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'tests', 'flow.test.js'), 'module.exports = true;\n', 'utf8');
  assert.equal(run(cwd, 'init', '--no-graph', '--no-tools', '--no-graphify').status, 0);

  const before = run(cwd, 'test', 'diagnose', '--json-out');
  assert.notEqual(before.status, 0);
  const beforeEnvelope = JSON.parse(before.stdout);
  assert.equal(beforeEnvelope.schema, 'agamenon.result.v1');
  assert.equal(beforeEnvelope.status, 'BLOCKED');
  assert.match(JSON.stringify(beforeEnvelope.metadata.diagnosis.gaps), /diseño de pruebas/u);

  const design = {
    title: 'Flujo de guardas',
    objective: 'Demostrar que un cambio se puede autorizar y cerrar con evidencia fresca.',
    route: 'FULL',
    businessOutcomes: [{ id: 'BO-TEST', actor: 'agente', outcome: 'Puede cerrar un cambio válido.', acceptance: 'El cierre pasa sólo con pruebas y alcance verificados.' }],
    cases: [
      { id: 'UNIT-01', level: 'unit', objective: 'Validar una regla local.', expected: 'La regla devuelve la decisión correcta.', automation: 'tests/flow.test.js' },
      { id: 'INT-01', level: 'integration', objective: 'Validar persistencia de la evidencia.', expected: 'El recibo se conserva y coincide con el diff.', automation: 'tests/flow.test.js' },
      { id: 'BIZ-01', level: 'business', businessOutcome: 'BO-TEST', objective: 'Cerrar un cambio válido.', expected: 'La persona responsable recibe PASS.', automation: 'tests/flow.test.js' },
      { id: 'BIZ-02', level: 'business', businessOutcome: 'BO-TEST', objective: 'Intentar cerrar con evidencia vieja.', expected: 'El cierre queda bloqueado.', automation: 'tests/flow.test.js' }
    ]
  };
  const designed = run(cwd, 'test', 'design', '--json', JSON.stringify(design), '--json-out');
  assert.equal(designed.status, 0, designed.stderr);
  assert.equal(JSON.parse(designed.stdout).status, 'PASS');
  assert.ok(fs.existsSync(path.join(cwd, 'docs', 'agamenon', 'test-design.json')));

  const after = run(cwd, 'test', 'diagnose', '--json-out');
  assert.equal(after.status, 0, after.stderr);
  assert.equal(JSON.parse(after.stdout).status, 'PASS');
});

test('guard stop y release check bloquean un recibo obsoleto', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--no-graph').status, 0);
  fs.mkdirSync(path.join(cwd, 'src'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'src', 'example.js'), 'module.exports = 1;\n', 'utf8');
  assert.equal(run(cwd, 'test', 'run', '--cmd', 'node -e "process.exit(0)"', '--profile', 'fast').status, 0);

  const allowed = run(cwd, 'guard', 'stop');
  assert.equal(allowed.status, 0, allowed.stderr);
  assert.equal(JSON.parse(allowed.stdout).decision, 'ALLOW');

  fs.appendFileSync(path.join(cwd, 'src', 'example.js'), 'module.exports = 2;\n');
  const blocked = run(cwd, 'guard', 'stop');
  assert.notEqual(blocked.status, 0);
  assert.match(JSON.parse(blocked.stdout).reason, /obsoleto|diff actual/u);

  const release = run(cwd, 'release', 'check', '--json-out');
  assert.notEqual(release.status, 0);
  const releaseEnvelope = JSON.parse(release.stdout);
  assert.equal(releaseEnvelope.status, 'BLOCKED');
  assert.match(JSON.stringify(releaseEnvelope.metadata), /fresh-test-receipt/u);

  assert.equal(run(cwd, 'test', 'run', '--cmd', 'node -e "process.exit(0)"', '--profile', 'fast').status, 0);
  const released = run(cwd, 'release', 'check', '--json-out');
  assert.equal(released.status, 0, released.stderr);
  assert.equal(JSON.parse(released.stdout).status, 'PASS');
});

test('test plan selecciona balanced o full según el diff y test run lo ejecuta', () => {
  const cwd = workspace();
  fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({
    scripts: {
      test: 'node -e "process.exit(0)"',
      eval: 'node -e "process.exit(0)"',
      'package:check': 'node -e "process.exit(0)"'
    }
  }, null, 2), 'utf8');
  assert.equal(run(cwd, 'init', '--no-graph', '--no-tools', '--no-graphify').status, 0);
  fs.mkdirSync(path.join(cwd, 'src'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'src', 'example.js'), 'module.exports = 1;\n', 'utf8');
  assert.equal(spawnSync('git', ['init'], { cwd, encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['config', 'user.email', 'agamenon@example.invalid'], { cwd, encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['config', 'user.name', 'Agamenon Test'], { cwd, encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['add', '.'], { cwd, encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['commit', '-m', 'baseline'], { cwd, encoding: 'utf8' }).status, 0);

  fs.appendFileSync(path.join(cwd, 'src', 'example.js'), 'module.exports = 2;\n');
  const balanced = run(cwd, 'test', 'plan', '--json-out');
  assert.equal(balanced.status, 0, balanced.stderr);
  assert.equal(JSON.parse(balanced.stdout).metadata.plan.profile, 'balanced');

  fs.appendFileSync(path.join(cwd, 'package.json'), '\n');
  const full = run(cwd, 'test', 'plan', '--json-out');
  assert.equal(full.status, 0, full.stderr);
  assert.equal(JSON.parse(full.stdout).metadata.plan.profile, 'full');

  const executed = run(cwd, 'test', 'run', '--json-out');
  assert.equal(executed.status, 0, executed.stderr);
  const envelope = JSON.parse(executed.stdout);
  assert.equal(envelope.status, 'PASS');
  assert.equal(envelope.metadata.commands.length, 3);
});

test('el cierre bloquea una spec activa y exige archivarla antes de continuar', () => {
  const cwd = workspace();
  fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({ scripts: { test: 'node -e "process.exit(0)"' } }, null, 2), 'utf8');
  assert.equal(run(cwd, 'init', '--full', '--no-graph', '--no-tools', '--no-graphify').status, 0);
  assert.equal(run(cwd, 'plan', 'configure', '--mode', 'soft', '--boundary', 'spec', '--owner', 'agent-a').status, 0);
  assert.equal(run(cwd, 'next', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  const memory = run(cwd, 'memory', 'set', '--loop', 'auth', '--owner', 'agent-a', '--goal', 'Cerrar auth', '--next', '001-001-002', '--verify', 'npm test');
  assert.equal(memory.status, 0, memory.stderr);

  const blocked = run(cwd, 'guard', 'stop');
  assert.notEqual(blocked.status, 0);
  assert.match(JSON.parse(blocked.stdout).reason, /spec|plan/u);

  const filename = fs.readdirSync(path.join(cwd, 'docs', 'agamenon')).find((name) => name.startsWith('001-001-001-spec-'));
  assert.ok(filename);
  assert.equal(run(cwd, 'archive', filename, '--owner', 'agent-a').status, 0);
  assert.equal(run(cwd, 'test', 'run', '--profile', 'fast').status, 0);
  const missingCheckpoint = run(cwd, 'guard', 'stop');
  assert.notEqual(missingCheckpoint.status, 0);
  assert.match(JSON.parse(missingCheckpoint.stdout).reason, /spec|plan/u);
  const checkpoint = run(cwd, 'plan', 'checkpoint', '--id', '001-001-001');
  assert.equal(checkpoint.status, 0, checkpoint.stderr);
  const allowed = run(cwd, 'guard', 'stop');
  assert.equal(allowed.status, 0, allowed.stderr);
  assert.equal(JSON.parse(allowed.stdout).decision, 'ALLOW');
});

test('los tests automáticos respetan allowlist y límite de ejecución', () => {
  const cwd = workspace();
  fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({
    scripts: { test: 'node -e "setTimeout(() => {}, 5000)"' }
  }, null, 2), 'utf8');
  assert.equal(run(cwd, 'init', '--no-graph', '--no-tools', '--no-graphify').status, 0);
  const policyPath = path.join(cwd, '.agamenon', 'enforcement-policy.json');
  const policy = JSON.parse(fs.readFileSync(policyPath, 'utf8'));
  policy.tests.limits.timeoutMs = 1000;
  fs.writeFileSync(policyPath, `${JSON.stringify(policy, null, 2)}\n`, 'utf8');
  const timedOut = run(cwd, 'test', 'run', '--profile', 'fast');
  assert.notEqual(timedOut.status, 0);
  assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, 'docs', 'agamenon', 'logs', 'test-receipt-latest.json'), 'utf8')).status, 'BLOCKED');

  policy.tests.allowedCommands = [];
  fs.writeFileSync(policyPath, `${JSON.stringify(policy, null, 2)}\n`, 'utf8');
  const rejected = run(cwd, 'test', 'plan', '--profile', 'fast');
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /allowlist/u);
});

test('release check bloquea package:check aunque el test principal pase', () => {
  const cwd = workspace();
  fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({
    scripts: {
      test: 'node -e "process.exit(0)"',
      'package:check': 'node -e "process.exit(1)"'
    }
  }, null, 2), 'utf8');
  assert.equal(run(cwd, 'init', '--no-graph', '--no-tools', '--no-graphify').status, 0);
  assert.equal(run(cwd, 'test', 'run', '--profile', 'fast').status, 0);
  const release = run(cwd, 'release', 'check', '--json-out');
  assert.notEqual(release.status, 0);
  const envelope = JSON.parse(release.stdout);
  assert.equal(envelope.status, 'BLOCKED');
  assert.match(JSON.stringify(envelope.metadata), /package-check/u);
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

test('init instala y doctor valida el enforcement kernel', () => {
  const cwd = workspace();
  fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({ scripts: { test: 'node --test' } }), 'utf8');
  assert.equal(run(cwd, 'init', '--no-graph').status, 0);
  const policyPath = path.join(cwd, '.agamenon', 'enforcement-policy.json');
  assert.equal(JSON.parse(fs.readFileSync(policyPath, 'utf8')).schema, 'agamenon.enforcement.v1');
  const result = run(cwd, 'doctor', 'enforcement', '--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.schema, 'agamenon.enforcement-audit.v1');
  assert.equal(report.ok, true);
  assert.equal(report.policy.mode, 'block');
});

test('doctor enforcement falla ante una política inválida', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--no-graph').status, 0);
  const policyPath = path.join(cwd, '.agamenon', 'enforcement-policy.json');
  const policy = JSON.parse(fs.readFileSync(policyPath, 'utf8'));
  policy.mode = 'invalid';
  fs.writeFileSync(policyPath, `${JSON.stringify(policy)}\n`, 'utf8');
  const result = run(cwd, 'doctor', 'enforcement', '--json');
  assert.notEqual(result.status, 0);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, false);
  assert.match(report.errors.join(' '), /mode/u);
});
