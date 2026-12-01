/* ==========================================================================
   PRESENTACIÓN INTERACTIVA DE MARCA · STANDS 360
   Lógica de la historia (modo automático) y de la exploración.
   No hace falta editar este archivo: todo el contenido sale de config.js
   ========================================================================== */
(function () {
  'use strict';
  var C = window.S360_CONFIG || {};
  var HC = C.historia || {};
  var PRODS = (C.productos || []).filter(function (p) { return p && p.id; });
  var $ = function (id) { return document.getElementById(id); };
  var MARCA = (C.marca && C.marca.nombre) || 'TU MARCA';

  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n, dec) { return Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); }
  function cifraTxt(c) { return c ? (c.prefijo || '') + num(c.valor, c.decimales) + (c.sufijo || '') : ''; }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function prod(id) { for (var i = 0; i < PRODS.length; i++) if (PRODS[i].id === id) return PRODS[i]; return null; }
  function reducido() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ---------- Iconos propios (trazo, 24×24) ---------- */
  var IC = {
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    caja: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
    soporte: '<path d="M4 13v-1a8 8 0 0116 0v1"/><rect x="2.5" y="13" width="4" height="6" rx="1.5"/><rect x="17.5" y="13" width="4" height="6" rx="1.5"/><path d="M19.5 19c0 1.7-2 2.5-5 2.5"/>',
    escudo: '<path d="M12 3l8 3v6c0 4.6-3.2 7.8-8 9-4.800-1.200-8-4.400-8-9V6z"/><path d="M8.5 12l2.500 2.500 4.500-5"/>',
    hoja: '<path d="M5 19C5 10 10 4.500 20 4c.5 10-5 15.500-13 15"/><path d="M5 19c2.500-5 6-8 10-10"/>',
    rayo: '<path d="M13 2.500L4.500 14H11l-1 7.500L19 10h-6.500z"/>',
    auto: '<path d="M3 16v-3.500l2-5A2 2 0 016.900 6h10.200a2 2 0 011.900 1.500l2 5V16"/><path d="M3 12.500h18M3 16h18v2H3z"/><circle cx="7.500" cy="16" r="1.800"/><circle cx="16.500" cy="16" r="1.800"/>',
    alimentos: '<path d="M10 2.500h4v3.500l2 3.500V20a1.500 1.500 0 01-1.500 1.500h-5A1.500 1.500 0 018 20V9.500L10 6z"/><path d="M8 12.500h8M8 17h8"/>',
    mineria: '<path d="M3 20l6-10 4 6 2.500-3.500L21 20z"/><path d="M14 4.500c2.500.3 4.500 1.800 5.500 4M16 6l-5 5"/>',
    agua: '<path d="M12 3c3.500 4.300 6 7.300 6 10.500a6 6 0 01-12 0C6 10.300 8.500 7.300 12 3z"/><path d="M9.500 14.500a2.800 2.800 0 002.500 2.500"/>',
    energia: '<circle cx="12" cy="12" r="9"/><path d="M12.800 6.500L8.500 13h3.200l-.5 4.500L15.500 11h-3.200z"/>',
    fabrica: '<path d="M3 21V10l6 3.500V10l6 3.500V4h4v17z"/><path d="M7 17h2M12 17h2M17 17h0"/>',
    girar: '<path d="M4 12a8 8 0 0113.700-5.700L20 8.500M20 4v4.500h-4.500"/><path d="M20 12a8 8 0 01-13.700 5.700L4 15.500M4 20v-4.500h4.500"/>',
    comparar: '<rect x="3" y="5" width="7" height="14" rx="1.500"/><rect x="14" y="5" width="7" height="14" rx="1.500"/>',
    play: '<path d="M7 4.500v15l12-7.500z" fill="currentColor" stroke-linejoin="round"/>',
    pausa: '<rect x="6" y="4.500" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.500" width="4" height="15" rx="1" fill="currentColor"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v0M14 20v0M20 20h-3M20 17v0"/>',
    estrella: '<path d="M12 3l2.700 5.600 6.100.800-4.500 4.300 1.100 6.100L12 16.900 6.600 19.800l1.100-6.100L3.200 9.400l6.100-.800z"/>',
    menu: '<rect x="3.500" y="3.500" width="7" height="7" rx="1.500"/><rect x="13.500" y="3.500" width="7" height="7" rx="1.500"/><rect x="3.500" y="13.500" width="7" height="7" rx="1.500"/><rect x="13.500" y="13.500" width="7" height="7" rx="1.500"/>'
  };
  function ic(n) {
    if (!IC[n]) return S360.icon(n);
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>';
  }

  /* ==========================================================================
     SONIDO DE ESCENA (WebAudio sintetizado; sin archivos)
     ========================================================================== */
  var activado = false;                               // ¿ya hubo un toque o tecla? (los navegadores lo exigen para sonar)
  function puedeSonar() {
    return activado || HC.sinToque === true || (navigator.userActivation && navigator.userActivation.hasBeenActive);
  }
  var SND = (function () {
    var ac = null, salida = null, ruido = null;
    function ctx() {
      if (HC.sonido === false || !puedeSonar()) return null;
      if (S360.sfx.muted && S360.sfx.muted()) return null;
      if (!ac) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          ac = new AC();
          var comp = ac.createDynamicsCompressor();
          salida = ac.createGain();
          var v = C.sonido && typeof C.sonido.volumen === 'number' ? C.sonido.volumen : 0.7;
          salida.gain.value = Math.max(0, Math.min(1, v));
          salida.connect(comp); comp.connect(ac.destination);
          var b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0);
          for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
          ruido = b;
        } catch (e) { ac = null; return null; }
      }
      if (ac.state === 'suspended') { try { ac.resume(); } catch (e2) { /* sin audio */ } }
      return ac;
    }
    function tono(tipo, f0, f1, t0, dur, vol, ataque) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f0, t0);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + (ataque || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(salida); o.start(t0); o.stop(t0 + dur + 0.05);
      return g;
    }
    function soplo(t0, dur, f0, f1, vol, q) {
      var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = ruido; s.loop = true;
      f.type = 'bandpass'; f.Q.value = q || 1.2;
      f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(salida); s.start(t0); s.stop(t0 + dur + 0.05);
    }
    var S = {
      /* Alarma de planta: dos tonos alternados */
      alarma: function (veces, vol) {
        var t = ac.currentTime + 0.02, i;
        for (i = 0; i < (veces || 3) * 2; i++) tono('square', i % 2 ? 660 : 880, 0, t + i * 0.36, 0.33, (vol || 0.09), 0.02);
        for (i = 0; i < (veces || 3) * 2; i++) tono('sawtooth', i % 2 ? 330 : 440, 0, t + i * 0.36, 0.33, (vol || 0.09) * 0.6, 0.02);
      },
      /* Golpe grave de impacto */
      golpe: function (vol) {
        var t = ac.currentTime + 0.01;
        tono('sine', 150, 34, t, 1.1, vol || 0.9, 0.006);
        tono('triangle', 90, 30, t, 0.5, (vol || 0.9) * 0.5, 0.004);
        soplo(t, 0.22, 900, 120, 0.35, 0.6);
      },
      /* La máquina se apaga */
      caida: function () {
        var t = ac.currentTime + 0.01;
        tono('sawtooth', 520, 42, t, 1.0, 0.16, 0.02);
        tono('sine', 260, 30, t, 1.2, 0.3, 0.02);
      },
      whoosh: function (dur, vol) { var t = ac.currentTime + 0.01; soplo(t, dur || 0.7, 260, 5200, vol || 0.4, 0.9); },
      /* Tensión que sube antes del giro */
      subida: function (dur) {
        var t = ac.currentTime + 0.01, d = dur || 1.2;
        tono('sawtooth', 70, 420, t, d, 0.12, d * 0.8);
        soplo(t, d, 200, 7000, 0.3, 0.8);
      },
      /* Latido doble */
      pulso: function (vol) {
        var t = ac.currentTime + 0.01;
        tono('sine', 78, 42, t, 0.22, vol || 0.7, 0.008);
        tono('sine', 66, 38, t + 0.17, 0.26, (vol || 0.7) * 0.75, 0.008);
      },
      tic: function () { var t = ac.currentTime + 0.005; tono('square', 1700, 0, t, 0.03, 0.04, 0.002); },
      /* Acorde de resolución (mayor, abierto) */
      acorde: function (vol) {
        var t = ac.currentTime + 0.02, v = vol || 0.13;
        [146.83, 220, 293.66, 369.99, 440, 587.33].forEach(function (f, i) {
          tono('triangle', f, 0, t + i * 0.035, 3.4, v, 0.06);
          tono('sine', f * 2, 0, t + i * 0.035, 2.4, v * 0.35, 0.08);
        });
      },
      /* Campanilla para cada producto o cifra */
      brillo: function (n) {
        var t = ac.currentTime + 0.01, f = 880 * Math.pow(2, ((n || 0) % 6) * 2 / 12);
        tono('sine', f, 0, t, 0.7, 0.12, 0.005);
        tono('sine', f * 2.01, 0, t, 0.45, 0.05, 0.005);
      }
    };
    return {
      play: function (nombre, a, b) {
        if (!ctx()) return;
        try { S[nombre](a, b); } catch (e) { /* un sonido nunca debe romper la historia */ }
      },
      despertar: function () { ctx(); }
    };
  })();

  /* ==========================================================================
     VOZ DEL NARRADOR (speechSynthesis; opcional)
     ========================================================================== */
  var VOZ = (function () {
    var synth = window.speechSynthesis || null, voz = null, hablando = false, actual = null;
    var N = HC.narrador || {};
    function elegir() {
      if (!synth) return;
      var vs = [];
      try { vs = synth.getVoices() || []; } catch (e) { vs = []; }
      var pref = String(N.idioma || 'es-MX').toLowerCase();
      function busca(fn) { for (var i = 0; i < vs.length; i++) if (fn(String(vs[i].lang || '').toLowerCase().replace('_', '-'), vs[i])) return vs[i]; return null; }
      voz = busca(function (l) { return l === pref; }) ||
            busca(function (l) { return l === 'es-us' || l === 'es-419'; }) ||
            busca(function (l) { return l.indexOf('es') === 0; }) || null;
    }
    if (synth) {
      elegir();
      try { synth.addEventListener('voiceschanged', elegir); } catch (e) { /* navegadores antiguos */ }
    }
    function encendida() { return N.voz !== false && S360.data.get('voz', true) !== false; }
    return {
      disponible: function () { return !!(synth && voz); },
      encendida: encendida,
      alternar: function () { var v = !encendida(); S360.data.set('voz', v); if (!v) this.callar(); return v; },
      hablando: function () { return hablando; },
      decir: function (texto) {
        this.callar();
        if (!synth || !voz || !texto || !encendida() || !puedeSonar()) return false;
        if (S360.sfx.muted && S360.sfx.muted()) return false;
        try {
          var u = new SpeechSynthesisUtterance(texto);
          u.voice = voz; u.lang = voz.lang; u.rate = N.velocidad || 1; u.pitch = N.tono || 1;
          u.volume = C.sonido && typeof C.sonido.volumen === 'number' ? Math.min(1, C.sonido.volumen + 0.3) : 1;
          u.onend = u.onerror = function () { if (actual === u) { hablando = false; actual = null; } };
          actual = u; hablando = true;
          synth.speak(u);
          return true;
        } catch (e) { hablando = false; return false; }
      },
      callar: function () { hablando = false; actual = null; if (synth) { try { synth.cancel(); } catch (e) { /* nada */ } } },
      pausar: function (p) { if (synth) { try { p ? synth.pause() : synth.resume(); } catch (e) { /* nada */ } } }
    };
  })();

  /* ==========================================================================
     VISUALES DE CIFRAS (compartidos por la historia y "¿Por qué?")
     ========================================================================== */
  function visual(tipo, valor) {
    var s = '', i, j;
    if (tipo === 'globo') {
      s = '<svg viewBox="0 0 300 110" aria-hidden="true"><circle class="malla" cx="150" cy="55" r="50"/>' +
        '<ellipse class="malla" cx="150" cy="55" rx="20" ry="50"/><ellipse class="malla" cx="150" cy="55" rx="38" ry="50"/>' +
        '<path class="malla" d="M100 55h100M106 32h88M106 78h88"/>';
      [[128, 36], [141, 52], [170, 44], [160, 70], [182, 60], [118, 62], [150, 28], [136, 84]].forEach(function (p, k) {
        s += '<circle class="ping" style="--k:' + k + '" cx="' + p[0] + '" cy="' + p[1] + '" r="3.4"/>';
      });
      return s + '</svg>';
    }
    if (tipo === 'puntos') {
      s = '<svg viewBox="0 0 300 110" aria-hidden="true">';
      var k = 0;
      for (j = 0; j < 5; j++) for (i = 0; i < 16; i++) {
        var on = (i + j * 16) < 62;
        s += '<circle class="pt' + (on ? ' on' : '') + '" style="--k:' + (k++) + '" cx="' + (15 + i * 18) + '" cy="' + (15 + j * 20) + '" r="5"/>';
      }
      return s + '</svg>';
    }
    if (tipo === 'anillo') {
      var p = Math.max(1, Math.min(99.9, Number(valor) || 0)) / 100, a = p * 2 * Math.PI - Math.PI / 2;
      var x = 150 + 46 * Math.cos(a), y = 55 + 46 * Math.sin(a);
      return '<svg viewBox="0 0 300 110" aria-hidden="true"><circle class="base" cx="150" cy="55" r="46"/>' +
        '<path class="viva oro" pathLength="100" d="M150 9 A46 46 0 ' + (p > 0.5 ? 1 : 0) + ' 1 ' + x.toFixed(2) + ' ' + y.toFixed(2) + '"/>' +
        '<circle cx="150" cy="55" r="30" class="base" style="stroke-dasharray:2 6"/></svg>';
    }
    /* 'linea': línea de tiempo desde el año de inicio hasta hoy */
    var hoy = new Date().getFullYear(), ini = hoy - (Number(valor) || 0);
    s = '<svg viewBox="0 0 300 110" aria-hidden="true"><path class="base" d="M12 62H288"/><path class="viva" pathLength="100" d="M12 62H288"/>';
    for (i = 0; i <= 6; i++) s += '<path class="base" d="M' + (12 + i * 46) + ' 54v16"/>';
    s += '<circle cx="12" cy="62" r="6" fill="var(--b2)"/><circle cx="288" cy="62" r="8" fill="var(--g)"/>' +
      '<text x="12" y="98">' + ini + '</text><text x="288" y="98" text-anchor="end">HOY</text></svg>';
    return s;
  }
  function tarjetasCifras(lista) {
    return '<div class="cf-grid">' + (lista || []).slice(0, 4).map(function (c, i) {
      return '<div class="cf" style="--i:' + i + '"><div class="cf__vis">' + visual(c.visual || 'linea', c.valor) + '</div>' +
        '<div class="cf__num" data-cf="' + i + '">' + esc(c.prefijo || '') + '0' + esc(c.sufijo || '') + '</div>' +
        '<div class="cf__et">' + esc(c.etiqueta) + '</div></div>';
    }).join('') + '</div>';
  }
  function contarCifras(raiz, lista, retraso, sonido) {
    (lista || []).slice(0, 4).forEach(function (c, i) {
      var el = raiz.querySelector('[data-cf="' + i + '"]');
      if (!el) return;
      setTimeout(function () {
        if (!el.isConnected) return;
        S360.fx.countUp(el, c.valor, { duracion: 1700, prefijo: c.prefijo || '', sufijo: c.sufijo || '', decimales: c.decimales || 0, sonido: !!sonido });
      }, (retraso || 0) + i * 220);
    });
  }

  /* ==========================================================================
     HISTORIA · escenas
     Cada tipo: html(datos) → marcado; entra(el, datos, en) → programa sus efectos.
     en(ms, fn) agenda algo en el reloj de la escena (se detiene con la pausa).
     ========================================================================== */
  var enHistoria = PRODS.filter(function (p) { return p.enHistoria !== false; });
  var TIPOS = {
    gancho: {
      telon: 'negro',
      html: function (d) {
        return '<div class="g-faro"></div><div class="g-centro">' +
          '<div class="e-et g-alerta"><i></i><span>Alerta · ' + esc(d.etiqueta) + '</span></div>' +
          '<div class="g-reloj"><span class="g-hora">' + esc(d.hora || '3:17') + '</span><span class="g-lado"><span class="g-seg">:42</span><span class="g-per">' + esc(d.periodo || 'a. m.') + '</span></span></div>' +
          '<div class="g-graf"><div class="g-plano"><svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path class="rej" d="M0 20H1000M0 66H1000M0 112H1000"/></svg>' +
          '<div class="g-traza"><svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">' +
          '<defs><linearGradient id="g-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".6" stop-color="#fff"/><stop offset=".655" stop-color="' + esc(HC.colorAlarma || '#ff3d3d') + '"/><stop offset="1" stop-color="' + esc(HC.colorAlarma || '#ff3d3d') + '"/></linearGradient></defs>' +
          '<path class="tr" d="M0 46L40 38 80 48 120 34 160 44 200 30 240 42 280 36 320 46 360 32 400 40 440 34 480 44 520 30 560 40 600 34 640 42 662 112 1000 112"/></svg></div></div>' +
          '<div class="g-ejes"><span>Producción por minuto</span><b class="g-prod">240</b></div></div>' +
          '<h2 class="g-titulo">' + esc(d.titulo) + '</h2></div>';
      },
      entra: function (el, d, en) {
        var seg = el.querySelector('.g-seg'), pr = el.querySelector('.g-prod'), centro = el.querySelector('.g-centro'), s = 42;
        en(120, function () { SND.play('alarma', 3); });
        for (var k = 1; k < 14; k++) en(k * 1000, function () { s = (s + 1) % 60; seg.textContent = ':' + dos(s); SND.play('tic'); });
        [700, 1200, 1700, 2200].forEach(function (t, i) { en(t, function () { pr.textContent = String([238, 241, 236, 240][i]); }); });
        en(2850, function () {
          SND.play('caida');
          centro.classList.add('falla');
          S360.fx.countUp(pr, 0, { desde: 240, duracion: 380, sonido: false }).then(function () { pr.classList.add('cero'); });
        });
        en(4300, function () { SND.play('golpe'); });
        en(5600, function () { SND.play('alarma', 2, 0.05); });
      }
    },

    tension: {
      telon: 'rojo',
      html: function (d) {
        var c = d.contador || {};
        return '<div class="t-latido"><i></i><i></i><i></i></div><div class="t-centro">' +
          '<div class="t-crono"><span>' + esc(d.etiqueta || 'Tiempo de paro') + '</span><b class="t-reloj">00:00:00</b></div>' +
          '<div class="t-franja"></div>' +
          '<div class="t-num">' + esc(c.prefijo || '') + '0' + esc(c.sufijo || '') + '</div>' +
          '<div class="t-et">' + esc(c.etiqueta) + '</div>' +
          '<div class="t-franja"></div>' +
          '<div class="t-estados">' + (d.estados || []).slice(0, 3).map(function (e, i) {
            return '<div class="t-est" style="--i:' + i + '"><span>' + esc(e.titulo) + '</span><b>' + esc(e.valor) + '</b></div>';
          }).join('') + '</div>' +
          '<h2 class="e-tit t-titulo">' + esc(d.titulo) + '</h2></div>';
      },
      entra: function (el, d, en, dur) {
        var c = d.contador || {}, n = el.querySelector('.t-num');
        [300, 1500, 2600, 3600, 4500, 5300, 6000, 6650, 7250, 7800, 8300, 8800].forEach(function (t) { en(t, function () { SND.play('pulso'); }); });
        en(500, function () {
          S360.fx.countUp(n, c.valor || 0, { duracion: Math.max(2500, dur - 3200), prefijo: c.prefijo || '', sufijo: c.sufijo || '', decimales: c.decimales || 0, sonido: false });
        });
        (d.estados || []).slice(0, 3).forEach(function (e, i) { en(1600 + i * 900, function () { SND.play('tic'); SND.play('brillo', i); }); });
        en(5600, function () { SND.play('golpe', 0.7); });
      },
      tic: function (el, t, dur) {
        var r = el.querySelector('.t-reloj');
        if (!r) return;
        var s = Math.floor(Math.min(1, t / dur) * 47 * 60 + 12);
        r.textContent = '00:' + dos(Math.floor(s / 60)) + ':' + dos(s % 60);
      }
    },

    giro: {
      telon: 'negro', marca: false,
      html: function (d) {
        return '<div class="r-mundo"></div><div class="r-linea"></div><div class="r-anillos"><i></i><i></i><i></i></div>' +
          '<div class="r-centro"><div class="r-ante">' + esc(d.antetitulo) + '</div>' +
          '<div class="r-marca" data-marca></div><div class="r-regla"></div>' +
          '<h2 class="e-tit r-titulo">' + esc(d.titulo) + '</h2></div>';
      },
      entra: function (el, d, en) {
        en(1450, function () { SND.play('subida', 1.2); });
        en(2650, function () { SND.play('golpe', 0.8); SND.play('acorde'); });
        en(4000, function () { SND.play('whoosh', 0.6, 0.2); });
      }
    },

    promesa: {
      telon: 'barrido',
      html: function (d) {
        var m = d.medidor || {}, marcas = '', i;
        for (i = 0; i <= 30; i++) {
          var a = (135 + i * 9) * Math.PI / 180, r1 = i % 5 ? 93 : 91, r2 = 97;
          marcas += '<path class="marcas" d="M' + (100 + r1 * Math.cos(a)).toFixed(2) + ' ' + (100 + r1 * Math.sin(a)).toFixed(2) + 'L' + (100 + r2 * Math.cos(a)).toFixed(2) + ' ' + (100 + r2 * Math.sin(a)).toFixed(2) + '"/>';
        }
        var fin = 100 - Math.max(0, Math.min(100, Number(m.valor) || 0));
        return '<div class="p-grid"><div class="p-txt"><div class="e-et">' + esc(d.etiqueta) + '</div>' +
          '<h2 class="e-tit">' + esc(d.titulo) + '</h2><ul class="p-puntos">' +
          (d.puntos || []).slice(0, 3).map(function (p, i) {
            return '<li style="--i:' + i + '"><span class="p-ic">' + ic(p.icono) + '</span><span><b>' + esc(p.titulo) + '</b><small>' + esc(p.texto) + '</small></span></li>';
          }).join('') + '</ul></div>' +
          '<div class="p-med"><svg viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="p-grad" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="var(--b)"/><stop offset="1" stop-color="var(--g)"/></linearGradient></defs>' +
          '<circle class="orbita" cx="100" cy="100" r="99.500"/>' + marcas +
          '<path class="pista" d="M39.190 160.810A86 86 0 1 1 160.810 160.810"/>' +
          '<path class="arco" pathLength="100" style="--fin:' + fin + '" d="M39.190 160.810A86 86 0 1 1 160.810 160.810"/></svg>' +
          '<div class="p-dato"><b class="p-num">0' + esc(m.sufijo || '') + '</b><span>' + esc(m.etiqueta) + '</span><em>En operación</em></div></div></div>';
      },
      entra: function (el, d, en) {
        var m = d.medidor || {}, n = el.querySelector('.p-num');
        en(60, function () { SND.play('whoosh', 0.7, 0.3); });
        en(900, function () { S360.fx.countUp(n, m.valor || 0, { duracion: 2600, sufijo: m.sufijo || '', decimales: m.decimales || 0, sonido: false }); });
        (d.puntos || []).slice(0, 3).forEach(function (p, i) { en(1200 + i * 700, function () { SND.play('brillo', i * 2); }); });
        en(3500, function () { SND.play('acorde', 0.08); });
      }
    },

    productos: {
      telon: 'persiana',
      duracion: function (d) { return enHistoria.length * (d.segundosPorProducto || 3.8) * 1000 + 300; },
      html: function (d) {
        return '<div class="d-cab"><div class="e-et">' + esc(d.etiqueta) + '</div></div>' +
          enHistoria.map(function (p, i) {
            return '<div class="d-item' + (i % 2 ? ' inv' : '') + '" data-e="' + esc(p.entrada || 'derecha') + '" data-k="' + i + '">' +
              '<div class="d-escena"><div class="d-indice">' + dos(i + 1) + '</div><div class="d-plato"></div>' +
              '<img class="d-img" src="' + esc(p.imagen) + '" alt="" draggable="false"></div>' +
              '<div class="d-info"><div class="d-cat">' + esc(p.categoria) + '</div><h2 class="d-nom">' + esc(p.nombre) + '</h2>' +
              '<div class="d-cifra"><b>' + esc(cifraTxt(p.cifra)) + '</b><span>' + esc(p.cifra && p.cifra.etiqueta) + '</span></div></div></div>';
          }).join('') +
          '<div class="d-tira">' + enHistoria.map(function (p) { return '<span><img src="' + esc(p.imagen) + '" alt="" draggable="false"></span>'; }).join('') + '</div>';
      },
      entra: function (el, d, en) {
        var items = el.querySelectorAll('.d-item'), tira = el.querySelectorAll('.d-tira span'), paso = (d.segundosPorProducto || 3.8) * 1000;
        enHistoria.forEach(function (p, i) {
          en(i * paso, function () {
            [].forEach.call(items, function (x, k) { x.classList.toggle('on', k === i); });
            [].forEach.call(tira, function (x, k) { x.classList.toggle('on', k === i); });
            el.classList.toggle('par', i % 2 === 1);
            SND.play('whoosh', 0.5, 0.3);
            var b = items[i].querySelector('.d-cifra b');
            if (p.cifra && b) {
              b.textContent = (p.cifra.prefijo || '') + '0' + (p.cifra.sufijo || '');
              setTimeout(function () {
                if (b.isConnected) S360.fx.countUp(b, p.cifra.valor, { duracion: 1100, prefijo: p.cifra.prefijo || '', sufijo: p.cifra.sufijo || '', decimales: p.cifra.decimales || 0, sonido: false });
              }, 650);
            }
          });
          en(i * paso + 620, function () { SND.play('brillo', i); });
        });
      }
    },

    prueba: {
      telon: 'iris',
      html: function (d) {
        var gl = '';
        for (var i = 1; i <= 5; i++) gl += '<ellipse class="gl" cx="100" cy="100" rx="' + (i * 16) + '" ry="96"/>';
        for (i = -3; i <= 3; i++) { var y = 100 + i * 26, w = Math.sqrt(Math.max(0, 96 * 96 - (i * 26) * (i * 26))); gl += '<path class="gl" d="M' + (100 - w).toFixed(1) + ' ' + y + 'H' + (100 + w).toFixed(1) + '"/>'; }
        return '<div class="v-globo"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="gl" cx="100" cy="100" r="96"/><g class="gira"><circle class="gl" cx="100" cy="100" r="99" stroke-dasharray="1 6"/></g>' + gl + '</svg></div>' +
          '<div class="v-cuerpo anim"><div class="v-cab"><div class="e-et">' + esc(d.etiqueta) + '</div><h2 class="e-tit">' + esc(d.titulo) + '</h2></div>' +
          tarjetasCifras(d.cifras) + '</div>';
      },
      entra: function (el, d, en) {
        en(80, function () { SND.play('acorde', 0.07); });
        en(700, function () { contarCifras(el, d.cifras, 0, false); });
        (d.cifras || []).slice(0, 4).forEach(function (c, i) { en(600 + i * 220, function () { SND.play('brillo', i * 2 + 1); }); });
      }
    },

    cierre: {
      telon: 'barrido', marca: false, cierre: true,
      html: function (d) {
        var imgs = PRODS.map(function (p) { return '<img src="' + esc(p.imagen) + '" alt="" draggable="false">'; }).join('');
        return '<div class="c-ondas"><i></i><i></i><i></i></div>' +
          '<div class="c-centro"><div class="c-marca" data-marca></div><h2 class="e-tit">' + esc(d.titulo) + '</h2>' +
          '<div class="c-btn">' + S360.icon('toque') + '<span>' + esc(d.boton || 'Toca para explorar') + '</span></div></div>' +
          '<div class="c-marq"><div class="c-pista">' + imgs + imgs + imgs + imgs + '</div></div>';
      },
      entra: function (el, d, en) {
        en(150, function () { SND.play('acorde'); });
        en(950, function () { SND.play('brillo', 4); });
      }
    }
  };

  var ESC = (HC.escenas || []).filter(function (e) { return e && TIPOS[e.tipo] && (e.tipo !== 'productos' || enHistoria.length); });

  /* ---------- Motor de la historia ---------- */
  var H = { i: -1, t: 0, dur: 0, cues: [], pausa: false, activo: false, cambiando: null, ultimo: 0, reloj: null, tipo: null, el: null };
  var elH = $('historia'), elEsc = $('escenas'), elProg = $('prog'), elSubs = $('subs'), elTxt = $('subs-txt');

  function duracion(e) {
    var T = TIPOS[e.tipo];
    return T.duracion ? T.duracion(e) : Math.max(3, Number(e.duracion) || 8) * 1000;
  }
  function pintarProgreso() {
    elProg.innerHTML = ESC.map(function (e) { return '<div class="prog__seg"><i></i><span>' + esc(e.nombre || '') + '</span></div>'; }).join('');
  }
  function marcarProgreso() {
    [].forEach.call(elProg.children, function (s, k) {
      s.classList.toggle('hecho', k < H.i);
      s.classList.toggle('act', k === H.i);
      s.firstChild.style.setProperty('--p', k === H.i ? Math.min(1, H.t / (H.dur || 1)).toFixed(3) : 0);
    });
  }
  function subtitulo(texto, dur) {
    var N = HC.narrador || {};
    elTxt.innerHTML = '';
    elSubs.classList.remove('hablando');
    if (!texto) return;
    var hablo = VOZ.decir(texto);
    if (N.subtitulos === false) return;
    var palabras = texto.split(/\s+/), paso = Math.max(170, Math.min(330, (dur * 0.62) / palabras.length));
    palabras.forEach(function (p, k) {
      var sp = document.createElement('span');
      sp.textContent = p;
      elTxt.appendChild(sp);
      elTxt.appendChild(document.createTextNode(' '));
      en(350 + k * paso, function () { sp.classList.add('v'); });
    });
    en(300, function () { elSubs.classList.add('hablando'); });
    en(350 + palabras.length * paso + 500, function () { if (!hablo || !VOZ.hablando()) elSubs.classList.remove('hablando'); });
  }
  function en(ms, fn) { H.cues.push({ t: ms, fn: fn, ok: false }); }

  function montar(i) {
    var e = ESC[i], T = TIPOS[e.tipo];
    H.i = i; H.t = 0; H.cues = []; H.tipo = T; H.dur = duracion(e); H.cambiando = null;
    var el = document.createElement('div');
    el.className = 'esc esc--' + e.tipo;
    el.innerHTML = T.html(e);
    [].forEach.call(el.querySelectorAll('[data-marca]'), function (m) { S360.brand.mount(m); });
    var viejo = H.el;
    elEsc.appendChild(el);
    void el.offsetWidth;
    el.classList.add('on');
    if (viejo) { viejo.classList.remove('on'); setTimeout(function () { if (viejo.parentNode) viejo.parentNode.removeChild(viejo); }, 520); }
    H.el = el;
    elH.classList.toggle('con-marca', T.marca !== false && i >= indiceGiro);
    elH.classList.toggle('es-cierre', !!T.cierre);
    T.entra(el, e, en, H.dur);
    subtitulo(String(e.narracion || '').replace(/\{marca\}/g, MARCA), H.dur);
    marcarProgreso();
  }
  var indiceGiro = (function () { for (var k = 0; k < ESC.length; k++) if (ESC[k].tipo === 'giro') return k; return 0; })();

  function ir(i, inmediato) {
    if (!ESC.length) return;
    i = ((i % ESC.length) + ESC.length) % ESC.length;
    if (H.cambiando) { clearTimeout(H.cambiando.reloj); H.cambiando = null; }
    VOZ.callar();
    var T = TIPOS[ESC[i].tipo], telon = $('telon');
    if (inmediato || reducido()) { telon.className = 'telon'; return montar(i); }
    telon.className = 'telon'; void telon.offsetWidth; telon.className = 'telon telon--' + (T.telon || 'negro');
    var espera = { negro: 330, rojo: 150, barrido: 400, persiana: 340, iris: 390 }[T.telon] || 300;
    H.cambiando = { reloj: setTimeout(function () { montar(i); }, espera) };
  }
  function tic() {
    var ahora = performance.now(), dt = Math.min(1000, ahora - H.ultimo);
    H.ultimo = ahora;
    if (!H.activo || H.pausa || H.cambiando || H.i < 0) return;
    H.t += dt;
    for (var k = 0; k < H.cues.length; k++) {
      var c = H.cues[k];
      if (!c.ok && c.t <= H.t) { c.ok = true; try { c.fn(); } catch (e) { /* una escena nunca detiene la historia */ } }
    }
    if (H.tipo && H.tipo.tic) H.tipo.tic(H.el, H.t, H.dur);
    marcarProgreso();
    if (H.t >= H.dur) {
      var N = HC.narrador || {};
      if (N.esperarVoz !== false && VOZ.hablando() && H.t < H.dur + 3000) return;
      ir(H.i + 1);
    }
  }
  function iniciar() {
    detener();
    H.activo = true; H.pausa = false; H.ultimo = performance.now();
    elH.classList.remove('en-pausa');
    elEsc.innerHTML = ''; H.el = null;
    ir(0, true);
    H.reloj = setInterval(tic, 40);
  }
  function detener() {
    H.activo = false;
    if (H.reloj) { clearInterval(H.reloj); H.reloj = null; }
    if (H.cambiando) { clearTimeout(H.cambiando.reloj); H.cambiando = null; }
    H.cues = [];
    VOZ.callar();
  }
  function pausar(p) {
    if (!H.activo) return;
    H.pausa = p === undefined ? !H.pausa : !!p;
    elH.classList.toggle('en-pausa', H.pausa);
    $('h-pausa').innerHTML = H.pausa ? ic('pausa') + '<span>En pausa</span>' : '';
    VOZ.pausar(H.pausa);
  }

  /* ==========================================================================
     EXPLORACIÓN
     ========================================================================== */
  var X = nuevoEstado();
  function nuevoEstado() { return { interes: [], cmp: [], eligiendo: false, prod: 0, caso: 0, vistos: {}, capitulos: {}, inicio: 0, registro: false }; }
  var ORDEN = ['menu', 'catalogo', 'porque', 'casos', 'solicitar'];
  var M = C.menu || {}, CAPS = M.capitulos || {}, CAT = C.catalogo || {}, PQ = C.porque || {}, CAS = C.casos || {}, SOL = C.solicitar || {};
  var CASOS = (CAS.lista || []).filter(Boolean);

  function barra(atras, textoAtras, icono) {
    return '<header class="barra"><button type="button" class="s360-btn s360-btn--fantasma s360-btn--sm barra__atras" data-ir="' + atras + '">' +
      (icono ? ic(icono) : S360.icon('atras')) + '<span>' + esc(textoAtras) + '</span></button>' +
      '<div class="barra__marca" data-s360-brand></div><div class="barra__esp"></div>' +
      '<button type="button" class="barra__sel" data-ir="solicitar" data-s360-tap data-n="0" aria-label="Mi selección">' + ic('estrella').replace('<svg', '<svg width="20" height="20"') + '<span>Mi selección</span><b>0</b></button></header>';
  }
  function cab(etiqueta, titulo, extra) {
    return '<div class="cab"><div class="cab__t"><div class="s360-eyebrow s360-in" style="--i:0">' + esc(etiqueta) + '</div>' +
      '<h1 class="s360-h1 s360-in" style="--i:1">' + esc(titulo) + '</h1></div>' + (extra || '') + '</div>';
  }

  function construir() {
    /* --- Menú --- */
    var tres = PRODS.slice(0, 3), primera = (PQ.cifras || [])[0] || { valor: 0, sufijo: '' };
    function capBtn(clave, n, arte) {
      var c = CAPS[clave] || {};
      return '<button type="button" class="cap cap--' + clave.slice(0, 3) + ' s360-in" style="--i:' + (n + 1) + '" data-ir="' + clave + '" data-s360-tap>' +
        '<span class="cap__arte" aria-hidden="true">' + arte + '</span><span class="cap__n">' + dos(n) + '</span>' +
        '<span class="cap__ir">' + S360.icon('flecha') + '</span>' +
        '<span class="cap__t">' + esc(c.titulo) + '</span><span class="cap__p">' + esc(c.texto) + '</span></button>';
    }
    var industrias = CASOS.slice(0, 4).map(function (c) { return '<i>' + ic(c.icono || 'fabrica') + '</i>'; }).join('');
    $('menu').innerHTML = barra('historia', M.verHistoria || 'Ver la historia', 'play') + '<div class="cuerpo">' +
      cab(M.saludo || '', M.titulo || '') + '<div class="caps">' +
      capBtn('catalogo', 1, [tres[0], tres[1], tres[2]].filter(Boolean).map(function (p) { return '<img src="' + esc(p.imagen) + '" alt="" draggable="false">'; }).join('')) +
      capBtn('porque', 2, '<b>' + esc(num(primera.valor, primera.decimales)) + '</b><span>' + esc(String(primera.sufijo || '').trim()) + '</span>') +
      capBtn('casos', 3, industrias) +
      capBtn('solicitar', 4, ic('qr')) + '</div></div>';

    /* --- Catálogo --- */
    $('catalogo').innerHTML = barra('menu', 'Menú') + '<div class="cuerpo">' +
      cab(CAT.etiqueta || 'Catálogo', CAT.titulo || 'Productos',
        '<button type="button" class="s360-btn s360-btn--secundario s360-btn--sm s360-in" style="--i:2" id="btn-cmp">' + ic('comparar') + '<span>' + esc(CAT.comparar || 'Comparar') + '</span></button>') +
      '<div class="prods">' + PRODS.map(function (p, i) {
        return '<button type="button" class="prod s360-in" style="--i:' + (i + 2) + '" data-prod="' + i + '" data-s360-tap>' +
          '<span class="prod__chk">' + S360.icon('check') + '</span>' +
          '<span class="prod__img"><img src="' + esc(p.imagen) + '" alt="" draggable="false"></span>' +
          '<span class="prod__txt"><span class="prod__cat">' + esc(p.categoria) + '</span><span class="prod__nom">' + esc(p.nombre) + '</span>' +
          '<span class="prod__cif"><b>' + esc(cifraTxt(p.cifra)) + '</b> ' + esc(p.cifra && p.cifra.etiqueta) + '</span></span></button>';
      }).join('') + '</div>' +
      '<div class="cmp-bar"><span id="cmp-txt"></span><div class="s360-row"><button type="button" class="s360-btn s360-btn--fantasma s360-btn--sm" id="cmp-cancelar">Cancelar</button>' +
      '<button type="button" class="s360-btn s360-btn--sm" id="cmp-ir" disabled>Comparar</button></div></div></div>';

    /* --- Detalle --- */
    $('detalle').innerHTML = barra('catalogo', 'Productos') + '<div class="cuerpo"><div class="det">' +
      '<div class="vis" id="vis"><div class="vis__rej"></div><div class="vis__num" id="vis-num"></div><div class="vis__plato"></div>' +
      '<div class="vis__obj"><img id="vis-img" alt="" draggable="false"></div><div class="vis__brillo"></div>' +
      '<button type="button" class="vis__nav vis__nav--a" id="vis-ant" aria-label="Producto anterior" data-s360-tap>' + S360.icon('atras') + '</button>' +
      '<button type="button" class="vis__nav vis__nav--s" id="vis-sig" aria-label="Producto siguiente" data-s360-tap>' + S360.icon('flecha') + '</button>' +
      '<div class="vis__ayuda">' + ic('girar') + '<span>Arrastra para girar</span></div></div>' +
      '<div class="ficha"><div class="ficha__sc s360-scroll" id="ficha"></div>' +
      '<div class="ficha__acc"><button type="button" class="s360-btn s360-btn--secundario" id="det-cmp">' + ic('comparar') + '<span>Comparar</span></button>' +
      '<button type="button" class="s360-btn btn-int" id="det-int" data-s360-rapido></button></div></div></div></div>';

    /* --- Comparador --- */
    $('comparar').innerHTML = barra('catalogo', 'Productos') + '<div class="cuerpo">' + cab('Comparador', 'Frente a frente') + '<div class="cmp" id="cmp"></div></div>';

    /* --- ¿Por qué? --- */
    $('porque').innerHTML = barra('menu', 'Menú') + '<div class="cuerpo"><div class="pq">' +
      '<div class="pq__txt"><div class="s360-eyebrow s360-in" style="--i:0">' + esc(PQ.etiqueta) + '</div>' +
      '<h1 class="s360-h1 s360-in" style="--i:1">' + esc(PQ.titulo) + '</h1>' +
      '<p class="s360-lead-text s360-in" style="--i:2">' + esc(PQ.texto) + '</p>' +
      '<div class="pils s360-in" style="--i:3">' + (PQ.pilares || []).slice(0, 4).map(function (p) {
        return '<div class="pil"><i>' + ic(p.icono) + '</i><span><b>' + esc(p.titulo) + '</b><small>' + esc(p.texto) + '</small></span></div>';
      }).join('') + '</div></div><div id="pq-cifras"></div></div></div>';

    /* --- Casos --- */
    $('casos').innerHTML = barra('menu', 'Menú') + '<div class="cuerpo">' + cab(CAS.etiqueta || 'Casos', CAS.titulo || '') +
      '<div class="tabs s360-scroll s360-scroll-x s360-in" style="--i:2" id="tabs">' + CASOS.map(function (c, i) {
        return '<button type="button" class="tab" data-caso="' + i + '" data-s360-tap>' + ic(c.icono || 'fabrica') + '<span>' + esc(c.industria) + '</span></button>';
      }).join('') + '</div><div class="caso s360-in" style="--i:3" id="caso"></div>' +
      '<div class="puntos" id="caso-puntos">' + CASOS.map(function () { return '<i></i>'; }).join('') + '</div></div>';

    /* --- Solicitar --- */
    $('solicitar').innerHTML = barra('menu', 'Menú') + '<div class="cuerpo">' + cab(SOL.etiqueta || 'Solicitar información', SOL.titulo || '') +
      '<div class="elige">' + PRODS.map(function (p, i) {
        return '<button type="button" class="op s360-in" style="--i:' + (i + 2) + '" data-op="' + esc(p.id) + '" data-s360-rapido aria-pressed="false">' +
          '<span class="op__chk">' + S360.icon('check') + '</span><span class="op__img"><img src="' + esc(p.imagen) + '" alt="" draggable="false"></span>' +
          '<span class="op__t"><small>' + esc(p.categoria) + '</small><b>' + esc(p.nombre) + '</b></span></button>';
      }).join('') + '</div><div class="sol-pie"><div class="sol-pie__n" id="sol-n"></div><div class="s360-row">' +
      (C.url ? '<button type="button" class="s360-btn s360-btn--fantasma" id="sol-qr">' + ic('qr') + '<span>' + esc(SOL.soloQr || 'Solo quiero la ficha') + '</span></button>' : '') +
      '<button type="button" class="s360-btn" id="sol-ir" disabled><span>' + esc(SOL.boton || 'Continuar') + '</span>' + S360.icon('flecha') + '</button></div></div></div>';

    /* --- Gracias --- */
    $('gracias').innerHTML = barra('menu', 'Menú') + '<div class="cuerpo"><div class="gr">' +
      '<div class="gr__txt"><div class="gr__ok">' + S360.icon('check') + '</div>' +
      '<h1 class="s360-h1 s360-in" style="--i:1" id="gr-tit"></h1><p class="s360-lead-text s360-in" style="--i:2;text-align:inherit" id="gr-txt"></p>' +
      '<div class="gr__lista s360-in" style="--i:3" id="gr-lista"></div>' +
      '<div class="s360-row s360-in" style="--i:4"><button type="button" class="s360-btn s360-btn--secundario" data-ir="menu">Seguir explorando</button>' +
      '<button type="button" class="s360-btn" data-ir="historia">Terminar</button></div>' +
      '<div class="gr__cuenta" id="gr-cuenta"></div></div>' +
      '<div class="gr__qr s360-in" style="--i:2" id="gr-qr"><div class="s360-qr" id="gr-qr-c"></div><div><div class="s360-h3">' + esc(SOL.qrTitulo || 'Llévate la ficha') + '</div>' +
      '<p class="s360-small s360-mut" style="margin-top:.4em">' + esc(SOL.qrTexto || '') + '</p></div></div></div></div>';
  }

  /* ---------- Selección de interés ---------- */
  function actualizarSel(salta) {
    [].forEach.call(document.querySelectorAll('.barra__sel'), function (b) {
      b.setAttribute('data-n', X.interes.length);
      var n = b.querySelector('b');
      n.textContent = X.interes.length;
      if (salta) { n.classList.remove('salta'); void n.offsetWidth; n.classList.add('salta'); }
    });
    [].forEach.call(document.querySelectorAll('.prod'), function (b) { b.classList.toggle('is-int', X.interes.indexOf(PRODS[+b.getAttribute('data-prod')].id) >= 0); });
    [].forEach.call(document.querySelectorAll('.op'), function (b) {
      var on = X.interes.indexOf(b.getAttribute('data-op')) >= 0;
      b.classList.toggle('is-sel', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var n = X.interes.length;
    if ($('sol-n')) $('sol-n').innerHTML = n ? '<b>' + n + '</b> ' + (n === 1 ? 'producto elegido' : 'productos elegidos') : esc(SOL.texto || '');
    if ($('sol-ir')) $('sol-ir').disabled = !n;
    pintarBotonInteres();
  }
  function alternarInteres(id) {
    var k = X.interes.indexOf(id);
    if (k >= 0) X.interes.splice(k, 1); else X.interes.push(id);
    S360.sfx.play(k >= 0 ? 'tap' : 'ok');
    actualizarSel(true);
  }
  function pintarBotonInteres() {
    var b = $('det-int'), p = PRODS[X.prod];
    if (!b || !p) return;
    var on = X.interes.indexOf(p.id) >= 0;
    b.classList.toggle('is-on', on);
    b.innerHTML = (on ? S360.icon('check') : ic('estrella')) + '<span>' + (on ? 'En mi selección' : 'Me interesa') + '</span>';
  }

  /* ---------- Catálogo y comparador ---------- */
  function modoComparar(on, pre) {
    X.eligiendo = !!on;
    X.cmp = on && pre ? [pre] : [];
    $('catalogo').classList.toggle('eligiendo', X.eligiendo);
    $('btn-cmp').hidden = X.eligiendo;
    pintarCmpSel();
  }
  function pintarCmpSel() {
    [].forEach.call(document.querySelectorAll('.prod'), function (b) { b.classList.toggle('is-sel', X.eligiendo && X.cmp.indexOf(PRODS[+b.getAttribute('data-prod')].id) >= 0); });
    $('cmp-txt').textContent = (window.innerWidth < 600 ? 'Elige dos' : (CAT.ayudaComparar || 'Toca dos productos')) + ' · ' + X.cmp.length + ' de 2';
    $('cmp-ir').disabled = X.cmp.length !== 2;
  }
  function pintarComparador() {
    var a = prod(X.cmp[0]), b = prod(X.cmp[1]);
    if (!a || !b) return S360.screens.show('catalogo');
    var etiquetas = [];
    [a, b].forEach(function (p) { (p.specs || []).forEach(function (s) { if (etiquetas.indexOf(s[0]) < 0) etiquetas.push(s[0]); }); });
    function val(p, e) { for (var i = 0; i < (p.specs || []).length; i++) if (p.specs[i][0] === e) return p.specs[i][1]; return '—'; }
    function col(p) { return '<button type="button" class="cmp__p" data-ver="' + esc(p.id) + '" data-s360-tap><i><img src="' + esc(p.imagen) + '" alt="" draggable="false"></i><small>' + esc(p.categoria) + '</small><b>' + esc(p.nombre) + '</b></button>'; }
    $('cmp').innerHTML = '<div class="cmp__top">' + col(a) + '<div class="cmp__vs">VS</div>' + col(b) + '</div>' +
      '<div class="cmp__filas s360-scroll">' +
      '<div class="cmp__f" style="--i:0"><b>' + esc(cifraTxt(a.cifra)) + ' ' + esc(a.cifra && a.cifra.etiqueta) + '</b><span>Dato clave</span><b>' + esc(cifraTxt(b.cifra)) + ' ' + esc(b.cifra && b.cifra.etiqueta) + '</b></div>' +
      etiquetas.map(function (e, i) { return '<div class="cmp__f" style="--i:' + (i + 1) + '"><b>' + esc(val(a, e)) + '</b><span>' + esc(e) + '</span><b>' + esc(val(b, e)) + '</b></div>'; }).join('') + '</div>' +
      '<div class="cmp__acc"><button type="button" class="s360-btn s360-btn--secundario s360-btn--sm" id="cmp-otros">Comparar otros</button>' +
      '<button type="button" class="s360-btn s360-btn--sm" id="cmp-ambos">' + ic('estrella') + '<span>Me interesan los dos</span></button></div>';
  }

  /* ---------- Detalle con giro simulado ---------- */
  var giro = { rx: 0, ry: 0, tx: 0, ty: 0, arrastre: false, x0: 0, y0: 0, t0: 0, libre: 0 };
  function verProducto(i, dir) {
    if (!PRODS.length) return;
    X.prod = ((i % PRODS.length) + PRODS.length) % PRODS.length;
    var p = PRODS[X.prod];
    X.vistos[p.id] = 1;
    $('vis-num').textContent = dos(X.prod + 1);
    var img = $('vis-img'), vis = $('vis');
    img.src = p.imagen; img.alt = p.nombre;
    vis.classList.remove('cambia'); void vis.offsetWidth; vis.classList.add('cambia');
    giro.tx = (dir || 1) * -0.5; giro.rx = (dir || 1) * 0.9;
    $('ficha').innerHTML = '<div class="ficha__cat">' + esc(p.categoria) + ' · ' + dos(X.prod + 1) + ' de ' + dos(PRODS.length) + '</div>' +
      '<h1 class="ficha__nom">' + esc(p.nombre) + '</h1><p class="ficha__res">' + esc(p.resumen) + '</p>' +
      (p.cifra ? '<div class="ficha__cif"><b id="ficha-num">' + esc(cifraTxt(p.cifra)) + '</b><span>' + esc(p.cifra.etiqueta) + '</span></div>' : '') +
      '<dl class="specs">' + (p.specs || []).map(function (s) { return '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '</dl>' +
      ((p.aplicaciones || []).length ? '<div class="apps">' + p.aplicaciones.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div>' : '');
    $('ficha').scrollTop = 0;
    if (p.cifra && $('ficha-num')) S360.fx.countUp($('ficha-num'), p.cifra.valor, { duracion: 900, prefijo: p.cifra.prefijo || '', sufijo: p.cifra.sufijo || '', decimales: p.cifra.decimales || 0, sonido: false });
    pintarBotonInteres();
  }
  function cicloGiro() {
    if (S360.screens.current() !== 'detalle') return;
    var vis = $('vis');
    if (!giro.arrastre) {
      var t = performance.now();
      if (t > giro.libre && !reducido()) { giro.tx = Math.sin(t / 1900) * 0.42; giro.ty = Math.sin(t / 2700) * 0.25; }
    }
    giro.rx += (giro.tx - giro.rx) * 0.12; giro.ry += (giro.ty - giro.ry) * 0.12;
    vis.style.setProperty('--rx', giro.rx.toFixed(4)); vis.style.setProperty('--ry', giro.ry.toFixed(4));
    requestAnimationFrame(cicloGiro);
  }
  function prepararGiro() {
    var vis = $('vis');
    vis.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.vis__nav')) return;
      giro.arrastre = true; giro.x0 = e.clientX; giro.y0 = e.clientY; giro.t0 = performance.now(); giro.bx = giro.tx; giro.by = giro.ty;
      vis.classList.add('tocado');
      try { vis.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    });
    vis.addEventListener('pointermove', function (e) {
      if (!giro.arrastre) return;
      var r = vis.getBoundingClientRect();
      giro.tx = Math.max(-1, Math.min(1, giro.bx + (e.clientX - giro.x0) / (r.width * 0.42)));
      giro.ty = Math.max(-1, Math.min(1, giro.by + (e.clientY - giro.y0) / (r.height * 0.5)));
    });
    function soltar(e) {
      if (!giro.arrastre) return;
      giro.arrastre = false;
      var dx = e.clientX - giro.x0, dt = performance.now() - giro.t0;
      giro.libre = performance.now() + 2600;
      if (dt < 320 && Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(e.clientY - giro.y0) * 1.4) { S360.sfx.play('whoosh'); verProducto(X.prod + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
    }
    vis.addEventListener('pointerup', soltar);
    vis.addEventListener('pointercancel', function () { giro.arrastre = false; });
  }

  /* ---------- Casos ---------- */
  function verCaso(i, dir) {
    if (!CASOS.length) return;
    X.caso = ((i % CASOS.length) + CASOS.length) % CASOS.length;
    var c = CASOS[X.caso], r = c.resultado || {}, caja = $('caso');
    [].forEach.call(document.querySelectorAll('.tab'), function (t, k) { t.classList.toggle('is-on', k === X.caso); if (k === X.caso && t.scrollIntoView) { try { t.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { /* nada */ } } });
    [].forEach.call($('caso-puntos').children, function (p, k) { p.classList.toggle('is-on', k === X.caso); });
    caja.innerHTML = '<div class="caso__arte"><div class="caso__ic">' + ic(c.icono || 'fabrica') + '</div>' +
      '<div class="caso__ind">' + esc(c.industria) + '</div><div class="caso__num" id="caso-num">' + esc(cifraTxt(r)) + '</div><div class="caso__numet">' + esc(r.etiqueta) + '</div></div>' +
      '<div class="caso__txt"><h2 class="caso__tit">' + esc(c.titulo) + '</h2><div class="pasos">' +
      '<div class="paso"><small>El reto</small><p>' + esc(c.reto) + '</p></div>' +
      '<div class="paso paso--sol"><small>La solución</small><p>' + esc(c.solucion) + '</p></div></div>' +
      '<div class="caso__usados"><small>Equipos utilizados</small><div class="usados">' + (c.productos || []).map(function (id) {
        var p = prod(id); return p ? '<button type="button" class="usado" data-ver="' + esc(p.id) + '" data-s360-tap><img src="' + esc(p.imagen) + '" alt="" draggable="false"><span>' + esc(p.nombre) + '</span></button>' : '';
      }).join('') + '</div></div></div>';
    caja.style.setProperty('--dir', dir || 1);
    caja.classList.remove('cambia'); void caja.offsetWidth; caja.classList.add('cambia');
    if (r.valor !== undefined) S360.fx.countUp($('caso-num'), r.valor, { duracion: 1100, prefijo: r.prefijo || '', sufijo: r.sufijo || '', decimales: r.decimales || 0, sonido: false });
  }

  /* ---------- Solicitar y gracias ---------- */
  function nombresInteres() { return X.interes.map(function (id) { var p = prod(id); return p ? p.nombre : id; }); }
  function urlQr() {
    var u = String(C.url || '');
    if (!u) return '';
    if (C.qrConProductos && X.interes.length) {
      var largo = u + (u.indexOf('?') >= 0 ? '&' : '?') + 'productos=' + encodeURIComponent(X.interes.join(','));
      if (largo.length <= 200) u = largo;
    }
    return u;
  }
  function pintarQr(caja, px) {
    caja.innerHTML = '';
    var u = urlQr();
    if (!u) return false;
    try { caja.appendChild(S360.qr(u, px)); return true; }
    catch (e) { try { caja.appendChild(S360.qr(String(C.url), px)); return true; } catch (e2) { return false; } }
  }
  function tamQr() { return Math.round(Math.max(110, Math.min(300, Math.min(window.innerWidth, window.innerHeight) * 0.26))); }
  function gracias(reg) {
    $('gr-tit').textContent = reg ? (SOL.graciasTitulo || 'Gracias') : (SOL.qrTitulo || 'Llévate la ficha');
    $('gr-txt').textContent = reg ? (SOL.graciasTexto || '') : (SOL.qrTexto || '');
    $('gr-lista').innerHTML = nombresInteres().map(function (n) { return '<span class="s360-chip s360-chip--acento">' + esc(n) + '</span>'; }).join('');
    $('gr-qr').hidden = !pintarQr($('gr-qr-c'), tamQr());
    S360.screens.show('gracias');
    if (reg) { S360.sfx.play('win'); S360.fx.confetti(); }
    var resto = Math.max(10, Number(SOL.segundosGracias) || 30);
    $('gr-cuenta').textContent = 'Volvemos al inicio en ' + resto + ' s';
    S360.screens.every(1000, function () {
      resto--;
      $('gr-cuenta').textContent = 'Volvemos al inicio en ' + Math.max(0, resto) + ' s';
      if (resto <= 0) S360.screens.goHome();
    });
  }
  function solicitar() {
    if (!X.interes.length) return;
    var lista = nombresInteres().join('; ');
    S360.lead.open({ extra: { productos: lista, origen: 'Presentación interactiva' } }).then(function (reg) {
      if (!reg) return;                                 // canceló o se agotó el tiempo: se queda donde estaba
      X.registro = true;
      gracias(reg);
    });
  }

  /* ---------- Navegación ---------- */
  function irA(id) {
    if (id === 'historia') return S360.screens.goHome();
    S360.screens.show(id);
  }
  function explorar() {
    if (S360.screens.current() !== 'historia') return;
    X = nuevoEstado(); X.inicio = Date.now();
    actualizarSel(false);
    modoComparar(false);
    S360.sfx.play('whoosh');
    S360.screens.show('menu');
  }
  function cerrarSesion() {
    if (!X.inicio) return;
    var caps = Object.keys(X.capitulos), vistos = Object.keys(X.vistos).map(function (id) { var p = prod(id); return p ? p.nombre : id; });
    S360.data.savePlay({
      tipo: 'Exploración', segundos: Math.round((Date.now() - X.inicio) / 1000),
      capitulos: caps.join('; '), vistos: vistos.join('; '), productos: nombresInteres().join('; '), registro: X.registro
    });
    X = nuevoEstado();
  }

  function eventos() {
    /* Historia: un toque explora; deslizar cambia de escena */
    var p0 = null;
    elH.addEventListener('pointerdown', function (e) { p0 = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    elH.addEventListener('pointerup', function (e) {
      if (!p0 || S360.screens.current() !== 'historia') return;
      var dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.3) { S360.sfx.play('whoosh'); pausar(false); ir(H.i + (dx < 0 ? 1 : -1)); }
      else if (Math.abs(dx) < 24 && Math.abs(dy) < 24) explorar();
    });
    elH.addEventListener('pointercancel', function () { p0 = null; });

    /* Navegación por atributos */
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-ir]');
      if (b && !b.closest('#historia')) { irA(b.getAttribute('data-ir')); return; }
      var v = e.target.closest && e.target.closest('[data-ver]');
      if (v) { var k = PRODS.indexOf(prod(v.getAttribute('data-ver'))); if (k >= 0) { verProducto(k, 1); S360.screens.show('detalle'); } return; }
      var pr = e.target.closest && e.target.closest('.prod');
      if (pr) {
        var i = +pr.getAttribute('data-prod'), id = PRODS[i].id;
        if (X.eligiendo) {
          var q = X.cmp.indexOf(id);
          if (q >= 0) X.cmp.splice(q, 1); else { if (X.cmp.length >= 2) X.cmp.shift(); X.cmp.push(id); }
          pintarCmpSel();
        } else { verProducto(i, 1); S360.screens.show('detalle'); }
        return;
      }
      var op = e.target.closest && e.target.closest('.op');
      if (op) { alternarInteres(op.getAttribute('data-op')); return; }
      var tab = e.target.closest && e.target.closest('.tab');
      if (tab) { var n = +tab.getAttribute('data-caso'); verCaso(n, n >= X.caso ? 1 : -1); return; }
      var t = e.target.closest && e.target.closest('button');
      if (!t) return;
      if (t.id === 'cmp-otros') { modoComparar(true); S360.screens.show('catalogo'); }
      if (t.id === 'cmp-ambos') { X.cmp.forEach(function (id) { if (X.interes.indexOf(id) < 0) X.interes.push(id); }); actualizarSel(true); S360.toast('Agregados a tu selección', 'ok'); }
    });
    $('btn-cmp').addEventListener('click', function () { modoComparar(true); });
    $('cmp-cancelar').addEventListener('click', function () { modoComparar(false); });
    $('cmp-ir').addEventListener('click', function () { if (X.cmp.length === 2) { pintarComparador(); S360.screens.show('comparar'); } });
    $('det-cmp').addEventListener('click', function () { modoComparar(true, PRODS[X.prod].id); S360.screens.show('catalogo'); });
    $('det-int').addEventListener('click', function () { alternarInteres(PRODS[X.prod].id); });
    $('vis-ant').addEventListener('click', function () { verProducto(X.prod - 1, -1); });
    $('vis-sig').addEventListener('click', function () { verProducto(X.prod + 1, 1); });
    $('sol-ir').addEventListener('click', solicitar);
    if ($('sol-qr')) $('sol-qr').addEventListener('click', function () { gracias(null); });
    prepararGiro();

    /* Deslizar en casos */
    var c0 = null, caja = $('caso');
    caja.addEventListener('pointerdown', function (e) { c0 = { x: e.clientX, y: e.clientY }; });
    caja.addEventListener('pointerup', function (e) {
      if (!c0) return;
      var dx = e.clientX - c0.x, dy = e.clientY - c0.y; c0 = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.3) { S360.sfx.play('whoosh'); verCaso(X.caso + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
    });
    caja.addEventListener('pointercancel', function () { c0 = null; });

    /* Control de presentador: flechas, Av Pág / Re Pág (clicker), espacio */
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('.s360-ov.is-open')) return;
      var tg = e.target && e.target.tagName;
      if (tg === 'INPUT' || tg === 'TEXTAREA') return;
      var k = e.key, donde = S360.screens.current();
      var sig = k === 'ArrowRight' || k === 'PageDown' || k === 'ArrowDown', ant = k === 'ArrowLeft' || k === 'PageUp' || k === 'ArrowUp';
      if (donde === 'historia') {
        if (sig) { e.preventDefault(); pausar(false); ir(H.i + 1); }
        else if (ant) { e.preventDefault(); pausar(false); ir(H.i - 1); }
        else if (k === ' ' || k === 'p' || k === 'P' || k === 'b' || k === 'B' || k === '.' || k === 'MediaPlayPause') { e.preventDefault(); pausar(); }
        else if (k === 'Enter') { e.preventDefault(); explorar(); }
        else if (k === 'Home') { e.preventDefault(); pausar(false); ir(0); }
        return;
      }
      if (k === 'Escape' || k === 'Home') { e.preventDefault(); S360.screens.goHome(); return; }
      if (k === 'Backspace') { e.preventDefault(); var at = document.querySelector('#' + donde + ' .barra__atras'); if (at) irA(at.getAttribute('data-ir')); return; }
      if (!sig && !ant) return;
      e.preventDefault();
      var d = sig ? 1 : -1;
      if (donde === 'detalle') return verProducto(X.prod + d, d);
      if (donde === 'casos' && ((d > 0 && X.caso < CASOS.length - 1) || (d < 0 && X.caso > 0))) return verCaso(X.caso + d, d);
      var pos = ORDEN.indexOf(donde);
      if (pos < 0) pos = donde === 'comparar' ? 1 : ORDEN.length - 1;
      S360.screens.show(ORDEN[(pos + d + ORDEN.length) % ORDEN.length]);
    });

    /* El primer toque o tecla habilita el sonido y la voz (regla de los navegadores) */
    ['pointerdown', 'keydown'].forEach(function (ev) {
      document.addEventListener(ev, function () { if (!activado) { activado = true; SND.despertar(); } }, { capture: true, passive: true });
    });
  }

  /* ==========================================================================
     ARRANQUE
     ========================================================================== */
  /* Precarga y decodifica los renders para que las transiciones no se traben */
  PRODS.forEach(function (p) { var im = new Image(); im.src = p.imagen; if (im.decode) im.decode().catch(function () { /* se mostrará al cargar */ }); });
  construir();
  if (HC.colorAlarma) document.documentElement.style.setProperty('--al', HC.colorAlarma);
  S360.init(C);
  S360.brand.mount($('h-marca'));
  $('h-toca').innerHTML = S360.icon('toque') + '<span>' + esc(HC.invitacion || 'Toca para explorar') + '</span>';
  pintarProgreso();
  eventos();
  actualizarSel(false);

  S360.screens.onShow('historia', function () { cerrarSesion(); iniciar(); });
  S360.screens.onHide('historia', detener);
  S360.screens.onShow('*', function (id) { if (id !== 'historia' && id !== 'gracias') X.capitulos[id] = 1; });
  S360.screens.onShow('catalogo', function () { if (!X.eligiendo) modoComparar(false); else pintarCmpSel(); });
  S360.screens.onHide('catalogo', function (id, sig) { if (sig !== 'comparar' && sig !== 'catalogo' && X.eligiendo && sig !== 'detalle') modoComparar(false); });
  S360.screens.onShow('detalle', function () { giro.libre = performance.now() + 900; requestAnimationFrame(cicloGiro); });
  S360.screens.onShow('porque', function () {
    var caja = $('pq-cifras');
    caja.className = '';
    caja.innerHTML = tarjetasCifras(PQ.cifras);
    void caja.offsetWidth; caja.className = 'anim';
    contarCifras(caja, PQ.cifras, 600, true);
  });
  S360.screens.onShow('casos', function () { verCaso(X.caso, 1); });
  S360.screens.onShow('solicitar', function () { actualizarSel(false); });
  S360.idle.onTimeout(function () { /* el kit vuelve a la historia; ahí se guarda la sesión y se reinicia todo */ });
  window.addEventListener('pagehide', cerrarSesion);      // si recargan a media exploración, la sesión no se pierde

  /* Botones propios del panel de administración */
  var accVoz = {
    icono: 'sonido', texto: '', fn: function () {
      if (!VOZ.disponible()) { S360.toast('Este equipo no tiene una voz en español instalada. Los subtítulos siguen activos.', { tipo: 'info', ms: 5000 }); return; }
      var v = VOZ.alternar(); accVoz.texto = textoVoz();
      S360.toast(v ? 'Voz del narrador encendida.' : 'Voz del narrador apagada.', 'ok');
    }
  };
  function textoVoz() { return 'Voz del narrador: ' + (!VOZ.disponible() ? 'no disponible en este equipo' : VOZ.encendida() ? 'encendida' : 'apagada'); }
  accVoz.texto = textoVoz();
  S360.admin.addAction(accVoz);
  setTimeout(function () { accVoz.texto = textoVoz(); }, 1500);          // las voces del equipo tardan un momento en cargar
  S360.admin.addAction({ icono: 'recargar', texto: 'Reiniciar la historia desde el principio', fn: function () { S360.admin.close(); S360.screens.goHome(); if (S360.screens.current() === 'historia') iniciar(); } });

  if (S360.screens.current() === 'historia') iniciar();

  /* Acceso para pruebas automáticas y para el presentador desde la consola */
  window.PRESENTACION = {
    ir: function (i) { pausar(false); ir(i); }, pausar: pausar, explorar: explorar,
    estado: function () { return { escena: H.i, tipo: ESC[H.i] && ESC[H.i].tipo, t: Math.round(H.t), dur: H.dur, pausa: H.pausa, total: ESC.length, voz: VOZ.disponible() }; }
  };
})();
