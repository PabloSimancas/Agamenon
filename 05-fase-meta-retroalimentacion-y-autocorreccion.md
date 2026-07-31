# Fase Meta: Matriz de Acción & Feedback Doble Nivel (v3)

> **¿Qué es esta fase? (Concepto):** Es el motor de **Autocorrección Continua**. Se invoca automáticamente desde la **Fase 3** cuando se activa cualquiera de los **6 Disparadores de Fricción**. Aplica la distinción clara entre **Corrección de Instancia (Proyecto Local)** y **Corrección de Sistema (Método Agamenón)**.

---

## 1. Clasificación del Feedback: Doble Nivel

```
                      ¿DÓNDE SE APLICA LA CORRECCIÓN?
                                     │
              ┌──────────────────────┴──────────────────────┐
              ▼                                             ▼
   NIVEL 1: LA INSTANCIA                         NIVEL 2: EL SISTEMA
    (Proyecto Actual)                              (Método Agamenón)
Ubicación: docs/agamenon/                     Ubicación: metodo-agamenon/
Objetivo: Corregir código, .env               Objetivo: Ajustar plantillas y
          o datos locales del proyecto.                 prompts para TODOS los proyectos.
```

---

## 2. Matriz de Acción & Protocolo de Remediación (Los 6 Disparadores)

| Disparador Activado | Camino A Seguir Inmediato | Corrección Nivel 1 (Instancia Local) | Corrección Nivel 2 (Sistema / Método) |
| :--- | :--- | :--- | :--- |
| **1. Exceso de Alcance** (Archivos $>5$ o intocables) | Revertir intocables (`git checkout`) y dividir feature en 2 Micro-Specs. | Actualizar `docs/agamenon/01-roadmap-maestro.md` con las 2 sub-features FDD. | Añadir un `NON-GOAL` de alcance en `06-prompts...md` y ajustar `03-fase-2...md`. |
| **2. Verify Fallido** (Falla en 1er intento) | Analizar log completo de error y corregir causa raíz real. | Corregir código o comando local en `docs/agamenon/XXX-YYY-ZZZ-spec-[nombre].md`. | Clarificar sintaxis de Verify o agregar variables de entorno en `03-fase-2...md`. |
| **3. Intervención Humana** ($>2$ correcciones del usuario) | Pausar programación y confirmar contrato con el usuario. | Incorporar concepto confuso a la investigación padre y actualizar el plan afectado. | Añadir regla aclaratoria al Glosario o Invariantes en `02-fase-1...md`. |
| **4. Violación Invariante** (ej. Credencial expuesta) | Eliminar credencial de código, mover a `.env` y asegurar `.gitignore`. | Guardar clave en `.env` local e incluirlo en `.gitignore`. | Reforzar Invariante de seguridad en `02-fase-1...md` y Prompts. |
| **5. Deriva Sintáctica** (Nomenclatura rota) | Revertir inconsistencias de nombrado y re-leer convenciones. | Ajustar nombres en el código fuente de la app. | Especificar regla de nombrado explícita en Invariantes de `02-fase-1...md`. |
| **6. Parche Superficial** (Silenciar error / bajar test) | Revertir parche (no tragar excepciones) y arreglar causa raíz. | Arreglar la causa raíz real en el código de la app. | Añadir Invariante "Cero Parches Superficiales" en Fase 1 y Non-Goal en Fase 2. |

---

## 3. Registro de Mejoras del Método (`docs/agamenon/logs/metodo-improvements.md`)

| Fecha | Disparador Activado (1-6) | Nivel (Instancia / Sistema) | Archivo Modificado | Micro-Mejora Aplicada |
| :--- | :--- | :--- | :--- | :--- |
| *2026-07-28* | Disparador 2 (Verify Fallido) | Sistema | `03-fase-2...md` | Se especificó puerto dinámico `PORT` en Verify. |
