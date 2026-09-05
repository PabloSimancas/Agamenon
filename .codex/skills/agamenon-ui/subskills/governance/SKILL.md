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
- matriz de aprobación: el usuario aprueba `layout-family` y `pattern/template`; las rutas registran linaje y sólo
  elevan una excepción cuando se apartan de la autoridad reusable;
- cada component debe declarar sus patterns/familias consumidoras o demostrar que es neutral a la composición; cada
  primitive debe estar gobernada por foundations/tokens y un contrato técnico, nunca por una página aislada;
- brief HTML de intención, con owner, versión, estado de aprobación y alcance;
- versión de contrato, adapter, tokens y componentes;
- changelog, deprecación, migración y compatibilidad;
- inventario de consumidores y cobertura de adopción;
- excepciones con id, alcance, motivo, owner, vencimiento y evidencia alternativa;
- gate de drift, parity, accesibilidad, runtime y documentación.

La gobernanza es parte del bootstrap, no una tarea posterior. El brief de intención es la fuente conceptual inicial;
no se debe duplicar su filosofía en templates, componentes o reglas locales. Cada decisión debe tener una sola fuente de verdad y
cada consumidor debe poder demostrar adopción y su linaje `route → pattern → layout-family → shell`. Las salidas generadas se regeneran desde la fuente; no se mantienen
copias manuales "en lockstep".

## Versionamiento

Versionar el contrato cuando cambian significado, estados, layout, interacción o requisitos; versionar la
implementación cuando cambia sólo una salida interna. Nunca llamar “minor” a un cambio que rompe el flujo o el API.

La gobernanza decide cuándo consolidar un componente nacido en un producto. La evidencia de uso real es necesaria,
pero no suficiente: debe existir contrato portable y costo de mantenimiento aceptable.

Al retirar una capacidad, marcarla deprecated, declarar reemplazo y migración; borrar sólo cuando no existan
consumidores. Eliminar workflows UI duplicados es una excepción de consolidación del método, no una licencia para
borrar implementación, evidencia o historia del producto.
