'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const rootDir = __dirname;
const packageJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
function collectFiles(relativeDir) {
  const files = [];
  const walk = (currentDir) => {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const absolute = path.join(currentDir, entry.name);
      if (entry.isDirectory()) walk(absolute);
      else files.push(path.relative(rootDir, absolute).replaceAll('\\', '/'));
    }
  };
  walk(path.join(rootDir, relativeDir));
  return files.sort();
}

const skillFiles = collectFiles('skill');
const publicModuleSkills = [
  'agamenon-setup',
  'agamenon-spec',
  'agamenon-test',
  'agamenon-release',
  'agamenon-improve',
  'agamenon-ui',
  'agamenon-output'
];
const requiredFiles = [
  'agamenon-cli.js',
  'output.js',
  'setup.js',
  'context.js',
  'enforcement.js',
  'guard.js',
  'agamenon-hook.js',
  'ui.js',
  'test-runner.js',
  'improve.js',
  'release.js',
  'plan-template.md',
  '01-fase-0-investigacion-y-aprendizaje.md',
  '02-fase-1-roadmap-maestro-vivo.md',
  '03-fase-2-micro-spec-atomica.md',
  'docs/agamenon/distribution.md',
  'docs/agamenon/skills.md',
  'docs/agamenon/context-philosophy.md',
  'docs/agamenon/enforcement.md',
  'docs/agamenon/ui-research.md',
  'docs/agamenon/test-suites.json',
  'docs/agamenon/feedback-future.md',
  ...skillFiles.map((relativePath) => relativePath)
];

const errors = [];
if (packageJson.name !== 'agamenon') errors.push('El nombre npm debe ser agamenon.');
if (packageJson.private !== false) errors.push('El paquete publicable debe declarar private:false.');
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u.test(packageJson.version || '')) errors.push('La versión no cumple SemVer básico.');
if (packageJson.bin?.agamenon !== './agamenon-cli.js') errors.push('bin.agamenon debe apuntar a ./agamenon-cli.js.');
if (packageJson.bin?.['agamenon-hook'] !== './agamenon-hook.js') errors.push('bin.agamenon-hook debe apuntar a ./agamenon-hook.js.');
for (const relativePath of requiredFiles) {
  if (!fs.existsSync(path.join(rootDir, relativePath))) errors.push(`Falta el archivo distribuible: ${relativePath}.`);
}
for (const skillName of ['agamenon', ...publicModuleSkills]) {
  if (!fs.existsSync(path.join(rootDir, 'skill', skillName, 'SKILL.md'))) {
    errors.push(`Falta la skill raíz distribuible: ${skillName}.`);
  }
}

const packed = spawnSync('npm', ['pack', '--dry-run', '--json'], {
  cwd: rootDir,
  encoding: 'utf8',
  shell: true,
  windowsHide: true,
  timeout: 120000,
  maxBuffer: 4 * 1024 * 1024
});
if (packed.status !== 0 || packed.error) {
  errors.push(`npm pack --dry-run falló: ${packed.stderr || packed.error?.message || `exit ${packed.status}`}`.trim());
} else {
  try {
    const report = JSON.parse(packed.stdout);
    const files = new Set((report[0]?.files || []).map((entry) => entry.path.replaceAll('\\', '/')));
    for (const relativePath of requiredFiles) {
      if (!files.has(relativePath)) errors.push(`npm pack no incluye: ${relativePath}.`);
    }
    for (const forbiddenPath of ['graphify-out/', 'docs/agamenon/logs/', '.agamenon/']) {
      if ([...files].some((file) => file.startsWith(forbiddenPath))) errors.push(`El paquete incluye artefactos locales: ${forbiddenPath}.`);
    }
  } catch (error) {
    errors.push(`No se pudo interpretar la salida de npm pack: ${error.message}`);
  }
}

if (errors.length) {
  console.error(`FAIL package: ${errors.join(' ')}`);
  process.exitCode = 1;
} else {
  console.log(`PASS package: ${packageJson.name}@${packageJson.version}`);
}
