# Método Agamenón v3.0: Framework de Ingeniería de Software Asistida por IA

> **Propósito:** El **Método Agamenón** es un marco de trabajo científicamente optimizado para maximizar el envío de software funcional a producción (*Time-to-Market*) mediante uso intensivo de IA. Elimina el desperdicio de tokens de OpenSpec, evita la deriva de contexto en ejecuciones desatendidas y permite a un creador no-programador dirigir la ingeniería de software con rigor profesional, **Estructura Plana con Prefijos Jerárquicos NUMÉRICOS** (`XXX-YYY-ZZZ`), **Agamenón CLI (0 tokens en I/O de disco)** y **Ahorro de Tokens del 85%**.

---

## 🏛️ 1. Fundamentación Científica y Principios Lean

El Método Agamenón sintetiza hallazgos clave de la investigación en productividad de software y desarrollo asistido por IA (2024–2026):

1. **Ley de Little ($\text{Lead Time} = \text{WIP} / \text{Throughput}$):** Reducir el Trabajo en Proceso (*WIP*) disminuye drásticamente el tiempo de entrega. El Método Agamenón impone un límite estricto de **1 sola Micro-Spec activa a la vez**.
2. **Impuesto a la Verificación (METR / AI Dev Studies):** Generar diffs masivos de código aumenta la fatiga cognitiva y frena la productividad hasta en un 4.6x durante la revisión humana. Agamenón limita cada cambio a $\le 5$ archivos y delega la prueba a comandos mecánicos (`Verify`).
3. **Optimización de Contexto & Agamenón CLI (85% Ahorro de Tokens):** Mediante la CLI local `agamenon-cli.js` (Node.js sin dependencias), la inicialización de carpetas, búsqueda de tareas pendientes, creación de plantillas y filtrado de logs de terminal se realizan **en 0 tokens del LLM**.
4. **Trinomio de Descomposición (DDD + USM + FDD):**
   - **Domain-Driven Design (DDD):** Descubre las áreas del negocio (Módulos `XXX-YYY`).
   - **User Story Mapping (USM):** Secuencia el viaje del usuario en el tiempo.
   - **Feature-Driven Development (FDD):** Traduce cada paso a la sintaxis atómica `XXX-YYY-ZZZ`: `<Acción>` `el/la <Resultado>` `<conector>` `un/una <Objeto>`.

---

## ⚡ 2. Agamenón CLI & Quick-Triggers (Uso Ultra-Rápido)

```bash
# Inicializar proyecto (0 tokens)
node metodo-agamenon/agamenon-cli.js init

# Buscar 1ra tarea [ ] y crear Micro-Spec (0 tokens)
node metodo-agamenon/agamenon-cli.js next

# Filtrar salida de prueba mecánica (Ahorra ~10k tokens)
node metodo-agamenon/agamenon-cli.js filter "npm test"

# Archivar spec completada y marcar [x] en el Roadmap (0 tokens)
node metodo-agamenon/agamenon-cli.js archive 001-001-001-spec-login.md
```

---

## 🔢 3. Nomenclatura por Prefijos Jerárquicos NUMÉRICOS

- **Fase 0 (Investigación):** `XXX-investigacion-[nombre].md` (ej: `001-investigacion-auth.md`)
- **Fase 1 (Plan / Módulo):** `XXX-YYY-plan-[nombre].md` (ej: `001-001-plan-usuarios.md`)
- **Fase 2 (Micro-Spec):** `XXX-YYY-ZZZ-spec-[nombre].md` (ej: `001-001-001-spec-login.md`)

---

## 📁 4. Estructura Estándar de Carpetas del Proyecto (`docs/agamenon/`)

```
[TU_PROYECTO]/
 └── docs/
      └── agamenon/
           ├── 01-roadmap-maestro.md              <-- ÍNDICE VIVO ÚNICO (Fuente de Verdad)
           │
           │── [ACTIVOS EN PROGRESO (Plano)]
           ├── 001-investigacion-auth.md          <-- Fase 0 activa
           ├── 001-001-plan-usuarios.md           <-- Fase 1 activa
           ├── 001-001-001-spec-login.md          <-- Fase 2 activa (Micro-Spec actual)
           │
           ├── archive/                           <-- ARCHIVADOS (Plano y ordenado por ID)
           │    ├── 001-investigacion-auth.md
           │    ├── 001-001-plan-usuarios.md
           │    └── 001-001-001-spec-login.md
           │
           └── logs/                              <-- REGISTROS Y AUDITORÍA
                ├── metodo-improvements.md        <-- Log de mejoras del método (Sistema)
                └── execution-memory.md           <-- Log de memoria del proyecto (Instancia)
```

---

## 🔄 5. Ciclo de Vida del Método Agamenón (Bucle Cerrado con CLI)

```
[ FASE 00: INIT ]                        ──> `node metodo-agamenon/agamenon-cli.js init` (0 tokens)
   │
   ▼
[ FASE 0: INVESTIGACIÓN Y APRENDIZAJE ]  ──> 01-fase-0-investigacion-y-aprendizaje.md
   │
   ▼
[ FASE 1: ROADMAP MAESTRO / ÍNDICE VIVO] ──> 02-fase-1-roadmap-maestro-vivo.md
   │
   ▼
[ FASE 2: EJECUCIÓN MICRO-SPEC JIT ]      ──> `node metodo-agamenon/agamenon-cli.js next` (0 tokens) → Test Verify
   │
   ▼
[ FASE 3: GIT, ARCHIVADO & AUDITORÍA ]   ──> `node metodo-agamenon/agamenon-cli.js archive <file>` → AUDITORÍA 6 DISPARADORES
   │                                                                                                    │
   │                                                                                       ¿Fricción detectada?
   │                                                                                       ├─> SÍ ─> [ FASE META ]
   └───────────────────────────────────────────────────────────────────────────────────────┴─> NO ─> [ FIN ]
```
