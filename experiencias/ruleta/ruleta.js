/* ==========================================================================
   RULETA DE PREMIOS · reglas y pantallas
   Todo lo personalizable vive en config.js. Este archivo no se edita por cliente.
   ========================================================================== */
(function () {
  'use strict';

  var C = window.S360_CONFIG || {};
  /* El kit distingue premios reales con "esPremio": se deduce del tipo de cada gajo. */
  (C.premios || []).forEach(function (p) {
    if (!p.tipo) p.tipo = p.esPremio === false ? 'gracias' : 'premio';
    p.esPremio = p.tipo === 'premio';
    if (p.tipo !== 'premio') p.existencias = null;
    if (p.peso === undefined) p.peso = 1;
  });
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

  var $ = function (id) { return document.getElementById(id); };
  var T = C.textos || {}, R = C.ruleta || {}, Q = C.pregunta || {}, K = C.canje || {};
  var PRUEBA = /[?&]prueba=1\b/.test(location.search);
  var REDUCIDO = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var Rueda = window.S360Rueda;

  function texto(el, t) { el.textContent = t === undefined || t === null ? '' : String(t); }
  function crear(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function hoy() { var d = new Date(); return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
  function barajar(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function folioNuevo() {
    var abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', s = '';
    for (var i = 0; i < 5; i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
    var pre = String(K.prefijo || 'RP').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    return (pre ? pre + '-' : '') + s;
  }
  function vars() {
    var cs = getComputedStyle(document.body);
    function v(n, d) { return (cs.getPropertyValue(n) || d).trim() || d; }
    return { primario: v('--b', '#4f7dff'), acento: v('--g', '#c9a45a'), fondo: v('--bg', '#060b18'), tarjeta: v('--card', '#0f1a36') };
  }

  /* ==========================================================================
     GAJOS: se arman con los premios y sus existencias actuales
     ========================================================================== */
  var MODO_AGOTADO = R.agotado === 'reemplazar' ? 'reemplazar' : 'marcar';
  var SIGUE = { id: '__sigue', nombre: R.textoReemplazo || 'Sigue participando', corto: R.textoReemplazo || 'Sigue participando', tipo: 'gracias', icono: 'gracias', sintetico: true };

  function armarGajos() {
    var lista = S360.prizes.list().slice(0, 12), base = lista.slice();
    while (lista.length && lista.length < 6) lista = lista.concat(base);     /* mínimo 6 gajos */
    lista = lista.slice(0, 12);
    return lista.map(function (p) {
      if (p.agotado && MODO_AGOTADO === 'reemplazar') return { id: p.id, de: p.id, nombre: SIGUE.nombre, corto: SIGUE.corto, tipo: 'gracias', icono: 'gracias', reemplazo: true };
      return { id: p.id, nombre: p.nombre, corto: p.corto, tipo: p.tipo, icono: p.icono, imagen: p.imagen, color: p.color, mayor: !!p.mayor, agotado: !!p.agotado };
    });
  }

  /* ==========================================================================
     SORTEO: se decide ANTES de animar. Devuelve { premio, tipo, gajo }
     ========================================================================== */
  function sortear(sinOtra) {
    var gajos = ruedaJuego.gajos, elegido = null, sintetico = false;
    function filtro(p) { return !(sinOtra && p.tipo === 'otra'); }
    if (MODO_AGOTADO === 'reemplazar') {
      /* Los agotados conservan su probabilidad, pero ahora valen "Sigue participando". */
      var todos = S360.prizes.list().filter(function (p) { return num(p.peso, 1) > 0 && filtro(p); });
      var total = todos.reduce(function (s, p) { return s + num(p.peso, 1); }, 0), r = Math.random() * total;
      for (var i = 0; i < todos.length; i++) { r -= num(todos[i].peso, 1); if (r < 0) { elegido = todos[i]; break; } }
      if (!elegido) elegido = todos[todos.length - 1] || null;
      if (elegido && elegido.agotado) sintetico = true;
    } else {
      elegido = S360.prizes.draw({ descontar: false, filtro: filtro });      /* nunca devuelve agotados */
    }
    if (!elegido) return null;
    /* Gajos donde puede caer: los de ese premio (si la lista se repitió hay varios). */
    var candidatos = [];
    gajos.forEach(function (g, i) {
      if (sintetico ? (g.reemplazo && g.de === elegido.id) : (g.id === elegido.id && !g.agotado && !g.reemplazo)) candidatos.push(i);
    });
    if (!candidatos.length) return null;
    return {
      premio: sintetico ? SIGUE : elegido, tipo: sintetico ? 'gracias' : elegido.tipo,
      gajo: candidatos[Math.floor(Math.random() * candidatos.length)]
    };
  }
  function hayAlgoQueGanar() { return !!sortear(false); }

  /* ==========================================================================
     PARTICIPANTES: un giro por correo al día
     ========================================================================== */
  function participantes() { var p = S360.data.get('participantes', null); return p && p.dia === hoy() && p.correos ? p : { dia: hoy(), correos: {} }; }
  function yaParticipo(correo) { return R.unGiroPorCorreo === false || !correo ? null : (participantes().correos[String(correo).trim().toLowerCase()] || null); }
  function marcarParticipacion(correo, dato) {
    if (!correo) return;
    var p = participantes(); p.correos[String(correo).trim().toLowerCase()] = dato; S360.data.set('participantes', p);
  }
  function avisarYaParticipo(previo) {
    var t = T.yaParticipoTexto;
    if (previo && previo.folio) t += '\n\n' + String(T.yaParticipoConPremio || '').replace('{premio}', previo.premio).replace('{folio}', previo.folio);
    return S360.modal.open({ titulo: T.yaParticipoTitulo, texto: t, botones: [{ texto: 'Entendido', valor: true }], ancho: 720 });
  }

  /* ==========================================================================
     RUEDAS
     ========================================================================== */
  var ultimoTic = 0;
  function tic(v) {
    var ahora = performance.now();
    if (ahora - ultimoTic < 42) return;
    ultimoTic = ahora;
    S360.sfx.play('tick', { tono: 0.85 + Math.min(0.5, v * 0.03) });
  }
  var paleta = vars();
  var ruedaAtr = new Rueda($('rueda-atr'), { paleta: paleta, reposo: REDUCIDO ? 0 : 0.16, alTic: null });
  var ruedaJuego = new Rueda($('rueda'), { paleta: paleta, alTic: tic });
  function refrescarGajos() { var g = armarGajos(); ruedaAtr.fijarGajos(g); ruedaJuego.fijarGajos(g); }
  refrescarGajos();

  /* ==========================================================================
     ESTADO
     ========================================================================== */
  var turno = null;          /* { reg, extras, girando, intentos } */
  var entrando = false;

  /* ---------- Atracción ---------- */
  var cinta = { i: 0, lista: [] };
  function pintarCinta() {
    var el = $('cinta');
    if (!cinta.lista.length) { el.hidden = true; return; }
    var p = cinta.lista[cinta.i % cinta.lista.length];
    el.classList.add('cambia');
    S360.screens.after(260, function () {
      $('cinta-ic').innerHTML = p.imagen ? '<img src="' + encodeURI(p.imagen) + '" alt="">' : Rueda.icono(p.icono);
      texto($('cinta-et'), p.mayor ? T.premioMayorEtiqueta : 'Puedes ganar');
      texto($('cinta-nombre'), p.nombre);
      el.classList.toggle('mayor', !!p.mayor);
      el.classList.remove('cambia');
    });
    cinta.i++;
  }
  function iniciarAtraccion() {
    turno = null; entrando = false;
    refrescarGajos();
    cinta.lista = S360.prizes.list().filter(function (p) { return p.tipo === 'premio' && !p.agotado; })
      .sort(function (a, b) { return (b.mayor ? 1 : 0) - (a.mayor ? 1 : 0); });
    cinta.i = 0; pintarCinta();
    S360.screens.every(2800, pintarCinta);
    ruedaAtr.iniciar();
  }
  $('btn-participar-ic').innerHTML = S360.icon('toque');
  $('atraccion').addEventListener('click', function () {
    if (S360.screens.current() !== 'atraccion' || entrando) return;
    comenzar();
  });

  function comenzar() {
    refrescarGajos();
    if (!hayAlgoQueGanar()) { S360.modal.open({ titulo: T.agotadoTitulo, texto: T.agotadoTexto, botones: [{ texto: 'Entendido', valor: true }] }); return; }
    if (S360.lead.when() === 'antes') {
      entrando = true;
      S360.lead.open({ guardar: false }).then(function (reg) {
        entrando = false;
        if (S360.screens.current() !== 'atraccion') return;
        if (!reg) { if (C.registro.permitirOmitir === false) return; return abrirTurno(null); }
        var previo = yaParticipo(reg.correo);
        if (previo) { avisarYaParticipo(previo); return; }
        S360.data.set('enCurso', { reg: reg, t: Date.now() });
        abrirTurno(reg);
      });
    } else abrirTurno(null);
  }

  function abrirTurno(reg) {
    turno = { reg: reg, extras: 0, girando: false, intentos: Math.max(1, num(Q.intentos, 2)), vistas: [] };
    if (Q.activa && Array.isArray(Q.banco) && Q.banco.length) mostrarPregunta(); else mostrarJuego();
  }

  /* ---------- Pregunta para ganar el giro ---------- */
  function mostrarPregunta() {
    var libres = Q.banco.filter(function (q) { return turno.vistas.indexOf(q) < 0; });
    if (!libres.length) libres = Q.banco;
    var q = libres[Math.floor(Math.random() * libres.length)];
    turno.vistas.push(q); turno.respondida = false;
    texto($('preg-et'), Q.titulo || 'Responde y gana tu giro');
    texto($('preg-texto'), q.pregunta);
    texto($('preg-nota'), turno.intentos > 1 ? 'Tienes ' + turno.intentos + ' oportunidades.' : 'Última oportunidad.');
    var ops = $('preg-ops'); ops.innerHTML = '';
    barajar(q.opciones.map(function (t, i) { return { t: t, ok: i === 0 }; })).forEach(function (o, i) {
      var b = crear('button', 'op'); b.type = 'button';
      b.appendChild(crear('span', 'op__letra', 'ABCDEF'.charAt(i)));
      var s = crear('span', 'op__txt'); texto(s, o.t); b.appendChild(s);
      b.addEventListener('click', function () {
        if (!turno || turno.respondida) return;
        turno.respondida = true;
        ops.classList.add('cerrada');
        b.classList.add(o.ok ? 'is-ok' : 'is-bad');
        b.firstChild.innerHTML = S360.icon(o.ok ? 'check' : 'x');
        if (o.ok) {
          S360.sfx.play('ok'); texto($('preg-nota'), '¡Correcto! La ruleta es tuya.');
          S360.screens.after(900, mostrarJuego);
        } else {
          S360.sfx.play('bad'); S360.fx.shake(b); turno.intentos--;
          if (turno.intentos > 0) { texto($('preg-nota'), 'No es correcto. Va otra pregunta.'); S360.screens.after(1300, function () { ops.classList.remove('cerrada'); mostrarPregunta(); }); }
          else { texto($('preg-nota'), 'No es correcto.'); S360.screens.after(1300, function () { cerrarSinGiro('No acertó la pregunta'); S360.screens.show('gracias'); }); }
        }
      });
      ops.appendChild(b);
    });
    if (PRUEBA) window.__pregunta = { correcta: [].map.call(ops.children, function (b, i) { return i; }).filter(function (i) { return ops.children[i].querySelector('.op__txt').textContent === q.opciones[0]; })[0] };
    if (S360.screens.current() !== 'pregunta') S360.screens.show('pregunta');
  }

  /* ---------- Juego ---------- */
  function mostrarJuego() {
    refrescarGajos();
    var nombre = turno && turno.reg && turno.reg.nombre ? String(turno.reg.nombre).trim().split(/\s+/)[0] : '';
    texto($('jg-et'), T.etiqueta);
    texto($('jg-titulo'), nombre ? T.juegoTitulo + ', ' + nombre : T.juegoTitulo);
    texto($('jg-texto'), R.lanzarConDedo === false ? 'Presiona el botón para girar la ruleta.' : T.juegoTexto);
    botonGirar(true);
    ruedaJuego.a = ruedaAtr.a; ruedaJuego.fiesta = 0;
    S360.screens.show('juego');
  }
  function botonGirar(listo) {
    var b = $('btn-girar');
    b.disabled = !listo;
    b.classList.toggle('s360-btn--latido', !!listo);
    $('btn-girar-ic').innerHTML = S360.icon('recargar');
    texto($('btn-girar-txt'), listo ? T.girar : T.girando);
  }
  function puedeGirar() { return !!turno && !turno.girando && S360.screens.current() === 'juego' && !S360.lead.isOpen(); }

  function girar(op) {
    if (!puedeGirar()) return;
    op = op || {};
    refrescarGajos();
    var res = sortear(turno.extras >= Math.max(0, num(R.girosExtraMaximos, 2)));
    if (!res) { S360.modal.open({ titulo: T.agotadoTitulo, texto: T.agotadoTexto, botones: [{ texto: 'Entendido', valor: true }] }).then(function () { S360.screens.goHome(); }); return; }
    turno.girando = true; turno.resultado = res;
    botonGirar(false);
    S360.idle.pause();
    /* Con registro previo (o sin registro), el premio queda apartado y guardado desde este momento:
       si la página se recarga a medio giro, la persona no pierde su premio. */
    if (res.tipo !== 'otra' && (turno.reg || S360.lead.when() !== 'despues')) comprometer();
    S360.sfx.play('spin');
    var dur = lim(num(R.duracion, 8), 5, 12) * (0.92 + Math.random() * 0.16);
    if (REDUCIDO) dur = 1.4;
    if (PRUEBA) dur = 0.12;
    ruedaJuego.girarA(res.gajo, { duracion: dur, direccion: op.direccion, velocidad: op.velocidad }).then(function (detenido) {
      S360.idle.resume(); S360.idle.reset();
      if (!turno) return;
      turno.girando = false; turno.detenido = detenido;
      if (S360.screens.current() !== 'juego') return;
      S360.screens.after(PRUEBA ? 0 : 650, resolver);
    });
  }
  function lim(x, a, b) { return Math.max(a, Math.min(b, x)); }

  $('btn-girar').addEventListener('click', function () { girar(); });
  if (R.lanzarConDedo !== false) {
    ruedaJuego.arrastre({
      puede: puedeGirar,
      alSoltar: function (w) {
        if (!puedeGirar()) return;
        if (Math.abs(w) < 2.6) { if (Math.abs(w) > 0.4) S360.toast(T.lanzaMasFuerte, 'info'); return; }
        girar({ direccion: w > 0 ? 1 : -1, velocidad: Math.abs(w) });
      }
    });
  }

  /* Aparta el premio (descuenta existencia), genera folio y guarda registro + partida. Una sola vez. */
  function comprometer() {
    if (!turno || turno.comprometido) return true;
    var res = turno.resultado, reg = turno.reg, premio = res.premio;
    if (res.tipo === 'premio') {
      var dado = S360.prizes.give(premio.id);
      if (!dado) return false;
      turno.folio = folioNuevo();
    }
    turno.comprometido = true;
    var extra = { premio: res.tipo === 'premio' ? premio.nombre : '', resultado: res.tipo === 'premio' ? 'Ganó premio' : 'Sin premio', folio: turno.folio || '', entregado: res.tipo === 'premio' ? 'Pendiente' : '' };
    var jugada = { correo: reg ? reg.correo : '' }, k;
    for (k in extra) jugada[k] = extra[k];
    turno.jugada = S360.data.savePlay(jugada);
    if (reg) {
      var o = {}; for (k in reg) if (k !== 'id' && k !== 'fecha' && k !== 'dia' && k !== 'hora') o[k] = reg[k];
      for (k in extra) if (k !== 'entregado') o[k] = extra[k];
      S360.data.saveLead(o);
      marcarParticipacion(reg.correo, { folio: turno.folio || '', premio: extra.premio });
    }
    S360.data.set('enCurso', null);
    if (res.tipo === 'premio') S360.data.set('pendiente', { folio: turno.folio, premio: premio.nombre, id: premio.id, mayor: !!premio.mayor, icono: premio.icono, imagen: premio.imagen || '', nombre: reg ? reg.nombre : '', t: Date.now(), jugada: turno.jugada.id });
    return true;
  }
  /* Registro tomado pero sin giro (abandono, pregunta fallada): el contacto no se pierde. */
  function cerrarSinGiro(motivo) {
    if (!turno || turno.comprometido) return;
    turno.comprometido = true;
    if (turno.reg) {
      var o = {}, k; for (k in turno.reg) if (k !== 'id' && k !== 'fecha' && k !== 'dia' && k !== 'hora') o[k] = turno.reg[k];
      o.premio = ''; o.resultado = motivo; o.folio = '';
      S360.data.saveLead(o);
      if (motivo !== 'No giró') marcarParticipacion(turno.reg.correo, { folio: '', premio: '' });
    }
    S360.data.set('enCurso', null);
  }

  function resolver() {
    if (!turno || !turno.resultado) return;
    var res = turno.resultado;
    if (PRUEBA) window.__ultimo = { sorteado: res.premio.id, tipo: res.tipo, gajo: res.gajo, detenido: turno.detenido };
    if (res.tipo === 'otra') {
      turno.extras++; turno.resultado = null;
      S360.sfx.play('coin'); S360.fx.confetti({ cantidad: 50, duracion: 1600 });
      ruedaJuego.fiesta = 1.6;
      texto($('jg-titulo'), T.otraTitulo); texto($('jg-texto'), T.otraTexto);
      botonGirar(true);
      return;
    }
    if (res.tipo === 'premio' && !turno.comprometido) {            /* registro después de girar */
      S360.lead.open({ guardar: false, titulo: 'Regístrate para recibir tu premio' }).then(function (reg) {
        if (!turno || S360.screens.current() !== 'juego') return;
        if (!reg) { turno = null; S360.screens.show('gracias'); return; }
        var previo = yaParticipo(reg.correo);
        if (previo) { turno = null; avisarYaParticipo(previo).then(function () { S360.screens.goHome(); }); return; }
        turno.reg = reg;
        if (!comprometer()) { turno = null; S360.screens.show('gracias'); return; }
        mostrarPremio();
      });
      return;
    }
    if (!turno.comprometido) comprometer();
    if (res.tipo === 'premio') mostrarPremio();
    else { S360.sfx.play('whoosh'); turno = null; S360.screens.show('gracias'); }
  }

  /* ---------- Premio ---------- */
  function mostrarPremio(pend) {
    pend = pend || S360.data.get('pendiente', null);
    if (!pend) return S360.screens.goHome();
    var mayor = !!pend.mayor;
    $('premio').classList.toggle('mayor', mayor);
    $('pr-ic').innerHTML = pend.imagen ? '<img src="' + encodeURI(pend.imagen) + '" alt="">' : Rueda.icono(pend.icono);
    texto($('pr-et'), mayor ? T.premioMayorEtiqueta : T.premioEtiqueta);
    texto($('pr-nombre'), pend.premio);
    var primer = pend.nombre ? String(pend.nombre).trim().split(/\s+/)[0] : '';
    texto($('pr-para'), primer ? '¡Felicidades, ' + primer + '!' : '¡Felicidades!');
    texto($('pr-folio'), pend.folio);
    var d = new Date(pend.t);
    texto($('pr-hora'), 'Hoy, ' + dos(d.getHours()) + ':' + dos(d.getMinutes()) + ' h');
    $('pase-ic').innerHTML = S360.icon('regalo');
    $('btn-entregado-ic').innerHTML = S360.icon('check');
    var caja = $('pr-qr'); caja.innerHTML = ''; caja.hidden = false;
    var url = K.url ? String(K.url).replace('{folio}', encodeURIComponent(pend.folio)) : '';
    var lado = Math.round(Math.max(104, Math.min(250, Math.min(innerWidth, innerHeight) * 0.21)));
    try { caja.appendChild(S360.qr(url || (S360.brand.name() + ' | Folio ' + pend.folio + ' | ' + pend.premio), lado)); }
    catch (e) { try { caja.appendChild(S360.qr(pend.folio, lado)); } catch (e2) { caja.hidden = true; } }
    turno = null;
    S360.screens.show('premio');
    S360.idle.set(Math.max(30, num(K.segundosPantalla, 180)));
    if (PRUEBA) return;
    /* Celebración proporcional al premio */
    S360.screens.after(350, function () {
      S360.sfx.play('win');
      if (mayor) {
        S360.fx.confetti({ cantidad: 260, duracion: 5200 });
        S360.screens.after(900, function () { S360.fx.confetti({ cantidad: 160, duracion: 4200, origen: { x: 0.5, y: 0.35 } }); S360.sfx.play('coin'); });
        S360.screens.after(1700, function () { S360.sfx.play('win', { tono: 1.2 }); });
      } else S360.fx.confetti({ cantidad: 110, duracion: 3000 });
    });
  }
  /* Botón del personal. Por defecto hay que mantenerlo presionado 1.5 s para que un visitante
     no lo active por accidente (canje.confirmar: 'mantener' | 'toque'), igual que en Raspa y gana. */
  (function botonPersonal() {
    var b = $('btn-entregado'), reloj = 0, hecho = false, toque = K.confirmar === 'toque';
    function entregar() {
      if (hecho || S360.screens.current() !== 'premio') return;
      hecho = true;
      var pend = S360.data.get('pendiente', null);
      if (pend) {
        var e = S360.data.get('entregas', []); if (!Array.isArray(e)) e = [];
        e.push({ folio: pend.folio, premio: pend.premio, dia: hoy(), hora: new Date().toTimeString().slice(0, 8) });
        S360.data.set('entregas', e.slice(-2000));
      }
      S360.data.set('pendiente', null);
      b.classList.remove('is-hold'); b.classList.add('is-ok');
      texto($('btn-entregado-t'), 'Entrega registrada');
      S360.sfx.play('ok'); S360.toast('Premio entregado.' + (pend ? ' Folio ' + pend.folio : ''), 'ok');
      S360.screens.after(1400, S360.screens.goHome);
    }
    function cancelar() { clearTimeout(reloj); reloj = 0; b.classList.remove('is-hold'); }
    S360.screens.onShow('premio', function () {
      hecho = false; cancelar(); b.classList.remove('is-ok');
      texto($('btn-entregado-t'), T.entregado || 'Premio entregado');
      texto($('pr-nota'), toque ? (T.entregadoNota || 'Botón para el personal del stand') : (T.entregadoNotaMantener || 'Personal del stand: mantén presionado para confirmar la entrega'));
    });
    S360.screens.onHide('premio', cancelar);
    if (toque) { b.addEventListener('click', entregar); return; }
    b.addEventListener('pointerdown', function () {
      if (hecho) return;
      cancelar(); b.classList.add('is-hold'); S360.sfx.play('tick');
      reloj = setTimeout(function () { reloj = 0; entregar(); }, 1500);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, cancelar); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  })();
  S360.screens.onHide('premio', function () { S360.idle.set(null); S360.data.set('pendiente', null); });

  /* ---------- Gracias ---------- */
  $('gr-ic').innerHTML = Rueda.icono('gracias');
  S360.screens.onShow('gracias', function () {
    turno = null;
    var b = $('gracias-barra'); b.classList.remove('corre'); void b.offsetWidth; b.style.setProperty('--dur', '12s'); b.classList.add('corre');
    S360.screens.after(12000, S360.screens.goHome);
  });
  $('btn-gracias').addEventListener('click', function () { S360.screens.goHome(); });

  /* ==========================================================================
     CICLO DE VIDA
     ========================================================================== */
  S360.screens.onShow('atraccion', iniciarAtraccion);
  S360.screens.onHide('atraccion', function () { ruedaAtr.detener(); });
  S360.screens.onShow('juego', function () { ruedaJuego.iniciar(); });
  S360.screens.onHide('juego', function (id, sig) {
    S360.screens.after(600, function () { if (S360.screens.current() !== 'juego') ruedaJuego.detener(); });
    if (turno && sig !== 'premio' && sig !== 'gracias') { if (turno.resultado && turno.resultado.tipo !== 'otra') comprometer(); else cerrarSinGiro('No giró'); turno = null; }
  });
  S360.screens.onHide('pregunta', function (id, sig) { if (turno && sig !== 'juego' && sig !== 'gracias') { cerrarSinGiro('No giró'); turno = null; } });
  S360.idle.onTimeout(function () {
    if (turno) { if (turno.resultado && turno.resultado.tipo !== 'otra') comprometer(); else cerrarSinGiro('No giró'); }
    turno = null; entrando = false;
  });
  document.addEventListener('s360:screen', function () { /* existencias pudieron cambiar en el admin */ if (S360.screens.current() === 'atraccion') refrescarGajos(); });

  S360.admin.addAction({
    texto: 'Permitir que todos giren de nuevo hoy', icono: 'recargar',
    fn: function () {
      S360.modal.confirm('Se borrará la lista de correos que ya giraron hoy. Los registros y premios entregados no se tocan.', { titulo: '¿Reiniciar participantes de hoy?', si: 'Sí, reiniciar', no: 'Cancelar' })
        .then(function (ok) { if (ok) { S360.data.set('participantes', null); S360.toast('Lista de participantes reiniciada', 'ok'); } });
    }
  });

  /* La página nunca debe quedar desplazada. */
  document.addEventListener('scroll', function (e) {
    var t = e.target;
    if (t === document || t === document.body || t === document.documentElement) { document.documentElement.scrollTop = 0; document.body.scrollTop = 0; }
  }, true);

  /* ---------- Recuperación tras recargar ---------- */
  (function recuperar() {
    var pend = S360.data.get('pendiente', null), curso = S360.data.get('enCurso', null), MIN10 = 10 * 60 * 1000;
    if (pend && pend.folio && Date.now() - pend.t < MIN10) { mostrarPremio(pend); return; }
    if (pend) S360.data.set('pendiente', null);
    if (curso && curso.reg && Date.now() - curso.t < MIN10 && !yaParticipo(curso.reg.correo)) { abrirTurno(curso.reg); return; }
    if (curso && curso.reg && !yaParticipo(curso.reg.correo)) { turno = { reg: curso.reg }; cerrarSinGiro('No giró'); turno = null; }
    if (curso) S360.data.set('enCurso', null);
    if (S360.screens.current() === 'atraccion') iniciarAtraccion();
  })();

  /* ---------- Modo de prueba (?prueba=1): giros acelerados y verificación ---------- */
  if (PRUEBA) {
    window.__ruleta = {
      rueda: ruedaJuego,
      /* Gira sin registro y devuelve lo sorteado y lo que quedó geométricamente bajo el puntero. */
      girar: function () {
        return new Promise(function (ok) {
          refrescarGajos();
          var res = sortear(false);
          if (!res) return ok(null);
          if (res.tipo === 'premio') S360.prizes.give(res.premio.id);
          var agotadoAntes = ruedaJuego.gajos.map(function (g) { return !!g.agotado; });
          ruedaJuego.girarA(res.gajo, { duracion: 0.03, direccion: Math.random() < 0.5 ? 1 : -1, velocidad: Math.random() < 0.5 ? 6 + Math.random() * 18 : 0 }).then(function () {
            var d = ruedaJuego.gajoBajoPuntero(), g = ruedaJuego.gajos[d];
            ok({ sorteado: res.premio.id, tipo: res.tipo, gajo: res.gajo, detenido: d, idDetenido: g.reemplazo ? '__sigue' : g.id, agotadoDetenido: agotadoAntes[d], angulo: ruedaJuego.a });
          });
        });
      }
    };
  }
})();
