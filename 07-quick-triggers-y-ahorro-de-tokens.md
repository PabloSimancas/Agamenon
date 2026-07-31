# Operación ligera y presupuesto de contexto

Agamenón v4 no promete “cero tokens”: toda interacción que el agente ve puede consumir contexto. El ahorro proviene de evitar trabajo y salida innecesarios.

## Defaults ligeros

1. `DIRECT` no crea documentos.
2. Las reglas autoload contienen sólo el router; la teoría se consulta JIT.
3. `next --loop` carga continuidad sólo del loop elegido y reutiliza la spec del owner.
4. `filter` muestra como máximo 25 líneas en éxito y 40 en fallo.
5. `doctor --json` permite diagnóstico compacto.

## Comandos

```bash
node metodo-agamenon/agamenon-cli.js init
node metodo-agamenon/agamenon-cli.js doctor
node metodo-agamenon/agamenon-cli.js route --files 1
node metodo-agamenon/agamenon-cli.js loop list
node metodo-agamenon/agamenon-cli.js next --loop auth --owner agent-auth
node metodo-agamenon/agamenon-cli.js memory show --loop auth
node metodo-agamenon/agamenon-cli.js plan configure --mode soft --boundary loop --owner runner-main
node metodo-agamenon/agamenon-cli.js plan next
node metodo-agamenon/agamenon-cli.js plan checkpoint --id 001-001-001
node metodo-agamenon/agamenon-cli.js filter "npm test"
node metodo-agamenon/agamenon-cli.js archive 001-001-001-spec-login.md --owner agent-auth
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
