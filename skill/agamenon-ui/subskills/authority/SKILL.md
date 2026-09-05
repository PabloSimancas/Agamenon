---
name: agamenon-ui-authority
description: Registrar autoridad reusable de layout-family o pattern, su linaje de ruta, estados, viewports, fixtures y restricciones antes de implementar UI.
---

# UI Authority

Esta subskill resuelve el bloqueo `AUTHORITY_REQUIRED` después del gate humano del showroom. La autoridad primaria es
reusable: una `layout-family` o un `pattern/template`. No aprueba por intuición ni convierte la implementación actual
en autoridad visual.

El proyecto debe tener un registro activo de autoridad y declarar su ruta canónica;
los artefactos fuera de `activeAuthorities` sólo son candidates o historial, incluso si un contrato antiguo dice
`approved`.

El brief HTML de intención debe estar completo y aprobado antes de resolver la autoridad. El brief define la dirección
conceptual del producto; la autoridad reusable define las restricciones espaciales o la composición que varias rutas
pueden consumir. El contrato de ruta define la instancia concreta y sus excepciones. Son artefactos distintos.

## Resolución de autoridad

1. **Layout-family:** aprobar el esqueleto espacial reusable: shell, contenedor, columnas, superficies, scroll, reflow y alcanzabilidad.
2. **Pattern/template:** aprobar la composición reusable para una tarea: grupos, anatomía, fronteras, jerarquía, copy, acciones y estados.
3. **Ruta conforme:** seleccionar una family/pattern aprobado y registrar `authorityLineage`; no pedir una nueva aprobación visual.
4. **Ruta excepcional:** si crea o rompe una family/pattern, registrar `routeOverride` con motivo, owner, vencimiento y evidencia, y volver al showroom.
5. **Primitiva/componente:** registrar contrato técnico y consumidor pattern; nunca elevarlo a autoridad visual independiente.

## Secuencia

1. Inventariar la ruta, superficie, usuario, tarea, estados y viewports.
2. Cargar la autoridad reusable existente en `ui-review-board.html` o preparar allí una propuesta de family/pattern.
3. Solicitar revisión y correcciones de la persona responsable; mientras el item reusable sea draft, pending o changes-requested devolver `SHOWROOM_REQUIRED`.
4. Seleccionar la autoridad aprobada y comprobar que el pattern es compatible con la tarea.
5. Registrar `authorityLineage`: `layoutFamily`, `pattern`, `shell`, versión, owner, hash y recibo de aprobación.
6. Registrar contract de ruta, fixture, estados, viewports, runtime preflight, invariantes geométricas, máscaras mínimas y restricciones negativas.
7. Validar que la ruta no quede duplicada ni sin estado obligatorio; cualquier diferencia debe ser `routeOverride` explícito.
8. Entregar la entrada lista para que `agamenon ui create --mode create|refactor` pueda continuar.

## Límites

- Un screenshot conveniente no es autoridad; es evidencia hasta que se registra como family/pattern aprobado.
- Un draft no autoriza refactorización.
- Una aprobación reusable autoriza su adopción, no una migración ciega: cada ruta conserva contrato y verificación.
- Una aprobación de primitive/component no autoriza a usarla en cualquier composición.
- No actualizar una autoridad aprobada sin registro explícito de cambio.
- La autoridad define layout/composición; las reglas de negocio y los adaptadores pertenecen al consumidor.
