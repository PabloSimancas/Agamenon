# Skills por módulo público

Agamenon mantiene una skill raíz con el mismo nombre operativo de cada módulo público. La carpeta `skill/` es la fuente distribuible; `init` y `setup init` la copian recursivamente a `.codex/skills/` y `.claude/skills/`.

| Módulo | Skill raíz | Responsabilidad |
|---|---|---|
| `setup` | `agamenon-setup` | Instalación, inicialización, auditoría y reparación del arnés |
| `spec` | `agamenon-spec` | Linaje, alcance, ownership, claims y cierre |
| `test` | `agamenon-test` | Diseño, selección, ejecución y evidencia de pruebas |
| `release` | `agamenon-release` | Gates locales y preparación de entrega |
| `improve` | `agamenon-improve` | Fallos, fricción reproducible y mejora gobernada |
| `ui` | `agamenon-ui` | System design agnóstico, layout, flujo y evidencia |
| `output` | `agamenon-output` | Validación, render y artefactos de comunicación |

`skill/agamenon/SKILL.md` coordina el método completo; no reemplaza las skills de módulo. Cada skill debe usar la CLI como autoridad determinista, conservar evidencia y detenerse ante un gate fallido. Las decisiones de negocio y los adaptadores pertenecen al proyecto consumidor.
