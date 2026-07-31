# Fase 2: Micro-Spec Atómica JIT: [ID Feature XXX-YYY-ZZZ] - <Acción> <Resultado> <Conector> <Objeto>

> **Nomenclatura Activa:** `docs/agamenon/XXX-YYY-ZZZ-spec-[nombre].md` (ej: `001-001-001-spec-login.md`)  
> **Ubicación de Archivado:** `docs/agamenon/archive/XXX-YYY-ZZZ-spec-[nombre].md`  
> **Linaje obligatorio:** cada spec pertenece a un `XXX-investigacion-*` y un `XXX-YYY-plan-*` declarados en el Master Roadmap.
> **Regla de Ocupación:** MÁXIMO 1 Micro-Spec reclamada por owner. Un loop secuencial admite un claim; un loop `parallel="true"` puede admitir varios owners.
> **¿Qué es este documento? (Concepto):** Especificación táctica de 1 sola página para que la IA programe durante 15-30 min, auto-verifique el código y marque la tarea como terminada.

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

## 5. Transición a Fase 3
La implementación debe comenzar con `node metodo-agamenon/agamenon-cli.js plan apply --id <feature> --owner <agente> --json`, que entrega el paquete de contexto Investigación→Plan→Spec. Al pasar `Verify`, si pertenece a un loop reemplazar su memoria con `memory set --loop <id>`; una spec independiente sólo promueve al estado global decisiones realmente transversales. Después archivar usando el mismo owner del claim. Si existe runner de plan, ejecutar `plan checkpoint --id <feature>` y obedecer literalmente `CONTINUE`, `CLEAR_REQUIRED`, `SOFT_RESET` o `PLAN_COMPLETE`. Git sólo se ejecuta si el usuario lo solicitó.
