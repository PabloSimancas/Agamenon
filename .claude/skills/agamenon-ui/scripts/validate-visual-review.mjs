#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';

const file = process.argv[2];
const dimensions = [
  'orientation', 'composition', 'patternFit', 'hierarchy', 'copyNecessity', 'grouping', 'boundaryGrammar', 'density', 'scanPath', 'rhythm',
  'controlCoherence', 'controlSizing', 'contentFit', 'firstViewport', 'iconGrammar',
  'actionLocality', 'flowContinuity', 'functionalPreservation',
];

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function readDocument() {
  if (!file || file === '--help') {
    console.error('Usage: node validate-visual-review.mjs <visual-review.json>');
    process.exitCode = 1;
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  } catch (error) {
    return { __error: `No se pudo leer el artefacto: ${error.message}` };
  }
}

function validate(document) {
  const errors = [];
  if (document?.__error) return [document.__error];
  if (document?.schema !== 'agamenon.ui-visual-review.v1') errors.push('schema debe ser agamenon.ui-visual-review.v1');
  if (document?.version !== 1) errors.push('version debe ser 1');
  if (!nonEmpty(document?.routeId)) errors.push('routeId es obligatorio');
  if (!['create', 'refactor'].includes(document?.mode)) errors.push('mode debe ser create o refactor');
  if (!['delegated', 'separate-pass'].includes(document?.reviewMode)) errors.push('reviewMode debe ser delegated o separate-pass');
  if (document?.intent?.approved !== true) errors.push('intent.approved debe ser true');
  if (document?.authority?.approved !== true) errors.push('authority.approved debe ser true');
  const authority = document?.authority;
  if (!['family', 'route'].includes(authority?.scope)) errors.push('authority.scope debe ser family o route');
  if (!nonEmpty(authority?.itemId)) errors.push('authority.itemId es obligatorio');
  if (authority?.scope === 'family' && !['layout-family', 'pattern'].includes(authority?.familyKind)) {
    errors.push('authority.familyKind debe ser layout-family o pattern para scope family');
  }
  const lineage = document?.authorityLineage;
  for (const key of ['layoutFamily', 'pattern', 'shell']) {
    if (!nonEmpty(lineage?.[key])) errors.push(`authorityLineage.${key} es obligatorio`);
  }
  if (typeof lineage?.routeOverride !== 'boolean') errors.push('authorityLineage.routeOverride debe ser boolean');
  if (lineage?.routeOverride === true) {
    for (const key of ['reason', 'owner', 'expiresOn', 'alternativeEvidence']) {
      if (!nonEmpty(lineage?.[key])) errors.push(`authorityLineage.${key} es obligatorio para routeOverride`);
    }
    if (authority?.scope !== 'route') errors.push('routeOverride=true requiere authority.scope=route');
  }
  if (!nonEmpty(document?.task?.primary) || !nonEmpty(document?.task?.firstDecision) || !nonEmpty(document?.task?.nextAction) || !nonEmpty(document?.task?.scanNarrative)) {
    errors.push('task.primary, task.firstDecision, task.nextAction y task.scanNarrative son obligatorios');
  }
  if (!Array.isArray(document?.density?.regions) || document.density.regions.length === 0) errors.push('density.regions es obligatorio');
  else document.density.regions.forEach((region, index) => {
    if (!['compact', 'comfortable', 'expanded'].includes(region?.mode)) errors.push(`density.regions[${index}].mode no es válido`);
    if (!nonEmpty(region?.reason)) errors.push(`density.regions[${index}].reason es obligatorio`);
  });
  if (!nonEmpty(document?.visualWeights?.dominant)) errors.push('visualWeights.dominant es obligatorio');

  const composition = document?.composition;
  if (!nonEmpty(composition?.pattern)) errors.push('composition.pattern es obligatorio');
  if (!Array.isArray(composition?.hierarchy) || composition.hierarchy.length < 3) {
    errors.push('composition.hierarchy debe declarar al menos página → grupo → unidad/control');
  }
  if (!Array.isArray(composition?.semanticGroups) || composition.semanticGroups.length === 0) {
    errors.push('composition.semanticGroups es obligatorio');
  } else {
    const groupIds = new Set();
    const memberIds = new Set();
    composition.semanticGroups.forEach((group, index) => {
      if (!nonEmpty(group?.id)) errors.push(`composition.semanticGroups[${index}].id es obligatorio`);
      if (groupIds.has(group?.id)) errors.push(`composition.semanticGroups[${index}].id está duplicado`);
      groupIds.add(group?.id);
      if (!nonEmpty(group?.purpose)) errors.push(`composition.semanticGroups[${index}].purpose es obligatorio`);
      if (!Array.isArray(group?.itemIds) || group.itemIds.length === 0) errors.push(`composition.semanticGroups[${index}].itemIds es obligatorio`);
      else group.itemIds.forEach((itemId) => {
        if (!nonEmpty(itemId)) errors.push(`composition.semanticGroups[${index}].itemIds contiene un id vacío`);
        if (memberIds.has(itemId)) errors.push(`composition.semanticGroups reutiliza el miembro ${itemId} sin relación compartida declarada`);
        memberIds.add(itemId);
      });
      if (!Number.isInteger(group?.order)) errors.push(`composition.semanticGroups[${index}].order es obligatorio`);
      if (!['compact', 'comfortable', 'expanded'].includes(group?.density)) errors.push(`composition.semanticGroups[${index}].density no es válido`);
      if (!['proximity', 'divider', 'heading', 'surface', 'disclosure'].includes(group?.boundary)) errors.push(`composition.semanticGroups[${index}].boundary no es válido`);
      if (group?.boundary === 'surface' && !nonEmpty(group?.boundaryReason)) errors.push(`composition.semanticGroups[${index}].boundaryReason es obligatorio para surface`);
    });
  }
  const rowAnatomy = composition?.rowAnatomy;
  if (rowAnatomy?.shared !== true) errors.push('composition.rowAnatomy.shared debe ser true');
  for (const key of ['label', 'helper', 'valueOrControl', 'state', 'action']) {
    if (!nonEmpty(rowAnatomy?.[key])) errors.push(`composition.rowAnatomy.${key} es obligatorio`);
  }
  const relationships = composition?.relationships;
  for (const key of ['withinGroup', 'betweenGroups', 'semanticOrder']) {
    const value = relationships?.[key];
    if (!(Array.isArray(value) ? value.length > 0 : nonEmpty(value))) errors.push(`composition.relationships.${key} es obligatorio`);
  }
  const boundaryPolicy = composition?.boundaryPolicy;
  if (boundaryPolicy?.oneMechanismPerLevel !== true) errors.push('composition.boundaryPolicy.oneMechanismPerLevel debe ser true');
  if (!nonEmpty(boundaryPolicy?.default)) errors.push('composition.boundaryPolicy.default es obligatorio');
  if (!['none', 'selective', 'structural'].includes(boundaryPolicy?.surfaceUsage)) errors.push('composition.boundaryPolicy.surfaceUsage debe ser none, selective o structural');
  if (boundaryPolicy?.surfaceUsage !== 'none' && !nonEmpty(boundaryPolicy?.surfaceReason)) errors.push('composition.boundaryPolicy.surfaceReason es obligatorio cuando existe surface usage');
  const contentBudget = composition?.contentBudget;
  if (contentBudget?.status !== 'PASS') errors.push('composition.contentBudget.status debe ser PASS');
  if (contentBudget?.deletionPass !== true) errors.push('composition.contentBudget.deletionPass debe ser true');
  if (contentBudget?.redundancyCheck !== true) errors.push('composition.contentBudget.redundancyCheck debe ser true');
  if (!Array.isArray(contentBudget?.roles) || contentBudget.roles.length === 0) errors.push('composition.contentBudget.roles es obligatorio');
  else contentBudget.roles.forEach((role, index) => {
    if (!nonEmpty(role?.role)) errors.push(`composition.contentBudget.roles[${index}].role es obligatorio`);
    if (!Number.isInteger(role?.count) || role.count < 0) errors.push(`composition.contentBudget.roles[${index}].count debe ser un entero no negativo`);
    if (!nonEmpty(role?.keepReason)) errors.push(`composition.contentBudget.roles[${index}].keepReason es obligatorio`);
  });
  const scanTest = composition?.scanTest;
  if (scanTest?.status !== 'PASS') errors.push('composition.scanTest.status debe ser PASS');
  for (const key of ['firstGlance', 'firstDecision', 'nextAction', 'evidence']) {
    if (!nonEmpty(scanTest?.[key])) errors.push(`composition.scanTest.${key} es obligatorio`);
  }

  const beforeAfter = document?.beforeAfter;
  if (beforeAfter?.sameFixture !== true) errors.push('beforeAfter.sameFixture debe ser true');
  if (beforeAfter?.sameViewport !== true) errors.push('beforeAfter.sameViewport debe ser true');
  for (const key of ['authority', 'implemented']) {
    if (!nonEmpty(beforeAfter?.[key])) errors.push(`beforeAfter.${key} es obligatorio`);
  }
  if (document.mode === 'refactor' && !nonEmpty(beforeAfter?.current)) {
    errors.push('beforeAfter.current es obligatorio para refactor');
  }

  for (const dimension of dimensions) {
    const item = document?.rubric?.[dimension];
    if (item?.status !== 'PASS' && !(item?.status === 'NA' && nonEmpty(item?.reason))) {
      errors.push(`rubric.${dimension}.status debe ser PASS o NA con reason`);
    }
    if (!nonEmpty(item?.evidence)) errors.push(`rubric.${dimension}.evidence es obligatorio`);
  }
  if (document?.reviewMode === 'delegated') {
    const reviewers = ['composition', 'visual', 'flow'].map((role) => document?.reviews?.[role]?.reviewer).filter(nonEmpty);
    if (new Set(reviewers).size !== 3) errors.push('reviewMode delegated requiere tres revisores distintos para composition, visual y flow');
  }

  for (const role of ['composition', 'visual', 'flow']) {
    const review = document?.reviews?.[role];
    if (review?.status !== 'PASS') errors.push(`reviews.${role}.status debe ser PASS`);
    if (review?.independentPass !== true) errors.push(`reviews.${role}.independentPass debe ser true`);
    if (!nonEmpty(review?.reviewer)) errors.push(`reviews.${role}.reviewer es obligatorio`);
    if (!nonEmpty(review?.evidence)) errors.push(`reviews.${role}.evidence es obligatorio`);
  }

  if (document.mode === 'refactor') {
    if (document?.behaviorPreserved !== true) errors.push('behaviorPreserved debe ser true para un refactor');
    if (document?.functionalInventory?.status !== 'PASS') errors.push('functionalInventory.status debe ser PASS');
    if (!nonEmpty(document?.functionalInventory?.diff)) errors.push('functionalInventory.diff es obligatorio');
  }
  if (!nonEmpty(beforeAfter?.notes)) errors.push('beforeAfter.notes es obligatorio');

  for (const [index, exception] of (document?.exceptions ?? []).entries()) {
    for (const key of ['id', 'scope', 'reason', 'owner', 'expiresOn', 'alternativeEvidence']) {
      if (!nonEmpty(exception?.[key])) errors.push(`exceptions[${index}].${key} es obligatorio`);
    }
  }
  if (document?.status !== 'PASS') errors.push('status debe ser PASS');
  return errors;
}

const document = readDocument();
if (!document) process.exit(1);
const errors = validate(document);
const ok = errors.length === 0;
console.log(JSON.stringify({
  schema: 'agamenon.result.v1',
  status: ok ? 'PASS' : 'FAIL',
  decision: ok ? 'La revisión visual y de flujo está completa.' : 'La revisión visual y de flujo no puede cerrar la ruta.',
  recommendation: ok ? 'Conservar el artefacto junto con la evidencia de runtime.' : 'Corregir los bloqueos antes de crear o refactorizar la ruta.',
  benefits: ['Evita confundir coherencia técnica con calidad perceptual.', 'Hace visible el patrón, la composición, la economía de copy, la densidad, el recorrido y la preservación funcional.'],
  risks: errors,
  technical_required: false,
  technical_basis: [],
  next_action: ok ? 'Ejecutar la verificación route × state × viewport × fixture.' : 'Completar el artefacto agamenon.ui-visual-review.v1.',
  evidence: file ? [{ path: path.resolve(file), label: 'Visual quality review' }] : [],
}, null, 2));
process.exitCode = ok ? 0 : 1;


