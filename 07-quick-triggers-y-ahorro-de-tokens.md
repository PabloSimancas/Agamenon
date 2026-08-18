# Operación ligera y presupuesto de contexto

Agamenon v4.5 no promete “cero tokens”: toda interacción que el agente ve puede consumir contexto. El ahorro proviene de evitar trabajo y salida innecesarios.

## Defaults ligeros

1. `DIRECT` no crea documentos.
2. Las reglas autoload contienen sólo el router; la teoría se consulta JIT.
3. `next --loop` carga continuidad sólo del loop elegido y reutiliza la spec del owner.
4. `filter` muestra como máximo 25 líneas en éxito y 40 en fallo.
5. `doctor --json` permite diagnóstico compacto.
6. `output render` devuelve la vista ejecutiva y deja detalles en artefactos.

## Comandos

```bash
node agamenon-cli.js init
node agamenon-cli.js doctor
node agamenon-cli.js output policy
node agamenon-cli.js route --files 1
node agamenon-cli.js loop list
node agamenon-cli.js next --loop auth --owner agent-auth
node agamenon-cli.js memory show --loop auth
node agamenon-cli.js plan configure --mode soft --boundary loop --owner runner-main
node agamenon-cli.js plan next
node agamenon-cli.js plan checkpoint --id 001-001-001
node agamenon-cli.js filter "npm test"
node agamenon-cli.js test run --cmd "npm test" --profile fast
node agamenon-cli.js archive 001-001-001-spec-login.md --owner agent-auth
```

## Qué medir

- tokens reales, cuando el proveedor los exponga;
- bytes de reglas y archivos cargados;
- tool calls;
- tiempo hasta Verify verde;
- reintentos y rework;
- archivos/líneas cambiados;
- tiempo dedicado a planificación.

Comparar por tipo de tarea. Una tarea pequeña y una migración no deben mezclarse en la misma media.
