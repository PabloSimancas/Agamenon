---
name: agamenon-ui-patterns
description: Convertir componentes en composiciones de sección, template y página con contenido real y reglas de uso.
---

# UI Patterns

Patterns son soluciones de composición para problemas recurrentes; templates son estructuras de página; pages son
instancias con datos reales. Atomic Design sirve como vocabulario, no como jerarquía obligatoria.

## Cada pattern debe declarar

- problema, usuario, tarea y contexto;
- entradas, salidas, estados y reglas de selección;
- composición de componentes y regiones de layout;
- responsive/reflow, overflow y scroll owners;
- acciones, confirmaciones, errores, undo/retry y permisos;
- contenido mínimo, típico, largo, vacío y conflictivo;
- cuándo usar, cuándo no usar y cómo adaptarlo;
- evidencia en una page/template real.

Un pattern no está listo sólo por estar documentado: debe tener autoridad aprobada, contrato de slots, invariantes
geométricas, identidad observable en runtime y al menos una ruta consumidora con evidencia determinista. La ruta debe
usar el pattern real, no una composición equivalente hecha a mano.

La investigación de patrones debe indexar por problema y tarea, no sólo por nombre. Si un pattern necesita demasiadas
variantes, puede estar ocultando diferencias de negocio o una foundation ausente.

No aprobar templates con placeholders únicamente: una page real prueba resiliencia, densidad, locale y flujo.
