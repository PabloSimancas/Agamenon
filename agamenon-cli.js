#!/usr/bin/env node

/**
 * Agamenón CLI v3.1 - Script de Ultra-Ahorro de Tokens e Inyección de Protocolo SDD
 * Ejecuta tareas mecánicas de disco en 0 tokens del LLM:
 * - init: Crea la estructura docs/agamenon/, e inyecta la regla de protocolo SDD en GEMINI.md, CLAUDE.md, etc.
 * - next: Lee 01-roadmap-maestro.md, halla la primera casilla [ ], y crea XXX-YYY-ZZZ-spec-[nombre].md.
 * - archive <filename>: Mueve la spec completada a archive/ y marca [x] en el Roadmap Maestro.
 * - filter <command>: Corre un comando terminal y filtra logs devolviendo solo las últimas 25 líneas.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = process.cwd();
const docsDir = path.join(rootDir, 'docs', 'agamenon');
const archiveDir = path.join(docsDir, 'archive');
const logsDir = path.join(docsDir, 'logs');
const roadmapPath = path.join(docsDir, '01-roadmap-maestro.md');
const templateDir = path.join(rootDir, 'metodo-agamenon');

const command = process.argv[2];
const subArg = process.argv[3];

const AGAMENON_PROTOCOL_RULE = `
---

<RULE[metodo_agamenon_protocol]>
PROTOCOLO Y DISPARADORES AUTOMÁTICOS DEL MÉTODO AGAMENÓN (v3.0):
Este proyecto se gestiona bajo el Método Agamenón, un Sistema de Desarrollo Guiado por Especificaciones (Spec-Driven Development System - SDD) impulsado por IA.

1. ¿CÓMO SE DISPARA CADA FASE? (RECONOCIMIENTO AUTOMÁTICO DE INTENCIÓN):
   La IA debe detectar lo que el usuario dice en el chat y activar la fase correspondiente automáticamente:
   - Si el usuario comparte una idea o proyecto nuevo:
     ──> Activa FASE 0 (Investigación). Llena \`docs/agamenon/001-investigacion-inicial.md\` y el Glosario.
   - Si el usuario aprueba la viabilidad (GO):
     ──> Activa FASE 1 (Roadmap Maestro). Crea \`docs/agamenon/01-roadmap-maestro.md\` (Índice Vivo).
   - Si el usuario pide "avanzar", "siguiente feature" o usa \`@agamenon-next\`:
     ──> Activa FASE 2 y 3 (Ejecución Autónoma JIT). La IA ejecuta mecánicamente:
         1. \`node metodo-agamenon/agamenon-cli.js next\` (Crea la Micro-Spec en 0 tokens)
         2. Programa el código delimitado (Fencing ≤ 5 archivos)
         3. \`node metodo-agamenon/agamenon-cli.js filter "<comando>"\` (Prueba Verify)
         4. \`node metodo-agamenon/agamenon-cli.js archive <archivo>\` (Archiva y actualiza Roadmap)
         5. Hace \`git commit\` semántico y \`git push\`
   - Si ocurre un fallo en pruebas o fricción recurrente:
     ──> Activa FASE META (Autocorrección). Aplica la Matriz de Acción en \`metodo-agamenon/05-fase-meta...md\`.

2. NAVEGADOR JUST-IN-TIME (DÓNDE IR EN CADA MOMENTO):
   - Para saber la siguiente tarea pendiente \`[ ]\`: Consulta \`docs/agamenon/01-roadmap-maestro.md\` (Sección 4).
   - Para ver la Micro-Spec activa: Abre \`docs/agamenon/XXX-YYY-ZZZ-spec-[nombre].md\`.
   - Para consultar prompts y plantillas del sistema: Lee \`metodo-agamenon/06-prompts-maestros-de-activacion.md\`.

3. LAS 5 INVARIANTES INNEGOCIABLES:
   1. CLI Primero (Usar \`agamenon-cli.js\` en 0 tokens antes de tocar archivos de plan)
   2. Verificación Autónoma Obligatoria (\`Verify\` en verde antes de dar por terminada una tarea)
   3. Cercado de Alcance (Fencing ≤ 5 archivos modificados por spec)
   4. Cero Credenciales en Código (Usar \`.env\` e incluirlos en \`.gitignore\`)
   5. Única Fuente de Verdad (El Roadmap Maestro \`01-roadmap-maestro.md\` manda)
</RULE[metodo_agamenon_protocol]>
`;

function ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        console.log(`[Agamenón CLI] Carpeta creada: ${path.relative(rootDir, dirPath)}`);
    }
}

function injectProtocolRule() {
    const targetFiles = ['GEMINI.md', 'CLAUDE.md', 'AGENTS.md', '.cursorrules'];
    let injectedAny = false;

    for (const file of targetFiles) {
        const filePath = path.join(rootDir, file);
        if (fs.existsSync(filePath)) {
            const content = fs.readFileSync(filePath, 'utf8');
            if (!content.includes('<RULE[metodo_agamenon_protocol]>')) {
                fs.appendFileSync(filePath, AGAMENON_PROTOCOL_RULE, 'utf8');
                console.log(`[Agamenón CLI] Inyectado protocolo SDD en: ${file}`);
            }
            injectedAny = true;
        }
    }

    if (!injectedAny) {
        const geminiPath = path.join(rootDir, 'GEMINI.md');
        fs.writeFileSync(geminiPath, `# Reglas del Proyecto\n${AGAMENON_PROTOCOL_RULE}`, 'utf8');
        console.log(`[Agamenón CLI] Creado e inyectado protocolo SDD en: GEMINI.md`);
    }
}

switch (command) {
    case 'init':
        ensureDir(docsDir);
        ensureDir(archiveDir);
        ensureDir(logsDir);

        const fase0Template = path.join(templateDir, '01-fase-0-investigacion-y-aprendizaje.md');
        const fase1Template = path.join(templateDir, '02-fase-1-roadmap-maestro-vivo.md');
        const destFase0 = path.join(docsDir, '001-investigacion-inicial.md');
        const destFase1 = roadmapPath;

        if (!fs.existsSync(destFase0) && fs.existsSync(fase0Template)) {
            fs.copyFileSync(fase0Template, destFase0);
            console.log(`[Agamenón CLI] Creado: docs/agamenon/001-investigacion-inicial.md`);
        }
        if (!fs.existsSync(destFase1) && fs.existsSync(fase1Template)) {
            fs.copyFileSync(fase1Template, destFase1);
            console.log(`[Agamenón CLI] Creado: docs/agamenon/01-roadmap-maestro.md`);
        }

        injectProtocolRule();

        console.log('[Agamenón CLI] Inicialización e inyección de protocolo SDD completadas en 0 tokens.');
        break;

    case 'next':
        if (!fs.existsSync(roadmapPath)) {
            console.error('[Agamenón CLI] Error: No existe docs/agamenon/01-roadmap-maestro.md. Corre primero `node metodo-agamenon/agamenon-cli.js init`.');
            process.exit(1);
        }

        const roadmapContent = fs.readFileSync(roadmapPath, 'utf8');
        const lines = roadmapContent.split('\n');
        let pendingMatch = null;

        for (const line of lines) {
            const match = line.match(/- \[ \] \*\*Feature ([0-9]{3}-[0-9]{3}-[0-9]{3})\*\*:\s*`<([^>]+)>`\s*`([^`]+)`/);
            if (match) {
                pendingMatch = {
                    id: match[1],
                    action: match[2],
                    result: match[3],
                    fullLine: line
                };
                break;
            }
        }

        if (!pendingMatch) {
            console.log('[Agamenón CLI] ¡Felicidades! No hay tareas pendientes [ ] en el Roadmap Maestro.');
            process.exit(0);
        }

        const specName = `${pendingMatch.id}-spec-${pendingMatch.action.toLowerCase().replace(/[^a-z0-9]/g, '-')}.md`;
        const specPath = path.join(docsDir, specName);

        if (fs.existsSync(specPath)) {
            console.log(`[Agamenón CLI] La Micro-Spec activa ya existe: docs/agamenon/${specName}`);
            process.exit(0);
        }

        const specTemplatePath = path.join(templateDir, '03-fase-2-micro-spec-atomica.md');
        let specContent = fs.readFileSync(specTemplatePath, 'utf8');

        specContent = specContent.replace(/\[ID Feature XXX-YYY-ZZZ\]/, pendingMatch.id);
        specContent = specContent.replace(/<Acción> <Resultado> <Conector> <Objeto>/, `<${pendingMatch.action}> \`${pendingMatch.result}\``);

        fs.writeFileSync(specPath, specContent, 'utf8');
        console.log(`[Agamenón CLI] Nueva Micro-Spec creada en 0 tokens: docs/agamenon/${specName}`);
        console.log(`[Agamenón CLI] Tarea identificada: ${pendingMatch.id} - ${pendingMatch.action} ${pendingMatch.result}`);
        break;

    case 'archive':
        if (!subArg) {
            console.error('[Agamenón CLI] Error: Especifica el archivo a archivar. Ej: node metodo-agamenon/agamenon-cli.js archive 001-001-001-spec-login.md');
            process.exit(1);
        }

        const srcFile = path.join(docsDir, subArg);
        const destFile = path.join(archiveDir, subArg);

        if (!fs.existsSync(srcFile)) {
            console.error(`[Agamenón CLI] Error: El archivo ${subArg} no existe en docs/agamenon/`);
            process.exit(1);
        }

        fs.renameSync(srcFile, destFile);
        console.log(`[Agamenón CLI] Archivado: ${subArg} -> docs/agamenon/archive/${subArg}`);

        if (fs.existsSync(roadmapPath)) {
            let rmContent = fs.readFileSync(roadmapPath, 'utf8');
            const fileId = subArg.substring(0, 11);
            rmContent = rmContent.replace(
                new RegExp(`- \\[ \\] \\*\\*Feature ${fileId}\\*\\*`),
                `- [x] **Feature ${fileId}** ([specs/archive/${subArg}](archive/${subArg}))`
            );
            fs.writeFileSync(roadmapPath, rmContent, 'utf8');
            console.log(`[Agamenón CLI] Roadmap Maestro actualizado: marcado [x] Feature ${fileId}`);
        }
        break;

    case 'filter':
        if (!subArg) {
            console.error('[Agamenón CLI] Error: Proporciona el comando a ejecutar. Ej: node metodo-agamenon/agamenon-cli.js filter "npm test"');
            process.exit(1);
        }

        console.log(`[Agamenón CLI] Ejecutando y filtrando comando: "${subArg}"...`);
        try {
            const rawOutput = execSync(subArg, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
            const outputLines = rawOutput.split('\n');
            const trimmedLines = outputLines.slice(-25).join('\n');
            console.log('[Agamenón CLI] --- SALIDA FILTRADA (25 líneas max) ---');
            console.log(trimmedLines);
            console.log('[Agamenón CLI] --- FIN DE SALIDA FILTRADA ---');
        } catch (err) {
            const errOutput = (err.stdout || '') + '\n' + (err.stderr || '');
            const errLines = errOutput.split('\n').slice(-30).join('\n');
            console.log('[Agamenón CLI] --- FALLO EN VERIFY (Salida de Error Filtrada) ---');
            console.log(errLines);
            console.log('[Agamenón CLI] --- FIN DE SALIDA DE ERROR ---');
            process.exit(1);
        }
        break;

    default:
        console.log(`
Uso de Agamenón CLI v3.1 (Ultra-Ahorro de Tokens e Inyección SDD):
  node metodo-agamenon/agamenon-cli.js init           -> Inicializa carpetas e inyecta reglas SDD en 0 tokens.
  node metodo-agamenon/agamenon-cli.js next           -> Busca la 1ra tarea [ ] y crea la Micro-Spec en 0 tokens.
  node metodo-agamenon/agamenon-cli.js archive <file> -> Archiva la spec completada y marca [x] en el Roadmap.
  node metodo-agamenon/agamenon-cli.js filter "<cmd>" -> Ejecuta y filtra comandos Verify a max 25 líneas.
        `);
        break;
}
