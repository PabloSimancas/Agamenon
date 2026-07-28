# Fase 3: Política de Git, Despliegue, Archivado y Auditoría de Feedback

> **¿Qué es esta fase? (Concepto):** Es el protocolo obligatorio de cierre post-verificación. Una vez que la prueba `Verify` de la Fase 2 pasa en verde, esta fase rige cómo se archiva el documento a `docs/agamenon/archive/`, se empaqueta el cambio en Git, se actualiza el Índice Vivo en el Roadmap Maestro, se realiza el despliegue y **se evalúan obligatoriamente los 6 disparadores de autocorrección**.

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

## 2. Protocolo de Cierre Automático y Archivado (Paso a Paso)

Una vez que la prueba `Verify` de la Micro-Spec está en VERDE:

1. **Mover Archivo a Archivado:**
   - Mover `docs/agamenon/XXX-YYY-ZZZ-spec-[nombre].md` a `docs/agamenon/archive/XXX-YYY-ZZZ-spec-[nombre].md`.
2. **Git Add & Commit Semántico:**
   ```bash
   git add .
   git commit -m "feat([ID_Feature]): <Acción> <Resultado>"
   ```
3. **Actualización del Índice Vivo (`docs/agamenon/01-roadmap-maestro.md`):**
   - Cambiar `[ ]` por `[x]` en la casilla de la feature correspondiente y agregar el enlace: `[x] Feature 001-001-001 (archive/001-001-001-spec-login.md)`.
   - Añadir 1 línea en la **Sección 5 (Registro de Memoria)**: `Fecha | Commit ID | Feature ID | Decisión Técnica`.
4. **Empuje a Git Remote & Smoke Test:**
   ```bash
   git push origin main
   ```
5. **AUDITORÍA OBLIGATORIA DE LOS 6 DISPARADORES DE FEEDBACK:**  
   La IA responde a las 6 preguntas de control:
   - ¿Disparador 1 (Exceso de Alcance)?
   - ¿Disparador 2 (Verify Fallido)?
   - ¿Disparador 3 (Intervención Humana)?
   - ¿Disparador 4 (Violación de Invariante)?
   - ¿Disparador 5 (Deriva Sintáctica)?
   - ¿Disparador 6 (Parche Superficial)?

   ---
   - **Si las 6 son NO:** Fin de la sesión.
   - **Si cualquiera es SÍ:** Invocar **inmediatamente la Fase Meta (`05-fase-meta...md`)**, aplicar la corrección Nivel 1 (Instancia) o Nivel 2 (Sistema) según corresponda, y registrar el log.

---

## 3. Criterio de Éxito de la Fase 3
- [ ] Documento movido a `docs/agamenon/archive/`.
- [ ] Commit semántico realizado y enviado a Git remote.
- [ ] Índice Vivo en Roadmap Maestro marcado `[x]` con enlace al archivo archivado.
- [ ] Auditoría de 6 disparadores realizada.
