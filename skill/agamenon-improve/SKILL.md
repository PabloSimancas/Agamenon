---
name: agamenon-improve
description: Detectar fallos o fricción reproducible, registrar feedback y convertir mejoras confirmadas en trabajo gobernado.
---

# Agamenon Improve

Usar cuando una persona reporte una carencia, una regresión o una oportunidad de mejora. La skill registra primero; no convierte automáticamente una intuición en regla global.

## Flujo

1. Ejecutar `npx --no-install agamenon improve scan` para señales mecánicas.
2. Confirmar el síntoma con contexto y reproducirlo.
3. Registrar `improve feedback --json <payload>` con `source`, `scope`, `trigger`, `symptom`, `reproduction`, `expected`, `actual` y `evidence`.
4. Clasificar `scope: instance` o `scope: core`: corregir primero una instancia; elevar al núcleo solo con evidencia repetida y una spec.
5. Verificar la corrección y conservar el vínculo entre feedback, diff y recibo.

No cambiar baselines para ocultar drift, no borrar feedback y no afirmar mejora sin comparación antes/después. Consulta [docs/agamenon/feedback-future.md](../../docs/agamenon/feedback-future.md) para los límites del feedback remoto.
