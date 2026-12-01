/* ==========================================================================
   RULETA DE PREMIOS · motor de la rueda (dibujo en canvas + física)
   No se edita por cliente. La rueda solo ANIMA: el premio lo decide ruleta.js
   y aquí se calcula el ángulo exacto para detenerse en ese gajo.

   Convención de ángulos (radianes, sentido horario positivo):
   - "a" es el giro de la rueda. El puntero está fijo arriba (−90°).
   - El gajo i ocupa [i·seg, (i+1)·seg) medido sobre la rueda.
   - Bajo el puntero queda el ángulo local  L = (−90° − a) mod 360°.
   ========================================================================== */
(function () {
  'use strict';
  var TAU = Math.PI * 2, ARRIBA = -Math.PI / 2;
  function mod(x, m) { return ((x % m) + m) % m; }
  function lim(x, a, b) { return Math.max(a, Math.min(b, x)); }

  /* ---------- Color ---------- */
  var sonda = null;
  function rgb(c) {
    if (Array.isArray(c)) return c;
    if (!sonda) { sonda = document.createElement('canvas'); sonda.width = sonda.height = 1; }
    var x = sonda.getContext('2d', { willReadFrequently: true });
    x.clearRect(0, 0, 1, 1); x.fillStyle = '#000'; x.fillStyle = String(c).trim(); x.fillRect(0, 0, 1, 1);
    var d = x.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }
  function mez(a, b, t) { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function css(c, alfa) { c = rgb(c); return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (alfa === undefined ? 1 : alfa) + ')'; }
  function luz(c) { c = rgb(c); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }

  /* ---------- Íconos de premio (trazos sobre una cuadrícula de 24 × 24) ---------- */
  var ICONOS = {
    termo: 'M9 2.5h6v2.5H9zM8 5h8v15.5a1 1 0 01-1 1H9a1 1 0 01-1-1V5zM8 9.5h8M8 16.5h8',
    libreta: 'M6.5 3h11a1 1 0 011 1v16a1 1 0 01-1 1h-11a1 1 0 01-1-1V4a1 1 0 011-1zM4 7h3M4 12h3M4 17h3M10.5 8h4.5M10.5 11.5h4.5',
    pluma: 'M15.5 3.5l5 5L9 20l-6 1 1-6L15.5 3.5zM13 6l5 5M4 15l5 5',
    gorra: 'M4 14.5a8 8 0 0116 0v.5H4v-.5zM12 6.5v8.5M3 15h13.5c2.3 0 4 .9 5 2.5H5.5A2.5 2.5 0 013 15zM12 6.5v-1.3',
    usb: 'M8.5 9h7v11a1.5 1.5 0 01-1.5 1.5h-4A1.5 1.5 0 018.5 20V9zM10 3h4v6h-4zM11.3 5.3v1.2M12.7 5.3v1.2M10.8 13.5h2.4',
    bolsa: 'M5 8h14l-1 12.5a1 1 0 01-1 .9H7a1 1 0 01-1-.9L5 8zM9 8V6.5a3 3 0 016 0V8M9 11.5a3 3 0 006 0',
    playera: 'M8.5 3.5L3 6.5l2 4 2.5-1.2V20.5h9V9.3L19 10.5l2-4-5.500-3a3.5 3.5 0 01-7 0z',
    audifonos: 'M4 14v-2a8 8 0 0116 0v2M4 14h3v6H5.500a1.500 1.500 0 01-1.500-1.500V14zM20 14h-3v6h1.500a1.500 1.500 0 001.500-1.500V14z',
    regalo: 'M4 11h16v9.5H4zM3 7h18v4H3zM12 7v13.5M12 7c-1.200-3-5.500-3.500-5.500-1 0 1 1.500 1 5.500 1zM12 7c1.200-3 5.500-3.500 5.500-1 0 1-1.500 1-5.500 1z',
    estrella: 'M12 3l2.700 5.600 6.100.800-4.500 4.300 1.100 6.100L12 16.900l-5.400 2.900 1.100-6.100L3.200 9.400l6.100-.800L12 3z',
    giro: 'M19.500 12a7.500 7.500 0 11-2.400-5.500M19.500 4v5h-5',
    gracias: 'M12 20.500s-7.500-4.400-7.500-10A4.300 4.300 0 0112 7.800a4.300 4.300 0 017.500 2.700c0 5.600-7.500 10-7.500 10z'
  };
  function trazo(nombre) { try { return new Path2D(ICONOS[nombre] || ICONOS.regalo); } catch (e) { return null; } }

  /* ==========================================================================
     Rueda
     ========================================================================== */
  function Rueda(canvas, op) {
    op = op || {};
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.gajos = []; this.a = op.angulo || 0; this.w = 0;
    this.pal = op.paleta || {};
    this.textoAgotado = op.textoAgotado || 'AGOTADO';
    this.alTic = op.alTic || null;            /* función(velocidad) en cada perno */
    this.reposo = op.reposo || 0;             /* giro lento de exhibición (rad/s) */
    this.activa = false; this.modo = 'reposo'; /* reposo | arrastre | giro | libre */
    this.punt = 0; this.puntV = 0;            /* ángulo y velocidad del puntero */
    this.fiesta = 0;                          /* > 0: todas las luces parpadean */
    this.t = 0; this._raf = 0; this._ult = 0; this._tam = 0;
    this._imgs = {};
    var yo = this;
    this._cuadro = function (ahora) { yo._paso(ahora); };
    if (window.ResizeObserver) { this._ro = new ResizeObserver(function () { yo.medir(); }); this._ro.observe(canvas); }
    window.addEventListener('resize', function () { yo.medir(); });
  }

  Rueda.prototype.fijarGajos = function (lista) {
    var yo = this;
    this.gajos = lista.slice();
    this.seg = TAU / Math.max(1, this.gajos.length);
    this.gajos.forEach(function (g) {
      if (g.imagen && !yo._imgs[g.imagen]) {
        var im = new Image();
        im.onload = function () { yo._cara = null; yo.pintar(); };
        im.onerror = function () { yo._imgs[g.imagen] = false; };
        im.src = g.imagen; yo._imgs[g.imagen] = im;
      }
    });
    this._cara = null;
    this.pintar();
  };

  Rueda.prototype.medir = function () {
    var r = this.cv.getBoundingClientRect(), lado = Math.round(Math.min(r.width, r.height));
    if (!lado) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), px = Math.min(1800, Math.round(lado * dpr));
    if (px === this._tam) return;
    this._tam = px; this.cv.width = px; this.cv.height = px;
    this._cara = this._fijo = this._foco = null;
    this.pintar();
  };

  /* Índice del gajo que está bajo el puntero (cálculo geométrico independiente del sorteo). */
  Rueda.prototype.gajoBajoPuntero = function () {
    return Math.floor(mod(ARRIBA - this.a, TAU) / this.seg) % this.gajos.length;
  };

  /* ---------- Medidas ---------- */
  Rueda.prototype._m = function () {
    var S = this._tam, R = S * 0.445, aro = R * 0.105;
    return { S: S, c: S / 2, cy: S * 0.515, R: R, aro: aro, Rc: R - aro, n: this.gajos.length };
  };

  /* ---------- Cara (gajos, textos e íconos): se dibuja una vez y luego solo se rota ---------- */
  Rueda.prototype._hacerCara = function () {
    var m = this._m(), n = m.n, seg = this.seg, Rc = m.Rc, P = this.pal, yo = this;
    var cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(Rc * 2 + 4);
    var x = cv.getContext('2d'), c = cv.width / 2;
    x.translate(c, c);
    var base = [P.primario, mez(P.tarjeta, P.primario, 0.16), mez(P.primario, '#000', 0.42)];
    this.gajos.forEach(function (g, i) {
      var a0 = i * seg, a1 = a0 + seg, am = a0 + seg / 2;
      var col = g.color ? rgb(g.color) : g.mayor ? rgb(P.acento) : rgb(base[n % 2 === 0 ? (i % 2 === 0 ? 0 : 1) : i % 3]);
      if (g.tipo === 'gracias' && !g.color) col = mez(P.fondo, P.primario, 0.1);
      if (g.tipo === 'otra' && !g.color) col = mez(P.primario, '#fff', 0.5);
      if (g.agotado) col = mez(mez(col, [90, 96, 112], 0.85), P.fondo, 0.45);
      /* Gajo con volumen: más oscuro al centro, más vivo hacia el aro */
      x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, Rc, a0, a1); x.closePath();
      var gr = x.createRadialGradient(0, 0, Rc * 0.12, 0, 0, Rc);
      gr.addColorStop(0, css(mez(col, '#000', 0.5))); gr.addColorStop(0.55, css(col)); gr.addColorStop(1, css(mez(col, '#fff', 0.14)));
      x.fillStyle = gr; x.fill();
      /* Luz lateral de cada gajo */
      x.save(); x.clip(); x.rotate(a0);
      var lg = x.createLinearGradient(0, 0, 0, Rc * Math.sin(Math.min(seg, 1.2)));
      lg.addColorStop(0, 'rgba(255,255,255,.13)'); lg.addColorStop(0.5, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(0,0,0,.16)');
      x.fillStyle = lg; x.fillRect(0, -Rc, Rc, Rc * 2);
      x.restore();

      /* Contenido: ícono cerca del aro, texto a lo largo del radio */
      var claro = luz(col) > 0.6, tinta = claro ? css(mez(P.fondo, '#000', 0.2)) : '#ffffff';
      x.save(); x.rotate(am);
      x.globalAlpha = g.agotado ? 0.42 : 1;
      var tamIc = Math.min(Rc * 0.17, Rc * 0.8 * Math.tan(seg / 2) * 0.86), rIc = Rc * 0.8;
      var im = g.imagen ? yo._imgs[g.imagen] : null;
      x.save(); x.translate(rIc, 0); x.rotate(Math.PI / 2);
      if (im && im.complete && im.naturalWidth) {
        var k = Math.min(tamIc * 1.25 / im.naturalWidth, tamIc * 1.25 / im.naturalHeight);
        x.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k);
      } else {
        var p = trazo(g.icono);
        if (p) {
          x.beginPath(); x.arc(0, 0, tamIc * 0.62, 0, TAU);
          x.fillStyle = claro ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.12)'; x.fill();
          x.scale(tamIc / 30, tamIc / 30); x.translate(-12, -12);
          x.lineWidth = 1.9; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = tinta; x.stroke(p);
        }
      }
      x.restore();

      /* Texto: hasta dos renglones, se encoge hasta caber */
      var etq = String(g.corto || g.nombre || '').toUpperCase(), r0 = Rc * 0.27, r1 = rIc - tamIc * 0.78, largo = r1 - r0;
      var tam = Rc * 0.092, lineas;
      for (var v = 0; v < 14; v++) {
        x.font = '800 ' + tam.toFixed(1) + 'px Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
        lineas = partir(x, etq, largo);
        var alto = lineas.length * tam * 1.08, anchoDisp = 2 * (r0 + largo * 0.25) * Math.tan(seg / 2) * 0.8;
        var cabe = lineas.every(function (l) { return x.measureText(l).width <= largo; }) && alto <= anchoDisp && lineas.length <= 2;
        if (cabe) break;
        tam *= 0.93;
      }
      x.fillStyle = tinta; x.textAlign = 'right'; x.textBaseline = 'middle';
      x.shadowColor = claro ? 'transparent' : 'rgba(0,0,0,.45)'; x.shadowBlur = tam * 0.25; x.shadowOffsetY = tam * 0.06;
      try { x.letterSpacing = (tam * 0.03).toFixed(1) + 'px'; } catch (e) {}
      if (!g.agotado) lineas.forEach(function (l, j) { x.fillText(l, r1, (j - (lineas.length - 1) / 2) * tam * 1.08); });
      x.restore();

      /* Banda de agotado */
      if (g.agotado) {
        x.save(); x.rotate(am); x.translate(Rc * 0.47, 0);
        var tb = Math.min(Rc * 0.058, Rc * 0.3 * Math.tan(seg / 2) * 0.9);
        x.font = '800 ' + tb.toFixed(1) + 'px Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
        try { x.letterSpacing = (tb * 0.16).toFixed(1) + 'px'; } catch (e) {}
        var wb = x.measureText(yo.textoAgotado).width + tb * 1.3;
        x.fillStyle = css(P.fondo, 0.86); redondo(x, -wb / 2, -tb * 0.9, wb, tb * 1.8, tb * 0.9); x.fill();
        x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = Math.max(1, tb * 0.07); x.stroke();
        x.fillStyle = 'rgba(255,255,255,.86)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(yo.textoAgotado, tb * 0.08, tb * 0.06);
        x.restore();
      }
    });
    /* Divisiones metálicas */
    for (var i = 0; i < n; i++) {
      x.save(); x.rotate(i * seg);
      var dg = x.createLinearGradient(0, -Rc * 0.006, 0, Rc * 0.006);
      dg.addColorStop(0, css(mez(P.acento, '#000', 0.45))); dg.addColorStop(0.5, css(mez(P.acento, '#fff', 0.45))); dg.addColorStop(1, css(mez(P.acento, '#000', 0.5)));
      x.fillStyle = dg; x.fillRect(Rc * 0.1, -Rc * 0.006, Rc * 0.9, Rc * 0.012);
      x.restore();
    }
    /* Sombra interior del aro sobre la cara */
    var sg = x.createRadialGradient(0, 0, Rc * 0.8, 0, 0, Rc);
    sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.42)');
    x.beginPath(); x.arc(0, 0, Rc, 0, TAU); x.fillStyle = sg; x.fill();
    return cv;
  };

  function partir(x, t, ancho) {
    var p = t.split(/\s+/);
    if (p.length < 2 || x.measureText(t).width <= ancho) return [t];
    var mejor = null;
    for (var i = 1; i < p.length; i++) {
      var a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), w = Math.max(x.measureText(a).width, x.measureText(b).width);
      if (!mejor || w < mejor.w) mejor = { w: w, l: [a, b] };
    }
    return mejor.l;
  }
  function redondo(x, X, Y, W, H, r) {
    x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
  }

  /* ---------- Capa fija: sombra, aro metálico y brillo ---------- */
  Rueda.prototype._hacerFijo = function () {
    var m = this._m(), P = this.pal, S = m.S, R = m.R, Rc = m.Rc;
    var cv = document.createElement('canvas'); cv.width = cv.height = S;
    var x = cv.getContext('2d');
    /* Sombra y resplandor */
    var so = x.createRadialGradient(m.c, m.cy + R * 0.07, R * 0.8, m.c, m.cy + R * 0.07, R * 1.12);
    so.addColorStop(0, 'rgba(0,0,0,.6)'); so.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = so; x.fillRect(0, 0, S, S);
    var ha = x.createRadialGradient(m.c, m.cy, R * 0.9, m.c, m.cy, R * 1.12);
    ha.addColorStop(0, css(P.acento, 0.2)); ha.addColorStop(1, css(P.acento, 0));
    x.fillStyle = ha; x.fillRect(0, 0, S, S);
    /* Aro: metal con reflejos que rodean */
    x.save(); x.translate(m.c, m.cy);
    var oro = P.acento, cl = mez(oro, '#fff', 0.62), os = mez(oro, '#000', 0.58), g;
    if (x.createConicGradient) {
      g = x.createConicGradient(-Math.PI * 0.62, 0, 0);
      [[0, cl], [0.07, oro], [0.2, os], [0.34, oro], [0.46, cl], [0.54, oro], [0.7, os], [0.86, oro], [1, cl]].forEach(function (s) { g.addColorStop(s[0], css(s[1])); });
    } else {
      g = x.createLinearGradient(-R, -R, R, R); g.addColorStop(0, css(cl)); g.addColorStop(0.5, css(os)); g.addColorStop(1, css(oro));
    }
    x.beginPath(); x.arc(0, 0, R, 0, TAU); x.arc(0, 0, Rc, 0, TAU, true); x.fillStyle = g; x.fill('evenodd');
    /* Biseles */
    x.lineWidth = Math.max(1.5, R * 0.012);
    x.strokeStyle = css(mez(oro, '#fff', 0.72), 0.9); x.beginPath(); x.arc(0, 0, R - x.lineWidth / 2, 0, TAU); x.stroke();
    x.strokeStyle = css(mez(oro, '#000', 0.7), 0.9); x.beginPath(); x.arc(0, 0, Rc + x.lineWidth / 2, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = Math.max(1, R * 0.006); x.beginPath(); x.arc(0, 0, R - m.aro * 0.2, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.arc(0, 0, R - m.aro * 0.2 - x.lineWidth, 0, TAU); x.stroke();
    x.restore();
    return cv;
  };

  /* Foco encendido y apagado (se dibujan una vez) */
  Rueda.prototype._hacerFoco = function () {
    var m = this._m(), r = m.aro * 0.2, lado = Math.ceil(r * 8), P = this.pal, salida = {};
    [true, false].forEach(function (on) {
      var cv = document.createElement('canvas'); cv.width = cv.height = lado;
      var x = cv.getContext('2d'), c = lado / 2;
      if (on) {
        var h = x.createRadialGradient(c, c, r * 0.4, c, c, r * 3.8);
        h.addColorStop(0, 'rgba(255,244,214,.75)'); h.addColorStop(0.35, css(mez(P.acento, '#fff', 0.4), 0.28)); h.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = h; x.fillRect(0, 0, lado, lado);
      }
      var b = x.createRadialGradient(c - r * 0.3, c - r * 0.35, r * 0.1, c, c, r);
      if (on) { b.addColorStop(0, '#ffffff'); b.addColorStop(0.6, '#fff1c9'); b.addColorStop(1, css(mez(P.acento, '#fff', 0.35))); }
      else { b.addColorStop(0, css(mez(P.acento, '#fff', 0.2))); b.addColorStop(1, css(mez(P.acento, '#000', 0.62))); }
      x.beginPath(); x.arc(c, c, r, 0, TAU); x.fillStyle = b; x.fill();
      x.lineWidth = Math.max(1, r * 0.16); x.strokeStyle = 'rgba(0,0,0,.4)'; x.stroke();
      salida[on ? 'on' : 'off'] = cv;
    });
    return salida;
  };

  /* ---------- Dibujo de un cuadro ---------- */
  Rueda.prototype.pintar = function () {
    if (!this._tam) { this.medir(); if (!this._tam) return; }
    if (!this.gajos.length) return;
    var m = this._m(), x = this.ctx, P = this.pal, n = m.n, seg = this.seg, R = m.R, Rc = m.Rc, i;
    if (!this._cara) this._cara = this._hacerCara();
    if (!this._fijo) this._fijo = this._hacerFijo();
    if (!this._foco) this._foco = this._hacerFoco();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, m.S, m.S);
    x.drawImage(this._fijo, 0, 0);

    /* Cara giratoria */
    x.save(); x.translate(m.c, m.cy); x.rotate(this.a);
    x.drawImage(this._cara, -this._cara.width / 2, -this._cara.height / 2);
    /* Pernos en cada división */
    var rp = Rc * 0.965, tp = Math.max(2.5, R * 0.017);
    for (i = 0; i < n; i++) {
      var px = Math.cos(i * seg) * rp, py = Math.sin(i * seg) * rp;
      x.beginPath(); x.arc(px + tp * 0.25, py + tp * 0.35, tp * 1.1, 0, TAU); x.fillStyle = 'rgba(0,0,0,.35)'; x.fill();
      x.beginPath(); x.arc(px, py, tp, 0, TAU); x.fillStyle = css(mez(P.acento, '#fff', 0.55)); x.fill();
      x.lineWidth = Math.max(1, tp * 0.28); x.strokeStyle = css(mez(P.acento, '#000', 0.55)); x.stroke();
    }
    x.restore();

    /* Brillo fijo sobre la cara (no gira: da sensación de vidrio) */
    x.save(); x.translate(m.c, m.cy);
    x.beginPath(); x.arc(0, 0, Rc, 0, TAU); x.clip();
    var br = x.createLinearGradient(-Rc, -Rc, Rc * 0.3, Rc * 0.5);
    br.addColorStop(0, 'rgba(255,255,255,.2)'); br.addColorStop(0.42, 'rgba(255,255,255,.03)'); br.addColorStop(0.6, 'rgba(255,255,255,0)');
    x.fillStyle = br; x.beginPath(); x.ellipse(-Rc * 0.2, -Rc * 0.62, Rc * 1.15, Rc * 0.7, -0.35, 0, TAU); x.fill();
    x.restore();

    /* Focos del aro: corren; más rápido cuando la rueda gira */
    var focos = Math.max(16, Math.min(32, n * (n <= 8 ? 3 : 2))), rf = R - m.aro * 0.56, F = this._foco, lf = F.on.width;
    var vel = Math.abs(this.w), paso = this.t * (2.2 + Math.min(10, vel * 1.1));
    for (i = 0; i < focos; i++) {
      var af = i / focos * TAU + ARRIBA + TAU / focos / 2, on;
      if (this.fiesta > 0) on = (Math.floor(this.t * 7) + i) % 2 === 0;
      else on = mod(i - Math.floor(paso), 4) < 2;
      x.drawImage(on ? F.on : F.off, m.c + Math.cos(af) * rf - lf / 2, m.cy + Math.sin(af) * rf - lf / 2);
    }

    /* Centro */
    x.save(); x.translate(m.c, m.cy);
    var rh = Rc * 0.2;
    x.beginPath(); x.arc(0, rh * 0.12, rh * 1.12, 0, TAU); x.fillStyle = 'rgba(0,0,0,.4)'; x.fill();
    var hg = x.createConicGradient ? x.createConicGradient(-Math.PI * 0.7, 0, 0) : null;
    if (hg) [[0, mez(P.acento, '#fff', 0.7)], [0.25, mez(P.acento, '#000', 0.5)], [0.5, mez(P.acento, '#fff', 0.55)], [0.75, mez(P.acento, '#000', 0.55)], [1, mez(P.acento, '#fff', 0.7)]].forEach(function (s) { hg.addColorStop(s[0], css(s[1])); });
    x.beginPath(); x.arc(0, 0, rh, 0, TAU); x.fillStyle = hg || css(P.acento); x.fill();
    var cg = x.createRadialGradient(-rh * 0.25, -rh * 0.3, rh * 0.05, 0, 0, rh * 0.78);
    cg.addColorStop(0, css(mez(P.tarjeta, '#fff', 0.22))); cg.addColorStop(1, css(mez(P.fondo, '#000', 0.2)));
    x.beginPath(); x.arc(0, 0, rh * 0.76, 0, TAU); x.fillStyle = cg; x.fill();
    x.lineWidth = Math.max(1, rh * 0.03); x.strokeStyle = css(mez(P.acento, '#000', 0.4)); x.stroke();
    /* Rombo de marca: gira con la rueda */
    x.rotate(this.a + Math.PI / 4);
    var rb = rh * 0.3;
    x.fillStyle = css(P.acento); redondo(x, -rb, -rb, rb * 2, rb * 2, rb * 0.18); x.fill();
    x.fillStyle = 'rgba(255,255,255,.35)'; redondo(x, -rb, -rb, rb * 2, rb * 0.9, rb * 0.18); x.fill();
    x.restore();

    /* Puntero con rebote */
    x.save(); x.translate(m.c, m.cy - R - R * 0.035); x.rotate(this.punt);
    var L = R * 0.2, A = R * 0.068;
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = R * 0.04; x.shadowOffsetY = R * 0.016;
    x.beginPath(); x.moveTo(0, L); x.bezierCurveTo(A * 0.5, L * 0.55, A * 1.25, A * 0.9, A * 1.05, 0);
    x.arc(0, 0, A * 1.05, 0, Math.PI, true); x.bezierCurveTo(-A * 1.25, A * 0.9, -A * 0.5, L * 0.55, 0, L); x.closePath();
    var pg = x.createLinearGradient(-A, 0, A, 0);
    pg.addColorStop(0, css(mez(P.acento, '#fff', 0.7))); pg.addColorStop(0.45, css(P.acento)); pg.addColorStop(1, css(mez(P.acento, '#000', 0.5)));
    x.fillStyle = pg; x.fill();
    x.shadowColor = 'transparent';
    x.lineWidth = Math.max(1, R * 0.006); x.strokeStyle = css(mez(P.acento, '#000', 0.6)); x.stroke();
    x.beginPath(); x.arc(0, 0, A * 0.5, 0, TAU);
    var jg = x.createRadialGradient(-A * 0.15, -A * 0.18, A * 0.05, 0, 0, A * 0.5);
    jg.addColorStop(0, '#ffffff'); jg.addColorStop(1, css(mez(P.fondo, P.primario, 0.35)));
    x.fillStyle = jg; x.fill(); x.stroke();
    x.restore();
  };

  /* ---------- Bucle ---------- */
  Rueda.prototype.iniciar = function () {
    if (this.activa) return;
    this.activa = true; this._ult = 0; this.medir();
    this._raf = requestAnimationFrame(this._cuadro);
  };
  Rueda.prototype.detener = function () {
    this.activa = false; cancelAnimationFrame(this._raf);
    if (this.modo === 'giro' && this._giro) { this.a = this._giro.fin; this.w = 0; this.modo = 'reposo'; var g = this._giro; this._giro = null; g.ok(this.gajoBajoPuntero()); }
    if (this.modo !== 'giro') { this.modo = 'reposo'; this.w = 0; }
  };

  Rueda.prototype._paso = function (ahora) {
    if (!this.activa) return;
    var dt = this._ult ? Math.min(0.05, (ahora - this._ult) / 1000) : 0.016;
    this._ult = ahora; this.t += dt;
    var antes = this.a;

    if (this.modo === 'giro' && this._giro) {
      var G = this._giro, k = Math.min(1, (ahora - G.t0) / G.T), e = 1 - Math.pow(1 - k, G.n);
      this.a = G.ini + G.delta * e;
      this.w = (this.a - antes) / dt;
      if (k >= 1) { this.a = G.fin; this.w = 0; this.modo = 'reposo'; this._giro = null; this._enReposoDesde = this.t; G.ok(this.gajoBajoPuntero()); }
    } else if (this.modo === 'libre') {            /* soltada sin fuerza: se frena sola */
      this.a += this.w * dt; this.w *= Math.pow(0.04, dt);
      if (Math.abs(this.w) < 0.05) { this.w = 0; this.modo = 'reposo'; }
    } else if (this.modo === 'reposo' && this.reposo) {
      this.w = this.reposo; this.a += this.w * dt;
    } else if (this.modo === 'arrastre') {
      this.w = (this.a - (this._aPrev === undefined ? this.a : this._aPrev)) / dt; this._aPrev = this.a;
    }

    /* Pernos que cruzan el puntero → tic y rebote */
    if (this.seg) {
      var ref = this._aTic === undefined ? antes : this._aTic;
      var c0 = Math.floor((ARRIBA - ref) / this.seg), c1 = Math.floor((ARRIBA - this.a) / this.seg);
      this._aTic = this.a;
      if (c0 !== c1) {
        var dir = this.a > ref ? 1 : -1, v = Math.abs(this.w);
        this.puntV += -dir * lim(3 + v * 0.9, 4, 16);
        if (this.alTic) this.alTic(v);
      }
    }
    /* Resorte del puntero */
    var fuerza = -260 * this.punt - 17 * this.puntV;
    this.puntV += fuerza * dt; this.punt += this.puntV * dt;
    this.punt = lim(this.punt, -0.5, 0.5);
    if (this.fiesta > 0) this.fiesta -= dt;

    this.pintar();
    this._raf = requestAnimationFrame(this._cuadro);
  };

  /* ---------- Girar hasta un gajo concreto ----------
     op: { direccion: 1 | -1, velocidad: rad/s inicial (lanzamiento), duracion: s, vueltas, fraccion: 0–1 dentro del gajo } */
  Rueda.prototype.girarA = function (indice, op) {
    var yo = this; op = op || {};
    return new Promise(function (ok) {
      if (yo.modo === 'giro') return ok(-1);
      var n = 3.3, dir = op.direccion === -1 ? -1 : 1;
      /* Posición final dentro del gajo: lejos de los bordes, a veces cerca para dar suspenso */
      var f = op.fraccion !== undefined ? op.fraccion : (Math.random() < 0.3 ? (Math.random() < 0.5 ? 0.14 + Math.random() * 0.1 : 0.76 + Math.random() * 0.1) : 0.28 + Math.random() * 0.44);
      f = lim(f, 0.12, 0.88);
      var objetivo = ARRIBA - (indice + f) * yo.seg;                 /* a ≡ objetivo (mod 360°) */
      var resto = dir > 0 ? mod(objetivo - yo.a, TAU) : -mod(yo.a - objetivo, TAU);
      var T = lim(op.duracion || 8, 0.05, 14), delta;
      if (op.velocidad) {                                             /* lanzada con el dedo: respeta su velocidad inicial */
        var w0 = lim(Math.abs(op.velocidad), 7, 24);
        var crudo = w0 * lim(4.6 + w0 * 0.24, 5.5, 10) / n;
        delta = Math.abs(resto); while (delta < crudo) delta += TAU;
        T = delta * n / w0;
        if (op.duracion && op.duracion < 1) T = op.duracion;          /* modo de prueba */
      } else {
        var vueltas = op.vueltas || (5 + Math.floor(Math.random() * 3));
        delta = Math.abs(resto) + vueltas * TAU;
      }
      yo._giro = { ini: yo.a, delta: delta * dir, fin: yo.a + delta * dir, T: T * 1000, t0: performance.now(), n: n, ok: ok };
      yo.modo = 'giro'; yo._aTic = yo.a;
      if (!yo.activa) yo.iniciar();
    });
  };

  /* ---------- Arrastre con el dedo ---------- */
  Rueda.prototype.arrastre = function (op) {
    var yo = this, cv = this.cv, id = null, ultAng = 0, muestras = [];
    function ang(e) {
      var r = cv.getBoundingClientRect(), m = yo._m(), k = r.width / m.S;
      return Math.atan2(e.clientY - (r.top + m.cy * k), e.clientX - (r.left + m.c * k));
    }
    function dentro(e) {
      var r = cv.getBoundingClientRect(), m = yo._m(), k = r.width / m.S;
      var d = Math.hypot(e.clientX - (r.left + m.c * k), e.clientY - (r.top + m.cy * k));
      return d <= m.R * k * 1.04 && d >= m.Rc * k * 0.12;
    }
    cv.addEventListener('pointerdown', function (e) {
      if (id !== null || !op.puede() || yo.modo === 'giro' || !dentro(e)) return;
      id = e.pointerId; try { cv.setPointerCapture(id); } catch (x) {}
      yo.modo = 'arrastre'; yo.w = 0; yo._aPrev = yo.a;
      ultAng = ang(e); muestras = [{ t: performance.now(), a: yo.a }];
      e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      var a = ang(e), d = a - ultAng;
      if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
      ultAng = a; yo.a += d;
      var t = performance.now(); muestras.push({ t: t, a: yo.a });
      while (muestras.length > 2 && t - muestras[0].t > 110) muestras.shift();
    });
    function soltar(e) {
      if (e.pointerId !== id) return;
      id = null; yo._aPrev = undefined;
      var p = muestras[0], u = muestras[muestras.length - 1], dt = (u.t - p.t) / 1000;
      var w = dt > 0.012 ? (u.a - p.a) / dt : 0;
      if (performance.now() - u.t > 90) w = 0;                       /* se quedó quieto antes de soltar */
      yo.modo = 'libre'; yo.w = lim(w, -6, 6);
      op.alSoltar(w);
    }
    cv.addEventListener('pointerup', soltar);
    cv.addEventListener('pointercancel', soltar);
  };

  window.S360Rueda = Rueda;
  window.S360Rueda.icono = function (nombre, tam) {
    return '<svg viewBox="0 0 24 24" width="' + (tam || 24) + '" height="' + (tam || 24) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (ICONOS[nombre] || ICONOS.regalo) + '"/></svg>';
  };
})();
