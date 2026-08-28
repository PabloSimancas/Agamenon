---
name: agamenon-ui-components
description: Diseñar componentes compuestos con contexto, estados, comportamiento y límites de composición explícitos.
---

# UI Components

Un componente reúne primitivas para una responsabilidad de interfaz estable. Debe ser reutilizable sin volverse una
mini-página ni absorber reglas de negocio que pertenecen al consumidor.

## Debe declarar

- problema recurrente y contextos válidos;
- partes internas, slots, regiones extensibles y ownership del layout local;
- datos, eventos, loading/empty/error/success y estados de permisos;
- jerarquía, acción primaria/secundaria y relación entre control y objeto afectado;
- comportamiento de keyboard/focus, responsive, overflow y contenido largo;
- contrato visual/behavioral, ejemplos representativos y anti-ejemplos;
- pruebas aisladas y pruebas de composición en template/page.

## Decisión de reutilización

Reutilizar cuando se repiten intención, interacción y contrato; no sólo markup o color. Si dos componentes comparten
apariencia pero no semántica, mantenerlos separados. Si divergen por excepciones continuas, revisar el contrato antes
de agregar props.

Antes de crear o extenderlo, comprobar si la necesidad es sólo un token, una restricción de layout o una composición
de pattern. Un componente nuevo debe tener owner, fuente de tokens, anatomía, API, matriz de estados, accesibilidad,
ejemplos/anti-ejemplos, pruebas y consumidor objetivo. Un componente aprobado no autoriza a usarlo en cualquier
layout: la composición debe pasar `ui verify`.

No dejar tokens, colores, tamaños, shell ni reglas de negocio dentro de una pantalla para compensar una carencia del
componente. Si la necesidad aparece en una sola ruta, mantenerla como composición local hasta que exista evidencia
de reutilización.
