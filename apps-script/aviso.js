// Mails al dueño (la cuenta que publicó el script). Nunca a direcciones que escriba un visitante.

const MAILS_POR_DIA = 20;

function hoyArgentina() {
  return Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
}

function quedanMails() {
  const props = PropertiesService.getScriptProperties();
  const hoy = hoyArgentina();
  const usados = props.getProperty('MAILS_FECHA') === hoy ? Number(props.getProperty('MAILS_CANTIDAD')) || 0 : 0;
  if (usados >= MAILS_POR_DIA || MailApp.getRemainingDailyQuota() < 1) return false;
  props.setProperty('MAILS_FECHA', hoy);
  props.setProperty('MAILS_CANTIDAD', String(usados + 1));
  return true;
}

function unaLinea(texto, largo) {
  return String(texto).replace(/[\r\n\t]+/g, ' ').slice(0, largo);
}

function avisarDueno(fila) {
  if (PropertiesService.getScriptProperties().getProperty('MODO') === 'prueba') return;
  if (!quedanMails()) return;
  const asunto = '[Demo vivero] ' + fila.categoria + (fila.urgente ? ' urgente' : '') + ': ' + unaLinea(textoParaMail(fila.consulta), 40);
  const cuerpo = [
    'Entró una consulta que conviene mirar.',
    'OJO: el texto lo escribió un visitante anónimo de la demo pública. Los links se quitaron.',
    '',
    'Consulta: ' + textoParaMail(fila.consulta).slice(0, 500),
    'Categoría: ' + fila.categoria + (fila.urgente ? ' (urgente)' : ''),
    '',
    'Borrador de respuesta (revisalo antes de mandarlo):',
    textoParaMail(fila.borrador).slice(0, 1000),
    '',
    'Planilla: ' + SpreadsheetApp.getActive().getUrl(),
  ].join('\n');
  try {
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), asunto, cuerpo);
  } catch (e) {
    // La fila ya quedó anotada: un mail que falla no tiene que convertirse en error para el visitante.
    console.error('No se pudo mandar el mail: ' + e);
  }
}

// Si la IA deja de responder, avisa una sola vez por día.
function avisarFallaIA() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('MODO') === 'prueba') return;
  const hoy = hoyArgentina();
  if (props.getProperty('FALLA_AVISADA') === hoy || !quedanMails()) return;
  props.setProperty('FALLA_AVISADA', hoy);
  MailApp.sendEmail(
    Session.getEffectiveUser().getEmail(),
    '[Demo vivero] La IA no está respondiendo',
    'La demo pasó a mostrar ejemplos porque Gemini no respondió. Mirá las ejecuciones del script para ver el código de error.'
  );
}
