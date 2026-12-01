/* ==========================================================================
   TABLERO DEL EXPOSITOR · lógica
   No hace falta editar este archivo: todo sale de config.js
   ========================================================================== */
(function () {
  'use strict';
  var C = window.S360_CONFIG || {};
  C.inactividad = 0;
  C.pie = false;                                       // el pie va dentro del reporte
  var T = C.tablero || {}, E = window.EVENTO;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return Number(n || 0).toLocaleString('es-MX'); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }

  S360.init(C);
  var rango = 'hoy', busca = '';

  /* ---------- Candado con PIN ---------- */
  var PIN = String(C.pin || '3600'), escrito = '';
  function abrir() { $('cand').hidden = true; $('tbd').hidden = false; try { sessionStorage.setItem('s360:' + E.id + ':tablero', '1'); } catch (e) { /* nada */ } pintar(); }
  function puntos() { var h = ''; for (var i = 0; i < PIN.length; i++) h += '<i class="' + (i < escrito.length ? 'on' : '') + '"></i>'; $('cand-pts').innerHTML = h; }
  function tecla(k) {
    S360.sfx.play('tick');
    if (k === 'b') escrito = escrito.slice(0, -1); else if (k === 'x') escrito = ''; else if (escrito.length < PIN.length) escrito += k;
    puntos();
    if (escrito.length === PIN.length) {
      if (escrito === PIN) { S360.sfx.play('ok'); abrir(); }
      else { S360.sfx.play('bad'); S360.fx.shake(document.querySelector('.cand__caja')); setTimeout(function () { escrito = ''; puntos(); }, 350); }
    }
  }
  $('cand-chip').innerHTML = S360.icon('candado') + '<span>Acceso privado</span>';
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', '0', 'b'].forEach(function (k) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-pin', k);
    b.setAttribute('aria-label', k === 'x' ? 'Limpiar' : k === 'b' ? 'Borrar' : k);
    if (k === 'x') b.innerHTML = S360.icon('x'); else if (k === 'b') b.innerHTML = S360.icon('borrar'); else b.textContent = k;
    b.addEventListener('click', function () { tecla(k); });
    $('cand-pad').appendChild(b);
  });
  document.addEventListener('keydown', function (e) {
    if ($('cand').hidden) return;
    if (/^\d$/.test(e.key)) tecla(e.key); else if (e.key === 'Backspace') tecla('b');
  });
  puntos();

  /* ---------- Datos ---------- */
  function contar(lista, fn) {
    var m = {}, out = [];
    lista.forEach(function (r) { [].concat(fn(r) || []).forEach(function (k) { k = String(k || '').trim(); if (k) m[k] = (m[k] || 0) + 1; }); });
    Object.keys(m).forEach(function (k) { out.push([k, m[k]]); });
    return out.sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
  }
  function barras(el, datos, vacio, oro, max) {
    datos = datos.slice(0, max || 8);
    if (!datos.length) { el.innerHTML = '<div class="vacio">' + esc(vacio) + '</div>'; return; }
    var tope = datos[0][1] || 1;
    el.innerHTML = datos.map(function (d) { return '<div class="bh' + (oro ? ' bh--oro' : '') + '"><span title="' + esc(d[0]) + '">' + esc(d[0]) + '</span><i style="--w:' + Math.max(3, Math.round(d[1] / tope * 100)) + '%"></i><b>' + num(d[1]) + '</b></div>'; }).join('');
  }
  function grafica(el, L) {
    var h0 = Math.max(0, Math.min(23, T.horaInicio === undefined ? 9 : T.horaInicio)), h1 = Math.max(h0, Math.min(23, T.horaFin === undefined ? 20 : T.horaFin)), v = [], i;
    L.forEach(function (r) { var h = parseInt(String(r.hora || '').slice(0, 2), 10); if (!isNaN(h)) { if (h < h0) h0 = h; if (h > h1) h1 = h; } });
    for (i = h0; i <= h1; i++) v.push(0);
    L.forEach(function (r) { var h = parseInt(String(r.hora || '').slice(0, 2), 10); if (!isNaN(h)) v[h - h0]++; });
    var W = 1000, H = 260, mL = 34, mB = 30, mT = 22, n = v.length, max = Math.max.apply(null, v.concat([1])), paso = (W - mL) / n, bw = Math.min(56, paso * 0.62);
    var tope = max <= 4 ? 4 : Math.ceil(max / 4) * 4, s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Registros por hora">';
    for (i = 0; i <= 4; i++) { var y = mT + (H - mT - mB) * (1 - i / 4); s += '<path class="' + (i ? 'guia' : 'eje') + '" d="M' + mL + ' ' + y.toFixed(1) + 'H' + W + '"/><text x="' + (mL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end">' + Math.round(tope * i / 4) + '</text>'; }
    v.forEach(function (c, k) {
      var x = mL + paso * k + (paso - bw) / 2, hh = (H - mT - mB) * c / tope, y = H - mB - hh;
      if (c) s += '<rect class="barra' + (c === max ? ' max' : '') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="5"/><text class="v" x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle">' + c + '</text>';
      s += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle">' + p2(h0 + k) + ' h</text>';
    });
    el.innerHTML = s + '</svg>';
    var pico = v.indexOf(max);
    return L.length ? p2(h0 + pico) + ':00 a ' + p2(h0 + pico + 1) + ':00' : '';
  }

  function pintar() {
    if ($('tbd').hidden) return;
    var hoy = rango === 'hoy', L = E.registros(hoy), P = E.partidas(hoy), d = new Date();
    var unicos = {}, conTel = 0;
    L.forEach(function (r) { unicos[String(r.correo || r.nombre || r.id).toLowerCase()] = 1; if (r.telefono) conTel++; });
    var premiosL = P.filter(function (p) { return E.esPremio(p.premio); });
    if (!premiosL.length) premiosL = L.filter(function (r) { return E.esPremio(r.premio); });
    var conInteres = L.filter(function (r) { return !!E.interes(r); }).length;
    var empresas = contar(L, function (r) { return r.empresa; }).length;

    $('tb-titulo').textContent = (T.titulo || 'Tablero del evento') + (T.evento ? ' · ' + T.evento : '');
    $('tb-sub').textContent = (hoy ? 'Reporte del día · ' : 'Reporte de todo el evento · ') + d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · actualizado a las ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ' h';
    var pico = grafica($('tb-horas'), L);
    $('tb-kpis').innerHTML = [
      ['Registros', L.length, (Object.keys(unicos).length === 1 ? '1 persona distinta' : num(Object.keys(unicos).length) + ' personas distintas')],
      ['Partidas', P.length, P.length ? Math.min(100, Math.round(L.length / P.length * 100)) + ' % terminó en registro' : 'Sin partidas aún'],
      ['Empresas', empresas, 'distintas registradas'],
      ['Premios entregados', premiosL.length, (conTel === 1 ? '1 registro con teléfono' : conTel + ' registros con teléfono')],
      ['Con productos de interés', conInteres, pico ? 'Hora pico: ' + pico : 'Sin registros aún']
    ].map(function (k) { return '<div class="kpi"><span>' + k[0] + '</span><b>' + num(k[1]) + '</b><small>' + esc(k[2]) + '</small></div>'; }).join('');

    barras($('tb-juegos'), contar(L, function (r) { return r._juego; }), 'Aún no hay registros.', false, 10);
    barras($('tb-productos'), contar(L, function (r) { return String(E.interes(r)).split(/\s*;\s*/); }), 'Aún nadie ha pedido información de productos.', true);
    barras($('tb-premios'), contar(premiosL, function (r) { return r.premio; }), 'Aún no se entregan premios.', true);
    var S = E.sorteos().filter(function (s) { return !hoy || s.dia === E.dia(); }).reverse();
    $('tb-rifas').innerHTML = S.length ? S.map(function (s) {
      return '<div class="rifa-f"><div><b>' + esc(s.nombre) + '</b>' + (s.empresa ? ' · ' + esc(s.empresa) : '') + '<small>' + esc([s.correo, s.telefono].filter(Boolean).join(' · ')) + (s.premio ? ' — ' + esc(s.premio) : '') + '</small></div><time>' + esc(s.dia.slice(5).split('-').reverse().join('/')) + ' ' + esc(String(s.hora).slice(0, 5)) + '</time></div>';
    }).join('') : '<div class="vacio">Aún no se realiza ninguna rifa. Usa “Lanzar sorteo” con la pantalla de ganadores abierta.</div>';

    /* Tabla con búsqueda */
    var q = busca.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    var F = L.slice().reverse().filter(function (r) {
      if (!q) return true;
      return [r.nombre, r.empresa, r.correo, r.telefono, r._juego, E.interes(r), r.premio].join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').indexOf(q) >= 0;
    });
    $('tb-tabla-tit').textContent = 'Registros (' + num(F.length) + (q ? ' de ' + num(L.length) : '') + ')';
    var cols = [['Fecha', function (r) { return String(r.dia || '').slice(5).split('-').reverse().join('/'); }], ['Hora', function (r) { return String(r.hora || '').slice(0, 5); }], ['Juego', function (r) { return r._juego; }], ['Nombre', function (r) { return r.nombre; }], ['Empresa', function (r) { return r.empresa; }], ['Correo', function (r) { return r.correo; }], ['Teléfono', function (r) { return r.telefono; }], ['Productos de interés', function (r) { return E.interes(r); }, 'prod'], ['Premio', function (r) { return E.esPremio(r.premio) ? r.premio : ''; }], ['Puntos', function (r) { return r.puntos === undefined ? '' : num(r.puntos); }]];
    $('tb-tabla').innerHTML = '<thead><tr>' + cols.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (F.length ? F.slice(0, 500).map(function (r) { return '<tr>' + cols.map(function (c) { return '<td' + (c[2] ? ' class="' + c[2] + '"' : '') + '>' + esc(c[1](r)) + '</td>'; }).join('') + '</tr>'; }).join('')
        : '<tr><td colspan="' + cols.length + '" style="text-align:center;padding:26px;color:var(--mut)">' + (q ? 'Ningún registro coincide con la búsqueda.' : 'Aún no hay registros en este equipo.') + '</td></tr>') + '</tbody>';
    $('tb-nota').textContent = (F.length > 500 ? 'Se muestran los 500 más recientes; el CSV los incluye todos. ' : '') + 'Datos personales protegidos por el aviso de privacidad aceptado por cada visitante. Uso exclusivo del expositor.';
    $('tb-pie').textContent = S360.brand.name() + (T.evento ? ' · ' + T.evento : '') + ' · Juegos incluidos: ' + E.juegos().map(function (j) { return j.nombre; }).join(', ') + ' · Experiencia desarrollada por STANDS 360';
  }

  /* ---------- Acciones ---------- */
  $('tb-csv').innerHTML = S360.icon('descargar') + '<span>CSV de todos los juegos</span>';
  $('tb-imprimir').innerHTML = S360.icon('info') + '<span>Imprimir reporte</span>';
  $('tb-sorteo').innerHTML = S360.icon('regalo') + '<span>Lanzar sorteo</span>';
  $('tb-csv').addEventListener('click', function () { E.descargarCsv(rango === 'hoy'); S360.toast('Archivo CSV generado.', 'ok'); });
  $('tb-imprimir').addEventListener('click', function () { window.print(); });
  $('tb-sorteo').addEventListener('click', function () {
    if (!E.candidatos().length) { S360.toast('No hay participantes registrados hoy.', 'bad'); return; }
    S360.modal.confirm('Se elegirá un ganador entre los ' + E.candidatos().length + ' registrados de hoy y se mostrará en la pantalla de ganadores (debe estar abierta en este mismo equipo).', { titulo: '¿Lanzar el sorteo ahora?', si: 'Sí, lanzar', no: 'Cancelar' })
      .then(function (ok) { if (ok) { S360.bus.emit('sorteo'); S360.toast('Sorteo enviado a la pantalla.', 'ok'); } });
  });
  [].forEach.call(document.querySelectorAll('.seg__b'), function (b) {
    b.addEventListener('click', function () { rango = b.getAttribute('data-rango'); [].forEach.call(document.querySelectorAll('.seg__b'), function (x) { x.classList.toggle('is-on', x === b); }); S360.sfx.play('tap'); pintar(); });
  });
  $('tb-buscar').addEventListener('input', function () { busca = this.value; pintar(); });
  S360.bus.on('sorteo-fin', function () { setTimeout(pintar, 300); });
  S360.bus.on('datos', pintar);
  S360.admin.addAction({ icono: 'estrella', texto: 'Cargar datos de demostración', fn: function () { E.demo.cargar(); pintar(); S360.bus.emit('datos'); S360.toast('Datos de demostración cargados.', 'ok'); } });
  S360.admin.addAction({ icono: 'basura', texto: 'Borrar demostración', fn: function () { E.demo.borrar(); pintar(); S360.bus.emit('datos'); S360.toast('Datos de demostración borrados.', 'ok'); } });
  S360.admin.addAction({ icono: 'candado', texto: 'Bloquear tablero', fn: function () { try { sessionStorage.removeItem('s360:' + E.id + ':tablero'); } catch (e) { /* nada */ } location.reload(); } });

  var pend = null;
  E.escuchar(function () { clearTimeout(pend); pend = setTimeout(pintar, 400); });
  setInterval(function () { if (!document.querySelector('.s360-ov.is-open') && document.activeElement !== $('tb-buscar')) pintar(); }, 15000);
  window.addEventListener('beforeprint', pintar);

  var libre = false;
  try { libre = sessionStorage.getItem('s360:' + E.id + ':tablero') === '1'; } catch (e) { /* nada */ }
  if (libre) abrir();
  window.TABLERO = { pintar: pintar, abierto: function () { return !$('tbd').hidden; } };
})();
