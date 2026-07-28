# Guía de Meta-Conocimiento: Creación Científica de Apps para Creadores No-Ingenieros

> **¿Qué es este documento?** Es tu **Manual de Bolsillo**. Define cómo conectar la ciencia de desarrollo de software (Dominio -> Usuario -> Código) con tus 3 plantillas, garantizando que **NO se caiga en duplicación de planes ni en cascadas complejas**. Contiene los Prompts de Activación exactos alineados a las salidas esperadas (*Outputs*).

---

## 1. El Pipeline Científico y las Salidas Esperadas (Outputs)

```
[ FASE 0: INVESTIGACIÓN Y APRENDIZAJE ] ──> 00-fase-0-investigacion-y-aprendizaje.md
   │  Output: Stack Elegido + Glosario Aprendido + Visto Bueno (GO / NO-GO).
   ▼
[ FASE 1: ROADMAP MAESTRO VIVO ]        ──> 01-fase-1-roadmap-maestro-vivo.md
   │  Output: ÚNICO mapa estratégico (Invariantes + Módulos DDD + Inventario FDD).
   ▼
[ FASE 2: EJECUCIÓN MICRO-SPEC JIT ]     ──> 02-fase-2-micro-spec-atomica.md
      Output: 1 Feature en Producción + Test 'Verify' en verde + Log en Fase 1.
```

---

## 2. Prompts de Activación Alineados a las Salidas Esperadas

### 🎙️ Prompt Fase 0: Investigación & Viabilidad (Pura Exploración)
> *"Actúa como Consultor Técnico de Viabilidad. Analiza la solución propuesta en `00-fase-0-investigacion-y-aprendizaje.md` y ayúdame a: 1. Elegir los mejores servicios externos (base de datos, auth, pagos), 2. Explicarme los términos técnicos raros con analogías sencillas para llenar mi Glosario, y 3. Confirmar la viabilidad del proyecto (GO / NO-GO). NO estructures módulos ni tareas aún."*

### 🎙️ Prompt Fase 1: Estructuración Estratégica (En 1 solo paso unificado)
> *"Actúa como Arquitecto de Software experto en DDD + USM + FDD. Toma la solución y el stack técnico aprobados en la Fase 0 y genera directamente el Roadmap Maestro en `01-fase-1-roadmap-maestro-vivo.md`. Define los 3-4 Módulos del negocio y construye la lista completa de Micro-Features escritas estrictamente en sintaxis FDD (`<Acción>` `<Resultado>` `<Conector>` `<Objeto>`)."*

### 🎙️ Prompt Fase 2: Ejecución Atómica (1 Tarea en 20 minutos)
> *"Actúa como Ingeniero FDD. Toma la Feature [ID Feature] de la Fase 1 y genera la Micro-Spec de 1 página en `02-fase-2-micro-spec-atomica.md` definiendo el alcance (máximo 5 archivos) y el comando de auto-prueba `Verify`."*

---

## 3. Las 3 Reglas de Oro para Mantener el Método Limpio

1. **La Fase 0 NUNCA programa ni hace planes:** La Fase 0 solo investiga, aprende y aprueba la viabilidad.
2. **Existe UN SOLO mapa (El Roadmap Maestro):** Queda prohibido crear sub-planes, planes por módulo o planes secundarios. Todas las tareas viven en la Sección 4 del Roadmap Maestro.
3. **No hay Feature sin `Verify`:** Si la IA no ejecuta un comando automático en consola para demostrar que funciona, la Micro-Spec no está terminada.
