# Fase 00: Inicialización de proyecto FULL (v4)

Esta fase sólo aplica cuando el router elige `FULL` o el usuario lo fuerza. `DIRECT` no crea estructura; `MICRO` puede crear únicamente una micro-spec.

## Instalación

```bash
# Desde un proyecto consumidor con Agamenon instalado:
npm install --save-dev agamenon

# Kernel y carpetas mínimas
npx --no-install agamenon init

# Arnés completo: instala/verifica RTK, Graphify, política, perfil y grafo inicial
npx --no-install agamenon setup init --strict

# Auditoría de sólo lectura
npx --no-install agamenon setup audit --json

# Filosofía de contexto: kernel, mapa y destinos canónicos
npx --no-install agamenon setup context audit --json
npx --no-install agamenon setup context apply --json

# Migración de documentos existentes: revisar primero y aplicar después
npx --no-install agamenon setup migrate --legacy --json
npx --no-install agamenon setup migrate --legacy --apply

# Comprobación
npx --no-install agamenon doctor

# Opcional: runner de plan con frontera dura o suave
npx --no-install agamenon plan configure --mode hard --boundary loop --owner runner-main
```

`init` conserva contenido ajeno en `AGENTS.md`, `CLAUDE.md` y `GEMINI.md`; actualiza sólo bloques administrados de router y perfil. Repetirlo no debe duplicar reglas ni artefactos. La migración de investigación/planes/specs es separada y exige `--apply`. Después de cambiar instrucciones hay que iniciar o recargar la sesión del agente.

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
- [ ] `setup context audit --json` confirma política, mapa y perfiles; sus acciones semánticas fueron revisadas.
- [ ] `output lint` acepta los resultados `agamenon.result.v1`.
- [ ] Cada feature del roadmap tiene investigación y plan padre.
- [ ] `plan validate` devuelve `VALID`.
- [ ] Claims y micro-specs respetan WIP por owner y por loop.
- [ ] Si hay runner, `plan status` reconstruye el siguiente paso sólo desde el Master Roadmap y sus planes vinculados.
- [ ] `init` repetido no cambia bytes ni duplica bloques.
- [ ] No se ejecutó commit, push ni deploy sin petición explícita.
