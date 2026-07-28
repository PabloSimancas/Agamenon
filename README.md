# Método Agamenón v2.3: Framework de Ingeniería de Software Asistida por IA

> **Propósito:** El **Método Agamenón** es un marco de trabajo científicamente optimizado para maximizar el envío de software funcional a producción (*Time-to-Market*) mediante uso intensivo de IA. Elimina el desperdicio de tokens de OpenSpec, evita la deriva de contexto en ejecuciones desatendidas y permite a un creador no-programador dirigir la ingeniería de software con rigor profesional, **Índice Vivo Único**, **Taxonomía de Carpetas Estandarizada** y **Archivado Automático** por tipo de documento.

---

## 🏛️ 1. Fundamentación Científica y Principios Lean

El Método Agamenón sintetiza hallazgos clave de la investigación en productividad de software y desarrollo asistido por IA (2024–2026):

1. **Ley de Little ($\text{Lead Time} = \text{WIP} / \text{Throughput}$):** Reducir el Trabajo en Proceso (*WIP*) disminuye drásticamente el tiempo de entrega. El Método Agamenón impone un límite estricto de **1 sola Micro-Spec activa a la vez en `specs/active/`**.
2. **Impuesto a la Verificación (METR / AI Dev Studies):** Generar diffs masivos de código aumenta la fatiga cognitiva y frena la productividad hasta en un 4.6x durante la revisión humana. Agamenón limita cada cambio a $\le 5$ archivos y delega la prueba a comandos mecánicos (`Verify`).
3. **Consulta de Tokens Eficiente mediante Índice Vivo:** En lugar de buscar entre decenas de archivos antiguos, la IA consulta **ÚNICAMENTE la Sección 4 del `01-roadmap-maestro.md`** (menos de 20 líneas de contexto) para saber cuál es la siguiente casilla pendiente `[ ]`.
4. **Trinomio de Descomposición (DDD + USM + FDD):**
   - **Domain-Driven Design (DDD):** Descubre las áreas del negocio (Módulos).
   - **User Story Mapping (USM):** Secuencia el viaje del usuario en el tiempo.
   - **Feature-Driven Development (FDD):** Traduce cada paso a la sintaxis atómica: `<Acción>` `el/la <Resultado>` `<conector>` `un/una <Objeto>`.

---

## 📂 2. Taxonomía de Carpetas y Política de Archivado

### A. El Sistema (`metodo-agamenon/`) vs. La Instancia (`docs/agamenon/`)
- **`metodo-agamenon/`**: Paquete maestro estático del método (reutilizable en cualquier proyecto).
- **`docs/agamenon/`**: Carpeta viva específica de la aplicación actual.

### B. Política de Archivado de los 3 Tipos de Documentos

| Tipo de Documento | Ubicación Activa | Ubicación Archivada | Política de Archivado |
| :--- | :--- | :--- | :--- |
| **1. Investigaciones (Fase 0)** | `docs/agamenon/00-investigacion-fase0.md` | `docs/agamenon/research/archive/` | Al aprobar el GO en Fase 0, se archiva como `RESEARCH-F0-[nombre].md`. |
| **2. Planes / Roadmap (Fase 1)** | `docs/agamenon/01-roadmap-maestro.md` (Living Document) | `docs/agamenon/plans/archive/` | El `01-roadmap-maestro.md` **NUNCA se archiva**. Si se crea un plan de módulo específico, al completarse se archiva aquí. |
| **3. Micro-Specs (Fase 2)** | `docs/agamenon/specs/active/` (Máx. 1 archivo) | `docs/agamenon/specs/archive/` | Al pasar la prueba `Verify` y commit (Fase 3), se mueve a `archive/SPEC-[ID].md` y se enlaza en el Roadmap Maestro. |

---

## 📁 3. Estructura Estándar de Carpetas del Proyecto (`docs/agamenon/`)

```
[TU_PROYECTO]/
 └── docs/
      └── agamenon/
           ├── 01-roadmap-maestro.md                   <-- ÍNDICE VIVO ÚNICO (Fuente de Verdad)
           ├── 00-investigacion-fase0.md               <-- Investigación activa actual
           │
           ├── research/
           │    └── archive/                           <-- Investigaciones completadas (Fase 0)
           │         └── RESEARCH-F0-viabilidad-auth.md
           │
           ├── plans/
           │    └── archive/                           <-- Planes de módulos específicos completados (Fase 1)
           │         └── PLAN-F1-modulo-pagos.md
           │
           ├── specs/
           │    ├── active/                            <-- MÁXIMO 1 ARCHIVO AQUÍ (La Micro-Spec actual)
           │    │    └── SPEC-F1.2-dashboard.md
           │    └── archive/                           <-- Micro-Specs completadas (Fase 2)
           │         └── SPEC-F1.1-login.md
           │
           └── logs/
                ├── metodo-improvements.md             <-- Log de mejoras del método (Sistema)
                └── execution-memory.md                <-- Log de memoria del proyecto (Instancia)
```

---

## 🔄 4. Ciclo de Vida del Método Agamenón (Bucle Cerrado)

```
[ FASE 00: INIT ]                        ──> 00-init-estructura-de-proyecto.md
   │  Crea la carpeta docs/agamenon/ y todas sus subcarpetas de archivado.
   ▼
[ FASE 0: INVESTIGACIÓN Y APRENDIZAJE ]  ──> 01-fase-0-investigacion-y-aprendizaje.md
   │  Output: Stack Elegido + Glosario Aprendido + Visto Bueno (GO/NO-GO) → Archiva en research/archive/.
   ▼
[ FASE 1: ROADMAP MAESTRO / ÍNDICE VIVO] ──> 02-fase-1-roadmap-maestro-vivo.md
   │  Output: Living Document con Invariantes, Módulos DDD e Inventario FDD.
   ▼
[ FASE 2: EJECUCIÓN MICRO-SPEC JIT ]      ──> 03-fase-2-micro-spec-atomica.md
   │  Toma la 1ra casilla [ ] del Índice Vivo → Crea spec en specs/active/ → Test Verify en VERDE.
   ▼
[ FASE 3: GIT, ARCHIVADO & AUDITORÍA ]   ──> 04-fase-3-git-politica-y-despliegue.md
   │  Mueve spec de active/ a specs/archive/ → Commit semántico → Marca [x] en Índice Vivo → AUDITORÍA
   │                                                                                             │
   │                                                                                ¿Fricción detectada?
   │                                                                                ├─> SÍ ─> [ FASE META ]
   │                                                                                │         (Evalúa Instancia vs Sistema)
   └────────────────────────────────────────────────────────────────────────────────┴─> NO ─> [ FIN DE LA SESIÓN ]
```
