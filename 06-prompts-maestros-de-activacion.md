# Activación de Agamenón v4

La activación persistente vive en un bloque administrado dentro de `AGENTS.md`, `CLAUDE.md` y `GEMINI.md`. Este archivo es referencia humana; no se presupone que el agente lo cargue completo.

## Lenguaje explícito

```text
@agamenon off     # no usar Agamenón en esta petición
@agamenon direct  # cambio local: editar + verificar, sin spec
@agamenon micro   # una micro-spec, implementar, verificar y archivar
@agamenon full    # investigación selectiva + roadmap + ejecución
```

Sin override, el agente elige la ruta mínima descrita en `README.md` y la anuncia antes de editar. Preguntas, revisiones y diagnósticos sin implementación usan `NONE`.

## Instalación y diagnóstico

```bash
node metodo-agamenon/agamenon-cli.js init
node metodo-agamenon/agamenon-cli.js doctor
```

Inicia una sesión nueva del agente después de instalar reglas. `doctor` debe mostrar:

```text
OK AGENTS.md: activo
OK CLAUDE.md: activo
OK GEMINI.md: activo
OK Esquema: ...
OK WIP: 0 claim(s)...
```

## Clasificación mecánica opcional

```bash
node metodo-agamenon/agamenon-cli.js route --kind question
node metodo-agamenon/agamenon-cli.js route --files 2 --risk low
node metodo-agamenon/agamenon-cli.js route --files 4
node metodo-agamenon/agamenon-cli.js route --risk high
```

`route` no pretende inferir mágicamente intención desde lenguaje natural. Convierte factores ya observados en una decisión repetible.

## Contrato de cierre

- `DIRECT`: Verify verde; no crea ni archiva documentación.
- `MICRO`: una spec por owner, Verify verde y archive con el mismo owner.
- `FULL`: puede ejecutar specs independientes o loops inline. Usa `next --id`, `next --loop` o `next --auto`; nunca el primer pendiente implícito.
- Una spec de loop reemplaza únicamente la cápsula de ese loop.
- Para ejecutar todo el plan, usar `plan configure|next|checkpoint`.
- `CLEAR_REQUIRED` obliga a parar; el agente no puede ejecutar `/clear` por sí mismo.
- `SOFT_RESET` es aislamiento lógico, no borrado real del contexto.
- Ninguna ruta hace commit, push o deploy sin autorización explícita.
