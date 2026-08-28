---
name: agamenon-spec
description: Mantener el linaje Investigación→Plan→Spec, claims, ownership y cierre verificable de una unidad de trabajo Agamenon.
---

# Agamenon Spec

Usar cuando un cambio necesite una micro-spec, una selección de trabajo, un owner estable o un cierre ligado a evidencia.

## Flujo

1. Ejecutar `npx --no-install agamenon spec doctor` y corregir deriva antes de implementar.
2. Seleccionar con `spec next` o `next --id|--loop|--auto --owner <owner>`; no elegir silenciosamente entre candidatas.
3. Reservar ownership con `claim --id <feature> --owner <owner>` cuando corresponda.
4. Cargar el paquete con `plan apply --id <feature> --owner <owner> --json`; implementar solo el alcance de la spec activa.
5. Ejecutar el Verify definido, actualizar la cápsula si existe y archivar solo después de PASS: `archive <spec> --owner <owner>`.
6. Ejecutar `plan checkpoint --id <feature>` cuando haya runner configurado.

## Invariantes

Cada spec debe apuntar a una Investigación y un Plan, tener alcance, owner y condiciones de aceptación. Un claim no se comparte entre owners; una spec con evidencia obsoleta no se archiva. `spec claim release` libera un claim sin ocupar `release`.

No crear documentación para una ruta NONE o DIRECT salvo que la petición la exija. No modificar el Master Roadmap para ocultar un conflicto: reportarlo y escalarlo.
