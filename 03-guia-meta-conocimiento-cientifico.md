# Guía de Meta-Conocimiento: Creación Científica de Apps para Creadores No-Ingenieros

> **¿Qué es este documento?** Es tu **Manual de Bolsillo**. Explica cómo se conecta la ciencia de desarrollo de software (Dominio -> Usuario -> Código) con tus 3 plantillas, y te entrega los **Prompts de Activación** exactos para que la IA aplique la ingeniería por ti.

---

## 1. El Pipeline Científico (Cómo piensa la IA por ti)

```
[ PASO A: DOMINIO (DDD) ]  ──>  Descubrir las carpetas/módulos del negocio.
         │
         ▼
[ PASO B: USUARIO (USM) ]  ──>  Mapear los pasos cronológicos que da el usuario.
         │
         ▼
[ PASO C: CÓDIGO (FDD) ]   ──>  Traducir cada paso a una instrucción atómica de 1 página.
```

---

## 2. Mapa de Conexión con tus 3 Plantillas del Método Agamenón

| Etapa Científica | ¿Qué significa para el negocio? | ¿En cuál de tus 3 plantillas se aplica? | Prompt de Activación para la IA |
| :--- | :--- | :--- | :--- |
| **1. Dominio (DDD)** | Organizar la app en 3 o 4 grandes áreas independientes (ej: Usuarios, Menú, Pagos). | `00-fase-0-investigacion-y-aprendizaje.md` & `01-fase-1-roadmap-maestro-vivo.md`. | **Prompt 1** |
| **2. Usuario (USM)** | Secuenciar la experiencia del usuario paso a paso en el tiempo. | `01-fase-1-roadmap-maestro-vivo.md` (Sección 4 - Inventario). | **Prompt 2** |
| **3. Código (FDD)** | Convertir 1 paso del usuario en una instrucción atómica ejecutable por la IA en 20 min. | `02-fase-2-micro-spec-atomica.md`. | **Prompt 3** |

---

## 3. Prompts de Activación (Copia y Pega)

### 🎙️ Prompt 1: Para Descubrir el Dominio (Fase 0 y Fase 1)
> *"Actúa como Arquitecto de Software experto en Domain-Driven Design (DDD). Lee la idea de mi proyecto en `00-fase-0-investigacion-y-aprendizaje.md` y divídela en 3 a 4 Módulos de Negocio independientes y bien delimitados. Explícame el propósito de cada módulo en español sencillo."*

### 🎙️ Prompt 2: Para Mapear el Viaje del Usuario (Fase 1)
> *"Actúa como Diseñador de Producto experto en User Story Mapping (USM). Toma el Módulo [Nombre del Módulo] y dame la secuencia cronológica ordenada de pasos que da el usuario desde que inicia la interacción hasta que obtiene el resultado."*

### 🎙️ Prompt 3: Para Redactar la Micro-Spec (Fase 2)
> *"Actúa como Ingeniero experto en Feature-Driven Development (FDD). Toma el paso [Nombre del Paso] y tradúcelo a la sintaxis FDD: `<Acción>` `el/la <Resultado>` `<conector>` `un/una <Objeto>`. Luego, usa esa sintaxis para llenar la plantilla `02-fase-2-micro-spec-atomica.md` definiendo el alcance en menos de 5 archivos y especificando el comando de verificación `Verify`."*

---

## 4. Las 3 Reglas de Oro del Creador No-Ingeniero

1. **Nunca programes sin un `Verify` automático:** Si la IA no puede ejecutar un comando en consola para demostrar que funciona, la tarea no ha terminado.
2. **Si el prompt se vuelve complejo, divide la feature:** Si la IA empieza a dudar o la Micro-Spec requiere tocar más de 5 archivos, aplica la fórmula FDD para recortar la feature a la mitad.
3. **Aprende en la Fase 0:** Usa el glosario de `00-fase-0-investigacion-y-aprendizaje.md` para preguntarle a la IA cada término técnico nuevo que aparezca.
