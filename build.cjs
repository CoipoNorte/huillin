const { execSync, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const exe = path.join(__dirname, 'release', 'win-unpacked', 'Huillin.exe');
const icon = path.join(__dirname, 'electron', 'icon-build.ico');
const rcedit = path.join(__dirname, 'node_modules', 'rcedit', 'bin', 'rcedit-x64.exe');

try {
    console.log('1. Generando win-unpacked...');
    // CSC_LINK=null y WIN_CSC_LINK=null fuerzan a electron-builder a saltarse la busqueda de winCodeSign
    execSync('set CSC_LINK=null && set WIN_CSC_LINK=null && npx electron-builder --win --dir', { stdio: 'inherit', shell: true });

    if (fs.existsSync(exe) && fs.existsSync(rcedit)) {
        console.log('2. Inyectando icono con rcedit...');
        execFileSync(rcedit, [exe, '--set-icon', icon]);
        console.log('✅ Icono inyectado');
    }

    console.log('3. Creando instalador final...');
    execSync('set CSC_LINK=null && set WIN_CSC_LINK=null && npx electron-builder --win --prepackaged release/win-unpacked', { stdio: 'inherit', shell: true });
    
    console.log('✅ Build terminado exitosamente.');
} catch (error) {
    console.error('❌ Error en el proceso de build:', error.message);
    process.exit(1);
}
