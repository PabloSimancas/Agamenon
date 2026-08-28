'use strict';

const fs = require('fs');
const path = require('path');

const SCHEMA = 'agamenon.enforcement.v1';
const AUDIT_SCHEMA = 'agamenon.enforcement-audit.v1';
const POLICY_PATH = path.join('.agamenon', 'enforcement-policy.json');
const POLICY_SCHEMA_PATH = path.join('.agamenon', 'enforcement-policy.schema.json');
const CODEX_HOOK_PATH = path.join('.codex', 'hooks.json');
const CLAUDE_SETTINGS_PATH = path.join('.claude', 'settings.json');
const MODES = new Set(['observe', 'warn', 'block']);
const ROUTES = new Set(['NONE', 'DIRECT', 'MICRO', 'FULL']);

function policyPath(rootDir) {
  return path.join(rootDir, POLICY_PATH);
}

function readPackageScripts(rootDir) {
  const packagePath = path.join(rootDir, 'package.json');
  if (!fs.existsSync(packagePath)) return {};
  try {
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    return packageJson.scripts || {};
  } catch (_) {
    return {};
  }
}

function npmCommand(script) {
  return script === 'test' ? ['npm', 'test'] : ['npm', 'run', script];
}

function defaultProfiles(rootDir) {
  const scripts = readPackageScripts(rootDir);
  const fast = scripts.test ? [npmCommand('test')] : [];
  const balanced = [...fast, ...(scripts.eval ? [npmCommand('eval')] : [])];
  const full = [...balanced, ...(scripts['package:check'] ? [npmCommand('package:check')] : [])];
  return {
    fast: { commands: fast },
    balanced: { commands: balanced },
    full: { commands: full }
  };
}

function defaultPolicy(rootDir) {
  const profiles = defaultProfiles(rootDir);
  const hasTests = profiles.fast.commands.length > 0;
  const allowedCommands = [...new Set(Object.values(profiles).flatMap((profile) => profile.commands.map((command) => commandText(command))))];
  return {
    $schema: './enforcement-policy.schema.json',
    schema: SCHEMA,
    version: 1,
    mode: hasTests ? 'block' : 'warn',
    authority: {
      source: POLICY_PATH.replaceAll('\\', '/'),
      verifier: 'agamenon-cli',
      ciRequired: true,
      failClosed: ['onboarding', 'spec', 'test', 'release'],
      overrides: {
        allowed: true,
        requires: ['owner', 'reason', 'evidence'],
        cannotBypass: ['security', 'test', 'release', 'external-effects']
      }
    },
    lifecycle: {
      onboarding: { requires: ['setup.audit', 'setup.context.audit', 'setup.doctor', 'doctor.enforcement'] },
      route: { requiredBeforeWrite: true, allowed: [...ROUTES], noneAllowsWrites: false },
      spec: { requiredFor: ['MICRO', 'FULL'], requires: ['owner', 'claim', 'active-spec', 'scope'] },
      test: { requiredAfter: ['code', 'config', 'test'], receiptMustBeFresh: true },
      release: { requires: ['doctor', 'test-pass', 'output-lint', 'checkpoint'] }
    },
    rules: [
      { id: 'route.before-write', trigger: 'before-write', requires: ['route'] },
      { id: 'spec.before-write', trigger: 'before-write', requires: ['scope', 'owner'] },
      { id: 'test.before-close', trigger: 'before-close', requires: ['fresh-test-receipt'] }
    ],
    tests: {
      profiles,
      allowedCommands,
      limits: { timeoutMs: 15 * 60 * 1000, maxBufferBytes: 20 * 1024 * 1024 },
      design: {
        path: 'docs/agamenon/test-design.json',
        requiredFor: ['full'],
        minimumBusinessOutcomes: 1,
        minimumCases: { unit: 1, integration: 1, business: 2 }
      },
      suites: {
        path: 'docs/agamenon/test-suites.json',
        requiredFor: ['balanced', 'full']
      },
      triggers: [
        { profile: 'full', paths: ['.agamenon/**', '.github/workflows/**', 'package.json', 'package-lock.json', 'npm-shrinkwrap.json'] },
        { profile: 'balanced', paths: ['**/*.js', '**/*.ts', '**/*.tsx', '**/*.py', 'src/**', 'test/**', 'tests/**'] }
      ],
      invalidatePassOn: ['changed-files', 'changed-policy', 'changed-test-config']
    },
    evidence: {
      directory: 'docs/agamenon/logs',
      receiptSchema: 'agamenon.test-receipt.v1',
      requiredFields: ['command', 'diffHash', 'startedAt', 'finishedAt', 'status', 'artifacts']
    },
    actions: {
      externalEffects: 'explicit-approval',
      crossRepositoryWrites: 'allow',
      protectedPaths: ['.agamenon/**', '.github/workflows/**', 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md'],
      disallowedWithoutApproval: ['commit', 'push', 'publish', 'deploy']
    }
  };
}

function defaultSchema() {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://agamenon.dev/schemas/enforcement-policy.v1.json',
    title: 'Agamenon enforcement policy',
    type: 'object',
    required: ['schema', 'version', 'mode', 'authority', 'lifecycle', 'rules', 'tests', 'evidence', 'actions'],
    properties: {
      schema: { const: SCHEMA },
      version: { const: 1 },
      mode: { enum: [...MODES] },
      authority: { type: 'object' },
      lifecycle: { type: 'object' },
      rules: { type: 'array', minItems: 1 },
      tests: {
        type: 'object',
        required: ['profiles', 'allowedCommands', 'limits', 'triggers', 'suites'],
        properties: {
          profiles: { type: 'object' },
          allowedCommands: { type: 'array', items: { type: 'string', minLength: 1 } },
          limits: {
            type: 'object',
            required: ['timeoutMs', 'maxBufferBytes'],
            properties: {
              timeoutMs: { type: 'integer', minimum: 1000 },
              maxBufferBytes: { type: 'integer', minimum: 1024 }
            }
          },
          design: {
            type: 'object',
            required: ['path', 'requiredFor', 'minimumBusinessOutcomes', 'minimumCases'],
            properties: {
              path: { type: 'string', minLength: 1 },
              requiredFor: { type: 'array', items: { enum: ['fast', 'balanced', 'full'] } },
              minimumBusinessOutcomes: { type: 'integer', minimum: 0 },
              minimumCases: { type: 'object' }
            }
          },
          suites: {
            type: 'object',
            required: ['path', 'requiredFor'],
            properties: {
              path: { type: 'string', minLength: 1 },
              requiredFor: { type: 'array', items: { enum: ['fast', 'balanced', 'full'] } }
            }
          },
          triggers: { type: 'array' }
        }
      },
      evidence: { type: 'object' },
      actions: {
        type: 'object',
        properties: {
          crossRepositoryWrites: { enum: ['allow', 'block'] }
        }
      }
    },
    additionalProperties: true
  };
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function ensurePolicy(rootDir) {
  const target = policyPath(rootDir);
  const schemaTarget = path.join(rootDir, POLICY_SCHEMA_PATH);
  let schemaUpdated = false;
  if (!fs.existsSync(schemaTarget)) {
    writeJson(schemaTarget, defaultSchema());
    schemaUpdated = true;
  } else {
    try {
      const schema = JSON.parse(fs.readFileSync(schemaTarget, 'utf8'));
      if (!Array.isArray(schema.properties?.tests?.required)
        || !schema.properties.tests.required.includes('allowedCommands')
        || !schema.properties.tests.required.includes('suites')) {
        writeJson(schemaTarget, defaultSchema());
        schemaUpdated = true;
      }
    } catch (_) {
      writeJson(schemaTarget, defaultSchema());
      schemaUpdated = true;
    }
  }
  if (fs.existsSync(target)) {
    let updated = false;
    try {
      const current = JSON.parse(fs.readFileSync(target, 'utf8'));
      const defaults = defaultPolicy(rootDir);
      const tests = isObject(current.tests) ? { ...current.tests } : {};
      if (!Array.isArray(tests.allowedCommands)) {
        tests.allowedCommands = defaults.tests.allowedCommands;
        updated = true;
      }
      if (!isObject(tests.limits)) {
        tests.limits = defaults.tests.limits;
        updated = true;
      }
      if (!isObject(tests.design)) {
        tests.design = defaults.tests.design;
        updated = true;
      }
      if (!isObject(tests.suites)) {
        tests.suites = defaults.tests.suites;
        updated = true;
      }
      if (updated) writeJson(target, { ...current, tests });
    } catch (_) {
      // inspectPolicy reports malformed policies; init must not hide them.
    }
    return { path: target, created: false, updated: updated || schemaUpdated, audit: inspectPolicy(rootDir) };
  }
  writeJson(target, defaultPolicy(rootDir));
  return { path: target, created: true, updated: schemaUpdated, audit: inspectPolicy(rootDir) };
}

function adapterHookCommand(rootDir) {
  return fs.existsSync(path.join(rootDir, 'agamenon-hook.js'))
    ? 'node agamenon-hook.js'
    : 'npx --no-install agamenon-hook';
}

function hasAgamenonHook(config, matcherPattern = null, event = 'PreToolUse') {
  const entries = config?.hooks?.[event];
  if (!Array.isArray(entries)) return false;
  return entries.some((entry) => {
    if (!isObject(entry) || (matcherPattern && !matcherPattern.test(String(entry.matcher || '')))) return false;
    return Array.isArray(entry.hooks) && entry.hooks.some((hook) => /agamenon-hook\.js|agamenon-hook\b/iu.test(String(hook?.command || '')));
  });
}

const RUNTIME_EVENTS = ['SessionStart', 'PreToolUse', 'PostToolUse', 'PermissionRequest', 'Stop', 'SubagentStop'];
const OUTPUT_EVENTS = new Set(['Stop', 'SubagentStop']);

function isAgamenonCommand(command) {
  return /agamenon-hook(?:\.js|\b)/iu.test(String(command || ''));
}

function pruneRuntimeHooks(config) {
  const hooks = { ...(config.hooks || {}) };
  let changed = false;
  for (const event of RUNTIME_EVENTS) {
    if (OUTPUT_EVENTS.has(event) || !Array.isArray(hooks[event])) continue;
    const filtered = hooks[event].map((entry) => {
      if (!isObject(entry) || !Array.isArray(entry.hooks)) return entry;
      const remaining = entry.hooks.filter((hook) => !isAgamenonCommand(hook?.command));
      if (remaining.length === entry.hooks.length) return entry;
      changed = true;
      return remaining.length ? { ...entry, hooks: remaining } : null;
    }).filter(Boolean);
    hooks[event] = filtered;
  }
  return { config: { ...config, hooks }, changed };
}

function installCodexHook(rootDir) {
  const target = path.join(rootDir, CODEX_HOOK_PATH);
  let config = {};
  if (fs.existsSync(target)) {
    try {
      config = JSON.parse(fs.readFileSync(target, 'utf8'));
    } catch (error) {
      return { schema: 'agamenon.adapter-install.v1', ok: false, changed: false, path: target, errors: [`JSON inválido: ${error.message}`] };
    }
  }
  if (!isObject(config)) return { schema: 'agamenon.adapter-install.v1', ok: false, changed: false, path: target, errors: ['.codex/hooks.json debe ser un objeto JSON.'] };
  if (!isObject(config.hooks)) config.hooks = {};
  for (const event of RUNTIME_EVENTS) {
    if (config.hooks[event] !== undefined && !Array.isArray(config.hooks[event])) {
      return { schema: 'agamenon.adapter-install.v1', ok: false, changed: false, path: target, errors: [`.codex/hooks.json: hooks.${event} debe ser un arreglo.`] };
    }
    if (!Array.isArray(config.hooks[event])) config.hooks[event] = [];
  }

  const pruned = pruneRuntimeHooks(config);
  config = pruned.config;
  const command = adapterHookCommand(rootDir);
  const additions = [
    { event: 'Stop', matcher: null, entry: { hooks: [{ type: 'command', command }] } },
    { event: 'SubagentStop', matcher: null, entry: { hooks: [{ type: 'command', command }] } }
  ];
  const installed = {};
  let changed = pruned.changed;
  for (const addition of additions) {
    installed[addition.event] = hasAgamenonHook(config, addition.matcher, addition.event);
    if (installed[addition.event]) continue;
    config.hooks[addition.event].push(addition.entry);
    installed[addition.event] = true;
    changed = true;
  }
  if (changed) writeJson(target, config);
  return { schema: 'agamenon.adapter-install.v1', ok: true, changed, path: target, command, events: installed };
}

function installClaudeHook(rootDir) {
  const target = path.join(rootDir, CLAUDE_SETTINGS_PATH);
  let config = {};
  if (fs.existsSync(target)) {
    try {
      config = JSON.parse(fs.readFileSync(target, 'utf8'));
    } catch (error) {
      return { schema: 'agamenon.adapter-install.v1', ok: false, changed: false, path: target, errors: [`JSON inválido: ${error.message}`] };
    }
  }
  if (!isObject(config)) return { schema: 'agamenon.adapter-install.v1', ok: false, changed: false, path: target, errors: ['.claude/settings.json debe ser un objeto JSON.'] };
  if (config.hooks !== undefined && !isObject(config.hooks)) {
    return { schema: 'agamenon.adapter-install.v1', ok: false, changed: false, path: target, errors: ['.claude/settings.json: hooks debe ser un objeto JSON.'] };
  }
  const hooks = isObject(config.hooks) ? config.hooks : {};
  for (const event of RUNTIME_EVENTS) {
    if (hooks[event] !== undefined && !Array.isArray(hooks[event])) {
      return { schema: 'agamenon.adapter-install.v1', ok: false, changed: false, path: target, errors: [`.claude/settings.json: hooks.${event} debe ser un arreglo.`] };
    }
  }

  const pruned = pruneRuntimeHooks({ ...config, hooks: { ...hooks } });
  const normalized = pruned.config;
  for (const event of RUNTIME_EVENTS) if (Array.isArray(normalized.hooks[event])) normalized.hooks[event] = [...normalized.hooks[event]];
  const command = adapterHookCommand(rootDir);
  const additions = [
    { event: 'Stop', matcher: null, entry: { hooks: [{ type: 'command', command }] } },
    { event: 'SubagentStop', matcher: null, entry: { hooks: [{ type: 'command', command }] } }
  ];
  const installed = {};
  let changed = pruned.changed;
  const targetConfig = normalized;
  for (const addition of additions) {
    installed[addition.event] = hasAgamenonHook(targetConfig, addition.matcher, addition.event);
    if (installed[addition.event]) continue;
    if (!Array.isArray(targetConfig.hooks[addition.event])) targetConfig.hooks[addition.event] = [];
    targetConfig.hooks[addition.event].push(addition.entry);
    installed[addition.event] = true;
    changed = true;
  }
  if (changed) writeJson(target, targetConfig);
  return { schema: 'agamenon.adapter-install.v1', ok: true, changed, path: target, command, events: installed };
}

function ensureAdapters(rootDir) {
  const codex = installCodexHook(rootDir);
  const claude = installClaudeHook(rootDir);
  return { schema: 'agamenon.adapters.v1', ok: codex.ok && claude.ok, codex, claude };
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validatePolicy(policy) {
  const errors = [];
  const warnings = [];
  if (!isObject(policy)) return { ok: false, errors: ['La política debe ser un objeto JSON.'], warnings };
  if (policy.schema !== SCHEMA) errors.push(`schema inválido: se esperaba ${SCHEMA}.`);
  if (policy.version !== 1) errors.push('version inválida: se esperaba 1.');
  if (!MODES.has(policy.mode)) errors.push('mode debe ser observe, warn o block.');

  const lifecycle = policy.lifecycle;
  if (!isObject(lifecycle)) errors.push('Falta lifecycle.');
  else {
    if (!isObject(lifecycle.route) || lifecycle.route.requiredBeforeWrite !== true) errors.push('lifecycle.route debe exigir route antes de escribir.');
    if (!isObject(lifecycle.spec) || !Array.isArray(lifecycle.spec.requires)) errors.push('Falta lifecycle.spec.requires.');
    if (!isObject(lifecycle.test) || lifecycle.test.receiptMustBeFresh !== true) errors.push('lifecycle.test debe exigir evidencia fresca.');
    if (!isObject(lifecycle.release) || !Array.isArray(lifecycle.release.requires)) errors.push('Falta lifecycle.release.requires.');
  }

  if (!Array.isArray(policy.rules) || !policy.rules.length) errors.push('Debe existir al menos una regla.');
  else policy.rules.forEach((rule, index) => {
    if (!isObject(rule) || !rule.id || !rule.trigger || !Array.isArray(rule.requires)) errors.push(`rules[${index}] requiere id, trigger y requires.`);
  });

  const profiles = policy.tests?.profiles;
  if (!isObject(profiles)) errors.push('Falta tests.profiles.');
  else {
    const allowedCommands = policy.tests?.allowedCommands;
    if (!Array.isArray(allowedCommands) || allowedCommands.some((command) => typeof command !== 'string' || !command.trim())) {
      errors.push('Falta tests.allowedCommands válido.');
    }
    const limits = policy.tests?.limits;
    if (!isObject(limits) || !Number.isInteger(limits.timeoutMs) || limits.timeoutMs < 1000 || !Number.isInteger(limits.maxBufferBytes) || limits.maxBufferBytes < 1024) {
      errors.push('tests.limits debe declarar timeoutMs y maxBufferBytes válidos.');
    }
    if (!Array.isArray(policy.tests?.triggers)) errors.push('Falta tests.triggers.');
    const design = policy.tests?.design;
    if (!isObject(design) || typeof design.path !== 'string' || !Array.isArray(design.requiredFor) || !Number.isInteger(design.minimumBusinessOutcomes) || !isObject(design.minimumCases)) {
      errors.push('tests.design debe declarar path, requiredFor, minimumBusinessOutcomes y minimumCases.');
    }
    const suites = policy.tests?.suites;
    if (!isObject(suites) || typeof suites.path !== 'string' || !Array.isArray(suites.requiredFor)) {
      errors.push('tests.suites debe declarar path y requiredFor.');
    }
    for (const name of ['fast', 'balanced', 'full']) {
      if (!isObject(profiles[name]) || !Array.isArray(profiles[name].commands)) errors.push(`Falta tests.profiles.${name}.commands.`);
    }
    const declared = new Set(Array.isArray(allowedCommands) ? allowedCommands.map((command) => command.trim()) : []);
    for (const name of ['fast', 'balanced', 'full']) {
      for (const command of profiles[name]?.commands || []) {
        const text = commandText(command);
        if (text && !declared.has(text)) errors.push(`tests.profiles.${name} contiene un comando fuera de allowlist: ${text}.`);
      }
    }
    if (Array.isArray(profiles.fast?.commands) && profiles.fast.commands.length === 0) {
      if (policy.mode === 'block') errors.push('mode=block requiere al menos un comando en tests.profiles.fast.');
      else warnings.push('No se detectó un comando de test; la política no puede bloquear tests todavía.');
    }
  }

  if (!isObject(policy.evidence) || !policy.evidence.directory || !Array.isArray(policy.evidence.requiredFields)) errors.push('Falta la definición de evidence.');
  if (!isObject(policy.actions) || policy.actions.externalEffects !== 'explicit-approval') errors.push('actions.externalEffects debe ser explicit-approval.');
  if (!isObject(policy.authority) || policy.authority.ciRequired !== true) warnings.push('authority.ciRequired no está activo.');

  return { ok: errors.length === 0, errors, warnings };
}

function commandText(command) {
  if (typeof command === 'string') return command.trim();
  if (!Array.isArray(command) || !command.length) return '';
  return command.map((part) => {
    const value = String(part);
    return /[\s"']/u.test(value) ? `"${value.replaceAll('"', '\\"')}"` : value;
  }).join(' ').trim();
}

function adapterStatus(rootDir) {
  const codex = [path.join(rootDir, '.codex', 'hooks.json'), path.join(rootDir, '.codex', 'config.toml')];
  const claude = [path.join(rootDir, '.claude', 'settings.json'), path.join(rootDir, '.claude', 'settings.local.json')];
  const ci = path.join(rootDir, '.github', 'workflows');
  const codexHookPath = path.join(rootDir, '.codex', 'hooks.json');
  let codexConfig = null;
  if (fs.existsSync(codexHookPath)) {
    try {
      codexConfig = JSON.parse(fs.readFileSync(codexHookPath, 'utf8'));
    } catch (_) {
      codexConfig = null;
    }
  }
  const codexEvents = {
    sessionStart: hasAgamenonHook(codexConfig, null, 'SessionStart'),
    preToolUse: hasAgamenonHook(codexConfig, /apply_patch|Edit|Write/iu, 'PreToolUse'),
    postToolUse: hasAgamenonHook(codexConfig, null, 'PostToolUse'),
    permissionRequest: hasAgamenonHook(codexConfig, null, 'PermissionRequest'),
    stop: hasAgamenonHook(codexConfig, null, 'Stop'),
    subagentStop: hasAgamenonHook(codexConfig, null, 'SubagentStop')
  };
  const claudeEvents = claude.reduce((found, file) => {
    if (!fs.existsSync(file)) return found;
    try {
      const config = JSON.parse(fs.readFileSync(file, 'utf8'));
      return {
        sessionStart: found.sessionStart || hasAgamenonHook(config, null, 'SessionStart'),
        preToolUse: found.preToolUse || hasAgamenonHook(config, /Edit|Write/iu, 'PreToolUse'),
        postToolUse: found.postToolUse || hasAgamenonHook(config, null, 'PostToolUse'),
        permissionRequest: found.permissionRequest || hasAgamenonHook(config, null, 'PermissionRequest'),
        stop: found.stop || hasAgamenonHook(config, null, 'Stop'),
        subagentStop: found.subagentStop || hasAgamenonHook(config, null, 'SubagentStop')
      };
    } catch (_) {
      return found;
    }
  }, { sessionStart: false, preToolUse: false, postToolUse: false, permissionRequest: false, stop: false, subagentStop: false });
  return {
    codex: {
      present: codex.some(fs.existsSync),
      configured: codexEvents.stop && codexEvents.subagentStop,
      events: codexEvents,
      files: codex.filter(fs.existsSync).map((file) => path.relative(rootDir, file))
    },
    claude: { present: claude.some(fs.existsSync), configured: claudeEvents.stop && claudeEvents.subagentStop, events: claudeEvents, files: claude.filter(fs.existsSync).map((file) => path.relative(rootDir, file)) },
    ci: { present: fs.existsSync(ci), path: path.relative(rootDir, ci) }
  };
}

function inspectPolicy(rootDir) {
  const target = policyPath(rootDir);
  if (!fs.existsSync(target)) {
    return { schema: AUDIT_SCHEMA, ok: false, path: path.relative(rootDir, target), policy: null, errors: ['Falta .agamenon/enforcement-policy.json.'], warnings: [], adapters: adapterStatus(rootDir) };
  }
  try {
    const policy = JSON.parse(fs.readFileSync(target, 'utf8'));
    const validation = validatePolicy(policy);
    const adapters = adapterStatus(rootDir);
    if (!adapters.codex.present) validation.warnings.push('No se detectó adaptador de Codex en .codex/.');
    else if (!adapters.codex.configured) validation.warnings.push('Codex existe, pero no tiene registrado el gate de output en Stop y SubagentStop.');
    if (!adapters.claude.present) validation.warnings.push('No se detectó adaptador de Claude en .claude/.');
    else if (!adapters.claude.configured) validation.warnings.push('Claude existe, pero no tiene registrado el gate de output en Stop y SubagentStop.');
    if (!adapters.ci.present) validation.warnings.push('No se detectó .github/workflows/.');
    return { schema: AUDIT_SCHEMA, ok: validation.ok, path: path.relative(rootDir, target), policy, errors: validation.errors, warnings: validation.warnings, adapters };
  } catch (error) {
    return { schema: AUDIT_SCHEMA, ok: false, path: path.relative(rootDir, target), policy: null, errors: [`JSON inválido: ${error.message}`], warnings: [], adapters: adapterStatus(rootDir) };
  }
}

module.exports = { AUDIT_SCHEMA, CLAUDE_SETTINGS_PATH, CODEX_HOOK_PATH, POLICY_PATH, POLICY_SCHEMA_PATH, SCHEMA, defaultPolicy, defaultSchema, ensureAdapters, ensurePolicy, installClaudeHook, installCodexHook, inspectPolicy, policyPath, validatePolicy };
