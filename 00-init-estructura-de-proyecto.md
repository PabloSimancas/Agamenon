# Fase 00: Inicialización y Estructura Estándar de Proyecto (v3)

> **¿Qué es esta fase? (Concepto):** Es el paso inicial obligatorio antes de arrancar cualquier proyecto. Establece las 3 zonas estandarizadas dentro de `docs/agamenon/` en la raíz del repositorio donde convivirán los archivos activos, los archivados y los logs.

---

## 1. Las 3 Zonas a Crear en la Raíz (`docs/agamenon/`)

La IA debe ejecutar los comandos necesarios para crear la siguiente estructura:

```
[RAÍZ_DEL_PROYECTO]/
 └── docs/
      └── agamenon/
           ├── 01-roadmap-maestro.md              <-- ÍNDICE VIVO ÚNICO (Fuente de Verdad)
           │
           │── [ZONA 1: ACTIVOS EN PROGRESO (Plano)]
           ├── 001-investigacion-[nombre].md      <-- Fase 0 activa
           ├── 001-001-plan-[nombre].md           <-- Fase 1 activa
           ├── 001-001-001-spec-[nombre].md      <-- Fase 2 activa (Micro-Spec actual)
           │
           ├── archive/                           <-- ZONA 2: ARCHIVADOS (Plano y ordenado por ID)
           │    ├── 001-investigacion-[nombre].md
           │    └── 001-001-001-spec-[nombre].md
           │
           └── logs/                              <-- ZONA 3: AUDITORÍA Y REGISTROS
                ├── metodo-improvements.md        <-- Log de mejoras del método (Sistema)
                └── execution-memory.md           <-- Log de memoria del proyecto (Instancia)
```

---

## 2. Instrucciones de Inicialización para la IA

Cuando el usuario diga *"Inicializa el Método Agamenón en este proyecto"*, la IA debe:

1. Verificar que existe un repositorio Git (`git status`). Si no existe, sugerir `git init`.
2. Crear los directorios:
   - `docs/agamenon/archive/`
   - `docs/agamenon/logs/`
3. Copiar la plantilla `01-fase-0-investigacion-y-aprendizaje.md` como `docs/agamenon/001-investigacion-inicial.md`.
4. Copiar la plantilla `02-fase-1-roadmap-maestro-vivo.md` a `docs/agamenon/01-roadmap-maestro.md`.
5. Ejecutar `git add docs/agamenon/` y realizar el commit inicial: `docs(init): initialize Agamenon Method v3 folder structure`.

---

## 3. Criterio de Éxito de la Fase 00
- [ ] La carpeta `docs/agamenon/` existe en la raíz del proyecto.
- [ ] Las subcarpetas `archive/` y `logs/` están creadas.
- [ ] El archivo `01-roadmap-maestro.md` está listo para ser el Índice Vivo Único.
