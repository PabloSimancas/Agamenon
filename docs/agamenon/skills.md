# Skills por módulo público

Agamenon mantiene una skill raíz con el mismo nombre operativo de cada módulo público. La carpeta `skill/` es la fuente distribuible; `init` y `setup init` la copian recursivamente a `.codex/skills/` y `.claude/skills/`.

| Módulo | Skill raíz | Responsabilidad |
|---|---|---|
| `setup` | `agamenon-setup` | Instalación, inicialización, auditoría y reparación del arnés |
| `spec` | `agamenon-spec` | Linaje, alcance, ownership, claims y cierre |
| `test` | `agamenon-test` | Diseño, selección, ejecución y evidencia de pruebas |
| `release` | `agamenon-release` | Gates locales y preparación de entrega |
| `improve` | `agamenon-improve` | Fallos, fricción reproducible y mejora gobernada |
| `ui` | `agamenon-ui` | Brief HTML de intención, showroom con aprobación humana, autoridad por familia/pattern, composición semántica, calidad perceptual, expansión, creación/refactor por ruta, layout, flujo y evidencia |
| `output` | `agamenon-output` | Validación, render y artefactos de comunicación |

`skill/agamenon/SKILL.md` coordina el método completo; no reemplaza las skills de módulo. Cada skill debe usar la
misma CLI canónica, conservar evidencia y detenerse ante un gate fallido. `improve` puede registrar un bloqueo como
`BLOCKED`, pero no puede abrir ni avanzar trabajo mientras haya deriva en agentes, esquemas, linaje, specs activas
huérfanas, runner o procedencia de CLI. Las decisiones de negocio y los adaptadores pertenecen al proyecto consumidor.

La skill UI crea y consume un brief HTML inicial (`docs/ui-intent.html`) para que el cliente registre objetivo,
filosofía, tono, entre 1 y 5 páginas visuales de muestra, referencias y límites. Las pantallas nuevas declaran además
su composición semántica y pasan `agamenon ui visual-review --file <artefacto>` con el contrato
`agamenon.ui-visual-review.v1`; en refactors se comparan el mismo fixture y viewport y se exige preservar la conducta.
Es una guía conceptual; no sustituye la autoridad visual de una ruta ni define tokens, primitivas, componentes o templates.
