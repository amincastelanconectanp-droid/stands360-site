/* ==========================================================================
   PANTALLA DE GANADORES · Lectura de datos de todos los juegos del equipo
   Los juegos del kit guardan en localStorage:  s360:<id>:leads | plays | lb
   y avisan en vivo por el canal  s360:<id>:bus  (BroadcastChannel o evento storage).
   No hace falta editar este archivo.
   ========================================================================== */
(function () {
  'use strict';
  var C = window.S360_CONFIG || {};
  var MI = C.id || 'pantalla-ganadores';

  /* ?juegos=a,b en la dirección permite probar con otros ids sin tocar el config */
  var extra = (/[?&]juegos=([^&]+)/.exec(location.search) || [])[1];
  var JUEGOS = (C.juegos || []).slice();
  if (extra) decodeURIComponent(extra).split(',').forEach(function (id) {
    id = id.trim();
    if (id && !JUEGOS.some(function (j) { return j.id === id; })) JUEGOS.unshift({ id: id, nombre: id.replace(/[-_]/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }), tabla: true, sufijo: 'pts', orden: 'desc' });
  });

  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function dia(d) { d = d || new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function hora(d) { d = d || new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clave(id, k) { return 's360:' + id + ':' + k; }
  function leer(id, k, def) { try { var v = localStorage.getItem(clave(id, k)); return v === null ? def : JSON.parse(v); } catch (e) { return def; } }
  function escribir(id, k, v) { try { localStorage.setItem(clave(id, k), JSON.stringify(v)); return true; } catch (e) { return false; } }
  function lista(id, k) { var l = leer(id, k, []); return Array.isArray(l) ? l : []; }
  function corto(n) {
    var p = String(n || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return 'Visitante';
    return p.length > 1 ? p[0] + ' ' + p[1].charAt(0).toUpperCase() + '.' : p[0];
  }
  function juego(id) { for (var i = 0; i < JUEGOS.length; i++) if (JUEGOS[i].id === id) return JUEGOS[i]; return { id: id, nombre: id }; }
  function esPremio(v) { return !!v && typeof v === 'string' && !/^(gracias|sigue participando|sin premio|ninguno)/i.test(v.trim()); }
  function interes(r) { return r.productos || r.interes || r['interés'] || r.producto || ''; }

  function todos(k, soloHoy) {
    var hoy = dia(), out = [];
    JUEGOS.forEach(function (j) {
      lista(j.id, k).forEach(function (r) {
        if (!r || typeof r !== 'object') return;
        if (soloHoy && r.dia !== hoy) return;
        var c = {}; for (var x in r) c[x] = r[x];
        c._juego = j.nombre; c._juegoId = j.id;
        out.push(c);
      });
    });
    out.sort(function (a, b) { return String(a.fecha || '') < String(b.fecha || '') ? -1 : 1; });
    return out;
  }

  /* Un premio no se anuncia en la pantalla grande antes de que el visitante lo descubra en el juego:
     - Raspa y gana: mientras su tarjeta siga sin revelarse.
     - Ruleta: mientras la rueda sigue girando ("espera" en segundos, en la lista de juegos del config). */
  function sinRevelar(r) {
    var j = juego(r._juegoId), edad = (Date.now() - (Date.parse(r.fecha) || 0)) / 1000;
    if (j.espera && edad < j.espera) return true;
    var p = leer(r._juegoId, 'x:pendiente', null);
    return !!(p && r.folio && p.folio === r.folio && p.revelada === false && edad < 600);
  }

  var E = {
    id: MI, juegos: function () { return JUEGOS.slice(); }, juego: juego, corto: corto, dia: dia, hora: hora, esPremio: esPremio, interes: interes,
    registros: function (soloHoy) { return todos('leads', soloHoy); },
    partidas: function (soloHoy) { return todos('plays', soloHoy); },

    /* Mejores de hoy de un juego: [{id, nombre, puntos, posicion}] */
    mejores: function (id, n) {
      var e = leer(id, 'lb', null), j = juego(id);
      if (!e || e.dia !== dia() || !Array.isArray(e.items)) return [];
      var asc = j.orden === 'asc';
      return e.items.slice().sort(function (a, b) { return (asc ? a.puntos - b.puntos : b.puntos - a.puntos) || (a.t - b.t); })
        .slice(0, n || 5).map(function (x, i) { return { id: x.id, nombre: x.nombre, puntos: x.puntos, posicion: i + 1 }; });
    },

    /* Ganadores de premios de hoy (con nombre corto y empresa; nunca correo ni teléfono) */
    ganadores: function () {
      return E.registros(true).filter(function (r) { return esPremio(r.premio) && !sinRevelar(r); }).map(function (r) {
        return { id: r.id, nombre: corto(r.nombre), empresa: r.empresa || '', premio: r.premio, juego: r._juego, hora: String(r.hora || '').slice(0, 5), fecha: r.fecha };
      });
    },

    resumen: function () {
      var L = E.registros(true), P = E.partidas(true), vistos = {}, unicos = 0;
      L.forEach(function (r) { var k = String(r.correo || r.nombre || r.id).toLowerCase(); if (!vistos[k]) { vistos[k] = 1; unicos++; } });
      var premios = P.filter(function (p) { return esPremio(p.premio); }).length;
      if (!premios) premios = L.filter(function (r) { return esPremio(r.premio); }).length;
      return { registros: L.length, participantes: unicos, partidas: P.length, premios: premios, registrosTotal: E.registros(false).length, partidasTotal: E.partidas(false).length };
    },

    /* ---------- Rifa ---------- */
    sorteos: function () { var l = leer(MI, 'x:sorteos', []); return Array.isArray(l) ? l : []; },
    candidatos: function () {
      var R = C.rifa || {}, ya = {}, vistos = {}, out = [];
      if (R.unaVezPorPersona !== false) E.sorteos().forEach(function (s) { ya[s.llave] = 1; });
      E.registros(true).forEach(function (r) {
        var k = String(r.correo || r.nombre || '').trim().toLowerCase();
        if (!k || vistos[k] || ya[k]) return;
        vistos[k] = 1;
        out.push({ llave: k, nombre: r.nombre, corto: corto(r.nombre), empresa: r.empresa || '', correo: r.correo || '', telefono: r.telefono || '', juego: r._juego });
      });
      return out;
    },
    /* Elige un ganador al azar entre los registrados de hoy, lo guarda y lo devuelve (null si no hay) */
    sortear: function () {
      var c = E.candidatos();
      if (!c.length) return null;
      var n = 0;
      try { var a = new Uint32Array(1); crypto.getRandomValues(a); n = a[0] % c.length; } catch (e) { n = Math.floor(Math.random() * c.length); }
      var g = c[n], d = new Date(), l = E.sorteos();
      var reg = { id: uid(), fecha: d.toISOString(), dia: dia(d), hora: hora(d), llave: g.llave, nombre: g.nombre, corto: g.corto, empresa: g.empresa, correo: g.correo, telefono: g.telefono, juego: g.juego, premio: (C.rifa && C.rifa.premio) || '', participantes: c.length };
      l.push(reg); escribir(MI, 'x:sorteos', l);
      return { ganador: reg, candidatos: c };
    },

    /* ---------- CSV unificado de todos los juegos ---------- */
    csv: function (soloHoy) {
      var L = E.registros(soloHoy), fijos = [['dia', 'Fecha'], ['hora', 'Hora'], ['_juego', 'Juego'], ['nombre', 'Nombre completo'], ['correo', 'Correo electrónico'], ['empresa', 'Empresa'], ['telefono', 'Teléfono']];
      var cols = fijos.slice(), vistos = { id: 1, fecha: 1, acepta: 1, _juegoId: 1, demo: 1 };
      fijos.forEach(function (f) { vistos[f[0]] = 1; });
      var nombres = { productos: 'Productos de interés', premio: 'Premio', puntos: 'Puntos', origen: 'Origen' };
      L.forEach(function (r) { Object.keys(r).forEach(function (k) { if (!vistos[k]) { vistos[k] = 1; cols.push([k, nombres[k] || (k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' '))]); } }); });
      cols.push(['acepta', 'Aviso de privacidad aceptado']);
      function celda(v) {
        var s = v === null || v === undefined ? '' : v === true ? 'Sí' : v === false ? 'No' : typeof v === 'object' ? JSON.stringify(v) : String(v);
        if (/^[=@]/.test(s) || /^[+\-](?![\d\s(])/.test(s)) s = "'" + s;          // evita fórmulas al abrir en Excel
        return /[",\r\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }
      var out = [cols.map(function (c) { return celda(c[1]); }).join(',')];
      L.forEach(function (r) { out.push(cols.map(function (c) { return celda(r[c[0]]); }).join(',')); });
      return '﻿' + out.join('\r\n') + '\r\n';
    },
    descargarCsv: function (soloHoy) {
      var t = E.csv(soloHoy), url = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' }));
      var a = document.createElement('a'); a.href = url; a.download = 'registros-evento-' + dia() + '.csv'; a.style.display = 'none';
      document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1500);
      return t;
    },

    /* ---------- Escucha en vivo ---------- */
    escuchar: function (fn) {
      var canales = [];
      function entregar(id, m) { if (m && m.t) { try { fn(m.t, m.d, juego(id)); } catch (e) { /* un aviso nunca rompe la pantalla */ } } }
      JUEGOS.forEach(function (j) {
        if ('BroadcastChannel' in window) {
          try { var c = new BroadcastChannel(clave(j.id, 'bus')); c.onmessage = function (e) { entregar(j.id, e.data); }; canales.push(c); } catch (e) { /* sin canal */ }
        }
      });
      window.addEventListener('storage', function (e) {
        if (!e.key || e.key.indexOf('s360:') !== 0) return;
        var m = /^s360:(.+):bus$/.exec(e.key);
        if (m && e.newValue) { try { entregar(m[1], JSON.parse(e.newValue)); } catch (err) { /* nada */ } }
        else fn('datos', null, null);
      });
      return canales;
    },

    /* ---------- Datos de demostración (marcados con demo:true para poder borrarlos) ---------- */
    demo: {
      hay: function () { return JUEGOS.some(function (j) { return lista(j.id, 'leads').some(function (r) { return r && r.demo; }); }); },
      cargar: function () {
        E.demo.borrar();
        var N = ['Mariana Ortega Ruiz', 'José Luis Hernández', 'Fernanda Castillo', 'Ricardo Mendoza Vega', 'Daniela Soto', 'Alejandro Ramírez', 'Paola Guzmán Lara', 'Miguel Ángel Torres', 'Valeria Núñez', 'Héctor Salinas', 'Gabriela Peña Ríos', 'Óscar Delgado', 'Ximena Cárdenas', 'Arturo Villanueva', 'Lucía Montes', 'Emilio Zavala', 'Renata Aguirre', 'Iván Cordero Paz', 'Sofía Barrera', 'Raúl Espinoza', 'Karla Medina', 'Tomás Ibarra', 'Andrea Fuentes', 'Javier Olvera', 'Montserrat Rojas', 'Diego Carrillo', 'Natalia Bravo', 'Sergio Padilla', 'Elena Vargas', 'Rodrigo Acosta', 'Camila Robles', 'Luis Enrique Mora', 'Abril Santana', 'Mauricio Téllez', 'Regina Luna', 'Bruno Cisneros'];
        var EMP = ['Industrias del Valle', 'Grupo Metalmecánico del Norte', 'Envases y Procesos', 'Aceros del Bajío', 'Planta Tres Ríos', 'Servicios Hidráulicos de Occidente', 'Manufacturas Sierra Alta', 'Bebidas del Centro', 'Minera Cerro Azul', 'Ingeniería y Montajes Altiplano', 'Autopartes Laguna', 'Alimentos La Hacienda'];
        var PROD = ['Motor eléctrico IE4', 'Bomba centrífuga serie C', 'Válvula de compuerta V-150', 'Rodamiento de precisión RX', 'Compresor de pistón CP-10', 'Tablero de control TC-Smart'];
        var PREM = ['Termo de acero', 'Libreta ejecutiva', 'Pluma metálica', 'Gorra bordada', '', '', ''];
        var s = 7; function rnd() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
        var ahora = new Date(), T = C.tablero || {}, h0 = T.horaInicio || 9, hMax = Math.max(h0, Math.min(ahora.getHours(), T.horaFin || 20));
        var pesos = [2, 5, 8, 6, 3, 4, 7, 9, 6, 4, 3, 2], porJuego = {}, k = 0;
        JUEGOS.forEach(function (j) { porJuego[j.id] = { leads: lista(j.id, 'leads'), plays: lista(j.id, 'plays'), lb: [] }; });
        function sello(h, m) { var d = new Date(ahora); d.setHours(h, m, Math.floor(rnd() * 60), 0); if (d > ahora) d = new Date(ahora.getTime() - Math.floor(rnd() * 600000)); return { id: 'demo' + (k++).toString(36) + uid(), fecha: d.toISOString(), dia: dia(d), hora: hora(d), demo: true, _t: d.getTime() }; }
        for (var h = h0; h <= hMax; h++) {
          var cuantos = Math.round((pesos[(h - h0) % pesos.length] || 3) * (1.2 + rnd()));
          for (var q = 0; q < cuantos; q++) {
            var j = JUEGOS[Math.floor(rnd() * JUEGOS.length)], nombre = N[Math.floor(rnd() * N.length)], emp = EMP[Math.floor(rnd() * EMP.length)];
            var base = sello(h, Math.floor(rnd() * 60)), t = base._t; delete base._t;
            var pts = j.tabla ? Math.round(300 + rnd() * 690) : 0, premio = j.id === 'presentacion' ? '' : PREM[Math.floor(rnd() * PREM.length)];
            var play = { id: base.id + 'p', fecha: base.fecha, dia: base.dia, hora: base.hora, demo: true };
            if (j.tabla) play.puntos = pts; if (premio) play.premio = premio;
            if (j.id === 'presentacion') play.tipo = 'Exploración';
            porJuego[j.id].plays.push(play);
            if (rnd() < 0.78) {
              var correo = nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(' ').slice(0, 2).join('.') + '@ejemplo.mx';
              var lead = Object.assign({}, base, { nombre: nombre, correo: correo, empresa: emp, telefono: rnd() < 0.6 ? '55' + String(10000000 + Math.floor(rnd() * 89999999)) : '', acepta: true });
              if (j.tabla) lead.puntos = pts; if (premio) lead.premio = premio;
              if (j.id === 'presentacion' || rnd() < 0.35) { var a = PROD[Math.floor(rnd() * PROD.length)], b = PROD[Math.floor(rnd() * PROD.length)]; lead.productos = a === b ? a : a + '; ' + b; }
              porJuego[j.id].leads.push(lead);
              if (j.tabla) porJuego[j.id].lb.push({ id: base.id + 'l', nombre: corto(nombre), puntos: pts, t: t, demo: true });
            } else if (j.tabla) porJuego[j.id].lb.push({ id: base.id + 'l', nombre: 'Visitante', puntos: pts, t: t, demo: true });
          }
        }
        JUEGOS.forEach(function (j) {
          var x = porJuego[j.id];
          escribir(j.id, 'leads', x.leads); escribir(j.id, 'plays', x.plays);
          if (j.tabla) { var e = leer(j.id, 'lb', null); if (!e || e.dia !== dia() || !Array.isArray(e.items)) e = { dia: dia(), items: [] }; e.items = e.items.concat(x.lb); escribir(j.id, 'lb', e); }
        });
        return E.resumen();
      },
      borrar: function () {
        function limpia(l) { return l.filter(function (r) { return !(r && r.demo); }); }
        JUEGOS.forEach(function (j) {
          ['leads', 'plays'].forEach(function (k) { var l = lista(j.id, k); if (l.some(function (r) { return r && r.demo; })) escribir(j.id, k, limpia(l)); });
          var e = leer(j.id, 'lb', null);
          if (e && Array.isArray(e.items) && e.items.some(function (r) { return r && r.demo; })) { e.items = limpia(e.items); escribir(j.id, 'lb', e); }
        });
        var s = E.sorteos(), s2 = s.filter(function (x) { return !/@ejemplo\.mx$/.test(x.correo || ''); });
        if (s2.length !== s.length) escribir(MI, 'x:sorteos', s2);
      }
    }
  };
  window.EVENTO = E;
})();
