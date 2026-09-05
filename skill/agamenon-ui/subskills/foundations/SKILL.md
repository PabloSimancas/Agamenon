---
name: agamenon-ui-foundations
description: Definir el suelo humano, perceptual, accesible y responsive sobre el que se construyen tokens y componentes.
---

# UI Foundations

Foundations son restricciones de percepción, interacción y comprensión, no una paleta. Usar el registro de
investigación y declarar la plataforma antes de fijar valores.

La calidad perceptual es parte de foundations: una interfaz debe poder leerse, escanearse y recordarse con poco
esfuerzo. Contraste y accesibilidad son necesarios, pero no prueban por sí solos claridad, jerarquía ni confort.

## Mínimos

- contenido distinguible, relaciones semánticas y contraste suficiente;
- tipografía que soporte idioma, zoom, longitud y jerarquía;
- estados visibles sin depender sólo de color, movimiento o posición;
- focus visible/no obstruido, teclado y modalidad de input pertinente;
- target mínimo según la norma de la plataforma; 24×24 CSS px es el suelo WCAG web, no un valor universal;
- movimiento reducible, sin flashes ni pérdida de información;
- reflow, lectura y orden de interacción preservan significado;
- copy, labels, instrucciones y errores hablan el lenguaje de la persona.
- cada superficie declara una jerarquía relativa (`dominante`, `apoyo`, `silenciosa`), una densidad y una lógica de
  proximidad; no se heredan tamaños grandes o espacios amplios sin razón de contenido, riesgo o input;
- el ritmo, peso, alineación e iconografía forman una gramática estable con la autoridad aprobada;
- la primera mirada encuentra orientación, tarea y siguiente paso sin recorrer visualmente toda la superficie.

## Decisiones analíticas

Aplicar Fitts para distancia/tamaño, Hick para cantidad de alternativas y el Model Human Processor para separar
percepción, decisión y ejecución. Son modelos para comparar opciones, no fórmulas mágicas ni sustitutos de pruebas.

Verificar foundations en contenido real, zoom, locale, keyboard, touch/pointer y estados extremos.
Cerrar además la rúbrica `agamenon.ui-visual-review.v1`; si falla densidad, jerarquía, recorrido o confort, la ruta
no está lista aunque los componentes individuales pasen.
