# Filosofía de contexto de Agamenon

## Decisión

Los archivos de agente son un kernel operativo y un mapa de navegación. No son el manual completo del negocio ni el repositorio de toda la memoria del proyecto.

La regla práctica es:

```text
instrucción que cambia decisiones ahora → archivo de agente
detalle que explica, implementa o demuestra la regla → fuente canónica
historial o evidencia de cómo se llegó a la regla → artefacto histórico
```

Esto reduce carga de contexto sin sacrificar reglas críticas. El objetivo no es hacer el archivo pequeño por sí mismo; es conservar en el contexto inicial sólo lo que el agente necesita para elegir una acción segura.

## Jerarquía

| Capa | Artefacto | Contenido | Carga |
|---|---|---|---|
| Kernel | `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` | propósito, autoridad, ruta, seguridad, evidencia, gates y mapa breve | inicial |
| Índice humano | `AGAMENON.md` | orden de uso y comandos de Agamenon | bajo demanda |
| Manifiesto mecánico | `.agamenon/context-policy.json` | límites, secciones, propiedad y prohibiciones | CLI |
| Mapa mecánico | `.agamenon/context-map.json` | fuentes y carga progresiva por categoría | CLI |
| Dominio | `docs/domain`, `docs/business`, `docs/product` | reglas del negocio, actores, estados y excepciones | bajo demanda |
| Arquitectura | `docs/architecture`, `ARCHITECTURE.md` | límites, componentes, contratos y decisiones técnicas | bajo demanda |
| Operación | `docs/runbooks`, `docs/operations`, `RUNBOOK.md` | despliegue, recuperación y procedimientos | bajo demanda |
| Verificación | `package.json`, `pyproject.toml`, `scripts`, CI | comandos, suites, linters y gates ejecutables | bajo demanda |
| Evidencia | `docs/incidents`, `docs/agamenon/logs` | incidentes, resultados y trazabilidad | sólo cuando aplica |

Una regla tiene un dueño canónico. Si aparece en dos lugares, el agente debe conservar un enlace o resumen verificable, no dos versiones editables.

## Qué debe permanecer en el kernel

- Identidad, propósito y resultado que el proyecto debe proteger.
- Precedencia entre instrucciones y fuentes de autoridad.
- Enrutamiento por riesgo, reversibilidad, incertidumbre y efectos externos.
- Guardrails de seguridad, secretos, datos y acciones que requieren autorización.
- Criterios mínimos de evidencia, prueba y cierre.
- Mapa de dónde leer dominio, arquitectura, operación y verificación.
- Overlays breves que cambian decisiones del proyecto actual.

Cada regla operativa debe declarar, explícita o inequívocamente:

| Campo | Pregunta |
|---|---|
| Trigger | ¿Cuándo aplica? |
| Required action | ¿Qué debe hacer el agente? |
| Verification | ¿Cómo se falsifica o comprueba? |
| Owner/source | ¿Quién o qué fuente manda? |
| Exception/escalation | ¿Qué ocurre si no aplica o hay conflicto? |

Cuando un esquema, tipo, test, lint, policy, permiso o pipeline puede imponer una regla, esa forma es preferible al texto libre. El Markdown explica la decisión y apunta al mecanismo.

## Qué debe salir del kernel

- Manuales completos, tutoriales y ejemplos extensos.
- Inventarios de archivos o componentes que Graphify puede descubrir.
- Detalle de stack, API, base de datos, UI o despliegue que no cambie la decisión inmediata.
- Catálogos completos de tests; el archivo debe enlazar al comando o gate.
- Transcripciones, sesiones, conversaciones y logs históricos.
- Reglas duplicadas entre agentes, README, ADR y documentos de dominio.
- Afirmaciones sin fuente verificable.
- Reglas que no tienen acción, verificación o dueño.

Una regla de seguridad o fiscal puede conservar un resumen corto en el kernel aunque su explicación completa viva en otra fuente. La clasificación depende del impacto de omitirla, no sólo del número de líneas.

## Longitud y carga

Agamenon usa presupuestos como señales de revisión, no como límites universales:

| Señal | Valor inicial | Respuesta |
|---|---:|---|
| Objetivo | ~100 líneas / ~1.200 palabras | revisar si cada bloque cambia una decisión |
| Advertencia | 140 líneas / 1.800 palabras | proponer compactación y carga progresiva |
| Falla dura | ninguna por longitud | no borrar reglas críticas automáticamente |

El tamaño debe medirse sobre el archivo que realmente cargará el agente, incluidos bloques administrados. Un archivo breve pero ambiguo es peor que uno algo más largo y verificable. La auditoría separa advertencias de errores para que el exceso de contexto no oculte un incumplimiento estructural.

## Protocolo de `init`

```mermaid
flowchart LR
    A[setup context audit] --> B{Faltan artefactos o perfiles}
    B -- Sí --> C[setup context apply]
    B -- No --> D[Leer mapa y acciones]
    C --> D
    D --> E[IA entiende dominio y ownership]
    E --> F{Destino y procedencia claros}
    F -- Sí --> G[Mover o resumir con enlace]
    F -- No --> H[Conservar y escalar]
    G --> I[Auditar y ejecutar gates]
    H --> I
```

1. El CLI normaliza nombres (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`), reemplaza sólo bloques administrados y conserva el contenido ajeno.
2. El CLI crea o actualiza `context-policy.json` y `context-map.json`, detecta fuentes y produce `context-audit.v1` con advertencias y acciones.
3. La IA lee el mapa, la auditoría y las fuentes canónicas antes de editar. Clasifica cada regla como conservar, resumir/enlazar, mover o escalar.
4. Una reubicación debe conservar el texto normativo, su procedencia y una verificación. Si no existe una fuente destino, la IA propone crearla; no inventa su contenido.
5. Si hay conflicto, secreto, regla fiscal, impacto de producción o ownership dudoso, se detiene la reubicación y deja evidencia para decisión humana.
6. Tras la edición se ejecutan `setup context audit --json`, `setup audit --json` y `doctor --json`; una advertencia de longitud no se convierte por sí sola en aprobación.

`setup context apply` sólo realiza la capa mecánica. Su nombre no concede permiso para una reescritura semántica; esa decisión requiere el agente y las reglas de autorización del proyecto.

## Evidencia y límites

La filosofía se apoya en el diseño local de gobernanza de agentes (`evidence-and-design.md` y `AGENTS.template.md`) y en la práctica documentada de contexto progresivo de [OpenAI Harness Engineering](https://openai.com/index/harness-engineering/). La precedencia de instrucciones por alcance se contrasta con [la documentación de Codex sobre AGENTS.md](https://openai.com/index/introducing-codex/). Esas fuentes justifican el patrón kernel/map y la carga bajo demanda; no prueban que 100 líneas sea un óptimo universal, por eso Agamenon lo trata como heurística evaluable.

La métrica de éxito es operacional: menos contexto inicial, ninguna regla crítica perdida, ownership único, auditoría reproducible y tests/gates que detecten deriva. Debe evaluarse con tareas reales del repositorio antes de convertir cualquier umbral o clasificación en política rígida.
