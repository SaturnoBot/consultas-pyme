(function () {
  'use strict';
  const CONFIG = window.CONFIG;
  const $ = (id) => document.getElementById(id);
  const form = $('form-consulta');
  const campo = $('consulta');
  const trampa = $('sitio');
  const boton = $('mandar');
  const estado = $('estado');
  const lista = $('lista');
  const avisoEjemplos = $('aviso-ejemplos');
  const contador = $('contador');

  const NOMBRES = { precio_stock: 'precio o stock', pedido: 'pedido', envio: 'envío', reclamo: 'reclamo', otro: 'otro' };
  const MENSAJES = {
    tope_dia: 'La demo llegó a su límite de hoy. Abajo tenés consultas de ejemplo ya procesadas.',
    tope_navegador: 'Ya mandaste 5 consultas hoy desde este navegador. Mirá las de ejemplo en el panel.',
    caida: 'No pudimos procesar tu consulta ahora. Probá de nuevo en un rato; mientras, mirá las de ejemplo.',
  };

  let mostrandoEjemplos = false;
  let ejemplosCache = null;
  const propias = []; // consultas mandadas desde esta pestaña, por si la planilla tarda en devolverlas

  $('link-planilla').href = CONFIG.planilla;
  $('link-video').href = CONFIG.video;

  function idNavegador() {
    let id = localStorage.getItem('idNavegador');
    if (!id || !/^[a-z0-9-]{8,64}$/.test(id)) {
      id = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).toLowerCase();
      localStorage.setItem('idNavegador', id);
    }
    return id;
  }

  function decir(texto, tipo) {
    estado.textContent = texto;
    estado.className = 'estado' + (tipo ? ' ' + tipo : '');
  }

  function etiqueta(texto, clase) {
    const s = document.createElement('span');
    s.className = 'etiqueta' + (clase ? ' ' + clase : '');
    s.textContent = texto;
    return s;
  }

  function tarjeta(fila, nueva) {
    const li = document.createElement('li');
    li.className = 'tarjeta' + (nueva ? ' nueva' : '');
    const et = document.createElement('div');
    et.className = 'etiquetas';
    et.append(etiqueta(NOMBRES[fila.categoria] || 'otro'));
    if (fila.urgente) et.append(etiqueta('urgente', 'urgente'));
    if (fila.estado === 'revisar') et.append(etiqueta('revisar antes de mandar', 'revisar'));
    if (fila.producto) et.append(etiqueta(fila.producto));
    if (fila.zona) et.append(etiqueta(fila.zona));
    const q = document.createElement('p');
    q.className = 'consulta-texto';
    q.textContent = '«' + String(fila.consulta || '') + '»';
    const t = document.createElement('p');
    t.className = 'borrador-titulo';
    t.textContent = 'Borrador de respuesta';
    const b = document.createElement('p');
    b.className = 'borrador';
    b.textContent = String(fila.borrador || '');
    li.append(et, q, t, b);
    return li;
  }

  function pintar(filas, primeraNueva) {
    lista.replaceChildren(...filas.map((f, i) => tarjeta(f, primeraNueva && i === 0)));
  }

  async function mostrarEjemplos(motivo) {
    mostrandoEjemplos = true;
    avisoEjemplos.textContent = motivo || 'Estas son consultas de ejemplo ya procesadas.';
    avisoEjemplos.hidden = false;
    if (!ejemplosCache) {
      try {
        ejemplosCache = await fetch('ejemplos.json').then((r) => r.json());
      } catch (e) {
        ejemplosCache = [];
      }
    }
    pintar(ejemplosCache.slice().reverse());
  }

  async function pedir(url, opciones) {
    const ctrl = new AbortController();
    const reloj = setTimeout(() => ctrl.abort(), 30000);
    try {
      const r = await fetch(url, Object.assign({ signal: ctrl.signal }, opciones));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally {
      clearTimeout(reloj);
    }
  }

  async function actualizarPanel() {
    if (mostrandoEjemplos) return;
    try {
      const datos = await pedir(CONFIG.endpoint + '?accion=ultimas');
      if (!datos.ok || !Array.isArray(datos.filas) || datos.filas.length === 0) {
        if (propias.length) return; // la planilla todavía no devolvió la tuya: queda la que ya se ve
        await mostrarEjemplos('Todavía no hay consultas hoy. Mientras, estas son de ejemplo.');
        mostrandoEjemplos = false;
        return;
      }
      avisoEjemplos.hidden = true;
      pintar(datos.filas);
    } catch (e) {
      await mostrarEjemplos('No pudimos traer las consultas en vivo. Estas son de ejemplo.');
    }
  }

  campo.addEventListener('input', () => {
    contador.textContent = campo.value.length + ' de 500';
  });

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const consulta = campo.value.trim();
    if (consulta.length < 5) {
      decir('Escribí tu consulta (al menos 5 letras).', 'error');
      campo.focus();
      return;
    }
    boton.disabled = true;
    decir('Mandando y ordenando tu consulta…');
    try {
      const r = await pedir(CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ consulta: consulta, trampa: trampa.value, idNavegador: idNavegador() }),
      });
      if (r.ok && r.fila) {
        decir('Listo: el dueño ya la ve ordenada en el panel.', 'ok');
        campo.value = '';
        contador.textContent = '0 de 500';
        mostrandoEjemplos = false;
        avisoEjemplos.hidden = true;
        propias.unshift(r.fila);
        pintar(propias, true);
      } else if (r.motivo === 'tope_dia' || r.motivo === 'tope_navegador') {
        decir(MENSAJES[r.motivo], 'error');
        await mostrarEjemplos(MENSAJES[r.motivo]);
      } else if (r.motivo === 'vacia' || r.motivo === 'larga') {
        decir('Escribí tu consulta en entre 5 y 500 letras.', 'error');
      } else {
        decir(MENSAJES.caida, 'error');
        await mostrarEjemplos(MENSAJES.caida);
      }
    } catch (e) {
      decir(MENSAJES.caida, 'error');
      await mostrarEjemplos(MENSAJES.caida);
    } finally {
      boton.disabled = false;
    }
  });

  actualizarPanel();
  setInterval(actualizarPanel, CONFIG.cadaCuantoMs || 5000);
})();
