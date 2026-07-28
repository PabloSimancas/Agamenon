# Roadmap Maestro Vivo (Fase 1): [Nombre del Proyecto]

> **¿Qué es este documento? (Concepto):** Es la **Única Fuente de Verdad** de tu proyecto. Actúa como el mapa maestro vivo (*Living Document*). Define las reglas del juego, los módulos del sistema, el inventario de features FDD a construir y la memoria viva de decisiones tomadas.

---

## 1. Filosofía y Reglas Intocables / Invariantes (Nivel 1)

> **Concepto:** Las *Invariantes* son reglas no-negociables que ninguna feature o agente de IA puede violar. Cada regla lleva su racional (el por qué existe) para que la IA sepa el motivo de la restricción.

| # | Regla Intocable (Invariante) | Racional (Por qué existe) |
| :--- | :--- | :--- |
| **1** | **Verificación Autónoma Obligatoria** | Ninguna tarea se da por terminada si no pasa una prueba automática por consola (`Verify`). Previene código roto. |
| **2** | **Límite de Alcance (Fencing)** | Ninguna Micro-Spec puede modificar más de 5 archivos a la vez. Mantiene los cambios pequeños y seguros. |
| **3** | **Seguridad de Credenciales** | Nunca escribir llaves API ni contraseñas directamente en los archivos de código; usar archivo `.env`. |
| **4** | **Código Limpio y Modular** | Mantener Vanilla CSS y JS modular sin librerías pesadas innecesarias. |

---

## 2. Vocabulario de Límites de Integración (Arquitectura de Servicios)

> **Concepto:** Clasificar las dependencias del proyecto usando etiquetas claras para saber exactamente qué se programa desde cero y qué se consume como servicio externo.

* `IN-CODE-DEP`: Librería o código que se empaqueta dentro de la aplicación.
* `EXTERNAL-SERVICE`: Servicio en la nube administrado por terceros (ej: Stripe, OpenAI, Supabase).
* `SELF-HOSTED-SERVICE`: Contenedor o servicio alojado en nuestro propio servidor/VPS.
* `REFERENCE-ONLY`: Repositorio o código de ejemplo que solo se lee para aprender, nunca se copia directo.

| Dependencia / Servicio | Tipo de Integración | Función en el Proyecto |
| :--- | :--- | :--- |
| **ej: Supabase** | `EXTERNAL-SERVICE` | Base de datos PostgreSQL y gestión de autenticación. |
| **ej: FontAwesome** | `IN-CODE-DEP` | Iconos visuales en el Frontend. |

---

## 3. Módulos del Dominio (DDD) y Cuarentena de Decisiones Abiertas

> **Concepto:** Divide la aplicación en 3 o 4 grandes áreas (Módulos). Además, incluye una sección de *Cuarentena* para anotar dudas abiertas que frenan un módulo concreto, evitando que la incertidumbre se disfrace de hecho.

### Módulos Principales
1. **Módulo 1 (Usuarios & Permisos):** Registro, login y perfil del usuario.
2. **Módulo 2 (Core del Negocio):** Funcionalidad principal del producto.
3. **Módulo 3 (Pagos y Facturación):** Cobros y suscripciones.

### Cuarentena de Decisiones Abiertas (Open Decisions)
> **Regla:** Ninguna Micro-Spec de un módulo se ejecuta mientras su decisión abierta siga sin resolverse.

| Duda / Decisión Abierta | Módulo que Frena | Estado / Nota de Resolución |
| :--- | :--- | :--- |
| *ej: ¿Usar cobro único o suscripción recurrente?* | Módulo 3 (Pagos) | **Pendiente:** Definir en Fase 0 antes de iniciar Módulo 3. |

---

## 4. Inventario Vivo de Micro-Features FDD (Nivel 3)

> **Concepto:** Es la lista de tareas ejecutables escritas con la Fórmula FDD:  
> **`<Acción>` `el/la <Resultado>` `<conector>` `un/una <Objeto>`**
> 
> También se pueden especificar requisitos con la sintaxis de escenario:  
> **`CUANDO <condición> ENTONCES <resultado esperado>`**

### Módulo 1: Usuarios & Permisos
- [ ] **Feature 1.1:** `<Crear>` `el token JWT de acceso` `para` `un Usuario`  
  - *Escenario:* `CUANDO un usuario ingrese credenciales válidas ENTONCES responder token JWT y HTTP 200`.
- [ ] **Feature 1.2:** `<Renderizar>` `el formulario de Login` `en` `el Frontend`
- [ ] **Feature 1.3:** `<Validar>` `el correo electrónico` `de` `un Registro`

### Módulo 2: Core del Negocio
- [ ] **Feature 2.1:** `<Cargar>` `la lista de elementos` `para` `el Dashboard`
- [ ] **Feature 2.2:** `<Guardar>` `un nuevo registro` `en` `la Base de Datos`

---

## 5. Registro Vivo de Memoria y Decisiones Técnicas (Log)

> **Concepto:** Este es el "Diario de Bordo" del proyecto. Cuando la IA completa y verifica una Micro-Spec de 20 minutos, escribe 1 línea aquí para dejar constancia de lo aprendido y decidido.

| Fecha | Commit ID | Feature ID | Decisión Técnica / Memoria Registrada |
| :--- | :--- | :--- | :--- |
| *2026-07-28* | `0ad6094` | `F1.1` | Se configuró expiración de token JWT a 7 días y almacenamiento en LocalStorage. |
