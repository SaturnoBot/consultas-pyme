// Límites de uso de la demo, sin nada de Google: se prueba en la compu con Node.

function chequearLimite(contadores, hoy, idNavegador, tope, topeNavegador) {
  const id = idNavegador ? String(idNavegador).slice(0, 64) : 'sin-id';
  const valido = contadores && typeof contadores === 'object' && contadores.fecha === hoy;
  const actual = valido
    ? { fecha: hoy, total: Number(contadores.total) || 0, porNavegador: Object.assign({}, contadores.porNavegador) }
    : { fecha: hoy, total: 0, porNavegador: {} };

  if (actual.total >= tope) return { permitido: false, motivo: 'tope_dia', contadores: valido ? contadores : actual };
  if ((actual.porNavegador[id] || 0) >= topeNavegador) {
    return { permitido: false, motivo: 'tope_navegador', contadores: valido ? contadores : actual };
  }
  actual.total += 1;
  actual.porNavegador[id] = (actual.porNavegador[id] || 0) + 1;
  return { permitido: true, contadores: actual };
}

if (typeof module !== 'undefined') module.exports = { chequearLimite };
