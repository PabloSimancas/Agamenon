<!-- AGAMENON:PLAN {"id":"{{PLAN_ID}}","investigation":"{{INVESTIGATION_ID}}","title":"{{PLAN_TITLE}}"} -->
<!-- AGAMENON:PLAN:STATUS {"status":"ready","currentSpec":null,"completed":0,"total":0} -->

# Plan {{PLAN_ID}}: {{PLAN_TITLE}}

> Este archivo es el plan concreto. El `01-roadmap-maestro.md` es únicamente el índice global y runner; no lo sustituye.

## Investigación padre

- **Investigación:** `{{INVESTIGATION_ID}}-investigacion-*`
- **Objetivo:** {{PLAN_GOAL}}
- **Estado:** derivado automáticamente por `plan next`, `archive` y `plan checkpoint`.

## Alcance del plan

- **Incluye:** <resultado verificable>
- **Excluye:** <trabajo que no pertenece a este plan>
- **Archivos permitidos:** <rutas concretas o regla de alcance>
- **Verify:** <comando determinista>

## Dependencias y decisiones

- **Depende de:** <IDs o `Ninguna`>
- **Decisiones vigentes:** <contratos que las specs deben respetar>
- **Riesgos / STOP IF:** <condiciones para detenerse>

## Specs hijas

Las specs se seleccionan y reclaman desde el Master Roadmap. No se deben marcar manualmente como terminadas.

{{PLAN_SPECS}}
