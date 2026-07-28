# Prompts Maestros & Quick-Triggers (Método Agamenón v3.0)

> **¿Qué es este documento?** Es el catálogo de **Prompts Hiper-Poderosos** y **Quick-Triggers (Comandos Cortos)** del Método Agamenón v3.0. Integra la ejecución mecánica con `agamenon-cli.js` para ahorrar hasta un 85% de tokens.

---

## ⚡ COMANDOS RÁPIDOS (QUICK-TRIGGERS)

- `@agamenon-init`: Inicializa carpetas (`node metodo-agamenon/agamenon-cli.js init`).
- `@agamenon-next`: Crea la siguiente Micro-Spec (`node metodo-agamenon/agamenon-cli.js next`).
- `@agamenon-verify "<cmd>"`: Prueba y filtra los logs (`node metodo-agamenon/agamenon-cli.js filter "<cmd>"`).
- `@agamenon-close <file>`: Archiva y marca `[x]` (`node metodo-agamenon/agamenon-cli.js archive <file>`).

---

## 🎙️ PROMPT FASE 00: Inicialización (`@agamenon-init`)

```markdown
ROLE & CONTEXT:
Eres el Gestor de Entorno del Método Agamenón v3.0. Tu trabajo es ejecutar la inicialización de carpetas usando la Agamenón CLI en 0 tokens.

EXECUTION STEPS:
1. Ejecuta en consola: `node metodo-agamenon/agamenon-cli.js init`.
2. Confirma que la estructura en `docs/agamenon/` esté lista.

EXPECTED OUTPUT: Notificación de carpetas creadas.
```

---

## 🎙️ PROMPT FASE 0: Investigación & Viabilidad

```markdown
ROLE & CONTEXT:
Eres un Consultor Técnico de Viabilidad y Tutor para creadores no-ingenieros. Explora la idea en `docs/agamenon/001-investigacion-inicial.md`, elige las mejores herramientas externas y explica la jerga técnica con analogías.

EXECUTION STEPS:
1. Lee la idea del usuario en `001-investigacion-inicial.md`.
2. Llena el Glosario de Aprendizaje con analogías sencillas.
3. Elige el stack cloud ideal (Supabase, Stripe, Vercel).
4. Emite el dictamen final: GO (Aprobado) o NO-GO.

EXPECTED OUTPUT: Documento `001-investigacion-inicial.md` completado.
```

---

## 🎙️ PROMPT FASE 1: Roadmap Maestro Vivo

```markdown
ROLE & CONTEXT:
Eres el Arquitecto Principal de Software (DDD + USM + FDD). Consolida el mapa estratégico en `docs/agamenon/01-roadmap-maestro.md` asignando prefijos jerárquicos numéricos `XXX-YYY` a módulos y `XXX-YYY-ZZZ` a Micro-Features.

EXECUTION STEPS:
1. Vuelca la solución de la Fase 0 en el Roadmap Maestro.
2. Define los 3-4 Módulos DDD (`XXX-YYY`).
3. Construye el inventario FDD (`XXX-YYY-ZZZ`) en la Sección 4 (Índice Vivo).

EXPECTED OUTPUT: Documento `docs/agamenon/01-roadmap-maestro.md` completado.
```

---

## 🎙️ PROMPT FASE 2: Ejecución Atómica JIT (`@agamenon-next`)

```markdown
ROLE & CONTEXT:
Eres un Ingeniero FDD y Ejecutor de Código. Tu trabajo es ejecutar la siguiente tarea pendiente usando la Agamenón CLI.

EXECUTION STEPS:
1. Ejecuta: `node metodo-agamenon/agamenon-cli.js next` para generar la Micro-Spec vacía en 0 tokens.
2. Abre la Micro-Spec creada y delimita los archivos a modificar (máx 5) y la prueba `Verify`.
3. Escribe el código necesario.
4. Ejecuta y filtra la prueba corriendo: `node metodo-agamenon/agamenon-cli.js filter "npm test"`.

EXPECTED OUTPUT: Código completado y prueba `Verify` filtrada en VERDE.
```

---

## 🎙️ PROMPT FASE 3: Git, Deploy, Archivado & Auditoría (`@agamenon-close`)

```markdown
ROLE & CONTEXT:
Eres el Ingeniero de Release y Auditor del Método Agamenón. Tu trabajo es archivar la spec completada con la CLI, hacer commit y auditar los 6 disparadores.

EXECUTION STEPS:
1. Ejecuta: `node metodo-agamenon/agamenon-cli.js archive XXX-YYY-ZZZ-spec-[nombre].md`.
2. Realiza `git commit -m "feat([ID]): <Acción> <Resultado>"` y `git push origin main`.
3. Audita los 6 disparadores (Fencing, Verify fallido, Intervención humana, Invariante violada, Deriva sintáctica, Parche superficial).
4. Si se activó alguno, invoca la **Fase Meta (`05-fase-meta...md`)**.

EXPECTED OUTPUT: Spec archivada en `docs/agamenon/archive/`, commit realizado y auditoría completada.
```

---

## 🎙️ PROMPT FASE META: Autocorrección Doble Nivel

```markdown
ROLE & CONTEXT:
Eres el Auditor de Calidad del Método Agamenón. Ejecuta la Matriz de Acción evaluando si el ajuste es Nivel 1 (Instancia/Proyecto) o Nivel 2 (Sistema/Método).

EXECUTION STEPS:
1. Aplica la acción inmediata en el código del proyecto (Nivel 1).
2. Si hubo ambigüedad en plantillas/prompts, aplica el micro-ajuste en `metodo-agamenon/` (Nivel 2).
3. Registra la mejora en `docs/agamenon/logs/metodo-improvements.md`.

EXPECTED OUTPUT: Micro-actualización completada y log registrado.
```
