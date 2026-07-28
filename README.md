# Método Agamenón v3: Framework de Ingeniería de Software Asistida por IA

> **Propósito:** El **Método Agamenón** es un marco de trabajo científicamente optimizado para maximizar el envío de software funcional a producción (*Time-to-Market*) mediante uso intensivo de IA. Elimina la sobre-ingeniería de carpetas anidadas mediante una **Estructura Plana con Prefijos Jerárquicos NUMÉRICOS** (`XXX-YYY-ZZZ`), un **Índice Vivo Único** y **Feedback Doble Nivel (Instancia vs Sistema)**.

---

## 🏛️ 1. Fundamentación Científica y Principios Lean

El Método Agamenón sintetiza hallazgos clave de la investigación en productividad de software y desarrollo asistido por IA (2024–2026):

1. **Ley de Little ($\text{Lead Time} = \text{WIP} / \text{Throughput}$):** Reducir el Trabajo en Proceso (*WIP*) disminuye drásticamente el tiempo de entrega. El Método Agamenón impone un límite estricto de **1 sola Micro-Spec activa a la vez**.
2. **Impuesto a la Verificación (METR / AI Dev Studies):** Generar diffs masivos de código aumenta la fatiga cognitiva y frena la productividad hasta en un 4.6x durante la revisión humana. Agamenón limita cada cambio a $\le 5$ archivos y delega la prueba a comandos mecánicos (`Verify`).
3. **Consulta de Tokens Eficiente mediante Índice Vivo:** En lugar de buscar entre decenas de archivos antiguos, la IA consulta **ÚNICAMENTE la Sección 4 del `01-roadmap-maestro.md`** (menos de 20 líneas de contexto) para saber cuál es la siguiente casilla pendiente `[ ]`.
4. **Trinomio de Descomposición (DDD + USM + FDD):**
   - **Domain-Driven Design (DDD):** Descubre las áreas del negocio (Módulos `XXX-YYY`).
   - **User Story Mapping (USM):** Secuencia el viaje del usuario en el tiempo.
   - **Feature-Driven Development (FDD):** Traduce cada paso a la sintaxis atómica `XXX-YYY-ZZZ`: `<Acción>` `el/la <Resultado>` `<conector>` `un/una <Objeto>`.

---

## 🔢 2. Nomenclatura por Prefijos Jerárquicos NUMÉRICOS

Todos los documentos del proyecto utilizan una numeración jerárquica clara para trazabilidad visual inmediata:

- **Fase 0 (Investigación):** `XXX-investigacion-[nombre].md` (ej: `001-investigacion-auth.md`)
- **Fase 1 (Plan / Módulo):** `XXX-YYY-plan-[nombre].md` (ej: `001-001-plan-usuarios.md`)
- **Fase 2 (Micro-Spec):** `XXX-YYY-ZZZ-spec-[nombre].md` (ej: `001-001-001-spec-login.md`)

---

## 📁 3. Estructura Estándar de Carpetas del Proyecto (`docs/agamenon/`)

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

## 🔄 4. Ciclo de Vida del Método Agamenón (Bucle Cerrado)

```
[ FASE 00: INIT ]                        ──> 00-init-estructura-de-proyecto.md
   │  Crea la carpeta docs/agamenon/, archive/ y logs/.
   ▼
[ FASE 0: INVESTIGACIÓN Y APRENDIZAJE ]  ──> 01-fase-0-investigacion-y-aprendizaje.md
   │  Output: Stack Elegido + Glosario + GO/NO-GO → Mueve a archive/.
   ▼
[ FASE 1: ROADMAP MAESTRO / ÍNDICE VIVO] ──> 02-fase-1-roadmap-maestro-vivo.md
   │  Output: Living Document con Invariantes, Módulos DDD e Inventario FDD (ID XXX-YYY-ZZZ).
   ▼
[ FASE 2: EJECUCIÓN MICRO-SPEC JIT ]      ──> 03-fase-2-micro-spec-atomica.md
   │  Toma la 1ra casilla [ ] del Índice Vivo → Crea XXX-YYY-ZZZ-spec-[nombre].md → Test Verify en VERDE.
   ▼
[ FASE 3: GIT, ARCHIVADO & AUDITORÍA ]   ──> 04-fase-3-git-politica-y-despliegue.md
   │  Mueve spec a archive/ → Commit semántico → Marca [x] en Índice Vivo → AUDITORÍA DE DISPARADORES
   │                                                                               │
   │                                                                  ¿Fricción detectada?
   │                                                                  ├─> SÍ ─> [ FASE META ]
   │                                                                  │         (Evalúa Instancia vs Sistema)
   └──────────────────────────────────────────────────────────────────┴─> NO ─> [ FIN DE LA SESIÓN ]
```
