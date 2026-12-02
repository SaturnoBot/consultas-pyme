import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chequearLimite } = require('../../apps-script/limites.js');

describe('chequearLimite', () => {
  it('tope del día agotado', () => {
    const c0 = { fecha: '2026-12-02', total: 40, porNavegador: {} };
    expect(chequearLimite(c0, '2026-12-02', 'a', 40, 5)).toMatchObject({ permitido: false, motivo: 'tope_dia' });
  });
  it('día nuevo arranca de cero', () => {
    const c0 = { fecha: '2026-12-02', total: 40, porNavegador: { a: 5 } };
    const r = chequearLimite(c0, '2026-12-03', 'a', 40, 5);
    expect(r.permitido).toBe(true);
    expect(r.contadores).toEqual({ fecha: '2026-12-03', total: 1, porNavegador: { a: 1 } });
  });
  it('tope por navegador', () => {
    const c1 = { fecha: '2026-12-02', total: 3, porNavegador: { a: 5 } };
    expect(chequearLimite(c1, '2026-12-02', 'a', 40, 5).motivo).toBe('tope_navegador');
  });
  it('permitido suma uno al total y al navegador', () => {
    const c = { fecha: '2026-12-02', total: 3, porNavegador: { a: 1 } };
    const r = chequearLimite(c, '2026-12-02', 'a', 40, 5);
    expect(r).toMatchObject({ permitido: true, contadores: { total: 4, porNavegador: { a: 2 } } });
  });
  it('no cambia los contadores cuando rechaza', () => {
    const c = { fecha: '2026-12-02', total: 40, porNavegador: {} };
    expect(chequearLimite(c, '2026-12-02', 'b', 40, 5).contadores).toEqual(c);
  });
  it('contadores vacíos o rotos arrancan de cero', () => {
    expect(chequearLimite(null, '2026-12-02', 'a', 40, 5).contadores).toEqual({ fecha: '2026-12-02', total: 1, porNavegador: { a: 1 } });
  });
  it('ids raros como __proto__ cuentan igual que cualquiera', () => {
    let c = null;
    for (let i = 0; i < 5; i++) c = chequearLimite(c, '2026-12-02', '__proto__', 40, 5).contadores;
    expect(chequearLimite(c, '2026-12-02', '__proto__', 40, 5).motivo).toBe('tope_navegador');
    const r = chequearLimite(null, '2026-12-02', 'constructor', 40, 5);
    expect(r.contadores.porNavegador.constructor).toBe(1);
  });
  it('con demasiados navegadores la lista se vacía para no pasar el tamaño máximo', () => {
    const porNavegador = {};
    for (let i = 0; i < 300; i++) porNavegador['n' + i] = 1;
    const r = chequearLimite({ fecha: '2026-12-02', total: 300, porNavegador }, '2026-12-02', 'nuevo', 1000, 5);
    expect(r.permitido).toBe(true);
    expect(r.contadores.total).toBe(301);
    expect(Object.keys(r.contadores.porNavegador)).toEqual(['nuevo']);
  });
  it('sin idNavegador cuenta como "sin-id"', () => {
    const r = chequearLimite(null, '2026-12-02', '', 40, 5);
    expect(r.contadores.porNavegador).toEqual({ 'sin-id': 1 });
  });
});
