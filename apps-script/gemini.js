// Llamada a Gemini (Interactions API, recomendada por Google desde junio de 2026).
// Doc: https://ai.google.dev/gemini-api/docs/interactions y /structured-output
// store: false para que Google no guarde la consulta del lado de la API.

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const GEMINI_MODELO_DEFECTO = 'gemini-3.5-flash-lite';

function cuerpoParaGemini(pedido, modelo) {
  return {
    model: modelo || GEMINI_MODELO_DEFECTO,
    system_instruction: pedido.systemInstruction,
    input: pedido.contenido,
    store: false,
    response_format: { type: 'text', mime_type: 'application/json', schema: pedido.esquema },
  };
}

// La forma exacta de la respuesta no está en la doc que leímos: buscamos el texto
// de salida de manera defensiva (output_text, o el último campo "text" que aparezca).
function extraerTextoGemini(respuesta) {
  if (!respuesta || typeof respuesta !== 'object') return '';
  if (typeof respuesta.output_text === 'string') return respuesta.output_text;
  let ultimo = '';
  (function recorrer(nodo) {
    if (Array.isArray(nodo)) return nodo.forEach(recorrer);
    if (nodo && typeof nodo === 'object') {
      Object.keys(nodo).forEach((k) => {
        if (k === 'text' && typeof nodo[k] === 'string') ultimo = nodo[k];
        else if (k !== 'input' && k !== 'system_instruction') recorrer(nodo[k]);
      });
    }
  })(respuesta.outputs || respuesta.steps || respuesta.candidates || respuesta);
  return ultimo;
}

function respuestaDePrueba(consulta) {
  const c = consulta.toLowerCase();
  let categoria = 'precio_stock';
  if (/reclamo|roto|rota/.test(c)) categoria = 'reclamo';
  else if (/env[ií]o|env[ií]an/.test(c)) categoria = 'envio';
  return JSON.stringify({
    categoria: categoria, urgente: categoria === 'reclamo', producto: null, zona: null, cantidad: null,
    borrador: 'Respuesta de prueba (modo prueba, sin IA).', enCatalogo: true,
  });
}

// Devuelve el texto JSON del modelo, o '' si algo falla (eso termina en estado "revisar").
function pedirAGemini(pedido, consulta) {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('MODO') === 'prueba') return respuestaDePrueba(consulta);
  const clave = props.getProperty('GEMINI_API_KEY');
  if (!clave) {
    console.error('Falta GEMINI_API_KEY en las propiedades del script');
    return '';
  }
  try {
    const r = UrlFetchApp.fetch(GEMINI_URL, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-goog-api-key': clave },
      payload: JSON.stringify(cuerpoParaGemini(pedido, props.getProperty('GEMINI_MODELO'))),
      muteHttpExceptions: true,
    });
    const codigo = r.getResponseCode();
    if (codigo !== 200) {
      console.error('Gemini respondió ' + codigo + ': ' + r.getContentText().slice(0, 300));
      return '';
    }
    return extraerTextoGemini(JSON.parse(r.getContentText()));
  } catch (e) {
    console.error('Error llamando a Gemini: ' + e);
    return '';
  }
}

if (typeof module !== 'undefined') {
  module.exports = { cuerpoParaGemini, extraerTextoGemini, respuestaDePrueba, GEMINI_MODELO_DEFECTO };
}
