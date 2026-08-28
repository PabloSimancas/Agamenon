---
name: agamenon-ui-authority
description: Registrar autoridad visual, contrato de ruta, estados, viewports, fixtures y restricciones antes de implementar UI.
---

# UI Authority

Esta subskill resuelve el bloqueo `AUTHORITY_REQUIRED`. No aprueba por intuición ni convierte la implementación
actual en autoridad visual.

El brief HTML de intención debe estar completo y aprobado antes de resolver la autoridad de una ruta. El brief
define la dirección conceptual del producto; la autoridad de ruta define la composición concreta que se va a
implementar. Son artefactos distintos.

## Secuencia

1. Inventariar la ruta, superficie, usuario, tarea, estados y viewports.
2. Seleccionar un mockup exacto o un pattern/template aprobado.
3. Si sólo existe una idea, crear un draft reproducible y devolver `APPROVAL_REQUIRED`.
4. Registrar authority, hash/version, contract, shell, pattern, fixture, runtime preflight, invariantes geométricas,
   máscaras mínimas y restricciones negativas.
5. Validar que la ruta no quede duplicada ni sin estado obligatorio.
6. Entregar la entrada lista para que `agamenon ui create` pueda continuar.

## Límites

- Un screenshot conveniente no es autoridad.
- Un draft no autoriza refactorización.
- No actualizar una autoridad aprobada sin registro explícito de cambio.
- La autoridad define composición; las reglas de negocio y los adaptadores pertenecen al consumidor.
