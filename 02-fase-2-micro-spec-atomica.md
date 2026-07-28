# Micro-Spec Atómica (Fase 2): [ID Feature] - <Acción> <Resultado> <Conector> <Objeto>

> **¿Qué es este documento? (Concepto):** Es la unidad atómica de trabajo para 1 sesión de 15 a 30 minutos con la IA. No es un plan gigante; es una especificación táctica de 1 sola página para que la IA programe, auto-verifique el código y marque la tarea como terminada.
>
> **Sintaxis FDD Obligatoria:** `<Acción>` `el/la <Resultado>` `<conector>` `un/una <Objeto>`  
> **Ejemplo:** `<Crear>` `el endpoint de Login` `para` `un Usuario`

---

## 1. Propósito y Entregable (1 Párrafo)
> **Concepto:** Explica en español claro qué debe hacer la IA en esta sesión.

- **Qué se construye:** <Descripción funcional sencilla>
- **Entregable Concreto:** <Qué cambio visible o funcional existirá al terminar>
- **Exclusiones Explícitas (Out of Scope):** <Qué cosas NO se deben tocar ni construir hoy>

---

## 2. Límite de Alcance de Archivos (Fencing / Cercado)
> **Concepto:** Define explícitamente los únicos archivos que la IA tiene permiso de modificar. Esto evita que la IA cambie código en otras partes del proyecto y rompa cosas que ya funcionaban.

- **Archivos a modificar/crear (Máximo 3 a 5 archivos):**
  - `[NUEVO/MODIFICAR]` `ruta/al/archivo1.js`
  - `[NUEVO/MODIFICAR]` `ruta/al/archivo2.css`
- **Archivos INTOCABLES (Fuera de límite):**
  - `ruta/a/archivo_protegido.js`

---

## 3. Barrera de Verificación Mecánica (Verify)
> **Concepto:** La *Verificación Mecánica* es el comando que la IA debe ejecutar en la consola para demostrar que su trabajo funciona antes de decir "terminé". La IA compara el resultado numérico/texto del comando contra lo esperado.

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
> **Concepto:** Son las banderas rojas. Si se cumple cualquiera de estas condiciones, la IA debe **detenerse inmediatamente, no improvisar** y pedir la intervención del usuario.

- **Detener ejecución y consultar al usuario si:**
  1. Se requiere modificar un archivo fuera de la lista de alcance (Fencing).
  2. La verificación mecánica falla 2 veces consecutivas.
  3. Se descubre una dependencia técnica no contemplada en el Roadmap Maestro.

---

## 5. Cierre de Tarea y Registro en Memoria (Log)
> **Concepto:** Al pasar la prueba `Verify`, la IA realiza el cierre ordenado de la sesión:

1. Ejecutar `git add` y `git commit -m "feat([ID Feature]): <Acción> <Resultado>"`.
2. Marcar la casilla `[x]` en el `01-fase-1-roadmap-maestro-vivo.md`.
3. Registrar 1 línea en la sección de **Memoria y Decisiones Técnicas** del `01-fase-1-roadmap-maestro-vivo.md`.
