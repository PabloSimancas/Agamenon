---
name: agamenon-spec
description: Mantener el linaje Investigación→Plan→Spec, claims, ownership y cierre verificable de una unidad de trabajo Agamenon.
---

# Agamenon Spec

Usar cuando un cambio necesite una micro-spec, una selección de trabajo, un owner estable o un cierre ligado a evidencia.

## Flujo

1. Ejecutar, en la misma CLI `npx --no-install agamenon`, `setup doctor`, `doctor`, `spec doctor` y `plan validate`.
2. Si cualquiera falla por deriva de `AGENTS/CLAUDE/GEMINI`, schema, linaje, runner o spec huérfana, detenerse:
   diagnosticar y reparar, pero no abrir ni avanzar una unidad.
3. Seleccionar con `spec next` o `next --id|--loop|--auto --owner <owner>`; no elegir silenciosamente entre candidatas.
4. Reservar ownership con `claim --id <feature> --owner <owner>` cuando corresponda.
5. Cargar el paquete con `plan apply --id <feature> --owner <owner> --json`; implementar solo el alcance de la spec activa.
6. Ejecutar el Verify definido, actualizar la cápsula si existe y archivar solo después de PASS: `archive <spec> --owner <owner>`.
7. Ejecutar `plan checkpoint --id <feature>` cuando haya runner configurado.

## Invariantes

Cada spec debe apuntar a una Investigación y un Plan, tener alcance, owner y condiciones de aceptación. Un claim no se comparte entre owners; una spec con evidencia obsoleta no se archiva. `spec claim release` libera un claim sin ocupar `release`.

No crear documentación para una ruta NONE o DIRECT salvo que la petición la exija. No modificar el Master Roadmap para ocultar un conflicto: reportarlo y escalarlo.
`plan validate` y `spec doctor` son diagnósticos; un JSON válido con `ok:false` no autoriza a continuar. Las reparaciones
deben ejecutarse con la misma CLI canónica y volver a pasar el preflight completo.
