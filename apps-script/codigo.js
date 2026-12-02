// La puerta de entrada: lo que llama la página publicada.

const TOPE_DIA_DEFECTO = 40;
const TOPE_POR_NAVEGADOR = 5;

function responderJSON(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let cuerpo = null;
  try {
    const crudo = e && e.postData ? e.postData.contents : '';
    if (crudo.length > 5000) return responderJSON({ ok: false, motivo: 'larga' });
    cuerpo = JSON.parse(crudo);
  } catch (err) {
    return responderJSON({ ok: false, motivo: 'vacia' });
  }
  const v = validarConsulta(cuerpo);
  if (!v.ok) return responderJSON({ ok: false, motivo: v.motivo });

  const props = PropertiesService.getScriptProperties();
  // La copia de pruebas no usa IA ni manda mails: su tope es alto para que corran las pruebas automáticas.
  const tope = props.getProperty('MODO') === 'prueba' ? 1000 : Number(props.getProperty('TOPE_DIA')) || TOPE_DIA_DEFECTO;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return responderJSON({ ok: false, motivo: 'error' });
  try {
    const r = chequearLimite(leerContadores(), hoyArgentina(), cuerpo.idNavegador, tope, TOPE_POR_NAVEGADOR);
    if (!r.permitido) return responderJSON({ ok: false, motivo: r.motivo });
    guardarContadores(r.contadores);
  } catch (err) {
    console.error('contadores: ' + err);
    return responderJSON({ ok: false, motivo: 'error' });
  } finally {
    lock.releaseLock();
  }

  try {
    const catalogo = leerCatalogo();
    const negocio = leerNegocio();
    const texto = pedirAGemini(armarPedidoIA(v.consulta, catalogo, negocio), v.consulta);
    if (!texto) {
      avisarFallaIA();
      return responderJSON({ ok: false, motivo: 'ia_no_disponible' });
    }
    const fila = Object.assign(
      { fecha: new Date().toISOString(), consulta: v.consulta },
      interpretarRespuestaIA(texto, catalogo, negocio)
    );
    agregarFila(fila);
    if (debeAvisar(fila)) avisarDueno(fila);
    return responderJSON({ ok: true, fila: fila });
  } catch (err) {
    console.error('doPost: ' + err);
    return responderJSON({ ok: false, motivo: 'error' });
  }
}

function doGet(e) {
  const accion = e && e.parameter ? e.parameter.accion : '';
  // El listado de consultas solo existe en la copia de pruebas: en la demo pública, nadie ve lo que
  // escribieron otros visitantes (cada uno ve las suyas en la página).
  const esPrueba = PropertiesService.getScriptProperties().getProperty('MODO') === 'prueba';
  if (accion === 'ultimas' && esPrueba) {
    try {
      return responderJSON({ ok: true, filas: ultimasFilas(10) });
    } catch (err) {
      console.error('doGet: ' + err);
      return responderJSON({ ok: false, motivo: 'error' });
    }
  }
  return responderJSON({ ok: true, servicio: 'consultas-pyme' });
}

function probarGemini() {
  const catalogo = leerCatalogo();
  const negocio = leerNegocio();
  const texto = pedirAGemini(armarPedidoIA('¿Tienen tomate cherry?', catalogo, negocio), '¿Tienen tomate cherry?');
  console.log('Texto crudo: ' + texto);
  console.log('Interpretado: ' + JSON.stringify(interpretarRespuestaIA(texto, catalogo, negocio)));
}
