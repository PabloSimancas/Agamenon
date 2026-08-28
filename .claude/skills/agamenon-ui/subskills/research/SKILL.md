---
name: agamenon-ui-research
description: Mantener la investigación verificable que fundamenta decisiones de system design sin convertir preferencias en leyes universales.
---

# UI Research

Usar cuando una regla de UI necesita fundamento, cuando aparece una tecnología nueva o cuando una excepción quiere
convertirse en política. Leer [research-register.md](../../references/research-register.md) antes de agregar una
fuente.

## Procedimiento

1. Formular la pregunta y el alcance: plataforma, población, tarea, riesgo y fase del ciclo.
2. Buscar primero normas, especificaciones y artículos originales; después revisiones y guías de práctica.
3. Registrar URL/DOI, fecha de consulta, tipo de evidencia, afirmación exacta, limitaciones y traducción a gate.
4. Separar `MUST` normativo, `SHOULD INFORM` empírico y `RECOMMENDED` heurístico.
5. No generalizar WCAG a aplicaciones nativas, leyes de laboratorio a todos los usuarios ni una guía de proveedor a
   una obligación universal.
6. Actualizar el registro sólo con una decisión trazable; conservar la fuente anterior si cambia de versión.

## Salida mínima

- pregunta y contexto;
- fuentes primarias y calidad de cada una;
- afirmaciones apoyadas y desconocidos;
- regla propuesta, fuerza (`MUST`, `SHOULD`, `MAY`), owner y verificación;
- impacto en manifest, fixtures, tests o evidencia.

La investigación informa el juicio del agente; no reemplaza la evidencia del proyecto consumidor.
