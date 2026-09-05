# Contrato agnóstico de calidad visual y comprensión

Este contrato complementa layout, foundations y flujo. Existe para impedir que una pantalla obtenga PASS sólo por
usar tokens, primitivas y un shell correcto mientras sigue siendo difícil de escanear, demasiado espaciosa,
visualmente plana o incoherente con la autoridad aprobada.

La composición semántica tiene un contrato específico en
[composition-contract.md](composition-contract.md). Esta rúbrica lo consume:
no basta con describir que dos elementos están cerca; hay que declarar qué
patrón, grupo, anatomía y frontera hacen que pertenezcan juntos.

No convierte «bonito» en una preferencia arbitraria ni fija una paleta, una retícula o un número universal de píxeles.
Exige declarar la intención perceptual, demostrarla con contenido real y someterla a una revisión separada de la
revisión técnica.

## Qué debe declarar cada ruta

Antes de crear o refactorizar una ruta, el contrato `agamenon.ui-visual-review.v1` debe registrar:

1. **Tarea y primer recorrido:** qué intenta completar la persona, qué debe reconocer primero, cuál es la primera
   decisión y cuál es la siguiente acción visible.
2. **Composición de la página:** patrón elegido, jerarquía de niveles, grupos semánticos, miembros, orden, anatomía
   repetida, relaciones y política de fronteras. Cada grupo tiene una responsabilidad y un motivo para existir.
3. **Anatomía de la página:** orientación, contexto, contenido principal, apoyo, acciones y feedback. Cada región
   tiene una responsabilidad; no se agregan superficies sólo para llenar espacio.
4. **Necesidad del copy:** cada eyebrow, título, subtítulo, label y texto de ayuda debe superar la prueba del
   borrado — si desaparece y ningún vecino (título, icono, tipo de control) pierde significado, sobra. Cuando el
   mismo patrón de encabezado (eyebrow + título + subtítulo) se repite sin diferenciación en varios niveles
   anidados (página, sección, subsección), compiten entre sí; el nivel interior sólo conserva lo que el exterior
   no cubre ya.
5. **Densidad por región:** `compact`, `comfortable` o `expanded`, con motivo ligado al contenido, frecuencia,
   riesgo o modalidad de input. `comfortable` no significa dejar todos los controles grandes por defecto.
5. **Jerarquía y peso:** qué es dominante, qué apoya y qué debe permanecer silencioso. El peso se expresa mediante
   escala, posición, agrupación, contraste, superficie y énfasis; no sólo mediante color.
6. **Relaciones de proximidad:** qué label, valor, control, estado y acción deben percibirse como una unidad. Un
   bloque compuesto (icono + texto, control + etiqueta) resuelve como un solo objeto alineado, no como piezas
   independientes que sólo comparten cercanía.
7. **Anatomía de campo compartida:** cuando varios campos de una misma lista o formulario usan tipos de control
   distintos (texto, checkbox, botón, carga de archivo, selección), todos declaran la misma disposición de label,
   zona de valor/control, zona de ayuda/error y zona de acción — el tipo de control cambia; el esqueleto que lo
   envuelve no.
8. **Gramática de iconos:** familia, tamaño, alineación, significado, estados y regla de cuándo no usar icono.
9. **Flujo visible:** trigger, decisiones, acción, resultado, error, recuperación y retorno al contexto.
10. **Preservación funcional:** en un refactor, inventario de rutas, controles, acciones, slots, estados, permisos,
    modales y contratos que deben permanecer equivalentes.

## Rúbrica obligatoria

Cada dimensión se registra con `PASS`, `FAIL` o `NOT_RUN` y evidencia concreta. No se acepta una palabra como
«moderno», «limpio» o «bonito» sin explicar qué se observa y contra qué autoridad se compara.

| Dimensión | Pregunta que debe poder contestarse |
|---|---|
| `orientation` | ¿La persona sabe dónde está y qué puede lograr sin leer toda la pantalla? |
| `composition` | ¿La página tiene un patrón, grupos semánticos, orden y anatomía repetida que explican la relación entre sus partes? |
| `patternFit` | ¿El patrón elegido corresponde a la tarea y al tipo de contenido, o se está usando un formulario/tarjeta por inercia? |
| `hierarchy` | ¿Existe un foco dominante y una prioridad visible sin competir con bloques secundarios? |
| `copyNecessity` | ¿Cada texto visible sobrevive la prueba del borrado, o sólo repite lo que un vecino más prominente (título, icono) ya comunica? |
| `grouping` | ¿Los elementos relacionados están juntos, las separaciones expresan cambio de contexto y cada bloque compuesto (icono + texto, control + etiqueta) resuelve como una sola unidad alineada? |
| `boundaryGrammar` | ¿Cada espacio, divisor, título, superficie o disclosure tiene una responsabilidad semántica y no sustituye una mala composición? |
| `density` | ¿La cantidad de información y espacio permite comprender sin scroll o mirada innecesarios? |
| `scanPath` | ¿El orden de mirada lleva de contexto a decisión, acción y resultado? |
| `rhythm` | ¿Se repiten tamaños, alineaciones, gutters, superficies y espacios con una lógica reconocible? |
| `controlCoherence` | ¿Los campos que usan tipos de control distintos (texto, checkbox, botón, carga) comparten la misma anatomía de label, valor, ayuda y acción? |
| `controlSizing` | ¿Cada control tiene el tamaño que exige su contenido y frecuencia, sin inflarse por defecto? |
| `contentFit` | ¿Labels, valores, números, errores y traducciones caben o tienen una política explícita? |
| `firstViewport` | ¿El primer viewport presenta la orientación y el primer paso de la tarea? |
| `iconGrammar` | ¿Los iconos pertenecen a una misma familia y aportan significado consistente? |
| `actionLocality` | ¿La acción está junto al objeto o decisión que modifica? |
| `flowContinuity` | ¿La persona entiende qué pasó, puede continuar, corregir, reintentar y volver? |
| `functionalPreservation` | En refactor, ¿el inventario funcional sigue equivalente? |

Todas las dimensiones aplicables deben estar en `PASS` para cerrar una ruta. Una dimensión no aplicable necesita
justificación y evidencia alternativa; no puede convertirse en `NOT_RUN` silenciosamente.

## Evidencia mínima

La evidencia compara la misma ruta, estado, fixture, locale, theme y viewport cuando se compara antes/después:

- estado actual de la ruta antes del cambio, si es refactor;
- autoridad o propuesta aprobada;
- resultado implementado;
- anotación breve de la tarea y del recorrido de mirada;
- inventario funcional y diff explícito;
- prueba en el floor, un punto de transición y el viewport de trabajo;
- revisión independiente visual y de flujo.

Una captura aislada, una galería de primitivas o una vista del shell no demuestra calidad de página. La pantalla debe
verse con su contenido real, su acción principal y al menos un estado alterno relevante.

## Bloqueos duros

La ruta queda bloqueada aunque el typecheck, lint, audit o adopción del shell pasen si ocurre cualquiera de estos
casos:

- sólo se revisó el shell o una primitiva, pero no la composición completa de la ruta;
- no existe propuesta/autoridad aprobada para la página concreta;
- falta el contrato de composición, el patrón de página o un grupo semántico con propósito, miembros y orden;
- una página de configuraciones se resolvió como formulario de campos grandes o cards repetidas sin razón de tarea;
- los campos o acciones se expandieron por defecto y no existe una razón de contenido, riesgo o input;
- hay grandes vacíos repetidos, controles flotando sin agrupación o una acción importante separada de su objeto;
- existen dos o más focos dominantes sin una tarea que los justifique;
- el recorrido de mirada obliga a buscar el siguiente paso o a recorrer la pantalla innecesariamente;
- un eyebrow, subtítulo o texto de ayuda repite lo que el título, el icono o un vecino ya comunican sin agregar
  información nueva;
- el copy no tiene roles, presupuesto ni prueba de borrado registrada;
- el mismo patrón de encabezado (eyebrow + título + subtítulo) aparece sin diferenciación en dos niveles anidados
  de la misma pantalla;
- un bloque compuesto (icono + texto, control + etiqueta) no resuelve como una sola unidad alineada — el icono y
  el texto compiten o se leen como piezas sueltas;
- campos hermanos con tipos de control distintos (texto, checkbox, botón, carga) no comparten la misma anatomía
  de label, valor, ayuda y acción, sin una razón declarada;
- el sistema mezcla familias de iconos, pesos o significados sin excepción registrada;
- el resultado conserva la función pero cambia el orden perceptual, la prioridad o el feedback sin revisarlo;
- falta una revisión visual o de flujo independiente, o alguna dimensión está en `FAIL`/`NOT_RUN`.
- falta una revisión independiente de composición, o su evidencia sólo describe componentes sin explicar la página.

Estos bloqueos son reglas de revisión y composición, no valores CSS universales. Una excepción requiere alcance,
motivo, owner, vencimiento y evidencia alternativa.

## Dos pasadas y aprobación

El implementador no puede ser la única persona que certifique que su propia composición es satisfactoria.

1. **Pasada de composición:** patrón, grupos, economía de contenido, anatomía repetida, fronteras y orden.
2. **Pasada visual:** jerarquía, densidad, agrupación, ritmo, peso, iconografía, contenido, necesidad del copy,
   coherencia de campo y confort.
3. **Pasada de flujo:** tarea, decisiones, localidad de acción, estados, feedback, recuperación y retorno.
4. **Aprobación humana:** la persona responsable compara la propuesta y la implementación; corrige antes de migrar.
5. **Verificación técnica:** runtime, accesibilidad, geometría, regresión y preservación funcional.

Si el entorno no permite delegar, se hacen dos pasadas explícitamente separadas, con roles y hallazgos distintos; no
se registra aprobación implícita por haber escrito el código.

## Refactor exclusivamente visual

Cuando la solicitud es visual-only, el contrato debe declarar `behaviorPreserved: true` y probar que no cambiaron
rutas, navegación, botones, tabs, slots, modales, funciones, permisos, APIs, estados ni transiciones. El resultado
puede cambiar composición, jerarquía, densidad, iconografía, espaciado y superficies; no puede usar ese alcance para
eliminar fricción funcional sin una decisión de producto separada.


