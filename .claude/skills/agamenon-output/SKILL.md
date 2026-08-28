---
name: agamenon-output
description: Validar, envolver y renderizar resultados Agamenon con salida ejecutiva, evidencia y límites deterministas.
---

# Agamenon Output

Usar al comunicar un resultado, handoff, diagnóstico, decisión o artefacto persistente.

## Flujo

1. Producir un sobre `agamenon.result.v1` con estado, decisión, recomendación, beneficios, riesgos, siguiente acción y evidencia.
2. Validar con `npx --no-install agamenon output lint --file <resultado.json>`.
3. Renderizar con `output render --file <resultado.json> [--style-profile executive|handoff|research|diagnostic]`.
4. Cuando deba persistir o transferirse, envolverlo con `output artifact --file <resultado.json> --out <artefacto.json>` y volver a validar.

La salida ejecutiva empieza por la decisión y termina con una acción. No incluir código, trazas ni logs crudos; enlazar el artefacto. Separar hechos, inferencias, hipótesis y desconocidos. Un resultado ejecutado sin evidencia no pasa.
