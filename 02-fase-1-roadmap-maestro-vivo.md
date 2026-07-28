# Fase 1: Roadmap Maestro Vivo (Living Document / Índice Vivo)

> **Ubicación Activa (NUNCA SE ARCHIVA):** `docs/agamenon/01-roadmap-maestro.md`  
> **Ubicación de Planes Específicos Archivados:** `docs/agamenon/plans/archive/PLAN-F1-[modulo].md`  
> **¿Qué es este documento? (Concepto):** Es la **Única Fuente de Verdad** del proyecto. Es el mapa estratégico unificado (Living Document). En un solo paso consolidado, establece la Filosofía, las Reglas Intocables, los Módulos del negocio (DDD) y la lista completa de Micro-Features FDD.

---

## 1. Filosofía y Reglas Intocables / Invariantes (Nivel 1)

| # | Regla Intocable (Invariante) | Racional (Por qué existe) |
| :--- | :--- | :--- |
| **1** | **Verificación Autónoma Obligatoria** | Ninguna tarea se da por terminada sin ejecutar un comando de verificación en verde (`Verify`). Previene código roto. |
| **2** | **Límite de Alcance (Fencing)** | Ninguna Micro-Spec puede modificar más de 5 archivos a la vez. Mantiene los cambios pequeños y seguros. |
| **3** | **Seguridad de Credenciales** | Nunca escribir llaves API ni contraseñas directamente en los archivos de código; usar archivo `.env`. |
| **4** | **Código Limpio y Modular** | Mantener Vanilla CSS y JS modular sin librerías pesadas innecesarias. |

---

## 2. Vocabulario de Límites de Integración (Arquitectura)
* `IN-CODE-DEP`: Librería o código empaquetado dentro de la app.
* `EXTERNAL-SERVICE`: Servicio cloud administrado por terceros (ej: Stripe, Supabase).
* `SELF-HOSTED-SERVICE`: Servicio alojado en nuestro propio servidor/VPS.

| Servicio / Librería | Tipo de Integración | Función en el Proyecto |
| :--- | :--- | :--- |
| **ej: Supabase** | `EXTERNAL-SERVICE` | Base de datos PostgreSQL y gestión de autenticación. |

---

## 3. Módulos del Dominio (DDD) y Decisiones en Cuarentena

### Módulos Principales
1. **Módulo 1 (Usuarios & Autenticación):** Registro, login y perfil.
2. **Módulo 2 (Core del Negocio):** Funcionalidad principal del producto.
3. **Módulo 3 (Pagos y Facturación):** Cobros y suscripciones.

### Cuarentena de Decisiones Abiertas
| Duda / Decisión Abierta | Módulo que Frena | Estado / Nota de Resolución |
| :--- | :--- | :--- |
| *ej: ¿Pago único o recurrente?* | Módulo 3 (Pagos) | **Pendiente:** Definir antes de iniciar Módulo 3. |

---

## 4. Inventario Vivo de Micro-Features FDD (Nivel 3 - ÍNDICE VIVO)
> **Instrucción para la IA:** Para saber qué tarea sigue, lee únicamente esta sección. Toma la primera casilla desmarcada `[ ]`. Al completar la feature en Fase 3, cámbiala a `[x]` agregando el enlace a `specs/archive/`.

### Módulo 1: Usuarios & Autenticación
- [ ] **Feature 1.1:** `<Crear>` `el token JWT de acceso` `para` `un Usuario`  
  - *Escenario:* `CUANDO un usuario ingrese credenciales válidas ENTONCES responder token JWT y HTTP 200`.
- [ ] **Feature 1.2:** `<Renderizar>` `el formulario de Login` `en` `el Frontend`

---

## 5. Registro Vivo de Memoria y Decisiones Técnicas (Log)

| Fecha | Commit ID | Feature ID | Decisión Técnica / Memoria Registrada |
| :--- | :--- | :--- | :--- |
| *2026-07-28* | `0ad6094` | `F1.1` | Se configuró expiración de token JWT a 7 días y almacenamiento en LocalStorage. |
