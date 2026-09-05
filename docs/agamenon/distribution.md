# Distribución y despliegue de Agamenon

## Decisión

Agamenon se distribuye como paquete npm y conserva GitHub como fuente de verdad. Mientras npm no esté habilitado, cada proyecto puede fijar un tarball HTTPS de un commit GitHub; en ambos casos la dependencia queda local al repositorio consumidor.

La publicación externa no ocurre desde la CLI. `release check` valida gates locales; el workflow de GitHub publica únicamente cuando existe un tag SemVer autorizado.

## Instalación canónica por repositorio

Desde el repositorio que usará Agamenon:

```bash
npm install --save-dev agamenon
npx --no-install agamenon init
npx --no-install agamenon setup init --strict
npx --no-install agamenon setup context audit --json
npx --no-install agamenon setup audit --json
npx --no-install agamenon setup migrate --legacy --json
npx --no-install agamenon setup doctor --json
```

La dependencia y su versión quedan registradas en `package.json` y `package-lock.json`. Los artefactos de trabajo —`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `AGAMENON.md`, `RTK.md`, `.agamenon/` y `graphify-out/`— pertenecen al repositorio consumidor, no al paquete npm. El init genera en `.agamenon/` la política de contexto y el mapa de fuentes; la compactación semántica de reglas de negocio se revisa en el repositorio consumidor y no se ejecuta como `postinstall`.

El paquete incluye `skill/agamenon` y una skill raíz por cada módulo público: `skill/agamenon-setup`, `skill/agamenon-spec`, `skill/agamenon-test`, `skill/agamenon-release`, `skill/agamenon-improve`, `skill/agamenon-ui` y `skill/agamenon-output`. Al ejecutar `init` o `setup init`, todas se copian recursivamente a `.codex/skills/` y `.claude/skills/`, por lo que quedan disponibles para Codex y Claude en ese proyecto. La copia es idempotente y actualiza las versiones administradas por Agamenon; las carpetas de skills con otros nombres no se tocan. `npm install` por sí solo no modifica esos directorios.

La CLI canónica también vive en el paquete fijado por el proyecto. Un consumidor no debe mantener una copia ejecutable de `agamenon-cli.js` dentro de su propio código: si existe una copia legacy, debe delegar explícitamente en la instalación fijada o fallar cerrado ante una discrepancia. `doctor`, `setup doctor` y las operaciones protegidas validan esta procedencia antes de avanzar.

El mismo setup instala los adaptadores de runtime en `.codex/hooks.json` y `.claude/settings.json`, e intenta integrar Graphify en el proyecto. Todos esos cambios son locales y quedan pendientes de revisión en el repositorio consumidor.

Para probar una revisión de GitHub sin npm remoto, instala un tarball HTTPS fijado a un commit: `npm install --save-dev https://github.com/PabloSimancas/Agamenon/archive/<commit>.tar.gz`. El commit debe quedar registrado en `package-lock.json`.

## Instalación global opcional

```bash
npm install --global agamenon
agamenon setup doctor --json
```

La instalación global sirve para comodidad o bootstrap. No debe ser la autoridad de CI porque puede desalinearse de la versión fijada por cada repositorio.

## Publicación

1. Ejecutar localmente `npm test`, `npm run eval` y `npm run package:check`.
2. Revisar el resultado de `npm pack --dry-run`.
3. Actualizar la versión siguiendo SemVer.
4. Crear un tag igual a la versión: `v4.6.0`.
5. GitHub Actions repite las validaciones.
6. Sólo si todo pasa, publica en npm mediante Trusted Publishing/OIDC.

El workflow no usa un token npm permanente. La configuración de Trusted Publishing debe autorizar el repositorio y workflow en npm antes del primer tag.

## Configuración externa pendiente

El repositorio previsto es `PabloSimancas/Agamenon` y los campos `repository`, `bugs` y `homepage` ya apuntan a él. Antes del primer tag hay que crear ese repositorio y configurar Trusted Publishing en npm para el workflow de GitHub.

## Límites

- No usar `postinstall` para modificar proyectos silenciosamente.
- No incluir logs, grafos, secretos, rutas locales ni feedback de instancias en el paquete.
- No publicar desde una máquina de desarrollo como flujo normal.
- No crear ni actualizar un contenedor para la CLI; GHCR queda reservado para un futuro `Agamenon Hub` desplegable.
