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
  const h = hoja('Consultas');
  const valores = COLUMNAS_CONSULTAS.map((k) => {
    const v = fila[k];
    return v === null || v === undefined ? '' : textoSeguroParaPlanilla(String(v));
  });
  // Formato texto: "12", "1/2" o "TRUE" se guardan tal cual, sin volverse número, fecha o casilla.
  const rango = h.getRange(h.getLastRow() + 1, 1, 1, valores.length);
  rango.setNumberFormat('@');
  rango.setValues([valores]);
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

// Crea SOLO las pestañas que faltan y les carga los datos del vivero. Nunca borra nada que ya exista:
// si el dueño cambió el catálogo o hay consultas anotadas, quedan como están.
function prepararPlanilla() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error('La planilla se está preparando en otra ejecución');
  try {
    const libro = SpreadsheetApp.getActive();
    let creadas = 0;
    function crearSiFalta(nombre, filas) {
      if (libro.getSheetByName(nombre)) return;
      const h = libro.insertSheet(nombre);
      h.getRange(1, 1, filas.length, filas[0].length).setValues(filas);
      h.setFrozenRows(1);
      creadas++;
    }
    crearSiFalta('Catálogo', DATOS_CATALOGO);
    crearSiFalta('Negocio', DATOS_NEGOCIO);
    crearSiFalta('Consultas', [COLUMNAS_CONSULTAS]);
    const sobra = libro.getSheetByName('Hoja 1') || libro.getSheetByName('Sheet1');
    if (sobra && sobra.getLastRow() === 0 && libro.getSheets().length > 1) libro.deleteSheet(sobra);
    // La planilla de pruebas trabaja sin IA y sin mails; la de la demo, con las dos.
    const props = PropertiesService.getScriptProperties();
    if (/pruebas/i.test(libro.getName())) props.setProperty('MODO', 'prueba');
    console.log('Pestañas creadas: ' + creadas + '. Modo: ' + (props.getProperty('MODO') || 'demo real'));
  } finally {
    lock.releaseLock();
  }
}

function probarLectura() {
  console.log('Productos en el catálogo: ' + leerCatalogo().length);
}
