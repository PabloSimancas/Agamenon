# Método Agamenón v2.2: Framework de Ingeniería de Software Asistida por IA

> **Propósito:** El **Método Agamenón** es un marco de trabajo científicamente optimizado para maximizar el envío de software funcional a producción (*Time-to-Market*) mediante uso intensivo de IA. Elimina el desperdicio de tokens de OpenSpec, evita la deriva de contexto en ejecuciones desatendidas y permite a un creador no-programador dirigir la ingeniería de software con rigor profesional, **Índice Vivo Único**, **Archivado Automático de Specs (`specs/active/` vs `specs/archive/`)** y **Feedback Doble Nivel (Instancia vs Sistema)**.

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

## ⚖️ 2. Reglas e Invariantes Absolutas

1. **Verificación Autónoma Obligatoria (`Verify`):** Ninguna tarea se da por terminada si no ejecuta y pasa un comando automático por consola (`npm test`, `curl`, `build check`).
2. **Cercado de Alcance (Fencing):** Ninguna Micro-Spec puede modificar más de 5 archivos a la vez ni alterar archivos intocables.
3. **Cero Tolerancia a Credenciales Expuestas:** Claves API y contraseñas siempre van en `.env`, nunca en código fuente.
4. **Índice Vivo Central:** El `01-roadmap-maestro.md` es la Única Fuente de Verdad. Todas las Micro-Specs completadas se archivan en `specs/archive/` y se enlazan desde el Roadmap.
5. **Feedback Doble Nivel:** Distinción explícita entre corregir el proyecto local (**Nivel 1 Instancia** en `docs/agamenon/`) y mejorar el framework general (**Nivel 2 Sistema** en `metodo-agamenon/`).

---

## 📁 3. Estructura Estándar de Carpetas en Cada Proyecto (`docs/agamenon/`)

```
[TU_PROYECTO]/
 ├── docs/
 │    └── agamenon/
 │         ├── 01-roadmap-maestro.md         <-- EL ÍNDICE VIVO ÚNICO (Solo lees esto para saber qué sigue)
 │         ├── 00-investigacion-fase0.md     <-- Registro de Fase 0 (Glosario y Viabilidad)
 │         ├── specs/
 │         │    ├── active/                  <-- MÁXIMO 1 ARCHIVO AQUÍ (La Micro-Spec en progreso)
 │         │    │    └── SPEC-F1.2-dashboard.md
 │         │    └── archive/                 <-- Micro-Specs completadas y archivadas
 │         │         ├── SPEC-F1.1-login.md
 │         │         └── SPEC-F0.1-viabilidad.md
 │         └── logs/
 │              ├── metodo-improvements.md   <-- Log de mejoras del método (Sistema)
 │              └── execution-memory.md      <-- Log de memoria de decisiones (Instancia)
 └── metodo-agamenon/                        <-- Paquete de plantillas y prompts maestros
```

---

## 🔄 4. Ciclo de Vida del Método Agamenón (Bucle Cerrado con Archivado & Feedback Doble Nivel)

```
[ FASE 00: INIT ]                        ──> 00-init-estructura-de-proyecto.md
   │  Crea la carpeta docs/agamenon/specs/active/ y specs/archive/.
   ▼
[ FASE 0: INVESTIGACIÓN Y APRENDIZAJE ]  ──> 01-fase-0-investigacion-y-aprendizaje.md
   │  Output: Stack Elegido + Glosario Aprendido + Visto Bueno (GO/NO-GO).
   ▼
[ FASE 1: ROADMAP MAESTRO / ÍNDICE VIVO] ──> 02-fase-1-roadmap-maestro-vivo.md
   │  Output: Living Document con Invariantes, Módulos DDD e Inventario FDD.
   ▼
[ FASE 2: EJECUCIÓN MICRO-SPEC JIT ]      ──> 03-fase-2-micro-spec-atomica.md
   │  Toma la 1ra casilla [ ] del Índice Vivo → Crea spec en specs/active/ → Test Verify en VERDE.
   ▼
[ FASE 3: GIT, ARCHIVADO & AUDITORÍA ]   ──> 04-fase-3-git-politica-y-despliegue.md
   │  Mueve spec de active/ a archive/ → Commit semántico → Marca [x] en Índice Vivo → AUDITORÍA 6 DISPARADORES
   │                                                                                           │
   │                                                                              ¿Fricción detectada?
   │                                                                              ├─> SÍ ─> [ FASE META ]
   │                                                                              │         (Evalúa Nivel 1 o Nivel 2)
   └──────────────────────────────────────────────────────────────────────────────┴─> NO ─> [ FIN DE LA SESIÓN ]
```
