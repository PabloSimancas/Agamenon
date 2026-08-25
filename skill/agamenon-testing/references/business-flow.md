# Contrato de flujo de negocio

## Plantilla

Para cada resultado de negocio, redacta:

1. `actor`: quién ejecuta o recibe el resultado;
2. `preconditions`: qué debe ser cierto antes;
3. `action`: qué hace la persona o sistema;
4. `businessRule`: qué regla decide el resultado;
5. `expectedState`: qué entidad, permiso o estado cambia;
6. `feedback`: qué debe ver o recibir el actor;
7. `recovery`: qué ocurre si falla o se repite;
8. `evidence`: cómo se demuestra que ocurrió.

La versión mínima de `agamenon.test-design.v1` concentra `actor`, `outcome` y `acceptance`; los demás campos pueden vivir en la spec o en el caso cuando el flujo los necesite. No los omitas por comodidad en controles críticos.

## Ejemplo: botón “Confirmar compra”

Resultado: un cliente autorizado confirma un carrito válido.

- Precondiciones: sesión válida, carrito vigente, precio disponible y medio de pago permitido.
- Acción: pulsa “Confirmar compra” una vez.
- Regla: el total confirmado debe corresponder al carrito vigente y no puede cobrarse dos veces.
- Estado: se crea una orden única y el inventario reservado queda consistente.
- Feedback: el botón muestra progreso, luego un número de orden; ante rechazo informa la causa y permite corregir.
- Recuperación: un doble click o reintento tras timeout no crea otra orden.
- Evidencia: caso business/e2e con orden, cobro, inventario y mensaje verificables.

Casos derivados:

- compra válida;
- precio o inventario cambió antes de confirmar;
- actor sin permiso;
- proveedor de pago rechaza;
- timeout seguido de reintento;
- doble click o envío duplicado;
- error de red con estado desconocido.

## Criterio de confianza

El flujo sólo puede presentarse como confiable para el usuario final cuando el caso cubre la acción visible y el efecto de negocio. Un click exitoso, un `200 OK` o una función que retorna `true` son señales parciales; no demuestran por sí solos persistencia, permisos, feedback ni recuperación.
