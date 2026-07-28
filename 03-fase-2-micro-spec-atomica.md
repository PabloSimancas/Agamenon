# Fase 2: Micro-Spec Atómica JIT: [ID Feature] - <Acción> <Resultado> <Conector> <Objeto>

> **Ubicación de Creación:** `docs/agamenon/specs/active/SPEC-[ID]-feature.md`  
> **Regla de Ocupación:** MÁXIMO 1 ARCHIVO en la carpeta `specs/active/` al mismo tiempo.  
> **¿Qué es este documento? (Concepto):** Unidad atómica de trabajo para 1 sesión de 15 a 30 minutos con la IA. Es una especificación táctica de 1 sola página para que la IA programe, auto-verifique el código y marque la tarea como terminada.

---

## 1. Propósito y Entregable (1 Párrafo)
- **Qué se construye:** <Descripción funcional sencilla>
- **Entregable Concreto:** <Qué cambio visible o funcional existirá al terminar>
- **Exclusiones Explícitas (Out of Scope):** <Qué cosas NO se deben tocar ni construir hoy>

---

## 2. Límite de Alcance de Archivos (Fencing / Cercado)
- **Archivos a modificar/crear (Máximo 3 a 5 archivos):**
  - `[NUEVO/MODIFICAR]` `ruta/al/archivo1.js`
- **Archivos INTOCABLES (Fuera de límite):**
  - `ruta/a/archivo_protegido.js`

---

## 3. Barrera de Verificación Mecánica (Verify)
> **Instrucción para la IA:** No des la tarea por completada sin ejecutar y pasar esta prueba en consola.

1. **Precondición (Comprobar estado antes de empezar):**
   - Comando: `git status` ──> Esperado: `working tree clean`
2. **Comando de Verificación (Prueba de la Feature):**
   ```bash
   npm test
   # O comando de consola: curl -I http://localhost:3000/api/login
   ```
3. **Resultado Esperado (Exigido):** `200 OK` / `PASS` / `0 Errors`

---

## 4. Condiciones de Parada (STOP IF)
- **Detener ejecución y consultar al usuario inmediatamente si:**
  1. Se requiere modificar un archivo fuera de la lista de alcance (Fencing).
  2. La verificación mecánica falla 2 veces consecutivas.
  3. Se descubre una dependencia técnica no contemplada en el Roadmap Maestro.

---

## 5. Transición a Fase 3 (Archivado y Git)
Al pasar la prueba `Verify`, se procede a la **Fase 3 (`04-fase-3-git-politica-y-despliegue.md`)** para mover este archivo a `docs/agamenon/specs/archive/`, realizar el commit semántico y actualizar el Índice Vivo en el Roadmap Maestro.
