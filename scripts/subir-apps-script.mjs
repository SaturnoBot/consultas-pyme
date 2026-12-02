// Sube apps-script/ a Google con clasp. clasp no sigue la unidad de Cryptomator
// (la ve como un enlace simbólico), así que copia los archivos a una carpeta temporal
// del disco C y sube desde ahí.
// Uso: node scripts/subir-apps-script.mjs [demo|prueba]
import { cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

const cual = process.argv[2] || 'demo';
const config = JSON.parse(readFileSync(cual === 'prueba' ? '.clasp.prueba.json' : '.clasp.json', 'utf8'));
const tmp = realpathSync.native(mkdtempSync(join(realpathSync.native(tmpdir()), 'consultas-pyme-')));
for (const f of readdirSync('apps-script')) {
  if (f.endsWith('.js') || f === 'appsscript.json') cpSync(join('apps-script', f), join(tmp, f));
}
writeFileSync(join(tmp, '.clasp.json'), JSON.stringify({ scriptId: config.scriptId, rootDir: '.' }));
try {
  execSync('npx @google/clasp push --force', { cwd: tmp, stdio: 'inherit', shell: true });
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
