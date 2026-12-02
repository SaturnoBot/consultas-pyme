// Límites de uso de la demo, sin nada de Google: se prueba en la compu con Node.

// Las propiedades del script guardan como máximo unos 9 KB por valor: con más navegadores
// que esto, la lista se vacía (el tope global del día sigue valiendo).
const MAX_NAVEGADORES = 250;

function chequearLimite(contadores, hoy, idNavegador, tope, topeNavegador) {
  const id = idNavegador ? String(idNavegador).slice(0, 64) : 'sin-id';
  const valido = contadores && typeof contadores === 'object' && contadores.fecha === hoy;
  const previos = valido && contadores.porNavegador && typeof contadores.porNavegador === 'object'
    ? contadores.porNavegador
    : {};
  const porNavegador = Object.create(null);
  Object.keys(previos).forEach((k) => { porNavegador[k] = Number(previos[k]) || 0; });
  const actual = { fecha: hoy, total: valido ? Number(contadores.total) || 0 : 0, porNavegador: porNavegador };
  const usados = Object.prototype.hasOwnProperty.call(porNavegador, id) ? porNavegador[id] : 0;

  if (actual.total >= tope) return { permitido: false, motivo: 'tope_dia', contadores: valido ? contadores : actual };
  if (usados >= topeNavegador) return { permitido: false, motivo: 'tope_navegador', contadores: contadores };

  if (Object.keys(porNavegador).length >= MAX_NAVEGADORES) {
    actual.porNavegador = Object.create(null);
  }
  actual.total += 1;
  actual.porNavegador[id] = usados + 1;
  return { permitido: true, contadores: actual };
}

if (typeof module !== 'undefined') module.exports = { chequearLimite };
