---
name: agamenon-ui-foundations
description: Definir el suelo humano, perceptual, accesible y responsive sobre el que se construyen tokens y componentes.
---

# UI Foundations

Foundations son restricciones de percepción, interacción y comprensión, no una paleta. Usar el registro de
investigación y declarar la plataforma antes de fijar valores.

## Mínimos

- contenido distinguible, relaciones semánticas y contraste suficiente;
- tipografía que soporte idioma, zoom, longitud y jerarquía;
- estados visibles sin depender sólo de color, movimiento o posición;
- focus visible/no obstruido, teclado y modalidad de input pertinente;
- target mínimo según la norma de la plataforma; 24×24 CSS px es el suelo WCAG web, no un valor universal;
- movimiento reducible, sin flashes ni pérdida de información;
- reflow, lectura y orden de interacción preservan significado;
- copy, labels, instrucciones y errores hablan el lenguaje de la persona.

## Decisiones analíticas

Aplicar Fitts para distancia/tamaño, Hick para cantidad de alternativas y el Model Human Processor para separar
percepción, decisión y ejecución. Son modelos para comparar opciones, no fórmulas mágicas ni sustitutos de pruebas.

Verificar foundations en contenido real, zoom, locale, keyboard, touch/pointer y estados extremos.
