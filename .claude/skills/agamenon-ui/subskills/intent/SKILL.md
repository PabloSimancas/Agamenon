---
name: agamenon-ui-intent
description: Capturar y consumir en HTML la filosofía macro, el objetivo, el tono y las referencias del cliente antes de definir un system design.
---

# UI Intent Brief

Usar al iniciar o reorientar un proyecto UI. El brief HTML registra la intención conceptual que el cliente quiere
mantener; no es un template de pantalla, una primitive, un componente ni una autoridad visual de ruta.

## Flujo

1. Ejecutar `agamenon ui init` para crear el manifiesto y `docs/ui-intent.html`.
2. Completar el documento con la voz del cliente: objetivo macro, persona y contexto, filosofía, tono, dirección
   visual, límites y criterio de éxito.
3. Incorporar de 1 a 5 páginas visuales de muestra reales como imágenes o enlaces. Traducir cada referencia a texto:
   qué comunica, qué conservar y evitar en composición, densidad, jerarquía, recorrido, ritmo, iconografía y tono, y
   por qué; nunca copiar una imagen literalmente ni convertirla en baseline automáticamente. El placeholder no cuenta
   y una sexta referencia bloquea el brief.
4. Mantener dentro del documento el suelo general de Agamenon: contenido alcanzable, dueño de scroll, ausencia de
   overflow horizontal accidental, reflow, foco no obstruido, acciones contextualizadas, estados y recuperación.
   La sección de invariantes debe conservar sus marcadores `data-agamenon-invariant`; son el vínculo verificable con
   el contrato general y no una lista estética editable.
5. Retirar los placeholders, registrar la aprobación y sincronizar `data-agamenon-intent-status="approved"` con
   `intentDocument.status` del manifiesto.
6. Ejecutar `agamenon ui audit`; el resultado se consume antes de `ui create`, bootstrap, authority y expansión.

## Límites

- El brief define dirección y criterios de decisión, no tokens, grids, componentes, markup ni CSS.
- Una referencia visual no sustituye autoridad reusable de family/pattern, `authorityLineage`, fixture, estados,
  viewports ni evidencia runtime.
- Las invariantes generales no pueden relajarse por una preferencia estética; una excepción necesita alcance, owner,
  vencimiento y evidencia alternativa.
- Si la intención es ambigua, devolver `INTENT_REQUIRED` o `AUTHORITY_REQUIRED`; no inventar una filosofía.

## Consumo posterior

El agente debe leer el brief durante `audit`, `bootstrap`, `authority`, `expand`, `create` e `improve`, separar la
intención del cliente de las decisiones concretas del proyecto y dejar trazabilidad de qué principio o límite motivó
cada decisión del system design.
