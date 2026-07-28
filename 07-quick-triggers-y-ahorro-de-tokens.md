# Quick-Triggers y Guía de Ultra-Ahorro de Tokens (Agamenón v3.0)

> **¿Qué es este documento?** Es la guía de optimización de contexto y tokens. Muestra cómo usar la **Agamenón CLI** y los **Quick-Triggers (Comandos Rápidos)** para ahorrar hasta un 85% de tokens en cada desarrollo.

---

## ⚡ 1. Los Quick-Triggers (Comandos Cortos de Activación)

En lugar de enviarle a la IA un prompt de 500 palabras, usa estos comandos de 1 sola línea:

| Comando Corto | ¿Qué hace internamente? | Consumo de Tokens |
| :--- | :--- | :--- |
| `@agamenon init` | Corre `node metodo-agamenon/agamenon-cli.js init` para crear `docs/agamenon/` y archivos iniciales. | **0 tokens** |
| `@agamenon next` | Corre `node metodo-agamenon/agamenon-cli.js next` para leer el Roadmap y crear la Micro-Spec vacía. | **0 tokens** |
| `@agamenon verify "<cmd>"` | Corre `node metodo-agamenon/agamenon-cli.js filter "<cmd>"` para filtrar la salida de prueba a 25 líneas max. | **~96% Ahorro** (~200 tokens) |
| `@agamenon archive <file>` | Corre `node metodo-agamenon/agamenon-cli.js archive <file>` para mover a `archive/` y marcar `[x]` en el Roadmap. | **~90% Ahorro** (~100 tokens) |

---

## 🛠️ 2. Guía de Uso de la Agamenón CLI (`agamenon-cli.js`)

El script `agamenon-cli.js` es de **cero dependencias** (funciona directo con Node.js en Windows, Linux y Mac).

```bash
# 1. Inicializar carpetas del proyecto (0 tokens)
node metodo-agamenon/agamenon-cli.js init

# 2. Buscar la siguiente tarea pendiente y crear la Micro-Spec vacía (0 tokens)
node metodo-agamenon/agamenon-cli.js next

# 3. Filtrar salida de pruebas mecánicas durante la verificación (Ahorra ~10k tokens)
node metodo-agamenon/agamenon-cli.js filter "npm test"

# 4. Archivar Micro-Spec completada y marcar [x] en el Roadmap (0 tokens)
node metodo-agamenon/agamenon-cli.js archive 001-001-001-spec-login.md
```

---

## 📉 3. Tabla Comparativa de Gastos

```
[ MÉTODO SIN CLI (IA hace I/O y lee plantillas) ] ──> ~17,000 tokens por feature
[ MÉTODO CON AGAMENÓN CLI + QUICK-TRIGGERS ]      ──>  ~2,500 tokens por feature (85% Ahorro)
```
