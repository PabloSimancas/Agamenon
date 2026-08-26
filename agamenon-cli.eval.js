'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const test = require('node:test');
const guard = require('./guard');

const cli = path.join(__dirname, 'agamenon-cli.js');

function workspace() {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'agamenon-eval-'));
  const init = run(cwd, 'init', '--full');
  assert.equal(init.status, 0, init.stderr);
  return cwd;
}

function run(cwd, ...args) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, AGAMENON_TEST_MODE: '1' }
  });
}

function runAsync(cwd, ...args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [cli, ...args], { cwd, env: { ...process.env, AGAMENON_TEST_MODE: '1' } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

function roadmapPath(cwd) {
  return path.join(cwd, 'docs', 'agamenon', '01-roadmap-maestro.md');
}

function roadmap(cwd) {
  return fs.readFileSync(roadmapPath(cwd), 'utf8');
}

function activeSpecs(cwd) {
  return fs.readdirSync(path.join(cwd, 'docs', 'agamenon')).filter((name) => /-spec-.*\.md$/.test(name));
}

test('EVAL-01: next ambiguo falla cerrado y no muta el plan', () => {
  const cwd = workspace();
  const before = roadmap(cwd);
  const result = run(cwd, 'next', '--owner', 'agent-a');
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Selección ambigua/);
  assert.equal(roadmap(cwd), before);
  assert.deepEqual(activeSpecs(cwd), []);
});

test('EVAL-02: --id selecciona una spec independiente aunque no sea la primera', () => {
  const cwd = workspace();
  const result = run(cwd, 'next', '--id', '001-002-001', '--owner', 'agent-status');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /001-002-001/);
  assert.match(roadmap(cwd), /\[~\].*001-002-001.*"owner":"agent-status"/);
  assert.match(roadmap(cwd), /\[ \].*001-001-001/);
});

test('EVAL-03: las dependencias bloquean una spec hasta completar su predecesora', () => {
  const cwd = workspace();
  const blocked = run(cwd, 'next', '--id', '001-001-002', '--owner', 'agent-auth');
  assert.notEqual(blocked.status, 0);
  assert.match(blocked.stderr, /Dependencias pendientes/);

  const first = run(cwd, 'next', '--id', '001-001-001', '--owner', 'agent-auth');
  assert.equal(first.status, 0, first.stderr);
  const filename = activeSpecs(cwd).find((name) => name.startsWith('001-001-001-'));
  assert.ok(filename);
  const archived = run(cwd, 'archive', filename, '--owner', 'agent-auth');
  assert.equal(archived.status, 0, archived.stderr);

  const second = run(cwd, 'next', '--id', '001-001-002', '--owner', 'agent-auth');
  assert.equal(second.status, 0, second.stderr);
});

test('EVAL-04: un owner no puede mantener dos claims', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'claim', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  const second = run(cwd, 'claim', '--id', '001-002-001', '--owner', 'agent-a');
  assert.notEqual(second.status, 0);
  assert.match(second.stderr, /WIP del owner/);
});

test('EVAL-05: un loop secuencial impide dos owners concurrentes', () => {
  const cwd = workspace();
  const file = roadmapPath(cwd);
  fs.writeFileSync(
    file,
    roadmap(cwd).replace(
      '"deps":["001-001-001"]',
      '"deps":[]'
    ),
    'utf8'
  );
  assert.equal(run(cwd, 'claim', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  const second = run(cwd, 'claim', '--id', '001-001-002', '--owner', 'agent-b');
  assert.notEqual(second.status, 0);
  assert.match(second.stderr, /Loop auth ocupado/);
});

test('EVAL-06: parallel=true admite distintos owners, pero mantiene WIP por owner', () => {
  const cwd = workspace();
  const file = roadmapPath(cwd);
  fs.writeFileSync(
    file,
    roadmap(cwd)
      .replace('id="auth" parallel="false"', 'id="auth" parallel="true"')
      .replace('"deps":["001-001-001"]', '"deps":[]'),
    'utf8'
  );
  assert.equal(run(cwd, 'claim', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  assert.equal(run(cwd, 'claim', '--id', '001-001-002', '--owner', 'agent-b').status, 0);
  const doctor = run(cwd, 'doctor', '--json');
  assert.equal(doctor.status, 0, doctor.stderr);
  assert.equal(JSON.parse(doctor.stdout).ok, true);
});

test('EVAL-07: memoria por loop reemplaza sin contaminar memoria global', () => {
  const cwd = workspace();
  const globalBefore = run(cwd, 'memory', 'show').stdout;
  const first = run(
    cwd,
    'memory', 'set', '--loop', 'auth',
    '--goal', 'Emitir tokens',
    '--produced', 'Access token implementado'
  );
  assert.equal(first.status, 0, first.stderr);
  const snapshot = roadmap(cwd);
  const repeated = run(
    cwd,
    'memory', 'set', '--loop', 'auth',
    '--goal', 'Emitir tokens',
    '--produced', 'Access token implementado'
  );
  assert.equal(repeated.status, 0, repeated.stderr);
  assert.match(repeated.stdout, /sin cambios/i);
  assert.equal(roadmap(cwd), snapshot);
  assert.equal(run(cwd, 'memory', 'show').stdout, globalBefore);
  assert.match(run(cwd, 'memory', 'show', '--loop', 'auth').stdout, /Access token implementado/);
});

test('EVAL-08: un lock activo evita una actualización concurrente', () => {
  const cwd = workspace();
  const lock = path.join(cwd, 'docs', 'agamenon', '.agamenon.lock');
  fs.writeFileSync(lock, '{"pid":999}', 'utf8');
  const before = roadmap(cwd);
  const result = run(cwd, 'claim', '--id', '001-001-001', '--owner', 'agent-a');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ocupado por otro proceso/);
  assert.equal(roadmap(cwd), before);
});

test('EVAL-09: --auto respeta prioridad explícita', () => {
  const cwd = workspace();
  const result = run(cwd, 'next', '--auto', '--owner', 'agent-auto');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /001-001-001/);
});

test('EVAL-10: archive rechaza un owner distinto al claim', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'next', '--id', '001-002-001', '--owner', 'agent-a').status, 0);
  const filename = activeSpecs(cwd).find((name) => name.startsWith('001-002-001-'));
  const wrong = run(cwd, 'archive', filename, '--owner', 'agent-b');
  assert.notEqual(wrong.status, 0);
  assert.match(wrong.stderr, /pertenece a agent-a/);
  assert.ok(fs.existsSync(path.join(cwd, 'docs', 'agamenon', filename)));
});

test('EVAL-11: un loop paralelo actualiza memoria sólo en barrera sin claims', () => {
  const cwd = workspace();
  const file = roadmapPath(cwd);
  fs.writeFileSync(
    file,
    roadmap(cwd)
      .replace('id="auth" parallel="false"', 'id="auth" parallel="true"')
      .replace('"deps":["001-001-001"]', '"deps":[]'),
    'utf8'
  );
  assert.equal(run(cwd, 'claim', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  assert.equal(run(cwd, 'claim', '--id', '001-001-002', '--owner', 'agent-b').status, 0);
  const blocked = run(cwd, 'memory', 'set', '--loop', 'auth', '--goal', 'Estado parcial');
  assert.notEqual(blocked.status, 0);
  assert.match(blocked.stderr, /barrera/);
  assert.equal(run(cwd, 'release', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  assert.equal(run(cwd, 'release', '--id', '001-001-002', '--owner', 'agent-b').status, 0);
  const synchronized = run(cwd, 'memory', 'set', '--loop', 'auth', '--goal', 'Wave completada');
  assert.equal(synchronized.status, 0, synchronized.stderr);
});

test('EVAL-12: doctor acepta una spec activa correctamente reclamada', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'next', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  const doctor = run(cwd, 'doctor', '--json');
  assert.equal(doctor.status, 0, doctor.stderr);
  assert.equal(JSON.parse(doctor.stdout).ok, true);
});

test('EVAL-13: release no abandona una spec activa', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'next', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  const release = run(cwd, 'release', '--id', '001-001-001', '--owner', 'agent-a');
  assert.notEqual(release.status, 0);
  assert.match(release.stderr, /archívala antes/);
  assert.match(roadmap(cwd), /\[~\].*001-001-001.*"owner":"agent-a"/);
});

test('EVAL-14: un lock obsoleto se recupera sin intervención', () => {
  const cwd = workspace();
  const lock = path.join(cwd, 'docs', 'agamenon', '.agamenon.lock');
  fs.writeFileSync(lock, '{"pid":999}', 'utf8');
  const old = new Date(Date.now() - 60000);
  fs.utimesSync(lock, old, old);
  const claim = run(cwd, 'claim', '--id', '001-001-001', '--owner', 'agent-a');
  assert.equal(claim.status, 0, claim.stderr);
  assert.equal(fs.existsSync(lock), false);
});

test('EVAL-15: doctor detecta IDs duplicados', () => {
  const cwd = workspace();
  fs.appendFileSync(
    roadmapPath(cwd),
    '\n- [ ] **Feature 001-001-001:** Duplicada <!-- AGAMENON:ITEM {"loop":null,"priority":1,"deps":[],"owner":null} -->\n',
    'utf8'
  );
  const doctor = run(cwd, 'doctor', '--json');
  assert.notEqual(doctor.status, 0);
  const report = JSON.parse(doctor.stdout);
  assert.equal(report.ok, false);
  assert.equal(report.checks.find((check) => check.check === 'Esquema').ok, false);
});

test('EVAL-16: sólo el owner del loop secuencial actualiza su memoria durante WIP', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'claim', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  const intruder = run(cwd, 'memory', 'set', '--loop', 'auth', '--owner', 'agent-b', '--goal', 'Intrusión');
  assert.notEqual(intruder.status, 0);
  assert.match(intruder.stderr, /pertenece temporalmente a agent-a/);
  const owner = run(cwd, 'memory', 'set', '--loop', 'auth', '--owner', 'agent-a', '--goal', 'Estado válido');
  assert.equal(owner.status, 0, owner.stderr);
});

test('EVAL-17: dos procesos simultáneos no pueden reclamar la misma spec', async () => {
  const cwd = workspace();
  const results = await Promise.all([
    runAsync(cwd, 'claim', '--id', '001-001-001', '--owner', 'agent-a'),
    runAsync(cwd, 'claim', '--id', '001-001-001', '--owner', 'agent-b')
  ]);
  assert.equal(results.filter((result) => result.status === 0).length, 1);
  assert.equal(results.filter((result) => result.status !== 0).length, 1);
  const plan = roadmap(cwd);
  const owners = ['agent-a', 'agent-b'].filter((owner) => plan.includes(`"owner":"${owner}"`));
  assert.equal(owners.length, 1);
});

test('EVAL-18: doctor detecta loops duplicados o mal delimitados', () => {
  const cwd = workspace();
  const file = roadmapPath(cwd);
  fs.appendFileSync(
    file,
    '\n<!-- AGAMENON:LOOP:START id="auth" parallel="false" -->\n',
    'utf8'
  );
  const doctor = run(cwd, 'doctor', '--json');
  assert.notEqual(doctor.status, 0);
  const report = JSON.parse(doctor.stdout);
  assert.equal(report.checks.find((check) => check.check === 'Esquema').ok, false);
});

test('EVAL-19: plan configure es idempotente y persiste hard/spec', () => {
  const cwd = workspace();
  const first = run(cwd, 'plan', 'configure', '--mode', 'hard', '--boundary', 'spec', '--owner', 'runner-a');
  assert.equal(first.status, 0, first.stderr);
  const snapshot = roadmap(cwd);
  const second = run(cwd, 'plan', 'configure', '--mode', 'hard', '--boundary', 'spec', '--owner', 'runner-a');
  assert.equal(second.status, 0, second.stderr);
  assert.equal(roadmap(cwd), snapshot);
  const status = run(cwd, 'plan', 'status', '--json');
  assert.equal(status.status, 0, status.stderr);
  assert.equal(JSON.parse(status.stdout).mode, 'hard');
});

test('EVAL-20: hard/spec exige clear y reanuda desde el Master Roadmap', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'plan', 'configure', '--mode', 'hard', '--boundary', 'spec', '--owner', 'runner-a').status, 0);
  assert.equal(run(cwd, 'plan', 'next').status, 0);
  assert.equal(run(
    cwd,
    'memory', 'set', '--loop', 'auth', '--owner', 'runner-a',
    '--next', '001-001-002', '--produced', 'Token emitido'
  ).status, 0);
  const filename = activeSpecs(cwd).find((name) => name.startsWith('001-001-001-'));
  assert.equal(run(cwd, 'archive', filename, '--owner', 'runner-a').status, 0);
  const checkpoint = run(cwd, 'plan', 'checkpoint', '--id', '001-001-001', '--json');
  assert.equal(checkpoint.status, 0, checkpoint.stderr);
  const transition = JSON.parse(checkpoint.stdout);
  assert.equal(transition.action, 'CLEAR_REQUIRED');
  assert.equal(transition.pointer.length <= 50, true);
  assert.equal(transition.pointer, 'NEXT auth/001-001-002');

  const resumed = run(cwd, 'plan', 'next');
  assert.equal(resumed.status, 0, resumed.stderr);
  assert.match(resumed.stdout, /001-001-002/);
});

test('EVAL-21: hard/loop continúa dentro del loop y para al cruzar unidad', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'plan', 'configure', '--mode', 'hard', '--boundary', 'loop', '--owner', 'runner-a').status, 0);
  assert.equal(run(cwd, 'plan', 'next').status, 0);
  assert.equal(run(cwd, 'memory', 'set', '--loop', 'auth', '--owner', 'runner-a', '--next', '001-001-002').status, 0);
  let filename = activeSpecs(cwd).find((name) => name.startsWith('001-001-001-'));
  assert.equal(run(cwd, 'archive', filename, '--owner', 'runner-a').status, 0);
  let checkpoint = run(cwd, 'plan', 'checkpoint', '--id', '001-001-001', '--json');
  assert.equal(JSON.parse(checkpoint.stdout).action, 'CONTINUE');

  assert.equal(run(cwd, 'plan', 'next').status, 0);
  filename = activeSpecs(cwd).find((name) => name.startsWith('001-001-002-'));
  assert.equal(run(cwd, 'archive', filename, '--owner', 'runner-a').status, 0);
  checkpoint = run(cwd, 'plan', 'checkpoint', '--id', '001-001-002', '--json');
  assert.equal(checkpoint.status, 0, checkpoint.stderr);
  assert.equal(JSON.parse(checkpoint.stdout).action, 'CLEAR_REQUIRED');
  assert.equal(JSON.parse(checkpoint.stdout).pointer, 'NEXT solo/001-002-001');
});

test('EVAL-22: soft/spec emite reset lógico, no afirma borrar contexto', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'plan', 'configure', '--mode', 'soft', '--boundary', 'spec', '--owner', 'runner-a').status, 0);
  assert.equal(run(cwd, 'plan', 'next').status, 0);
  assert.equal(run(cwd, 'memory', 'set', '--loop', 'auth', '--owner', 'runner-a', '--next', '001-001-002').status, 0);
  const filename = activeSpecs(cwd).find((name) => name.startsWith('001-001-001-'));
  assert.equal(run(cwd, 'archive', filename, '--owner', 'runner-a').status, 0);
  const checkpoint = run(cwd, 'plan', 'checkpoint', '--id', '001-001-001');
  assert.equal(checkpoint.status, 0, checkpoint.stderr);
  assert.match(checkpoint.stdout, /SOFT_RESET/);
  assert.match(checkpoint.stdout, /no afirmes borrar contexto/);
});

test('EVAL-23: soft/loop hace reset sólo al terminar el loop', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'plan', 'configure', '--mode', 'soft', '--boundary', 'loop', '--owner', 'runner-a').status, 0);
  assert.equal(run(cwd, 'plan', 'next').status, 0);
  assert.equal(run(cwd, 'memory', 'set', '--loop', 'auth', '--owner', 'runner-a', '--next', '001-001-002').status, 0);
  let filename = activeSpecs(cwd).find((name) => name.startsWith('001-001-001-'));
  assert.equal(run(cwd, 'archive', filename, '--owner', 'runner-a').status, 0);
  assert.equal(JSON.parse(run(cwd, 'plan', 'checkpoint', '--id', '001-001-001', '--json').stdout).action, 'CONTINUE');
  assert.equal(run(cwd, 'plan', 'next').status, 0);
  filename = activeSpecs(cwd).find((name) => name.startsWith('001-001-002-'));
  assert.equal(run(cwd, 'archive', filename, '--owner', 'runner-a').status, 0);
  assert.equal(JSON.parse(run(cwd, 'plan', 'checkpoint', '--id', '001-001-002', '--json').stdout).action, 'SOFT_RESET');
});

test('EVAL-24: plan next termina la unidad actual antes de una spec posterior más prioritaria', () => {
  const cwd = workspace();
  const file = roadmapPath(cwd);
  fs.writeFileSync(
    file,
    roadmap(cwd).replace(
      '{"loop":null,"priority":50',
      '{"loop":null,"priority":1'
    ),
    'utf8'
  );
  assert.equal(run(cwd, 'plan', 'configure', '--mode', 'soft', '--boundary', 'loop', '--owner', 'runner-a').status, 0);
  const next = run(cwd, 'plan', 'next');
  assert.equal(next.status, 0, next.stderr);
  assert.match(next.stdout, /001-001-001/);
});

test('EVAL-25: checkpoint bloquea una cápsula de loop desactualizada', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'plan', 'configure', '--mode', 'hard', '--boundary', 'spec', '--owner', 'runner-a').status, 0);
  assert.equal(run(cwd, 'plan', 'next').status, 0);
  const filename = activeSpecs(cwd).find((name) => name.startsWith('001-001-001-'));
  assert.equal(run(cwd, 'archive', filename, '--owner', 'runner-a').status, 0);
  const checkpoint = run(cwd, 'plan', 'checkpoint', '--id', '001-001-001');
  assert.notEqual(checkpoint.status, 0);
  assert.match(checkpoint.stderr, /Cápsula auth debe declarar/);
});

test('EVAL-26: el runner recorre plan completo y devuelve PLAN_COMPLETE', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'plan', 'configure', '--mode', 'soft', '--boundary', 'spec', '--owner', 'runner-a').status, 0);
  for (const id of ['001-001-001', '001-001-002', '001-002-001']) {
    const next = run(cwd, 'plan', 'next');
    assert.equal(next.status, 0, next.stderr);
    if (id === '001-001-001') {
      assert.equal(run(cwd, 'memory', 'set', '--loop', 'auth', '--owner', 'runner-a', '--next', '001-001-002').status, 0);
    }
    const filename = activeSpecs(cwd).find((name) => name.startsWith(`${id}-`));
    assert.ok(filename, id);
    assert.equal(run(cwd, 'archive', filename, '--owner', 'runner-a').status, 0);
    const checkpoint = run(cwd, 'plan', 'checkpoint', '--id', id, '--json');
    assert.equal(checkpoint.status, 0, checkpoint.stderr);
    if (id === '001-002-001') assert.equal(JSON.parse(checkpoint.stdout).action, 'PLAN_COMPLETE');
  }
});

test('EVAL-27: checkpoint rechaza una casilla marcada a mano sin artefacto archivado', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'plan', 'configure', '--mode', 'soft', '--boundary', 'spec', '--owner', 'runner-a').status, 0);
  const file = roadmapPath(cwd);
  fs.writeFileSync(file, roadmap(cwd).replace('- [ ] **Feature 001-001-001:', '- [x] **Feature 001-001-001:'), 'utf8');
  const checkpoint = run(cwd, 'plan', 'checkpoint', '--id', '001-001-001');
  assert.notEqual(checkpoint.status, 0);
  assert.match(checkpoint.stderr, /archivo enlazado y verificable/);
});

test('EVAL-28: guard pre-write permite DIRECT y bloquea NONE', () => {
  const cwd = workspace();
  const direct = run(cwd, 'guard', 'pre-write', '--json', JSON.stringify({
    event: 'pre-write',
    tool: 'Edit',
    route: 'DIRECT',
    paths: ['src/example.js']
  }));
  assert.equal(direct.status, 0, direct.stderr);
  assert.equal(JSON.parse(direct.stdout).decision, 'ALLOW');

  const none = run(cwd, 'guard', 'pre-write', '--json', JSON.stringify({
    event: 'pre-write',
    tool: 'Edit',
    route: 'NONE',
    paths: ['src/example.js']
  }));
  assert.notEqual(none.status, 0);
  assert.equal(JSON.parse(none.stdout).decision, 'BLOCK');
});

test('EVAL-39: guard permite rutas externas y ramas nuevas, pero conserva reset destructivo', () => {
  const cwd = workspace();
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'agamenon-cross-repo-'));
  const external = path.join(target, 'scripts', 'verify-paridad.mjs');
  const write = run(cwd, 'guard', 'pre-write', '--json', JSON.stringify({
    event: 'pre-write',
    tool: 'Edit',
    route: 'MICRO',
    featureId: '001-001-001',
    owner: 'agent-a',
    paths: [external]
  }));
  assert.equal(write.status, 0, write.stderr);
  const writePayload = JSON.parse(write.stdout);
  assert.equal(writePayload.decision, 'ALLOW');
  assert.equal(writePayload.metadata.crossRepository, true);

  const branch = guard.preCommand(cwd, {
    tool: 'bash',
    command: `git -C "${target}" switch -c fix/cross-repo`
  });
  assert.equal(branch.decision, 'ALLOW');

  const reset = guard.preCommand(cwd, {
    tool: 'bash',
    command: `git -C "${target}" reset --hard`
  });
  assert.equal(reset.decision, 'BLOCK');

  const hook = path.join(__dirname, 'agamenon-hook.js');
  const externalWrite = spawnSync(process.execPath, [hook], {
    cwd,
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'Edit',
      tool_input: { route: 'MICRO', path: external }
    }),
    encoding: 'utf8',
    env: { ...process.env, AGAMENON_TEST_MODE: '1' }
  });
  assert.equal(externalWrite.status, 0, externalWrite.stderr);
  assert.equal(externalWrite.stdout.trim(), '');

  const branchWrite = spawnSync(process.execPath, [hook], {
    cwd,
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'Bash',
      tool_input: { command: `git -C "${target}" switch -c fix/cross-repo` }
    }),
    encoding: 'utf8',
    env: { ...process.env, AGAMENON_TEST_MODE: '1' }
  });
  assert.equal(branchWrite.status, 0, branchWrite.stderr);
  assert.equal(branchWrite.stdout.trim(), '');
});

test('EVAL-29: guard pre-write exige claim, spec y fencing para MICRO', () => {
  const cwd = workspace();
  const payload = { event: 'pre-write', tool: 'Edit', route: 'MICRO', featureId: '001-001-001', owner: 'agent-a', paths: ['src/example.js'] };
  const missing = run(cwd, 'guard', 'pre-write', '--json', JSON.stringify(payload));
  assert.notEqual(missing.status, 0);
  assert.match(JSON.parse(missing.stdout).reason, /reclamada/u);

  assert.equal(run(cwd, 'next', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  const filename = activeSpecs(cwd).find((name) => name.startsWith('001-001-001-'));
  const specPath = path.join(cwd, 'docs', 'agamenon', filename);
  const spec = fs.readFileSync(specPath, 'utf8').replace('`ruta/al/archivo1.js`', '`src/example.js`');
  fs.writeFileSync(specPath, spec, 'utf8');

  const allowed = run(cwd, 'guard', 'pre-write', '--json', JSON.stringify(payload));
  assert.equal(allowed.status, 0, allowed.stderr);
  assert.equal(JSON.parse(allowed.stdout).decision, 'ALLOW');

  const outside = run(cwd, 'guard', 'pre-write', '--json', JSON.stringify({ ...payload, paths: ['src/outside.js'] }));
  assert.notEqual(outside.status, 0);
  assert.match(JSON.parse(outside.stdout).reason, /alcance/u);
});

test('EVAL-30: el adaptador deja pasar herramientas sin gate de comandos', () => {
  const cwd = workspace();
  const hook = path.join(__dirname, 'agamenon-hook.js');
  const allowed = spawnSync(process.execPath, [hook], {
    cwd,
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'apply_patch',
      tool_input: { command: '*** Begin Patch\n*** Update File: src/example.js\n@@\n+ok\n*** End Patch' }
    }),
    encoding: 'utf8',
    env: { ...process.env, AGAMENON_TEST_MODE: '1' }
  });
  assert.equal(allowed.status, 0, allowed.stderr);
  assert.equal(allowed.stdout.trim(), '');

  const unrestricted = spawnSync(process.execPath, [hook], {
    cwd,
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'Edit',
      tool_input: { route: 'NONE', file_path: 'src/example.js' }
    }),
    encoding: 'utf8',
    env: { ...process.env, AGAMENON_TEST_MODE: '1' }
  });
  assert.equal(unrestricted.status, 0, unrestricted.stderr);
  assert.equal(unrestricted.stdout.trim(), '');
});

test('EVAL-31: init fusiona el hook de Codex y es idempotente', () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'agamenon-init-hooks-'));
  fs.mkdirSync(path.join(cwd, '.codex'), { recursive: true });
  fs.writeFileSync(path.join(cwd, '.codex', 'hooks.json'), JSON.stringify({
    hooks: {
      PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'graphify hook-check' }] }]
    }
  }, null, 2), 'utf8');

  const first = run(cwd, 'init', '--no-graph');
  assert.equal(first.status, 0, first.stderr);
  const hookPath = path.join(cwd, '.codex', 'hooks.json');
  const installed = JSON.parse(fs.readFileSync(hookPath, 'utf8'));
  assert.ok(installed.hooks.PreToolUse.some((entry) => entry.matcher === 'Bash'));
  assert.equal(installed.hooks.PreToolUse.filter((entry) => entry.hooks.some((hook) => /agamenon-hook/u.test(hook.command))).length, 0);
  assert.equal((installed.hooks.PostToolUse || []).filter((entry) => entry.hooks.some((hook) => /agamenon-hook/u.test(hook.command))).length, 0);
  assert.equal(installed.hooks.Stop.filter((entry) => entry.hooks.some((hook) => /agamenon-hook/u.test(hook.command))).length, 1);
  assert.equal(installed.hooks.SubagentStop.filter((entry) => entry.hooks.some((hook) => /agamenon-hook/u.test(hook.command))).length, 1);
  assert.equal(JSON.parse(run(cwd, 'doctor', 'enforcement', '--json').stdout).adapters.codex.configured, true);
  const snapshot = fs.readFileSync(hookPath, 'utf8');

  const second = run(cwd, 'init', '--no-graph');
  assert.equal(second.status, 0, second.stderr);
  assert.equal(fs.readFileSync(hookPath, 'utf8'), snapshot);
});

test('EVAL-32: init fusiona el hook de Claude y es idempotente', () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'agamenon-init-claude-'));
  fs.mkdirSync(path.join(cwd, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(cwd, '.claude', 'settings.json'), JSON.stringify({
    permissions: { allow: ['Bash(npm test)'] },
    hooks: {
      SessionStart: [{ matcher: '', hooks: [{ type: 'command', command: 'echo existing' }] }],
      PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'graphify hook-check' }] }]
    }
  }, null, 2), 'utf8');

  const first = run(cwd, 'init', '--no-graph');
  assert.equal(first.status, 0, first.stderr);
  const settingsPath = path.join(cwd, '.claude', 'settings.json');
  const installed = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  assert.deepEqual(installed.permissions, { allow: ['Bash(npm test)'] });
  assert.ok(installed.hooks.SessionStart.some((entry) => entry.hooks[0].command === 'echo existing'));
  assert.ok(installed.hooks.PreToolUse.some((entry) => entry.matcher === 'Bash'));
  assert.equal(installed.hooks.PreToolUse.filter((entry) => entry.hooks.some((hook) => /agamenon-hook/u.test(hook.command))).length, 0);
  assert.equal((installed.hooks.PostToolUse || []).filter((entry) => entry.hooks.some((hook) => /agamenon-hook/u.test(hook.command))).length, 0);
  assert.equal(installed.hooks.Stop.filter((entry) => entry.hooks.some((hook) => /agamenon-hook/u.test(hook.command))).length, 1);
  assert.equal(installed.hooks.SubagentStop.filter((entry) => entry.hooks.some((hook) => /agamenon-hook/u.test(hook.command))).length, 1);
  const report = JSON.parse(run(cwd, 'doctor', 'enforcement', '--json').stdout);
  assert.equal(report.adapters.claude.configured, true);
  const snapshot = fs.readFileSync(settingsPath, 'utf8');

  const second = run(cwd, 'init', '--no-graph');
  assert.equal(second.status, 0, second.stderr);
  assert.equal(fs.readFileSync(settingsPath, 'utf8'), snapshot);
});

test('EVAL-33: guard stop y release check rechazan un PASS anterior al cambio', () => {
  const cwd = workspace();
  fs.mkdirSync(path.join(cwd, 'src'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'src', 'example.js'), 'module.exports = 1;\n', 'utf8');
  const tested = run(cwd, 'test', 'run', '--cmd', 'node -e "process.exit(0)"', '--profile', 'fast');
  assert.equal(tested.status, 0, tested.stderr);

  const fresh = run(cwd, 'guard', 'stop');
  assert.equal(fresh.status, 0, fresh.stderr);
  assert.equal(JSON.parse(fresh.stdout).decision, 'ALLOW');

  fs.appendFileSync(path.join(cwd, 'src', 'example.js'), 'module.exports = 2;\n');
  const stale = run(cwd, 'guard', 'stop');
  assert.notEqual(stale.status, 0);
  assert.match(JSON.parse(stale.stdout).reason, /recibo PASS fresco|obsoleto/u);

  const release = run(cwd, 'release', 'check', '--json-out');
  assert.notEqual(release.status, 0);
  assert.equal(JSON.parse(release.stdout).status, 'BLOCKED');
});

test('EVAL-34: sólo Stop valida output y el resto de eventos queda libre', () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'agamenon-runtime-hooks-'));
  fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify({
    scripts: { test: 'node -e "process.exit(0)"' }
  }, null, 2), 'utf8');
  const init = run(cwd, 'init', '--no-graph', '--no-tools', '--no-graphify');
  assert.equal(init.status, 0, init.stderr);
  const hook = path.join(__dirname, 'agamenon-hook.js');
  const invoke = (event, extra = {}) => spawnSync(process.execPath, [hook], {
    cwd,
    input: JSON.stringify({ hook_event_name: event, tool_name: 'Write', tool_input: { file_path: path.join(cwd, 'src', 'example.js') }, ...extra }),
    encoding: 'utf8',
    env: { ...process.env, AGAMENON_TEST_MODE: '1' }
  });

  const installedCodex = JSON.parse(fs.readFileSync(path.join(cwd, '.codex', 'hooks.json'), 'utf8'));
  const installedClaude = JSON.parse(fs.readFileSync(path.join(cwd, '.claude', 'settings.json'), 'utf8'));
  for (const config of [installedCodex, installedClaude]) {
    for (const event of ['SessionStart', 'PreToolUse', 'PostToolUse', 'PermissionRequest']) {
      assert.equal((config.hooks[event] || []).filter((entry) => entry.hooks?.some((hookEntry) => /agamenon-hook/u.test(hookEntry.command))).length, 0);
    }
    assert.equal(config.hooks.Stop.filter((entry) => entry.hooks.some((hookEntry) => /agamenon-hook/u.test(hookEntry.command))).length, 1);
    assert.equal(config.hooks.SubagentStop.filter((entry) => entry.hooks.some((hookEntry) => /agamenon-hook/u.test(hookEntry.command))).length, 1);
  }

  fs.mkdirSync(path.join(cwd, 'src'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'src', 'example.js'), 'module.exports = 1;\n', 'utf8');
  const unrestrictedStop = invoke('Stop');
  assert.equal(unrestrictedStop.status, 0, unrestrictedStop.stderr);
  assert.equal(unrestrictedStop.stdout.trim(), '');

  const postWrite = invoke('PostToolUse');
  assert.equal(postWrite.status, 0, postWrite.stderr);
  assert.equal(postWrite.stdout.trim(), '');

  const validMessage = [
    '**PASS — Continuar.**', '', '**Decisión:** La salida cumple el contrato.', '',
    '**Beneficios y riesgos**', '| Beneficios | Riesgos |', '|---|---|', '| Evidencia verificable | Riesgo controlado |', '',
    '**Siguiente acción:** Ejecutar la siguiente verificación.', '', 'Evidencia: runtime'
  ].join('\n');
  const validStop = invoke('Stop', { last_assistant_message: validMessage, session_id: 'runtime-session', turn_id: 'runtime-turn' });
  assert.equal(validStop.status, 0, validStop.stderr);
  assert.equal(validStop.stdout.trim(), '');

  fs.appendFileSync(path.join(cwd, 'src', 'example.js'), 'module.exports = 2;\n');
  assert.equal(invoke('PostToolUse').stdout.trim(), '');
  const stale = invoke('Stop', { last_assistant_message: validMessage, session_id: 'runtime-session-2', turn_id: 'runtime-turn-2' });
  assert.equal(stale.status, 0, stale.stderr);
  assert.equal(stale.stdout.trim(), '');
  const invalid = invoke('Stop', { last_assistant_message: 'Respuesta sin contrato.', session_id: 'runtime-session-3', turn_id: 'runtime-turn-3' });
  assert.equal(invalid.status, 0, invalid.stderr);
  assert.equal(JSON.parse(invalid.stdout).decision, 'block');
  assert.equal(invoke('Stop', { stop_hook_active: true, last_assistant_message: 'Respuesta sin contrato.' }).stdout.trim(), '');
});

test('EVAL-40: el fast-path deja pasar navegación y workflows locales sin escanear lecturas', () => {
  const cwd = workspace();

  const navigation = guard.preCommand(cwd, { tool: 'Bash', command: 'cd .' });
  assert.equal(navigation.decision, 'ALLOW');

  const read = guard.postWrite(cwd, { tool: 'Read', paths: ['src/example.js'] });
  assert.equal(read.decision, 'ALLOW');
  assert.equal(read.metadata.skipped, true);

  const testCommand = guard.postWrite(cwd, { tool: 'Bash', command: 'cd . && npm test' });
  assert.equal(testCommand.decision, 'ALLOW');
  assert.equal(testCommand.metadata.skipped, true);

  const install = guard.preCommand(cwd, { tool: 'Bash', command: 'cd . && npm install' });
  assert.equal(install.decision, 'ALLOW');
  assert.equal(install.metadata.localWorkflow, true);

  const globalInstall = guard.preCommand(cwd, { tool: 'Bash', command: 'npm install --global example-package' });
  assert.equal(globalInstall.decision, 'BLOCK');
  assert.match(globalInstall.reason, /rutas|aprobación/u);

  const destructive = guard.preCommand(cwd, { tool: 'Bash', command: 'npm install && git reset --hard' });
  assert.equal(destructive.decision, 'BLOCK');
  assert.match(destructive.reason, /destruir|reemplazar/u);

  const search = guard.preCommand(cwd, { tool: 'Bash', command: "rg -n 'git reset --hard' guard.js" });
  assert.equal(search.decision, 'ALLOW');

  const unquotedSearch = guard.preCommand(cwd, { tool: 'Bash', command: 'rg -n git reset --hard guard.js' });
  assert.equal(unquotedSearch.decision, 'ALLOW');

  const regexTest = guard.preCommand(cwd, { tool: 'Bash', command: 'node -e "const pattern = \'git reset --hard\'; console.log(pattern)"' });
  assert.equal(regexTest.decision, 'ALLOW');

  const scriptedWrite = guard.preCommand(cwd, { tool: 'Bash', command: "node -e \"require('fs').writeFileSync('memory.md', 'updated')\"" });
  assert.equal(scriptedWrite.decision, 'BLOCK');

  const chainedDestructive = guard.preCommand(cwd, { tool: 'Bash', command: 'rg -n git reset guard.js && git reset --hard' });
  assert.equal(chainedDestructive.decision, 'BLOCK');
});

test('EVAL-38: cambios generados por Graphify no invalidan el cierre en Claude ni Codex', () => {
  const cwd = workspace();
  const hook = path.join(__dirname, 'agamenon-hook.js');
  fs.mkdirSync(path.join(cwd, 'src'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'src', 'example.js'), 'module.exports = 1;\n', 'utf8');
  fs.mkdirSync(path.join(cwd, 'graphify-out', 'cache'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'graphify-out', 'graph.json'), '{"nodes":[],"edges":[]}\n', 'utf8');
  assert.equal(spawnSync('git', ['init'], { cwd, encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['config', 'user.email', 'agamenon@example.invalid'], { cwd, encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['config', 'user.name', 'Agamenon Test'], { cwd, encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['add', '.'], { cwd, encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['commit', '-m', 'baseline'], { cwd, encoding: 'utf8' }).status, 0);

  assert.equal(run(cwd, 'test', 'run', '--cmd', 'node -e "process.exit(0)"', '--profile', 'fast').status, 0);
  fs.writeFileSync(path.join(cwd, 'graphify-out', 'graph.json'), '{"nodes":["refreshed"],"edges":[]}\n', 'utf8');
  fs.writeFileSync(path.join(cwd, 'graphify-out', 'cache', 'stat-index.json'), '{"refreshed":true}\n', 'utf8');

  const invoke = (runtime) => spawnSync(process.execPath, [hook], {
    cwd,
    input: JSON.stringify({ hook_event_name: 'Stop', runtime }),
    encoding: 'utf8',
    env: { ...process.env, AGAMENON_TEST_MODE: '1' }
  });
  for (const runtime of ['claude', 'codex']) {
    const stopped = invoke(runtime);
    assert.equal(stopped.status, 0, stopped.stderr);
    assert.equal(stopped.stdout.trim(), '', `${runtime} invalidó el recibo por cambios de Graphify`);
  }
});

test('EVAL-35: terminal, permisos, sesión y subagentes quedan dentro del circuito', () => {
  const cwd = workspace();
  const hook = path.join(__dirname, 'agamenon-hook.js');
  const invoke = (event, toolInput = {}, extra = {}) => spawnSync(process.execPath, [hook], {
    cwd,
    input: JSON.stringify({ hook_event_name: event, tool_name: 'Bash', tool_input: toolInput, ...extra }),
    encoding: 'utf8',
    env: { ...process.env, AGAMENON_TEST_MODE: '1' }
  });
  const codex = JSON.parse(fs.readFileSync(path.join(cwd, '.codex', 'hooks.json'), 'utf8'));
  const claude = JSON.parse(fs.readFileSync(path.join(cwd, '.claude', 'settings.json'), 'utf8'));
  for (const config of [codex, claude]) {
    for (const event of ['SessionStart', 'PreToolUse', 'PostToolUse', 'PermissionRequest']) {
      assert.equal((config.hooks[event] || []).some((entry) => entry.hooks?.some((item) => /agamenon-hook/u.test(item.command))), false, `${event} no debe bloquear`);
    }
    for (const event of ['Stop', 'SubagentStop']) {
      assert.ok(config.hooks[event].some((entry) => entry.hooks.some((item) => /agamenon-hook/u.test(item.command))), `${event} no instalado`);
    }
  }

  const safe = invoke('PreToolUse', { command: 'npm test' });
  assert.equal(safe.status, 0, safe.stderr);
  assert.equal(safe.stdout.trim(), '');

  const mutating = invoke('PreToolUse', { command: 'Set-Content src/example.js "x"' });
  assert.equal(mutating.status, 0, mutating.stderr);
  assert.equal(mutating.stdout.trim(), '');

  const dangerous = invoke('PreToolUse', { command: 'git restore src/example.js', paths: ['src/example.js'] });
  assert.equal(dangerous.status, 0, dangerous.stderr);
  assert.equal(dangerous.stdout.trim(), '');

  const external = invoke('PermissionRequest', { command: 'git push origin main' });
  assert.equal(external.status, 0, external.stderr);
  assert.equal(external.stdout.trim(), '');

  assert.equal(invoke('SessionStart').stdout.trim(), '');
  assert.equal(invoke('SubagentStop').stdout.trim(), '');
});

test('EVAL-36: el cierre final detecta un archivo creado fuera de la spec', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'next', '--id', '001-001-001', '--owner', 'agent-a').status, 0);
  const filename = activeSpecs(cwd).find((name) => name.startsWith('001-001-001-'));
  const specPath = path.join(cwd, 'docs', 'agamenon', filename);
  const spec = fs.readFileSync(specPath, 'utf8').replace('`ruta/al/archivo1.js`', '`src/allowed.js`');
  fs.writeFileSync(specPath, spec, 'utf8');
  fs.mkdirSync(path.join(cwd, 'src'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'src', 'allowed.js'), 'module.exports = true;\n', 'utf8');
  assert.equal(run(cwd, 'archive', filename, '--owner', 'agent-a').status, 0);
  assert.equal(run(cwd, 'test', 'run', '--cmd', 'node -e "process.exit(0)"', '--profile', 'fast').status, 0);
  fs.writeFileSync(path.join(cwd, 'src', 'outside.js'), 'module.exports = false;\n', 'utf8');

  const stopped = run(cwd, 'guard', 'stop');
  assert.notEqual(stopped.status, 0);
  const payload = JSON.parse(stopped.stdout);
  assert.match(JSON.stringify(payload.checks), /final-spec-scope/u);
  assert.match(JSON.stringify(payload.metadata), /outside\.js/u);
});

test('EVAL-37: Claude y Codex validan automáticamente last_assistant_message antes de detenerse', () => {
  const cwd = workspace();
  assert.equal(run(cwd, 'init', '--no-graph', '--no-tools', '--no-graphify').status, 0);
  const hook = path.join(__dirname, 'agamenon-hook.js');
  const validMessage = [
    '**PASS — Continuar.**',
    '',
    '**Decisión:** La salida cumple el contrato.',
    '',
    '**Beneficios y riesgos**',
    '| Beneficios | Riesgos |',
    '|---|---|',
    '| Evidencia verificable | Riesgo controlado |',
    '',
    '**Siguiente acción:** Ejecutar la siguiente verificación.',
    '',
    'Evidencia: test.log'
  ].join('\n');
  const invoke = (runtime, message, extra = {}) => spawnSync(process.execPath, [hook], {
    cwd,
    input: JSON.stringify({
      hook_event_name: 'Stop',
      runtime,
      session_id: `${runtime}-session`,
      turn_id: `${runtime}-turn`,
      transcript_path: `${runtime}-transcript.jsonl`,
      last_assistant_message: message,
      ...extra
    }),
    encoding: 'utf8',
    env: { ...process.env, AGAMENON_TEST_MODE: '1' }
  });
  for (const runtime of ['claude', 'codex']) {
    const allowed = invoke(runtime, validMessage);
    assert.equal(allowed.status, 0, allowed.stderr);
    assert.equal(allowed.stdout.trim(), '');
  }
  const artifact = JSON.parse(fs.readFileSync(path.join(cwd, 'docs', 'agamenon', 'logs', 'output-runtime-latest.json'), 'utf8'));
  assert.equal(artifact.schema, 'agamenon.output.v2');
  assert.equal(artifact.result.status, 'PASS');
  assert.equal(artifact.rendered, validMessage);

  for (const runtime of ['claude', 'codex']) {
    const blocked = invoke(runtime, 'Respuesta sin contrato.');
    assert.equal(blocked.status, 0, blocked.stderr);
    assert.equal(JSON.parse(blocked.stdout).decision, 'block');
    assert.match(JSON.parse(blocked.stdout).reason, /salida|perfil|contrato/u);
    const retry = invoke(runtime, 'Respuesta sin contrato.', { stop_hook_active: true });
    assert.equal(retry.status, 0, retry.stderr);
    assert.equal(retry.stdout.trim(), '', `${runtime} no debe re-entrar en el bucle de Stop`);
  }
});
