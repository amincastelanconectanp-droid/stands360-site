/* ==========================================================================
   STANDS 360 · Experiencias — Kit compartido (lógica)
   Un solo archivo, sin dependencias. Expone window.S360.
   Documentación: kit/API.md
   ========================================================================== */
(function (win, doc) {
  'use strict';

  var VERSION = '1.0.0';
  var S = { version: VERSION, config: {} };
  var cfg = S.config;
  var iniciado = false;

  /* ======================================================================
     0. Valores por defecto del config
     ====================================================================== */
  var AVISO_DEFECTO =
    '{marca} es responsable del tratamiento de los datos personales que nos proporcionas en este stand.\n\n' +
    'Datos que recabamos: nombre, correo electrónico, empresa y, de manera opcional, teléfono. No solicitamos datos sensibles.\n\n' +
    'Finalidad: registrar tu participación en esta experiencia, entregar premios en su caso y contactarte para darte seguimiento comercial e información sobre nuestros productos y servicios.\n\n' +
    'No compartimos tus datos con terceros sin tu consentimiento, salvo las excepciones previstas en la ley.\n\n' +
    'Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición, o revocar tu consentimiento, escribiendo a {contacto}.';

  var DEF = {
    id: 'experiencia',
    version: '1',
    marca: { nombre: 'TU MARCA', logo: '', simbolo: true, colores: {} },
    textos: {},
    pantallaInicio: '',
    inactividad: 45,
    avisoInactividad: 10,
    pin: '3600',
    teclado: 'auto',
    pie: 'Experiencia desarrollada por STANDS 360',
    offline: false,
    sonido: { efectos: true, musica: false, volumen: 0.7, toqueAutomatico: true },
    registro: {
      momento: 'despues',
      titulo: 'Regístrate para participar',
      subtitulo: 'Déjanos tus datos y un asesor te contactará.',
      boton: 'Enviar',
      omitir: 'Ahora no',
      permitirOmitir: true,
      campos: [
        { id: 'nombre', etiqueta: 'Nombre completo', tipo: 'texto', requerido: true, ejemplo: 'Tu nombre' },
        { id: 'correo', etiqueta: 'Correo electrónico', tipo: 'correo', requerido: true, ejemplo: 'nombre@empresa.com' },
        { id: 'empresa', etiqueta: 'Empresa', tipo: 'texto', requerido: true, ejemplo: 'Dónde trabajas' },
        { id: 'telefono', etiqueta: 'Teléfono', tipo: 'telefono', requerido: false, ejemplo: '10 dígitos' }
      ],
      dominios: ['@gmail.com', '@hotmail.com', '@outlook.com', '@yahoo.com', '.com', '.com.mx', '.mx'],
      aviso: {
        casilla: 'He leído y acepto el',
        enlace: 'aviso de privacidad',
        titulo: 'Aviso de privacidad',
        texto: AVISO_DEFECTO,
        contacto: 'el correo de contacto del responsable'
      }
    },
    mejores: { orden: 'desc', sufijo: 'pts', nombreCorto: true, max: 100 },
    premios: []
  };

  /* ======================================================================
     1. Utilidades
     ====================================================================== */
  function esObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  function mezclar(base, extra) {
    var out = {}, k;
    for (k in base) out[k] = esObj(base[k]) ? mezclar(base[k], {}) : base[k];
    for (k in (extra || {})) {
      if (extra[k] === undefined) continue;
      out[k] = (esObj(extra[k]) && esObj(base[k])) ? mezclar(base[k], extra[k]) : extra[k];
    }
    return out;
  }
  function h(tag, attrs, hijos) {
    var el = doc.createElement(tag), k;
    for (k in (attrs || {})) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    [].concat(hijos || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c);
    });
    return el;
  }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function diaLocal(d) { d = d || new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function horaLocal(d) { d = d || new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function reducido() { return !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function fmt(n, dec) {
    try { return Number(n).toLocaleString('es-MX', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); }
    catch (e) { return String(n); }
  }
  function seguro(fn) { try { return fn(); } catch (e) { if (win.console) console.warn('[S360]', e); } }

  /* ---------- Íconos (SVG en línea) ---------- */
  var IC = {
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    atras: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    borrar: '<path d="M9 5h11a1 1 0 011 1v12a1 1 0 01-1 1H9l-6-7 6-7z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>',
    mayus: '<path d="M12 4l8 9h-4.5v6h-7v-6H4l8-9z"/>',
    descargar: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    basura: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    sonido: '<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>',
    silencio: '<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
    musica: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    pantalla: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    recargar: '<path d="M20 12a8 8 0 11-2.6-5.9M20 4v5h-5"/>',
    trofeo: '<path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H4.5a3 3 0 003.6 3.5M16 6h3.5a3 3 0 01-3.6 3.5M12 13v4M8.5 20h7M10 17h4"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    menos: '<path d="M5 12h14"/>',
    candado: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    alerta: '<path d="M12 4l9 16H3l9-16z"/><path d="M12 10v4.5M12 17v.5"/>',
    regalo: '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13"/><path d="M12 7c-1-3-5-4-5-1.5S10 7 12 7zm0 0c1-3 5-4 5-1.5S14 7 12 7z"/>',
    toque: '<path d="M9 11V5.5a1.5 1.5 0 013 0V11m0-1.5a1.5 1.5 0 013 0V12m0-1a1.5 1.5 0 013 0v4.5a5.5 5.5 0 01-5.5 5.5h-1a5 5 0 01-4-2l-3.3-4.6a1.5 1.5 0 012.3-1.9L9 14"/>',
    usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.2-3.6 4.3-5.5 8-5.5s6.8 1.9 8 5.5"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    estrella: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.8L12 3.5z"/>',
    casa: '<path d="M4 11l8-7 8 7v9h-5.5v-6h-5v6H4v-9z"/>'
  };
  /** S360.icon('check') → cadena SVG lista para innerHTML. */
  S.icon = function (nombre, tam) {
    var d = IC[nombre] || IC.info;
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' +
      (tam ? ' width="' + tam + '" height="' + tam + '"' : '') + '>' + d + '</svg>';
  };

  /* ---------- Color ---------- */
  function rgbDe(hex) {
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    var s = m[1];
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  function hexDe(rgb) { return '#' + rgb.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mezclaColor(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function luminancia(rgb) {
    var c = rgb.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function textoSobre(rgb) { return luminancia(rgb) > 0.42 ? '#0b1020' : '#ffffff'; }
  /* Para el acento (dorados, amarillos, tonos medios): gana el texto que de verdad contrasta más.
     Blanco sobre dorado #c9a45a daba 2.3:1; el tono oscuro da 8:1. */
  function textoSobreAcento(rgb) {
    var L = luminancia(rgb), conBlanco = 1.05 / (L + 0.05), conOscuro = (L + 0.05) / 0.056;
    return conOscuro >= conBlanco ? '#1a1305' : '#ffffff';
  }

  function aplicarColores() {
    var c = (cfg.marca && cfg.marca.colores) || {}, st = doc.documentElement.style;
    var mapa = { primario: '--b', primarioClaro: '--b2', acento: '--g', fondo: '--bg', tarjeta: '--card', linea: '--line', texto: '--fg', textoSuave: '--mut' };
    Object.keys(mapa).forEach(function (k) { if (c[k]) st.setProperty(mapa[k], c[k]); });
    var BL = [255, 255, 255], NG = [0, 0, 0];
    var pri = rgbDe(c.primario), ace = rgbDe(c.acento), fon = rgbDe(c.fondo);
    if (pri) {
      st.setProperty('--on-b', textoSobre(pri));
      if (!c.primarioClaro) st.setProperty('--b2', hexDe(mezclaColor(pri, BL, 0.4)));
    }
    if (ace) st.setProperty('--on-g', textoSobreAcento(ace));
    if (fon) {
      var claro = luminancia(fon) > 0.5;
      if (!c.tarjeta) st.setProperty('--card', hexDe(mezclaColor(fon, claro ? BL : (pri || BL), claro ? 0.7 : 0.1)));
      if (!c.linea) st.setProperty('--line', hexDe(mezclaColor(fon, claro ? NG : BL, claro ? 0.14 : 0.17)));
      if (!c.texto) st.setProperty('--fg', claro ? '#0c1326' : '#eef2fc');
      if (!c.textoSuave) st.setProperty('--mut', claro ? '#4a5670' : '#a3afcf');
      if (claro && pri && !c.primarioClaro) st.setProperty('--b2', hexDe(mezclaColor(pri, NG, 0.15)));
      var meta = doc.querySelector('meta[name="theme-color"]') || doc.head.appendChild(h('meta', { name: 'theme-color' }));
      meta.setAttribute('content', c.fondo);
    }
  }

  /* ======================================================================
     2. Datos (localStorage con espacio de nombres por config.id)
     ====================================================================== */
  var memoria = {};
  function clave(k) { return 's360:' + (cfg.id || 'experiencia') + ':' + k; }
  function leer(k, def) {
    try {
      var v = win.localStorage.getItem(clave(k));
      if (v === null || v === undefined) return (k in memoria) ? memoria[k] : def;
      return JSON.parse(v);
    } catch (e) { return (k in memoria) ? memoria[k] : def; }
  }
  function escribir(k, v) {
    memoria[k] = v;
    try { win.localStorage.setItem(clave(k), JSON.stringify(v)); return true; }
    catch (e) { return false; }
  }
  function sello(o) {
    var d = new Date(), r = { id: uid(), fecha: d.toISOString(), dia: diaLocal(d), hora: horaLocal(d) }, k;
    for (k in (o || {})) if (!(k in r)) r[k] = o[k];
    return r;
  }
  function agregar(col, o) {
    var lista = leer(col, []);
    if (!Array.isArray(lista)) lista = [];
    var r = sello(o);
    lista.push(r);
    if (!escribir(col, lista)) S.toast('No se pudo guardar en este equipo. Exporta y libera espacio.', { tipo: 'bad', ms: 6000 });
    return r;
  }
  var INTERNOS = { id: 1, fecha: 1, dia: 1, hora: 1, acepta: 1 };

  function columnas(tipo, filas) {
    var cols = [{ k: 'dia', t: 'Fecha' }, { k: 'hora', t: 'Hora' }], vistos = { dia: 1, hora: 1 };
    if (tipo === 'leads') {
      (cfg.registro.campos || []).forEach(function (c) { cols.push({ k: c.id, t: c.etiqueta }); vistos[c.id] = 1; });
    }
    filas.forEach(function (f) {
      Object.keys(f).forEach(function (k) {
        if (vistos[k] || INTERNOS[k]) return;
        vistos[k] = 1;
        cols.push({ k: k, t: k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' ') });
      });
    });
    if (tipo === 'leads') cols.push({ k: 'acepta', t: 'Aviso de privacidad aceptado' });
    return cols;
  }
  function celda(v) {
    if (v === null || v === undefined) return '';
    if (v === true) return 'Sí';
    if (v === false) return 'No';
    if (typeof v === 'object') { try { return JSON.stringify(v); } catch (e) { return ''; } }
    return String(v);
  }
  function celdaCSV(v) {
    var s = celda(v);
    if (/^[=@]/.test(s) || /^[+\-](?![\d\s(])/.test(s)) s = "'" + s;   /* evita fórmulas al abrir en Excel */
    return /[",\r\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function tipoCol(t) { return (t === 'partidas' || t === 'plays') ? 'plays' : 'leads'; }

  S.data = {
    /** Guarda un registro de visitante. Devuelve el registro con id, fecha, dia y hora. */
    saveLead: function (o) {
      var r = agregar('leads', o);
      S.bus.emit('lead', { nombre: nombreCorto(r.nombre), empresa: r.empresa || '', dia: r.dia, hora: r.hora });
      return r;
    },
    /** Guarda una partida (puntos, resultado, premio…). */
    savePlay: function (o) {
      var r = agregar('plays', o);
      S.bus.emit('play', r);
      return r;
    },
    leads: function () { var l = leer('leads', []); return Array.isArray(l) ? l : []; },
    plays: function () { var l = leer('plays', []); return Array.isArray(l) ? l : []; },
    stats: function () {
      var hoy = diaLocal(), L = S.data.leads(), P = S.data.plays();
      function deHoy(a) { return a.filter(function (x) { return x.dia === hoy; }).length; }
      return { registros: L.length, registrosHoy: deHoy(L), partidas: P.length, partidasHoy: deHoy(P) };
    },
    /** CSV con BOM UTF-8 y saltos CRLF. tipo: 'registros' (defecto) | 'partidas'. */
    csv: function (tipo) {
      var t = tipoCol(tipo), filas = t === 'plays' ? S.data.plays() : S.data.leads();
      var cols = columnas(t, filas);
      var out = [cols.map(function (c) { return celdaCSV(c.t); }).join(',')];
      filas.forEach(function (f) { out.push(cols.map(function (c) { return celdaCSV(f[c.k]); }).join(',')); });
      return '﻿' + out.join('\r\n') + '\r\n';
    },
    /** Genera el CSV y lo descarga (salvo {descargar:false}). Devuelve el texto CSV. */
    exportCSV: function (tipo, op) {
      var texto = S.data.csv(tipo);
      if (op && op.descargar === false) return texto;
      seguro(function () {
        var nombre = (tipoCol(tipo) === 'plays' ? 'partidas' : 'registros') + '-' + cfg.id + '-' + diaLocal() + '.csv';
        var url = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
        var a = h('a', { href: url, download: nombre, style: 'display:none' });
        doc.body.appendChild(a); a.click();
        setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1500);
      });
      return texto;
    },
    /** Borra registros, partidas, tabla de mejores y el almacén propio del producto (get/set). Emite 's360:clear'. Pide confirmación salvo {confirmar:false}. → Promise<boolean> */
    clear: function (op) {
      function hacer() {
        ['leads', 'plays', 'lb'].forEach(function (k) {
          delete memoria[k];
          seguro(function () { win.localStorage.removeItem(clave(k)); });
        });
        /* También el almacén propio del producto (folios de canje, lista de participantes, partida en curso):
           ahí hay nombres y correos, así que "Borrar datos" no debe dejarlos en el equipo. */
        var pref = clave('x:');
        Object.keys(memoria).forEach(function (k) { if (k.indexOf('x:') === 0) delete memoria[k]; });
        seguro(function () {
          var ls = win.localStorage, quitar = [], i;
          for (i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && k.indexOf(pref) === 0) quitar.push(k); }
          quitar.forEach(function (k) { ls.removeItem(k); });
        });
        seguro(function () { doc.dispatchEvent(new CustomEvent('s360:clear')); });
        if (op && op.premios) S.prizes.reset();
        return true;
      }
      if (op && op.confirmar === false) return Promise.resolve(hacer());
      return S.modal.confirm('Se borrarán todos los registros, las partidas, la tabla de mejores y los folios de canje de este juego en este equipo. Exporta los archivos CSV antes de continuar.', {
        titulo: '¿Borrar todos los datos?', si: 'Sí, borrar', no: 'Cancelar', peligro: true
      }).then(function (ok) { return ok ? hacer() : false; });
    },
    /** Almacén libre del producto (mismo espacio de nombres). */
    get: function (k, def) { return leer('x:' + k, def); },
    set: function (k, v) { return escribir('x:' + k, v); }
  };

  function nombreCorto(n) {
    var p = String(n || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return 'Visitante';
    return p.length > 1 ? p[0] + ' ' + p[1].charAt(0).toUpperCase() + '.' : p[0];
  }

  /* ======================================================================
     3. Canal entre pestañas (segunda pantalla)
     ====================================================================== */
  S.bus = (function () {
    var oyentes = {}, canal = null, listo = false, yo = uid();
    function entregar(m) {
      if (!m || !m.t || m.de === yo) return;
      (oyentes[m.t] || []).concat(oyentes['*'] || []).forEach(function (fn) { seguro(function () { fn(m.d, m); }); });
    }
    function preparar() {
      if (listo) return;
      listo = true;
      if ('BroadcastChannel' in win) {
        seguro(function () {
          canal = new BroadcastChannel(clave('bus'));
          canal.onmessage = function (e) { entregar(e.data); };
        });
      }
      win.addEventListener('storage', function (e) {
        if (e.key !== clave('bus') || !e.newValue) return;
        seguro(function () { entregar(JSON.parse(e.newValue)); });
      });
    }
    return {
      /** Envía un evento a las demás pestañas del mismo equipo y config.id. */
      emit: function (tipo, datos) {
        preparar();
        var m = { t: tipo, d: datos === undefined ? null : datos, ts: Date.now(), de: yo, n: uid() };
        if (canal) seguro(function () { canal.postMessage(m); });
        else seguro(function () { win.localStorage.setItem(clave('bus'), JSON.stringify(m)); });
        return m;
      },
      /** Escucha un tipo ('play', 'lead', 'win', o '*'). Devuelve función para dejar de escuchar. */
      on: function (tipo, fn) {
        preparar();
        (oyentes[tipo] = oyentes[tipo] || []).push(fn);
        return function () { S.bus.off(tipo, fn); };
      },
      off: function (tipo, fn) { oyentes[tipo] = (oyentes[tipo] || []).filter(function (f) { return f !== fn; }); },
      _preparar: preparar
    };
  })();

  /* ======================================================================
     4. Pantallas
     ====================================================================== */
  S.screens = (function () {
    var actual = null, inicio = null, alMostrar = {}, alOcultar = {}, relojes = [];
    function todas() { return [].slice.call(doc.querySelectorAll('.s360-screen')); }
    function limpiarRelojes() {
      relojes.forEach(function (r) { r.i ? clearInterval(r.id) : clearTimeout(r.id); });
      relojes = [];
    }
    function correr(mapa, id, extra) { (mapa[id] || []).concat(mapa['*'] || []).forEach(function (fn) { seguro(function () { fn(id, extra); }); }); }
    var api = {
      /** Muestra la pantalla con ese id. Limpia los relojes de la pantalla anterior. */
      show: function (id, op) {
        op = op || {};
        var el = doc.getElementById(id);
        if (!el || !el.classList.contains('s360-screen')) { if (win.console) console.warn('[S360] No existe la pantalla "' + id + '"'); return false; }
        if (actual === id && !op.forzar) return true;
        var previa = actual;
        limpiarRelojes();
        if (previa) correr(alOcultar, previa, id);
        todas().forEach(function (s) {
          if (s === el) return;
          if (s.classList.contains('is-active')) {
            s.classList.remove('is-active'); s.classList.add('is-leaving');
            setTimeout(function () { s.classList.remove('is-leaving'); }, 700);
          }
          s.setAttribute('aria-hidden', 'true');
        });
        if (op.forzar && el.classList.contains('is-active')) { el.classList.remove('is-active'); void el.offsetWidth; }
        el.classList.remove('is-leaving');
        el.classList.add('is-active');
        el.removeAttribute('aria-hidden');
        actual = id;
        doc.body.setAttribute('data-s360-pantalla', id);
        if (previa && op.sonido !== false) S.sfx.play('whoosh');
        S.keyboard.hide();
        S.idle.reset();
        correr(alMostrar, id, previa);
        seguro(function () { doc.dispatchEvent(new CustomEvent('s360:screen', { detail: { id: id, desde: previa } })); });
        return true;
      },
      current: function () { return actual; },
      /** Id de la pantalla de inicio (atracción). */
      home: function () { return inicio; },
      goHome: function () { return inicio ? api.show(inicio) : false; },
      /** onShow('juego', fn) — o '*' para todas. fn(id, idAnterior). */
      onShow: function (id, fn) { (alMostrar[id] = alMostrar[id] || []).push(fn); return api; },
      onHide: function (id, fn) { (alOcultar[id] = alOcultar[id] || []).push(fn); return api; },
      /** setTimeout que se cancela solo al cambiar de pantalla. */
      after: function (ms, fn) {
        var r = { id: 0, i: false };
        r.id = setTimeout(function () { relojes = relojes.filter(function (x) { return x !== r; }); fn(); }, ms);
        relojes.push(r);
        return function () { clearTimeout(r.id); };
      },
      /** setInterval que se cancela solo al cambiar de pantalla. */
      every: function (ms, fn) {
        var r = { id: setInterval(fn, ms), i: true };
        relojes.push(r);
        return function () { clearInterval(r.id); };
      },
      _iniciar: function () {
        var ss = todas();
        if (!ss.length) return;
        var el = (cfg.pantallaInicio && doc.getElementById(cfg.pantallaInicio)) || doc.querySelector('.s360-screen.is-active') || ss[0];
        inicio = el.id || (el.id = 's360-inicio');
        ss.forEach(function (s) { s.classList.remove('is-active'); });
        actual = null;
        api.show(inicio, { sonido: false });
      }
    };
    return api;
  })();
  S.after = S.screens.after;
  S.every = S.screens.every;

  /* ======================================================================
     5. Capas: registro de capas abiertas, modal, avisos breves
     ====================================================================== */
  var capas = [];     /* cada una: { el, cerrar(valor) } */
  function abrirCapa(el, cerrar, tipo) {
    var c = { el: el, cerrar: cerrar, tipo: tipo || '' };
    capas.push(c);
    doc.body.appendChild(el);
    void el.offsetWidth;
    el.classList.add('is-open');
    S.idle.reset();
    return c;
  }
  function quitarCapa(c) {
    capas = capas.filter(function (x) { return x !== c; });
    c.el.classList.remove('is-open');
    setTimeout(function () { if (c.el.parentNode) c.el.parentNode.removeChild(c.el); }, 340);
  }
  function cerrarCapas() { capas.slice().reverse().forEach(function (c) { seguro(function () { c.cerrar(null); }); }); }
  function hayCapa(tipo) { return capas.some(function (c) { return !tipo || c.tipo === tipo; }); }

  S.modal = {
    /**
     * Abre un modal. op: { titulo, texto | html | nodo, botones:[{texto, valor, variante}], cerrar:true, ancho }
     * → Promise con el valor del botón tocado (null si se cierra).
     */
    open: function (op) {
      op = op || {};
      return new Promise(function (resolver) {
        var capa, hecho = false;
        function fin(v) { if (hecho) return; hecho = true; quitarCapa(capa); resolver(v === undefined ? null : v); }
        var cuerpo = h('div', { class: 's360-panel__body s360-scroll' });
        if (op.nodo) cuerpo.appendChild(op.nodo);
        else if (op.html) cuerpo.appendChild(h('div', { class: 's360-modal__text', html: op.html }));
        else cuerpo.appendChild(h('div', { class: 's360-modal__text', text: op.texto || '' }));
        var botones = (op.botones || [{ texto: 'Entendido', valor: true }]).map(function (b) {
          return h('button', {
            type: 'button', class: 's360-btn s360-btn--sm s360-btn--' + (b.variante || 'primario'), text: b.texto,
            onclick: function () { fin(b.valor); }
          });
        });
        var panel = h('div', { class: 's360-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': op.titulo || 'Aviso', style: op.ancho ? 'max-width:min(' + op.ancho + 'px,100%)' : null }, [
          h('div', { class: 's360-panel__head' }, [
            h('h2', { class: 's360-h3', text: op.titulo || '' }),
            op.cerrar === false ? null : h('button', { type: 'button', class: 's360-x', 'aria-label': 'Cerrar', html: S.icon('x'), onclick: function () { fin(null); } })
          ]),
          cuerpo,
          h('div', { class: 's360-panel__foot' }, botones)
        ]);
        var ov = h('div', { class: 's360-ov s360-ov--modal' }, panel);
        ov.addEventListener('click', function (e) { if (e.target === ov && op.cerrar !== false) fin(null); });
        capa = abrirCapa(ov, fin, 'modal');
      });
    },
    /** Pregunta de sí/no → Promise<boolean>. op: { titulo, si, no, peligro } */
    confirm: function (texto, op) {
      op = op || {};
      return S.modal.open({
        titulo: op.titulo || 'Confirma', texto: texto, cerrar: false, ancho: 620,
        botones: [
          { texto: op.no || 'Cancelar', valor: false, variante: 'fantasma' },
          { texto: op.si || 'Aceptar', valor: true, variante: op.peligro ? 'peligro' : 'primario' }
        ]
      }).then(function (v) { return v === true; });
    },
    /** Cierra todas las capas abiertas (modal, registro, admin). */
    closeAll: cerrarCapas
  };

  /** Aviso breve. op: { tipo:'info'|'ok'|'bad', ms } */
  S.toast = function (texto, op) {
    op = typeof op === 'string' ? { tipo: op } : (op || {});
    if (!doc.body) return;
    var cont = doc.querySelector('.s360-toasts') || doc.body.appendChild(h('div', { class: 's360-toasts', 'aria-live': 'polite' }));
    var ic = op.tipo === 'ok' ? 'check' : op.tipo === 'bad' ? 'alerta' : 'info';
    var t = h('div', { class: 's360-toast s360-toast--' + (op.tipo || 'info'), html: S.icon(ic) + '<span>' + esc(texto) + '</span>' });
    cont.appendChild(t);
    while (cont.children.length > 3) cont.removeChild(cont.firstChild);
    setTimeout(function () { t.classList.add('is-out'); setTimeout(function () { t.remove(); }, 320); }, op.ms || 2800);
  };

  /* ======================================================================
     6. Inactividad
     ====================================================================== */
  S.idle = (function () {
    var ultimo = Date.now(), oyentes = [], pausas = 0, aviso = null, reloj = null, limiteProp = null;
    function limite() {
      var l = limiteProp !== null ? limiteProp : Number(cfg.inactividad) || 0;
      return hayCapa('admin') ? Math.max(l, 180) : l;
    }
    function tAviso() { var a = Number(cfg.avisoInactividad); return isNaN(a) ? 10 : Math.max(0, a); }
    function enReposo() { return S.screens.current() === S.screens.home() && !capas.length; }
    function cerrarAviso() {
      if (!aviso) return;
      var a = aviso; aviso = null;
      a.el.classList.remove('is-open');
      setTimeout(function () { a.el.remove(); }, 320);
    }
    function abrirAviso() {
      var total = tAviso(), C = 2 * Math.PI * 46;
      var n = h('div', { class: 's360-idle__n s360-num', text: String(total) });
      var arco = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      arco.setAttribute('viewBox', '0 0 100 100');
      arco.innerHTML = '<circle class="t" cx="50" cy="50" r="46"/><circle class="p" cx="50" cy="50" r="46" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="0"/>';
      var panel = h('div', { class: 's360-panel s360-idle', role: 'alertdialog', 'aria-label': '¿Sigues ahí?' }, [
        h('div', { class: 's360-idle__ring' }, [arco, n]),
        h('h2', { class: 's360-h2', text: '¿Sigues ahí?' }),
        h('p', { class: 's360-text', text: 'La experiencia se reiniciará en unos segundos.' }),
        h('button', { type: 'button', class: 's360-btn', text: 'Sí, continuar' })
      ]);
      var el = h('div', { class: 's360-ov s360-ov--idle' }, panel);
      doc.body.appendChild(el); void el.offsetWidth; el.classList.add('is-open');
      aviso = { el: el, n: n, p: arco.querySelector('.p'), C: C, total: total, visto: total };
      S.sfx.play('tick');
    }
    function disparar() {
      cerrarAviso();
      S.keyboard.hide();
      cerrarCapas();
      oyentes.forEach(function (fn) { seguro(fn); });
      seguro(function () { doc.dispatchEvent(new CustomEvent('s360:idle')); });
      S.screens.goHome();
      ultimo = Date.now();
    }
    function tic() {
      var l = limite();
      if (!l || pausas > 0 || enReposo()) { ultimo = Date.now(); if (aviso) cerrarAviso(); return; }
      var t = (Date.now() - ultimo) / 1000;
      if (t < l) return;
      var resto = Math.ceil(tAviso() - (t - l));
      if (resto <= 0) return disparar();
      if (!aviso) abrirAviso();
      if (resto !== aviso.visto) {
        aviso.visto = resto;
        aviso.n.textContent = String(resto);
        if (resto <= 5) S.sfx.play('tick');
      }
      aviso.p.setAttribute('stroke-dashoffset', (aviso.C * (1 - (resto - 1) / aviso.total)).toFixed(2));
    }
    function actividad() { ultimo = Date.now(); if (aviso) cerrarAviso(); }
    return {
      /** Se llama cuando se agota el tiempo (antes de volver a la pantalla de inicio). */
      onTimeout: function (fn) { oyentes.push(fn); return function () { oyentes = oyentes.filter(function (f) { return f !== fn; }); }; },
      /** Reinicia la cuenta (el kit ya lo hace con cada toque o tecla). */
      reset: actividad,
      /** Pausa la cuenta, p. ej. durante un video. Llama a resume() al terminar. */
      pause: function () { pausas++; },
      resume: function () { pausas = Math.max(0, pausas - 1); ultimo = Date.now(); },
      /** Cambia el tiempo en segundos (0 lo desactiva; null vuelve al del config). */
      set: function (seg) { limiteProp = seg === null || seg === undefined ? null : Number(seg); ultimo = Date.now(); },
      _iniciar: function () {
        if (reloj) return;
        ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) {
          doc.addEventListener(ev, actividad, { capture: true, passive: true });
        });
        reloj = setInterval(tic, 250);
      }
    };
  })();

  /* ======================================================================
     7. Sonido (WebAudio sintetizado)
     ====================================================================== */
  S.sfx = (function () {
    var ctx = null, maestro = null, ruido = null, mudo = false, musicaQuiere = false, mus = null;
    function vol() { var v = cfg.sonido && cfg.sonido.volumen; return typeof v === 'number' ? Math.max(0, Math.min(1, v)) : 0.7; }
    function crear() {
      if (ctx) return ctx;
      var AC = win.AudioContext || win.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        var comp = ctx.createDynamicsCompressor();
        maestro = ctx.createGain();
        maestro.gain.value = mudo ? 0 : vol();
        maestro.connect(comp); comp.connect(ctx.destination);
        var n = ctx.sampleRate, buf = ctx.createBuffer(1, n, n), d = buf.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        ruido = buf;
      } catch (e) { ctx = null; }
      return ctx;
    }
    function nota(f, t, dur, tipo, g, f2, salida) {
      var o = ctx.createOscillator(), a = ctx.createGain();
      o.type = tipo || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      a.gain.setValueAtTime(0.0001, t);
      a.gain.exponentialRampToValueAtTime(g, t + Math.min(0.012, dur / 4));
      a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(a); a.connect(salida || maestro);
      o.start(t); o.stop(t + dur + 0.03);
    }
    function soplo(t, dur, f1, f2, g, q) {
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
      s.buffer = ruido; s.loop = true;
      f.type = 'bandpass'; f.Q.value = q || 1.2;
      f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + dur);
      a.gain.setValueAtTime(0.0001, t);
      a.gain.exponentialRampToValueAtTime(g, t + dur * 0.35);
      a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(a); a.connect(maestro);
      s.start(t); s.stop(t + dur + 0.05);
    }
    var VOZ = {
      tap: function (t, k) { nota(720 * k, t, 0.07, 'sine', 0.16, 430 * k); },
      ok: function (t, k) { nota(659 * k, t, 0.14, 'triangle', 0.2); nota(988 * k, t + 0.09, 0.26, 'triangle', 0.22); nota(1976 * k, t + 0.09, 0.2, 'sine', 0.05); },
      bad: function (t, k) { nota(196 * k, t, 0.3, 'sawtooth', 0.11, 110 * k); nota(147 * k, t + 0.02, 0.32, 'square', 0.05, 82 * k); },
      win: function (t, k) {
        [523, 659, 784, 1047, 1319].forEach(function (f, i) { nota(f * k, t + i * 0.085, 0.34, 'triangle', 0.19); nota(f * 2 * k, t + i * 0.085, 0.22, 'sine', 0.045); });
        nota(1047 * k, t + 0.46, 0.9, 'triangle', 0.16); nota(1568 * k, t + 0.46, 0.9, 'sine', 0.09); nota(784 * k, t + 0.46, 0.9, 'sine', 0.09);
        soplo(t + 0.4, 0.7, 5200, 9000, 0.05, 0.8);
      },
      tick: function (t, k) { nota(1150 * k, t, 0.035, 'square', 0.07); nota(2300 * k, t, 0.02, 'sine', 0.05); },
      spin: function (t, k) { soplo(t, 0.75, 300 * k, 2600 * k, 0.16, 1.6); nota(140 * k, t, 0.7, 'sawtooth', 0.05, 520 * k); },
      whoosh: function (t, k) { soplo(t, 0.34, 1900 * k, 380 * k, 0.11, 0.9); },
      coin: function (t, k) { nota(988 * k, t, 0.08, 'square', 0.1); nota(1319 * k, t + 0.07, 0.36, 'square', 0.1); nota(2637 * k, t + 0.07, 0.25, 'sine', 0.04); }
    };

    /* Música ambiente generativa: acordes lentos y notas sueltas con eco */
    var ACORDES = [[57, 64, 67, 72], [53, 60, 65, 69], [48, 55, 64, 67], [55, 62, 67, 71]];
    function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    function pasoMusica() {
      if (!mus || !ctx) return;
      var t = ctx.currentTime + 0.05, ac = ACORDES[mus.i++ % ACORDES.length], D = 7;
      ac.concat([ac[0] - 12]).forEach(function (m, i) {
        var o = ctx.createOscillator(), a = ctx.createGain();
        o.type = i === 4 ? 'triangle' : 'sine';
        o.frequency.value = hz(m); o.detune.value = (Math.random() - 0.5) * 9;
        a.gain.setValueAtTime(0.0001, t);
        a.gain.linearRampToValueAtTime(i === 4 ? 0.075 : 0.05, t + 2.6);
        a.gain.linearRampToValueAtTime(0.0001, t + D + 2.4);
        o.connect(a); a.connect(mus.filtro);
        o.start(t); o.stop(t + D + 2.6);
      });
      for (var j = 0; j < 3; j++) {
        if (Math.random() < 0.3) continue;
        nota(hz(ac[Math.floor(Math.random() * ac.length)] + 12 * (1 + Math.round(Math.random()))), t + 0.6 + Math.random() * (D - 2), 1.6, 'triangle', 0.035, null, mus.eco);
      }
      mus.reloj = setTimeout(pasoMusica, D * 1000);
    }
    function arrancarMusica() {
      if (mus || !ctx || !musicaQuiere) return;
      var sal = ctx.createGain(), filtro = ctx.createBiquadFilter(), eco = ctx.createDelay(1), re = ctx.createGain();
      sal.gain.setValueAtTime(0.0001, ctx.currentTime);
      sal.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 3);
      filtro.type = 'lowpass'; filtro.frequency.value = 1500; filtro.Q.value = 0.4;
      eco.delayTime.value = 0.42; re.gain.value = 0.38;
      eco.connect(re); re.connect(eco); eco.connect(filtro);
      filtro.connect(sal); sal.connect(maestro);
      mus = { sal: sal, filtro: filtro, eco: eco, i: 0, reloj: null };
      pasoMusica();
    }
    function pararMusica() {
      if (!mus) return;
      var m = mus; mus = null;
      clearTimeout(m.reloj);
      seguro(function () {
        m.sal.gain.cancelScheduledValues(ctx.currentTime);
        m.sal.gain.setValueAtTime(m.sal.gain.value, ctx.currentTime);
        m.sal.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      });
      setTimeout(function () { seguro(function () { m.sal.disconnect(); }); }, 1500);
    }
    var api = {
      /** Reproduce un efecto. op: { tono: 1.2 (multiplicador de altura), retraso: seg } */
      play: function (nombre, op) {
        if (mudo || !ctx || ctx.state !== 'running' || !VOZ[nombre]) return;
        if (cfg.sonido && cfg.sonido.efectos === false) return;
        op = op || {};
        seguro(function () { VOZ[nombre](ctx.currentTime + (op.retraso || 0) + 0.005, op.tono || 1); });
      },
      /** Enciende o apaga la música ambiente. La preferencia se recuerda en este equipo. */
      music: function (on) {
        musicaQuiere = !!on;
        escribir('musica', musicaQuiere);
        if (musicaQuiere) arrancarMusica(); else pararMusica();
        return musicaQuiere;
      },
      musicOn: function () { return musicaQuiere; },
      /** Silencia o activa todo el sonido (persistente). Sin argumento, alterna. */
      mute: function (on) {
        mudo = on === undefined ? !mudo : !!on;
        escribir('mudo', mudo);
        if (maestro) seguro(function () { maestro.gain.setTargetAtTime(mudo ? 0 : vol(), ctx.currentTime, 0.03); });
        return mudo;
      },
      muted: function () { return mudo; },
      /** Lo llama el kit en el primer toque. */
      unlock: function (e) {
        /* En pantallas touch el navegador solo da permiso de audio al LEVANTAR el dedo (touchend/pointerup):
           crearlo en pointerdown dejaba una advertencia en la consola en el primer toque. */
        if (e && e.type === 'pointerdown' && e.pointerType && e.pointerType !== 'mouse') return;
        if (!crear()) return;
        if (ctx.state === 'suspended') seguro(function () { var p = ctx.resume(); if (p && p.then) p.then(arrancarMusica, function () {}); });
        if (ctx.state === 'running') arrancarMusica();
      },
      _iniciar: function () {
        mudo = leer('mudo', false) === true;
        var m = leer('musica', null);
        musicaQuiere = m === null ? !!(cfg.sonido && cfg.sonido.musica) : !!m;
        ['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach(function (ev) { doc.addEventListener(ev, api.unlock, { capture: true, passive: true }); });
        doc.addEventListener('visibilitychange', function () {
          if (!ctx) return;
          seguro(function () { var p = doc.hidden ? ctx.suspend() : ctx.resume(); if (p && p.catch) p.catch(function () {}); });
        });
        /* Sonido de toque automático en botones */
        doc.addEventListener('pointerdown', function (e) {
          if (cfg.sonido && cfg.sonido.toqueAutomatico === false) return;
          var b = e.target && e.target.closest && e.target.closest('.s360-btn, .s360-card--tocable, [data-s360-tap]');
          if (b && !b.hasAttribute('data-s360-mudo')) api.play('tap');
        }, { passive: true });
      }
    };
    return api;
  })();

  /* ======================================================================
     8. Efectos visuales
     ====================================================================== */
  S.fx = (function () {
    var lienzo = null, g = null, piezas = [], cuadro = 0, fin = 0;
    function variable(n, def) { var v = getComputedStyle(doc.documentElement).getPropertyValue(n).trim(); return v || def; }
    function medir() {
      var r = Math.min(win.devicePixelRatio || 1, 2);
      lienzo.width = Math.round(win.innerWidth * r); lienzo.height = Math.round(win.innerHeight * r);
      g.setTransform(r, 0, 0, r, 0, 0);
    }
    function pintar(ahora) {
      var W = win.innerWidth, H = win.innerHeight, vivas = 0;
      g.clearRect(0, 0, W, H);
      for (var i = 0; i < piezas.length; i++) {
        var p = piezas[i];
        p.vy += p.gr; p.vx *= 0.985; p.vy *= 0.992;
        p.x += p.vx + Math.sin(p.fase += 0.08) * 0.9; p.y += p.vy; p.rot += p.vr;
        var a = ahora > fin - 700 ? Math.max(0, (fin - ahora) / 700) : 1;
        if (p.y < H + 30 && a > 0) vivas++; else continue;
        g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.fase * 1.3));
        g.fillStyle = p.c;
        if (p.red) { g.beginPath(); g.arc(0, 0, p.s / 2, 0, 6.2832); g.fill(); }
        else g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.62);
        g.restore();
      }
      if (vivas && ahora < fin) cuadro = requestAnimationFrame(pintar);
      else { cancelAnimationFrame(cuadro); cuadro = 0; piezas = []; if (lienzo) { lienzo.remove(); lienzo = null; } }
    }
    return {
      /** Lluvia de confeti. op: { cantidad, duracion (ms), colores:[], origen:{x,y} de 0 a 1 } */
      confetti: function (op) {
        op = op || {};
        if (reducido() || !doc.body) return;
        if (!lienzo) {
          lienzo = h('canvas', { class: 's360-confetti', 'aria-hidden': 'true' });
          doc.body.appendChild(lienzo); g = lienzo.getContext('2d');
        }
        medir();
        var W = win.innerWidth, H = win.innerHeight, esc2 = Math.max(0.7, Math.min(W, H) / 900);
        var colores = op.colores || [variable('--b', '#4f7dff'), variable('--b2', '#8fb0ff'), variable('--g', '#c9a45a'), '#ffffff', variable('--b', '#4f7dff')];
        var n = Math.min(op.cantidad || 150, 400), o = op.origen;
        for (var i = 0; i < n; i++) {
          var ang, vel, x, y;
          if (o) { ang = Math.random() * 6.2832; vel = (4 + Math.random() * 13) * esc2; x = o.x * W; y = o.y * H; }
          else {
            var izq = i % 2 === 0;
            ang = (izq ? -Math.PI / 3 : -2 * Math.PI / 3) + (Math.random() - 0.5) * 0.9;
            vel = (12 + Math.random() * 20) * esc2; x = izq ? -10 : W + 10; y = H * (0.55 + Math.random() * 0.25);
          }
          piezas.push({
            x: x, y: y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - (o ? 4 * esc2 : 0), gr: 0.26 * esc2,
            s: (7 + Math.random() * 9) * esc2, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
            fase: Math.random() * 6.28, c: colores[i % colores.length], red: Math.random() < 0.22
          });
        }
        fin = performance.now() + (op.duracion || 3600);
        if (!cuadro) cuadro = requestAnimationFrame(pintar);
      },
      /** Sacude un elemento (error). */
      shake: function (el) {
        if (!el) return;
        el.classList.remove('s360-shake'); void el.offsetWidth; el.classList.add('s360-shake');
        setTimeout(function () { el.classList.remove('s360-shake'); }, 560);
      },
      /** Aparece con rebote. */
      pop: function (el) {
        if (!el) return;
        el.classList.remove('s360-pop'); void el.offsetWidth; el.classList.add('s360-pop');
        setTimeout(function () { el.classList.remove('s360-pop'); }, 560);
      },
      /** Cuenta animada hasta n. op: { desde, duracion, prefijo, sufijo, decimales, sonido } → Promise */
      countUp: function (el, n, op) {
        op = op || {};
        n = Number(n) || 0;
        var desde = Number(op.desde) || 0, dur = reducido() ? 0 : (op.duracion === undefined ? 1300 : op.duracion);
        var pre = op.prefijo || '', suf = op.sufijo || '', dec = op.decimales || 0, t0 = performance.now(), ultimoTic = 0;
        if (el._s360cu) cancelAnimationFrame(el._s360cu);
        return new Promise(function (ok) {
          function paso(ahora) {
            var k = dur ? Math.min(1, (ahora - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
            el.textContent = pre + fmt(desde + (n - desde) * e, dec) + suf;
            if (op.sonido !== false && k < 1 && ahora - ultimoTic > 70) { ultimoTic = ahora; S.sfx.play('tick', { tono: 0.8 + e * 0.6 }); }
            if (k < 1 && el.isConnected) el._s360cu = requestAnimationFrame(paso);
            else { el._s360cu = 0; el.textContent = pre + fmt(n, dec) + suf; ok(n); }
          }
          el._s360cu = requestAnimationFrame(paso);
        });
      }
    };
  })();

  /* ======================================================================
     9. Tabla de mejores del día
     ====================================================================== */
  S.leaderboard = (function () {
    function estado() {
      var e = leer('lb', null), hoy = diaLocal();
      if (!e || e.dia !== hoy || !Array.isArray(e.items)) e = { dia: hoy, items: [] };
      return e;
    }
    function ordenar(items) {
      var asc = cfg.mejores && cfg.mejores.orden === 'asc';
      return items.slice().sort(function (a, b) { return (asc ? a.puntos - b.puntos : b.puntos - a.puntos) || (a.t - b.t); });
    }
    var api = {
      /** Agrega un puntaje del día. Devuelve { id, nombre, puntos, posicion }. */
      add: function (nombre, puntos, extra) {
        var e = estado(), corto = !cfg.mejores || cfg.mejores.nombreCorto !== false;
        var it = { id: uid(), nombre: corto ? nombreCorto(nombre) : (String(nombre || '').trim() || 'Visitante'), puntos: Number(puntos) || 0, t: Date.now() };
        if (extra) it.extra = extra;
        e.items.push(it);
        e.items = ordenar(e.items).slice(0, (cfg.mejores && cfg.mejores.max) || 100);
        escribir('lb', e);
        var pos = e.items.map(function (x) { return x.id; }).indexOf(it.id) + 1;
        var res = { id: it.id, nombre: it.nombre, puntos: it.puntos, posicion: pos };
        var aviso = { id: res.id, nombre: res.nombre, puntos: res.puntos, posicion: pos, top: api.top(10) };
        S.bus.emit('score', aviso);     /* la lista viaja en el evento: otra pestaña puede tardar en ver localStorage */
        return res;
      },
      /** Los n mejores de hoy: [{ id, nombre, puntos, posicion }]. */
      top: function (n) {
        return ordenar(estado().items).slice(0, n || 10).map(function (x, i) { return { id: x.id, nombre: x.nombre, puntos: x.puntos, posicion: i + 1, extra: x.extra }; });
      },
      /** Pinta la tabla dentro de el. op: { n:5, resaltar: id, vacio: 'texto', sufijo, lista: [...] (p. ej. la que llega por S360.bus) } */
      render: function (el, op) {
        if (!el) return;
        op = op || {};
        var lista = Array.isArray(op.lista) ? op.lista.slice(0, op.n || 5) : api.top(op.n || 5), suf = op.sufijo !== undefined ? op.sufijo : ((cfg.mejores && cfg.mejores.sufijo) || '');
        el.innerHTML = '';
        if (!lista.length) { el.appendChild(h('div', { class: 's360-lb__empty', text: op.vacio || 'Todavía no hay puntajes hoy. Sé la primera persona en aparecer aquí.' })); return; }
        var ol = h('ol', { class: 's360-lb' });
        lista.forEach(function (x, i) {
          ol.appendChild(h('li', { class: 's360-lb__row' + (op.resaltar && op.resaltar === x.id ? ' is-me' : ''), style: '--i:' + i }, [
            h('span', { class: 's360-lb__pos', text: String(x.posicion) }),
            h('span', { class: 's360-lb__name', text: x.nombre }),
            h('span', { class: 's360-lb__pts', html: esc(fmt(x.puntos)) + (suf ? '<small>' + esc(suf) + '</small>' : '') })
          ]));
        });
        el.appendChild(ol);
      },
      clear: function () { escribir('lb', { dia: diaLocal(), items: [] }); }
    };
    return api;
  })();

  /* ======================================================================
     10. Premios (inventario con existencias y pesos)
     ====================================================================== */
  S.prizes = (function () {
    function base() { return Array.isArray(cfg.premios) ? cfg.premios : []; }
    function ilimitado(p) { return p.existencias === null || p.existencias === undefined || p.existencias === Infinity; }
    function estado() {
      var e = leer('premios', {}), cambio = false;
      if (!esObj(e)) { e = {}; cambio = true; }
      base().forEach(function (p) {
        if (!e[p.id]) { e[p.id] = { ex: ilimitado(p) ? null : Math.max(0, Number(p.existencias) || 0), dados: 0 }; cambio = true; }
      });
      if (cambio) escribir('premios', e);
      return e;
    }
    function vista(p, e) {
      var o = {}, k;
      for (k in p) o[k] = p[k];
      o.existencias = e[p.id].ex; o.entregados = e[p.id].dados;
      o.ilimitado = e[p.id].ex === null;
      o.agotado = e[p.id].ex !== null && e[p.id].ex <= 0;
      return o;
    }
    var api = {
      /** Todos los premios con existencias actuales: [{ id, nombre, peso, existencias, entregados, agotado, ilimitado }] */
      list: function () { var e = estado(); return base().map(function (p) { return vista(p, e); }); },
      /** Solo los que todavía se pueden entregar. */
      available: function () { return api.list().filter(function (p) { return !p.agotado && (Number(p.peso) > 0 || p.peso === undefined); }); },
      get: function (id) { return api.list().filter(function (p) { return p.id === id; })[0] || null; },
      /**
       * Sortea un premio según los pesos. Nunca entrega agotados. Descuenta existencias
       * salvo {descontar:false}. Devuelve el premio o null si no queda ninguno.
       */
      draw: function (op) {
        op = op || {};
        var disp = api.available();
        if (typeof op.filtro === 'function') disp = disp.filter(op.filtro);
        if (!disp.length) return null;
        var total = disp.reduce(function (s, p) { return s + (p.peso === undefined ? 1 : Number(p.peso)); }, 0);
        var r = Math.random() * total, elegido = disp[disp.length - 1];
        for (var i = 0; i < disp.length; i++) { r -= (disp[i].peso === undefined ? 1 : Number(disp[i].peso)); if (r < 0) { elegido = disp[i]; break; } }
        if (op.descontar === false) return elegido;
        return api.give(elegido.id);
      },
      /** Descuenta una pieza de ese premio. Devuelve el premio actualizado o null si está agotado. */
      give: function (id) {
        var e = estado();
        if (!e[id] || (e[id].ex !== null && e[id].ex <= 0)) return null;
        if (e[id].ex !== null) e[id].ex--;
        e[id].dados++;
        escribir('premios', e);
        var p = api.get(id);
        if (p && p.esPremio !== false) S.bus.emit('win', { id: p.id, nombre: p.nombre, existencias: p.existencias });
        return p;
      },
      /** Fija las existencias de un premio (null = ilimitado). */
      setStock: function (id, n) {
        var e = estado();
        if (!e[id]) return null;
        e[id].ex = n === null ? null : Math.max(0, Math.round(Number(n) || 0));
        escribir('premios', e);
        return api.get(id);
      },
      /** Vuelve a las existencias del config y pone en cero los entregados. */
      reset: function () { delete memoria.premios; seguro(function () { win.localStorage.removeItem(clave('premios')); }); return api.list(); }
    };
    return api;
  })();

  /* ======================================================================
     11. Marca y pie
     ====================================================================== */
  S.brand = {
    /** Pinta el logo (config.marca.logo) o el wordmark con el nombre. op: { alto: px | '6vmin', simbolo } */
    mount: function (el, op) {
      if (typeof el === 'string') el = doc.querySelector(el);
      if (!el) return null;
      op = op || {};
      var m = cfg.marca || {}, nombre = m.nombre || 'TU MARCA';
      el.innerHTML = '';
      el.classList.add('s360-brand');
      if (op.alto) el.style.setProperty('--brand-h', typeof op.alto === 'number' ? op.alto + 'px' : op.alto);
      function palabra() {
        el.innerHTML = '';
        var conSimbolo = op.simbolo !== undefined ? op.simbolo : m.simbolo !== false;
        el.appendChild(h('span', { class: 's360-brand__word' }, [conSimbolo ? h('i', { class: 's360-brand__mark', 'aria-hidden': 'true' }) : null, nombre]));
      }
      if (m.logo) {
        var img = h('img', { class: 's360-brand__img', alt: nombre, draggable: 'false' });
        img.onerror = palabra;
        img.src = m.logo;
        el.appendChild(img);
      } else palabra();
      return el;
    },
    name: function () { return (cfg.marca && cfg.marca.nombre) || 'TU MARCA'; }
  };
  function montarPie() {
    var viejo = doc.querySelector('.s360-foot');
    if (viejo) viejo.remove();
    if (!cfg.pie) return;
    doc.body.appendChild(h('div', { class: 's360-foot', text: String(cfg.pie) }));
  }

  /* ======================================================================
     12. Teclado en pantalla
     ====================================================================== */
  S.keyboard = (function () {
    var el = null, filas = null, sug = null, destino = null, abierto = false;
    var capa = 'letras', mayus = 0 /* 0 no, 1 una vez, 2 fijo */, acento = false, fisico = false, modo = null, repetir = null;
    var ACENTOS = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
    var LETRAS = [
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ñ'],
      ['{mayus}', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '{acento}', '{borrar}'],
      ['{simbolos}', '@', '{espacio}', '.', '{punto-com}', '{sig}']
    ];
    var SIMBOLOS = [
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      ['-', '_', '.', ',', ':', ';', '!', '¡', '?', '¿'],
      ['&', '/', '(', ')', "'", '"', '#', '+', '*', '='],
      ['{letras}', '%', '$', '°', '@', 'ü', 'Ü', '{borrar}'],
      ['{letras}', '@', '{espacio}', '.', '{punto-com}', '{sig}']
    ];
    var NUM = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['+', '0', '{borrar}'], ['{sig}']];

    function tactil() { return (navigator.maxTouchPoints || 0) > 0 || !!(win.matchMedia && win.matchMedia('(pointer: coarse)').matches); }
    /** ¿Debe usarse el teclado en pantalla ahora mismo? */
    function activo() {
      var m = modo !== null ? modo : cfg.teclado;
      if (m === false) return false;
      if (m === true) return true;
      if (fisico) return false;
      var w = win.innerWidth, a = win.innerHeight;
      return tactil() && Math.min(w, a) >= 600 && Math.max(w, a) >= 900;
    }
    function tipoDe(inp) { return (inp && inp.getAttribute('data-s360-kb')) || 'texto'; }
    function esCampo(n) { return !!(n && n.matches && n.matches('input[data-s360-kb], textarea[data-s360-kb]')); }
    function modoNativo(t) { return t === 'correo' ? 'email' : t === 'telefono' ? 'tel' : t === 'numero' ? 'numeric' : 'text'; }
    function prepararCampo(inp) { inp.setAttribute('inputmode', activo() ? 'none' : modoNativo(tipoDe(inp))); }

    function construir() {
      if (el) return;
      sug = h('div', { class: 's360-kb__sug' });
      filas = h('div', { class: 's360-kb__filas', style: 'display:flex;flex-direction:column;gap:var(--kgap)' });
      el = h('div', { class: 's360-kb', role: 'group', 'aria-label': 'Teclado en pantalla' }, h('div', { class: 's360-kb__in' }, [sug, filas]));
      doc.body.appendChild(el);
      el.addEventListener('mousedown', function (e) { e.preventDefault(); });
      el.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
      el.addEventListener('pointerdown', alTocar);
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { el.addEventListener(ev, soltar); });
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    function tecla(k) {
      var a = { class: 's360-key', 'data-k': k }, hijo = k;
      if (k === '{borrar}') { a.class += ' s360-key--fn'; a.html = S.icon('borrar'); a['aria-label'] = 'Borrar'; hijo = null; }
      else if (k === '{mayus}') { a.class += ' s360-key--fn' + (mayus ? ' is-on' : '') + (mayus === 2 ? ' is-lock' : ''); a.html = S.icon('mayus'); a['aria-label'] = 'Mayúsculas'; hijo = null; }
      else if (k === '{acento}') { a.class += ' s360-key--fn' + (acento ? ' is-on' : ''); a['aria-label'] = 'Acento'; hijo = '´'; }
      else if (k === '{simbolos}') { a.class += ' s360-key--fn'; hijo = '#+='; }
      else if (k === '{letras}') { a.class += ' s360-key--fn'; hijo = 'ABC'; }
      else if (k === '{espacio}') { a.class += ' s360-key--space'; hijo = 'Espacio'; }
      else if (k === '{punto-com}') { a.class += ' s360-key--fn'; hijo = '.com'; }
      else if (k === '{sig}') { a.class += ' s360-key--go'; hijo = siguienteCampo() ? 'Siguiente' : 'Listo'; }
      else if (capa === 'letras' && mayus && k.length === 1) hijo = k.toUpperCase();
      return h('div', a, hijo);
    }
    function pintar() {
      if (!el) return;
      var t = tipoDe(destino), num = t === 'telefono' || t === 'numero';
      var plano = num ? NUM : (capa === 'simbolos' ? SIMBOLOS : LETRAS);
      el.classList.toggle('s360-kb--num', num);
      filas.innerHTML = '';
      plano.forEach(function (f) { filas.appendChild(h('div', { class: 's360-kb__row' }, f.map(tecla))); });
      sug.innerHTML = '';
      if (t === 'correo') {
        var lista = (cfg.registro && cfg.registro.dominios) || [];
        var caben = Math.max(3, Math.floor(Math.min(win.innerWidth, 1180) / 175));
        lista.slice(0, caben).forEach(function (d) { sug.appendChild(h('div', { class: 's360-key s360-key--sug', 'data-sug': d }, d)); });
      }
      medir();
    }
    function medir() {
      if (!el) return;
      var alto = abierto ? el.offsetHeight : 0;
      doc.documentElement.style.setProperty('--s360-kb-h', alto + 'px');
    }
    function campos() {
      if (!destino) return [];
      var raiz = destino.closest('form, .s360-panel, .s360-screen') || doc;
      return [].slice.call(raiz.querySelectorAll('input[data-s360-kb], textarea[data-s360-kb]')).filter(function (i) { return !i.disabled && i.offsetParent !== null; });
    }
    function siguienteCampo() { var c = campos(), i = c.indexOf(destino); return i >= 0 && i < c.length - 1 ? c[i + 1] : null; }

    function insertar(txt) {
      var d = destino; if (!d) return;
      var max = Number(d.getAttribute('maxlength')) || 0;
      var a = d.selectionStart === null ? d.value.length : d.selectionStart, b = d.selectionEnd === null ? d.value.length : d.selectionEnd;
      if (max && d.value.length - (b - a) + txt.length > max) return;
      d.value = d.value.slice(0, a) + txt + d.value.slice(b);
      seguro(function () { d.setSelectionRange(a + txt.length, a + txt.length); });
      avisar(d);
    }
    function borrar() {
      var d = destino; if (!d) return;
      var a = d.selectionStart === null ? d.value.length : d.selectionStart, b = d.selectionEnd === null ? d.value.length : d.selectionEnd;
      if (a === b) { if (a === 0) return; a--; }
      d.value = d.value.slice(0, a) + d.value.slice(b);
      seguro(function () { d.setSelectionRange(a, a); });
      avisar(d);
    }
    function avisar(d) {
      d.dispatchEvent(new Event('input', { bubbles: true }));
      seguro(function () { d.scrollLeft = d.scrollWidth; });
    }
    function autoMayus() {
      var d = destino; if (!d || mayus === 2) return;
      var regla = d.getAttribute('data-s360-mayus') || (tipoDe(d) === 'texto' ? 'frase' : 'no');
      var antes = d.value.slice(0, d.selectionStart === null ? d.value.length : d.selectionStart);
      var quiere = regla === 'palabras' ? (antes === '' || /\s$/.test(antes)) : regla === 'frase' ? antes === '' : regla === 'todo';
      var nuevo = quiere ? 1 : 0;
      if (nuevo !== mayus) { mayus = nuevo; pintar(); }
    }
    function accion(k, nodoSug) {
      if (!destino) return;
      if (nodoSug) {
        var s = nodoSug, v = destino.value;
        if (s.charAt(0) === '@' && v.indexOf('@') >= 0) { destino.value = v.slice(0, v.indexOf('@')) + s; seguro(function () { destino.setSelectionRange(destino.value.length, destino.value.length); }); avisar(destino); }
        else insertar(s);
        return;
      }
      switch (k) {
        case '{borrar}': borrar(); autoMayus(); return;
        case '{mayus}': mayus = mayus === 0 ? 1 : mayus === 1 ? 2 : 0; pintar(); return;
        case '{acento}': acento = !acento; pintar(); return;
        case '{simbolos}': capa = 'simbolos'; pintar(); return;
        case '{letras}': capa = 'letras'; pintar(); return;
        case '{espacio}': insertar(' '); autoMayus(); return;
        case '{punto-com}': insertar('.com'); return;
        case '{sig}':
          var sig = siguienteCampo();
          if (sig) { prepararCampo(sig); sig.focus(); } else { api.hide(); seguro(function () { destino && destino.blur(); }); }
          return;
      }
      var c = k;
      if (capa === 'letras' && mayus) c = c.toUpperCase();
      if (acento) { if (ACENTOS[c]) c = ACENTOS[c]; acento = false; if (mayus !== 1) pintar(); }
      insertar(c);
      if (mayus === 1) { mayus = 0; pintar(); }
      autoMayus();
    }
    function alTocar(e) {
      var n = e.target.closest ? e.target.closest('.s360-key') : null;
      if (!n) return;
      e.preventDefault();
      n.classList.add('is-pressed');
      setTimeout(function () { n.classList.remove('is-pressed'); }, 130);
      S.sfx.play('tick', { tono: 0.75 });
      var k = n.getAttribute('data-k'), s = n.getAttribute('data-sug');
      accion(k, s);
      if (destino && doc.activeElement !== destino && abierto) seguro(function () { destino.focus({ preventScroll: true }); });
      soltar();
      if (k === '{borrar}') {
        repetir = setTimeout(function () { repetir = setInterval(function () { borrar(); }, 55); }, 420);
      }
    }
    function soltar() { if (repetir) { clearTimeout(repetir); clearInterval(repetir); repetir = null; autoMayus(); } }

    var api = {
      /** Muestra el teclado para ese campo (lo hace solo al enfocar un campo con data-s360-kb). */
      show: function (inp) {
        if (!inp || !activo()) return false;
        construir();
        var cambio = destino !== inp;
        destino = inp;
        if (cambio) { capa = 'letras'; acento = false; mayus = 0; }
        abierto = true;
        pintar();
        el.classList.add('is-open');
        doc.body.classList.add('s360-kb-open');
        medir(); autoMayus();
        setTimeout(function () {
          medir();
          if (destino === inp && abierto) seguro(function () { (inp.closest('.s360-field') || inp).scrollIntoView({ block: 'center', behavior: reducido() ? 'auto' : 'smooth' }); });
        }, 360);
        seguro(function () { doc.dispatchEvent(new CustomEvent('s360:keyboard', { detail: { abierto: true } })); });
        return true;
      },
      hide: function () {
        soltar();
        if (!abierto) return;
        abierto = false;
        if (el) el.classList.remove('is-open');
        doc.body.classList.remove('s360-kb-open');
        doc.documentElement.style.setProperty('--s360-kb-h', '0px');
        seguro(function () { doc.dispatchEvent(new CustomEvent('s360:keyboard', { detail: { abierto: false } })); });
      },
      /** Conecta un campo al teclado. tipo: 'texto' | 'correo' | 'telefono' | 'numero'. op: { mayus:'frase'|'palabras'|'todo'|'no' } */
      attach: function (inp, tipo, op) {
        if (!inp) return inp;
        inp.setAttribute('data-s360-kb', tipo || inp.getAttribute('data-s360-kb') || 'texto');
        if (op && op.mayus) inp.setAttribute('data-s360-mayus', op.mayus);
        inp.setAttribute('autocomplete', 'off'); inp.setAttribute('autocorrect', 'off'); inp.setAttribute('spellcheck', 'false');
        prepararCampo(inp);
        return inp;
      },
      /** true si en este equipo se usa el teclado en pantalla. */
      enabled: activo,
      isOpen: function () { return abierto; },
      /** Fuerza el modo: true (siempre), false (nunca), 'auto' (decide el kit). */
      mode: function (m) { modo = m === 'auto' ? null : m; if (!activo()) api.hide(); return activo(); },
      _iniciar: function () {
        doc.addEventListener('pointerdown', function (e) {
          if (e.pointerType === 'touch') fisico = false;
          var t = e.target;
          if (el && el.contains(t)) return;
          if (esCampo(t)) {
            prepararCampo(t);
            if (doc.activeElement === t) api.show(t);
          } else if (abierto) api.hide();
        }, true);
        doc.addEventListener('focusin', function (e) { if (esCampo(e.target)) { prepararCampo(e.target); api.show(e.target); } });
        /* Teclado físico detectado: se oculta el de pantalla hasta el siguiente toque táctil */
        doc.addEventListener('keydown', function (e) {
          if (!e.isTrusted || !abierto) return;
          if (e.key && (e.key.length === 1 || e.key === 'Backspace')) {
            fisico = true;
            if ((modo !== null ? modo : cfg.teclado) !== true) api.hide();
          }
        }, true);
        win.addEventListener('resize', function () { if (abierto) { if (!activo()) api.hide(); else pintar(); } });
      }
    };
    return api;
  })();

  /* ======================================================================
     13. Registro de visitantes
     ====================================================================== */
  S.lead = (function () {
    var enCurso = null;
    var RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    function validar(c, v) {
      v = String(v || '').trim();
      if (!v) return c.requerido ? 'Este dato es necesario.' : '';
      if (c.tipo === 'correo' && !RE_CORREO.test(v)) return 'Revisa el correo, parece incompleto.';
      if (c.tipo === 'telefono') { var d = v.replace(/\D/g, ''); if (d.length < 10 || d.length > 15) return 'Escribe los 10 dígitos de tu teléfono.'; }
      if (c.tipo === 'texto' && c.requerido && v.length < 2) return 'Escribe al menos 2 letras.';
      if (c.min && v.length < c.min) return 'Es demasiado corto.';
      return '';
    }
    function textoAviso() {
      var a = cfg.registro.aviso || {};
      return String(a.texto || AVISO_DEFECTO).replace(/\{marca\}/g, S.brand.name()).replace(/\{contacto\}/g, a.contacto || 'el correo de contacto del responsable');
    }
    var api = {
      /**
       * Abre el formulario. op: { titulo, subtitulo, extra:{...}, campos, boton, omitir, permitirOmitir, guardar }
       * → Promise con el registro guardado, o null si la persona lo omite o se agota el tiempo.
       */
      open: function (op) {
        if (enCurso) return enCurso;
        op = op || {};
        var R = cfg.registro, lista = op.campos || R.campos || [], A = R.aviso || {};
        enCurso = new Promise(function (resolver) {
          var capa, hecho = false, entradas = {}, casilla, enviando = false;
          function fin(v) {
            if (hecho) return; hecho = true; enCurso = null;
            S.keyboard.hide(); quitarCapa(capa); resolver(v || null);
          }
          var rejilla = h('div', { class: 's360-lead__grid' });
          lista.forEach(function (c, i) {
            var inp = h('input', {
              class: 's360-input', type: 'text', id: 's360-f-' + c.id, name: c.id,
              placeholder: c.ejemplo || '', maxlength: c.max || (c.tipo === 'telefono' ? 18 : 80),
              autocapitalize: c.tipo === 'correo' ? 'none' : (c.id === 'nombre' ? 'words' : 'sentences'),
              enterkeyhint: i === lista.length - 1 ? 'done' : 'next'
            });
            S.keyboard.attach(inp, c.tipo === 'correo' ? 'correo' : c.tipo === 'telefono' ? 'telefono' : c.tipo === 'numero' ? 'numero' : 'texto',
              { mayus: c.mayus || (c.tipo === 'correo' ? 'no' : c.id === 'nombre' ? 'palabras' : 'frase') });
            var err = h('div', { class: 's360-field__error', role: 'alert' });
            var campo = h('div', { class: 's360-field s360-in', style: '--i:' + (i + 1) }, [
              h('label', { class: 's360-field__label', for: 's360-f-' + c.id, html: esc(c.etiqueta) + (c.requerido ? '' : ' <em>(opcional)</em>') }),
              inp, err
            ]);
            inp.addEventListener('input', function () {
              if (c.tipo === 'correo') { var v = inp.value.replace(/\s/g, '').toLowerCase(); if (v !== inp.value) inp.value = v; }
              if (campo.classList.contains('is-error')) { campo.classList.remove('is-error'); err.textContent = ''; }
            });
            inp.addEventListener('keydown', function (e) {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              var ks = Object.keys(entradas), sig = entradas[ks[ks.indexOf(c.id) + 1]];
              if (sig) sig.inp.focus(); else { inp.blur(); S.keyboard.hide(); }
            });
            entradas[c.id] = { inp: inp, campo: campo, err: err, def: c };
            rejilla.appendChild(campo);
          });

          casilla = h('div', { class: 's360-check s360-in', style: '--i:' + (lista.length + 1), role: 'checkbox', 'aria-checked': 'false', tabindex: '0' }, [
            h('span', { class: 's360-check__box', html: S.icon('check') }),
            h('span', { class: 's360-check__text' }, [
              (A.casilla || 'He leído y acepto el') + ' ',
              h('button', { type: 'button', class: 's360-link', text: A.enlace || 'aviso de privacidad', 'data-s360-aviso': '1' }),
              '.'
            ])
          ]);
          function alternar() {
            var on = casilla.getAttribute('aria-checked') !== 'true';
            casilla.setAttribute('aria-checked', on ? 'true' : 'false');
            casilla.classList.remove('is-error');
            S.sfx.play(on ? 'ok' : 'tap', { tono: on ? 1.2 : 1 });
          }
          casilla.addEventListener('click', function (e) {
            if (e.target.closest('[data-s360-aviso]')) {
              e.stopPropagation();
              S.keyboard.hide();
              S.modal.open({ titulo: A.titulo || 'Aviso de privacidad', texto: textoAviso(), botones: [{ texto: 'Entendido', valor: true }], ancho: 820 });
              return;
            }
            alternar();
          });
          casilla.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); alternar(); } });

          function enviar() {
            if (enviando) return;
            var primero = null, datos = {};
            Object.keys(entradas).forEach(function (id) {
              var x = entradas[id], v = x.inp.value.trim().replace(/\s+/g, ' '), e = validar(x.def, v);
              x.campo.classList.toggle('is-error', !!e); x.err.textContent = e;
              if (e && !primero) primero = x;
              datos[id] = v;
            });
            var acepta = casilla.getAttribute('aria-checked') === 'true';
            casilla.classList.toggle('is-error', !acepta);
            if (primero || !acepta) {
              S.sfx.play('bad'); S.fx.shake(primero ? primero.campo : casilla);
              if (primero) { S.keyboard.attach(primero.inp); primero.inp.focus(); }
              else { S.keyboard.hide(); S.toast('Acepta el aviso de privacidad para continuar.', 'bad'); }
              return;
            }
            enviando = true;
            datos.acepta = true;
            var extra = op.extra || {}, k;
            for (k in extra) if (!(k in datos)) datos[k] = extra[k];
            var reg = op.guardar === false ? sello(datos) : S.data.saveLead(datos);
            S.sfx.play('ok');
            fin(reg);
          }

          var puedeOmitir = op.permitirOmitir !== undefined ? op.permitirOmitir : R.permitirOmitir !== false;
          var panel = h('form', { class: 's360-panel s360-lead', novalidate: true, autocomplete: 'off', role: 'dialog', 'aria-modal': 'true', 'aria-label': op.titulo || R.titulo }, [
            h('div', { class: 's360-panel__head' }, [
              h('div', { class: 's360-stack s360-stack--izq s360-stack--sm s360-in' }, [
                h('h2', { class: 's360-h2', text: op.titulo || R.titulo }),
                (op.subtitulo !== undefined ? op.subtitulo : R.subtitulo) ? h('p', { class: 's360-text s360-lead__sub', text: op.subtitulo !== undefined ? op.subtitulo : R.subtitulo }) : null
              ])
            ]),
            h('div', { class: 's360-panel__body s360-scroll' }, [rejilla, casilla]),
            h('div', { class: 's360-panel__foot' }, [
              puedeOmitir ? h('button', { type: 'button', class: 's360-btn s360-btn--fantasma', text: op.omitir || R.omitir || 'Ahora no', 'data-s360-omitir': '1', onclick: function () { fin(null); } }) : null,
              h('button', { type: 'submit', class: 's360-btn', 'data-s360-enviar': '1', html: esc(op.boton || R.boton || 'Enviar') + S.icon('flecha') })
            ])
          ]);
          panel.addEventListener('submit', function (e) { e.preventDefault(); enviar(); });
          var ov = h('div', { class: 's360-ov s360-ov--lead' }, panel);
          capa = abrirCapa(ov, fin, 'lead');
        });
        return enCurso;
      },
      isOpen: function () { return !!enCurso; },
      /** 'antes' | 'despues' | 'nunca' (config.registro.momento). */
      when: function () { return (cfg.registro && cfg.registro.momento) || 'despues'; }
    };
    return api;
  })();

  /* ======================================================================
     14. Panel de administración
     ====================================================================== */
  S.admin = (function () {
    var acciones = [], capaPin = null, capaPanel = null;

    function pedirPin() {
      if (capaPin || capaPanel) return;
      var pin = String(cfg.pin || '3600'), escrito = '', fallos = 0;
      var puntos = h('div', { class: 's360-pin__dots' });
      function pintarPuntos() {
        puntos.innerHTML = '';
        for (var i = 0; i < pin.length; i++) puntos.appendChild(h('i', { class: i < escrito.length ? 'on' : '' }));
      }
      function cerrar() { if (!capaPin) return; var c = capaPin; capaPin = null; quitarCapa(c); }
      function pulsar(k) {
        S.sfx.play('tick');
        if (k === 'x') return cerrar();
        if (k === 'b') escrito = escrito.slice(0, -1);
        else if (escrito.length < pin.length) escrito += k;
        pintarPuntos();
        if (escrito.length === pin.length) {
          if (escrito === pin) { cerrar(); S.sfx.play('ok'); setTimeout(abrirPanel, 160); }
          else {
            fallos++; S.sfx.play('bad'); S.fx.shake(panel);
            setTimeout(function () { escrito = ''; pintarPuntos(); if (fallos >= 5) cerrar(); }, 380);
          }
        }
      }
      var pad = h('div', { class: 's360-pin__pad' });
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', '0', 'b'].forEach(function (k) {
        var b = h('button', { type: 'button', class: 's360-key' + (k === 'x' || k === 'b' ? ' s360-key--fn' : ''), 'data-pin': k, 'aria-label': k === 'x' ? 'Cerrar' : k === 'b' ? 'Borrar' : k });
        if (k === 'x') b.innerHTML = S.icon('x'); else if (k === 'b') b.innerHTML = S.icon('borrar'); else b.textContent = k;
        b.addEventListener('click', function () { pulsar(k); });
        pad.appendChild(b);
      });
      var panel = h('div', { class: 's360-panel s360-pin', role: 'dialog', 'aria-label': 'Acceso de administración' }, [
        h('div', { class: 's360-chip', html: S.icon('candado') + '<span>Administración</span>' }),
        h('h2', { class: 's360-h3', text: 'Escribe el PIN' }),
        puntos, pad
      ]);
      pintarPuntos();
      var ov = h('div', { class: 's360-ov s360-ov--admin' }, panel);
      ov.addEventListener('click', function (e) { if (e.target === ov) cerrar(); });
      capaPin = abrirCapa(ov, cerrar, 'pin');
    }

    function boton(icono, texto, fn, variante, attrs) {
      var b = h('button', { type: 'button', class: 's360-btn s360-btn--sm s360-btn--' + (variante || 'secundario'), html: S.icon(icono) + '<span>' + esc(texto) + '</span>', onclick: fn });
      for (var k in (attrs || {})) b.setAttribute(k, attrs[k]);
      return b;
    }

    function abrirPanel() {
      if (capaPanel) return;
      var cuerpo = h('div', { class: 's360-panel__body s360-scroll' });
      function cerrar() { if (!capaPanel) return; var c = capaPanel; capaPanel = null; quitarCapa(c); }

      function pintar() {
        var st = S.data.stats(), y = cuerpo.scrollTop;
        cuerpo.innerHTML = '';

        /* Resumen */
        cuerpo.appendChild(h('section', { class: 's360-adm__sec' }, [
          h('h3', { class: 's360-adm__h', text: 'Resumen' }),
          h('div', { class: 's360-adm__stats' }, [
            ['Partidas hoy', st.partidasHoy, 'partidas-hoy'], ['Partidas en total', st.partidas, 'partidas'],
            ['Registros hoy', st.registrosHoy, 'registros-hoy'], ['Registros en total', st.registros, 'registros']
          ].map(function (x) { return h('div', { class: 's360-stat', 'data-s360-stat': x[2] }, [h('b', { text: fmt(x[1]) }), h('span', { text: x[0] })]); }))
        ]));

        /* Datos */
        cuerpo.appendChild(h('section', { class: 's360-adm__sec' }, [
          h('h3', { class: 's360-adm__h', text: 'Datos' }),
          h('div', { class: 's360-adm__btns' }, [
            boton('descargar', 'Exportar registros (CSV)', function () { S.data.exportCSV('registros'); S.toast('Archivo de registros generado.', 'ok'); }, 'primario', { 'data-s360-adm': 'csv-registros' }),
            boton('descargar', 'Exportar partidas (CSV)', function () { S.data.exportCSV('partidas'); S.toast('Archivo de partidas generado.', 'ok'); }, 'secundario', { 'data-s360-adm': 'csv-partidas' }),
            boton('basura', 'Borrar datos', function () { S.data.clear().then(function (ok) { if (ok) { S.toast('Datos borrados.', 'ok'); pintar(); } }); }, 'fantasma', { 'data-s360-adm': 'borrar' })
          ])
        ]));

        /* Premios */
        var premios = S.prizes.list();
        if (premios.length) {
          var sec = h('section', { class: 's360-adm__sec' }, [h('h3', { class: 's360-adm__h', text: 'Inventario de premios' })]);
          premios.forEach(function (p) {
            function mover(d) { S.prizes.setStock(p.id, (p.existencias || 0) + d); pintar(); }
            sec.appendChild(h('div', { class: 's360-adm__prize' + (p.agotado ? ' is-out' : ''), 'data-s360-premio': p.id }, [
              h('div', null, [
                h('strong', { text: p.nombre }),
                h('small', { text: 'Entregados: ' + fmt(p.entregados) + (p.ilimitado ? ' · Sin límite' : p.agotado ? ' · Agotado' : '') + (p.peso !== undefined ? ' · Probabilidad: ' + p.peso : '') })
              ]),
              p.ilimitado ? h('output', { text: '∞' }) : boton('menos', '', function () { mover(-1); }, 'fantasma', { 'aria-label': 'Quitar uno', 'data-s360-rapido': '1' }),
              p.ilimitado ? null : h('output', { text: fmt(p.existencias) }),
              p.ilimitado ? null : boton('mas', '', function () { mover(1); }, 'fantasma', { 'aria-label': 'Agregar uno', 'data-s360-rapido': '1' })
            ]));
          });
          sec.appendChild(h('div', { class: 's360-adm__btns' }, [
            boton('recargar', 'Restablecer inventario', function () {
              S.modal.confirm('Las existencias volverán a las cantidades originales y los entregados a cero.', { titulo: '¿Restablecer inventario?', si: 'Sí, restablecer' })
                .then(function (ok) { if (ok) { S.prizes.reset(); pintar(); } });
            }, 'fantasma')
          ]));
          cuerpo.appendChild(sec);
        }

        /* Equipo */
        var mudo = S.sfx.muted(), mus = S.sfx.musicOn(), completa = !!doc.fullscreenElement;
        var equipo = [
          boton(mudo ? 'silencio' : 'sonido', mudo ? 'Sonido: apagado' : 'Sonido: encendido', function () { S.sfx.mute(); pintar(); }, 'secundario', { 'data-s360-adm': 'sonido' }),
          boton('musica', mus ? 'Música: encendida' : 'Música: apagada', function () { S.sfx.music(!mus); pintar(); }, 'secundario', { 'data-s360-adm': 'musica' }),
          boton('pantalla', completa ? 'Salir de pantalla completa' : 'Pantalla completa', function () {
            seguro(function () {
              var p = doc.fullscreenElement ? doc.exitFullscreen() : doc.documentElement.requestFullscreen({ navigationUI: 'hide' });
              if (p && p.then) p.then(pintar, function () { S.toast('Este equipo no permite pantalla completa.', 'bad'); });
            });
          }, 'secundario', { 'data-s360-adm': 'pantalla' }),
          boton('recargar', 'Recargar experiencia', function () { win.location.reload(); }, 'secundario', { 'data-s360-adm': 'recargar' })
        ];
        acciones.forEach(function (a) { equipo.push(boton(a.icono || 'estrella', a.texto, function () { seguro(function () { a.fn(); }); pintar(); }, 'secundario')); });
        cuerpo.appendChild(h('section', { class: 's360-adm__sec' }, [h('h3', { class: 's360-adm__h', text: 'Equipo' }), h('div', { class: 's360-adm__btns' }, equipo)]));

        /* Tabla de registros */
        var L = S.data.leads(), cols = columnas('leads', L).filter(function (c) { return c.k !== 'acepta'; });
        var tabla;
        if (!L.length) tabla = h('div', { class: 's360-empty', text: 'Aún no hay registros en este equipo.' });
        else {
          var html = '<table class="s360-table"><thead><tr>' + cols.map(function (c) { return '<th>' + esc(c.t) + '</th>'; }).join('') + '</tr></thead><tbody>';
          L.slice(-200).reverse().forEach(function (f) { html += '<tr>' + cols.map(function (c) { return '<td>' + esc(celda(f[c.k])) + '</td>'; }).join('') + '</tr>'; });
          tabla = h('div', { class: 's360-table-wrap s360-scroll s360-scroll-x', html: html + '</tbody></table>' });
        }
        cuerpo.appendChild(h('section', { class: 's360-adm__sec' }, [
          h('h3', { class: 's360-adm__h', text: 'Registros' + (L.length > 200 ? ' (últimos 200 de ' + fmt(L.length) + ')' : L.length ? ' (' + fmt(L.length) + ')' : '') }),
          tabla
        ]));
        cuerpo.appendChild(h('p', { class: 's360-micro s360-mut', text: 'Experiencia: ' + cfg.id + ' · Versión ' + cfg.version + ' · Kit ' + VERSION + ' · Los datos viven solo en este equipo.' }));
        cuerpo.scrollTop = y;
      }

      var panel = h('div', { class: 's360-panel s360-adm', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Administración' }, [
        h('div', { class: 's360-panel__head' }, [
          h('div', { class: 's360-stack s360-stack--izq s360-stack--sm' }, [
            h('div', { class: 's360-chip', html: S.icon('candado') + '<span>Administración</span>' }),
            h('h2', { class: 's360-h2', text: S.brand.name() })
          ]),
          h('button', { type: 'button', class: 's360-x', 'aria-label': 'Cerrar', 'data-s360-adm': 'cerrar', html: S.icon('x'), onclick: cerrar })
        ]),
        cuerpo
      ]);
      pintar();
      var ov = h('div', { class: 's360-ov s360-ov--admin' }, panel);
      capaPanel = abrirCapa(ov, cerrar, 'admin');
      capaPanel.pintar = pintar;
    }

    return {
      /** Pide el PIN y abre el panel. Con {sinPin:true} lo abre directo (úsalo solo en pruebas). */
      open: function (op) { S.keyboard.hide(); if (op && op.sinPin) abrirPanel(); else pedirPin(); },
      close: function () { if (capaPin) capaPin.cerrar(); if (capaPanel) capaPanel.cerrar(); },
      isOpen: function () { return !!capaPanel; },
      /** Agrega un botón propio del producto al panel. a: { texto, icono, fn } */
      addAction: function (a) { if (a && a.texto && typeof a.fn === 'function') acciones.push(a); },
      refresh: function () { if (capaPanel && capaPanel.pintar) capaPanel.pintar(); },
      _iniciar: function () {
        if (doc.querySelector('.s360-hot')) return;
        var zona = h('div', { class: 's360-hot', 'aria-hidden': 'true', html: '<div class="s360-hot__ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9" pathLength="100"/></svg></div>' });
        var reloj = null, verAnillo = null;
        function soltar() { clearTimeout(reloj); clearTimeout(verAnillo); reloj = null; zona.classList.remove('is-holding'); }
        zona.addEventListener('pointerdown', function (e) {
          soltar();
          seguro(function () { zona.setPointerCapture(e.pointerId); });
          zona.classList.add('is-holding');
          reloj = setTimeout(function () { soltar(); pedirPin(); }, 3000);
        });
        ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach(function (ev) { zona.addEventListener(ev, soltar); });
        zona.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        doc.body.appendChild(zona);
      }
    };
  })();

  /* ======================================================================
     15. Modo kiosco
     ====================================================================== */
  function modoKiosco() {
    var mv = doc.querySelector('meta[name="viewport"]') || doc.head.appendChild(h('meta', { name: 'viewport' }));
    mv.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');

    function editable(n) { return !!(n && n.closest && n.closest('input, textarea, [contenteditable="true"]')); }
    function enScroll(n) { return !!(n && n.closest && n.closest('.s360-scroll')); }

    doc.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    doc.addEventListener('dragstart', function (e) { e.preventDefault(); });
    doc.addEventListener('selectstart', function (e) { if (!editable(e.target) && !(e.target.closest && e.target.closest('.s360-table'))) e.preventDefault(); });
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) { doc.addEventListener(ev, function (e) { e.preventDefault(); }); });
    doc.addEventListener('touchmove', function (e) {
      if (e.touches.length > 1) { e.preventDefault(); return; }       /* pellizco */
      if (!enScroll(e.target) && !editable(e.target)) e.preventDefault();  /* rebote y arrastre de página */
    }, { passive: false });
    /* El zoom por doble toque ya lo impide touch-action en el CSS (no se cancelan toques: los juegos rápidos los necesitan) */
    doc.addEventListener('wheel', function (e) { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
    doc.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].indexOf(e.key) >= 0) e.preventDefault();
    });

    /* Doble toque accidental en botones: se ignora el segundo clic en menos de 450 ms */
    var ultimoBtn = null, ultimoClic = 0;
    doc.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.s360-btn') : null;
      if (!b || b.hasAttribute('data-s360-rapido')) return;
      var ahora = Date.now();
      if (b === ultimoBtn && ahora - ultimoClic < 450) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      ultimoBtn = b; ultimoClic = ahora;
    }, true);

    /* Mantener la pantalla encendida */
    var candado = null;
    function despierta() {
      if (!('wakeLock' in navigator) || candado || doc.hidden) return;
      seguro(function () {
        navigator.wakeLock.request('screen').then(function (c) {
          candado = c;
          c.addEventListener('release', function () { candado = null; });
        }, function () {});
      });
    }
    doc.addEventListener('visibilitychange', despierta);
    doc.addEventListener('pointerdown', despierta, { passive: true });
    despierta();

    /* La página no debe desplazarse nunca (p. ej. al enfocar un campo) */
    win.addEventListener('scroll', function () { if (win.scrollX || win.scrollY) win.scrollTo(0, 0); });
  }

  /* ======================================================================
     16. Código QR (modo byte, nivel M, versiones 1 a 10)
     ====================================================================== */
  var QR = (function () {
    var EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];        /* códigos de corrección por bloque */
    var NB = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];                  /* bloques */
    var TOT = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346]; /* codewords totales */
    var ALI = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

    function utf8(s) {
      var o = [], i, c;
      for (i = 0; i < s.length; i++) {
        c = s.codePointAt(i);
        if (c > 0xffff) i++;
        if (c < 0x80) o.push(c);
        else if (c < 0x800) o.push(0xc0 | (c >> 6), 0x80 | (c & 63));
        else if (c < 0x10000) o.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        else o.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      }
      return o;
    }
    function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; }
    function divisor(g) {
      var r = [], i, j, raiz = 1;
      for (i = 0; i < g - 1; i++) r.push(0);
      r.push(1);
      for (i = 0; i < g; i++) {
        for (j = 0; j < g; j++) { r[j] = mul(r[j], raiz); if (j + 1 < g) r[j] ^= r[j + 1]; }
        raiz = mul(raiz, 2);
      }
      return r;
    }
    function resto(datos, div) {
      var r = div.map(function () { return 0; });
      datos.forEach(function (b) {
        var f = b ^ r.shift(); r.push(0);
        div.forEach(function (c, i) { r[i] ^= mul(c, f); });
      });
      return r;
    }
    /** Devuelve la matriz de módulos (arreglo de filas con true = oscuro). */
    function matriz(texto) {
      var bytes = utf8(String(texto)), v, cap = 0;
      for (v = 1; v <= 10; v++) {
        cap = TOT[v] - NB[v] * EC[v];
        if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break;
      }
      if (v > 10) throw new Error('El texto es demasiado largo para el código QR (máximo 213 caracteres).');

      /* Flujo de bits */
      var bits = [];
      function poner(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
      poner(4, 4); poner(bytes.length, v < 10 ? 8 : 16);
      bytes.forEach(function (b) { poner(b, 8); });
      poner(0, Math.min(4, cap * 8 - bits.length));
      poner(0, (8 - bits.length % 8) % 8);
      for (var pad = 0xec; bits.length < cap * 8; pad ^= 0xec ^ 0x11) poner(pad, 8);
      var cw = [], i, j;
      for (i = 0; i < bits.length; i += 8) { var b = 0; for (j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; cw.push(b); }

      /* Bloques y corrección de errores */
      var nb = NB[v], ec = EC[v], cortos = nb - (cap % nb), largo = Math.floor(cap / nb), div = divisor(ec), bloques = [], k = 0;
      for (i = 0; i < nb; i++) {
        var d = cw.slice(k, k + largo + (i < cortos ? 0 : 1)); k += d.length;
        bloques.push({ d: d, e: resto(d, div) });
      }
      var fin = [];
      for (i = 0; i <= largo; i++) bloques.forEach(function (bq) { if (i < bq.d.length) fin.push(bq.d[i]); });
      for (i = 0; i < ec; i++) bloques.forEach(function (bq) { fin.push(bq.e[i]); });

      /* Matriz y patrones fijos */
      var n = v * 4 + 17, M = [], F = [], x, y;
      for (y = 0; y < n; y++) { M.push(new Array(n).fill(false)); F.push(new Array(n).fill(false)); }
      function fijo(px, py, osc) { M[py][px] = !!osc; F[py][px] = true; }
      for (i = 0; i < n; i++) { fijo(6, i, i % 2 === 0); fijo(i, 6, i % 2 === 0); }
      [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) {
        for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
          var dist = Math.max(Math.abs(dx), Math.abs(dy)), xx = c[0] + dx, yy = c[1] + dy;
          if (xx >= 0 && xx < n && yy >= 0 && yy < n) fijo(xx, yy, dist !== 2 && dist !== 4);
        }
      });
      var al = ALI[v];
      for (i = 0; i < al.length; i++) for (j = 0; j < al.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) continue;
        for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) fijo(al[i] + ax, al[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
      }
      function formato(mask) {
        var dato = mask, r = dato;                     /* nivel M = 00 */
        for (var q = 0; q < 10; q++) r = (r << 1) ^ ((r >>> 9) * 0x537);
        var bt = ((dato << 10) | r) ^ 0x5412;
        function bit(z) { return ((bt >>> z) & 1) !== 0; }
        for (var a = 0; a <= 5; a++) fijo(8, a, bit(a));
        fijo(8, 7, bit(6)); fijo(8, 8, bit(7)); fijo(7, 8, bit(8));
        for (a = 9; a < 15; a++) fijo(14 - a, 8, bit(a));
        for (a = 0; a < 8; a++) fijo(n - 1 - a, 8, bit(a));
        for (a = 8; a < 15; a++) fijo(8, n - 15 + a, bit(a));
        fijo(8, n - 8, true);
      }
      formato(0);
      if (v >= 7) {
        var rv = v;
        for (i = 0; i < 12; i++) rv = (rv << 1) ^ ((rv >>> 11) * 0x1f25);
        var bv = (v << 12) | rv;
        for (i = 0; i < 18; i++) {
          var on = ((bv >>> i) & 1) !== 0, aa = n - 11 + (i % 3), bb = Math.floor(i / 3);
          fijo(aa, bb, on); fijo(bb, aa, on);
        }
      }
      /* Datos en zigzag */
      var idx = 0;
      for (var der = n - 1; der >= 1; der -= 2) {
        if (der === 6) der = 5;
        for (var ver = 0; ver < n; ver++) for (j = 0; j < 2; j++) {
          x = der - j;
          var arriba = ((der + 1) & 2) === 0;
          y = arriba ? n - 1 - ver : ver;
          if (!F[y][x] && idx < fin.length * 8) { M[y][x] = ((fin[idx >>> 3] >>> (7 - (idx & 7))) & 1) !== 0; idx++; }
        }
      }
      /* Máscara: se elige la de menor penalización */
      function enmascarar(m) {
        for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) {
          if (F[yy][xx]) continue;
          var inv;
          switch (m) {
            case 0: inv = (xx + yy) % 2 === 0; break;
            case 1: inv = yy % 2 === 0; break;
            case 2: inv = xx % 3 === 0; break;
            case 3: inv = (xx + yy) % 3 === 0; break;
            case 4: inv = (Math.floor(xx / 3) + Math.floor(yy / 2)) % 2 === 0; break;
            case 5: inv = (xx * yy) % 2 + (xx * yy) % 3 === 0; break;
            case 6: inv = ((xx * yy) % 2 + (xx * yy) % 3) % 2 === 0; break;
            default: inv = ((xx + yy) % 2 + (xx * yy) % 3) % 2 === 0;
          }
          if (inv) M[yy][xx] = !M[yy][xx];
        }
      }
      function penal() {
        var p = 0, xx, yy, osc = 0, PAT = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
        function linea(get) {
          for (var a = 0; a < n; a++) {
            var run = 1;
            for (var b2 = 1; b2 < n; b2++) {
              if (get(a, b2) === get(a, b2 - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
            }
            for (b2 = 0; b2 + 11 <= n; b2++) {
              var d1 = true, d2 = true;
              for (var q = 0; q < 11; q++) { var val = get(a, b2 + q) ? 1 : 0; if (val !== PAT[q]) d1 = false; if (val !== PAT[10 - q]) d2 = false; }
              if (d1) p += 40; if (d2) p += 40;
            }
          }
        }
        linea(function (a, b2) { return M[a][b2]; });
        linea(function (a, b2) { return M[b2][a]; });
        for (yy = 0; yy < n; yy++) for (xx = 0; xx < n; xx++) {
          if (M[yy][xx]) osc++;
          if (xx < n - 1 && yy < n - 1 && M[yy][xx] === M[yy][xx + 1] && M[yy][xx] === M[yy + 1][xx] && M[yy][xx] === M[yy + 1][xx + 1]) p += 3;
        }
        p += Math.floor(Math.abs(osc * 20 - n * n * 10) / (n * n)) * 10;
        return p;
      }
      var mejor = 0, minimo = Infinity;
      for (i = 0; i < 8; i++) {
        enmascarar(i); formato(i);
        var pp = penal();
        if (pp < minimo) { minimo = pp; mejor = i; }
        enmascarar(i);
      }
      enmascarar(mejor); formato(mejor);
      return M;
    }
    return { matriz: matriz };
  })();

  /**
   * S360.qr(texto, tamaño, op) → <canvas> con un código QR escaneable.
   * op: { oscuro:'#000', claro:'#fff', margen: 4 (módulos) }. Hasta 213 caracteres.
   */
  S.qr = function (texto, tam, op) {
    op = op || {};
    var M = QR.matriz(texto), n = M.length, margen = op.margen === undefined ? 4 : op.margen;
    var total = n + margen * 2, px = Math.max(1, Math.floor((tam || 240) * Math.min(win.devicePixelRatio || 1, 3) / total));
    var c = doc.createElement('canvas');
    c.width = c.height = total * px;
    c.style.width = c.style.height = (tam || 240) + 'px';
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Código QR');
    var g = c.getContext('2d');
    g.fillStyle = op.claro || '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = op.oscuro || '#000000';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (M[y][x]) g.fillRect((x + margen) * px, (y + margen) * px, px, px);
    return c;
  };
  S.qr.matrix = QR.matriz;

  /* ======================================================================
     17. Sin internet (service worker)
     ====================================================================== */
  /**
   * S360.offline(op) → Promise<boolean>. Registra ./sw.js del producto (una línea:
   * importScripts('../kit/sw.js')) y guarda en caché los archivos de la página.
   * op: { sw:'sw.js', archivos:[rutas extra] }. No hace nada si no hay soporte.
   */
  S.offline = function (op) {
    op = op || {};
    if (!('serviceWorker' in navigator) || !win.isSecureContext) return Promise.resolve(false);
    if (/[?&]sw=off\b/.test(win.location.search)) {
      return navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); return false; }, function () { return false; });
    }
    var url = (op.sw || 'sw.js') + '?id=' + encodeURIComponent(cfg.id) + '&v=' + encodeURIComponent(cfg.version || '1');
    return navigator.serviceWorker.register(url).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
      var lista = [win.location.href.split('#')[0].split('?')[0]];
      [].forEach.call(doc.querySelectorAll('link[rel~="stylesheet"][href], link[rel~="icon"][href], script[src], img[src], video[src], audio[src], source[src]'), function (n) {
        var u = n.href || n.src; if (u && u.indexOf('data:') !== 0 && u.indexOf('blob:') !== 0) lista.push(u);
      });
      if (cfg.marca && cfg.marca.logo) lista.push(cfg.marca.logo);
      (op.archivos || []).concat(cfg.offlineArchivos || []).forEach(function (u) { lista.push(u); });
      lista = lista.map(function (u) { try { return new URL(u, win.location.href).href; } catch (e) { return null; } })
        .filter(function (u, i, a) { return u && u.indexOf(win.location.origin) === 0 && a.indexOf(u) === i; });
      if (reg.active) reg.active.postMessage({ tipo: 's360-guardar', archivos: lista });
      return true;
    }).catch(function () { return false; });
  };

  /* ======================================================================
     18. Arranque
     ====================================================================== */
  /**
   * S360.init(config) — config por defecto: window.S360_CONFIG.
   * Aplica colores y marca, modo kiosco, admin oculto, inactividad, sonido y pie.
   */
  S.init = function (config) {
    var nuevo = mezclar(DEF, config || win.S360_CONFIG || {});
    Object.keys(cfg).forEach(function (k) { delete cfg[k]; });
    Object.keys(nuevo).forEach(function (k) { cfg[k] = nuevo[k]; });
    cfg.id = String(cfg.id || 'experiencia').replace(/[^\w-]/g, '-');
    if (!doc.body) { doc.addEventListener('DOMContentLoaded', function () { S.init(config); }); return S; }

    doc.documentElement.lang = doc.documentElement.lang || 'es-MX';
    doc.body.classList.add('s360');
    aplicarColores();
    montarPie();
    [].forEach.call(doc.querySelectorAll('[data-s360-brand]'), function (el) { S.brand.mount(el); });
    [].forEach.call(doc.querySelectorAll('[data-s360-t]'), function (el) {
      var v = (cfg.textos || {})[el.getAttribute('data-s360-t')];
      if (v !== undefined && v !== null) el.textContent = v;
    });

    if (!iniciado) {
      iniciado = true;
      modoKiosco();
      S.bus._preparar();
      S.sfx._iniciar();
      S.keyboard._iniciar();
      S.idle._iniciar();
      S.admin._iniciar();
      doc.addEventListener('click', function (e) {
        var n = e.target.closest ? e.target.closest('[data-s360-go]') : null;
        if (n) S.screens.show(n.getAttribute('data-s360-go'));
      });
    }
    S.prizes.list();              /* sincroniza el inventario con el config */
    S.screens._iniciar();
    if (cfg.offline || /[?&]offline=1\b/.test(win.location.search) || /[?&]sw=off\b/.test(win.location.search)) S.offline();
    seguro(function () { doc.dispatchEvent(new CustomEvent('s360:ready', { detail: { config: cfg } })); });
    return S;
  };

  /** Ejecuta fn cuando el documento está listo. */
  S.ready = function (fn) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', fn); else fn();
  };

  win.S360 = S;
})(window, document);
