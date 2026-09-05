---
name: agamenon-ui-showroom
description: Preparar y revisar propuestas visuales con aprobación humana de layout-families y patterns antes de reutilizar o migrar páginas.
---

# UI Showroom

Esta subskill gobierna la conversación visual previa a cualquier cambio amplio. El showroom es un tablero HTML
agnóstico: carga las autoridades visuales del proyecto, hace visibles las familias faltantes y conserva las
correcciones del usuario. No es un template de producto ni reemplaza el manifiesto, los contratos, los fixtures o la
evidencia de runtime.

## Secuencia obligatoria

1. Revisar la autoridad visual existente y anotar qué debe conservarse.
2. Preparar una propuesta para cada layout-family o pattern que todavía no tenga autoridad suficiente.
3. La propuesta debe mostrar la composición completa con contenido real, primer viewport, acción principal y al menos
   un estado alterno; una page real funciona como exemplar, no como autoridad exclusiva.
4. Adjuntar el contrato `agamenon.ui-visual-review.v1` con patrón, grupos semánticos, anatomía repetida,
   fronteras, presupuesto de copy, tarea, anatomía, densidad, jerarquía, recorrido, pesos, iconografía y
   preservación funcional si es refactor.
5. Pedir aprobación o correcciones explícitas a la persona responsable sobre la autoridad reusable; una propuesta
   renderizada no queda aprobada por inferencia.
6. Registrar `contract`, `authority`, `fixture`, estados, viewports, invariantes y el review de calidad en el manifiesto.
7. Ejecutar `ui create` para una primera ruta consumidora y verificarla antes de permitir más adopciones.

## Contrato

El documento usa `agamenon.ui-review-board.v1`. Cada item debe tener `itemId`, `route` o `family`, `scope`, `status`
y `source`. Un item reusable de `scope="family"` debe declarar `familyKind="layout-family"` o `familyKind="pattern"`.
El estado puede ser `draft`, `pending`, `changes-requested` o `approved`; el documento sólo queda listo cuando la
autoridad reusable está aprobada y no contiene placeholders.

La aprobación debe cubrir la composición completa. Si la persona responsable corrige patrón, grupos, copy, fronteras,
densidad, jerarquía, pesos, iconos o recorrido, el item vuelve a `changes-requested`; compartir shell o tokens no
conserva la aprobación.

`scope="route"` se reserva para una excepción: pattern/layout nuevo, desviación explícita o flujo no expresable con la
autoridad existente. Una ruta conforme referencia el item reusable y pasa adopción/verificación sin nuevo showroom.
`scope="batch"` sirve para preparar foundations o shell, pero nunca es aprobación ni autoriza migración automática.

## Salidas

- `SHOWROOM_REQUIRED`: falta el tablero, la propuesta o la aprobación humana de la family/pattern; también aplica si una excepción de ruta no fue revisada.
- `SCREEN_READY`: existe linaje reusable aprobado, el contrato de adopción pasa y el resto de gates permite crear/refactorizar una ruta.

Comandos:

```text
agamenon ui showroom --file docs/ui-system.json
agamenon ui create --file docs/ui-system.json --route <route> --mode create
agamenon ui create --file docs/ui-system.json --route <route> --mode refactor
```

La aprobación visual no modifica código de producto. La implementación sigue el orden `foundations → tokens → core
systems/shell → primitives → components → patterns → layout/flow → negocio`, y se cierra con evidencia de la ruta.
