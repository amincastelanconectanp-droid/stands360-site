/* ==========================================================================
   PANTALLA DE GANADORES · lógica de la pantalla grande
   No hace falta editar este archivo: todo sale de config.js
   ========================================================================== */
(function () {
  'use strict';
  var C = window.S360_CONFIG || {};
  C.inactividad = 0;                                  // esta pantalla nunca se reinicia sola
  var P = C.pantalla || {}, R = C.rifa || {}, E = window.EVENTO;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return Number(n || 0).toLocaleString('es-MX'); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }

  S360.init(C);
  $('pg-etq').textContent = P.etiqueta || 'En vivo';
  $('pg-titulo').textContent = P.titulo || 'Ganadores de hoy';

  var conTabla = E.juegos().filter(function (j) { return j.tabla !== false; });
  var vistos = {}, primera = true, ultimoGanador = null, resumenPrevio = null, celebrando = 0;

  /* ---------- Mejores del día ---------- */
  function pintarTablas(resaltar) {
    var caja = $('pg-tablas'), n = conTabla.length || 1;
    var filas = n <= 3 ? (P.filas || 5) : Math.min(P.filas || 5, 3);
    /* Con más de 3 juegos se reparten en dos renglones que siempre llenan el ancho (5 juegos = 3 arriba y 2 abajo, sin hueco) */
    var arriba = n <= 3 ? n : Math.ceil(n / 2), abajo = n - arriba;
    function mcd(a, b) { return b ? mcd(b, a % b) : a; }
    var cols = abajo ? arriba * abajo / mcd(arriba, abajo) : arriba;
    caja.style.setProperty('--cols', cols);
    caja.style.setProperty('--colsv', n === 1 ? 1 : 2);
    var html = conTabla.map(function (j, idx) {
      var span = idx < arriba ? cols / arriba : cols / abajo;
      var top = E.mejores(j.id, filas), html;
      if (!top.length) html = '<div class="tb__vacio"><div>' + S360.icon('trofeo') + esc(P.sinPuntajes || 'Sé el primero en aparecer aquí') + '</div></div>';
      else html = '<div class="tb__filas">' + top.map(function (x) {
        var nueva = !primera && (!vistos[x.id] || x.id === resaltar);
        return '<div class="fila fila--' + x.posicion + (nueva ? ' nueva' : '') + '"><span class="fila__pos">' + x.posicion + '</span><span class="fila__nom">' + esc(x.nombre) + '</span>' +
          '<span class="fila__pts">' + num(x.puntos) + '<small>' + esc(j.sufijo || 'pts') + '</small></span></div>';
      }).join('') + '</div>';
      top.forEach(function (x) { vistos[x.id] = 1; });
      return '<article class="tb" style="--span:' + span + '"><div class="tb__cab"><h2>' + esc(j.nombre) + '</h2><span>Top ' + filas + '</span></div>' + html + '</article>';
    }).join('') || '<article class="tb"><div class="tb__vacio"><div>' + S360.icon('trofeo') + esc(P.invitacion || '') + '</div></div></article>';
    var base = html.replace(/ nueva"/g, '"');            // si nada cambió, no se repinta (la animación de entrada sigue su curso)
    if (caja._base === base) return;
    caja._base = base; caja.innerHTML = html;
  }

  /* ---------- Ningún texto se corta: si un nombre no cabe, se reduce la letra (todos los de su grupo por igual) ---------- */
  function ajustarTextos() {
    function grupo(sel, minimo) {
      var els = [].slice.call(document.querySelectorAll(sel)), k = 1;
      els.forEach(function (e) { e.style.fontSize = ''; });
      els.forEach(function (e) { if (e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1) k = Math.min(k, e.clientWidth / e.scrollWidth); });
      if (k >= 1) return;
      k = Math.max(minimo || 0.6, k * 0.97);
      els.forEach(function (e) { e.style.fontSize = (parseFloat(getComputedStyle(e).fontSize) * k).toFixed(2) + 'px'; });
    }
    grupo('#pg-tablas .fila__nom', 0.62); grupo('#pg-tablas .tb__cab h2', 0.6);
    grupo('#pg-gan b', 0.5); grupo('#pg-gan em', 0.7); grupo('#pg-gan .premio span', 0.7);
    grupo('#pg-stats .st span', 0.6); grupo('#pg-rifa .cuenta', 0.45); grupo('#pg-titulo', 0.6);
  }

  /* ---------- Último ganador ---------- */
  function pintarGanador(festejar) {
    var g = E.ganadores(), u = g[g.length - 1], caja = $('pg-gan');
    var copa = S360.icon('trofeo').replace('<svg', '<svg class="copa"');
    if (!u) { caja.innerHTML = copa + '<small>Premios del día</small><b>' + esc(P.sinGanador || 'El próximo premio puede ser tuyo') + '</b><em>' + esc(P.invitacion || '') + '</em>'; caja.querySelector('b').style.whiteSpace = 'normal'; caja.querySelector('b').style.fontSize = 'var(--t-h2)'; return; }
    var nuevo = ultimoGanador !== null && ultimoGanador !== u.id;
    ultimoGanador = u.id;
    caja.innerHTML = copa + '<small>Último ganador · ' + esc(u.hora) + ' h</small><b>' + esc(u.nombre) + '</b><em>' + esc(u.empresa || u.juego) + '</em>' +
      '<div class="premio">' + S360.icon('regalo') + '<span>' + esc(u.premio) + ' · ' + esc(u.juego) + '</span></div>';
    if (nuevo || festejar) celebrar();
  }
  function celebrar() {
    var caja = $('pg-gan');
    caja.classList.remove('fiesta'); void caja.offsetWidth; caja.classList.add('fiesta');
    if (Date.now() - celebrando < 2500) return;
    celebrando = Date.now();
    S360.sfx.play('win'); S360.fx.confetti({ cantidad: 180, duracion: Math.max(3, P.segundosCelebracion || 9) * 500 });
  }

  /* ---------- Contadores ---------- */
  function pintarStats() {
    var r = E.resumen(), caja = $('pg-stats');
    var datos = [['participantes', 'Participantes'], ['partidas', 'Partidas hoy'], ['premios', 'Premios hoy']];
    if (!caja.children.length) caja.innerHTML = datos.map(function (d) { return '<div class="st" data-k="' + d[0] + '"><b>0</b><span>' + d[1] + '</span></div>'; }).join('');
    datos.forEach(function (d) {
      var el = caja.querySelector('[data-k="' + d[0] + '"]'), b = el.firstChild, antes = resumenPrevio ? resumenPrevio[d[0]] : null;
      if (antes === r[d[0]]) return;
      S360.fx.countUp(b, r[d[0]], { desde: antes || 0, duracion: antes === null ? 900 : 500, sonido: false });
      if (antes !== null) { el.classList.remove('sube'); void el.offsetWidth; el.classList.add('sube'); }
    });
    resumenPrevio = r;
  }

  /* ---------- Rifa ---------- */
  function horaRifa() { var m = /^(\d{1,2}):(\d{2})$/.exec(String(R.hora || '')); if (!m) return null; var d = new Date(); d.setHours(+m[1], +m[2], 0, 0); return d; }
  function pintarRifa() {
    var caja = $('pg-rifa');
    if (R.activa === false) { caja.hidden = true; return; }
    var hoy = E.sorteos().filter(function (s) { return s.dia === E.dia(); }), ult = hoy[hoy.length - 1], cand = E.candidatos().length, h = horaRifa(), html;
    if (ult) {
      html = '<small>' + esc(R.titulo || 'Rifa') + ' · Ganador</small><div class="cuenta ya" style="animation:none">' + esc(ult.corto) + '</div>' +
        '<p><b>' + esc(ult.empresa || '') + '</b>' + (ult.empresa ? ' · ' : '') + esc(ult.premio || '') + '</p>';
    } else if (h && h.getTime() <= Date.now()) {
      html = '<small>' + esc(R.titulo || 'Rifa') + '</small><div class="cuenta ya">Es hora de la rifa</div><p>Premio: <b>' + esc(R.premio || '') + '</b> · ' + num(cand) + ' participantes</p>';
    } else {
      var s = h ? Math.max(0, Math.floor((h.getTime() - Date.now()) / 1000)) : 0;
      html = '<small>' + esc(R.titulo || 'Rifa') + (h ? ' · ' + esc(R.hora) + ' h' : '') + '</small>' +
        '<div class="cuenta">' + (h ? p2(Math.floor(s / 3600)) + ':' + p2(Math.floor(s / 60) % 60) + ':' + p2(s % 60) : 'Hoy') + '</div>' +
        '<p>Premio: <b>' + esc(R.premio || '') + '</b><br>Regístrate en cualquier juego para participar · <b>' + num(cand) + '</b> en la lista</p>';
    }
    if (caja._html !== html) { caja.innerHTML = html; caja._html = html; }
  }

  /* ---------- Cinta ---------- */
  function pintarCinta() {
    var L = E.registros(true).slice(-14).reverse(), caja = $('pg-cinta');
    var html = L.length ? L.map(function (r) { return '<span>' + esc(E.corto(r.nombre)) + (r.empresa ? ' <em>' + esc(r.empresa) + '</em>' : '') + '</span>'; }).join('')
      : '<span>' + esc(P.invitacion || 'Juega en el stand y aparece en esta pantalla') + '</span>';
    var veces = L.length >= 6 ? 2 : Math.max(2, Math.ceil(12 / Math.max(1, L.length)) * 2);
    var todo = ''; for (var i = 0; i < veces; i++) todo += html;
    if (caja._html === todo) return;
    caja._html = todo; caja.innerHTML = todo;
    caja.style.setProperty('--dur', Math.max(24, (L.length || 1) * (veces / 2) * 5) + 's');
  }

  function reloj() {
    var d = new Date();
    $('pg-hora').textContent = p2(d.getHours()) + ':' + p2(d.getMinutes());
    $('pg-fecha').textContent = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    pintarRifa(); ajustarTextos();
  }
  function pintarTodo(resaltar) { pintarTablas(resaltar); pintarGanador(); pintarStats(); pintarRifa(); pintarCinta(); ajustarTextos(); primera = false; }
  window.addEventListener('resize', function () { ajustarTextos(); });

  /* ---------- Sorteo en vivo ---------- */
  var sor = { abierto: false, girando: false, reloj: null };
  function cerrarSorteo() { if (sor.girando) return; sor.abierto = false; $('sor').className = 'sor'; pintarRifa(); }
  function lanzarSorteo() {
    if (R.activa === false || sor.girando) return;
    if (sor.abierto) return cerrarSorteo();
    var res = E.sortear();
    if (!res) { S360.toast('No hay participantes registrados hoy para la rifa.', { tipo: 'bad', ms: 4500 }); return; }
    var nombres = res.candidatos.map(function (c) { return c.corto; }), g = res.ganador, el = $('sor-nombre');
    sor.abierto = true; sor.girando = true;
    $('sor').className = 'sor abierto';
    $('sor-et').textContent = R.titulo || 'Rifa';
    $('sor-premio').innerHTML = 'Premio: <b>' + esc(R.premio || '') + '</b>';
    $('sor-empresa').textContent = g.empresa || '';
    $('sor-pie').textContent = 'Entre ' + num(res.candidatos.length) + (res.candidatos.length === 1 ? ' participante' : ' participantes') + ' de hoy';
    var total = Math.max(3, Number(R.segundosGiro) || 7) * 1000, t0 = performance.now(), i = Math.floor(Math.random() * nombres.length);
    function paso() {
      var k = Math.min(1, (performance.now() - t0) / total);
      if (k >= 1) {
        el.className = 'sor__nombre'; el.textContent = g.corto;
        $('sor').className = 'sor abierto ganador';
        sor.girando = false;
        S360.sfx.play('win'); S360.fx.confetti({ cantidad: 260, duracion: 6000 });
        S360.bus.emit('sorteo-fin', { nombre: g.corto, empresa: g.empresa });
        return;
      }
      var v = 70 + Math.pow(k, 3) * 520;                 // empieza rápido y frena al final
      i = (i + 1) % nombres.length;
      el.textContent = nombres[i];
      el.style.setProperty('--v', Math.round(v) + 'ms');
      el.className = 'sor__nombre'; void el.offsetWidth; el.className = 'sor__nombre pasa';
      S360.sfx.play('tick', { tono: 0.8 + (1 - k) * 0.6 });
      sor.reloj = setTimeout(paso, v);
    }
    setTimeout(paso, 700);
  }

  /* ---------- Entradas del staff ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.s360-ov.is-open')) return;
    var k = String(e.key || '').toLowerCase();
    if (k === String(R.tecla || 's').toLowerCase() || k === 'enter') { e.preventDefault(); lanzarSorteo(); }
    else if (k === 'escape' && sor.abierto) cerrarSorteo();
  });
  S360.bus.on('sorteo', lanzarSorteo);                   // lo puede lanzar el tablero del expositor desde otra pestaña
  S360.bus.on('datos', function () { pintarTodo(); });
  S360.admin.addAction({ icono: 'regalo', texto: 'Lanzar sorteo en vivo', fn: function () { S360.admin.close(); setTimeout(lanzarSorteo, 400); } });
  S360.admin.addAction({ icono: 'estrella', texto: 'Cargar datos de demostración', fn: function () { E.demo.cargar(); vistos = {}; primera = true; resumenPrevio = null; pintarTodo(); S360.bus.emit('datos'); S360.toast('Datos de demostración cargados.', 'ok'); } });
  S360.admin.addAction({ icono: 'basura', texto: 'Borrar demostración', fn: function () { E.demo.borrar(); vistos = {}; primera = true; resumenPrevio = null; ultimoGanador = null; pintarTodo(); S360.bus.emit('datos'); S360.toast('Datos de demostración borrados.', 'ok'); } });
  S360.admin.addAction({ icono: 'info', texto: 'Abrir tablero del expositor', fn: function () { window.open('tablero.html', '_blank'); } });

  /* ---------- En vivo: avisos de los juegos + respaldo cada 3 s ---------- */
  var pendiente = null;
  function refrescar(resaltar) { clearTimeout(pendiente); pendiente = setTimeout(function () { pintarTodo(resaltar); }, 180); }
  E.escuchar(function (tipo, d) {
    if (tipo === 'score' && d) refrescar(d.id);
    else if (tipo === 'win') refrescar();           // la celebración llega cuando el ganador aparece en pantalla (pintarGanador), no antes de que el visitante vea su premio
    else refrescar();
  });
  pintarTodo(); reloj();
  setInterval(reloj, 1000);
  setInterval(function () { pintarTodo(); }, 3000);

  window.PANTALLA = { sorteo: lanzarSorteo, cerrar: cerrarSorteo, pintar: pintarTodo, estado: function () { return { sorteo: sor.abierto, girando: sor.girando }; } };
})();
