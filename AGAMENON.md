<!-- AGAMENON:INDEX:START -->
# Agamenon

Agamenon es el arnés operativo del proyecto. Este índice se consulta bajo demanda; las reglas obligatorias viven en los archivos de agente.

## Orden de uso

1. setup: instala y diagnostica el arnés.
2. setup audit/migrate: audita y migra agentes o topología sólo con acción explícita.
3. spec: fija alcance, contexto y criterios de aceptación.
4. test: ejecuta perfiles de prueba y conserva evidencia.
5. release: comprueba gates antes de publicar.
6. improve: registra fricción y propone cambios al núcleo.
7. output: valida y renderiza la comunicación ejecutiva.

## Contrato de salida

Toda operación produce agamenon.result.v1 y pasa por output lint antes de comunicarse. La salida empieza por decisión y recomendación; después muestra beneficios y riesgos; la justificación técnica aparece únicamente cuando cambia la decisión.

Comandos frecuentes:

npx --no-install agamenon setup doctor --json
npx --no-install agamenon output policy
npx --no-install agamenon output render --file report.json
<!-- AGAMENON:INDEX:END -->
