// Convierte datos/*.csv en apps-script/datos-iniciales.js (Apps Script no lee CSV del repo).
import { readFileSync, writeFileSync } from 'node:fs';

function leerCSV(ruta) {
  return readFileSync(ruta, 'utf8').trim().split(/\r?\n/).map((linea) => {
    const celdas = []; let actual = ''; let comillas = false;
    for (let i = 0; i < linea.length; i++) {
      const c = linea[i];
      if (comillas) {
        if (c === '"' && linea[i + 1] === '"') { actual += '"'; i++; }
        else if (c === '"') comillas = false;
        else actual += c;
      } else if (c === '"') comillas = true;
      else if (c === ',') { celdas.push(actual); actual = ''; }
      else actual += c;
    }
    celdas.push(actual);
    return celdas.map((v) => (/^\d+$/.test(v) ? Number(v) : v));
  });
}

const catalogo = leerCSV('datos/catalogo.csv');
const negocio = leerCSV('datos/negocio.csv');
writeFileSync('apps-script/datos-iniciales.js',
  '// Generado por scripts/generar-datos.mjs a partir de datos/*.csv. No editar a mano.\n' +
  `const DATOS_CATALOGO = ${JSON.stringify(catalogo, null, 1)};\n` +
  `const DATOS_NEGOCIO = ${JSON.stringify(negocio, null, 1)};\n`);
console.log(`catálogo: ${catalogo.length - 1} productos, negocio: ${negocio.length - 1} datos`);
