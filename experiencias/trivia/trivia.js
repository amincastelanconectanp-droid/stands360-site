/* ==========================================================================
   TRIVIA DE MARCA · lógica del juego
   Todo lo personalizable vive en config.js. Este archivo no se edita por cliente.
   ========================================================================== */
(function () {
  'use strict';

  var C = window.S360_CONFIG || {};
  S360.init(C);
  C = S360.config;

  /* Texto legible sobre el color de acento: oscuro si el acento es claro. */
  (function contrasteAcento() {
    try {
      var cv = document.createElement('canvas'); cv.width = cv.height = 1;
      var x = cv.getContext('2d'); x.fillStyle = getComputedStyle(document.body).getPropertyValue('--g').trim() || '#c9a45a'; x.fillRect(0, 0, 1, 1);
      var d = x.getImageData(0, 0, 1, 1).data, l = (0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255;
      document.body.style.setProperty('--on-g', l > 0.42 ? '#1a1305' : '#ffffff');
    } catch (e) {}
  })();

  /* ---------- Utilidades ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var T = C.textos || {};
  var J = C.juego || {};
  var PRUEBA = /[?&]prueba=1\b/.test(location.search);
  var LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function num(v, def) { v = Number(v); return isFinite(v) ? v : def; }
  function barajar(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function crear(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function texto(el, t) { el.textContent = t === undefined || t === null ? '' : String(t); }
  function fmt(n) { return Math.round(n).toLocaleString('es-MX'); }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function hoy() { var d = new Date(); return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }

  var ICONOS = {
    rayo: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.2 2.5L4.5 13.6h5.6l-1.3 7.9 8.7-11.1h-5.6l1.3-7.9z"/></svg>',
    medalla: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14.5" r="5.5"/><path d="M8.6 10L5.5 3.5h4.2L12 8l2.3-4.5h4.2L15.4 10"/><path d="M12 12.4l.8 1.6 1.7.2-1.3 1.2.4 1.7-1.6-.9-1.6.9.4-1.7-1.3-1.2 1.7-.2z" fill="currentColor" stroke="none"/></svg>',
    preguntas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5h14a1.5 1.5 0 011.5 1.5v9a1.5 1.5 0 01-1.5 1.5h-6.2L8 20.2v-3.7H5A1.5 1.5 0 013.5 15V6A1.5 1.5 0 015 4.5z"/><path d="M9.9 8.7a2.2 2.2 0 114 1.2c-.6.8-1.8 1-1.8 2.2M12.1 14.2v.1"/></svg>'
  };

  /* ---------- Datos del config ya revisados ---------- */
  var PRODUCTOS = (C.productos || []).filter(function (p) { return p && p.id && p.nombre; });
  function producto(id) { return PRODUCTOS.filter(function (p) { return p.id === id; })[0] || null; }

  var BANCO = (C.preguntas || []).map(function (q) {
    if (!q || !q.pregunta) return null;
    var tipo = q.tipo || 'opciones';
    if (tipo === 'vf') return { tipo: 'vf', pregunta: q.pregunta, respuesta: q.respuesta !== false, dato: q.dato || '', imagen: q.imagen || '' };
    if (tipo === 'fotos') {
      var ps = (q.opciones || []).map(producto).filter(function (p) { return p && (p.foto || p.imagen); });
      if (ps.length < 2) return null;
      return { tipo: 'fotos', pregunta: q.pregunta, opciones: ps, dato: q.dato || '' };
    }
    if (!Array.isArray(q.opciones) || q.opciones.length < 2) return null;
    return { tipo: 'opciones', pregunta: q.pregunta, opciones: q.opciones.slice(0, 6), dato: q.dato || '', imagen: q.imagen || '' };
  }).filter(Boolean);

  var N = Math.max(1, Math.min(num(J.preguntas, 5), BANCO.length || 1));
  var TIEMPO = Math.max(5, num(J.tiempo, 20));
  var P_ACIERTO = Math.max(0, num(J.puntosAcierto, 100));
  var P_VEL = Math.max(0, num(J.bonoVelocidad, 50));
  var P_RACHA = Math.max(0, num(J.bonoRacha, 10));
  var SEG_DATO = Math.max(3, num(J.segundosDato, 8));
  var MAXIMO = N * (P_ACIERTO + P_VEL) + P_RACHA * (N * (N - 1) / 2);

  var NIVELES = (C.niveles && C.niveles.length ? C.niveles : [{ id: 'participante', nombre: 'Participante', desde: 0, premio: '' }])
    .slice().sort(function (a, b) { return num(b.desde, 0) - num(a.desde, 0); });
  function puntosDe(nivel) { return Math.ceil(MAXIMO * num(nivel.desde, 0) / 100 / 10) * 10; }
  function nivelPara(puntos) {
    for (var i = 0; i < NIVELES.length; i++) if (puntos >= puntosDe(NIVELES[i])) return i;
    return NIVELES.length - 1;
  }
  /* Premio del nivel; si se agotó, baja al del nivel siguiente. */
  function premioPara(iNivel) {
    for (var i = iNivel; i < NIVELES.length; i++) {
      var id = NIVELES[i].premio;
      if (!id) continue;
      var p = S360.prizes.get(id);
      if (p && !p.agotado) return p;
    }
    return null;
  }
  function folioNuevo() {
    var abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', s = '';
    for (var i = 0; i < 5; i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
    var pre = String((C.canje && C.canje.prefijo) || 'TM').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    return (pre ? pre + '-' : '') + s;
  }

  /* Un premio por correo al día: evita que la misma persona vacíe el inventario. */
  function yaCanjeo(correo) {
    var c = S360.data.get('canjes', {});
    return !!(correo && c && c.dia === hoy() && c.correos && c.correos[String(correo).toLowerCase()]);
  }
  function marcarCanje(correo, folio) {
    if (!correo) return;
    var c = S360.data.get('canjes', {});
    if (!c || c.dia !== hoy()) c = { dia: hoy(), correos: {} };
    c.correos[String(correo).toLowerCase()] = folio;
    S360.data.set('canjes', c);
  }

  /* ==========================================================================
     ATRACCIÓN
     ========================================================================== */
  var atr = { i: -1, orden: [], vivo: false, prod: 0, paros: [] };
  var slides = [].slice.call(document.querySelectorAll('.slide'));

  function precargar() {
    PRODUCTOS.forEach(function (p) { [p.imagen, p.foto].forEach(function (src) { if (src) { var im = new Image(); im.src = src; } }); });
  }

  function pintarHero() {
    var ps = barajar(PRODUCTOS.filter(function (p) { return p.imagen; }));
    ['hero-a', 'hero-b', 'hero-c'].forEach(function (id, i) {
      var el = $(id), p = ps[i];
      if (p) { el.src = p.imagen; el.hidden = false; } else el.hidden = true;
    });
  }

  function pintarProducto(i, animar) {
    var ps = PRODUCTOS.filter(function (p) { return p.imagen; });
    if (!ps.length) return;
    var p = ps[i % ps.length], img = $('prod-img'), txt = document.querySelector('.prod__txt');
    function poner() {
      img.src = p.imagen;
      texto($('prod-nombre'), p.nombre); texto($('prod-desc'), p.descripcion || '');
      texto($('prod-n'), dos((i % ps.length) + 1)); texto($('prod-total'), dos(ps.length));
      img.classList.remove('sale'); txt.classList.remove('cambia');
      img.classList.remove('entra'); void img.offsetWidth; img.classList.add('entra');
      var b = $('prod-barra'); b.classList.remove('corre'); void b.offsetWidth; b.style.setProperty('--dur', '3s'); b.classList.add('corre');
    }
    if (!animar) return poner();
    img.classList.add('sale'); txt.classList.add('cambia');
    atr.paros.push(S360.screens.after(380, poner));
  }

  function pintarMejores() {
    S360.leaderboard.render($('atr-tabla'), { n: innerHeight < 760 ? 3 : 5, vacio: T.mejoresVacio });
  }

  function pintarPremios() {
    var ul = $('atr-niveles'), mayor = null;
    ul.innerHTML = '';
    NIVELES.forEach(function (n, i) {
      var p = n.premio ? S360.prizes.get(n.premio) : null;
      var disp = p && !p.agotado;
      if (!mayor && disp) mayor = { nivel: n, premio: p };
      var li = crear('li', disp || !p ? '' : 'agotado');
      li.appendChild(crear('span', 'niveles__n', i === 0 ? S360.icon('trofeo') : ICONOS.medalla));
      var d = crear('div');
      var b = crear('b'); texto(b, p ? p.nombre : 'Reconocimiento');
      var s = crear('small'); texto(s, 'Nivel ' + n.nombre + (p && p.agotado ? ' · agotado por hoy' : ''));
      d.appendChild(b); d.appendChild(s);
      li.appendChild(d);
      var em = crear('em'); texto(em, puntosDe(n) > 0 ? 'Desde ' + fmt(puntosDe(n)) + ' pts' : 'Por participar');
      li.appendChild(em);
      ul.appendChild(li);
    });
    $('mayor-ic').innerHTML = S360.icon('trofeo');
    texto($('mayor-nivel'), mayor ? 'Nivel ' + mayor.nivel.nombre : 'Reta a tus colegas');
    texto($('mayor-premio'), mayor ? mayor.premio.nombre : 'Lidera la tabla de hoy');
  }

  function slidesActivos() {
    var hayPremios = NIVELES.some(function (n) { return n.premio && S360.prizes.get(n.premio); });
    return slides.filter(function (s) {
      var k = s.getAttribute('data-slide');
      if (k === 'productos') return PRODUCTOS.some(function (p) { return p.imagen; });
      if (k === 'premios') return hayPremios;
      return true;
    });
  }

  function mostrarSlide(i) {
    var lista = atr.orden;
    if (!lista.length) return;
    atr.i = (i + lista.length) % lista.length;
    var actual = lista[atr.i], clave = actual.getAttribute('data-slide');
    slides.forEach(function (s) {
      if (s === actual) { s.classList.remove('sale'); s.classList.add('on'); }
      else if (s.classList.contains('on')) { s.classList.remove('on'); s.classList.add('sale'); }
      else s.classList.remove('sale');
    });
    [].forEach.call($('puntos').children, function (p, k) { p.classList.toggle('on', k === atr.i); });

    var dura = 6500;
    if (clave === 'marca') pintarHero();
    if (clave === 'mejores') pintarMejores();
    if (clave === 'premios') pintarPremios();
    if (clave === 'productos') {
      var n = Math.min(3, PRODUCTOS.length);
      pintarProducto(atr.prod, false);
      for (var k = 1; k < n; k++) (function (k) { atr.paros.push(S360.screens.after(3000 * k, function () { pintarProducto(atr.prod + k, true); })); })(k);
      atr.paros.push(S360.screens.after(3000 * n - 50, function () { atr.prod += n; }));
      dura = 3000 * n;
    }
    atr.paros.push(S360.screens.after(dura, function () { mostrarSlide(atr.i + 1); }));
  }

  function iniciarAtraccion() {
    detenerAtraccion();
    atr.vivo = true;
    atr.orden = slidesActivos();
    var pts = $('puntos'); pts.innerHTML = '';
    atr.orden.forEach(function () { pts.appendChild(crear('i')); });
    slides.forEach(function (s) { s.classList.remove('on', 'sale'); });
    mostrarSlide(0);
  }
  function detenerAtraccion() {
    atr.vivo = false;
    atr.paros.forEach(function (p) { if (typeof p === 'function') p(); });
    atr.paros = [];
  }

  $('btn-jugar-ic').innerHTML = S360.icon('toque');
  $('atraccion').addEventListener('click', function () {
    if (S360.screens.current() !== 'atraccion' || entrando) return;
    comenzar();
  });

  /* ==========================================================================
     INICIO DE PARTIDA
     ========================================================================== */
  var partida = null, entrando = false;

  function comenzar() {
    if (!BANCO.length) { S360.toast('Agrega preguntas en config.js para poder jugar.', 'bad'); return; }
    if (S360.lead.when() === 'antes') {
      entrando = true;
      S360.lead.open({ guardar: false }).then(function (reg) {
        entrando = false;
        if (S360.screens.current() !== 'atraccion') return;
        if (!reg && C.registro.permitirOmitir === false) return;
        if (reg) S360.data.set('enCurso', reg);
        prepararPartida(reg);
      });
    } else prepararPartida(null);
  }

  function prepararPartida(reg) {
    partida = {
      registro: reg, preguntas: barajar(BANCO).slice(0, N), i: -1, puntos: 0, aciertos: 0,
      racha: 0, mejorRacha: 0, comodin: J.comodin !== false, tiempos: [], marcas: [],
      cerrada: false, respondida: true, premio: null, folio: '', nivel: null
    };
    if (J.mostrarReglas !== false) mostrarReglas(); else arrancarJuego();
  }

  /* ---------- Reglas ---------- */
  function mostrarReglas() {
    var pasos = [
      { ic: ICONOS.preguntas, t: N + (N === 1 ? ' pregunta' : ' preguntas') + ' al azar', s: 'Sobre ' + S360.brand.name() + ' y sus productos.' },
      { ic: S360.icon('reloj'), t: TIEMPO + ' segundos por pregunta', s: 'Entre más rápido respondas, más puntos ganas.' }
    ];
    if (partida.comodin) pasos.push({ ic: '50/50', t: 'Un comodín por partida', s: 'Elimina dos respuestas incorrectas cuando lo necesites.' });
    else pasos.push({ ic: ICONOS.rayo, t: 'Suma rachas', s: 'Cada acierto seguido vale puntos extra.' });
    var ol = $('pasos'); ol.innerHTML = ''; ol.style.setProperty('--n', pasos.length);
    pasos.forEach(function (p, i) {
      var li = crear('li', 's360-in'); li.style.setProperty('--i', i + 2);
      li.appendChild(crear('span', 'pasos__ic', p.ic));
      var d = crear('div'), b = crear('b'), s = crear('span');
      texto(b, p.t); texto(s, p.s); d.appendChild(b); d.appendChild(s); li.appendChild(d);
      ol.appendChild(li);
    });
    S360.screens.show('reglas');
    var barra = $('empezar-barra'); barra.classList.remove('corre'); void barra.offsetWidth;
    barra.style.setProperty('--dur', '9s'); barra.classList.add('corre');
    S360.screens.after(9000, arrancarJuego);
  }
  $('btn-empezar-ic').innerHTML = S360.icon('flecha');
  $('btn-empezar').addEventListener('click', arrancarJuego);

  function arrancarJuego() {
    if (!partida || partida.i >= 0) return;
    var seg = $('hud-seg'); seg.innerHTML = '';
    for (var k = 0; k < N; k++) seg.appendChild(crear('i'));
    texto($('hud-total'), N); texto($('hud-pts'), '0');
    $('hud-racha').hidden = true;
    $('btn-comodin').hidden = !partida.comodin;
    $('zona-comodin').classList.remove('oculto');
    $('retro').hidden = true;
    $('ops').innerHTML = '';
    S360.screens.show('juego');
    siguiente(true);
  }

  /* ==========================================================================
     PREGUNTAS
     ========================================================================== */
  var reloj = { raf: 0, t0: 0, ultimoSeg: -1 };
  var ARCO = 276.46;

  function siguiente(primera) {
    if (!partida) return;
    if (partida.i + 1 >= partida.preguntas.length) return terminar();
    var tab = $('tab');
    function poner() {
      if (!partida || S360.screens.current() !== 'juego') return;
      partida.i++;
      pintarPregunta();
      tab.classList.remove('cambia');
    }
    if (primera) { partida.i++; pintarPregunta(); return; }
    tab.classList.add('cambia');
    S360.sfx.play('whoosh');
    S360.screens.after(290, poner);
  }

  function pintarPregunta() {
    var q = partida.preguntas[partida.i], n = partida.i + 1;
    partida.respondida = false;
    partida.q = q;

    texto($('hud-n'), n);
    [].forEach.call($('hud-seg').children, function (s, k) {
      s.className = partida.marcas[k] === true ? 'ok' : partida.marcas[k] === false ? 'bad' : (k === partida.i ? 'actual' : '');
    });
    texto($('q-fantasma'), dos(n));
    texto($('q-tipo'), q.tipo === 'vf' ? 'Verdadero o falso' : q.tipo === 'fotos' ? '¿Cuál producto es?' : 'Opción múltiple');
    var qt = $('q-texto'); texto(qt, q.pregunta); qt.classList.toggle('larga', q.pregunta.length > 78);
    var caja = $('q-img');
    if (q.imagen) { var im = $('q-img-el'); im.style.animation = 'none'; im.src = q.imagen; void im.offsetWidth; im.style.animation = ''; caja.hidden = false; }
    else caja.hidden = true;
    $('q').classList.toggle('sin-img', !q.imagen);

    /* Opciones */
    var ops = $('ops'), lista;
    ops.innerHTML = ''; ops.className = 'ops'; ops.setAttribute('data-tipo', q.tipo);
    if (q.tipo === 'vf') {
      lista = [{ t: 'Verdadero', ok: q.respuesta === true, ic: 'check' }, { t: 'Falso', ok: q.respuesta === false, ic: 'x' }];
    } else if (q.tipo === 'fotos') {
      lista = barajar(q.opciones.map(function (p, k) { return { p: p, ok: k === 0 }; }));
    } else {
      lista = barajar(q.opciones.map(function (t, k) { return { t: t, ok: k === 0 }; }));
    }
    partida.ops = lista;
    lista.forEach(function (o, k) {
      var b = crear('button', 'op' + (q.tipo === 'fotos' ? ' op--foto' : q.tipo === 'vf' ? ' op--vf' : ''));
      b.type = 'button'; b.style.setProperty('--i', k);
      var letra = crear('span', 'op__letra', q.tipo === 'vf' ? S360.icon(o.ic) : LETRAS[k]);
      if (q.tipo === 'fotos') {
        var img = crear('img'); img.src = o.p.foto || o.p.imagen; img.alt = 'Opción ' + LETRAS[k]; img.draggable = false;
        b.appendChild(img); b.appendChild(letra);
        var nom = crear('span', 'op__nombre'); texto(nom, o.p.nombre); b.appendChild(nom);
        b.setAttribute('aria-label', 'Opción ' + LETRAS[k]);
      } else {
        b.appendChild(letra);
        var tx = crear('span', 'op__txt'); texto(tx, o.t); b.appendChild(tx);
      }
      b.addEventListener('click', function () { responder(k); });
      o.el = b; o.letra = letra;
      ops.appendChild(b);
    });

    /* Pie: comodín visible, retroalimentación oculta pero ya con su texto (reserva su espacio) */
    var retro = $('retro');
    retro.hidden = true; retro.className = 'retro';
    texto($('retro-veredicto'), '¡Correcto!'); texto($('retro-desglose'), '+0 pts');
    texto($('retro-dato'), q.dato || '');
    texto($('btn-sig-txt'), n >= partida.preguntas.length ? 'Ver resultado' : 'Siguiente');
    $('btn-sig-ic').innerHTML = S360.icon('flecha');
    $('sig-barra').classList.remove('corre');
    var zc = $('zona-comodin'), bc = $('btn-comodin');
    zc.classList.remove('oculto');
    if (partida.comodin) {
      var aplica = q.tipo !== 'vf';
      bc.disabled = !aplica;
      texto($('comodin-txt'), aplica ? 'Usar comodín' : 'No aplica en verdadero o falso');
    } else if (J.comodin !== false) {
      bc.disabled = true; texto($('comodin-txt'), 'Comodín usado');
    }

    /* Reloj */
    var r = $('reloj'); r.className = 'reloj';
    $('reloj-ic').innerHTML = '';
    texto($('reloj-n'), TIEMPO);
    $('reloj-arco').style.strokeDashoffset = '0';
    reloj.t0 = performance.now() + 450;          /* deja ver la pregunta antes de correr */
    reloj.ultimoSeg = -1;
    cancelAnimationFrame(reloj.raf);
    reloj.raf = requestAnimationFrame(tic);
    if (PRUEBA) window.__trivia = { correcta: lista.map(function (o) { return o.ok; }).indexOf(true), tipo: q.tipo, n: n, total: partida.preguntas.length, partida: partida };
  }

  function tic(ahora) {
    if (!partida || partida.respondida || S360.screens.current() !== 'juego') return;
    var t = Math.max(0, (ahora - reloj.t0) / 1000), resto = Math.max(0, TIEMPO - t);
    $('reloj-arco').style.strokeDashoffset = (ARCO * Math.min(1, t / TIEMPO)).toFixed(1);
    var s = Math.ceil(resto);
    if (s !== reloj.ultimoSeg) {
      reloj.ultimoSeg = s;
      texto($('reloj-n'), s);
      if (s <= 5 && s > 0) { $('reloj').classList.add('apura'); S360.sfx.play('tick', { tono: 1 + (5 - s) * 0.08 }); }
    }
    if (resto <= 0) return responder(-1);
    reloj.raf = requestAnimationFrame(tic);
  }

  /* ---------- Comodín 50/50 ---------- */
  $('btn-comodin').addEventListener('click', function () {
    if (!partida || partida.respondida || !partida.comodin || partida.q.tipo === 'vf') return;
    partida.comodin = false;
    var malas = barajar(partida.ops.filter(function (o) { return !o.ok && !o.fuera; }));
    malas.slice(0, Math.max(0, malas.length - 1)).slice(0, 2).forEach(function (o) { o.fuera = true; o.el.classList.add('is-off'); o.el.disabled = true; });
    S360.sfx.play('whoosh');
    this.disabled = true;
    texto($('comodin-txt'), 'Comodín usado');
  });

  /* ---------- Responder ---------- */
  function responder(k) {
    if (!partida || partida.respondida) return;
    var o = k >= 0 ? partida.ops[k] : null;
    if (o && o.fuera) return;
    partida.respondida = true;
    cancelAnimationFrame(reloj.raf);

    var q = partida.q, ahora = performance.now();
    var usado = Math.min(TIEMPO, Math.max(0, (ahora - reloj.t0) / 1000));
    var ok = !!(o && o.ok), gana = 0, vel = 0, rac = 0;
    partida.tiempos.push(usado);
    partida.marcas[partida.i] = ok;

    if (ok) {
      partida.aciertos++; partida.racha++;
      partida.mejorRacha = Math.max(partida.mejorRacha, partida.racha);
      vel = Math.round(P_VEL * (1 - usado / TIEMPO));
      rac = P_RACHA * (partida.racha - 1);
      gana = P_ACIERTO + vel + rac;
    } else partida.racha = 0;

    /* Marca las opciones */
    var ops = $('ops'); ops.classList.add('cerrada');
    partida.ops.forEach(function (x, i) {
      if (x.ok) { x.el.classList.add('is-ok'); if (q.tipo !== 'vf') x.letra.innerHTML = S360.icon('check'); }
      else if (i === k) { x.el.classList.add('is-bad'); if (q.tipo !== 'vf') x.letra.innerHTML = S360.icon('x'); S360.fx.shake(x.el); }
      else x.el.classList.add('is-dim');
    });

    /* Reloj → veredicto */
    var r = $('reloj'); r.className = 'reloj ' + (ok ? 'ok' : 'bad');
    $('reloj-ic').innerHTML = S360.icon(ok ? 'check' : k < 0 ? 'reloj' : 'x');
    [].forEach.call($('hud-seg').children, function (s, i) { if (i === partida.i) s.className = ok ? 'ok' : 'bad'; });

    /* Puntos y racha */
    if (ok) {
      var antes = partida.puntos; partida.puntos += gana;
      S360.fx.countUp($('hud-pts'), partida.puntos, { desde: antes, duracion: 700, sonido: false });
      var mas = $('hud-mas'); texto(mas, '+' + gana); mas.classList.remove('sube'); void mas.offsetWidth; mas.classList.add('sube');
      S360.sfx.play('ok');
      if (partida.racha >= 2) S360.sfx.play('coin', { retraso: 0.18, tono: 1 + partida.racha * 0.06 });
    } else S360.sfx.play('bad');
    var hr = $('hud-racha');
    if (partida.racha >= 2) {
      $('hud-racha-ic').innerHTML = ICONOS.rayo; texto($('hud-racha-n'), '×' + partida.racha);
      hr.hidden = false; S360.fx.pop(hr);
    } else hr.hidden = true;

    /* Retroalimentación */
    var retro = $('retro');
    $('retro-ic').innerHTML = S360.icon(ok ? 'check' : k < 0 ? 'reloj' : 'x');
    texto($('retro-veredicto'), ok ? '¡Correcto!' : k < 0 ? 'Se acabó el tiempo' : 'Respuesta incorrecta');
    var partes;
    if (ok) {
      partes = ['+' + gana + ' pts'];
      if (vel > 0) partes.push(vel + ' por velocidad');
      if (rac > 0) partes.push(rac + ' por racha');
    } else {
      var buena = partida.ops.filter(function (x) { return x.ok; })[0];
      partes = ['Respuesta correcta: ' + (q.tipo === 'fotos' ? buena.p.nombre : buena.t)];
    }
    texto($('retro-desglose'), partes.join('  ·  '));
    $('zona-comodin').classList.add('oculto');
    retro.hidden = false; retro.className = 'retro entra ' + (ok ? 'ok' : 'bad');

    var barra = $('sig-barra'); barra.classList.remove('corre'); void barra.offsetWidth;
    var espera = SEG_DATO + (q.dato ? Math.min(4, q.dato.length / 60) : -2);
    if (PRUEBA) espera = Math.min(espera, 3);
    barra.style.setProperty('--dur', espera + 's'); barra.classList.add('corre');
    partida.paroAuto = S360.screens.after(espera * 1000, avanzar);
    partida.listoEn = performance.now() + 350;     /* evita que un doble toque brinque el dato */
  }

  function avanzar() {
    if (!partida || !partida.respondida || partida.cerrada) return;
    if (performance.now() < (partida.listoEn || 0)) return;
    if (partida.paroAuto) { partida.paroAuto(); partida.paroAuto = null; }
    partida.respondida = false;     /* candado hasta que pinte la siguiente */
    partida.listoEn = Infinity;
    siguiente(false);
  }
  $('btn-sig').addEventListener('click', avanzar);

  /* ==========================================================================
     RESULTADO
     ========================================================================== */
  function terminar() {
    if (!partida || partida.cerrada) return;
    partida.cerrada = true; partida.respondida = true;
    cancelAnimationFrame(reloj.raf);
    var iN = nivelPara(partida.puntos), nivel = NIVELES[iN];
    partida.iNivel = iN; partida.nivel = nivel;
    var premio = premioPara(iN);
    partida.premioPosible = premio;

    var tieneReg = !!partida.registro, cuando = S360.lead.when();
    var pideReg = cuando === 'despues' && !tieneReg;
    var exigeReg = (!C.canje || C.canje.requiereRegistro !== false) && cuando !== 'nunca';
    if (premio) {
      if (!exigeReg || tieneReg) { asignarPremio(); if (!partida.premio) premio = null; }   /* se asigna aquí mismo */
      else if (!pideReg) premio = null;                                                    /* omitió el registro antes de jugar */
    }
    partida.premioPosible = premio;

    var res = document.querySelector('.res');
    res.classList.toggle('gana', iN === 0);
    texto($('res-pts'), '0');
    $('res-medalla').innerHTML = '<span>' + (iN === 0 ? S360.icon('trofeo') : ICONOS.medalla) + '</span>';
    texto($('res-nivel'), nivel.nombre);
    texto($('res-msg'), nivel.mensaje || '');
    texto($('res-aciertos'), partida.aciertos + '/' + partida.preguntas.length);
    texto($('res-racha'), partida.mejorRacha);
    var prom = partida.tiempos.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, partida.tiempos.length);
    texto($('res-tiempo'), prom.toFixed(1) + ' s');

    /* Medidor de niveles */
    var marcas = $('medidor-marcas'); marcas.innerHTML = '';
    NIVELES.slice().reverse().forEach(function (n) {
      var s = crear('span', partida.puntos >= puntosDe(n) ? 'on' : ''); texto(s, n.nombre);
      s.style.left = Math.min(100, num(n.desde, 0)) + '%';
      marcas.appendChild(s);
    });
    var fill = $('medidor-fill'); fill.style.transition = 'none'; fill.style.transform = 'scaleX(0)'; void fill.offsetWidth; fill.style.transition = '';

    /* Premio */
    var caja = $('res-premio');
    if (premio) {
      caja.hidden = false;
      $('res-premio-ic').innerHTML = S360.icon('regalo');
      texto($('res-premio-et'), partida.premio ? 'Ganaste' : 'Tu premio');
      texto($('res-premio-nombre'), premio.nombre);
      texto($('res-premio-nota'), partida.premio ? '' : (pideReg ? T.premioSinRegistro : ''));
    } else caja.hidden = true;
    $('btn-continuar-ic').innerHTML = S360.icon('flecha');

    S360.screens.show('resultado');
    S360.screens.after(480, function () {
      fill.style.transform = 'scaleX(' + Math.min(1, partida.puntos / Math.max(1, MAXIMO)).toFixed(3) + ')';
      S360.fx.countUp($('res-pts'), partida.puntos, { duracion: 1500 }).then(function () {
        if (S360.screens.current() !== 'resultado' || !partida) return;
        if (iN === 0) { S360.sfx.play('win'); S360.fx.confetti({ cantidad: 220, duracion: 4200 }); }
        else if (iN < NIVELES.length - 1) { S360.sfx.play('win'); S360.fx.confetti({ cantidad: 90, duracion: 2600 }); }
        else S360.sfx.play('ok');
      });
    });
    if (PRUEBA) window.__trivia = { fin: true, puntos: partida.puntos, nivel: nivel.id, partida: partida };
  }

  function asignarPremio() {
    if (!partida || partida.premio || !partida.premioPosible) return;
    var correo = partida.registro && partida.registro.correo;
    if (correo && yaCanjeo(correo)) { partida.repetido = true; return; }
    var dado = S360.prizes.give(partida.premioPosible.id) || (function () { var p = premioPara(partida.iNivel); return p ? S360.prizes.give(p.id) : null; })();
    if (!dado) return;
    partida.premio = dado;
    partida.folio = folioNuevo();
    if (correo) marcarCanje(correo, partida.folio);
  }

  /* Guarda la partida (y el registro pendiente) una sola vez, pase lo que pase. */
  function cerrarPartida(estado) {
    if (!partida || partida.guardada) return;
    if (partida.i < 0) {                 /* se registró pero no llegó a jugar */
      if (partida.registro) { S360.data.saveLead(datosLead({ resultado: 'No jugó' })); S360.data.set('enCurso', null); }
      partida.guardada = true; return;
    }
    partida.guardada = true;
    var extra = {
      puntos: partida.puntos, aciertos: partida.aciertos, preguntas: partida.preguntas.length,
      nivel: partida.nivel ? partida.nivel.nombre : '', premio: partida.premio ? partida.premio.nombre : '',
      folio: partida.folio || '', resultado: estado || 'Terminada'
    };
    var jugada = { correo: partida.registro ? partida.registro.correo : '' }, k;
    for (k in extra) jugada[k] = extra[k];
    S360.data.savePlay(jugada);
    if (partida.registro && !partida.registro.guardado) {
      S360.data.saveLead(datosLead(extra));
      partida.registro.guardado = true;
    }
    S360.data.set('enCurso', null);
  }
  function datosLead(extra) {
    var o = {}, r = partida.registro, k;
    for (k in r) if (k !== 'id' && k !== 'fecha' && k !== 'dia' && k !== 'hora' && k !== 'guardado') o[k] = r[k];
    for (k in extra) o[k] = extra[k];
    return o;
  }

  $('btn-continuar').addEventListener('click', function () {
    if (!partida || !partida.cerrada || partida.enRegistro) return;
    if (S360.lead.when() === 'despues' && !partida.registro) {
      partida.enRegistro = true;
      S360.lead.open({ guardar: false }).then(function (reg) {
        if (!partida) return;
        partida.enRegistro = false;
        if (S360.screens.current() !== 'resultado') return;
        if (reg) { partida.registro = reg; asignarPremio(); }
        else if (C.canje && C.canje.requiereRegistro === false) asignarPremio();
        mostrarCanje();
      });
    } else mostrarCanje();
  });

  /* ==========================================================================
     CANJE + MEJORES
     ========================================================================== */
  function mostrarCanje() {
    if (!partida) return S360.screens.goHome();
    cerrarPartida('Terminada');
    var p = partida, boleto = $('boleto'), tiene = !!p.premio;
    boleto.classList.toggle('sin-premio', !tiene);
    texto($('boleto-et'), 'Nivel ' + p.nivel.nombre);
    if (tiene) {
      texto($('boleto-titulo'), T.canjeTitulo);
      texto($('boleto-premio'), p.premio.nombre);
      texto($('boleto-texto'), T.canjeTexto);
      texto($('folio'), p.folio);
      var caja = $('qr'); caja.innerHTML = '';
      var url = C.canje && C.canje.url ? String(C.canje.url).replace('{folio}', encodeURIComponent(p.folio)) : '';
      var contenido = url || (S360.brand.name() + ' | Folio ' + p.folio + ' | ' + p.premio.nombre + ' | Nivel ' + p.nivel.nombre);
      var lado = Math.round(Math.max(96, Math.min(240, Math.min(innerWidth, innerHeight) * 0.2)));
      try { caja.appendChild(S360.qr(contenido, lado)); } catch (e) { try { caja.appendChild(S360.qr(p.folio, lado)); } catch (e2) { caja.hidden = true; } }
    } else {
      texto($('boleto-titulo'), T.sinPremioTitulo);
      texto($('boleto-premio'), '');
      texto($('boleto-texto'), p.repetido ? 'Hoy ya recibiste tu premio con este correo. Tu puntaje sí cuenta para la tabla.' : T.sinPremioTexto);
    }
    var nombre = p.registro && p.registro.nombre ? p.registro.nombre : 'Visitante';
    var mio = S360.leaderboard.add(nombre, p.puntos);
    S360.leaderboard.render($('tabla'), { n: innerHeight < 900 ? 3 : 5, resaltar: mio.id });
    $('btn-otra').hidden = J.jugarDeNuevo === false;
    partida = null;
    S360.screens.show('canje');
    if (tiene) { S360.sfx.play('coin'); }
    S360.idle.set(tiene ? Math.max(num(C.inactividad, 45), 60) : null);
  }
  S360.screens.onHide('canje', function () { S360.idle.set(null); });
  $('btn-terminar').addEventListener('click', function () { S360.screens.goHome(); });
  $('btn-otra').addEventListener('click', function () { if (S360.screens.current() === 'canje') prepararPartida(null); });

  /* ==========================================================================
     CICLO DE VIDA
     ========================================================================== */
  S360.screens.onShow('atraccion', function () { partida = null; entrando = false; iniciarAtraccion(); });
  S360.screens.onHide('atraccion', detenerAtraccion);
  S360.screens.onHide('resultado', function (id, sig) { if (sig !== 'canje' && partida) { cerrarPartida('Terminada'); partida = null; } });
  S360.screens.onHide('juego', function (id, sig) { cancelAnimationFrame(reloj.raf); if (sig !== 'resultado' && partida) { cerrarPartida('Sin terminar'); partida = null; } });
  S360.screens.onHide('reglas', function (id, sig) { if (sig !== 'juego' && partida) { cerrarPartida('Sin terminar'); partida = null; } });
  S360.idle.onTimeout(function () {
    if (partida) { if (partida.cerrada && !partida.premio && partida.registro) asignarPremio(); cerrarPartida(partida.cerrada ? 'Terminada' : 'Sin terminar'); }
    partida = null; entrando = false;
    cancelAnimationFrame(reloj.raf);
  });

  /* Si la página se recargó a media partida con un registro tomado, no se pierde. */
  (function recuperar() {
    var r = S360.data.get('enCurso', null);
    if (r && r.correo) {
      var o = {}, k;
      for (k in r) if (k !== 'id' && k !== 'fecha' && k !== 'dia' && k !== 'hora') o[k] = r[k];
      o.resultado = 'Sin terminar';
      S360.data.saveLead(o);
    }
    if (r) S360.data.set('enCurso', null);
  })();

  /* Seguro extra: la página nunca debe quedar desplazada. */
  document.addEventListener('scroll', function (e) {
    var t = e.target;
    if (t === document || t === document.body || t === document.documentElement) { document.documentElement.scrollTop = 0; document.body.scrollTop = 0; }
  }, true);

  precargar();
  if (S360.screens.current() === 'atraccion' && !atr.vivo) iniciarAtraccion();
})();
