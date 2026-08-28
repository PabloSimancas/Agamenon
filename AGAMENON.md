<!-- AGAMENON:INDEX:START -->
# Agamenon

Agamenon es el arnés operativo del proyecto. Este índice se consulta bajo demanda; las reglas obligatorias viven en los archivos de agente.

## Orden de uso

1. setup: instala y diagnostica el arnés.
2. setup context: audita y aplica la filosofía de contexto, el mapa y la estructura de agentes.
3. setup audit/migrate: audita y migra agentes o topología sólo con acción explícita.
4. spec: fija alcance, contexto y criterios de aceptación.
5. test: ejecuta perfiles de prueba y conserva evidencia.
6. release: comprueba gates antes de publicar.
7. improve: registra fricción y propone cambios al núcleo.
8. output: valida y renderiza la comunicación ejecutiva.
9. enforcement: consulta el diseño de capas, estado actual y roadmap de enforcement.
10. ui: fabrica y verifica un system design agnóstico con evidencia de rutas, estados y viewports.

La fuente canónica del diseño de enforcement es [docs/agamenon/enforcement.md](docs/agamenon/enforcement.md).

## Contrato de salida

Toda operación produce agamenon.result.v1 y, cuando necesita persistencia o handoff, lo envuelve en agamenon.output.v2 antes de comunicarse. La salida empieza por decisión y recomendación; después muestra beneficios y riesgos; la justificación técnica aparece únicamente cuando cambia la decisión. Los perfiles de estilo se declaran en `.agamenon/output-policy.json` y se seleccionan con `--style-profile` o `@style`.

Comandos frecuentes desde un repositorio con la dependencia instalada:

npx --no-install agamenon setup doctor --json
npx --no-install agamenon setup context audit --json
npx --no-install agamenon output policy
npx --no-install agamenon output prompt --style-profile handoff
npx --no-install agamenon output render --file report.json
npx --no-install agamenon output artifact --file report.json --kind change --style-profile handoff --out output-latest.json
<!-- AGAMENON:INDEX:END -->
