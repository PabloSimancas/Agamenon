# Loop de creación y evolución de UI

Este es el contrato operativo único para crear o cambiar una pantalla. Agamenon define el flujo, las decisiones de
capa, los bloqueos y la evidencia; el proyecto consumidor completa primero el brief HTML de intención y después implementa su autoridad visual, tokens, componentes,
patterns, rutas, negocio y adaptador de runtime.

## Estado de una solicitud

```text
EMPTY
  → INTENT_READY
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
- `AUTHORITY_REQUIRED`: la ruta no tiene mockup, template o pattern aprobado.
- `CLASSIFICATION_REQUIRED`: no se ha demostrado si la necesidad está cubierta, abierta o es entrópica.
- `EXPANSION_REQUIRED`: falta una capacidad reusable o un constraint/SSOT.
- `NOT_RUN`: falta runtime, fixture, sesión o evidencia reproducible.
- `FAIL`: existe una prueba y una aserción no pasa.

## Loop obligatorio antes de crear una pantalla

Toda solicitud de página, pantalla, módulo o ruta empieza así:

1. **Audit:** leer el manifiesto, las siete capas, las rutas, la autoridad, el runtime y el estado actual.
2. **Intent:** leer y validar el brief HTML aprobado; separar filosofía macro de autoridad visual, patrón y componentes.
3. **Classify:** separar síntoma de causa y ubicarla en foundation, token, core system/layout, primitive,
   component, pattern, flow/business, runtime o governance.
4. **Capability check:** registrar en la ruta `capabilityCheck.status` como `covered`, `open` o `entropic`, junto
   con `source`, `owner` y `gap` cuando corresponda.
5. **Authority gate:** no implementar si la autoridad no está aprobada y registrada.
6. **Expansion gate:** `open` requiere capacidad; `entropic` requiere constraint o consolidación de SSOT.
7. **Screen adoption:** sólo con autoridad y capacidad listas se modifica la pantalla consumidora.
8. **Verify:** probar la ruta completa en `route × viewport × state × fixture`, no sólo sus componentes.
9. **Improve:** reproducir, corregir la fuente única, comprobar dependencias transitivas y volver a auditar.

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
4. **Autoridad:** elegir un mockup exacto o un pattern/template aprobado. Si no existe, crear un draft reproducible
   y detenerse en `AUTHORITY_REQUIRED` hasta obtener aprobación explícita.
5. **Sistema mínimo:** crear sólo las capacidades que exige la primera ruta, en orden `foundations → tokens → core
   systems → components → patterns → guidelines → governance`.
6. **Ruta representativa:** construir una primera pantalla que ejercite la mayor parte del riesgo real; no una
   galería de primitivas aisladas.
7. **Evidencia base:** verificar autoridad, shell, pattern, geometría, scroll, reflow, foco, estados y flujo de la
   ruta antes de declarar que existe un sistema.
8. **Gobernanza:** registrar owner único, fuente única, versión, adopción, excepciones y mecanismo de enforcement.

El bootstrap es deliberadamente pequeño, pero no provisional: todo lo que se cree debe tener una autoridad, un owner,
un contrato de estados y una prueba. Lo especulativo permanece fuera del sistema.

## Autoridad y promoción

La autoridad se resuelve en este orden:

1. mockup aprobado de la ruta, estado y viewport exactos;
2. pattern/template aprobado para el archetype;
3. shell, tokens y componentes canónicos;
4. guideline o revisión para la decisión que las capas inferiores no pueden expresar.

Cada elemento nuevo entra en un `PROMOTION_MAP`:

| Clasificación | Decisión |
|---|---|
| token reusable | extender la única fuente de tokens |
| primitive/component reusable | crear o extender capacidad compartida |
| pattern/template reusable | crear composición sancionada con invariantes |
| route composition | mantener local a la ruta hasta que exista otra necesidad real |
| domain composition | mantener en el dominio, sin promocionarla por una sola aparición |
| authority/state/viewport gap | completar autoridad y contrato antes de implementar |

Una apariencia repetida no basta para reutilizar. Deben repetirse intención, interacción, estados y contrato. Nunca se
resuelve un defecto de composición o flujo creando otra primitive.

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
