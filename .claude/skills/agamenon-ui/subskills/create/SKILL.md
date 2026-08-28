---
name: agamenon-ui-create
description: Crear una pantalla sólo después de auditar, clasificar, resolver autoridad y cerrar las capacidades reutilizables necesarias.
---

# UI Create

Es el punto de entrada obligatorio para crear una página o ruta. No empieza por JSX, markup, CSS ni una primitive.

## Gate

Ejecutar:

```text
agamenon ui create --file <manifest> --route <route>
```

Interpretar la decisión así:

- `BOOTSTRAP_REQUIRED` → cargar `bootstrap` y construir el mínimo system design;
- `INTENT_REQUIRED` → cargar `intent`, completar y aprobar el brief HTML inicial;
- `AUTHORITY_REQUIRED` → cargar `authority` y detener la implementación;
- `CLASSIFICATION_REQUIRED` → completar la clasificación de reusable capability;
- `EXPANSION_REQUIRED` → cargar `expand` y cerrar la fuente compartida;
- `SCREEN_READY` → implementar la ruta consumidora;
- `AUDIT_REQUIRED` → reparar el manifiesto y volver al inicio.

## Implementación permitida

Con `SCREEN_READY`:

1. leer el brief aprobado, la autoridad, shell, pattern, fixture, estados, viewports e invariantes;
2. preservar comportamiento de negocio, navegación, persistencia, permisos y contratos API;
3. usar tokens, primitives y components canónicos;
4. mantener la composición específica de ruta local hasta que otra ruta demuestre reutilización;
5. ejecutar evidencia route-level, no sólo snapshots aislados;
6. cerrar con `agamenon ui verify` y `agamenon ui improve` cuando corresponda.

Si durante la implementación aparece una capacidad faltante, volver a `EXPANSION_REQUIRED`; no continuar con un
override local.
