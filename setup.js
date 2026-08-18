'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const output = require('./output');

const INDEX_START = '<!-- AGAMENON:INDEX:START -->';
const INDEX_END = '<!-- AGAMENON:INDEX:END -->';
const RTK_START = '<!-- AGAMENON:RTK:START -->';
const RTK_END = '<!-- AGAMENON:RTK:END -->';

function commandExists(command) {
  const result = spawnSync(command, ['--version'], {
    encoding: 'utf8',
    shell: true,
    windowsHide: true,
    timeout: 15000,
    maxBuffer: 1024 * 1024
  });
  return {
    command,
    ok: !result.error && result.status === 0,
    version: `${result.stdout || ''}\n${result.stderr || ''}`.trim().split(/\r?\n/u)[0] || null,
    error: result.error?.message || (result.status !== 0 ? `exit ${result.status}` : null)
  };
}

function runQuiet(command, commandArgs, cwd) {
  const result = spawnSync(command, commandArgs, {
    cwd,
    encoding: 'utf8',
    shell: true,
    windowsHide: true,
    timeout: 120000,
    maxBuffer: 10 * 1024 * 1024
  });
  return {
    ok: !result.error && result.status === 0,
    status: result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    error: result.error?.message || null
  };
}

function upsertIndex(rootDir) {
  const target = path.join(rootDir, 'AGAMENON.md');
  const block = `${INDEX_START}
# Agamenon

Agamenon es el arnés operativo del proyecto. Este índice se consulta bajo demanda; las reglas obligatorias viven en los archivos de agente.

## Orden de uso

1. setup: instala y diagnostica el arnés.
2. spec: fija alcance, contexto y criterios de aceptación.
3. test: ejecuta perfiles de prueba y conserva evidencia.
4. release: comprueba gates antes de publicar.
5. improve: registra fricción y propone cambios al núcleo.
6. output: valida y renderiza la comunicación ejecutiva.

## Contrato de salida

Toda operación produce agamenon.result.v1 y pasa por output lint antes de comunicarse. La salida empieza por decisión y recomendación; después muestra beneficios y riesgos; la justificación técnica aparece únicamente cuando cambia la decisión.

Comandos frecuentes desde un repositorio con la dependencia instalada:

npx --no-install agamenon setup doctor --json
npx --no-install agamenon output policy
npx --no-install agamenon output render --file report.json
${INDEX_END}`;
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const start = current.indexOf(INDEX_START);
  const end = current.indexOf(INDEX_END);
  const next = start !== -1 && end > start
    ? `${current.slice(0, start).trimEnd()}\n\n${block}${current.slice(end + INDEX_END.length)}`.trim()
    : `${current.trimEnd()}${current.trimEnd() ? '\n\n' : ''}${block}`.trim();
  fs.writeFileSync(target, `${next}\n`, 'utf8');
  return target;
}

function upsertRtkGuide(rootDir) {
  const target = path.join(rootDir, 'RTK.md');
  const block = `${RTK_START}
# RTK — Rust Token Killer

Usar RTK para comandos compatibles y reducir la salida transferida al contexto. Consultar rtk rewrite "<comando>" cuando no exista un equivalente evidente. Ejecutar directamente solo cuando se necesite la salida íntegra.

Ejemplos: rtk git status, rtk npm test, rtk read <archivo>, rtk gain --history.
${RTK_END}`;
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const start = current.indexOf(RTK_START);
  const end = current.indexOf(RTK_END);
  const next = start !== -1 && end > start
    ? `${current.slice(0, start).trimEnd()}\n\n${block}${current.slice(end + RTK_END.length)}`.trim()
    : `${current.trimEnd()}${current.trimEnd() ? '\n\n' : ''}${block}`.trim();
  fs.writeFileSync(target, `${next}\n`, 'utf8');
  return target;
}

function setupProject(rootDir, { buildGraph = true, strict = false } = {}) {
  if (process.env.AGAMENON_TEST_MODE === '1') buildGraph = false;
  const policy = output.ensurePolicy(rootDir);
  const index = upsertIndex(rootDir);
  const rtkGuide = upsertRtkGuide(rootDir);
  const rtk = commandExists(process.env.AGAMENON_RTK || 'rtk');
  const graphify = commandExists(process.env.AGAMENON_GRAPHIFY || 'graphify');
  const integrations = { rtk, graphify };

  if (rtk.ok && process.env.AGAMENON_TEST_MODE !== '1') runQuiet(rtk.command, ['init', '--codex', '--no-patch', '--ultra-compact'], rootDir);

  let graph = { ok: false, state: 'not-run', error: null };
  const graphPath = path.join(rootDir, 'graphify-out', 'graph.json');
  if (!buildGraph) {
    graph = { ok: fs.existsSync(graphPath), state: fs.existsSync(graphPath) ? 'present' : 'skipped', error: null };
  } else if (!graphify.ok) {
    graph = { ok: false, state: 'tool-unavailable', error: graphify.error };
  } else if (fs.existsSync(graphPath)) {
    // The process already runs from rootDir. Using a relative path avoids
    // Windows shell parsing errors when the project path contains spaces.
    const update = runQuiet(graphify.command, ['update', '.'], rootDir);
    graph = { ok: update.ok && fs.existsSync(graphPath), state: update.ok ? 'updated' : 'update-failed', error: update.ok ? null : (update.stderr || update.error || `exit ${update.status}`).trim() };
  } else {
    const extract = runQuiet(graphify.command, ['extract', '.', '--code-only', '--no-viz'], rootDir);
    graph = { ok: extract.ok && fs.existsSync(graphPath), state: extract.ok ? 'created' : 'extract-failed', error: extract.ok ? null : (extract.stderr || extract.error || `exit ${extract.status}`).trim() };
  }

  const checks = [
    { check: 'output-policy', ok: fs.existsSync(policy), detail: policy },
    { check: 'AGAMENON.md', ok: fs.existsSync(index), detail: index },
    { check: 'RTK.md', ok: fs.existsSync(rtkGuide), detail: rtkGuide },
    { check: 'RTK', ok: rtk.ok, detail: rtk.version || rtk.error || 'no disponible' },
    { check: 'Graphify', ok: graphify.ok, detail: graphify.version || graphify.error || 'no disponible' },
    { check: 'Grafo inicial', ok: graph.ok, detail: graph.state + (graph.error ? `: ${graph.error}` : '') }
  ];
  const result = { ok: checks.every((item) => item.ok), root: rootDir, policy, index, integrations, graph, checks };
  if (strict && !result.ok) throw new Error(`Setup incompleto: ${checks.filter((item) => !item.ok).map((item) => item.check).join(', ')}`);
  return result;
}

function inspectProject(rootDir) {
  const policy = output.policyPath(rootDir);
  const index = path.join(rootDir, 'AGAMENON.md');
  const rtkGuide = path.join(rootDir, 'RTK.md');
  const graph = path.join(rootDir, 'graphify-out', 'graph.json');
  const rtk = commandExists(process.env.AGAMENON_RTK || 'rtk');
  const graphify = commandExists(process.env.AGAMENON_GRAPHIFY || 'graphify');
  const checks = [
    { check: 'output-policy', ok: fs.existsSync(policy), detail: fs.existsSync(policy) ? policy : 'ausente' },
    { check: 'AGAMENON.md', ok: fs.existsSync(index), detail: fs.existsSync(index) ? index : 'ausente' },
    { check: 'RTK.md', ok: fs.existsSync(rtkGuide), detail: fs.existsSync(rtkGuide) ? rtkGuide : 'ausente' },
    { check: 'RTK', ok: rtk.ok, detail: rtk.version || rtk.error || 'no disponible' },
    { check: 'Graphify', ok: graphify.ok, detail: graphify.version || graphify.error || 'no disponible' },
    { check: 'Grafo inicial', ok: fs.existsSync(graph), detail: fs.existsSync(graph) ? graph : 'ausente' }
  ];
  return { ok: checks.every((item) => item.ok), root: rootDir, checks, rtk, graphify, graph: fs.existsSync(graph) ? graph : null };
}

module.exports = { INDEX_END, INDEX_START, RTK_END, RTK_START, commandExists, inspectProject, setupProject, upsertIndex, upsertRtkGuide };
