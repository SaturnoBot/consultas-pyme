// Lectura y escritura de la planilla a la que está pegado este script.

const COLUMNAS_CONSULTAS = ['fecha', 'consulta', 'categoria', 'urgente', 'producto', 'zona', 'cantidad', 'borrador', 'estado'];

function hoja(nombre) {
  let h = SpreadsheetApp.getActive().getSheetByName(nombre);
  if (!h) {
    // Primera vez: la planilla se arma sola (pestañas y datos del vivero).
    prepararPlanilla();
    h = SpreadsheetApp.getActive().getSheetByName(nombre);
  }
  if (!h) throw new Error('Falta la pestaña ' + nombre);
  return h;
}

function leerCatalogo() {
  const valores = hoja('Catálogo').getDataRange().getValues();
  const [enc, ...filas] = valores;
  return filas
    .filter((f) => f[0])
    .map((f) => {
      const o = {};
      enc.forEach((k, i) => { o[k] = f[i]; });
      return o;
    });
}

function leerNegocio() {
  const o = {};
  hoja('Negocio').getDataRange().getValues().slice(1).forEach((f) => {
    if (f[0]) o[f[0]] = String(f[1]);
  });
  return o;
}

function agregarFila(fila) {
  hoja('Consultas').appendRow(COLUMNAS_CONSULTAS.map((k) => {
    const v = fila[k];
    return v === null || v === undefined ? '' : textoSeguroParaPlanilla(v);
  }));
}

function ultimasFilas(n) {
  const h = hoja('Consultas');
  const total = h.getLastRow() - 1;
  if (total <= 0) return [];
  const cant = Math.min(n, total);
  const valores = h.getRange(h.getLastRow() - cant + 1, 1, cant, COLUMNAS_CONSULTAS.length).getDisplayValues();
  return valores.reverse().map((f) => {
    const o = {};
    COLUMNAS_CONSULTAS.forEach((k, i) => { o[k] = f[i]; });
    o.urgente = o.urgente === 'TRUE' || o.urgente === 'VERDADERO' || o.urgente === 'true';
    o.cantidad = o.cantidad === '' ? null : Number(o.cantidad);
    ['producto', 'zona'].forEach((k) => { if (o[k] === '') o[k] = null; });
    return o;
  });
}

function leerContadores() {
  try {
    return JSON.parse(PropertiesService.getScriptProperties().getProperty('CONTADORES') || 'null');
  } catch (e) {
    return null;
  }
}

function guardarContadores(c) {
  PropertiesService.getScriptProperties().setProperty('CONTADORES', JSON.stringify(c));
}

// Se corre una vez a mano desde el editor: crea las pestañas y carga los datos del vivero.
function prepararPlanilla() {
  const libro = SpreadsheetApp.getActive();
  function crear(nombre, filas) {
    let h = libro.getSheetByName(nombre);
    if (!h) h = libro.insertSheet(nombre);
    h.clear();
    if (filas.length) h.getRange(1, 1, filas.length, filas[0].length).setValues(filas);
    h.setFrozenRows(1);
    return h;
  }
  crear('Catálogo', DATOS_CATALOGO);
  crear('Negocio', DATOS_NEGOCIO);
  crear('Consultas', [COLUMNAS_CONSULTAS]);
  const sobra = libro.getSheetByName('Hoja 1') || libro.getSheetByName('Sheet1');
  if (sobra && libro.getSheets().length > 1) libro.deleteSheet(sobra);
  // La planilla de pruebas trabaja sin IA y sin mails; la de la demo, con las dos.
  const props = PropertiesService.getScriptProperties();
  if (/pruebas/i.test(libro.getName())) props.setProperty('MODO', 'prueba');
  else props.deleteProperty('MODO');
  console.log('Productos cargados: ' + (DATOS_CATALOGO.length - 1) + '. Modo: ' + (props.getProperty('MODO') || 'demo real'));
}

function probarLectura() {
  console.log('Productos en el catálogo: ' + leerCatalogo().length);
}
