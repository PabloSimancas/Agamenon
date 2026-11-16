---
name: agamenon-improve
description: Detectar fallos o fricción reproducible, registrar feedback y convertir mejoras confirmadas en trabajo gobernado.
---

# Agamenon Improve

Usar cuando una persona reporte una carencia, una regresión o una oportunidad de mejora. La skill registra primero; no convierte automáticamente una intuición en regla global.

## Preflight obligatorio y hard stop

Antes de interpretar una mejora o de recomendar continuar, ejecutar el preflight con una sola autoridad
de CLI, siempre mediante `npx --no-install agamenon`:

```text
npx --no-install agamenon setup doctor --json
npx --no-install agamenon doctor --json
npx --no-install agamenon spec doctor --json
npx --no-install agamenon plan validate --json
```

Los cuatro comandos deben pertenecer a la misma instalación y versión. No mezclar `node agamenon-cli.js`, una
CLI local antigua y `npx`; conservar en la evidencia la ruta, versión y procedencia que reporta `doctor`. Se
considera bloqueo global cualquier fallo de `AGENTS.md`, `CLAUDE.md` o `GEMINI.md`, esquema o linaje, plan
desactualizado, spec activa huérfana, runner inconsistente o discrepancia entre la CLI activa y el paquete instalado.

Si el preflight falla, `improve` sólo puede capturar el incidente. Debe devolver `BLOCKED`, registrar los checks
fallidos y dejar como siguiente acción reparar el arnés y repetir el mismo preflight. No puede abrir, reclamar,
aplicar ni avanzar una spec; tampoco puede autorizar una auditoría de una unidad nueva o una modificación de UI.
El feedback de un bloqueo es evidencia de diagnóstico, no una aprobación ni un PASS de trabajo.

## Flujo

1. Ejecutar el preflight anterior con la CLI canónica; si falla, detener la progresión y registrar el bloqueo exacto.
2. Ejecutar `npx --no-install agamenon improve scan` para señales mecánicas, sin tratar un marcador como prueba.
3. Confirmar el síntoma con contexto y reproducirlo sin modificar baselines ni reglas globales.
4. Registrar `npx --no-install agamenon improve feedback --json <payload>` con `source`, `scope`, `trigger`, `symptom`, `reproduction`, `expected`, `actual` y `evidence`.
5. Clasificar `scope: instance` o `scope: core`: corregir primero una instancia; elevar al núcleo solo con evidencia repetida y una spec.
6. Verificar la corrección y conservar el vínculo entre feedback, diff y recibo.

## Recuperación de un arnés bloqueado

La secuencia permitida es: capturar el feedback como `BLOCKED` → ejecutar las reparaciones mecánicas seguras de
`agamenon-setup` con la misma CLI → revisar cualquier ambigüedad semántica con la persona responsable → repetir
`setup doctor`, `doctor`, `spec doctor` y `plan validate` → recién entonces seleccionar o aplicar trabajo. Si
existe una spec huérfana, no se borra ni se marca como completada para hacer pasar el gate: se identifica su owner y
se decide explícitamente si se reclama, libera o archiva con evidencia.

No cambiar baselines para ocultar drift, no borrar feedback y no afirmar mejora sin comparación antes/después. Consulta [docs/agamenon/feedback-future.md](../../docs/agamenon/feedback-future.md) para los límites del feedback remoto.
