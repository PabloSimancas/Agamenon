---
name: agamenon-ui-init
description: Inicializar un system design agnóstico con contexto, capas, autoridades, rutas, estados, fixtures y plan de medida.
---

# UI Init

Usar antes de crear una primitiva o copiar un componente a un proyecto. El objetivo no es generar una biblioteca
visual: es crear un contrato que impida decisiones ciegas.

## Debe caracterizar

- usuarios, tareas, resultado de éxito y costo del error;
- plataforma, input, viewport/floor, densidad, idioma, zoom, sesión y permisos;
- datos realistas, estados async, ausencia, error, offline y recuperación;
- rutas/superficies, autoridad visual, reglas de negocio y fuentes existentes;
- siete capas: foundations, tokens, core systems, components, patterns, guidelines, governance.

## Debe producir

1. manifiesto de siete capas y owner único por decisión;
2. matriz `route × viewport × state × fixture` esperada;
3. contrato de layout/flujo con scroll owners, reflow y acciones alcanzables;
4. registro de authorities, adapter, fixtures, versión y hash;
5. riesgos clasificados por capacidad, composición, flujo, runtime o gobernanza;
6. métricas de efectividad, eficiencia, satisfacción y accesibilidad;
7. gates y excepciones con owner, vencimiento y prueba alternativa.

## Preguntas de detención

No continuar si no se sabe quién usa la pantalla, qué tarea resuelve, quién decide el lenguaje visual o cómo se
reproducen datos/tiempo/locale/sesión. En ese caso devolver `EXPANSION_REQUIRED` y no inventar componentes.

Ejecutar `agamenon ui init` y luego `agamenon ui audit`; el JSON es la autoridad mecánica, esta subskill aporta la
decisión semántica.
