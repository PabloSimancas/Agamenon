---
name: agamenon
description: Orquesta Agamenon para planificar, probar, mejorar y preparar releases con gates deterministas y comunicación ejecutiva. Úsala cuando el trabajo requiera cambios de software, diagnóstico reproducible, pruebas, feedback de una instancia o preparación de producción.
---

# Agamenon

Usar el CLI de Agamenon como arnés principal. La skill coordina el flujo; no duplica sus reglas ni sustituye sus comprobaciones deterministas.

## Distribución

En un proyecto consumidor, preferir la dependencia local:

`npm install --save-dev agamenon`

Ejecutar la CLI con `npx --no-install agamenon ...`. La instalación global sólo es una comodidad y no debe sustituir la versión fijada del repositorio.

## Regla de salida

Toda operación debe terminar con un resultado `agamenon.result.v1` y pasar por `output lint`. Comunicar siempre, en este orden:

1. estado, decisión y recomendación;
2. tabla breve de beneficios y riesgos;
3. justificación técnica solo si cambia la decisión;
4. siguiente acción o bloqueo.

Usar `output render` para la respuesta. Mantener código, trazas, logs y detalle completo como artefactos. `compact`, `standard` y `deep` solo cambian la cantidad de detalle; nunca eliminan el bloque ejecutivo inicial.

## Flujo

1. Identificar el proyecto y ejecutar `setup audit --json`. Si el arnés está incompleto, ejecutar `setup init --strict` y detenerse si falla.
2. Si la auditoría reporta documentos legacy, leer el plan de `setup migrate --legacy --json`; aplicar sólo después de confirmar que no hay conflictos. `setup migrate --agents --apply` es la reparación segura del perfil de agentes.
3. Para cambios de alcance incierto, usar `spec doctor`, `spec next` o el plan existente antes de editar.
4. Ejecutar la prueba más estrecha que pueda falsar el cambio. Para una suite explícita:

   `node agamenon-cli.js test run --cmd "<comando>" --profile fast|balanced|full`

5. Registrar fricción reproducible con `improve feedback` y distinguir `scope: instance` de `scope: core`. No convertir un caso aislado en una regla global sin evidencia.
6. Antes de release, ejecutar `release check --cmd "<suite>"`. Un PASS solo habilita solicitar autorización; nunca publica por sí mismo.
7. Renderizar el resultado final:

   `node agamenon-cli.js output render --file <resultado.json>`

## Contratos mínimos

Los comandos deterministas son la fuente de verdad para estado, exit code, archivos, linaje, claims, artefactos y gates. La IA puede interpretar el contexto de negocio y redactar una recomendación, pero debe conservar hechos, inferencias, hipótesis y desconocidos separados.

Feedback debe incluir `source`, `scope`, `trigger`, `symptom`, `reproduction`, `expected`, `actual` y `evidence`.

## Límites

- No hacer commit, push, deploy ni publicar sin autorización explícita.
- No ocultar un fallo recortando el log; guardar el log y mostrar solo su referencia.
- No ejecutar `release publish`: el adaptador de destino y la autorización deben ser explícitos.
- El envío remoto de feedback y la API Hub todavía no existen; registrar feedback local y consultar `docs/agamenon/feedback-future.md` para el diseño reservado.
- Si una herramienta determinista puede resolver una comprobación, ejecutarla antes de pedir una interpretación a la IA.
- Tras modificar código, ejecutar `graphify update .` y consultar el grafo para preguntas de arquitectura.
