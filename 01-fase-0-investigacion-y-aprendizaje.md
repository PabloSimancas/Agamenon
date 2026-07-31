# Fase 0: Investigación, Glosario y Viabilidad Técnica

> **Nomenclatura Activa:** `docs/agamenon/XXX-investigacion-[nombre].md` (ej: `001-investigacion-auth.md`)  
> **Naturaleza:** contexto padre permanente de uno o más planes; sólo se archivan snapshots o investigaciones sustituidas.
> **¿Qué es esta fase? (Concepto):** Espacio de exploración previa. NO se programa ni se diseña la arquitectura aquí. Se usa para entender el problema, aprender la jerga técnica necesaria con la IA y seleccionar los mejores servicios externos antes de comprometerse al proyecto.

---

## 1. Definición del Problema y Solución Básica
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

---

## 3. Selección de Stack Técnico y Servicios Externos
| Necesidad de la App | Servicio Elegido | ¿Es Gratis / Accesible? | Notas de Integración |
| :--- | :--- | :--- | :--- |
| **Base de Datos & Auth** | Supabase / Firebase | Sí (Tier gratuito) | Maneja tablas y login fácilmente |
| **Pasarela de Pagos** | Stripe / MercadoPago | Comisión por venta | Requiere cuenta verificada |
| **Despliegue Cloud** | Vercel / VPS | Sí / Bajo costo | Integración directa con Git |

---

## 4. Evaluación de Viabilidad y Decisión (GO / NO-GO)
- [ ] **Viabilidad Técnica:** ¿La IA y los servicios elegidos pueden resolver la necesidad sin complejidad excesiva? (SÍ / NO)
- [ ] **Viabilidad Financiera:** ¿Los costos de herramientas se mantienen dentro del presupuesto? (SÍ / NO)

---

## 5. Transición al Plan
Cuando la decisión sea **GO (Aprobado)**:
1. Mantener esta investigación como contexto padre.
2. Crear uno o más planes `XXX-YYY-plan-[nombre].md` vinculados a su ID de investigación.
3. Registrar en el Master Roadmap únicamente el índice, dependencias, orden y vínculo Investigación→Plan→Spec.
4. No duplicar toda la investigación dentro del roadmap ni convertir el roadmap en el plan concreto.
