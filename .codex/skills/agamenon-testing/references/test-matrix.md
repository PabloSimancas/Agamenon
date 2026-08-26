# Matriz de pruebas de Agamenon

## Regla de selección

Empieza por el riesgo que puede dejar al usuario sin el resultado que necesita. Selecciona la capa más barata que pueda detectar ese fallo y añade una capa superior cuando el riesgo no sea visible desde abajo.

| Riesgo | Nivel mínimo | Añadir cuando | Evidencia buscada |
|---|---|---|---|
| cálculo o decisión local | unit | hay contrato público | valor y borde correctos |
| forma de API/evento | contract | depende de un servicio real | payload y errores compatibles |
| base de datos, red, cola o permisos | integration | el usuario ve el resultado | estado real, rollback y autorización |
| regla de negocio o política | business | el flujo es crítico | actor, aceptación y estado de negocio |
| recorrido de interfaz | e2e | la interacción visual cambia la decisión | acción, feedback y resultado final |
| abuso o datos sensibles | security | existe exposición o privilegio | rechazo, aislamiento y no filtración |
| latencia, volumen o concurrencia | performance | hay SLA o riesgo de saturación | límite y comportamiento bajo carga |

## Mínimo por resultado crítico

Para cada `businessOutcome` crítico, registrar casos que cubran el camino feliz y el fallo más probable. Añadir autorización, repetición, persistencia y recuperación cuando correspondan. La matriz debe permitir responder qué caso falla si el resultado de negocio no se cumple.

Ejemplo de relación:

```json
{
  "id": "TC-BIZ-CHECKOUT-RETRY",
  "level": "business",
  "businessOutcome": "BO-CHECKOUT",
  "objective": "Reintentar Confirmar compra después de un timeout",
  "expected": "La compra se crea una sola vez y el usuario recibe un estado recuperable",
  "automation": "tests/checkout.business.test.js"
}
```

## Señales de diseño insuficiente

- todos los casos son `unit` aunque cambien permisos, persistencia o interfaz;
- hay cobertura de click pero no de estado de negocio;
- el caso sólo comprueba un status HTTP y no el efecto observable;
- no existe caso negativo ni repetición para un flujo crítico;
- el `expected` describe implementación, no una aceptación del negocio;
- `automation` apunta a un archivo o comando que no existe;
- el número de casos se justifica por porcentaje, sin relación con impacto y riesgo.

## Revisión antes de ejecutar

Verifica que cada caso tenga un objetivo falsable, resultado esperado observable y ubicación de automatización. Si un caso es manual, documenta responsable, pasos, evidencia y fecha; no lo cuentes como automatización.
