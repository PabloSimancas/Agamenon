# Fase Meta: Micro-Comprobaciones y Autocorrección del Método Agamenón

> **¿Qué es esta fase? (Concepto):** Es el mecanismo de **Retroalimentación Continua (Bucle Cerrado)**. Se invoca automáticamente desde la **Fase 3** o cuando se detecte una fricción durante el desarrollo. Asegura que el Método Agamenón no sea rígido, sino que se auto-corrija y evolucione orgánicamente.

---

## 1. Disparadores de Invocación Automática

Esta fase se activa inmediatamente cuando la evaluación post-ejecución de la Fase 3 detecta cualquiera de estos 4 eventos:

1. **Exceso de Alcance (Fencing Violado):** La IA intentó modificar más de 5 archivos o tocar un archivo intocable.
2. **Prueba `Verify` Fallida:** El comando de auto-prueba falló en el primer intento debido a una especificación ambigua.
3. **Violación de Invariante:** Se omitió una regla no-negociable del Roadmap Maestro (ej: credencial expuesta).
4. **Intervención Humana:** El usuario tuvo que hacer más de 2 correcciones manuales en una sesión de 20 minutos.

---

## 2. Algoritmo de Micro-Autocorrección (Paso a Paso)

Cuando se activa la Fase Meta, la IA debe realizar estas 3 micro-acciones:

1. **Micro-Diagnóstico (Causa Raíz):**  
   - Identificar si la falla fue causada por ambigüedad en la plantilla, falta de un Non-Goal en el prompt maestro o mal dimensionamiento de la feature.

2. **Micro-Actualización Directa:**  
   - Modificar la plantilla o prompt afectado dentro de `metodo-agamenon/` agregando la regla preventiva o aclaración en español sencillo.
   - *Ejemplo:* Añadir a `03-fase-2...md`: *"Si el comando Verify requiere un puerto específico, usar variable de entorno `PORT`."*

3. **Registro en el Log de Autocorrección:**  
   - Guardar la micro-mejora realizada en `docs/agamenon/logs/metodo-improvements.md`.

---

## 3. Registro de Mejoras del Método (`docs/agamenon/logs/metodo-improvements.md`)

| Fecha | Disparador / Fricción | Archivo Modificado | Micro-Mejora Aplicada |
| :--- | :--- | :--- | :--- |
| *2026-07-28* | Falla en Verify por auth | `03-fase-2...md` | Se aclaró que el Verify debe llevar token de prueba. |
