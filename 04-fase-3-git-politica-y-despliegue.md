# Fase 3: Política de Git, Commit Semántico y Despliegue Automático

> **¿Qué es esta fase? (Concepto):** Es el protocolo obligatorio post-verificación. Una vez que la prueba `Verify` de la Fase 2 pasa en verde, esta fase rige cómo se empaqueta el cambio en Git, se actualiza el Roadmap Maestro y se verifica la salida a producción.

---

## 1. Política de Commits Semánticos

Cada commit debe seguir el formato estándar:

```bash
<tipo>(<módulo>): <Acción> <Resultado en sintaxis FDD>
```

### Tipos Permitidos:
- `feat`: Nueva Micro-Feature completada y verificada.
- `fix`: Corrección de un fallo o error en una feature existente.
- `docs`: Cambios en documentación o en el Roadmap Maestro.
- `refactor`: Mejora de código sin cambiar la funcionalidad comprobada.

### Ejemplos Válidos:
- `feat(auth): <Crear> el token JWT de acceso para un Usuario`
- `docs(roadmap): <Marcar> completada la Feature 1.1`

---

## 2. Protocolo de Cierre Automático (Paso a Paso)

Una vez que la prueba `Verify` de la Micro-Spec está en VERDE:

1. **Git Add & Commit Semántico:**
   ```bash
   git add .
   git commit -m "feat([ID_Feature]): <Acción> <Resultado>"
   ```
2. **Actualización de la Fase 1 (`docs/agamenon/01-roadmap-maestro.md`):**
   - Cambiar `[ ]` por `[x]` en la casilla de la feature correspondiente.
   - Añadir 1 línea en la **Sección 5 (Registro de Memoria)**: `Fecha | Commit ID | Feature ID | Decisión Técnica`.
3. **Empuje a Git Remote (Si aplica):**
   ```bash
   git push origin main
   ```
4. **Verificación Post-Deploy en Producción (Smoke Test):**
   - Ejecutar una comprobación rápida en el servidor/VPS o un `curl` al dominio desplegado para confirmar que el sitio o API sigue respondiendo `200 OK`.

---

## 3. Criterio de Éxito de la Fase 3
- [ ] El código pasa la verificación mecánica.
- [ ] Commit realizado con sintaxis semántica.
- [ ] Roadmap Maestro marcado `[x]` y log registrado.
- [ ] Cambios enviados al repositorio remoto y verificados en prod.
