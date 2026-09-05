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
- recorrido perceptual: orientación, primera decisión, acción próxima, resultado visible y siguiente paso;
- relación entre la jerarquía visual y la secuencia de la tarea; no presentar como equivalentes decisiones que tienen
  distinto riesgo o prioridad.

## Preguntas del agente

¿La persona sabe qué pasó? ¿Puede continuar? ¿Puede corregir? ¿Puede repetir sin duplicar? ¿La acción está junto a la
decisión? ¿El resultado se ve en el lugar esperado? ¿El flujo sigue funcionando sin datos, con latencia y con permiso
insuficiente?

Una pantalla no obtiene PASS por mostrar todos sus componentes si la tarea no puede completarse y recuperarse.
Tampoco obtiene PASS si la tarea funciona pero la persona debe buscar visualmente el siguiente paso, recorrer vacíos
innecesarios o distinguir por intuición qué bloque domina. Registrar la pasada de flujo separada de la revisión visual.
