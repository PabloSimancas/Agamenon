# Base de evidencia y diseño de Agamenón v4

**Corte de búsqueda:** 29 de julio de 2026.  
**Pregunta:** ¿qué combinación de especificación, contexto, ejecución y verificación hace más productivo y fiable el desarrollo intensivo con IA sin imponer coste fijo a tareas pequeñas?

## Conclusión

La literatura no demuestra que un framework SDD concreto sea “el óptimo” ni permite prometer un porcentaje universal de ahorro. Sí sostiene un diseño más prudente:

- la utilidad de IA depende mucho de tarea, experiencia y entorno;
- lotes grandes desplazan tiempo hacia revisión y pueden empeorar estabilidad;
- contexto abundante no equivale a contexto útil;
- aceptación verificable y pruebas son más fiables que prosa extensa;
- la ceremonia debe crecer con incertidumbre, impacto e irreversibilidad.

Por ello Agamenón v4 usa **routing adaptativo**, contexto JIT, WIP acotado por owner/loop y Verify proporcional. Los umbrales de archivos son defaults operativos que deben medirse, no leyes científicas.

### Extensión v4.1: loops y concurrencia

La arquitectura documental canónica es Investigación → Plan → Micro-Spec. El Master Roadmap es el índice global que enlaza esa jerarquía y el loop sigue siendo un grupo de ejecución inline, no un cuarto artefacto. No se crean carpetas globales paralelas para plans/specs.

La selección deja de usar “primer pendiente”: ante varias candidatas, el modo implícito falla sin mutar; `--id`, `--loop` o `--auto` expresan intención. Claims con owner, locking atómico y WIP por owner/loop evitan que dos agentes tomen la misma spec en un workspace compartido. En worktrees independientes, el lock local no es compartido y la coordinación debe ocurrir antes de bifurcar o mediante una fuente central.

### Extensión v4.2: fronteras hard y soft

El runner secuencial ofrece dos políticas sin confundirlas. `hard` emite `CLEAR_REQUIRED` y detiene el flujo para que el host cree contexto limpio mediante `/clear` o una sesión nueva. `soft` emite un puntero de reanudación ≤50 caracteres y rehidrata desde artefactos; reduce atención al historial, pero no afirma eliminarlo. La frontera puede aplicarse después de cada spec o al terminar cada loop.

## Evidencia científica y empírica primaria

| Fuente | Diseño / muestra | Hallazgo relevante | Límite | Decisión en v4 |
|---|---|---|---|---|
| [Peng et al., 2023](https://arxiv.org/abs/2302.06590) | Experimento controlado; tarea acotada de servidor HTTP | El grupo con Copilot terminó 55,8% más rápido | Tarea de laboratorio, estrecha; no generalizable a repositorios maduros | `DIRECT` permite aprovechar IA sin documentación previa cuando la tarea está bien delimitada |
| [Becker et al., 2025, METR](https://arxiv.org/abs/2507.09089) | RCT; 16 desarrolladores, 246 tareas, repos maduros conocidos durante ~5 años | En ese contexto, permitir IA aumentó el tiempo 19%; participantes creían haber acelerado | Muestra pequeña y herramientas de inicios de 2025 | No usar percepción como métrica; exigir tiempo/Verify/rework observables y evitar IA/proceso por defecto |
| [Butler et al., 2024](https://arxiv.org/abs/2410.18334) | RCT + encuestas + diarios de 3 semanas en una multinacional | 84% reportó cambios positivos de práctica, pero la confianza en el código generado no aumentó | Parte de los resultados es autorreporte | Mantener supervisión y aceptación mecánica incluso cuando la experiencia subjetiva sea positiva |
| [GitHub, 2024/2025](https://github.blog/news-insights/research/does-github-copilot-improve-code-quality-heres-what-the-data-says/) | RCT; 202 entregas válidas de desarrolladores experimentados y 1.293 revisiones | Mayor probabilidad de pasar 10 tests y mejoras pequeñas de calidad percibida | Estudio del proveedor y tarea API controlada | Tests estrechos pueden capturar valor en tareas acotadas; no extrapolar porcentajes |
| [DORA, 2025](https://dora.dev/research/2025/dora-report/) | Investigación industrial observacional a gran escala | IA actúa como amplificador del sistema existente, no como sustituto de capacidades | Asociación, no causalidad individual | El router mira riesgo y salud del flujo; no ordena usar más IA como objetivo |
| [DORA, informe GenAI](https://dora.dev/ai/gen-ai-report/report/) | Modelado observacional | Mayor adopción se asoció con menor throughput y estabilidad; el informe señala lotes mayores como mecanismo plausible | No prueba causalidad y las cifras dependen del modelo estadístico | WIP=1, cambios pequeños y verificación antes de archivar |
| [Liu et al., 2023](https://arxiv.org/abs/2307.03172) | Evaluaciones de QA y recuperación en contexto largo | El rendimiento cae cuando información relevante queda en medio de contextos largos | No estudia específicamente agentes de código actuales | Kernel corto en el archivo autoload; documentación larga sólo JIT |
| [Li et al., 2026, ContextBench](https://arxiv.org/abs/2602.05892) | 1.136 tareas, 66 repos, 4 modelos y 5 agentes | Los agentes favorecen recall sobre precisión; hay brecha entre contexto explorado y utilizado; scaffolding sofisticado dio mejoras marginales de recuperación | Preprint/benchmark; no mide productividad humana | Leer archivos dirigidos por la tarea, no precargar el método completo |
| [Zhu et al., 2026, SWE Context Bench](https://arxiv.org/abs/2602.08316) | 300 tareas base + 99 relacionadas | Resúmenes correctamente seleccionados redujeron tiempo y tokens; experiencia irrelevante tuvo beneficio limitado o negativo | Preprint y tareas benchmark | Memoria compacta por proyecto; registrar sólo decisiones reutilizables |
| [Majgaonkar et al., 2025](https://arxiv.org/abs/2511.00197) | Trayectorias de tres agentes en SWE-Bench | Trayectorias fallidas fueron más largas y variables; localizar el archivo no bastó para editar bien | Benchmark, no flujo humano | Escalar tras repetición del mismo fallo y evitar bucles largos sin nueva evidencia |

## Evidencia sobre SDD y flujos observados

Esta sección separa documentación oficial y reportes de practicantes de evidencia causal. Sirve para descubrir patrones de uso, no para demostrar productividad.

| Sistema / flujo | Patrón observado | Qué adopta Agamenón | Qué evita |
|---|---|---|---|
| [GitHub Spec Kit](https://github.github.com/spec-kit/index.html) | Spec → Plan → Tasks → Implement; gates opcionales para ambigüedad | Artefactos encadenados sólo en `FULL` | Ejecutar todas las fases para cambios triviales |
| [Spec Kit: manejo de features complejas](https://github.github.com/spec-kit/concepts/spec-of-specs.html) | Recomienda usar “spec of specs” sólo cuando opciones ligeras no bastan | Escalado progresivo | Roadmap/decomposición como default |
| [Kiro Quick Spec](https://kiro.dev/docs/specs/quick-spec/) | Un pase sin gates para features entendidas; spec completa para alta incertidumbre/criticidad | Separación `MICRO`/`FULL` | Un único nivel de ceremonia |
| [Kiro Specs](https://kiro.dev/docs/specs/) | Requirements, design y tasks; ejecución por dependencias | Aceptación antes de ejecución y posible paralelismo sólo con dependencias explícitas | Confundir paralelismo con progreso |
| [OpenSpec](https://openspec.dev/docs/overview) | Capa ligera de acuerdo; proposal → apply → archive | Micro-spec temporal y archivo repetible | Mantener toda documentación temporal en contexto |
| [Issue #442 de Spec Kit](https://github.com/github/spec-kit/issues/442) | Usuario reporta hueco entre `implement` y debugging/verificación | Verify forma parte del cierre | Suponer que “implementado” equivale a correcto |
| [Issue #1191 de Spec Kit](https://github.com/github/spec-kit/issues/1191) | Usuario reporta fricción para refinar specs existentes | Actualización in-place e idempotencia | Generar artefactos paralelos/duplicados |
| [Discusión de practicantes sobre exceso documental](https://www.reddit.com/r/ClaudeCode/comments/1uvrjy5/how_are_you_managing_specdriven_ai_workflows/) | Flujos reales archivan artefactos temporales o usan issues como fuente | Specs efímeras y fuente de verdad compacta | Acumulación indiscriminada de Markdown |

## Por qué fallaba el trigger de v3.1

1. **Cobertura incompleta:** `injectProtocolRule()` recorría cuatro nombres, pero sólo escribía en archivos existentes. Al existir `gemini.md`, `injectedAny=true` y no se creaban `AGENTS.md` ni `CLAUDE.md`.
2. **Capitalización no portable:** la documentación oficial de Gemini usa `GEMINI.md`; `gemini.md` funciona por accidente en Windows, pero no necesariamente en Linux.
3. **Superficie equivocada:** Codex carga `AGENTS.md`, no `GEMINI.md`; la [documentación oficial de Codex](https://learn.chatgpt.com/docs/agent-configuration/agents-md.md) indica que lo descubre una vez al iniciar la ejecución/sesión.
4. **Regla demasiado extensa:** competía con una persona completa de investigación y quedaba enterrada en contexto. No existía `doctor` para comprobar qué se instaló.
5. **Trigger semántico ambiguo:** palabras como “avanzar” podían significar muchas cosas. No había override negativo ni rutas para trabajo pequeño.
6. **Efectos externos acoplados:** el protocolo ordenaba commit y push al cerrar, aunque el usuario sólo hubiese pedido implementar.

## Contrato operativo de v4.4

### Decisión mínima

1. Si no se pidió mutar el repositorio: `NONE`.
2. Si hay seguridad, datos, migración, API pública, irreversibilidad, alta incertidumbre o transversalidad: `FULL`.
3. Si no, pero el cambio requiere coordinación entre varios pasos o normalmente 3–5 archivos: `MICRO`.
4. En los demás casos: `DIRECT`.

El usuario puede forzar `off`, `direct`, `micro` o `full`. El override es un control determinista; la inferencia automática sigue siendo probabilística y por eso se audita con el anuncio de ruta y `doctor`.

### Idempotencia y resiliencia

- `init`: bloque administrado reemplazable, sin duplicados y preservando texto ajeno.
- `next`: reutiliza la spec activa; no crea una segunda; repara referencias si el archivo ya fue archivado.
- `archive`: valida basename, no permite traversal, no sobrescribe conflictos y repetir sobre un archivo ya archivado retorna éxito.
- escrituras de reglas/roadmap: archivo temporal + rename.
- Verify fallido: no archiva y conserva evidencia útil de la cola del log.
- `plan apply`: carga de forma determinista el paquete Investigación→Plan→Spec y falla si falta cualquier vínculo.
- `plan validate`/`doctor`: detectan planes huérfanos, investigaciones ausentes y referencias cruzadas inválidas.

### Presupuesto de contexto

No se fija un número universal de tokens: depende del modelo, lenguaje y tarea. Se controlan proxies medibles:

- bytes cargados desde reglas;
- archivos leídos y realmente editados;
- líneas de salida de Verify;
- llamadas/herramientas y tiempo total;
- reintentos por la misma causa;
- rework posterior al cierre.

## Protocolo de evaluación recomendado

Comparar v3 y v4 durante al menos 30 tareas reales, estratificadas por tipo y complejidad. Registrar:

| Métrica | Definición |
|---|---|
| Activación correcta | Ruta elegida coincide con evaluación humana posterior |
| Lead time | Primer mensaje → Verify verde |
| Coste | Tokens de entrada/salida + tool calls, si el proveedor los expone |
| First-pass yield | Verify verde sin corrección |
| Rework | Cambio reabierto dentro de 7 días |
| Change size | Archivos y líneas modificadas |
| Ceremonia | Tiempo/tokens dedicados a specs y planes |
| Estabilidad | Fallos, rollback o hotfix atribuibles |

Usar medianas y percentiles por estrato, no una media global. No declarar un ahorro porcentual hasta contar con telemetría pareada o asignación aleatoria suficiente.

## Estado de las afirmaciones

- **Sustentado:** IA puede acelerar tareas acotadas; también puede ralentizar expertos en repos maduros; contexto relevante y verificación importan.
- **Inferencia de diseño:** routing por riesgo, WIP por owner/loop, kernel corto, claims explícitos y escalado tras fallos.
- **Heurística a validar:** límites orientativos de 2 y 5 archivos, y escalado después de dos fallos equivalentes.
- **Retirado por falta de evidencia:** “0 tokens”, “85% de ahorro”, “4,6× de fatiga de revisión” y cualquier promesa universal de productividad.
