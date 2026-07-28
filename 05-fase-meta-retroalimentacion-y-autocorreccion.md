# Fase Meta: Micro-Comprobaciones y Autocorrección del Método Agamenón

> **¿Qué es esta fase? (Concepto):** Es el mecanismo de **Retroalimentación Continua (Feedback Loop)**. Asegura que el Método Agamenón no sea rígido ni estático, sino que se auto-corrija y evolucione orgánicamente cada vez que se detecte una fricción o alucinación durante el desarrollo.

---

## 1. Cuándo Se Activa la Micro-Comprobación del Método

La IA o el usuario activarán la Micro-Comprobación del Método Agamenón ante cualquiera de estos 4 disparadores:

1. **Alucinación de Alcance:** La IA intentó modificar archivos fuera de la lista de Fencing de la Micro-Spec.
2. **Prueba `Verify` Fallida por Segunda Vez:** El comando de auto-prueba falló 2 veces seguidas debido a una especificación ambigua.
3. **Omisión de Invariante:** Se violó una regla no-negociable del Roadmap Maestro (ej: credencial expuesta).
4. **Fricción de Flujo:** El usuario tuvo que hacer más de 2 correcciones manuales en una sesión de 20 minutos.

---

## 2. Algoritmo de Micro-Autocorrección (Paso a Paso)

Cuando se active un disparador, la IA debe pausar la sesión y ejecutar estas 3 micro-acciones:

1. **Identificar la Causa Raíz (Micro-Diagnóstico):**  
   - *¿La plantilla era ambigua?*
   - *¿El Prompt Maestro carecía de un Non-Goal explícito?*
   - *¿El tamaño de la feature sobrepasó los 5 archivos?*

2. **Micro-Actualización de la Plantilla / Prompt:**  
   - Editar la plantilla o prompt afectado en `metodo-agamenon/` agregando una regla preventiva o aclaración en español sencillo.
   - *Ejemplo de Micro-Ajuste:* Agregar a `03-fase-2...md` la instrucción: *"Si el endpoint requiere auth, incluir la cabecera `Authorization: Bearer <token>` en el Verify"*.

3. **Registro en el Log de Autocorrección:**  
   Anotar la mejora realizada en el archivo `docs/agamenon/logs/metodo-improvements.md`.

---

## 3. Registro de Mejoras del Método (`docs/agamenon/logs/metodo-improvements.md`)

| Fecha | Disparador / Fricción | Archivo Modificado | Micro-Mejora Aplicada |
| :--- | :--- | :--- | :--- |
| *2026-07-28* | Falla en Verify por auth | `03-fase-2...md` | Se aclaró que el Verify debe llevar token de prueba. |
