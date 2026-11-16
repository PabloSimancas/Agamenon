---
name: agamenon
description: Orquesta Agamenon para entender contexto de negocio, planificar, probar, mejorar y preparar releases con gates deterministas y comunicación ejecutiva. Úsala cuando el trabajo requiera cambios de software, diagnóstico reproducible, pruebas, feedback de una instancia o preparación de producción.
---

# Agamenon

Usar el CLI de Agamenon como arnés principal. La skill coordina el flujo; no duplica sus reglas ni sustituye sus comprobaciones deterministas.

## Distribución

En un proyecto consumidor, preferir la dependencia local:

`npm install --save-dev agamenon`

Ejecutar la CLI con `npx --no-install agamenon ...`. La instalación global sólo es una comodidad y no debe sustituir la versión fijada del repositorio.

## Skills por módulo

Cada módulo público tiene una skill raíz distribuible y seleccionable: `agamenon-setup`, `agamenon-spec`,
`agamenon-test`, `agamenon-release`, `agamenon-improve`, `agamenon-ui` y `agamenon-output`. Esta skill raíz
coordina el método completo; usa la skill del módulo cuando la tarea queda acotada a una capacidad concreta.
El catálogo canónico está en [docs/agamenon/skills.md](../../docs/agamenon/skills.md).

## Filosofía de contexto

Agamenon trata los archivos de agente como un kernel y un mapa, no como un manual completo. El archivo raíz debe contener sólo propósito, precedencia, autoridad, enrutamiento, seguridad, evidencia, gates y un mapa breve del proyecto; las reglas de negocio, arquitectura, operaciones, verificación, seguridad detallada e historial tienen un dueño canónico en la documentación o en una herramienta ejecutable.

La referencia operativa es `.agamenon/context-policy.json` y el índice de carga progresiva es `.agamenon/context-map.json`. El objetivo inicial del archivo raíz es aproximadamente 100 líneas y 1.200 palabras; 140 líneas o 1.800 palabras son umbrales de advertencia, no límites universales. Una advertencia nunca autoriza borrar una regla importante.

Cada regla que permanezca en el contexto raíz debe poder responder: cuándo aplica, qué exige, cómo se verifica, quién es la fuente o dueño y qué excepción o escalamiento existe. Si un requisito puede expresarse como esquema, tipo, test, lint, policy o gate, se prefiere esa forma determinista y el Markdown conserva sólo el enlace o la decisión.

`CLAUDE.md` y `GEMINI.md` son entradas de compatibilidad; `AGENTS.md` es el kernel y mapa principal. No se deben copiar manuales entre los tres archivos. La IA puede compactar y reubicar contenido sólo cuando el destino canónico, la procedencia y la verificación quedan explícitos; ante ambigüedad conserva el original y reporta la decisión pendiente.

## Init con corrección de contexto

El init tiene dos capas obligatorias:

1. El CLI ejecuta la capa determinista: normaliza capitalización y bloques administrados, crea la política y el mapa, detecta fuentes canónicas, audita longitud, historial, duplicación aparente y reglas candidatas, y actualiza el perfil del proyecto.
2. La IA ejecuta la capa semántica: lee el JSON de auditoría y el mapa, entiende el dominio, decide qué regla pertenece al kernel o a cada fuente canónica, conserva procedencia, escribe enlaces cortos y vuelve a auditar. No inventa documentos de negocio ni mueve reglas ambiguas.

Comandos de control:

`npx --no-install agamenon setup context audit --json`

`npx --no-install agamenon setup context apply --json`

`setup context apply` sólo aplica reparaciones mecánicas y vuelve a crear los tres perfiles de agente; no equivale a una autorización para reescribir reglas de negocio. Después de cualquier compactación semántica, ejecutar de nuevo `setup context audit --json`, `setup audit --json` y `doctor --json`.

## Regla de salida

Toda operación debe terminar con un resultado `agamenon.result.v1` y pasar por `output lint`. Comunicar siempre, en este orden:

1. estado, decisión y recomendación;
2. tabla breve de beneficios y riesgos;
3. justificación técnica solo si cambia la decisión;
4. siguiente acción o bloqueo.

Usar `output render` para la respuesta. Mantener código, trazas, logs y detalle completo como artefactos. `compact`, `standard` y `deep` solo cambian la cantidad de detalle; nunca eliminan el bloque ejecutivo inicial.

## Flujo

Antes de cualquier operación planificada o cambio de UI, hacer un preflight con una única CLI canónica:
`npx --no-install agamenon setup doctor --json`, `doctor --json`, `spec doctor --json-out` y
`plan validate --json`. Si hay deriva en `AGENTS.md`, `CLAUDE.md` o `GEMINI.md`, un error de esquema/linaje,
una spec activa huérfana o una CLI local distinta de la instalada, el estado es `BLOCKED`: se puede diagnosticar
y reparar el arnés, pero no abrir, reclamar, aplicar ni continuar una unidad de trabajo.

1. Identificar el proyecto y ejecutar `setup audit --json` y `setup context audit --json`. Si el arnés está incompleto, ejecutar `setup init --strict` y detenerse si falla.
2. Ejecutar `setup context apply --json` cuando falten la política, el mapa o los perfiles. Leer sus `actions`; aplicar la compactación semántica sólo con evidencia, destino canónico y procedencia.
3. Si la auditoría reporta documentos legacy, leer el plan de `setup migrate --legacy --json`; aplicar sólo después de confirmar que no hay conflictos. `setup migrate --agents --apply` es la reparación segura del perfil de agentes.
4. Para cambios de alcance incierto, usar `spec doctor`, `spec next` o el plan existente antes de editar.
5. Ejecutar la prueba más estrecha que pueda falsar el cambio. La jerarquía de suites separa el perfil de profundidad del alcance:

   `node agamenon-cli.js test suites validate --json-out`

   `node agamenon-cli.js test plan --suite fast|business:<dominio>|critical|full --json-out`

   `node agamenon-cli.js test run --domain <dominio> --json-out`

   `node agamenon-cli.js test run --impact --json-out`

   `node agamenon-cli.js test run --profile fast|balanced|full --json-out`

   `--suite`, `--domain`, `--level` y `--impact` seleccionan pruebas programáticas, outcomes de negocio y dependencias cruzadas. `--profile` controla la profundidad heredada; `--cmd "<comando>"` queda para una suite explícita excepcional.

6. Registrar fricción reproducible con `improve feedback` y distinguir `scope: instance` de `scope: core`. No convertir un caso aislado en una regla global sin evidencia.
7. Antes de release, ejecutar `release check --cmd "<suite>"` cuando se requiera una suite explícita. Un PASS solo habilita solicitar autorización; nunca publica por sí mismo.
8. Renderizar el resultado final:

   `node agamenon-cli.js output render --file <resultado.json>`

## Contratos mínimos

Los comandos deterministas son la fuente de verdad para estado, exit code, archivos, linaje, claims, artefactos y gates. La IA puede interpretar el contexto de negocio y redactar una recomendación, pero debe conservar hechos, inferencias, hipótesis y desconocidos separados.

Feedback debe incluir `source`, `scope`, `trigger`, `symptom`, `reproduction`, `expected`, `actual` y `evidence`.

## System design agnóstico

Para fabricar, reproducir, medir o mejorar UI usa la skill `agamenon-ui`. Esa skill separa el arnés de Agamenon de
la implementación del proyecto: define las siete capas, el contrato mínimo de layout y flujo, la unidad
`route × viewport × state × fixture`, el formato de evidencia y los roles de agente. La CLI complementaria es
`agamenon ui init|audit|verify|improve`. No copies tokens, componentes, patrones ni reglas de negocio del proyecto
consumidor al método Agamenon.

## Límites

- No hacer commit, push, deploy ni publicar sin autorización explícita.
- No ocultar un fallo recortando el log; guardar el log y mostrar solo su referencia.
- No ejecutar `release publish`: el adaptador de destino y la autorización deben ser explícitos.
- El envío remoto de feedback y la API Hub todavía no existen; registrar feedback local y consultar `docs/agamenon/feedback-future.md` para el diseño reservado.
- Si una herramienta determinista puede resolver una comprobación, ejecutarla antes de pedir una interpretación a la IA.
- Tras modificar código, ejecutar `graphify update .` y consultar el grafo para preguntas de arquitectura.
