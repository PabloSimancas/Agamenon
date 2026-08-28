---
name: agamenon-ui-flow
description: Diseñar y evaluar el flujo de negocio, estados, feedback, navegación, recuperación y conducta del usuario.
---

# UI Flow

El flujo es parte del system design aunque sus reglas pertenezcan al proyecto consumidor. Aquí se evita que una UI
visualmente correcta falle al usarla.

## Contrato de tarea

- trigger, precondiciones, actor, datos y objetivo;
- pasos y decisiones, incluyendo cancelación, back, refresh, re-entry y repetición;
- loading, empty, error, restricted, offline, submitting, success y retry;
- validación antes/después, prevención de errores y mensajes accionables;
- feedback visible y asociado al objeto modificado;
- idempotencia, duplicados, undo/rollback o confirmación según riesgo;
- navegación, foco, persistencia de selección y retorno al contexto.

## Preguntas del agente

¿La persona sabe qué pasó? ¿Puede continuar? ¿Puede corregir? ¿Puede repetir sin duplicar? ¿La acción está junto a la
decisión? ¿El resultado se ve en el lugar esperado? ¿El flujo sigue funcionando sin datos, con latencia y con permiso
insuficiente?

Una pantalla no obtiene PASS por mostrar todos sus componentes si la tarea no puede completarse y recuperarse.
