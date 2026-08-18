# Fase 00: Inicialización de proyecto FULL (v4)

Esta fase sólo aplica cuando el router elige `FULL` o el usuario lo fuerza. `DIRECT` no crea estructura; `MICRO` puede crear únicamente una micro-spec.

## Instalación

```bash
# Desde un proyecto consumidor con Agamenon instalado:
npm install --save-dev agamenon

# Kernel y carpetas mínimas
npx --no-install agamenon init

# Arnés completo: RTK, Graphify, política de salida y grafo inicial
npx --no-install agamenon setup init --strict

# Investigación y roadmap para FULL
npx --no-install agamenon init --full

# Comprobación
npx --no-install agamenon doctor

# Opcional: runner de plan con frontera dura o suave
npx --no-install agamenon plan configure --mode hard --boundary loop --owner runner-main
```

`init` conserva contenido ajeno en `AGENTS.md`, `CLAUDE.md` y `GEMINI.md`; reemplaza sólo el bloque administrado. Repetirlo no debe duplicar reglas ni artefactos. Después de cambiar instrucciones hay que iniciar o recargar la sesión del agente.

## Estructura FULL

```text
docs/agamenon/
├── 001-investigacion-inicial.md
├── 001-001-plan-inicial.md
├── 01-roadmap-maestro.md
├── XXX-YYY-plan-*.md
├── XXX-YYY-ZZZ-spec-*.md
├── archive/
└── logs/
```

## Criterio de éxito

- [ ] `doctor` confirma los tres archivos de agente.
- [ ] `setup doctor --json` confirma RTK, Graphify, política y grafo.
- [ ] `output lint` acepta los resultados `agamenon.result.v1`.
- [ ] Cada feature del roadmap tiene investigación y plan padre.
- [ ] `plan validate` devuelve `VALID`.
- [ ] Claims y micro-specs respetan WIP por owner y por loop.
- [ ] Si hay runner, `plan status` reconstruye el siguiente paso sólo desde el Master Roadmap y sus planes vinculados.
- [ ] `init` repetido no cambia bytes ni duplica bloques.
- [ ] No se ejecutó commit, push ni deploy sin petición explícita.
