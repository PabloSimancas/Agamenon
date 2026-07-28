# Fase 00: Inicialización y Estructura Estándar de Proyecto

> **¿Qué es esta fase? (Concepto):** Es el paso inicial obligatorio antes de arrancar cualquier proyecto. Establece la jerarquía estandarizada de carpetas en la raíz del repositorio donde se guardarán los planes, investigaciones, especificaciones (activas vs archivadas) y logs del Método Agamenón.

---

## 1. Estructura Estándar a Crear en la Raíz (`docs/agamenon/`)

La IA debe ejecutar los comandos necesarios para crear la siguiente estructura completa:

```
[RAÍZ_DEL_PROYECTO]/
 └── docs/
      └── agamenon/
           ├── 01-roadmap-maestro.md                   <-- ÍNDICE VIVO ÚNICO (Fuente de Verdad)
           ├── 00-investigacion-fase0.md               <-- Investigación activa actual
           ├── research/
           │    └── archive/                           <-- Investigaciones completadas (Fase 0)
           ├── plans/
           │    └── archive/                           <-- Planes específicos completados (Fase 1)
           ├── specs/
           │    ├── active/                            <-- MÁXIMO 1 ARCHIVO AQUÍ (La Micro-Spec en progreso)
           │    └── archive/                           <-- Micro-Specs completadas (Fase 2)
           └── logs/
                ├── metodo-improvements.md             <-- Log de mejoras del método (Sistema)
                └── execution-memory.md                <-- Log de memoria del proyecto (Instancia)
```

---

## 2. Instrucciones de Inicialización para la IA

Cuando el usuario diga *"Inicializa el Método Agamenón en este proyecto"*, la IA debe:

1. Verificar que existe un repositorio Git (`git status`). Si no existe, sugerir `git init`.
2. Crear los directorios:
   - `docs/agamenon/research/archive/`
   - `docs/agamenon/plans/archive/`
   - `docs/agamenon/specs/active/`
   - `docs/agamenon/specs/archive/`
   - `docs/agamenon/logs/`
3. Copiar la plantilla `01-fase-0-investigacion-y-aprendizaje.md` a `docs/agamenon/00-investigacion-fase0.md`.
4. Copiar la plantilla `02-fase-1-roadmap-maestro-vivo.md` a `docs/agamenon/01-roadmap-maestro.md`.
5. Ejecutar `git add docs/agamenon/` y realizar el commit inicial: `docs(init): initialize Agamenon Method folder structure`.

---

## 3. Criterio de Éxito de la Fase 00
- [ ] La carpeta `docs/agamenon/` existe en la raíz del proyecto.
- [ ] Todas las subcarpetas de `research/`, `plans/`, `specs/` y `logs/` están creadas.
- [ ] El archivo `01-roadmap-maestro.md` está listo para ser el Índice Vivo.
