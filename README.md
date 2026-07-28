# Método Agamenón v2: Framework de Ingeniería de Software Asistida por IA

> **Propósito:** El **Método Agamenón** es un marco de trabajo científicamente optimizado para maximizar el envío de software funcional a producción (*Time-to-Market*) mediante uso intensivo de IA. Elimina el desperdicio de tokens de OpenSpec, evita la deriva de contexto en ejecuciones desatendidas y permite a un creador no-programador dirigir la ingeniería de software con rigor profesional y control total en **bucle cerrado**.

---

## 🏛️ 1. Fundamentación Científica y Principios Lean

El Método Agamenón sintetiza hallazgos clave de la investigación en productividad de software y desarrollo asistido por IA (2024–2026):

1. **Ley de Little ($\text{Lead Time} = \text{WIP} / \text{Throughput}$):** Reducir el Trabajo en Proceso (*WIP*) disminuye drásticamente el tiempo de entrega. El Método Agamenón impone un límite estricto de **1 sola Micro-Spec activa a la vez**.
2. **Impuesto a la Verificación (METR / AI Dev Studies):** Generar diffs masivos de código aumenta la fatiga cognitiva y frena la productividad hasta en un 4.6x durante la revisión humana. Agamenón limita cada cambio a $\le 5$ archivos y delega la prueba a comandos mecánicos (`Verify`).
3. **Overhead de Tokens de OpenSpec vs. JIT Micro-Specs:** Los frameworks con múltiples capas documentales gastan entre 60% y 80% de tokens en metadocumentación. Agamenón utiliza un **Roadmap Maestro Vivo** único y **Micro-Specs Just-In-Time (JIT)** atómicas.
4. **Trinomio de Descomposición (DDD + USM + FDD):**
   - **Domain-Driven Design (DDD):** Descubre las áreas del negocio (Módulos).
   - **User Story Mapping (USM):** Secuencia el viaje del usuario en el tiempo.
   - **Feature-Driven Development (FDD):** Traduce cada paso a la sintaxis atómica: `<Acción>` `el/la <Resultado>` `<conector>` `un/una <Objeto>`.

---

## ⚖️ 2. Reglas e Invariantes Absolutas

No importa el tamaño del proyecto o el modelo de IA utilizado, estas 5 reglas son **no-negociables**:

1. **Verificación Autónoma Obligatoria (`Verify`):** Ninguna tarea se da por terminada si no ejecuta y pasa un comando automático por consola (`npm test`, `curl`, `build check`).
2. **Cercado de Alcance (Fencing):** Ninguna Micro-Spec puede modificar más de 5 archivos a la vez ni alterar archivos marcados como intocables.
3. **Cero Tolerancia a Credenciales Expuestas:** Claves API y contraseñas siempre van en `.env`, nunca en código fuente.
4. **Única Fuente de Verdad:** Solo existe un Roadmap Maestro. Queda prohibido crear sub-planes o documentación flotante.
5. **Autocorrección Continua en Bucle Cerrado:** Al finalizar la Fase 3, se evalúan obligatoriamente los disparadores de fricción. Si hubo alucinaciones o fallos en `Verify`, la IA invoca automáticamente la Fase Meta y micro-actualiza el método.

---

## 📁 3. Estructura Estándar de Carpetas en Cada Proyecto (`docs/agamenon/`)

En todo proyecto nuevo gestionado con el Método Agamenón, la Fase 00 crea automáticamente la siguiente estructura en la raíz:

```
[TU_PROYECTO]/
 ├── docs/
 │    └── agamenon/
 │         ├── 01-roadmap-maestro.md         <-- Mapa Estratégico Vivo (Living Document)
 │         ├── 00-investigacion-fase0.md     <-- Registro de Fase 0 (Glosario y Viabilidad)
 │         ├── specs/                        <-- Micro-Specs atómicas archivadas
 │         │    ├── SPEC-F1.1-login.md
 │         │    └── SPEC-F1.2-dashboard.md
 │         └── logs/                         <-- Registro de auditoría y feedback
 │              └── metodo-improvements.md
 └── metodo-agamenon/                        <-- Paquete de plantillas y prompts maestros
```

---

## 🔄 4. Ciclo de Vida del Método Agamenón (Bucle Cerrado)

```
[ FASE 00: INIT ]                        ──> 00-init-estructura-de-proyecto.md
   │  Crea la carpeta docs/agamenon/ en la raíz del proyecto.
   ▼
[ FASE 0: INVESTIGACIÓN Y APRENDIZAJE ]  ──> 01-fase-0-investigacion-y-aprendizaje.md
   │  Output: Stack Elegido + Glosario Aprendido + Visto Bueno (GO/NO-GO).
   ▼
[ FASE 1: ROADMAP MAESTRO VIVO ]         ──> 02-fase-1-roadmap-maestro-vivo.md
   │  Output: Living Document con Invariantes, Módulos DDD e Inventario FDD.
   ▼
[ FASE 2: EJECUCIÓN MICRO-SPEC JIT ]      ──> 03-fase-2-micro-spec-atomica.md
   │  Output: 1 Feature en Prod + Test Verify en verde.
   ▼
[ FASE 3: GIT, DEPLOY & EVALUACIÓN ]     ──> 04-fase-3-git-politica-y-despliegue.md
   │  Output: Commit semántico + Push + Smoke Test + AUDITORÍA DE FEEDBACK
   │                                                         │
   │                                            ¿Hubo fricción / error?
   │                                            ├──────> SÍ ──> [ FASE META: AUTOCORRECCIÓN ]
   │                                            │               (Modifica plantilla/prompt)
   └────────────────────────────────────────────┴──────> NO ──> [ FIN DE LA SESIÓN ]
```
