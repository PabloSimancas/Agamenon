---
name: agamenon-testing
description: Diseña, crea, ejecuta y evalúa pruebas técnicas, de negocio y de usuario final para cambios gobernados por Agamenon. Úsala cuando una prueba deba demostrar que un flujo funciona para la persona usuaria y que el cambio puede cerrarse con evidencia fresca.
---

# Agamenon Testing

## Propósito

Esta skill convierte “el código funciona” en una afirmación verificable sobre el flujo completo. Una prueba sólo da confianza cuando relaciona:

`actor → precondición → acción → regla de negocio → estado esperado → feedback → recuperación`

La skill guía el razonamiento; la policy, el CLI, los hooks y CI son quienes bloquean o permiten. No inventes un PASS a partir de una lectura del código ni trates una prueba unitaria como evidencia de usuario final.

## Flujo obligatorio

1. Diagnostica la base existente antes de crear casos:

   `npx --no-install agamenon test diagnose --json-out`

   Revisa scripts, framework detectado, archivos existentes, diseño vigente y brechas. Si falta el arnés, detente y ejecuta el onboarding de Agamenon.

2. Identifica el resultado de negocio que el cambio debe proteger. Escribe quién lo necesita, qué decisión toma, qué estado debe cambiar y qué significa “funciona” para esa persona.

3. Crea o actualiza la matriz con:

   `npx --no-install agamenon test design --file <matriz.json> --json-out`

   La matriz debe usar `agamenon.test-design.v1`. Cada resultado requiere `id`, `actor`, `outcome` y `acceptance`. Cada caso requiere `id`, `level`, `objective`, `expected` y `automation`. El comando fusiona la entrada con el diseño canónico por `id`: conserva resultados y casos existentes, actualiza IDs repetidos y agrega los nuevos; nunca reemplaza el archivo canónico completo.

4. Elige el nivel de prueba mínimo que pueda falsar el riesgo. Añade niveles cuando el riesgo cruza fronteras: persistencia, red, permisos, interfaz, efectos externos, concurrencia o volumen.

5. Implementa los casos en los archivos declarados por `automation`. Mantén separados los casos técnicos de los casos de negocio, pero vincula estos últimos con `businessOutcome`.

6. Ejecuta el plan apropiado:

   `npx --no-install agamenon test plan --profile fast|balanced|full`

   `npx --no-install agamenon test run --profile fast|balanced|full --json-out`

   Usa `--cmd` sólo para una suite explícita y reproducible. Ese override no elimina allowlist, límites, recibo fresco, guard de cierre ni release.

7. Antes de afirmar que el cambio está listo, ejecuta `release check --json-out`. En `full`, el diseño de pruebas debe existir y cumplir sus mínimos. Si el diff cambia después de la prueba, la evidencia deja de ser válida y hay que repetirla.

## Qué cantidad de pruebas crear

No existe un número universal. La cantidad se decide por resultados de negocio y riesgos, no por porcentaje de cobertura aislado.

Para cada resultado crítico, cubre como mínimo:

- camino feliz;
- rechazo o validación principal;
- permisos/actor no autorizado, si aplica;
- persistencia e integración con el sistema real o un contrato fiel;
- repetición, reintento o idempotencia;
- feedback visible y estado final para la persona usuaria.

Un caso puede cubrir varias condiciones sólo si su fallo sigue siendo diagnosticable. Si una prueba mezcla demasiadas reglas, divídela. Los mínimos de la policy (`minimumCases`) son el suelo, no el objetivo automático.

## Niveles de prueba

- `unit`: regla pura, cálculo, transición o decisión local.
- `contract`: forma y semántica de una API, evento o integración.
- `integration`: persistencia, colas, red, permisos o servicios conectados.
- `business`: resultado que importa al negocio, con actor, precondiciones y estado esperado.
- `e2e`: recorrido visible desde la interfaz o entrada equivalente hasta el resultado final.
- `security`: abuso, autorización, aislamiento y datos sensibles cuando el riesgo existe.
- `performance`: tiempos, volumen, concurrencia o límites cuando el negocio depende de ellos.

Consulta [references/test-matrix.md](references/test-matrix.md) para elegir capas y [references/business-flow.md](references/business-flow.md) para redactar resultados y casos.

## Prueba de un botón o control

No pruebes sólo que el selector recibe un click. Para un botón como “Confirmar compra”, “Guardar” o “Autorizar” comprueba:

- actor, permisos y estado en el que el control debe estar habilitado;
- datos válidos, inválidos, incompletos y repetidos;
- efecto de negocio: qué entidad cambia y qué invariantes se conservan;
- persistencia y respuesta de la integración;
- estado visual posterior: éxito, error, carga, deshabilitado y mensaje accionable;
- reintento sin duplicar la operación;
- navegación, notificación, auditoría o métrica sólo si forman parte del contrato del negocio;
- recuperación cuando la red, el servicio o la validación fallan.

La confianza de usuario final requiere al menos un caso `business` y, para un flujo visible, un caso `e2e` o una justificación explícita de por qué una capa equivalente es suficiente.

## Criterio de cierre

No declares confianza completa si falta cualquiera de estos elementos para un resultado crítico:

- aceptación de negocio explícita;
- caso automatizado o justificación documentada;
- resultado observable y verificable;
- evidencia `PASS` ligada al diff actual;
- alcance final compatible con la spec y el checkpoint/archive.

Cuando una parte no pueda automatizarse, regístrala como desconocido o verificación manual con responsable, pasos, fecha y evidencia. “Se ve bien” no es un resultado reproducible.

## Comunicación

Entrega primero estado, decisión y recomendación. Después resume beneficios, riesgos, niveles ejecutados, casos omitidos y evidencia. Distingue hechos observados, inferencias y desconocidos. Si un gate falla, explica la causa y la próxima acción; no la ocultes reduciendo el log.
