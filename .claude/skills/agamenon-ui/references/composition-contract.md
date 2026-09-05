# Contrato agnóstico de composición semántica

Este contrato define cómo una pantalla completa convierte contenido, relaciones,
espacio, controles y flujo en una unidad comprensible. Complementa foundations,
layout y `visual-quality-contract`; no elige color, framework, marca ni valores
CSS del proyecto consumidor.

## Modelo de composición

Toda ruta debe poder describirse como:

`page → pattern → semantic groups → repeated anatomy → controls/actions → states`

La composición no se demuestra por tener un shell correcto, varias tarjetas o
componentes reutilizados. Se demuestra cuando cada nivel tiene una
responsabilidad reconocible y las relaciones se expresan mediante una regla
consistente de orden, proximidad, alineación, espacio, divisor, título,
superficie o disclosure.

El `pattern` debe declarar su `layout-family`. La aprobación humana ocurre en
la family/pattern reusable; la page concreta registra `authorityLineage` y
demuestra conformidad. Un componente o primitive puede ser neutral y servir a
varios patterns, pero su contrato debe declarar el nivel que lo gobierna
(foundations/tokens para primitives; family/pattern para componentes compuestos)
y nunca puede convertirse en la autoridad de una página por sí solo.

## Contrato mínimo por ruta

El artefacto `agamenon.ui-visual-review.v1` debe incluir `composition` con:

| Campo | Debe declarar |
|---|---|
| `pattern` | Patrón elegido y por qué corresponde a la tarea. Ejemplos: `settings-list`, `settings-form`, `master-detail`, `dense-data`. |
| `hierarchy` | Secuencia de niveles: página, grupo, fila o unidad compuesta, control/acción. |
| `semanticGroups` | Grupos con `id`, propósito, miembros, orden, densidad y frontera visual. |
| `rowAnatomy` | Estructura compartida de label, ayuda opcional, valor/control, estado y acción. |
| `relationships` | Qué elementos deben percibirse juntos y qué cambios indican cambio de contexto. |
| `boundaryPolicy` | Mecanismo de agrupación por nivel y motivo de cualquier superficie o card. |
| `contentBudget` | Inventario de copy por rol y resultado de la prueba de borrado/redundancia. |
| `scanTest` | Qué se reconoce primero, qué se decide después y cuál es la siguiente acción visible. |

Además, el contrato debe incluir autoridad reusable y linaje de adopción:

```json
{
  "authorityLineage": {
    "layoutFamily": "family-standard-module",
    "pattern": "settings-form",
    "shell": "pos-shell-v1",
    "routeOverride": false
  }
}
```

`routeOverride=true` sólo es válido con motivo, owner, vencimiento y evidencia
alternativa; dispara una revisión humana de ruta. La ausencia de linaje bloquea
la adopción aunque la rúbrica visual de la page sea PASS.

Los grupos hermanos no pueden ser bolsas de contenido sin propósito. Sus
miembros deben ser completos y no duplicarse entre grupos salvo que exista una
relación compartida declarada. El orden de grupos y filas debe ser explicable
por la tarea, frecuencia, riesgo o dependencia, no por el orden accidental del
código.

## Selección del patrón

Antes de escoger componentes, clasificar la página:

- `settings-list`: preferencias o valores que se consultan y cambian de forma
  puntual; usa filas compactas, labels breves y controles alineados.
- `settings-form`: edición coordinada de una entidad; usa grupos, orden de
  completado y acciones de formulario explícitas.
- `master-detail`: selección persistente y contexto de edición relacionado.
- `dense-data`: el dato lidera y el espacio se asigna a lectura, comparación o
  edición tabular.

Si ningún patrón existente explica la tarea, la brecha es de `pattern` y debe
pasar por expansión o autoridad. No se debe fabricar una composición local
como sustituto silencioso.

## Economía de contenido

Cada texto visible debe declarar un rol: `page-title`, `section-title`, `label`,
`helper`, `status`, `error`, `action` o `navigation`. Para cada pieza debe
registrarse:

- qué información nueva aporta;
- qué control, estado o decisión aclara;
- qué sucede si se elimina;
- por qué no la cubre ya un label, título, icono o vecino.

El helper es opcional. No se usa para repetir el label, describir el producto,
rellenar espacio o trasladar una explicación larga a cada fila. Si una
explicación afecta a varias filas, pertenece al nivel de grupo o a una ayuda
progresiva apropiada.

## Anatomía de filas y unidades compuestas

Una familia de filas debe mantener una columna de contexto y una columna de
valor/control reconocibles. El tipo de control puede cambiar, pero no debe
cambiar arbitrariamente el esqueleto de label, ayuda, estado y acción.

Un icono y su texto, o un control y su label, son una sola unidad perceptual:
deben compartir alineación, proximidad y foco. Un icono decorativo no puede
competir con el label ni sustituir información necesaria.

## Política de fronteras

La frontera por defecto es proximidad y alineación. Un divisor, título,
superficie o disclosure se usa sólo cuando comunica una relación adicional.

- usar un mecanismo principal de frontera por nivel;
- no convertir cada fila en una card independiente sin comportamiento o
  separación necesaria;
- no usar un fondo oscuro, sombra o borde como único argumento de jerarquía;
- no fragmentar una página en demasiadas regiones;
- si una superficie agrupa, declarar qué separación o comportamiento justifica
  su existencia.

La separación debe reforzar la semántica: menos espacio dentro de una unidad,
más espacio entre grupos, y una jerarquía de superficies que no haga dominante
todo el contenido a la vez. Los valores concretos pertenecen al proyecto.

## Pruebas de composición

La revisión debe producir evidencia sobre la página completa con contenido
real, no sólo sobre el shell o las primitivas:

1. **Prueba de primera mirada:** sin leer todo el texto, identificar contexto,
   primer grupo, primera decisión y siguiente acción.
2. **Prueba de agrupación:** nombrar el propósito de cada grupo y explicar por
   qué cada miembro está dentro y no fuera.
3. **Prueba de borrado:** retirar mentalmente cada copy auxiliar y registrar si
   se pierde significado real.
4. **Prueba de fila:** recorrer tres filas hermanas y comprobar que el ojo
   encuentra label, valor/control, estado y acción en el mismo lugar relativo.
5. **Prueba de frontera:** explicar qué significa cada espacio, divisor, título
   o superficie; si no tiene significado, sobra o debe degradarse.
6. **Prueba de orden:** comparar orden visual, DOM/lectura y foco con la tarea.

La persona implementadora no puede ser la única que certifique estas pruebas.
La pasada de composición es distinta de la pasada perceptual y de la pasada de
flujo.

## Bloqueos

La ruta queda en `COMPOSITION_REQUIRED` o `COMPOSITION_REVIEW_REQUIRED` si:

- falta `pattern` o se eligió sin justificar la tarea;
- falta un grupo semántico, propósito, miembro, orden o frontera;
- la página usa cards, fondos o separación visual para ocultar relaciones que
  no están resueltas en el modelo;
- una familia de filas cambia de anatomía sin razón declarada;
- el copy auxiliar no pasa la prueba de borrado o repite información vecina;
- el siguiente paso sólo se descubre recorriendo la pantalla sin una razón de
  tarea;
- la composición visual, DOM o foco contradice el orden significativo;
- falta la revisión independiente de composición o su evidencia.

Estos bloqueos no fijan una plantilla universal ni impiden excepciones. Una
excepción necesita alcance, razón, owner, expiración y evidencia alternativa.


