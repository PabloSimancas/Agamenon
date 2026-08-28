---
name: agamenon-ui-improve
description: Mejorar un system design usando evidencia, clasificación por capa, control de regresión y versionamiento.
---

# UI Improve

Mejorar no es añadir componentes hasta que una captura parezca correcta. Es reducir una brecha demostrada sin romper
otras celdas ni perder el contexto de la tarea.

## Algoritmo

1. reproducir el fallo con la misma celda y fixture;
2. comprobar que el brief HTML de intención sigue vigente y distinguir síntoma de causa y ubicar la capa dueña;
3. elegir la palanca mínima: constraint, token, primitive, component, pattern, layout, flow, adapter o governance;
4. formular una hipótesis y una métrica antes de editar;
5. cambiar una fuente de verdad, no un override paralelo;
6. verificar la celda corregida y las dependencias transitivas;
7. comparar antes/después y registrar trade-offs, excepciones y riesgo;
8. versionar, deprecar y migrar si cambia el contrato.

## Regla de decisión

- composición rota → layout/pattern;
- acción distante o inalcanzable → layout/flow;
- feedback/recuperación ausente → flow;
- mecánica repetida defectuosa → primitive/component;
- drift entre productos → governance/tokens;
- evidencia no determinista → fixture/adapter/runtime.
- intención ambigua o desactualizada → brief/intent antes de cambiar la implementación;

El reporte debe proponer primero la brecha más frecuente y severa. No actualizar baselines para ocultar drift.
