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
    tope_dia: 'La demo llegó a su límite de hoy. Mirá las consultas de ejemplo en el panel.',
    tope_navegador: 'Ya mandaste 5 consultas hoy desde este navegador. Mirá las de ejemplo en el panel.',
    caida: 'No pudimos procesar tu consulta ahora. Probá de nuevo en un rato; mientras, mirá las de ejemplo.',
  };
  const TIEMPO_MAXIMO_MS = 60000;

  // El panel muestra lo que mandaste desde esta pestaña y, abajo, ejemplos ya procesados.
  // Nunca muestra lo que escribieron otros visitantes.
  const propias = [];
  let ejemplos = [];
  let idEnMemoria = null;

  $('link-video').href = CONFIG.video;

  function idNavegador() {
    const valido = (v) => typeof v === 'string' && /^[a-z0-9-]{8,64}$/.test(v);
    try {
      let id = localStorage.getItem('idNavegador');
      if (!valido(id)) {
        id = nuevoId();
        localStorage.setItem('idNavegador', id);
      }
      return id;
    } catch (e) {
      // Navegador con el almacenamiento bloqueado: el id vive mientras la pestaña esté abierta.
      if (!idEnMemoria) idEnMemoria = nuevoId();
      return idEnMemoria;
    }
  }

  function nuevoId() {
    return (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).toLowerCase();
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
    if (nueva) et.append(etiqueta('tu consulta', 'tuya'));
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

  function pintar() {
    lista.replaceChildren(
      ...propias.map((f) => tarjeta(f, true)),
      ...ejemplos.map((f) => tarjeta(f, false))
    );
    avisoEjemplos.hidden = ejemplos.length === 0;
  }

  async function cargarEjemplos() {
    try {
      ejemplos = (await fetch('ejemplos.json').then((r) => r.json())).slice().reverse();
    } catch (e) {
      ejemplos = [];
    }
    avisoEjemplos.textContent = 'Abajo, consultas de ejemplo ya procesadas. Las que mandes vos aparecen arriba.';
    pintar();
  }

  async function pedir(url, opciones) {
    const ctrl = new AbortController();
    const reloj = setTimeout(() => ctrl.abort(), TIEMPO_MAXIMO_MS);
    try {
      const r = await fetch(url, Object.assign({ signal: ctrl.signal }, opciones));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally {
      clearTimeout(reloj);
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
        decir('Listo: así la ve el dueño, ordenada y con un borrador para revisar.', 'ok');
        campo.value = '';
        contador.textContent = '0 de 500';
        propias.unshift(r.fila);
        pintar();
      } else if (r.motivo === 'tope_dia' || r.motivo === 'tope_navegador') {
        decir(MENSAJES[r.motivo], 'error');
      } else if (r.motivo === 'vacia' || r.motivo === 'larga') {
        decir('Escribí tu consulta en entre 5 y 500 letras.', 'error');
      } else {
        decir(MENSAJES.caida, 'error');
      }
    } catch (e) {
      decir(MENSAJES.caida, 'error');
    } finally {
      boton.disabled = false;
    }
  });

  cargarEjemplos();
})();
