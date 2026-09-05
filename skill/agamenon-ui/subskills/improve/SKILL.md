---
name: agamenon-ui-improve
description: Mejorar un system design usando evidencia, clasificación por capa, control de regresión y versionamiento.
---

# UI Improve

Mejorar no es añadir componentes hasta que una captura parezca correcta. Es reducir una brecha demostrada sin romper
otras celdas ni perder el contexto de la tarea.

## Algoritmo

1. reproducir el fallo con la misma celda y fixture, incluyendo la captura del estado actual y su contenido real;
2. comprobar que el brief HTML de intención sigue vigente y distinguir síntoma de causa y ubicar la capa dueña;
3. elegir la palanca mínima: constraint, token, primitive, component, pattern, layout, flow, adapter o governance;
   si la palanca cambia una composición compartida, actualizar primero su propuesta en el showroom;
4. formular una hipótesis y una métrica antes de editar; si el síntoma es visual, declarar patrón, grupos, economía
   de copy, fronteras, orientación, densidad, recorrido, jerarquía, proximidad o confort afectados;
5. cambiar una fuente de verdad, no un override paralelo;
6. verificar la celda corregida y las dependencias transitivas;
7. comparar antes/autoridad/después y registrar trade-offs, excepciones y riesgo;
8. versionar, deprecar y migrar si cambia el contrato; mantener la aprobación reusable por family/pattern y exigir
   `routeOverride` sólo para desviaciones antes de una migración amplia.

## Regla de decisión

- composición rota → layout/pattern;
- acción distante o inalcanzable → layout/flow;
- feedback/recuperación ausente → flow;
- mecánica repetida defectuosa → primitive/component;
- drift entre productos → governance/tokens;
- evidencia no determinista → fixture/adapter/runtime.
- intención ambigua o desactualizada → brief/intent antes de cambiar la implementación;
- pantalla correcta pero difícil de escanear → quality contract + pattern/layout, no una primitive nueva;
- grupos sin sentido, cards decorativas o copy redundante → composition contract + pattern, no un fondo o contenedor local;
- campos demasiado grandes, vacíos repetidos o acción lejana → density/scanPath/actionLocality, con evidencia de tarea;
- iconos o pesos dispares → icon grammar/foundations/governance, no sustituciones locales aisladas.

El reporte debe proponer primero la brecha más frecuente y severa. No actualizar baselines para ocultar drift.
