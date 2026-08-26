#!/usr/bin/env node

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const guard = require('./guard');

function repoRoot() {
  const result = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (result.status === 0 && result.stdout.trim()) return result.stdout.trim();
  return process.cwd();
}

function values(value) {
  if (Array.isArray(value)) return value.flatMap(values);
  return value === undefined || value === null || value === '' ? [] : [String(value)];
}

function runtimeOutputKey(runtime, sessionId, turnId, message) {
  if (!turnId || typeof message !== 'string') return null;
  return crypto.createHash('sha256')
    .update([runtime || 'hook', sessionId || '', turnId, message].map(String).join('\0'))
    .digest('hex');
}

function patchPaths(command) {
  if (typeof command !== 'string') return [];
  const paths = [];
  const patterns = [
    /^\*\*\*\s+(?:Update|Add|Delete)\s+File:\s*(.+)$/gimu,
    /^diff --git a\/([^\s]+) b\/([^\s]+)$/gimu,
    /^\+\+\+\s+b\/(.+)$/gimu,
    /^---\s+a\/(.+)$/gimu
  ];
  for (const match of command.matchAll(patterns[0])) paths.push(match[1].trim());
  for (const match of command.matchAll(patterns[1])) paths.push(match[2].trim());
  for (const match of command.matchAll(patterns[2])) paths.push(match[1].trim());
  for (const match of command.matchAll(patterns[3])) paths.push(match[1].trim());
  return [...new Set(paths.filter((value) => value && value !== '/dev/null'))];
}

function deriveRoute(request) {
  if (request.route) return { route: request.route, source: 'explicit' };
  if (request.paths.length <= 2) return { route: 'DIRECT', source: 'derived-from-path-count' };
  if (request.paths.length <= 5) return { route: 'MICRO', source: 'derived-from-path-count' };
  return { route: 'FULL', source: 'derived-from-path-count' };
}

function normalizePayload(payload) {
  const input = payload.tool_input && typeof payload.tool_input === 'object' ? payload.tool_input : {};
  const command = typeof input.command === 'string' ? input.command : null;
  const paths = [
    ...values(input.paths),
    ...values(input.path),
    ...values(input.file_path),
    ...patchPaths(command)
  ];
  const uniquePaths = [...new Set(paths)];
  const route = input.route || payload.route || process.env.AGAMENON_ROUTE || null;
  const owner = input.owner || payload.owner || process.env.AGAMENON_OWNER || null;
  const featureId = input.featureId || input.feature_id || payload.featureId || process.env.AGAMENON_FEATURE || null;
  const outputArtifact = input.outputArtifact || input.output_artifact || payload.outputArtifact || payload.output_artifact || null;
  const lastAssistantMessage = typeof payload.last_assistant_message === 'string'
    ? payload.last_assistant_message
    : typeof payload.lastAssistantMessage === 'string' ? payload.lastAssistantMessage : undefined;
  const runtime = payload.runtime || (payload.agent_type ? 'claude' : 'codex');
  const sessionId = payload.session_id || payload.sessionId || null;
  const turnId = payload.turn_id || payload.turnId || null;
  const derived = deriveRoute({ route: route ? String(route).toUpperCase() : null, paths: uniquePaths });
  return {
    event: payload.hook_event_name === 'PreToolUse' ? 'pre-write' : String(payload.hook_event_name || ''),
    tool: payload.tool_name || payload.tool || 'unknown',
    paths: uniquePaths,
    command,
    route: derived.route,
    owner,
    featureId,
    explicitApproval: input.explicitApproval === true || payload.explicitApproval === true
      || process.env.AGAMENON_EXPLICIT_APPROVAL === '1',
    routeSource: derived.source,
    outputArtifact,
    lastAssistantMessage,
    transcriptPath: payload.transcript_path || payload.transcriptPath || null,
    agentTranscriptPath: payload.agent_transcript_path || payload.agentTranscriptPath || null,
    sessionId,
    turnId,
    model: payload.model || null,
    runtime,
    runtimeOutputKey: runtimeOutputKey(runtime, sessionId, turnId, lastAssistantMessage)
  };
}

function deny(result, hookEventName = 'PreToolUse') {
  process.stdout.write(`${JSON.stringify({
    hookSpecificOutput: {
      hookEventName,
      permissionDecision: 'deny',
      permissionDecisionReason: result.reason
    }
  })}\n`);
}

function blockLifecycle(result) {
  process.stdout.write(`${JSON.stringify({ decision: 'block', reason: result.reason })}\n`);
}

function main() {
  let payload;
  try {
    payload = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch (error) {
    deny({ reason: `Payload de hook inválido: ${error.message}` });
    process.exitCode = 0;
    return;
  }
  const rootDir = repoRoot();
  if (payload.hook_event_name === 'Stop' || payload.hook_event_name === 'SubagentStop') {
    // Runtime enforcement is intentionally output-only for now. All command,
    // write, permission, session and post-tool gates are disabled here.
    if (payload.stop_hook_active === true) return;
    const result = guard.outputOnlyStop(rootDir, normalizePayload(payload));
    if (result.decision === 'BLOCK') blockLifecycle(result);
  }
}

main();
