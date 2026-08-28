---
name: agamenon-ui-init
description: Inicializar un system design agnóstico con contexto, capas, autoridades, rutas, estados, fixtures y plan de medida.
---

# UI Init

Usar antes de crear una primitiva, copiar un componente o modificar una pantalla. El objetivo no es generar una
biblioteca visual: es crear un brief de intención y un contrato que impidan decisiones ciegas.

## Debe caracterizar

- usuarios, tareas, resultado de éxito y costo del error;
- plataforma, input, viewport/floor, densidad, idioma, zoom, sesión y permisos;
- datos realistas, estados async, ausencia, error, offline y recuperación;
- rutas/superficies, autoridad visual, reglas de negocio y fuentes existentes;
- siete capas: foundations, tokens, core systems, components, patterns, guidelines, governance.

Antes de traducir esa caracterización a tokens o componentes, completar `docs/ui-intent.html` con la filosofía macro
del cliente, el objetivo, el tono, la dirección visual, las referencias y los límites del proyecto. Consumir las
imágenes por su significado explicado en texto; el brief no es un template ni una autoridad de ruta.

## Debe producir

1. manifiesto de siete capas y owner único por decisión;
2. brief HTML de intención inicial, retirando placeholders y registrando aprobación;
3. matriz `route × viewport × state × fixture` esperada;
4. contrato de layout/flujo con scroll owners, reflow y acciones alcanzables;
5. registro de authorities, adapter, fixtures, versión y hash;
6. riesgos clasificados por capacidad, composición, flujo, runtime o gobernanza;
7. métricas de efectividad, eficiencia, satisfacción y accesibilidad;
8. gates y excepciones con owner, vencimiento y prueba alternativa.

## Preguntas de detención

No continuar si no se sabe quién usa la pantalla, qué tarea resuelve, cuál es la intención macro, quién decide el
lenguaje visual o cómo se reproducen datos/tiempo/locale/sesión. En ese caso devolver `INTENT_REQUIRED` o
`EXPANSION_REQUIRED` y no inventar componentes.

Ejecutar `agamenon ui init` y luego `agamenon ui audit`; el JSON es la autoridad mecánica, esta subskill aporta la
decisión semántica.
