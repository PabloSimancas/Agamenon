---
name: agamenon-setup
description: Instalar, inicializar, auditar y reparar el arnés Agamenon en un proyecto consumidor sin inventar reglas de negocio.
---

# Agamenon Setup

Usar cuando el proyecto necesite instalar o reparar Agamenon. Esta skill guía el onboarding; la CLI es la fuente de verdad para archivos, estados y gates.

## Flujo mínimo

1. Instalar la dependencia local: `npm install --save-dev agamenon`.
2. Ejecutar `npx --no-install agamenon init` para crear o actualizar el kernel, el mapa, la policy, las suites y las skills administradas.
3. Cuando el proyecto requiera el arnés completo, ejecutar `npx --no-install agamenon setup init --strict`; instala o verifica RTK, Graphify e integración del proyecto.
4. Confirmar con `npx --no-install agamenon setup audit --json` y `npx --no-install agamenon setup doctor --json`.

## Contexto y migración

- Auditar antes de cambiar: `setup context audit --json`.
- Aplicar solo reparaciones mecánicas: `setup context apply --json`.
- Migrar agentes o documentos únicamente con el plan y `--apply` explícito.
- Si faltan herramientas, `--no-tools` y `--no-graphify` sirven para diagnosticar, pero no convierten el setup en PASS.

## Límites

`init` es idempotente, actualiza solo archivos administrados y conserva contenido ajeno. No reubicar reglas ambiguas ni inventar una fuente de negocio. La evidencia debe conservar el JSON de auditoría y pasar por `output lint`.

Lee [docs/agamenon/distribution.md](../../docs/agamenon/distribution.md) para distribución y [docs/agamenon/context-philosophy.md](../../docs/agamenon/context-philosophy.md) para la corrección semántica del contexto.
