# Fase 3: Política de Git, Commit Semántico, Despliegue y Auditoría de Feedback (6 Disparadores)

> **¿Qué es esta fase? (Concepto):** Es el protocolo obligatorio de cierre post-verificación. Una vez que la prueba `Verify` de la Fase 2 pasa en verde, esta fase rige cómo se empaqueta el cambio en Git, se actualiza el Roadmap Maestro, se realiza el despliegue y **se evalúan obligatoriamente los 6 disparadores de autocorrección (Bucle Cerrado)**.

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

## 2. Protocolo de Cierre Automático y Auditoría de los 6 Disparadores

Una vez que la prueba `Verify` de la Micro-Spec está en VERDE:

1. **Git Add & Commit Semántico:**
   ```bash
   git add .
   git commit -m "feat([ID_Feature]): <Acción> <Resultado>"
   ```
2. **Actualización del Roadmap Maestro (`docs/agamenon/01-roadmap-maestro.md`):**
   - Cambiar `[ ]` por `[x]` en la casilla de la feature correspondiente.
   - Añadir 1 línea en la **Sección 5 (Registro de Memoria)**: `Fecha | Commit ID | Feature ID | Decisión Técnica`.
3. **Empuje a Git Remote & Smoke Test:**
   ```bash
   git push origin main
   ```
4. **AUDITORÍA OBLIGATORIA DE LOS 6 DISPARADORES DE FEEDBACK:**  
   La IA debe responder internamente a las 6 preguntas de control antes de dar por terminada la sesión:

   - **¿Disparador 1 (Exceso de Alcance)?** ¿Se modificaron $>5$ archivos o se tocó un intocable?
   - **¿Disparador 2 (Verify Fallido)?** ¿El comando `Verify` falló en el primer intento?
   - **¿Disparador 3 (Intervención Humana)?** ¿El usuario corrigió el rumbo $>2$ veces?
   - **¿Disparador 4 (Violación de Invariante)?** ¿Se expuso una credencial o violó una regla intocable?
   - **¿Disparador 5 (Deriva Sintáctica)?** ¿Se cambió la nomenclatura o convención de código del proyecto?
   - **¿Disparador 6 (Parche Superficial)?** ¿Se intentó arreglar un fallo silenciando una excepción o bajando un test?

   ---
   - **Si las 6 son NO:** Fin de la sesión.
   - **Si cualquiera es SÍ:** Invocar **inmediatamente la Fase Meta (`05-fase-meta...md`)**, ejecutar la Matriz de Acción & Remediación, aplicar la micro-corrección en `metodo-agamenon/` y registrar el log en `docs/agamenon/logs/metodo-improvements.md`.

---

## 3. Criterio de Éxito de la Fase 3
- [ ] Código verificado y commit semántico realizado.
- [ ] Push a remote y Smoke Test de producción ejecutado.
- [ ] Roadmap Maestro marcado `[x]` y memoria registrada.
- [ ] Auditoría de 6 disparadores realizada (y Fase Meta ejecutada si aplicaba).
