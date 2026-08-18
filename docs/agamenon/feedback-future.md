# Feedback de instancias y Agamenon Hub — diseño futuro

> Estado: DOCUMENTADO, NO IMPLEMENTADO.

Este documento reserva el diseño para que una instancia pueda reportar fricción reproducible al núcleo de Agamenon. No existe todavía `improve submit`, ningún endpoint remoto ni envío automático.

## Contrato previsto

El registro local continuará usando `agamenon.feedback.v1`. La futura envoltura remota debería añadir sólo metadatos necesarios para recepción, deduplicación y trazabilidad:

```json
{
  "schema": "agamenon.feedback.v1",
  "instance": {
    "id": "hash-no-reversible",
    "coreVersion": "4.5.0",
    "nodeVersion": "22.x",
    "os": "windows"
  },
  "scope": "instance|core",
  "severity": "low|medium|high|critical",
  "trigger": "test.run",
  "businessImpact": "Descripción breve del impacto",
  "symptom": "Fallo observable",
  "reproduction": "Comando o secuencia reproducible",
  "expected": "Resultado esperado",
  "actual": "Resultado observado",
  "evidence": [{ "kind": "test-result", "hash": "sha256:..." }],
  "fingerprint": "sha256:...",
  "consent": true
}
```

La instancia debe sanitizar secretos, PII, tokens, dumps, código sensible y rutas absolutas antes de crear cualquier paquete. El envío debe ser explícito, idempotente y revocable; nunca una consecuencia silenciosa de `init`, `test` o `release`.

## Primera implementación futura: GitHub como Hub

La opción inicial será un repositorio central de feedback. Un futuro `improve submit --hub github` validará el esquema, generará un fingerprint y abrirá un issue o pull request con evidencia sanitizada. GitHub Actions podrá clasificar duplicados y convertir únicamente los casos reproducibles en una entrada de mejora del núcleo.

```text
instancia → feedback local → redacción → lint → bundle → envío explícito
          → repositorio central → triage → spec del núcleo → fix + tests
          → nueva versión npm → actualización controlada de instancias
```

No se permitirá que un reporte modifique automáticamente reglas, el núcleo o una publicación.

## Segunda implementación futura: API Hub

Sólo si el volumen, la privacidad o la necesidad de métricas lo justifican se añadirá una API `Agamenon Hub`. Su contrato mínimo deberá contemplar autenticación, tenant/proyecto, idempotency key, rate limit, redacción, retención, auditoría y cola de procesamiento.

```text
instancia → HTTPS Hub → validación → deduplicación → cola/base de datos
          → triage → GitHub/Spec → release revisado
```

El servicio API se construiría en GitHub Actions, se publicaría como imagen en GHCR y se desplegaría desde esa imagen. No forma parte de esta versión.

## Criterios de activación

No iniciar la implementación remota hasta contar con evidencia de varios reportes locales reproducibles y una decisión explícita sobre privacidad, retención, repositorio central y responsables de triage.
