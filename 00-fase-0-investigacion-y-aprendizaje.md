# Documento de Investigación y Aprendizaje (Fase 0): [Nombre del Proyecto / Idea]

> **¿Qué es este documento? (Concepto):** Es tu espacio de exploración previa y viabilidad. NO se programa ni se diseña la arquitectura aquí. Se usa para entender el problema, aprender la jerga técnica necesaria con la IA y seleccionar los mejores servicios externos antes de comprometerse al proyecto.

---

## 1. Definición del Problema y Solución Básica
> **Concepto:** Explica en tus propias palabras qué dolor o necesidad existe y la idea básica para resolverlo.

- **El Problema / Necesidad:** <Describe el problema en lenguaje coloquial>
- **El Usuario Objetivo:** <Quién usará la aplicación>
- **La Solución Básica:** <Resumen de la aplicación en 2 o 3 frases>

---

## 2. Glosario de Conceptos Técnicos del Proyecto (Aprender Creando)
> **Concepto:** Cada vez que la IA mencione un término técnico que no entiendas (ej: *JWT, Webhook, ORM, REST API*), pídele que te lo explique con una analogía sencilla y regístralo aquí.

| Término Técnico | Explicación en Español Sencillo / Analogía | ¿Para qué sirve en mi app? |
| :--- | :--- | :--- |
| **ej: JWT (JSON Web Token)** | Como un carnet digital con sello de agua que el usuario lleva en el bolsillo. | Para recordar quién inició sesión sin pedir contraseña en cada clic. |
| **ej: Webhook** | Un timbre telefónico automático entre dos sistemas. | Para que Stripe nos avise al instante cuando un usuario paga. |
| **[Término 3]** | <Explicación sencilla> | <Utilidad en la app> |

---

## 3. Selección de Stack Técnico y Servicios Externos
> **Concepto:** Con ayuda de la IA, elige las herramientas existentes (APIs, bases de datos, servicios cloud) para NO reinventar la rueda.

| Necesidad de la App | Servicio Elegido | ¿Es Gratis / Accesible? | Notas de Integración |
| :--- | :--- | :--- | :--- |
| **Base de Datos & Auth** | Supabase / Firebase | Sí (Tier gratuito) | Maneja tablas y login fácilmente |
| **Pasarela de Pagos** | Stripe / MercadoPago | Comisión por venta | Requiere cuenta verificada |
| **Despliegue Cloud** | Vercel / VPS | Sí / Bajo costo | Integración directa con Git |

---

## 4. Evaluación de Viabilidad y Decisión (GO / NO-GO)

- [ ] **Viabilidad Técnica:** ¿La IA y los servicios elegidos pueden resolver la necesidad sin complejidad excesiva? (SÍ / NO)
- [ ] **Viabilidad Financiera:** ¿Los costos de herramientas se mantienen dentro del presupuesto? (SÍ / NO)

> **SALIDA ESPERADA DE LA FASE 0:** Si la decisión es **GO (Aprobado)**, se toma la solución y el stack técnico elegido y se pasa directamente a la **Fase 1 (`01-fase-1-roadmap-maestro-vivo.md`)** para construir el mapa estratégico.
