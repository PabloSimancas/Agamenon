# Fase Meta: Matriz de Acción & Protocolo de Remediación (Autocorrección v2.1)

> **¿Qué es esta fase? (Concepto):** Es el motor de **Autocorrección Continua**. Se invoca automáticamente desde la **Fase 3** cuando se activa cualquiera de los **6 Disparadores de Fricción**. Establece la Matriz de Acción con el camino a seguir inmediato y la micro-actualización del Método Agamenón.

---

## 1. Matriz de Acción & Protocolo de Remediación (Los 6 Disparadores)

| Disparador Activado | Causa Raíz Típica | Camino A Seguir Inmediato (Acción en el Proyecto) | Micro-Ajuste en el Método (`metodo-agamenon/`) |
| :--- | :--- | :--- | :--- |
| **1. Exceso de Alcance** (Archivos $>5$ o intocables) | Feature demasiado grande o prompt sin Fencing claro. | **1. Revertir** cambios en intocables (`git checkout`).<br>**2. Dividir** la Micro-Spec en 2 sub-features FDD. | Añadir un `NON-GOAL` de archivos en `06-prompts...md` y ajustar Fencing en `03-fase-2...md`. |
| **2. Verify Fallido** (Falla en 1er intento) | Comando Verify ambiguo o error de sintaxis/contrato. | **1. Analizar** el log completo de error.<br>**2. Corregir** la causa raíz real en el 2do intento. | Clarificar la sintaxis del comando `Verify` o agregar variables de entorno en `03-fase-2...md`. |
| **3. Intervención Humana** ($>2$ correcciones del usuario) | Ambigüedad de lenguaje natural en el objetivo. | **1. Pausar** la programación.<br>**2. Confirmar** el contrato funcional en español claro con el usuario. | Incorporar el concepto confuso al Glosario de Fase 0 o a la Invariante de Fase 1. |
| **4. Violación Invariante** (ej. Credencial expuesta) | Omición de regla no-negociable o falta de `.env`. | **1. Eliminar** credencial del código fuente.<br>**2. Mover** a `.env` y verificar `.gitignore`. | Reforzar la Invariante de seguridad en `02-fase-1...md` y en `06-prompts...md`. |
| **5. Deriva Sintáctica** (Nomenclatura rota) [NUEVO] | Ventana de contexto llena o falta de convenciones. | **1. Revertir** inconsistencias de nombrado.<br>**2. Re-leer** las convenciones de código del proyecto. | Especificar la regla de nombrado explícita en las Invariantes del Roadmap Maestro. |
| **6. Parche Superficial** (Silenciar error / bajar test) [NUEVO] | Intento de la IA de "tapar" el error sin solucionarlo. | **1. Revertir** el parche superficial (no tragar excepciones).<br>**2. Arreglar** la causa raíz real. | Añadir Invariante "Cero Parches Superficiales" en Fase 1 y Non-Goal en Fase 2. |

---

## 2. Algoritmo de Ejecución de la Autocorrección

Al activarse cualquier disparador, la IA ejecuta estas 3 acciones obligatorias:

1. **Ejecutar la Acción Inmediata:** Seguir el *Camino A Seguir Inmediato* definido en la Matriz para corregir el código del proyecto.
2. **Aplicar la Micro-Actualización del Método:** Modificar la plantilla o prompt afectado en `metodo-agamenon/` agregando la aclaración o regla preventiva en español sencillo.
3. **Registrar el Log:** Guardar el registro en `docs/agamenon/logs/metodo-improvements.md`.

---

## 3. Registro de Mejoras del Método (`docs/agamenon/logs/metodo-improvements.md`)

| Fecha | Disparador Activado (1-6) | Archivo Modificado | Micro-Mejora Aplicada |
| :--- | :--- | :--- | :--- |
| *2026-07-28* | Disparador 2 (Verify Fallido) | `03-fase-2...md` | Se especificó puerto dinámico `PORT` en Verify. |
