# Fase 3: Política de Git, Commit Semántico, Despliegue y Evaluación de Feedback

> **¿Qué es esta fase? (Concepto):** Es el protocolo obligatorio de cierre post-verificación. Una vez que la prueba `Verify` de la Fase 2 pasa en verde, esta fase rige cómo se empaqueta el cambio en Git, se actualiza el Roadmap Maestro, se realiza el despliegue y **se evalúan automáticamente los disparadores de autocorrección (Bucle Cerrado)**.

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

---

## 2. Protocolo de Cierre Automático (Paso a Paso)

Una vez que la prueba `Verify` de la Micro-Spec está en VERDE:

1. **Git Add & Commit Semántico:**
   ```bash
   git add .
   git commit -m "feat([ID_Feature]): <Acción> <Resultado>"
   ```
2. **Actualización del Roadmap Maestro (`docs/agamenon/01-roadmap-maestro.md`):**
   - Cambiar `[ ]` por `[x]` en la casilla de la feature correspondiente.
   - Añadir 1 línea en la **Sección 5 (Registro de Memoria)**: `Fecha | Commit ID | Feature ID | Decisión Técnica`.
3. **Empuje a Git Remote (Si aplica):**
   ```bash
   git push origin main
   ```
4. **EVALUACIÓN OBLIGATORIA DE DISPARADORES DE FEEDBACK (Bucle Cerrado):**  
   La IA debe responder internamente a 3 preguntas de control antes de cerrar:
   - *¿Se modificaron $>5$ archivos o se intentó tocar un intocable?* (SÍ / NO)
   - *¿La prueba `Verify` falló en el primer intento?* (SÍ / NO)
   - *¿El usuario tuvo que dar $>2$ indicaciones de corrección de rumbo?* (SÍ / NO)
   
   - **Si todas son NO:** Fin de la sesión.
   - **Si alguna es SÍ:** Invocar **inmediatamente la Fase Meta (`05-fase-meta...md`)**, aplicar la micro-corrección en la plantilla/prompt ambiguo y registrar el log en `docs/agamenon/logs/metodo-improvements.md`.

---

## 3. Criterio de Éxito de la Fase 3
- [ ] El código pasa la verificación mecánica.
- [ ] Commit semántico realizado y enviado a Git remote.
- [ ] Roadmap Maestro marcado `[x]` y memoria registrada.
- [ ] Auditoría de disparadores realizada (y Fase Meta ejecutada si aplicaba).
