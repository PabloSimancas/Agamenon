# Loop de creación y evolución de UI

Este es el contrato operativo único para crear o cambiar una pantalla. Agamenon define el flujo, las decisiones de
capa, los bloqueos y la evidencia; el proyecto consumidor completa primero el brief HTML de intención y después implementa su autoridad visual, tokens, componentes,
patterns, rutas, negocio y adaptador de runtime.

## Estado de una solicitud

```text
EMPTY
  → INTENT_READY
  → SHOWROOM_READY
  → CONTEXT_READY
  → AUTHORITY_READY
  → CAPABILITY_READY
  → SCREEN_READY
  → REFACTORED
  → VERIFIED
  → IMPROVE
  ↺ AUDIT
```

Las siguientes salidas detienen el avance:

- `BOOTSTRAP_REQUIRED`: no existe un system design utilizable o todavía no existe una primera ruta.
- `INTENT_REQUIRED`: falta el brief HTML inicial, está incompleto o no está aprobado.
- `SHOWROOM_REQUIRED`: falta el tablero visual, una propuesta reusable revisada o la aprobación humana de su family/pattern; también aplica a un `routeOverride` sin revisión.
- `AUTHORITY_REQUIRED`: la ruta no tiene linaje `pattern → layout-family → shell` aprobado.
- `CLASSIFICATION_REQUIRED`: no se ha demostrado si la necesidad está cubierta, abierta o es entrópica.
- `EXPANSION_REQUIRED`: falta una capacidad reusable o un constraint/SSOT.
- `QUALITY_REVIEW_REQUIRED`: falta el contrato de calidad visual y comprensión de la ruta.
- `COMPOSITION_REQUIRED`: falta el patrón de página, el mapa de grupos, la anatomía repetida o la política de fronteras.
- `COMPOSITION_REVIEW_REQUIRED`: falta la pasada independiente de composición o su evidencia.
- `PERCEPTUAL_REVIEW_REQUIRED`: falta la pasada independiente de jerarquía, densidad y confort visual.
- `FLOW_REVIEW_REQUIRED`: falta la pasada independiente de tarea, feedback y recuperación.
- `NOT_RUN`: falta runtime, fixture, sesión o evidencia reproducible.
- `FAIL`: existe una prueba y una aserción no pasa.

## Loop obligatorio antes de crear una pantalla

Toda solicitud de página, pantalla, módulo o ruta empieza así:

1. **Audit:** leer el manifiesto, las siete capas, las rutas, la autoridad, el runtime y el estado actual.
2. **Intent:** leer y validar el brief HTML aprobado; separar filosofía macro de autoridad reusable, patrón y componentes.
3. **Showroom:** cargar autoridades existentes, preparar propuestas para layout-families/patterns faltantes y esperar
   aprobación o correcciones explícitas. Registrar un item reusable por family; crear un item de ruta sólo para una excepción.
4. **Composition contract:** seleccionar el patrón y declarar jerarquía de página, grupos semánticos, anatomía
   repetida, relaciones, fronteras, presupuesto de copy y prueba de primera mirada.
5. **Quality contract:** declarar tarea, primer recorrido, anatomía, jerarquía, densidad, relaciones de proximidad,
   pesos, iconografía, acción, feedback y preservación funcional si es refactor.
6. **Classify:** separar síntoma de causa y ubicarla en foundation, token, core system/layout, primitive,
   component, pattern, flow/business, runtime o governance.
7. **Capability check:** registrar en la ruta `capabilityCheck.status` como `covered`, `open` o `entropic`, junto
   con `source`, `owner` y `gap` cuando corresponda.
8. **Authority gate:** no implementar si el linaje reusable no está aprobado y registrado.
9. **Expansion gate:** `open` requiere capacidad; `entropic` requiere constraint o consolidación de SSOT.
10. **Review gate:** la propuesta completa pasa las revisiones independientes de composición, visual y flujo; el implementador no la autoaprueba.
11. **Screen adoption:** sólo con showroom reusable, linaje, capacidad y tres pasadas de review listas se modifica la
    pantalla; una ruta conforme no requiere aprobación humana adicional.
12. **Verify:** probar la ruta completa en `route × viewport × state × fixture`, no sólo sus componentes.
13. **Improve:** reproducir, corregir la fuente única, comprobar dependencias transitivas y volver a auditar.

La orden mecánica para el gate es:

```text
agamenon ui create --file <manifest> --route <route>
```

La orden devuelve `SCREEN_READY` únicamente cuando la pantalla puede implementarse. No escribe código de producto.

## Bootstrap desde cero

Cuando el audit encuentra `EMPTY`, no se salta al componente ni a la pantalla. Se ejecuta un bootstrap mínimo y
vertical:

1. **Intención:** consumir el brief HTML aprobado y conservar sus principios, tono, referencias traducidas y límites.
2. **Contexto:** usuarios, tarea, resultado de éxito, costo del error, plataforma, input, idioma, zoom, densidad,
   permisos, sesión, datos, estados async y recuperación.
3. **Estado espacial:** declarar la matriz de estados que la primera ruta debe dominar; incluir contenido largo,
   vacío, loading, error, restringido, offline y repetición cuando aplique.
4. **Showroom:** cargar la primera propuesta, revisarla con la persona responsable y corregirla hasta obtener
   aprobación explícita. Si no existe una familia, el item queda en draft y el gate devuelve `SHOWROOM_REQUIRED`.
5. **Autoridad:** elegir un mockup exacto o un pattern/template aprobado y registrar su contract, fixture, estados,
   viewports e invariantes.
6. **Sistema mínimo:** crear sólo las capacidades que exige la primera ruta, en orden `foundations → tokens → core
   systems → components → patterns → guidelines → governance`.
7. **Ruta representativa:** construir una primera pantalla que ejercite la mayor parte del riesgo real; no una
   galería de primitivas aisladas.
8. **Evidencia base:** verificar autoridad, shell, pattern, geometría, scroll, reflow, foco, estados y flujo de la
   ruta antes de declarar que existe un sistema.
9. **Gobernanza:** registrar owner único, fuente única, versión, adopción, excepciones y mecanismo de enforcement.

El bootstrap es deliberadamente pequeño, pero no provisional: todo lo que se cree debe tener una autoridad, un owner,
un contrato de estados y una prueba. Lo especulativo permanece fuera del sistema.

## Autoridad y promoción

La autoridad se resuelve en este orden:

1. layout-family aprobada para el esqueleto espacial;
2. pattern/template aprobado para la tarea y el archetype;
3. shell, foundations, tokens y componentes canónicos;
4. composición/flujo específico de ruta, sólo como contrato de adopción o excepción revisada.

Cada elemento nuevo entra en un `PROMOTION_MAP`:

| Clasificación | Decisión |
|---|---|
| token reusable | extender la única fuente de tokens |
| primitive/component reusable | crear o extender capacidad compartida |
| pattern/template reusable | crear composición sancionada con invariantes |
| route composition | consumir el pattern aprobado; si no cabe, promover una extensión o registrar `routeOverride` |
| domain composition | mantener en el dominio, sin promocionarla por una sola aparición |
| authority/state/viewport gap | completar autoridad y contrato antes de implementar |

Una apariencia repetida no basta para reutilizar. Deben repetirse intención, interacción, estados y contrato. Nunca se
resuelve un defecto de composición o flujo creando otra primitive.

## Creación o refactorización, página por página

`ui create --mode create` y `ui create --mode refactor` comparten el gate. La creación parte de la autoridad y el
contrato; el refactor añade una auditoría de la ruta existente para preservar negocio, navegación y estados. Ninguno
permite un cambio masivo por defecto.

Para cada página se ejecuta esta secuencia:

1. auditar la ruta y su evidencia actual;
2. resolver su `authorityLineage`; revisar showroom sólo si falta la family/pattern o existe `routeOverride`;
3. clasificar la causa y decidir si falta una capacidad reusable;
4. si falta, ampliar primero la capa compartida más baja y verificar consumidores;
5. si no falta, construir o refactorizar sólo la composición de esa ruta;
6. trabajar de abajo hacia arriba: `foundations → tokens → core systems/shell → primitives → components → patterns
   → layout/flow → negocio`;
7. verificar la ruta completa y registrar su evidencia antes de avanzar a la siguiente.

Un alcance `batch` puede preparar una propuesta de foundations o core systems para varias rutas, pero no concede la
migración de esas rutas. Cada ruta necesita su propio contract, `authorityLineage`, fixture y cierre; sólo una excepción
necesita además su propio `review.itemId` de ruta.

## Modificación de una capacidad reusable

Cuando la capacidad falta o está entrópica, la expansión debe:

1. enumerar los estados y consumidores afectados;
2. localizar la capa dueña más baja;
3. buscar una fuente existente antes de agregar otra;
4. definir API/anatomía/accesibilidad, si es component;
5. actualizar la fuente única y sus salidas generadas;
6. añadir tests, stories o evidencia equivalente;
7. verificar consumidores transitivos y registrar migración/deprecación;
8. sólo después devolver `SCREEN_READY` para la ruta solicitante.

Los parches locales, raw values, variantes por pantalla, overrides paralelos y baselines ampliadas son bloqueos, no
soluciones.

## Verificación de la ruta

La ruta debe declarar authority, contract, fixture, states, viewports, shell, pattern, runtime preflight, invariantes
geométricas y restricciones negativas. El adaptador debe estabilizar datos, reloj, locale, fuentes, red, identidad,
permisos y sesión; debe transportar versión y hash del diff.

Los gates mínimos son:

- autoridad y cobertura completa;
- adopción estática/runtime del shell y pattern;
- geometría, contención, scroll, reflow, clipping y alcanzabilidad;
- orden semántico, foco, targets y estados de interacción;
- flujo de tarea, feedback, persistencia, repetición y recuperación;
- calidad perceptual: orientación, composición, patrón, jerarquía, agrupación, densidad, recorrido, ritmo, sizing, contenido, primer
  viewport, iconografía, localidad de acción y continuidad;
- comparación antes/autoridad/después y tres pasadas independientes, composición, visual y de flujo;
- regresión de consumidores y comparación visual determinista.

La evidencia ausente es `NOT_RUN`, no PASS parcial. Una baseline sólo cambia junto con un registro de cambio de
autoridad. Una excepción necesita `id`, `scope`, `reason`, `owner`, `expiresOn` y evidencia alternativa.

## Modos de evolución

- **Create/bootstrap:** no existe sistema o la primera ruta no puede expresarse.
- **Evolve:** el sistema está sano y se agrega o depreca una capacidad sin romper contratos.
- **Repair/refactor:** existen drift, duplicaciones, agujeros o rutas divergentes; conservar lo sano y reparar abajo
  hacia arriba.
- **Refound:** las foundations o fuentes son irreconciliables; reconstruir deliberadamente y migrar por superficie.

El audit decide el modo. El loop de ruta sigue siendo el mismo; sólo cambia la rama de expansión y el tamaño de la
verificación.
