---
name: agamenon-test
description: Diagnosticar, diseñar, seleccionar y ejecutar pruebas técnicas, de negocio y de usuario con evidencia fresca y reproducible.
---

# Agamenon Test

Usar para demostrar que un cambio funciona en el resultado que importa, no solo que una función o selector responde.

## Flujo

1. Diagnosticar: `npx --no-install agamenon test diagnose --json-out`.
2. Declarar resultados y casos en la matriz: `test design --file <matriz.json> --json-out`.
3. Inicializar y validar suites: `test suites init`, `test suites validate --json-out`.
4. Seleccionar el alcance mínimo que pueda falsar el riesgo: `test plan --suite|--domain|--impact`.
5. Ejecutar de forma reproducible: `test run --profile fast|balanced|full` o el selector de suite.
6. Antes de cerrar, ejecutar `release check --json-out`; si cambia el diff, repetir la prueba.

## Suelo de confianza

Cada resultado crítico cubre camino feliz, rechazo principal, permisos cuando aplique, persistencia/integración, repetición o reintento y feedback visible. Un flujo de usuario necesita un caso `business` y, cuando sea visible, `e2e` o una justificación equivalente.

Nunca afirmar PASS sin comando exacto, exit code, recibo fresco ligado al diff y evidencia observable.
