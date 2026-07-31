# Fase 3: Verificación, archivado y entrega (v4)

Esta fase separa tres decisiones que v3 acoplaba: cierre técnico, Git y despliegue.

## 1. Cierre técnico obligatorio

1. Ejecutar el `Verify` definido por la tarea.
2. Si falla, conservar la spec activa y corregir con nueva evidencia.
3. Si la spec pertenece a un loop, reemplazar sólo la cápsula de ese loop; una spec independiente promueve al estado global únicamente decisiones transversales:

```bash
node metodo-agamenon/agamenon-cli.js memory set --loop auth --owner agent-auth \
  --goal "Objetivo vigente" \
  --next "001-001-002" \
  --produced "Estado que ya existe" \
  --decision "Contrato que sigue vigente" \
  --risk-item "Riesgo aún abierto" \
  --file-item "src/modulo.js" \
  --verify "npm test -- modulo"
```

En loops `parallel="true"`, cada agente archiva su spec y el coordinador reemplaza la cápsula una sola vez en la barrera, cuando ya no quedan claims.

4. Archivar de forma idempotente con el mismo owner del claim:

```bash
node metodo-agamenon/agamenon-cli.js archive XXX-YYY-ZZZ-spec-nombre.md --owner agent-auth
```

`archive` actualiza automáticamente el estado derivado del plan padre. No se debe editar manualmente `[x]` en el Master Roadmap ni mantener un segundo checklist en otra carpeta.

5. Si se está recorriendo todo el plan:

```bash
node metodo-agamenon/agamenon-cli.js plan checkpoint --id XXX-YYY-ZZZ
```

- `CLEAR_REQUIRED`: detenerse; el usuario hace `/clear` o abre sesión nueva.
- `SOFT_RESET`: conservar sólo el puntero ≤50 caracteres y rehidratar desde artefactos.
- `CONTINUE`: seguir dentro de la unidad coherente actual.
- `PLAN_COMPLETE`: finalizar.

Repetir `archive` sobre la misma spec debe devolver éxito sin duplicar el enlace. Un conflicto de destino no se sobrescribe.

## 2. Git sólo por petición explícita

Si el usuario solicitó commit, revisar primero el diff y usar un mensaje semántico:

```text
<tipo>(<módulo>): <resultado verificable>
```

No usar `git add .` como default. Seleccionar únicamente los archivos del cambio.

## 3. Push y despliegue sólo por petición explícita

Push y deploy son mutaciones externas. No forman parte automática de `archive`. Si se solicitaron, ejecutar los checks propios del repositorio y reportar el destino exacto.

## 4. Retroalimentación proporcional

Escalar la ruta sólo si ocurre alguna señal material:

- el alcance supera lo previsto;
- se repite dos veces la misma causa de fallo;
- aparece riesgo de seguridad, datos, migración o API pública;
- los criterios de aceptación eran ambiguos;
- hubo rework atribuible a una decisión no registrada.

## Criterio de éxito

- [ ] Verify verde.
- [ ] Cápsula correcta reemplazada sin contaminar otros loops.
- [ ] Spec archivada y roadmap actualizado, si la ruta usa spec.
- [ ] Sin archivos ajenos en staging.
- [ ] Commit/push/deploy sólo si fueron solicitados.
