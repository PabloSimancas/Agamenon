# Roadmap Maestro: Índice global y runner de ejecución

> **Ubicación:** `docs/agamenon/01-roadmap-maestro.md` (nunca se archiva).
> **No es:** el plan concreto de una feature ni una especificación.
> **Qué contiene:** el índice global, dependencias, claims, orden de ejecución y enlaces a Investigación → Plan → Spec. Los planes concretos viven en `XXX-YYY-plan-[nombre].md`.

---

## 1. Filosofía y Reglas Intocables / Invariantes (Nivel 1)

| # | Regla Intocable (Invariante) | Racional (Por qué existe) |
| :--- | :--- | :--- |
| **0** | **Ejecución Prioritaria de Agamenón CLI** | La búsqueda o creación de specs se delega a `agamenon-cli.js` para reducir I/O y salida visible; el ahorro real debe medirse. |
| **1** | **Verificación Autónoma Obligatoria** | Ninguna tarea se da por terminada sin ejecutar un comando de verificación en verde (`Verify`). Previene código roto. |
| **2** | **Límite de Alcance (Fencing)** | Ninguna Micro-Spec puede modificar más de 5 archivos a la vez. Mantiene los cambios pequeños y seguros. |
| **3** | **Seguridad de Credenciales** | Nunca escribir llaves API ni contraseñas directamente en los archivos de código; usar archivo `.env`. |
| **4** | **Código Limpio y Modular** | Mantener Vanilla CSS y JS modular sin librerías pesadas innecesarias. |
| **5** | **Claims y WIP concurrente** | Cada agente usa un `owner` estable y sólo mantiene una spec reclamada. Un loop secuencial admite un claim; un loop `parallel="true"` puede admitir varios owners. |
| **6** | **Barrera de memoria paralela** | Un loop paralelo actualiza su cápsula sólo cuando no quedan claims, evitando que el último agente sobrescriba aprendizajes concurrentes. |
| **7** | **Fronteras de contexto honestas** | `CLEAR_REQUIRED` detiene al agente para `/clear` o sesión nueva. `SOFT_RESET` sólo cambia el foco mediante un puntero; nunca afirma borrar contexto. |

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
1. **Módulo 001-001 (Usuarios & Autenticación):** Registro, login y perfil.
2. **Módulo 001-002 (Core del Negocio):** Funcionalidad principal del producto.
3. **Módulo 001-003 (Pagos y Facturación):** Cobros y suscripciones.

### Cuarentena de Decisiones Abiertas
| Duda / Decisión Abierta | Módulo que Frena | Estado / Nota de Resolución |
| :--- | :--- | :--- |
| *ej: ¿Pago único o recurrente?* | Módulo 001-003 (Pagos) | **Pendiente:** Definir antes de iniciar Módulo 001-003. |

---

## 4. Inventario Vivo de Micro-Features FDD (Nivel 3 - ÍNDICE VIVO)
> **Instrucción para la IA:** Nunca tomes silenciosamente la primera casilla. Usa `next --id <feature> --owner <agente>`, `next --loop <loop> --owner <agente>` o `next --auto --owner <agente>`. Sin selector y con varias candidatas, el CLI sólo las lista.
>
> Para ejecutar todo el plan de principio a fin, configura `plan configure --mode hard|soft --boundary spec|loop --owner <agente>` y usa el ciclo `plan next` → `plan apply` → implementación/Verify/memoria/archive → `plan checkpoint`.

### Módulo 001-001: Usuarios & Autenticación

<!-- AGAMENON:LOOP:START id="auth" parallel="false" -->
#### Loop `auth`: autenticación básica

<!-- AGAMENON:LOOP:MEMORY:START id="auth" -->
### Memoria del loop `auth` — reemplazable

> Esta cápsula representa el estado vigente para continuar. Se reemplaza al cerrar cada spec; no se anexan sesiones ni logs.

- **Objetivo actual:** Completar el flujo básico de autenticación.
- **Siguiente spec:** 001-001-001.
- **Verify vigente:** npm test -- auth

### Estado producido
- Ninguno.

### Decisiones vigentes
- Ninguna.

### Riesgos pendientes
- Ninguno.

### Contexto mínimo
- Módulo de autenticación.

### No volver a explorar
- Ninguno.
<!-- AGAMENON:LOOP:MEMORY:END id="auth" -->

- [ ] **Feature 001-001-001:** `<Crear>` `el token JWT de acceso` `para` `un Usuario` <!-- AGAMENON:ITEM {"loop":"auth","priority":10,"deps":[],"owner":null,"investigation":"001","plan":"001-001"} -->
  - *Escenario:* `CUANDO un usuario ingrese credenciales válidas ENTONCES responder token JWT y HTTP 200`.
- [ ] **Feature 001-001-002:** `<Renderizar>` `el formulario de Login` `en` `el Frontend` <!-- AGAMENON:ITEM {"loop":"auth","priority":20,"deps":["001-001-001"],"owner":null,"investigation":"001","plan":"001-001"} -->
<!-- AGAMENON:LOOP:END id="auth" -->

### Specs independientes
- [ ] **Feature 001-002-001:** `<Crear>` `la página pública de estado` <!-- AGAMENON:ITEM {"loop":null,"priority":50,"deps":[],"owner":null,"investigation":"001","plan":"001-002"} -->

---

<!-- AGAMENON:MEMORY:START -->
## 5. Memoria operativa global — reemplazable

> Conserva sólo estado transversal vigente del proyecto. Cada loop mantiene su propia cápsula inline; no se anexan sesiones ni logs.

- **Objetivo actual:** No definido.
- **Siguiente spec:** No definida.
- **Verify vigente:** No definido.

### Estado producido
- Ninguno.

### Decisiones vigentes
- Ninguna.

### Riesgos pendientes
- Ninguno.

### Contexto mínimo
- Ninguno.

### No volver a explorar
- Ninguno.
<!-- AGAMENON:MEMORY:END -->
