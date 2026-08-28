---
name: agamenon-ui-governance
description: Gobernar ownership, fuentes únicas, adopción, versionamiento, excepciones, migraciones y salud del system design.
---

# UI Governance

Un system design es también un sistema socio-técnico. La consistencia no se conserva con una carpeta compartida si no
existe autoridad, adopción y evolución controlada.

## Debe existir

- owner por foundation, token, core layout, primitive, component, pattern y guideline;
- autoridad visual y de código, con reconciliación explícita;
- versión de contrato, adapter, tokens y componentes;
- changelog, deprecación, migración y compatibilidad;
- inventario de consumidores y cobertura de adopción;
- excepciones con id, alcance, motivo, owner, vencimiento y evidencia alternativa;
- gate de drift, parity, accesibilidad, runtime y documentación.

## Versionamiento

Versionar el contrato cuando cambian significado, estados, layout, interacción o requisitos; versionar la
implementación cuando cambia sólo una salida interna. Nunca llamar “minor” a un cambio que rompe el flujo o el API.

La gobernanza decide cuándo consolidar un componente nacido en un producto. La evidencia de uso real es necesaria,
pero no suficiente: debe existir contrato portable y costo de mantenimiento aceptable.
