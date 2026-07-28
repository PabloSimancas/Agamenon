# Fase 00: Inicialización y Estructura Estándar de Proyecto

> **¿Qué es esta fase? (Concepto):** Es el paso inicial obligatorio antes de arrancar cualquier proyecto. Establece la jerarquía estandarizada de carpetas en la raíz del repositorio donde se guardarán los planes, especificaciones y logs del Método Agamenón.

---

## 1. Estructura Estándar a Crear en la Raíz (`docs/agamenon/`)

La IA debe ejecutar los comandos necesarios para crear el directorio `docs/agamenon/` y sus subcarpetas:

```
[RAÍZ_DEL_PROYECTO]/
 └── docs/
      └── agamenon/
           ├── 00-investigacion-fase0.md     <-- Copia activa de Fase 0
           ├── 01-roadmap-maestro.md         <-- Living Document de Fase 1
           ├── specs/                        <-- Micro-Specs activas y archivadas
           └── logs/                         <-- Auditoría de feedback y decisiones
```

---

## 2. Instrucciones de Inicialización para la IA

Cuando el usuario diga *"Inicializa el Método Agamenón en este proyecto"*, la IA debe:

1. Verificar que existe un repositorio Git (`git status`). Si no existe, sugerir `git init`.
2. Crear el directorio `docs/agamenon/` y las subcarpetas `specs/` y `logs/`.
3. Copiar la plantilla `01-fase-0-investigacion-y-aprendizaje.md` a `docs/agamenon/00-investigacion-fase0.md`.
4. Copiar la plantilla `02-fase-1-roadmap-maestro-vivo.md` a `docs/agamenon/01-roadmap-maestro.md`.
5. Ejecutar `git add docs/agamenon/` y realizar el commit inicial de estructura: `docs(init): initialize Agamenon Method folder structure`.

---

## 3. Criterio de Éxito de la Fase 00
- [ ] La carpeta `docs/agamenon/` existe en la raíz del proyecto.
- [ ] Las carpetas `specs/` y `logs/` están creadas.
- [ ] Los archivos iniciales están listos para la Fase 0.
