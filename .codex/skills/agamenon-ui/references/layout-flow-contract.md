# Contrato agnóstico de layout y flujo

Este documento transforma requisitos externos en invariantes que cualquier proyecto puede adaptar. No prescribe
React, CSS, Electron, móvil, desktop ni una marca.

Cada regla tiene dos partes: una intención transversal que Agamenon exige y una traducción de plataforma que el
consumidor debe declarar. WCAG/APG aportan requisitos normativos para web; ISO, los modelos HCI y las heurísticas
aportan criterios de diseño y medida. No convertir un número de spacing, una retícula o una jerarquía de carpetas
en ley universal sin contexto y evidencia.

## Invariantes de layout

### L1 — El contenido debe ser alcanzable

El contenido importante no puede quedar fuera de la superficie de interacción por clipping, una altura fija sin
scroll o una cadena flex/grid que no pueda encogerse. Debe existir un dueño explícito del scroll vertical cuando
el contenido supera el viewport.

**Prueba:** recorrer el estado con datos cortos, largos, vacíos y extremos; confirmar que el contenido y la acción
final se pueden alcanzar con pointer y teclado.

### L2 — El body no tiene scroll horizontal accidental

El overflow horizontal del body se prohíbe por defecto. Un panel puede tener scroll horizontal sólo cuando el
contenido tiene significado bidimensional (por ejemplo una tabla ancha); el panel debe ser identificable,
alcanzable y no convertir toda la página en un plano 2D.

**Prueba:** medir `scrollWidth`/`clientWidth` del viewport y del body; registrar qué región posee cada scroll.

### L3 — Hay un contrato de viewport y reflow

Cada implementación declara un floor o una política responsive y prueba sus viewports representativos. En web, el
suelo base es reflow a 320 CSS px de ancho y 256 CSS px de alto, con excepción sólo cuando la naturaleza del
contenido exige dos dimensiones. En una aplicación nativa/desktop se declara el floor equivalente y se prueba que
no se puede redimensionar por debajo de él.

**Prueba:** ejecutar la ruta en el mínimo, un punto de transición y un viewport amplio. No se acepta simplemente
ocultar texto, botones o columnas sin una ruta alternativa para acceder a ellos.

### L4 — La geometría respeta el contenido

Las regiones que contienen nombres, labels, valores, controles o acciones reciben un mínimo legible y una política
de truncamiento. Las restricciones de flex/grid y las columnas mínimas deben estar declaradas; no se reparte el
espacio de forma uniforme si eso deja ilegible el dato que identifica la entidad.

**Prueba:** fixture con el texto más largo realista, números extremos, traducción expandida y campos opcionales.

### L5 — No hay solapamiento con foco ni acciones

Sticky headers, footers, banners, popovers y modales no deben ocultar el control enfocado ni la acción necesaria.
Un diálogo modal contiene el foco, ofrece cierre visible, y devuelve el foco al contexto correcto al cerrarse.

**Prueba:** navegación por teclado completa, captura del elemento enfocado y verificación de su visibilidad.

### L6 — La composición tiene una densidad y un recorrido deliberados

La página debe declarar sus regiones, su densidad relativa y el orden de percepción esperado. No se acepta una
columna de controles grandes, gaps repetidos o superficies vacías como estado por defecto si aumentan el recorrido
ocular o esconden la tarea. El tamaño de un control se decide por contenido, frecuencia, riesgo y modalidad de input,
no por la conveniencia aislada de la primitiva.

**Prueba:** captura de la página completa con datos reales; señalar primer foco, siguiente decisión, acción, feedback,
regiones dominantes y la razón de cada separación mayor. Comparar contra la autoridad y el estado anterior.

## Invariantes de flujo

### F1 — El flujo tiene una tarea y una jerarquía de acciones identificables

Cada superficie declara su tarea, resultado y jerarquía de acciones. Puede tener cero, una o varias acciones, pero no
puede presentar acciones competidoras como equivalentes si el usuario necesita elegir un camino principal. Si no hay
acción primaria, se declara por qué es una superficie informativa. Las acciones aparecen junto al objeto que
modifican; la posición no se decide por la primitiva aislada.

### F2 — El orden conserva significado

El orden de lectura, el orden visual y el orden de foco deben permitir entender y operar la tarea. Dos columnas no
justifican por sí solas saltos de foco entre campos sin relación.

### F3 — Cada cambio tiene estado y feedback

Una operación asíncrona declara loading, resultado y error. Una lista declara empty y populated cuando aplica. El
error identifica el campo o la operación, explica el problema en texto y ofrece una corrección o recuperación cuando
se conoce.

### F4 — La repetición y la recuperación son parte del contrato

Toda mutación declara qué ocurre ante doble activación, timeout, reintento, cancelación y estado desconocido. Un
botón no está probado porque recibió click: se prueba el estado persistente, el feedback y la recuperación.

### F5 — La navegación repetida es predecible

Shell, navegación, acciones repetidas y controles equivalentes conservan el orden relativo salvo cambio iniciado
por la persona usuaria. La consistencia es una propiedad del producto, no del componente individual.

### F6 — La persona conserva control y puede recuperarse

Cancelar, volver, deshacer, corregir, reintentar o confirmar deben existir cuando el riesgo y la reversibilidad de la
operación lo requieren. Un estado de error no puede dejar a la persona sin explicación ni salida.

**Prueba:** repetir la tarea con doble activación, latencia, timeout, refresh, back, cancelación y datos inválidos;
registrar si el resultado es consistente y si una mutación puede duplicarse.

### F7 — La adaptación conserva intención

El layout puede reordenar, envolver, desplazar o transformar un patrón, pero debe conservar la intención, el estado,
la relación control-objeto y la ruta de tarea. Una adaptación que sólo oculta controles no es reflow.

**Prueba:** comparar la misma tarea en floor, transición y viewport amplio; verificar relaciones semánticas y foco.

### F8 — La jerarquía visual conserva el flujo

La jerarquía, el peso, la proximidad, el ritmo y la iconografía deben llevar de orientación a decisión, acción y
resultado. Compartir shell o tokens no demuestra coherencia visual. Si el usuario necesita buscar el siguiente paso,
la ruta falla el contrato aunque sea accesible y geométricamente válida.

**Prueba:** revisión perceptual independiente con la rúbrica `agamenon.ui-visual-review.v1` y una pasada separada de
flujo. Ambas deben explicar la evidencia y aprobar la composición completa.

## Diagnóstico por capa

| Síntoma | Capa probable | Primera intervención |
|---|---|---|
| control ilegible, target pequeño, foco roto | foundation/component | corregir mecánica y estado del componente |
| body sin scroll, panel que crece, botones fuera | core systems/composition | declarar tamaños, overflow y dueño del scroll |
| pantalla con muchas combinaciones posibles | pattern/guideline | clasificar la composición y fijar un contrato |
| acción lejana, modal pesado, falta de recuperación | flow/business | modelar actor, objetivo, estado, feedback y retry |
| sólo falla con login, permisos, reloj o datos | runtime/fixture | corregir preflight y fixture, no el CSS |
| dos fuentes visuales o baseline mutable | governance | consolidar autoridad, hashes y ownership |

## Fuerza del gate

`MUST`: contenido alcanzable, scroll con dueño, no clipping accidental, orden/foco operables, estados y errores
declarados, autoridad/fixture reproducibles, densidad y recorrido declarados, jerarquía coherente con la tarea,
rúbrica perceptual completa y revisión visual/flujo separada. `SHOULD`: localidad de acción y reducción de
alternativas derivados del contexto. `MAY`: paleta, nombre, retícula, Atomic Design, framework o forma de
implementación.

## Excepciones

Una excepción siempre declara `id`, `scope`, `reason`, `owner`, `expiresOn` y `alternativeEvidence`. Las tablas,
mapas, canvas y editores espaciales pueden requerir 2D; la excepción se limita a la región y nunca habilita scroll 2D
accidental en toda la página.
