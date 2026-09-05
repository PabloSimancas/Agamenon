---
name: agamenon-ui-patterns
description: Convertir componentes en composiciones de sección, template y página con contenido real y reglas de uso.
---

# UI Patterns

Patterns son soluciones de composición para problemas recurrentes; templates son estructuras de página; pages son
instancias con datos reales. Atomic Design sirve como vocabulario, no como jerarquía obligatoria. El pattern/template
es la unidad primaria de aprobación visual reusable; la page es su consumidor y evidencia.

## Relación con layout y capacidades inferiores

Un pattern debe declarar la `layout-family` que consume. La layout-family resuelve restricciones espaciales; el pattern
resuelve significado, grupos, jerarquía y flujo compositivo. Las primitivas y componentes se eligen para expresar ese
pattern y no pueden introducir una composición paralela.

Una ruta conforme registra `authorityLineage` y pasa conformance; no crea un showroom item propio. Sólo se solicita
aprobación de ruta si la composición no cabe en un pattern aprobado o si cambia sus invariantes.

## Cada pattern debe declarar

- problema, usuario, tarea y contexto;
- entradas, salidas, estados y reglas de selección;
- composición de componentes y regiones de layout;
- jerarquía de página, grupos semánticos, anatomía repetida, política de fronteras y presupuesto de copy;
- responsive/reflow, overflow y scroll owners;
- acciones, confirmaciones, errores, undo/retry y permisos;
- contenido mínimo, típico, largo, vacío y conflictivo;
- cuándo usar, cuándo no usar y cómo adaptarlo;
- evidencia en una page/template real.

Un pattern no está listo sólo por estar documentado: debe tener autoridad humana aprobada en el showroom, contrato de
slots, invariantes geométricas, identidad observable en runtime y al menos una ruta consumidora con evidencia
determinista. La ruta debe usar el pattern real, no una composición equivalente hecha a mano. La page exemplar no se
convierte automáticamente en autoridad exclusiva de esa ruta.

La investigación de patrones debe indexar por problema y tarea, no sólo por nombre. Si un pattern necesita demasiadas
variantes, puede estar ocultando diferencias de negocio o una foundation ausente.

Para settings, distinguir explícitamente `settings-list` de `settings-form`: el primero compone filas compactas y
homogéneas de preferencias; el segundo compone una edición coordinada con orden y acciones de formulario. No aceptar
cards o campos grandes como patrón por defecto si no existe una razón de tarea, riesgo o modalidad de entrada.

No aprobar templates con placeholders únicamente: una page real prueba resiliencia, densidad, locale y flujo.
