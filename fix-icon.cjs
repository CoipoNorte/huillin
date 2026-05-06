const path = require('node:path');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');

function findRcedit(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.lstatSync(fullPath).isDirectory()) {
            if (file === 'bin' && fs.existsSync(path.join(fullPath, 'rcedit-x64.exe'))) {
                return path.join(fullPath, 'rcedit-x64.exe');
            }
            const found = findRcedit(fullPath);
            if (found) return found;
        }
    }
    return null;
}

const exe = path.join(__dirname, 'release', 'win-unpacked', 'Huillin.exe');
const icon = path.join(__dirname, 'electron', 'icon-build.ico');

console.log('🔍 Buscando rcedit en node_modules...');
const tool = findRcedit(path.join(__dirname, 'node_modules'));

if (!tool) {
    console.error('❌ No se encontró rcedit-x64.exe en node_modules. Intenta: npm install -D rcedit');
    process.exit(1);
}

if (!fs.existsSync(exe)) {
    console.error('❌ No existe release\\win-unpacked\\Huillin.exe. Haz el build primero.');
    process.exit(1);
}

try {
    console.log(`🔧 Usando: ${tool}`);
    execFileSync(tool, [exe, '--set-icon', icon]);
    console.log('✅ ICONO INCRUSTADO CON ÉXITO');
} catch (err) {
    console.error('❌ Error al incrustar:', err.message);
}
