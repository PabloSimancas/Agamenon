---
name: agamenon-release
description: Comprobar que un proyecto cumple los gates locales para release y separar preparación técnica de autorización de publicación.
---

# Agamenon Release

Usar al preparar una entrega. `release` verifica; no publica por sí mismo.

## Flujo

1. Ejecutar las pruebas requeridas y conservar su recibo fresco.
2. Ejecutar `npx --no-install agamenon release check --json-out` o `release check --cmd "<suite>"` para una suite explícita.
3. Revisar doctor, test, recibo fresco, diseño/suites requerido, guard de cierre, package-check, output-lint y artefacto `output.v2`.
4. Resolver todo estado `BLOCKED` y repetir desde la prueba si el diff cambió.

Un PASS solo significa que los gates locales están listos para solicitar autorización. La publicación requiere autorización explícita, versión y adaptador de destino; nunca ejecutar ni sugerir `release publish` como efecto implícito.
