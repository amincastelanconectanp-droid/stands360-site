/* =====================================================================
   STANDS 360 · Experiencias — s360vr.js
   Base de realidad virtual para experiencias de expo (Meta Quest + pantalla).

   Una sola escena, tres modos de uso:
     1) 'vr'       → lentes (WebXR, Meta Quest Browser)
     2) 'pantalla' → touch / mouse / teclado, sin lentes
     3) 'espera'   → cámara espectadora automática (pantalla de atracción)

   Uso rápido (ver vr-plantilla/ y API_VR.md):
     import { experiencia } from '../kit/s360vr.js';
     experiencia({ config: window.S360_CONFIG, construir(app) { … }, alIniciar(app) { … } });
   ===================================================================== */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const VERSION = '1.1.0';
export { THREE };

/* ------------------------------------------------------------------ */
/*  Utilidades                                                         */
/* ------------------------------------------------------------------ */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const p2 = (n) => String(n).padStart(2, '0');
const diaLocal = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const horaLocal = (d = new Date()) => `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTiempo = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${p2(s % 60)}`; };
const fmtNum = (n) => { try { return Number(n).toLocaleString('es-MX'); } catch (e) { return String(n); } };
const facil = { salida: (k) => 1 - Math.pow(1 - k, 3), entradaSalida: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), lineal: (k) => k };
function mezcla(base, extra) { const o = Array.isArray(base) ? base.slice() : { ...base }; if (extra) for (const k of Object.keys(extra)) { const v = extra[k]; o[k] = v && typeof v === 'object' && !Array.isArray(v) && base && typeof base[k] === 'object' && base[k] && !Array.isArray(base[k]) ? mezcla(base[k], v) : v; } return o; }
function el(tag, attrs, hijos) { const e = document.createElement(tag); if (attrs) for (const k of Object.keys(attrs)) { const v = attrs[k]; if (v === false || v == null) continue; if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } [].concat(hijos || []).forEach((h) => { if (h) e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h); }); return e; }

const DEFECTOS = {
  id: 'vr-experiencia',
  marca: { nombre: 'TU MARCA', logo: '', colores: { primario: '#4f7dff', acento: '#c9a45a', fondo: '#060b18' } },
  textos: {
    etiqueta: 'Realidad virtual', titulo: 'Recorre nuestra planta sin salir del stand', subtitulo: 'Ponte los lentes, explora y descubre cada producto por dentro.',
    entrarVR: 'Entrar a realidad virtual', verPantalla: 'Ver en esta pantalla', comenzar: 'Toca para comenzar',
    sinVR: 'Para usar los lentes, abre esta página en el navegador de tus Meta Quest.',
    higiene: 'Limpiamos los lentes después de cada visitante. Usa la correa de los controles y quédate dentro del área marcada.',
    pasos: [
      { icono: 'lentes', titulo: 'Ajusta los lentes', texto: 'Colócalos y aprieta la correa hasta ver nítido.' },
      { icono: 'control', titulo: 'Apunta y presiona', texto: 'Gatillo: seleccionar y moverte. Botón lateral: agarrar.' },
      { icono: 'area', titulo: 'Muévete con calma', texto: 'Palanca hacia los lados para girar. No camines fuera del área.' },
    ],
    pasosPantalla: 'Arrastra para mirar · Toca el piso para moverte · Toca los puntos para ver más',
    finTitulo: '¡Gracias por tu visita!', finSubtitulo: 'Entrega los lentes al personal del stand.', puntaje: 'Tu puntaje', mejores: 'Mejores de hoy', volver: 'Volver al inicio',
    avisoTiempo: 'Quedan {s} segundos', finTiempo: 'Se terminó el tiempo', sigues: '¿Sigues ahí?', siguesTexto: 'La experiencia se reiniciará en unos segundos.', continuar: 'Sí, continuar',
  },
  registro: {
    momento: 'antes', titulo: 'Regístrate para comenzar', subtitulo: 'Tus datos nos ayudan a darte seguimiento después del evento.', boton: 'Continuar', omitir: 'Ahora no', permitirOmitir: true,
    campos: [
      { id: 'nombre', etiqueta: 'Nombre completo', tipo: 'texto', requerido: true, ejemplo: 'Tu nombre' },
      { id: 'correo', etiqueta: 'Correo electrónico', tipo: 'correo', requerido: true, ejemplo: 'nombre@empresa.com' },
      { id: 'empresa', etiqueta: 'Empresa', tipo: 'texto', requerido: true, ejemplo: 'Dónde trabajas' },
      { id: 'telefono', etiqueta: 'Teléfono', tipo: 'telefono', requerido: false, ejemplo: '10 dígitos' },
    ],
    aviso: { titulo: 'Aviso de privacidad', contacto: 'privacidad@tumarca.com', texto: '' },
  },
  sesion: { duracion: 180, aviso: 30, mostrarFinal: true, segundosFinal: 20 },
  inactividad: 45, avisoInactividad: 10, pin: '3600',
  vr: { altura: 1.6, giro: 30, alcanceTeleport: 8, fundido: true, foveacion: 1, escalaResolucion: 1, sombrasDinamicas: false, agarrarConGatillo: true },
  pantalla: { fov: 62, pixelRatioMax: 2, velocidad: 2.2, alcanceTeleport: 14, atraccion: 25 },
  espectador: { segundosPorTramo: 7, altura: 1.75, puntos: null },
  render: { exposicion: 1.0, entorno: 0.6, sombras: true, fondo: null, niebla: null },
  sonido: { efectos: true, ambiente: true, volumen: 0.7 },
  mejores: { sufijo: 'pts', orden: 'desc', nombreCorto: true, max: 100 },
  pie: 'Experiencia desarrollada por STANDS 360',
};
/** Completa un config con los valores por defecto. */
export function normalizar(config) { const c = mezcla(DEFECTOS, config || {}); if (typeof c.registro === 'string') c.registro = mezcla(DEFECTOS.registro, { momento: c.registro }); return c; }

/* ------------------------------------------------------------------ */
/*  Datos: mismo esquema de localStorage que el kit touch (S360.data)  */
/*    s360:<id>:leads → [ {id, fecha, dia, hora, …campos, acepta} ]     */
/*    s360:<id>:plays → [ {id, fecha, dia, hora, …} ]                   */
/*    s360:<id>:lb    → { dia, items:[ {id, nombre, puntos, t, extra} ] } */
/* ------------------------------------------------------------------ */
export function crearDatos(config) {
  const cfg = config.marca ? config : normalizar(config), mem = {};
  const kit = () => (typeof window !== 'undefined' && window.S360 && window.S360.data && window.S360.config && window.S360.config.id === cfg.id ? window.S360 : null);
  const clave = (k) => `s360:${cfg.id || 'experiencia'}:${k}`;
  const leer = (k, def) => { try { const v = localStorage.getItem(clave(k)); return v == null ? (k in mem ? mem[k] : def) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : def; } };
  const escribir = (k, v) => { mem[k] = v; try { localStorage.setItem(clave(k), JSON.stringify(v)); return true; } catch (e) { return false; } };
  const sello = (o) => { const d = new Date(), r = { id: uid(), fecha: d.toISOString(), dia: diaLocal(d), hora: horaLocal(d) }; for (const k in o || {}) if (!(k in r)) r[k] = o[k]; return r; };
  const agregar = (col, o) => { let l = leer(col, []); if (!Array.isArray(l)) l = []; const r = sello(o); l.push(r); escribir(col, l); return r; };
  // Mismo canal que S360.bus del kit touch: la pantalla de ganadores y el tablero se enteran al instante.
  let canal = null, canalListo = false; const yo = uid();
  const avisar = (t, d) => { const m = { t, d: d === undefined ? null : d, ts: Date.now(), de: yo, n: uid() }; try { if (!canalListo) { canalListo = true; if (typeof BroadcastChannel !== 'undefined') canal = new BroadcastChannel(clave('bus')); } if (canal) canal.postMessage(m); else localStorage.setItem(clave('bus'), JSON.stringify(m)); } catch (e) { /* sin canal */ } };
  const nombreCorto = (n) => { const p = String(n || '').trim().split(/\s+/).filter(Boolean); return !p.length ? 'Visitante' : p.length > 1 ? `${p[0]} ${p[1].charAt(0).toUpperCase()}.` : p[0]; };
  const lb = () => { let e = leer('lb', null); const hoy = diaLocal(); if (!e || e.dia !== hoy || !Array.isArray(e.items)) e = { dia: hoy, items: [] }; return e; };
  const ordenar = (it) => { const asc = cfg.mejores && cfg.mejores.orden === 'asc'; return it.slice().sort((a, b) => (asc ? a.puntos - b.puntos : b.puntos - a.puntos) || a.t - b.t); };
  const celda = (v) => (v == null ? '' : v === true ? 'Sí' : v === false ? 'No' : typeof v === 'object' ? JSON.stringify(v) : String(v));
  const celdaCSV = (v) => { let s = celda(v); if (/^[=@]/.test(s) || /^[+\-](?![\d\s(])/.test(s)) s = "'" + s; return /[",\r\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const api = {
    clave,
    /** Guarda un registro de visitante → registro con id, fecha, dia, hora. */
    saveLead: (o) => { if (kit()) return kit().data.saveLead(o); const r = agregar('leads', o); avisar('lead', { nombre: nombreCorto(r.nombre), empresa: r.empresa || '', dia: r.dia, hora: r.hora }); return r; },
    /** Guarda una partida/sesión (puntos, modo, duración…). */
    savePlay: (o) => { if (kit()) return kit().data.savePlay(o); const r = agregar('plays', o); avisar('play', r); return r; },
    leads: () => { const l = leer('leads', []); return Array.isArray(l) ? l : []; },
    plays: () => { const l = leer('plays', []); return Array.isArray(l) ? l : []; },
    stats: () => { const hoy = diaLocal(), L = api.leads(), P = api.plays(), h = (a) => a.filter((x) => x.dia === hoy).length; return { registros: L.length, registrosHoy: h(L), partidas: P.length, partidasHoy: h(P) }; },
    /** Tabla de mejores del día. */
    leaderboard: {
      add: (nombre, puntos, extra) => { if (kit()) return kit().leaderboard.add(nombre, puntos, extra); const e = lb(), it = { id: uid(), nombre: !cfg.mejores || cfg.mejores.nombreCorto !== false ? nombreCorto(nombre) : (String(nombre || '').trim() || 'Visitante'), puntos: Number(puntos) || 0, t: Date.now() }; if (extra) it.extra = extra; e.items.push(it); e.items = ordenar(e.items).slice(0, (cfg.mejores && cfg.mejores.max) || 100); escribir('lb', e); const res = { id: it.id, nombre: it.nombre, puntos: it.puntos, posicion: e.items.findIndex((x) => x.id === it.id) + 1 }; avisar('score', { ...res, top: api.leaderboard.top(10) }); return res; },
      top: (n = 10) => ordenar(lb().items).slice(0, n).map((x, i) => ({ id: x.id, nombre: x.nombre, puntos: x.puntos, posicion: i + 1, extra: x.extra })),
    },
    /** Texto CSV (UTF-8 con BOM, CRLF). tipo: 'registros' | 'partidas'. */
    csv: (tipo = 'registros') => {
      const plays = tipo === 'partidas' || tipo === 'plays', filas = plays ? api.plays() : api.leads(), cols = [{ k: 'dia', t: 'Fecha' }, { k: 'hora', t: 'Hora' }], vistos = { dia: 1, hora: 1, id: 1, fecha: 1, acepta: 1 };
      if (!plays) (cfg.registro.campos || []).forEach((c) => { cols.push({ k: c.id, t: c.etiqueta }); vistos[c.id] = 1; });
      filas.forEach((f) => Object.keys(f).forEach((k) => { if (!vistos[k]) { vistos[k] = 1; cols.push({ k, t: k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' ') }); } }));
      if (!plays) cols.push({ k: 'acepta', t: 'Aviso de privacidad aceptado' });
      return '﻿' + [cols.map((c) => celdaCSV(c.t)).join(',')].concat(filas.map((f) => cols.map((c) => celdaCSV(f[c.k])).join(','))).join('\r\n') + '\r\n';
    },
    exportCSV: (tipo = 'registros') => { const t = api.csv(tipo), plays = tipo === 'partidas' || tipo === 'plays'; try { const url = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })), a = el('a', { href: url, download: `${plays ? 'partidas' : 'registros'}-${cfg.id}-${diaLocal()}.csv`, style: 'display:none' }); document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500); } catch (e) { /* sin descarga */ } return t; },
    limpiar: () => { ['leads', 'plays', 'lb'].forEach((k) => { delete mem[k]; try { localStorage.removeItem(clave(k)); } catch (e) { /* */ } }); },
    get: (k, def) => leer('x:' + k, def), set: (k, v) => escribir('x:' + k, v),
  };
  return api;
}

/* ------------------------------------------------------------------ */
/*  Audio sintetizado (WebAudio, sin archivos) con posición 3D         */
/* ------------------------------------------------------------------ */
function crearAudio(cfg, camara) {
  let ctx = null, master = null, amb = null, mudo = !cfg.sonido.efectos && !cfg.sonido.ambiente, quiereAmb = false;
  const v3 = new THREE.Vector3(), q = new THREE.Quaternion(), f = new THREE.Vector3(), u = new THREE.Vector3();
  function asegurar() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { ctx = new AC(); master = ctx.createGain(); master.gain.value = mudo ? 0 : cfg.sonido.volumen; master.connect(ctx.destination); } catch (e) { ctx = null; }
    if (ctx && quiereAmb) ambiente(true);
    return ctx;
  }
  function salida(pos, vol) {
    const g = ctx.createGain(); g.gain.value = vol;
    if (pos) { const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.2; p.maxDistance = 30; p.rolloffFactor = 1.1; const w = pos.isObject3D ? pos.getWorldPosition(v3) : pos; p.positionX.value = w.x; p.positionY.value = w.y; p.positionZ.value = w.z; g.connect(p); p.connect(master); } else g.connect(master);
    return g;
  }
  function tono(dest, { f = 440, f2 = null, dur = 0.12, tipo = 'sine', vol = 0.2, at = 0.006, d = 0 }) {
    const t = ctx.currentTime + d, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03);
  }
  let bufRuido = null;
  function ruido(dest, { dur = 0.3, f0 = 400, f1 = 2400, Q = 1.2, vol = 0.2, d = 0 }) {
    if (!bufRuido) { bufRuido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const a = bufRuido.getChannelData(0); let b = 0; for (let i = 0; i < a.length; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; a[i] = b * 3.5 + w * 0.15; } }
    const t = ctx.currentTime + d, s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bufRuido; s.loop = true; bp.type = 'bandpass'; bp.Q.value = Q; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.55); bp.frequency.exponentialRampToValueAtTime(Math.max(80, f0 * 0.8), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(bp); bp.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + 0.05);
  }
  const SONIDOS = {
    clic: (o) => { tono(o, { f: 920, f2: 640, dur: 0.07, tipo: 'triangle', vol: 0.22 }); },
    hover: (o) => { tono(o, { f: 1500, dur: 0.03, vol: 0.05 }); },
    exito: (o) => { [523, 659, 784, 1047].forEach((n, i) => tono(o, { f: n, dur: 0.22, tipo: 'triangle', vol: 0.2, d: i * 0.085 })); },
    error: (o) => { tono(o, { f: 196, f2: 150, dur: 0.2, tipo: 'sawtooth', vol: 0.11 }); tono(o, { f: 147, f2: 110, dur: 0.24, tipo: 'sawtooth', vol: 0.1, d: 0.13 }); },
    whoosh: (o) => { ruido(o, { dur: 0.36, f0: 320, f1: 2600, vol: 0.5 }); },
    agarrar: (o) => { tono(o, { f: 300, f2: 540, dur: 0.09, vol: 0.2 }); },
    soltar: (o) => { tono(o, { f: 500, f2: 280, dur: 0.1, vol: 0.18 }); },
    encaje: (o) => { tono(o, { f: 180, f2: 90, dur: 0.12, tipo: 'triangle', vol: 0.35 }); ruido(o, { dur: 0.08, f0: 1800, f1: 3200, Q: 3, vol: 0.25 }); tono(o, { f: 1320, dur: 0.16, tipo: 'triangle', vol: 0.12, d: 0.05 }); },
    aviso: (o) => { tono(o, { f: 880, dur: 0.12, vol: 0.2 }); tono(o, { f: 880, dur: 0.12, vol: 0.2, d: 0.2 }); },
    tic: (o) => { tono(o, { f: 1100, dur: 0.035, tipo: 'square', vol: 0.06 }); },
    inicio: (o) => { [392, 523, 659].forEach((n, i) => tono(o, { f: n, dur: 0.5, vol: 0.14, at: 0.04, d: i * 0.12 })); },
    fin: (o) => { [784, 659, 523, 392].forEach((n, i) => tono(o, { f: n, dur: 0.3, tipo: 'triangle', vol: 0.18, d: i * 0.13 })); },
  };
  function ambiente(on) {
    quiereAmb = !!on; if (!ctx || !cfg.sonido.ambiente) return;
    if (on && !amb) {
      const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(master);
      const n = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), a = n.getChannelData(0); let b = 0; for (let i = 0; i < a.length; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; a[i] = b * 3.2; } for (let i = 0; i < 2000; i++) { const k = i / 2000; a[i] = a[i] * k + a[a.length - 2000 + i] * (1 - k); }
      const s = ctx.createBufferSource(); s.buffer = n; s.loop = true; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; const gn = ctx.createGain(); gn.gain.value = 0.5; s.connect(lp); lp.connect(gn); gn.connect(g); s.start();
      const osc = [[60, 0.05], [120, 0.028], [180, 0.012]].map(([fr, v]) => { const o = ctx.createOscillator(), go = ctx.createGain(); o.frequency.value = fr; go.gain.value = v; o.connect(go); go.connect(g); o.start(); return o; });
      const lfo = ctx.createOscillator(), gl = ctx.createGain(); lfo.frequency.value = 0.11; gl.gain.value = 40; lfo.connect(gl); gl.connect(lp.frequency); lfo.start();
      g.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 2.5); amb = { g, nodos: [s, lfo, ...osc] };
    } else if (!on && amb) { const a = amb; amb = null; a.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4); setTimeout(() => { a.nodos.forEach((x) => { try { x.stop(); } catch (e) { /* */ } }); a.g.disconnect(); }, 2200); }
  }
  return {
    /** Reproduce un efecto. opciones: { posicion: Vector3 | Object3D, volumen } */
    play(nombre, { posicion = null, volumen = 1 } = {}) { if (!cfg.sonido.efectos || mudo || !SONIDOS[nombre]) return; if (!asegurar() || ctx.state !== 'running') return; try { SONIDOS[nombre](salida(posicion, volumen)); } catch (e) { /* audio no disponible */ } },
    ambiente,
    /** Debe llamarse dentro de un gesto del usuario (el kit lo hace solo al primer toque). */
    desbloquear: asegurar,
    silencio(b) { mudo = !!b; if (master) master.gain.setTargetAtTime(mudo ? 0 : cfg.sonido.volumen, ctx.currentTime, 0.05); }, get mudo() { return mudo; },
    nombres: () => Object.keys(SONIDOS),
    _oyente() { if (!ctx || ctx.state !== 'running') return; const L = ctx.listener; camara.matrixWorld.decompose(v3, q, u); f.set(0, 0, -1).applyQuaternion(q); u.set(0, 1, 0).applyQuaternion(q); if (L.positionX) { L.positionX.value = v3.x; L.positionY.value = v3.y; L.positionZ.value = v3.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z; } else if (L.setPosition) { L.setPosition(v3.x, v3.y, v3.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); } },
    _cerrar() { ambiente(false); },
  };
}

/* ------------------------------------------------------------------ */
/*  Dibujo en canvas para la interfaz 3D                               */
/* ------------------------------------------------------------------ */
const FUENTE = 'Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
function partir(c, texto, ancho) { const out = []; String(texto).split('\n').forEach((par) => { let l = ''; par.split(/\s+/).forEach((w) => { const t = l ? l + ' ' + w : w; if (c.measureText(t).width > ancho && l) { out.push(l); l = w; } else l = t; }); out.push(l); }); return out; }
function texCanvas(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
const ICONOS = {
  info: (c, s) => { c.fillRect(-s * 0.07, -s * 0.06, s * 0.14, s * 0.34); c.beginPath(); c.arc(0, -s * 0.22, s * 0.09, 0, 7); c.fill(); },
  mas: (c, s) => { c.fillRect(-s * 0.26, -s * 0.06, s * 0.52, s * 0.12); c.fillRect(-s * 0.06, -s * 0.26, s * 0.12, s * 0.52); },
  play: (c, s) => { c.beginPath(); c.moveTo(-s * 0.16, -s * 0.26); c.lineTo(s * 0.28, 0); c.lineTo(-s * 0.16, s * 0.26); c.closePath(); c.fill(); },
  ojo: (c, s) => { c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(-s * 0.32, 0); c.quadraticCurveTo(0, -s * 0.34, s * 0.32, 0); c.quadraticCurveTo(0, s * 0.34, -s * 0.32, 0); c.stroke(); c.beginPath(); c.arc(0, 0, s * 0.1, 0, 7); c.fill(); },
  mano: (c, s) => { c.beginPath(); c.roundRect(-s * 0.2, -s * 0.02, s * 0.4, s * 0.3, s * 0.1); c.fill(); for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(-s * 0.2 + i * s * 0.105, -s * 0.3 + Math.abs(i - 1.5) * s * 0.05, s * 0.085, s * 0.36, s * 0.04); c.fill(); } },
  check: (c, s) => { c.lineWidth = s * 0.11; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-s * 0.24, 0.02 * s); c.lineTo(-s * 0.07, s * 0.2); c.lineTo(s * 0.26, -s * 0.2); c.stroke(); },
  flecha: (c, s) => { c.beginPath(); c.moveTo(0, -s * 0.3); c.lineTo(s * 0.26, 0); c.lineTo(s * 0.09, 0); c.lineTo(s * 0.09, s * 0.3); c.lineTo(-s * 0.09, s * 0.3); c.lineTo(-s * 0.09, 0); c.lineTo(-s * 0.26, 0); c.closePath(); c.fill(); },
  engrane: (c, s) => { for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); c.fillRect(-s * 0.06, -s * 0.34, s * 0.12, s * 0.14); c.restore(); } c.beginPath(); c.arc(0, 0, s * 0.24, 0, 7); c.arc(0, 0, s * 0.1, 0, 7, true); c.fill(); },
};

/* ================================================================== */
/*  createVRApp                                                        */
/* ================================================================== */
/**
 * Crea la aplicación VR. Devuelve `app` (ver API_VR.md).
 * @param {{container?:HTMLElement, config?:object}} o
 */
export function createVRApp({ container = document.body, config = {} } = {}) {
  const cfg = normalizar(config);
  inyectarEstilos(cfg);
  const app = { config: cfg, THREE, VERSION };
  /* ---- eventos ---- */
  const oyentes = {};
  app.on = (ev, fn) => { (oyentes[ev] || (oyentes[ev] = [])).push(fn); return () => app.off(ev, fn); };
  app.off = (ev, fn) => { const l = oyentes[ev]; if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } };
  app.emit = (ev, d) => { (oyentes[ev] || []).slice().forEach((fn) => { try { fn(d); } catch (e) { console.error('[s360vr]', ev, e); } }); };

  /* ---- render ---- */
  const cont = container; if (getComputedStyle(cont).position === 'static' && cont !== document.body) cont.style.position = 'relative';
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = cfg.render.exposicion;
  renderer.shadowMap.enabled = !!cfg.render.sombras; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.pantalla.pixelRatioMax));
  renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
  renderer.xr.setFoveation(cfg.vr.foveacion); renderer.xr.setFramebufferScaleFactor(cfg.vr.escalaResolucion);
  const lienzo = renderer.domElement; lienzo.className = 's360vr-lienzo'; lienzo.setAttribute('aria-label', 'Escena 3D'); cont.appendChild(lienzo);
  const capa = el('div', { class: 's360vr-capa' }); cont.appendChild(capa);       // interfaz 2D sobre el lienzo

  const scene = new THREE.Scene();
  const fondo = new THREE.Color(cfg.render.fondo || cfg.marca.colores.fondo); scene.background = fondo;
  if (cfg.render.niebla) scene.fog = new THREE.Fog(fondo, cfg.render.niebla[0], cfg.render.niebla[1]);
  { const pm = new THREE.PMREMGenerator(renderer), env = new RoomEnvironment(); scene.environment = pm.fromScene(env, 0.04).texture; scene.environmentIntensity = cfg.render.entorno; pm.dispose(); env.dispose && env.dispose(); }
  const camera = new THREE.PerspectiveCamera(cfg.pantalla.fov, 1, 0.05, 200); camera.rotation.order = 'YXZ';
  const rig = new THREE.Group(); rig.name = 'rig'; rig.add(camera); camera.position.set(0, cfg.vr.altura, 0); scene.add(rig);
  const camEsp = new THREE.PerspectiveCamera(50, 1, 0.05, 200); camEsp.name = 'camaraEspectador'; scene.add(camEsp);
  Object.assign(app, { renderer, scene, camera, rig, lienzo, capa, contenedor: cont });

  const primario = new THREE.Color(cfg.marca.colores.primario), acento = new THREE.Color(cfg.marca.colores.acento);
  const P_HEX = '#' + primario.getHexString(), A_HEX = '#' + acento.getHexString();

  /* ---- estado ---- */
  let modo = 'espera', enXR = false, destruido = false, tiempo = 0, ultimaEntrada = performance.now();
  const actualizables = new Set(), tweens = new Set();
  /** Registra una función que corre cada cuadro: fn(dt, t). Devuelve función para quitarla. */
  app.onUpdate = (fn) => { actualizables.add(fn); return () => actualizables.delete(fn); };
  /** Animación corta: app.tween({ dur, facil:'salida', onUpdate(k), onDone }) → { cancelar() } */
  app.tween = ({ dur = 0.3, facil: f = 'salida', onUpdate, onDone }) => { const tw = { t: 0, dur: Math.max(0.0001, dur), f: facil[f] || facil.salida, onUpdate, onDone, cancelar() { tweens.delete(tw); } }; tweens.add(tw); return tw; };
  const actividad = () => { ultimaEntrada = performance.now(); app.emit('actividad'); };
  Object.defineProperty(app, 'modo', { get: () => modo });
  Object.defineProperty(app, 'enVR', { get: () => enXR });
  Object.defineProperty(app, 'tiempo', { get: () => tiempo });
  app.inactivo = () => (performance.now() - ultimaEntrada) / 1000;

  /* ---- audio y hápticos ---- */
  const audio = app.audio = crearAudio(cfg, camera);
  const manos = [];       // [{ rayo, grip, fuente, laser, punto, hover, agarrado, … }]
  /** Vibración: mano = 0 | 1 | 'left' | 'right' | 'ambas'. */
  app.haptic = (mano = 'ambas', intensidad = 0.5, ms = 40) => {
    manos.forEach((m, i) => { if (!m.fuente || !(mano === 'ambas' || mano === i || mano === m.fuente.handedness)) return; const gp = m.fuente.gamepad; if (!gp) return; try { if (gp.hapticActuators && gp.hapticActuators[0]) gp.hapticActuators[0].pulse(clamp(intensidad, 0, 1), ms); else if (gp.vibrationActuator) gp.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: intensidad, weakMagnitude: intensidad }); } catch (e) { /* sin vibración */ } });
  };

  /* ---- fundido a negro (confort) ---- */
  const velo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 10), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  velo.renderOrder = 9999; velo.visible = false; velo.frustumCulled = false; camera.add(velo);
  let twVelo = null;
  /** Funde a negro y regresa: fundir(alCubrir) ejecuta alCubrir con la pantalla en negro. */
  app.fundir = (alCubrir, { entrada = 0.1, salida = 0.22 } = {}) => {
    if (twVelo) twVelo.cancelar(); velo.visible = true; const o0 = velo.material.opacity;
    twVelo = app.tween({ dur: entrada, facil: 'lineal', onUpdate: (k) => { velo.material.opacity = o0 + (1 - o0) * k; }, onDone: () => { try { alCubrir && alCubrir(); } catch (e) { console.error(e); } twVelo = app.tween({ dur: salida, facil: 'lineal', onUpdate: (k) => { velo.material.opacity = 1 - k; }, onDone: () => { velo.visible = false; twVelo = null; } }); } });
  };

  /* ================================================================ */
  /*  Navegación: zonas permitidas, obstáculos, teletransporte          */
  /* ================================================================ */
  const zonas = [], obstaculos = [], bloqueos = [];
  const nav = app.nav = {
    /** Agrega una zona caminable (rectángulo en XZ). { x1, z1, x2, z2, y = 0 } */
    zona(z) { const r = { x1: Math.min(z.x1, z.x2), x2: Math.max(z.x1, z.x2), z1: Math.min(z.z1, z.z2), z2: Math.max(z.z1, z.z2), y: z.y || 0 }; zonas.push(r); return r; },
    /** Reemplaza todas las zonas. Acepta el arreglo userData.zonas de naveIndustrial(). */
    zonas(lista) { zonas.length = 0; (lista || []).forEach((z) => nav.zona(z)); return nav; },
    /** Rectángulo donde NO se puede estar (máquinas, mesas). { x1, z1, x2, z2 } o un Object3D (usa su caja + margen). */
    obstaculo(o, margen = 0.35) { let r; if (o && o.isObject3D) { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); r = { x1: b.min.x - margen, x2: b.max.x + margen, z1: b.min.z - margen, z2: b.max.z + margen }; } else r = { x1: Math.min(o.x1, o.x2), x2: Math.max(o.x1, o.x2), z1: Math.min(o.z1, o.z2), z2: Math.max(o.z1, o.z2) }; obstaculos.push(r); return r; },
    /** Objetos que tapan el puntero (muros, máquinas): no se puede seleccionar ni teletransportar a través de ellos. */
    bloquear(obj) { bloqueos.push(obj); return obj; },
    /** ¿Se puede estar en (x, z)? Devuelve la altura del piso o null. */
    /** Apaga o vuelve a encender un obstáculo creado con nav.obstaculo() (se le pasa lo que esa función devolvió). */
    activarObstaculo(r, on = true) { const i = obstaculos.indexOf(r); if (on && i < 0 && r) obstaculos.push(r); if (!on && i >= 0) obstaculos.splice(i, 1); return r; },
    permitido(x, z) { for (const o of obstaculos) if (x > o.x1 && x < o.x2 && z > o.z1 && z < o.z2) return null; for (const r of zonas) if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) return r.y; return zonas.length ? null : 0; },
    /** Mueve al usuario a (x, z). opciones: { giro (rad, hacia dónde mira), fundido, sonido, forzar } */
    ir(x, z, { giro = null, fundido = cfg.vr.fundido, sonido = true, forzar = false } = {}) {
      const y = nav.permitido(x, z); if (y === null && !forzar) return false;
      const mover = () => { if (giro !== null) fijarGiro(giro); colocarCabeza(x, y || 0, z); app.sombras.actualizar(); app.emit('teleport', { x, z, y: y || 0 }); };
      if (sonido) audio.play('whoosh');
      if (fundido && (enXR || modo === 'pantalla')) app.fundir(mover); else mover();
      return true;
    },
    /** Posición (mundo) de la cabeza del usuario sobre el piso. */
    posicion(v = new THREE.Vector3()) { camera.getWorldPosition(v); v.y = rig.position.y; return v; },
    /** Gira al usuario en pasos (grados, + = derecha). */
    girar(grados) { girarRig(-THREE.MathUtils.degToRad(grados)); },
    /** Marca visible en el piso para teletransportarse con un toque. Devuelve el Object3D. */
    punto(x, z, { etiqueta = '', giro = null, radio = 0.32 } = {}) {
      const y = (nav.permitido(x, z) || 0) + 0.012, g = new THREE.Group(); g.name = 'puntoTeleport'; g.position.set(x, y, z);
      const aro = new THREE.Mesh(new THREE.RingGeometry(radio * 0.78, radio, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: primario, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
      const disco = new THREE.Mesh(new THREE.CircleGeometry(radio * 0.62, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: primario, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false })); disco.position.y = -0.002;
      const zap = new THREE.Mesh(new THREE.CircleGeometry(radio * 0.42, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texCanvas(Object.assign(document.createElement('canvas'), { width: 128, height: 128 })), transparent: true, depthWrite: false, toneMapped: false }));
      { const c = zap.material.map.image.getContext('2d'); c.translate(64, 64); c.fillStyle = '#fff'; [-1, 1].forEach((s) => { c.beginPath(); c.ellipse(s * 20, -4, 13, 30, s * 0.12, 0, 7); c.fill(); c.clearRect(s * 20 - 16, 12, 32, 5); }); zap.material.map.needsUpdate = true; } zap.position.y = 0.002;
      g.add(disco, aro, zap); scene.add(g);
      const quitar = app.onUpdate((dt, t) => { const k = 0.5 + 0.5 * Math.sin(t * 2.4 + x); aro.scale.setScalar(1 + k * 0.08); aro.material.opacity = 0.55 + k * 0.4; const d = Math.hypot(nav.posicion(_v1).x - x, _v1.z - z); g.visible = d > radio * 1.6; });
      interact.add(g, { label: etiqueta || 'Ir aquí', sonido: false, onSelect: () => nav.ir(x, z, { giro }) });
      g.userData.quitar = () => { quitar(); interact.remove(g); g.removeFromParent(); };
      return g;
    },
    _zonas: zonas, _obstaculos: obstaculos,
  };
  const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _m1 = new THREE.Matrix4();
  function colocarCabeza(x, y, z) {   // deja la cabeza (no el rig) sobre el punto: correcto también caminando dentro del área
    if (enXR) { _v1.copy(camera.position); _v1.y = 0; _v1.applyAxisAngle(THREE.Object3D.DEFAULT_UP, rig.rotation.y); rig.position.set(x - _v1.x, y, z - _v1.z); } else rig.position.set(x, y, z);
    rig.updateMatrixWorld(true); hud._saltar();
  }
  function girarRig(rad) {
    if (enXR) { camera.getWorldPosition(_v2); rig.rotation.y += rad; rig.updateMatrixWorld(true); camera.getWorldPosition(_v3); rig.position.x += _v2.x - _v3.x; rig.position.z += _v2.z - _v3.z; } else rig.rotation.y += rad;
    rig.updateMatrixWorld(true);
  }
  function fijarGiro(rad) {   // rad = rumbo absoluto (0 mira a −Z)
    if (enXR) { const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); girarRig(rad - (rig.rotation.y + e.y)); } else { rig.rotation.y = rad; camera.rotation.x = 0; }
  }
  /** Coloca al usuario al inicio: { x, z, giro } (giro en grados; 0 mira hacia −Z). */
  app.inicio = ({ x = 0, z = 0, giro = 0 } = {}) => { app._inicio = { x, z, giro }; fijarGiro(THREE.MathUtils.degToRad(giro)); colocarCabeza(x, nav.permitido(x, z) || 0, z); };
  app._inicio = { x: 0, z: 0, giro: 0 };

  /* ================================================================ */
  /*  Interacción: objetos seleccionables y agarrables                  */
  /* ================================================================ */
  const registros = new Map();    // Object3D raíz → entrada
  const ray = new THREE.Raycaster(); ray.far = 60;
  function visible(o) { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }
  function entradaDe(o) { for (let x = o; x; x = x.parent) { const e = registros.get(x); if (e) return e; } return null; }
  function entrada(obj) { let e = registros.get(obj); if (!e) { e = { obj, activo: true }; registros.set(obj, e); } return e; }
  const interact = app.interact = {
    /** Hace un objeto seleccionable con láser, toque o clic.
     *  opciones: { onHover(e), onHoverEnd(e), onSelect(e), label, sonido=true, activo=true }   e = { objeto, punto, uv, mano, distancia } */
    add(obj, o = {}) { const e = entrada(obj); Object.assign(e, { sel: true, onHover: o.onHover, onHoverEnd: o.onHoverEnd, onSelect: o.onSelect, label: o.label || '', sonido: o.sonido !== false, activo: o.activo !== false, _uv: o._uv }); return obj; },
    remove(obj) { const e = registros.get(obj); if (e) { e.sel = false; if (!e.agarre) registros.delete(obj); } },
    activar(obj, b = true) { const e = registros.get(obj); if (e) e.activo = !!b; },
  };
  const grab = app.grab = {
    /** Hace un objeto agarrable (grip o gatillo en VR; arrastrar en pantalla).
     *  opciones: { onGrab(e), onRelease(e), label, alSoltar: 'regresar' | 'quedar' | 'caer', encajes: [{ objeto | posicion, radio=0.15, onEncaje(e) }], activo } */
    add(obj, o = {}) { const e = entrada(obj); Object.assign(e, { agarre: true, onGrab: o.onGrab, onRelease: o.onRelease, alSoltar: o.alSoltar || 'regresar', encajes: o.encajes || [], label: e.label || o.label || '', activo: o.activo !== false, padre0: obj.parent, pos0: obj.position.clone(), quat0: obj.quaternion.clone(), esc0: obj.scale.clone() }); return obj; },
    remove(obj) { const e = registros.get(obj); if (e) { if (e.mano != null) soltar(e, e.mano, true); e.agarre = false; if (!e.sel) registros.delete(obj); } },
    /** Regresa el objeto a su lugar original (animado). */
    regresar(obj, dur = 0.35) { const e = registros.get(obj); if (e && e.agarre) volver(e, dur); },
    /** Fija la posición actual como "su lugar". */
    fijarOrigen(obj) { const e = registros.get(obj); if (e) { e.padre0 = obj.parent; e.pos0.copy(obj.position); e.quat0.copy(obj.quaternion); } },
    enMano(obj) { const e = registros.get(obj); return !!(e && e.mano != null); },
  };
  function raices() { const l = []; registros.forEach((e, o) => { if (e.activo && (e.sel || e.agarre) && e.mano == null && visible(o)) l.push(o); }); return l; }
  /** Lanza el rayo actual (ray) y devuelve el primer objeto registrado, respetando bloqueos. */
  function apuntar() {
    const hits = ray.intersectObjects(raices().concat(bloqueos), true);
    let r = null;
    for (const h of hits) { if (!visible(h.object)) continue; const e = entradaDe(h.object); r = e ? { e, punto: h.point, distancia: h.distance, uv: h.uv, objeto: h.object } : { bloqueo: true, distancia: h.distance, punto: h.point }; break; }
    if (r && r.e) return r;
    // Piezas agarrables con huecos (aros, rodamientos, volantes): si el rayo pasa por el hueco, cuenta su caja envolvente.
    const lim = r ? r.distancia : ray.far; let mejor = null;
    registros.forEach((e, o) => { if (!e.agarre || !e.activo || e.mano != null || !visible(o)) return; _caja.setFromObject(o); if (!ray.ray.intersectBox(_caja, _vc)) return; const d = _vc.distanceTo(ray.ray.origin); if (d <= lim && (!mejor || d < mejor.distancia)) mejor = { e, punto: _vc.clone(), distancia: d, objeto: o }; });
    return mejor || r;
  }
  const _caja = new THREE.Box3(), _vc = new THREE.Vector3();
  /** Punto del piso apuntado por el rayo (línea recta), si está permitido. */
  function pisoRecto(maxDist, tope) {
    let mejor = null; const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -0.02) return null;
    const ys = new Set(zonas.length ? zonas.map((z) => z.y) : [0]);
    ys.forEach((y) => { const t = (y - o.y) / d.y; if (t <= 0 || t > maxDist || (tope != null && t > tope)) return; const x = o.x + d.x * t, z = o.z + d.z * t; if (nav.permitido(x, z) === y && (!mejor || t < mejor.t)) mejor = { t, x, y, z }; });
    return mejor;
  }
  function evento(e, extra) { return { objeto: e.obj, ...extra }; }
  const punteros = {};     // id → entrada bajo el puntero
  function hover(id, hit, mano) {
    const e = hit && hit.e ? hit.e : null, antes = punteros[id] || null;
    if (antes !== e) {
      if (antes && antes.onHoverEnd) antes.onHoverEnd(evento(antes, { mano }));
      punteros[id] = e;
      if (e) { if (e.onHover) e.onHover(evento(e, { mano, punto: hit.punto, uv: hit.uv })); if (e.sonido !== false) audio.play('hover'); if (typeof mano === 'number') app.haptic(mano, 0.15, 12); }
      app.emit('hover', e ? evento(e, { mano }) : null);
    }
    if (e && e._uv && hit.uv) e._uv(hit.uv, id);
    if (!e && antes && antes._uv) antes._uv(null, id);
  }
  function seleccionar(hit, mano) {
    const e = hit.e; if (!e || !e.sel) return false;
    if (e.sonido !== false) audio.play('clic', { posicion: hit.punto }); if (typeof mano === 'number') app.haptic(mano, 0.6, 35);
    if (e.onSelect) e.onSelect(evento(e, { mano, punto: hit.punto, uv: hit.uv, distancia: hit.distancia }));
    app.emit('select', evento(e, { mano })); return true;
  }
  function tomar(e, mano, ancla, punto) {
    if (e.mano != null) return; e.mano = mano; if (e.tw) { e.tw.cancelar(); e.tw = null; }
    if (ancla) { ancla.attach(e.obj); const d = e.obj.position.length(); if (d > 0.35) { const p0 = e.obj.position.clone(), p1 = p0.clone().setLength(0.22); e.tw = app.tween({ dur: 0.22, onUpdate: (k) => e.obj.position.lerpVectors(p0, p1, k) }); } }
    audio.play('agarrar', { posicion: punto }); if (typeof mano === 'number') app.haptic(mano, 0.7, 45);
    if (e.onGrab) e.onGrab(evento(e, { mano })); app.emit('grab', evento(e, { mano }));
  }
  function volver(e, dur = 0.35) {
    if (e.tw) e.tw.cancelar(); (e.padre0 || scene).attach(e.obj);
    const p0 = e.obj.position.clone(), q0 = e.obj.quaternion.clone();
    e.tw = app.tween({ dur, facil: 'entradaSalida', onUpdate: (k) => { e.obj.position.lerpVectors(p0, e.pos0, k); e.obj.quaternion.slerpQuaternions(q0, e.quat0, k); }, onDone: () => { e.tw = null; app.sombras.actualizar(); } });
  }
  function soltar(e, mano, silencio) {
    if (e.mano == null) return; e.mano = null; if (e.tw) { e.tw.cancelar(); e.tw = null; }
    (e.padre0 || scene).attach(e.obj); e.obj.getWorldPosition(_v1);
    let encajo = null;
    for (const en of e.encajes) { const dest = en.objeto ? en.objeto.getWorldPosition(_v2) : _v2.copy(en.posicion); if (_v1.distanceTo(dest) <= (en.radio || 0.15) && en.activo !== false) { encajo = en; break; } }
    if (encajo) {
      const dest = encajo.objeto ? encajo.objeto.getWorldPosition(new THREE.Vector3()) : encajo.posicion.clone(), pl = e.obj.parent.worldToLocal(dest.clone()), p0 = e.obj.position.clone(), q0 = e.obj.quaternion.clone(), q1 = q0.clone();
      if (encajo.objeto) { encajo.objeto.getWorldQuaternion(q1); e.obj.parent.getWorldQuaternion(_q1); q1.premultiply(_q1.invert()); } else if (encajo.quaternion) q1.copy(encajo.quaternion);
      e.tw = app.tween({ dur: 0.18, onUpdate: (k) => { e.obj.position.lerpVectors(p0, pl, k); e.obj.quaternion.slerpQuaternions(q0, q1, k); }, onDone: () => { e.tw = null; app.sombras.actualizar(); } });
      audio.play('encaje', { posicion: dest }); if (typeof mano === 'number') app.haptic(mano, 1, 70);
      if (encajo.onEncaje) encajo.onEncaje(evento(e, { mano, encaje: encajo }));
    } else {
      if (!silencio) audio.play('soltar', { posicion: _v1 });
      if (e.alSoltar === 'regresar') volver(e);
      else if (e.alSoltar === 'caer') { const y = nav.permitido(_v1.x, _v1.z); const b = new THREE.Box3().setFromObject(e.obj), baja = b.min.y - (y || 0); if (baja > 0.005) { const p0 = e.obj.position.clone(), p1 = p0.clone(); p1.y -= baja / (e.obj.parent.getWorldScale(_v3).y || 1); e.tw = app.tween({ dur: Math.min(0.6, Math.sqrt(baja) * 0.45), facil: 'lineal', onUpdate: (k) => e.obj.position.lerpVectors(p0, p1, k * k), onDone: () => { e.tw = null; app.sombras.actualizar(); } }); } }
    }
    if (e.onRelease) e.onRelease(evento(e, { mano, encaje: encajo, posicion: _v1.clone() })); app.emit('release', evento(e, { mano, encaje: encajo }));
    app.sombras.actualizar();
  }

  /* ================================================================ */
  /*  Interfaz en el mundo                                             */
  /* ================================================================ */
  const billboards = new Set();   // { obj, soloY }
  const camActiva = () => (modo === 'espera' && !enXR ? camEsp : camera);
  const ui = app.ui = {
    /** Panel 3D nítido con título, texto y botones.
     *  opciones: { titulo, texto, botones:[{ texto, onClick, primario }], ancho=0.9 (m), posicion:[x,y,z], mirar=true, etiqueta, escalaTexto=1, padre }
     *  Devuelve { objeto, set(opciones), cerrar(), visible(b) }. Tamaños de letra pensados para leerse a ~1.5 m (≈1.5° de alto). */
    panel(o = {}) {
      const st = { titulo: '', texto: '', botones: [], ancho: 0.9, mirar: true, escalaTexto: 1, etiqueta: '', ...o }, PXM = 1100, W = Math.round(Math.min(2048, st.ancho * PXM)), k = W / (st.ancho * PXM) * st.escalaTexto;
      const cv = document.createElement('canvas'), c = cv.getContext('2d'), mt = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide, fog: false });
      const malla = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mt), g = new THREE.Group(); g.name = 'panel'; g.add(malla); let zonasBtn = [], sobre = -1, tex = null;
      function dibujar() {
        const pad = 56 * k, fT = 62 * k, fE = 30 * k, fX = 44 * k, fB = 42 * k, hB = 104 * k, inter = 1.32; c.font = `500 ${fX}px ${FUENTE}`;
        const lineas = st.texto ? partir(c, st.texto, W - pad * 2) : []; c.font = `700 ${fT}px ${FUENTE}`; const lt = st.titulo ? partir(c, st.titulo, W - pad * 2) : [];
        let H = pad; if (st.etiqueta) H += fE * 1.7; H += lt.length * fT * 1.16; if (lt.length && lineas.length) H += 20 * k; H += lineas.length * fX * inter; if (st.botones.length) H += 34 * k + hB; H += pad; H = Math.ceil(H);
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; if (tex) tex.dispose(); tex = texCanvas(cv); mt.map = tex; mt.needsUpdate = true; }
        c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(9,15,32,0.94)'; c.beginPath(); c.roundRect(3, 3, W - 6, H - 6, 34 * k); c.fill(); c.strokeStyle = 'rgba(143,176,255,0.38)'; c.lineWidth = 3; c.stroke();
        c.fillStyle = P_HEX; c.beginPath(); c.roundRect(pad, 0, 120 * k, 9 * k, [0, 0, 6 * k, 6 * k]); c.fill();
        let y = pad; c.textBaseline = 'top'; c.textAlign = 'left';
        if (st.etiqueta) { c.fillStyle = '#8fb0ff'; c.font = `700 ${fE}px ${FUENTE}`; c.fillText(st.etiqueta.toUpperCase(), pad, y); y += fE * 1.7; }
        c.fillStyle = '#eef2fc'; c.font = `700 ${fT}px ${FUENTE}`; lt.forEach((l) => { c.fillText(l, pad, y); y += fT * 1.16; }); if (lt.length && lineas.length) y += 20 * k;
        c.fillStyle = '#c3cce6'; c.font = `500 ${fX}px ${FUENTE}`; lineas.forEach((l) => { c.fillText(l, pad, y); y += fX * inter; });
        zonasBtn = [];
        if (st.botones.length) { y += 34 * k; const hayPri = st.botones.some((b) => b.primario === true), iPri = st.botones.findIndex((b) => b.primario === undefined), n = st.botones.length, sep = 22 * k, bw = (W - pad * 2 - sep * (n - 1)) / n; st.botones.forEach((b, i) => { const x = pad + i * (bw + sep), pri = b.primario === true || (b.primario === undefined && !hayPri && i === iPri), enc = sobre === i; c.beginPath(); c.roundRect(x, y, bw, hB, 26 * k); if (pri) { c.fillStyle = enc ? '#8fb0ff' : P_HEX; c.fill(); } else { c.fillStyle = enc ? 'rgba(143,176,255,0.28)' : 'rgba(143,176,255,0.10)'; c.fill(); c.strokeStyle = 'rgba(143,176,255,0.55)'; c.lineWidth = 3; c.stroke(); } c.fillStyle = pri ? (enc ? '#060b18' : '#ffffff') : '#eef2fc'; c.font = `700 ${fB}px ${FUENTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.texto, x + bw / 2, y + hB / 2 + 2, bw - 24 * k); zonasBtn.push({ x0: x / W, x1: (x + bw) / W, y0: 1 - (y + hB) / H, y1: 1 - y / H, b }); }); }
        tex.needsUpdate = true; malla.scale.set(st.ancho, st.ancho * H / W, 1); g.userData.alto = st.ancho * H / W;
      }
      const botonEn = (uv) => (uv ? zonasBtn.findIndex((z) => uv.x >= z.x0 && uv.x <= z.x1 && uv.y >= z.y0 && uv.y <= z.y1) : -1);
      dibujar();
      if (st.posicion) g.position.set(st.posicion[0], st.posicion[1], st.posicion[2]);
      (st.padre || scene).add(g); const bb = st.mirar ? { obj: g, soloY: true } : null; if (bb) billboards.add(bb);
      interact.add(g, { sonido: false, _uv: (uv) => { const i = botonEn(uv); if (i !== sobre) { sobre = i; dibujar(); if (i >= 0) audio.play('hover'); } }, onSelect: (e) => { const i = botonEn(e.uv); if (i >= 0) { audio.play('clic', { posicion: e.punto }); const b = zonasBtn[i].b; if (b.onClick) b.onClick(api); } } });
      g.scale.setScalar(0.6); app.tween({ dur: 0.22, onUpdate: (q) => g.scale.setScalar(0.6 + 0.4 * q) });
      // En pantalla (sobre todo vertical y angosta) un panel puede abrirse fuera de cuadro: se gira la vista lo justo para mostrarlo.
      if (modo === 'pantalla' && !enXR && st.encuadrar !== false) { g.getWorldPosition(_v1); camera.getWorldPosition(_v2); const hh = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect); let ang = Math.atan2(-(_v1.x - _v2.x), -(_v1.z - _v2.z)) - rig.rotation.y; ang = Math.atan2(Math.sin(ang), Math.cos(ang)); const medio = Math.atan2(st.ancho / 2, Math.max(0.3, _v1.distanceTo(_v2))), libre = Math.max(0, hh - medio); if (Math.abs(ang) > libre + 0.02) { const y0 = rig.rotation.y, giro = ang - Math.sign(ang) * libre * 0.85; app.tween({ dur: 0.5, facil: 'entradaSalida', onUpdate: (q) => { rig.rotation.y = y0 + giro * q; } }); } }
      const api = { objeto: g, set(n) { Object.assign(st, n); dibujar(); return api; }, visible(b) { g.visible = !!b; return api; }, cerrar() { interact.remove(g); if (bb) billboards.delete(bb); g.removeFromParent(); malla.geometry.dispose(); mt.dispose(); if (tex) tex.dispose(); } };
      return api;
    },
    /** Etiqueta flotante de texto que mira a la cámara. opciones: { texto, posicion, alto=0.07 (m), color, padre } */
    etiqueta(o = {}) {
      const st = { texto: '', alto: 0.07, ...o }, cv = document.createElement('canvas'), c = cv.getContext('2d'), mt = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, fog: false }), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mt); m.name = 'etiqueta'; m.renderOrder = 20; let tex = null;
      function dibujar() { const f = 54; c.font = `700 ${f}px ${FUENTE}`; const w = Math.ceil(c.measureText(st.texto).width + 64), h = 96; cv.width = w; cv.height = h; if (tex) tex.dispose(); tex = texCanvas(cv); mt.map = tex; mt.needsUpdate = true; c.fillStyle = 'rgba(9,15,32,0.92)'; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, 26); c.fill(); c.strokeStyle = st.color || 'rgba(143,176,255,0.5)'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#eef2fc'; c.font = `700 ${f}px ${FUENTE}`; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(st.texto, w / 2, h / 2 + 3); m.scale.set(st.alto * w / h, st.alto, 1); }
      dibujar(); if (st.posicion) m.position.set(st.posicion[0], st.posicion[1], st.posicion[2]); (st.padre || scene).add(m); const bb = { obj: m, soloY: false }; billboards.add(bb);
      return { objeto: m, set(t) { st.texto = t; dibujar(); }, visible(b) { m.visible = !!b; }, cerrar() { billboards.delete(bb); m.removeFromParent(); m.geometry.dispose(); mt.dispose(); if (tex) tex.dispose(); } };
    },
    /** Punto de interés con ícono y pulso. opciones: { posicion:[x,y,z], icono:'info'|'mas'|'play'|'ojo'|'mano'|'check'|'flecha'|'engrane'|'1'…, etiqueta, color, tam=0.14 (m), onSelect, padre }
     *  Devuelve { objeto, set({icono, etiqueta, color}), visible(b), cerrar() }. Mantiene un tamaño aparente mínimo a distancia. */
    hotspot(o = {}) {
      const st = { icono: 'info', etiqueta: '', tam: 0.14, color: P_HEX, ...o }, g = new THREE.Group(); g.name = 'hotspot';
      const cv = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), c = cv.getContext('2d'), tex = texCanvas(cv);
      const disco = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false, fog: false })); disco.renderOrder = 22;
      const pulso = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 48), new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.7, toneMapped: false, depthWrite: false, fog: false })); pulso.renderOrder = 21; pulso.raycast = () => {};
      function dibujar() { c.clearRect(0, 0, 256, 256); c.fillStyle = st.color; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 9; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke(); c.save(); c.translate(128, 128); c.fillStyle = c.strokeStyle = '#ffffff'; if (ICONOS[st.icono]) ICONOS[st.icono](c, 190); else { c.font = `800 ${String(st.icono).length > 1 ? 104 : 136}px ${FUENTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(st.icono), 0, 8); } c.restore(); tex.needsUpdate = true; pulso.material.color.set(st.color); }
      dibujar(); g.add(pulso, disco); if (st.posicion) g.position.set(st.posicion[0], st.posicion[1], st.posicion[2]); (st.padre || scene).add(g);
      const bb = { obj: g, soloY: false }; billboards.add(bb); let enc = 0, encObj = 0, fase = Math.random() * 6;
      const quitar = app.onUpdate((dt) => { fase += dt; const cam = camActiva(), d = g.getWorldPosition(_v1).distanceTo(cam.getWorldPosition(_v2)), ps = g.parent ? g.parent.getWorldScale(_v3).x : 1, base = Math.max(st.tam, d * 0.042) / ps; enc += (encObj - enc) * Math.min(1, dt * 12); g.scale.setScalar(base * (1 + enc * 0.18)); const k = (fase * 0.8) % 1; pulso.scale.setScalar(1 + k * 0.7); pulso.material.opacity = 0.7 * (1 - k); });
      interact.add(g, { label: st.etiqueta, onHover: () => { encObj = 1; }, onHoverEnd: () => { encObj = 0; }, onSelect: (e) => { if (st.onSelect) st.onSelect({ ...e, hotspot: api }); } });
      const api = { objeto: g, set(n) { Object.assign(st, n); dibujar(); const e = registros.get(g); if (e) e.label = st.etiqueta; return api; }, visible(b) { g.visible = !!b; return api; }, cerrar() { quitar(); interact.remove(g); billboards.delete(bb); g.removeFromParent(); disco.geometry.dispose(); pulso.geometry.dispose(); disco.material.dispose(); pulso.material.dispose(); tex.dispose(); } };
      return api;
    },
    /** Aviso breve. En pantalla es HTML; con lentes es un panel frente a la vista. opciones: { ms=2600, tipo:'info'|'ok'|'mal' } */
    toast(texto, { ms = 2600, tipo = 'info' } = {}) {
      if (enXR) { toastXR.set(texto, tipo, ms); return; }
      const t = el('div', { class: 's360vr-toast s360vr-toast--' + tipo, role: 'status', text: texto }); capa.appendChild(t); requestAnimationFrame(() => t.classList.add('is-on'));
      setTimeout(() => { t.classList.remove('is-on'); setTimeout(() => t.remove(), 350); }, ms);
    },
  };
  /* HUD: puntaje / tiempo / mensaje. En pantalla es HTML; con lentes es un panel que sigue la vista con suavidad. */
  const hud = app.hud = (() => {
    const st = { puntos: null, tiempo: null, texto: '', progreso: null }, dom = el('div', { class: 's360vr-hud', 'aria-live': 'off' }, [el('div', { class: 's360vr-hud__marca', text: cfg.marca.nombre }), el('div', { class: 's360vr-hud__txt' }), el('div', { class: 's360vr-hud__t' }), el('div', { class: 's360vr-hud__p' })]);
    capa.appendChild(dom); const [, dTxt, dT, dP] = dom.children; let mostrar = false;
    const W = 1024, H = 200, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d'), tex = texCanvas(cv);
    const malla = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62 * H / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthTest: false, depthWrite: false, fog: false })); malla.renderOrder = 9000; malla.visible = false; malla.name = 'hudVR'; malla.raycast = () => {}; scene.add(malla);
    let sucio = true, siguiendo = true; const meta = new THREE.Vector3(), dir = new THREE.Vector3();
    function pintar() {
      sucio = false; dTxt.textContent = st.texto || ''; dT.textContent = st.tiempo == null ? '' : fmtTiempo(st.tiempo); dT.classList.toggle('is-poco', st.tiempo != null && st.tiempo <= cfg.sesion.aviso); dP.innerHTML = st.puntos == null ? '' : `${esc(fmtNum(st.puntos))}<small>${esc(cfg.mejores.sufijo || '')}</small>`;
      c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(9,15,32,0.82)'; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 46); c.fill(); c.strokeStyle = 'rgba(143,176,255,0.35)'; c.lineWidth = 3; c.stroke(); c.textBaseline = 'middle';
      const poco = st.tiempo != null && st.tiempo <= cfg.sesion.aviso;
      if (st.tiempo != null) { c.fillStyle = poco ? '#ffb020' : '#eef2fc'; c.font = `700 92px ${FUENTE}`; c.textAlign = 'left'; c.fillText(fmtTiempo(st.tiempo), 52, H / 2 + 4); }
      if (st.puntos != null) { c.fillStyle = '#eef2fc'; c.font = `800 92px ${FUENTE}`; c.textAlign = 'right'; const suf = cfg.mejores.sufijo || ''; c.font = `600 44px ${FUENTE}`; const ws = suf ? c.measureText(suf).width + 14 : 0; c.fillStyle = '#a3afcf'; c.fillText(suf, W - 52, H / 2 + 22); c.fillStyle = '#eef2fc'; c.font = `800 92px ${FUENTE}`; c.fillText(fmtNum(st.puntos), W - 52 - ws, H / 2 + 4); }
      if (st.texto) { c.fillStyle = '#c3cce6'; c.font = `600 46px ${FUENTE}`; c.textAlign = 'center'; const izq = st.tiempo != null ? 300 : 60, der = st.puntos != null ? 330 : 60; c.fillText(st.texto, izq + (W - izq - der) / 2, H / 2 + 4, W - izq - der); }   // centrado en el hueco libre: no se encima con el tiempo ni con los puntos
      if (st.progreso != null) { c.fillStyle = 'rgba(143,176,255,0.25)'; c.beginPath(); c.roundRect(52, H - 30, W - 104, 10, 5); c.fill(); c.fillStyle = P_HEX; c.beginPath(); c.roundRect(52, H - 30, (W - 104) * clamp(st.progreso, 0, 1), 10, 5); c.fill(); }
      tex.needsUpdate = true;
    }
    return {
      /** Actualiza el HUD: { puntos, tiempo (s), texto, progreso (0–1) }. Usa null para ocultar un campo. */
      set(o) { let cambia = false; for (const k of Object.keys(o)) { const v = k === 'tiempo' && o[k] != null ? Math.ceil(o[k]) : o[k]; if (st[k] !== v) { st[k] = v; cambia = true; } } if (cambia) sucio = true; },
      mostrar(b = true) { mostrar = !!b; dom.classList.toggle('is-on', mostrar && !enXR); malla.visible = mostrar && enXR; if (b) siguiendo = true; },
      get visible() { return mostrar; }, estado: st,
      _saltar() { siguiendo = 'ya'; },
      _tick(dt) {
        if (sucio) pintar(); dom.classList.toggle('is-on', mostrar && !enXR && modo === 'pantalla'); malla.visible = mostrar && enXR; if (!malla.visible) return;
        camera.getWorldPosition(_v1); camera.getWorldDirection(dir); dir.y = 0; if (dir.lengthSq() < 0.001) return; dir.normalize();
        meta.copy(_v1).addScaledVector(dir, 1.15); meta.y = _v1.y - 0.46;
        const d = malla.position.distanceTo(meta); if (siguiendo === 'ya' || d > 3) { malla.position.copy(meta); siguiendo = false; } else if (d > 0.42) siguiendo = true; else if (d < 0.03) siguiendo = false;
        if (siguiendo) malla.position.lerp(meta, 1 - Math.exp(-dt * 3.2));
        _m1.lookAt(_v1, malla.position, THREE.Object3D.DEFAULT_UP); malla.quaternion.setFromRotationMatrix(_m1);
      },
    };
  })();
  /* Toast y etiqueta de apuntado dentro del visor */
  const toastXR = (() => {
    const W = 1024, H = 150, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d'), tex = texCanvas(cv);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72 * H / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false, depthTest: false, depthWrite: false, fog: false })); m.renderOrder = 9100; m.visible = false; m.raycast = () => {}; scene.add(m);
    let hasta = 0; const dir = new THREE.Vector3();
    return {
      set(texto, tipo, ms) { c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(9,15,32,0.92)'; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 40); c.fill(); c.strokeStyle = tipo === 'ok' ? '#39d98a' : tipo === 'mal' ? '#ff6b61' : 'rgba(143,176,255,0.6)'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#eef2fc'; c.font = `700 54px ${FUENTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, W / 2, H / 2 + 3, W - 80); tex.needsUpdate = true; hasta = tiempo + ms / 1000; m.visible = true; camera.getWorldPosition(_v1); camera.getWorldDirection(dir); m.position.copy(_v1).addScaledVector(dir, 1.3); m.position.y += 0.12; },
      tick(dt) { if (!m.visible) return; const k = clamp(Math.min((hasta - tiempo) * 4, 1), 0, 1); m.material.opacity += (k - m.material.opacity) * Math.min(1, dt * 10); if (tiempo > hasta + 0.3 || !enXR) { m.visible = false; m.material.opacity = 0; return; } camera.getWorldPosition(_v1); camera.getWorldDirection(dir); _v2.copy(_v1).addScaledVector(dir, 1.3); _v2.y += 0.12; m.position.lerp(_v2, 1 - Math.exp(-dt * 4)); _m1.lookAt(_v1, m.position, THREE.Object3D.DEFAULT_UP); m.quaternion.setFromRotationMatrix(_m1); },
    };
  })();
  const pista = (() => {      // etiqueta del objeto apuntado
    const et = ui.etiqueta({ texto: ' ', alto: 0.05 }); et.objeto.visible = false; et.objeto.material.depthTest = false; et.objeto.renderOrder = 8000; et.objeto.raycast = () => {}; let txt = '';
    return { ver(texto, punto) { if (!texto) { et.objeto.visible = false; return; } if (texto !== txt) { txt = texto; et.set(texto); } const cam = camActiva(), d = punto.distanceTo(cam.getWorldPosition(_v1)); et.objeto.position.copy(punto).lerp(_v1, Math.min(0.3, 0.15 / Math.max(d, 0.01))); et.objeto.position.y += 0.07 * Math.max(1, d * 0.6); const h = Math.max(0.035, d * 0.034); const w = et.objeto.scale.x / et.objeto.scale.y; et.objeto.scale.set(h * w, h, 1); et.objeto.visible = true; }, ocultar() { et.objeto.visible = false; } };
  })();

  /* ================================================================ */
  /*  Sombras                                                          */
  /* ================================================================ */
  app.sombras = {
    /** Pide recalcular el mapa de sombras (en VR las sombras son estáticas salvo config.vr.sombrasDinamicas). */
    actualizar() { renderer.shadowMap.needsUpdate = true; },
    _modo() { renderer.shadowMap.autoUpdate = !enXR || !!cfg.vr.sombrasDinamicas; renderer.shadowMap.needsUpdate = true; },
  };

  /* ================================================================ */
  /*  Modo pantalla: mirar arrastrando, tocar para moverse, WASD        */
  /* ================================================================ */
  const ndc = new THREE.Vector2(), teclas = new Set();
  let ptr = null, arrastre = null;      // ptr: { id, x0, y0, x, y, t0, movido }, arrastre: { e, dist, offset }
  const reticula = new THREE.Group(); reticula.name = 'reticula'; reticula.visible = false; scene.add(reticula);
  { const aro = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.3, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: primario, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, fog: false })), centro = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20).rotateX(-Math.PI / 2), aro.material); reticula.add(aro, centro); reticula.userData.mat = aro.material; aro.raycast = centro.raycast = () => {}; }
  function rayoPantalla(ev) { const r = lienzo.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); camera.updateMatrixWorld(true); ray.setFromCamera(ndc, camera); }
  function alBajar(ev) {
    if (enXR || modo !== 'pantalla' || ptr) return; if (ev.button > 0) return; actividad(); audio.desbloquear();
    ptr = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, t0: performance.now(), movido: false, tactil: ev.pointerType !== 'mouse' };
    try { lienzo.setPointerCapture(ev.pointerId); } catch (e) { /* */ }
    rayoPantalla(ev); const hit = apuntar();
    if (hit && hit.e && hit.e.agarre && !(hit.e.sel && hit.e.onSelect)) {
      const e = hit.e; e.obj.getWorldPosition(_v1); arrastre = { e, dist: clamp(hit.distancia, 0.45, 4), offset: _v1.clone().sub(hit.punto) };
      tomar(e, 'pantalla', null, hit.punto); (e.padre0 || scene).attach(e.obj); lienzo.style.cursor = 'grabbing';
    }
  }
  function alMover(ev) {
    if (enXR || modo !== 'pantalla') return;
    if (ptr && ev.pointerId === ptr.id) {
      const dx = ev.clientX - ptr.x, dy = ev.clientY - ptr.y; ptr.x = ev.clientX; ptr.y = ev.clientY; if (Math.hypot(ev.clientX - ptr.x0, ev.clientY - ptr.y0) > 9) ptr.movido = true; actividad();
      if (arrastre) { rayoPantalla(ev); _v1.copy(ray.ray.origin).addScaledVector(ray.ray.direction, arrastre.dist).add(arrastre.offset); const y = nav.permitido(_v1.x, _v1.z); _v1.y = Math.max(_v1.y, (y || 0) + 0.03); arrastre.e.obj.parent.worldToLocal(_v1); arrastre.e.obj.position.copy(_v1); app.sombras.actualizar(); }
      else if (ptr.movido) { const k = (camera.fov / 62) * 0.0042 * (ptr.tactil ? 1.25 : 1); rig.rotation.y += dx * k; camera.rotation.x = clamp(camera.rotation.x + dy * k, -1.25, 1.25); pista.ocultar(); reticula.visible = false; }
    } else if (!ptr && ev.pointerType === 'mouse') {
      rayoPantalla(ev); const hit = apuntar(); hover('pantalla', hit && hit.e ? hit : null, 'pantalla');
      if (hit && hit.e) { lienzo.style.cursor = hit.e.agarre && !(hit.e.sel && hit.e.onSelect) ? 'grab' : 'pointer'; pista.ver(hit.e.label, hit.punto); reticula.visible = false; }
      else { pista.ocultar(); const p = pisoRecto(cfg.pantalla.alcanceTeleport, hit ? hit.distancia : null); if (p) { reticula.position.set(p.x, p.y + 0.015, p.z); reticula.visible = true; lienzo.style.cursor = 'pointer'; } else { reticula.visible = false; lienzo.style.cursor = 'grab'; } }
    }
  }
  function alSubir(ev) {
    if (!ptr || ev.pointerId !== ptr.id) return; const p = ptr; ptr = null; try { lienzo.releasePointerCapture(ev.pointerId); } catch (e) { /* */ }
    if (arrastre) { const a = arrastre; arrastre = null; soltar(a.e, 'pantalla'); lienzo.style.cursor = 'grab'; return; }
    if (enXR || modo !== 'pantalla' || ev.type === 'pointercancel') return;
    if (!p.movido && performance.now() - p.t0 < 600) {
      rayoPantalla(ev); const hit = apuntar();
      if (hit && hit.e) { if (seleccionar(hit, 'pantalla') && p.tactil && hit.e.label) { pista.ver(hit.e.label, hit.punto); setTimeout(() => pista.ocultar(), 1400); } }
      else { const s = pisoRecto(cfg.pantalla.alcanceTeleport, hit ? hit.distancia : null); if (s) { reticula.position.set(s.x, s.y + 0.015, s.z); reticula.visible = true; setTimeout(() => { reticula.visible = false; }, 500); nav.ir(s.x, s.z); } }
    }
  }
  const alRueda = (ev) => { if (enXR || modo !== 'pantalla') return; ev.preventDefault(); actividad(); if (arrastre) arrastre.dist = clamp(arrastre.dist - ev.deltaY * 0.002, 0.4, 5); else { camera.fov = clamp(camera.fov + ev.deltaY * 0.02, 35, 75); camera.updateProjectionMatrix(); } };
  const escribiendo = () => { const a = document.activeElement; return !!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)); };
  let tR = null;
  const alTecla = (ev) => {
    if (escribiendo()) return; const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (ev.type === 'keydown') { if (k === 'r' && !ev.repeat && !ev.ctrlKey && !ev.metaKey) { tR = setTimeout(() => app.emit('reiniciar', { origen: 'tecla' }), 600); } teclas.add(k); if (modo === 'pantalla') actividad(); if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k) && modo === 'pantalla') ev.preventDefault(); }
    else { teclas.delete(k); if (k === 'r') clearTimeout(tR); }
  };
  lienzo.addEventListener('pointerdown', alBajar); lienzo.addEventListener('pointermove', alMover); lienzo.addEventListener('pointerup', alSubir); lienzo.addEventListener('pointercancel', alSubir);
  lienzo.addEventListener('wheel', alRueda, { passive: false }); lienzo.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', alTecla); window.addEventListener('keyup', alTecla);
  const alDesenfocar = () => teclas.clear(); window.addEventListener('blur', alDesenfocar);
  function moverTeclado(dt) {
    let f = 0, s = 0, g = 0; if (teclas.has('w') || teclas.has('ArrowUp')) f += 1; if (teclas.has('s') || teclas.has('ArrowDown')) f -= 1; if (teclas.has('d')) s += 1; if (teclas.has('a')) s -= 1; if (teclas.has('ArrowLeft') || teclas.has('q')) g += 1; if (teclas.has('ArrowRight') || teclas.has('e')) g -= 1;
    if (g) rig.rotation.y += g * dt * 1.6; if (!f && !s) return;
    const v = cfg.pantalla.velocidad * dt * (teclas.has('Shift') ? 1.8 : 1), a = rig.rotation.y, dx = (-Math.sin(a) * f + Math.cos(a) * s) * v, dz = (-Math.cos(a) * f - Math.sin(a) * s) * v, x = rig.position.x, z = rig.position.z;
    let y = nav.permitido(x + dx, z + dz); if (y !== null) { rig.position.set(x + dx, y, z + dz); return; }
    y = nav.permitido(x + dx, z); if (y !== null) { rig.position.set(x + dx, y, z); return; } y = nav.permitido(x, z + dz); if (y !== null) rig.position.set(x, y, z + dz);
  }

  /* ================================================================ */
  /*  Modo VR: controles, láser, arco de teletransporte, giro           */
  /* ================================================================ */
  const N_ARCO = 26, G = 9.8;
  const geoPunto = new THREE.SphereGeometry(0.012, 8, 6), matArco = new THREE.MeshBasicMaterial({ color: primario, transparent: true, opacity: 0.9, toneMapped: false, fog: false, depthWrite: false }), matArcoMal = new THREE.MeshBasicMaterial({ color: 0xff6b61, transparent: true, opacity: 0.8, toneMapped: false, fog: false, depthWrite: false });
  const reticulaVR = reticula.clone(true); reticulaVR.traverse((o) => { if (o.isMesh) o.raycast = () => {}; }); reticulaVR.visible = false; scene.add(reticulaVR);
  function modeloControl() {       // modelo sencillo propio (sin descargar perfiles de internet)
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.55, metalness: 0.2 });
    const mango = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.085, 4, 12), m); mango.rotation.x = Math.PI / 2 - 0.55; mango.position.set(0, -0.03, 0.045);
    const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), m); cabeza.scale.set(1, 0.72, 1.1); cabeza.position.set(0, 0, -0.01);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.006, 8, 28), m); aro.rotation.x = 1.0; aro.position.set(0, 0.012, -0.03);
    const luz = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: primario, toneMapped: false })); luz.position.set(0, 0.018, -0.022);
    g.add(mango, cabeza, aro, luz); g.traverse((o) => { o.raycast = () => {}; }); return g;
  }
  for (let i = 0; i < 2; i++) {
    const rayo = renderer.xr.getController(i), grip = renderer.xr.getControllerGrip(i); rig.add(rayo, grip); grip.add(modeloControl());
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 1, 6, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, toneMapped: false, fog: false, depthWrite: false })); laser.raycast = () => {}; laser.visible = false; rayo.add(laser);
    const punto = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false, depthTest: false })); punto.raycast = () => {}; punto.renderOrder = 8500; punto.visible = false; scene.add(punto);
    const arco = new THREE.InstancedMesh(geoPunto, matArco, N_ARCO); arco.frustumCulled = false; arco.visible = false; arco.raycast = () => {}; scene.add(arco);
    const m = { i, rayo, grip, laser, punto, arco, fuente: null, hit: null, gatillo: false, apreton: false, tele: false, teleGatillo: false, destino: null, giroListo: true, agarrado: null, tAmbos: 0 }; manos.push(m);
    rayo.addEventListener('connected', (ev) => { m.fuente = ev.data; laser.visible = true; app.emit('control', { mano: i, lado: ev.data.handedness, conectado: true }); });
    rayo.addEventListener('disconnected', () => { if (m.agarrado) { soltar(m.agarrado, i); m.agarrado = null; } m.fuente = null; laser.visible = false; punto.visible = false; arco.visible = false; hover(i, null, i); app.emit('control', { mano: i, conectado: false }); });
    rayo.addEventListener('selectstart', () => { actividad(); audio.desbloquear(); m.gatillo = true; const h = m.hit; if (h && h.e) { if (h.e.sel && h.e.onSelect) seleccionar(h, i); else if (h.e.agarre && cfg.vr.agarrarConGatillo && !m.agarrado) { tomar(h.e, i, rayo, h.punto); m.agarrado = h.e; m.conGatillo = true; hover(i, null, i); } else if (h.e.sel) seleccionar(h, i); } else if (!h || !h.bloqueo) m.teleGatillo = true; });
    rayo.addEventListener('selectend', () => { m.gatillo = false; if (m.agarrado && m.conGatillo) { soltar(m.agarrado, i); m.agarrado = null; m.conGatillo = false; } if (m.teleGatillo) { m.teleGatillo = false; if (m.destino) { app.haptic(i, 0.5, 30); nav.ir(m.destino.x, m.destino.z); } m.destino = null; } });
    rayo.addEventListener('squeezestart', () => {
      actividad(); m.apreton = true; if (m.agarrado) return; grip.getWorldPosition(_v1); let mejor = null, dm = 1e9;
      registros.forEach((e, o) => { if (!e.agarre || !e.activo || e.mano != null || !visible(o)) return; const b = new THREE.Box3().setFromObject(o), d = b.distanceToPoint(_v1); if (d < 0.1 && d < dm) { dm = d; mejor = e; } });
      if (!mejor && m.hit && m.hit.e && m.hit.e.agarre) mejor = m.hit.e;
      if (mejor) { tomar(mejor, i, rayo, _v1); m.agarrado = mejor; m.conGatillo = false; hover(i, null, i); }
    });
    rayo.addEventListener('squeezeend', () => { m.apreton = false; if (m.agarrado && !m.conGatillo) { soltar(m.agarrado, i); m.agarrado = null; } });
  }
  const _o = new THREE.Object3D();
  function calcularArco(m) {       // parábola desde el control; devuelve destino permitido o null
    const o = _v1.setFromMatrixPosition(m.rayo.matrixWorld), d = _v2.set(0, 0, -1).transformDirection(m.rayo.matrixWorld), v = 6.5, pasos = N_ARCO, dtp = 0.055;
    let px = o.x, py = o.y, pz = o.z, destino = null, n = 0, valido = false; const ys = zonas.length ? [...new Set(zonas.map((z) => z.y))] : [0];
    for (let s = 0; s < pasos; s++) {
      const t = (s + 1) * dtp, x = o.x + d.x * v * t, y = o.y + d.y * v * t - 0.5 * G * t * t, z = o.z + d.z * v * t; let cruce = null;
      for (const yy of ys) if (py >= yy && y < yy) { const k = (py - yy) / (py - y); cruce = { x: px + (x - px) * k, y: yy, z: pz + (z - pz) * k }; break; }
      if (cruce) { const per = nav.permitido(cruce.x, cruce.z), lejos = Math.hypot(cruce.x - o.x, cruce.z - o.z) > cfg.vr.alcanceTeleport; valido = per === cruce.y && !lejos; destino = cruce; _o.position.set(cruce.x, cruce.y, cruce.z); _o.scale.setScalar(0.001); _o.updateMatrix(); m.arco.setMatrixAt(n++, _o.matrix); break; }
      _o.position.set(x, y, z); _o.scale.setScalar(1 - s / pasos * 0.5); _o.updateMatrix(); m.arco.setMatrixAt(n++, _o.matrix); px = x; py = y; pz = z;
    }
    m.arco.count = n; m.arco.instanceMatrix.needsUpdate = true; m.arco.material = valido ? matArco : matArcoMal; m.arco.visible = true;
    if (destino && valido) { reticulaVR.position.set(destino.x, destino.y + 0.015, destino.z); reticulaVR.visible = true; return destino; }
    return null;
  }
  let tReinicioVR = 0;
  function tickVR(dt) {
    rig.updateMatrixWorld(true); let hayReticula = false, todos = 0;
    for (const m of manos) {
      if (!m.fuente) { continue; }
      const gp = m.fuente.gamepad, ax = gp && gp.axes ? gp.axes : [], sx = ax.length >= 4 ? ax[2] : ax[0] || 0, sy = ax.length >= 4 ? ax[3] : ax[1] || 0;
      if (Math.abs(sx) > 0.3 || Math.abs(sy) > 0.3) actividad();
      // giro por pasos
      if (m.giroListo && Math.abs(sx) > 0.65 && Math.abs(sy) < 0.5) { m.giroListo = false; girarRig(-Math.sign(sx) * THREE.MathUtils.degToRad(cfg.vr.giro)); hud._saltar(); audio.play('tic'); app.haptic(m.i, 0.25, 20); } else if (Math.abs(sx) < 0.3) m.giroListo = true;
      // teletransporte con palanca hacia adelante
      const adelante = sy < -0.6 && Math.abs(sx) < 0.55;
      if (adelante && !m.agarrado) m.tele = true;
      else if (m.tele && Math.abs(sy) < 0.25) { m.tele = false; if (m.destino) { app.haptic(m.i, 0.5, 30); nav.ir(m.destino.x, m.destino.z); } m.destino = null; }
      const apuntandoTele = (m.tele || m.teleGatillo) && !m.agarrado;
      // rayo
      _m1.identity().extractRotation(m.rayo.matrixWorld); ray.ray.origin.setFromMatrixPosition(m.rayo.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(_m1);
      if (m.agarrado) { m.hit = null; m.laser.visible = false; m.punto.visible = false; m.arco.visible = false; if (cfg.vr.sombrasDinamicas !== true && (tiempo * 6 | 0) !== ((tiempo - dt) * 6 | 0)) app.sombras.actualizar(); }
      else if (apuntandoTele) { m.hit = null; m.laser.visible = false; m.punto.visible = false; hover(m.i, null, m.i); m.destino = calcularArco(m); if (m.destino) hayReticula = true; }
      else {
        m.arco.visible = false; m.destino = null; const hit = apuntar(); m.hit = hit; hover(m.i, hit && hit.e ? hit : null, m.i);
        const largo = hit ? hit.distancia : 4; m.laser.visible = true; m.laser.scale.z = largo; m.laser.material.opacity = hit && hit.e ? 0.95 : 0.4;
        if (hit && hit.e) { m.punto.visible = true; m.punto.position.copy(hit.punto); m.punto.scale.setScalar(Math.max(1, hit.distancia * 0.9)); if (m.i === 0 || !manos[0].hit || !manos[0].hit.e) pista.ver(hit.e.label, hit.punto); } else { m.punto.visible = false; }
      }
      if (m.gatillo && m.apreton) todos++;
    }
    if (!manos.some((m) => m.hit && m.hit.e)) pista.ocultar();
    reticulaVR.visible = hayReticula; if (hayReticula) reticulaVR.rotation.y += dt * 1.5;
    // reinicio para el personal: ambos gatillos + ambos botones laterales durante 3 s
    if (todos === 2) { tReinicioVR += dt; if (tReinicioVR > 3) { tReinicioVR = -99; app.haptic('ambas', 1, 200); app.emit('reiniciar', { origen: 'controles' }); } } else tReinicioVR = 0;
  }
  renderer.xr.addEventListener('sessionstart', () => {
    enXR = true; modo = 'vr'; app.sombras._modo(); hud._saltar(); reticula.visible = false; pista.ocultar(); lienzo.style.cursor = '';
    camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0); document.documentElement.classList.add('s360vr-en-vr'); app.emit('modo', { modo }); app.emit('vr:inicio');
  });
  renderer.xr.addEventListener('sessionend', () => {
    manos.forEach((m) => { if (m.agarrado) { soltar(m.agarrado, m.i, true); m.agarrado = null; } m.laser.visible = false; m.punto.visible = false; m.arco.visible = false; m.fuente = null; m.tele = m.teleGatillo = false; hover(m.i, null, m.i); });
    reticulaVR.visible = false; enXR = false; modo = 'espera'; app.sombras._modo(); camera.position.set(0, cfg.vr.altura, 0); camera.rotation.set(0, 0, 0); camera.fov = cfg.pantalla.fov; ajustar(); velo.visible = false; velo.material.opacity = 0;
    document.documentElement.classList.remove('s360vr-en-vr'); app.emit('modo', { modo }); app.emit('vr:fin');
  });
  /** ¿Este equipo puede entrar a realidad virtual? → Promise<boolean> */
  app.vrDisponible = async () => { try { return !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch (e) { return false; } };
  /** Entra a realidad virtual. DEBE llamarse dentro de un clic/toque del usuario. → Promise<boolean> */
  app.entrarVR = async () => {
    if (enXR) return true; if (!navigator.xr) return false; audio.desbloquear();
    let s = null; try { s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] }); await renderer.xr.setSession(s); return true; } catch (e) { if (s) { try { await s.end(); } catch (e2) { /* ya cerrada */ } } console.warn('[s360vr] No se pudo iniciar la sesión VR:', e && e.message ? e.message : e); return false; }
  };
  /** Sale de realidad virtual (si está dentro). */
  app.salirVR = async () => { const s = renderer.xr.getSession(); if (s) { try { await s.end(); } catch (e) { /* ya terminó */ } } };
  /** Cambia entre 'pantalla' (control con toque/mouse) y 'espera' (cámara espectadora). */
  app.setModo = (m) => { if (enXR || (m !== 'pantalla' && m !== 'espera') || m === modo) return; modo = m; if (m === 'pantalla') { actividad(); lienzo.style.cursor = 'grab'; } else { lienzo.style.cursor = ''; reticula.visible = false; pista.ocultar(); hover('pantalla', null, 'pantalla'); if (arrastre) { soltar(arrastre.e, 'pantalla', true); arrastre = null; } ptr = null; teclas.clear(); } app.emit('modo', { modo }); };

  /* ================================================================ */
  /*  Cámara espectadora (pantalla de atracción)                       */
  /* ================================================================ */
  const esp = app.espectador = (() => {
    let cPos = null, cMira = null, dur = 30, t0 = 0; const p = new THREE.Vector3(), q = new THREE.Vector3();
    function auto() {
      const pts = cfg.espectador.puntos; if (pts && pts.length >= 2) return api.ruta(pts);
      let cx = 0, cz = 0, r = 4; if (zonas.length) { const z = zonas[0]; cx = (z.x1 + z.x2) / 2; cz = (z.z1 + z.z2) / 2; r = Math.max(1.6, Math.min(z.x2 - z.x1, z.z2 - z.z1) * 0.36); }
      const l = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; l.push({ pos: [cx + Math.sin(a) * r, cfg.espectador.altura + Math.sin(a * 2) * 0.25, cz + Math.cos(a) * r], mira: [cx + Math.sin(a + 2.4) * r * 0.25, 1.1, cz + Math.cos(a + 2.4) * r * 0.25] }); } return api.ruta(l);
    }
    const api = {
      /** Define el recorrido: [{ pos:[x,y,z], mira:[x,y,z] }, …] (mínimo 2). Se recorre en ciclo. */
      ruta(puntos, { segundosPorTramo = cfg.espectador.segundosPorTramo } = {}) { cPos = new THREE.CatmullRomCurve3(puntos.map((k) => new THREE.Vector3(...k.pos)), true, 'centripetal'); cMira = new THREE.CatmullRomCurve3(puntos.map((k) => new THREE.Vector3(...k.mira)), true, 'centripetal'); dur = puntos.length * segundosPorTramo; return api; },
      get camara() { return camEsp; },
      _tick() { if (!cPos) auto(); const k = ((tiempo - t0) / dur) % 1; cPos.getPoint(k, p); cMira.getPoint(k, q); camEsp.position.copy(p); camEsp.lookAt(q); },
      _reiniciar() { cPos = null; },
    };
    return api;
  })();

  /* ================================================================ */
  /*  Sesión con temporizador                                          */
  /* ================================================================ */
  const sesion = app.sesion = (() => {
    let activa = false, restante = 0, total = 0, avisado = false, puntos = 0, t0 = 0, pausa = false, ultimoSeg = -1;
    const api = {
      get activa() { return activa; }, get restante() { return restante; }, get transcurrido() { return activa ? (performance.now() - t0) / 1000 : 0; },
      get puntos() { return puntos; },
      /** Suma (o resta) puntos y actualiza el HUD. */
      sumar(n) { puntos = Math.max(0, puntos + n); hud.set({ puntos }); app.emit('puntos', { puntos, delta: n }); return puntos; },
      fijarPuntos(n) { puntos = n; hud.set({ puntos }); },
      pausar(b = true) { pausa = !!b; },
      /** Inicia la sesión. opciones: { duracion (s; 0 = sin límite), conPuntos=false } */
      iniciar({ duracion = cfg.sesion.duracion, conPuntos = false } = {}) { activa = true; total = restante = duracion || 0; avisado = false; puntos = 0; t0 = performance.now(); pausa = false; ultimoSeg = -1; hud.set({ tiempo: total ? total : null, puntos: conPuntos ? 0 : null, texto: '', progreso: null }); hud.mostrar(true); actividad(); app.emit('sesion:inicio', { duracion: total }); },
      /** Termina la sesión. motivo: 'tiempo' | 'completado' | 'reinicio' | 'inactividad' | 'salida' */
      terminar(motivo = 'completado') { if (!activa) return null; activa = false; hud.mostrar(false); const r = { motivo, puntos, duracion: Math.round((performance.now() - t0) / 1000), modo: enXR ? 'vr' : 'pantalla' }; app.emit('sesion:fin', r); return r; },
      _tick(dt) {
        if (!activa || pausa || !total) return; restante = Math.max(0, restante - dt); hud.set({ tiempo: restante }); const s = Math.ceil(restante);
        if (!avisado && cfg.sesion.aviso && restante <= cfg.sesion.aviso && total > cfg.sesion.aviso) { avisado = true; audio.play('aviso'); app.haptic('ambas', 0.6, 120); ui.toast(cfg.textos.avisoTiempo.replace('{s}', Math.ceil(restante)), { ms: 3200 }); app.emit('sesion:aviso', { restante }); }
        if (s !== ultimoSeg) { ultimoSeg = s; if (s <= 5 && s > 0) audio.play('tic'); }
        if (restante <= 0) { audio.play('fin'); ui.toast(cfg.textos.finTiempo, { ms: 1800 }); api.terminar('tiempo'); }
      },
    };
    return api;
  })();

  /* ================================================================ */
  /*  Estadísticas de rendimiento                                      */
  /* ================================================================ */
  const est = { fps: 0, ms: 0, drawCalls: 0, triangulos: 0, geometrias: 0, texturas: 0, _n: 0, _t: 0, dom: null };
  /** app.stats() → { fps, ms, drawCalls, triangulos, geometrias, texturas }.  app.stats(true|false) muestra/oculta el panel. */
  app.stats = (ver) => { if (ver === true && !est.dom) { est.dom = el('div', { class: 's360vr-stats' }); capa.appendChild(est.dom); } else if (ver === false && est.dom) { est.dom.remove(); est.dom = null; } return { fps: est.fps, ms: est.ms, drawCalls: est.drawCalls, triangulos: est.triangulos, geometrias: est.geometrias, texturas: est.texturas }; };

  /* ================================================================ */
  /*  Bucle principal                                                  */
  /* ================================================================ */
  function ajustar() {
    if (renderer.xr.isPresenting) return; const w = Math.max(1, cont === document.body ? window.innerWidth : cont.clientWidth), h = Math.max(1, cont === document.body ? window.innerHeight : cont.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.pantalla.pixelRatioMax)); renderer.setSize(w, h, false); lienzo.style.width = w + 'px'; lienzo.style.height = h + 'px';
    const fovV = w < h ? Math.min(82, cfg.pantalla.fov * 1.22) : cfg.pantalla.fov; if (!enXR) { camera.fov = fovV; } camera.aspect = camEsp.aspect = w / h; camera.updateProjectionMatrix(); camEsp.fov = w < h ? 66 : 50; camEsp.updateProjectionMatrix();
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(ajustar) : null; if (ro) ro.observe(cont === document.body ? document.documentElement : cont); window.addEventListener('resize', ajustar); ajustar();
  let tPrev = 0;
  function cuadro(ms) {
    if (destruido) return; const ahora = ms / 1000, dtReal = tPrev ? Math.max(0.0001, ahora - tPrev) : 0.016, dt = Math.min(0.1, dtReal); tPrev = ahora; tiempo += dt;
    tweens.forEach((tw) => { tw.t += dt; const k = Math.min(1, tw.t / tw.dur); try { tw.onUpdate && tw.onUpdate(tw.f(k)); } catch (e) { console.error(e); } if (k >= 1) { tweens.delete(tw); try { tw.onDone && tw.onDone(); } catch (e) { console.error(e); } } });
    if (enXR) tickVR(dt); else if (modo === 'pantalla') moverTeclado(dt); else esp._tick();
    sesion._tick(dt);
    actualizables.forEach((fn) => { try { fn(dt, tiempo); } catch (e) { console.error('[s360vr] onUpdate', e); } });
    const cam = camActiva(); cam.updateMatrixWorld(true); cam.getWorldPosition(_v1);
    // Con lentes los letreros miran hacia la cabeza (sin inclinarse con ella); en pantalla se alinean al plano de la imagen.
    if (!enXR) { cam.getWorldQuaternion(_qc); _eu.setFromQuaternion(_qc, 'YXZ'); _qy.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, _eu.y); }
    billboards.forEach((b) => {
      if (!visible(b.obj)) return;
      if (enXR) { b.obj.getWorldPosition(_v2); if (b.soloY) _v3.set(_v1.x, _v2.y, _v1.z); else _v3.copy(_v1); if (_v3.distanceToSquared(_v2) < 1e-6) return; _m1.lookAt(_v3, _v2, THREE.Object3D.DEFAULT_UP); _q1.setFromRotationMatrix(_m1); } else _q1.copy(b.soloY ? _qy : _qc);
      if (b.obj.parent && b.obj.parent !== scene) { b.obj.parent.getWorldQuaternion(_qp); _q1.premultiply(_qp.invert()); } b.obj.quaternion.copy(_q1);
    });
    hud._tick(dt); toastXR.tick(dt); audio._oyente();
    renderer.render(scene, enXR ? camera : cam);
    est._n++; est._t += dtReal; if (est._t >= 0.5) { est.fps = Math.round(est._n / est._t); est.ms = +(est._t / est._n * 1000).toFixed(1); est._n = 0; est._t = 0; const i = renderer.info; est.drawCalls = i.render.calls; est.triangulos = i.render.triangles; est.geometrias = i.memory.geometries; est.texturas = i.memory.textures; if (est.dom) est.dom.textContent = `${est.fps} fps · ${est.ms} ms · ${est.drawCalls} draw calls · ${fmtNum(est.triangulos)} triángulos`; }
  }
  const _qp = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _qy = new THREE.Quaternion(), _eu = new THREE.Euler();
  renderer.setAnimationLoop(cuadro);

  /* ---- reinicio para el personal: mantener presionada 3 s la esquina superior izquierda ---- */
  const esquina = el('div', { class: 's360vr-esquina', 'aria-hidden': 'true' }); cont.appendChild(esquina); let tEsq = null;
  esquina.addEventListener('pointerdown', () => { tEsq = setTimeout(() => app.emit('reiniciar', { origen: 'esquina' }), 3000); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => esquina.addEventListener(e, () => clearTimeout(tEsq)));

  /** Libera todo (renderer, eventos, audio). */
  app.destruir = () => { destruido = true; renderer.setAnimationLoop(null); app.salirVR(); audio._cerrar(); if (ro) ro.disconnect(); window.removeEventListener('resize', ajustar); window.removeEventListener('keydown', alTecla); window.removeEventListener('keyup', alTecla); window.removeEventListener('blur', alDesenfocar); clearTimeout(tR); clearTimeout(tEsq); lienzo.remove(); capa.remove(); esquina.remove(); renderer.dispose(); };
  app.datos = crearDatos(cfg);
  ui.hud = hud;
  /** Regresa todo a su estado inicial: objetos agarrables a su lugar y usuario al punto de inicio. */
  app.restablecer = () => { registros.forEach((e) => { if (!e.agarre) return; if (e.mano != null) soltar(e, e.mano, true); if (e.tw) { e.tw.cancelar(); e.tw = null; } (e.padre0 || scene).attach(e.obj); e.obj.position.copy(e.pos0); e.obj.quaternion.copy(e.quat0); }); app.inicio(app._inicio); app.sombras.actualizar(); app.emit('restablecer'); };
  if (/[?&]stats=1/.test(location.search)) app.stats(true);
  window.S360VR_APP = app;      // referencia para depurar desde la consola
  return app;
}

/* ================================================================== */
/*  Estilos de la interfaz 2D (lobby, HUD, avisos). Se inyectan solos. */
/* ================================================================== */
function inyectarEstilos(cfg) {
  const r = document.documentElement.style, c = cfg.marca.colores;
  r.setProperty('--vr-p', c.primario); r.setProperty('--vr-a', c.acento); r.setProperty('--vr-f', c.fondo);
  if (document.getElementById('s360vr-css')) return;
  const css = `
:root{--vr-p:#4f7dff;--vr-a:#c9a45a;--vr-f:#060b18;--vr-card:color-mix(in srgb,var(--vr-f) 86%,var(--vr-p) 14%);--vr-line:color-mix(in srgb,var(--vr-f) 68%,var(--vr-p) 32%);--vr-p2:color-mix(in srgb,var(--vr-p) 62%,#fff 38%);--vr-fg:#eef2fc;--vr-mut:#a3afcf}
html.s360vr-raiz,html.s360vr-raiz body{margin:0;height:100%;overflow:hidden;background:var(--vr-f);overscroll-behavior:none;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.s360vr-lienzo{display:block;position:absolute;inset:0;width:100%;height:100%;touch-action:none;outline:none}
.s360vr-capa{position:absolute;inset:0;pointer-events:none;font-family:Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--vr-fg);overflow:hidden;z-index:5}
.s360vr-capa *{box-sizing:border-box}
.s360vr-capa::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(125% 95% at 50% 46%,transparent 56%,rgba(4,8,18,.30) 100%)}
.s360vr-esquina{position:absolute;left:0;top:0;width:72px;height:72px;z-index:40;touch-action:none}
.s360vr-esquina--der{left:auto;right:0}
.s360vr-hud{position:absolute;left:50%;top:max(14px,env(safe-area-inset-top));transform:translate(-50%,-140%);display:flex;align-items:center;gap:clamp(12px,2.4vw,28px);padding:10px clamp(16px,2.4vw,26px);min-height:60px;max-width:calc(100% - 24px);background:color-mix(in srgb,var(--vr-card) 88%,transparent);border:1px solid var(--vr-line);border-radius:999px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s;opacity:0;white-space:nowrap}
.s360vr-hud.is-on{transform:translate(-50%,0);opacity:1}
.s360vr-hud__marca{font-weight:800;letter-spacing:.04em;font-size:clamp(13px,1.5vw,17px)}
.s360vr-hud__txt{color:var(--vr-mut);font-weight:600;font-size:clamp(13px,1.5vw,17px);overflow:hidden;text-overflow:ellipsis;max-width:38vw}
.s360vr-hud__txt:empty,.s360vr-hud__t:empty,.s360vr-hud__p:empty{display:none}
.s360vr-hud__t{font-weight:700;font-variant-numeric:tabular-nums;font-size:clamp(20px,2.6vw,30px);padding-left:clamp(12px,2.4vw,28px);border-left:1px solid var(--vr-line)}
.s360vr-hud__t.is-poco{color:#ffb020}
.s360vr-hud__p{font-weight:800;font-variant-numeric:tabular-nums;font-size:clamp(20px,2.6vw,30px);padding-left:clamp(12px,2.4vw,28px);border-left:1px solid var(--vr-line)}
.s360vr-hud__p small{font-size:.5em;font-weight:600;color:var(--vr-mut);margin-left:.35em}
.s360vr-toast{position:absolute;left:50%;bottom:max(28px,env(safe-area-inset-bottom));transform:translate(-50%,30px);opacity:0;padding:16px 26px;border-radius:18px;background:color-mix(in srgb,var(--vr-card) 94%,transparent);border:1px solid var(--vr-line);font-weight:600;font-size:clamp(16px,2vw,21px);max-width:min(92%,640px);text-align:center;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .3s;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.s360vr-toast.is-on{transform:translate(-50%,0);opacity:1}
.s360vr-toast--ok{border-color:#39d98a}.s360vr-toast--mal{border-color:#ff6b61}
.s360vr-stats{position:absolute;left:10px;bottom:10px;padding:6px 10px;border-radius:8px;background:rgba(0,0,0,.6);font:600 12px/1.2 ui-monospace,Menlo,Consolas,monospace;color:#9fe8b8}
.s360vr-ayuda{position:absolute;left:50%;bottom:max(22px,env(safe-area-inset-bottom));transform:translateX(-50%);padding:12px 22px;border-radius:999px;background:color-mix(in srgb,var(--vr-card) 86%,transparent);border:1px solid var(--vr-line);color:var(--vr-mut);font-weight:600;font-size:clamp(13px,1.6vw,17px);text-align:center;max-width:calc(100% - 24px);opacity:0;transition:opacity .5s;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.s360vr-ayuda.is-on{opacity:1}
.s360vr-salir{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));pointer-events:auto;min-height:60px;min-width:60px;padding:0 22px;border-radius:999px;border:1px solid var(--vr-line);background:color-mix(in srgb,var(--vr-card) 88%,transparent);color:var(--vr-fg);font-weight:700;font-size:16px;line-height:1;font-family:inherit;cursor:pointer;display:none;align-items:center;gap:10px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.s360vr-salir.is-on{display:inline-flex}
.s360vr-salir:active{transform:scale(.96)}
.s360vr-ov{position:absolute;inset:0;z-index:20;display:flex;font-family:Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--vr-fg);opacity:0;transition:opacity .45s ease;pointer-events:none}
.s360vr-ov *{box-sizing:border-box}
.s360vr-ov.is-on{opacity:1;pointer-events:auto}
.s360vr-ov__velo{position:absolute;inset:0;background:linear-gradient(90deg,color-mix(in srgb,var(--vr-f) 92%,transparent) 0%,color-mix(in srgb,var(--vr-f) 72%,transparent) 38%,color-mix(in srgb,var(--vr-f) 8%,transparent) 78%),linear-gradient(0deg,color-mix(in srgb,var(--vr-f) 70%,transparent),transparent 34%);transition:opacity .6s}
.s360vr-ov--centro{align-items:center;justify-content:center;padding:20px}
.s360vr-ov--centro .s360vr-ov__velo{background:color-mix(in srgb,var(--vr-f) 78%,transparent);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.s360vr-card{position:relative;margin:auto auto auto clamp(20px,5vw,96px);width:min(600px,calc(100% - 40px));max-height:calc(100% - 40px);display:flex;flex-direction:column;gap:clamp(12px,1.9vh,22px);padding:clamp(22px,3.2vh,40px) clamp(22px,2.6vw,40px);background:color-mix(in srgb,var(--vr-card) 90%,transparent);border:1px solid var(--vr-line);border-radius:28px;box-shadow:0 30px 80px rgba(0,0,0,.45);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);transition:transform .55s cubic-bezier(.2,.8,.2,1),opacity .45s}
.s360vr-ov--centro .s360vr-card{margin:auto}
.s360vr-card__top{display:flex;align-items:center;justify-content:space-between;gap:14px}
.s360vr-marca{display:inline-flex;align-items:center;gap:12px;font-weight:800;letter-spacing:.06em;font-size:clamp(17px,2vh,22px)}
.s360vr-marca i{width:.78em;height:.78em;background:var(--vr-p);transform:rotate(45deg);border-radius:2px;display:block}
.s360vr-marca img{height:clamp(30px,4.4vh,46px);width:auto;display:block}
.s360vr-chip{font-weight:700;font-size:clamp(12px,1.5vh,14px);letter-spacing:.1em;text-transform:uppercase;color:var(--vr-p2);padding:8px 14px;border:1px solid var(--vr-line);border-radius:999px;white-space:nowrap}
.s360vr-h1{margin:0;font-weight:800;line-height:1.08;letter-spacing:-.015em;font-size:clamp(26px,4.3vh,46px);text-wrap:balance}
.s360vr-p{margin:0;color:var(--vr-mut);font-size:clamp(15px,2vh,19px);line-height:1.42}
.s360vr-pasos{list-style:none;margin:0;padding:0;display:grid;gap:clamp(8px,1.2vh,14px)}
.s360vr-pasos li{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:center;padding:clamp(8px,1.2vh,14px) 16px;border:1px solid var(--vr-line);border-radius:18px;background:color-mix(in srgb,var(--vr-f) 55%,transparent)}
.s360vr-pasos svg{width:clamp(40px,5.6vh,56px);height:clamp(40px,5.6vh,56px);color:var(--vr-p2);flex:none}
.s360vr-pasos b{display:block;font-size:clamp(15px,1.95vh,18px);font-weight:700}
.s360vr-pasos span{display:block;color:var(--vr-mut);font-size:clamp(13px,1.7vh,16px);line-height:1.35;margin-top:2px}
.s360vr-nota{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:start;color:var(--vr-mut);font-size:clamp(12.5px,1.6vh,15px);line-height:1.4}
.s360vr-nota svg{width:22px;height:22px;color:var(--vr-a);margin-top:1px}
.s360vr-btns{display:grid;gap:12px}
.s360vr-btn{appearance:none;border:0;min-height:64px;padding:0 26px;border-radius:18px;background:var(--vr-p);color:#fff;font-weight:700;font-size:clamp(17px,2.1vh,20px);line-height:1.1;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:12px;transition:transform .15s,filter .2s,background .2s;box-shadow:0 10px 30px color-mix(in srgb,var(--vr-p) 35%,transparent);touch-action:manipulation}
.s360vr-btn svg{width:26px;height:26px;flex:none}
.s360vr-btn:hover{filter:brightness(1.08)}.s360vr-btn:active{transform:scale(.97)}
.s360vr-btn:focus-visible,.s360vr-salir:focus-visible,.s360vr-campo input:focus-visible,.s360vr-check input:focus-visible,.s360vr-link:focus-visible,.s360vr-tecla:focus-visible{outline:3px solid var(--vr-p2);outline-offset:3px}
.s360vr-btn--sec{background:transparent;color:var(--vr-fg);border:1.5px solid var(--vr-line);box-shadow:none}
.s360vr-btn--peligro{background:#b3261e;box-shadow:none}
.s360vr-btn[disabled]{opacity:.45;cursor:not-allowed;filter:none;box-shadow:none}
.s360vr-link{appearance:none;background:none;border:0;color:var(--vr-p2);font-weight:600;font-size:inherit;font-family:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:0}
.s360vr-check .s360vr-link{padding:14px 0;margin:-14px 0}
.s360vr-link--centro{min-height:48px;align-self:center;font-size:clamp(15px,1.9vh,17px)}
.s360vr-form{display:grid;gap:clamp(8px,1.2vh,14px)}
.s360vr-campo{display:grid;gap:5px}
.s360vr-campo label{font-size:clamp(12.5px,1.6vh,14.5px);font-weight:600;color:var(--vr-mut)}
.s360vr-campo input{width:100%;min-height:clamp(48px,6.6vh,58px);padding:0 16px;border-radius:14px;border:1.5px solid var(--vr-line);background:color-mix(in srgb,var(--vr-f) 70%,transparent);color:var(--vr-fg);font-weight:600;font-size:clamp(16px,2vh,18px);line-height:1;font-family:inherit;-webkit-user-select:text;user-select:text}
.s360vr-campo input::placeholder{color:color-mix(in srgb,var(--vr-mut) 55%,transparent);font-weight:500}
.s360vr-campo.is-mal input{border-color:#ff6b61}
.s360vr-campo em{font-style:normal;color:#ff8a82;font-size:13px;min-height:0}
.s360vr-check{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;font-size:clamp(13.5px,1.75vh,15.5px);color:var(--vr-mut);line-height:1.35}
.s360vr-check input{appearance:none;width:30px;height:30px;border-radius:9px;border:1.5px solid var(--vr-line);background:color-mix(in srgb,var(--vr-f) 70%,transparent);cursor:pointer;display:grid;place-items:center;margin:0}
.s360vr-check input:checked{background:var(--vr-p);border-color:var(--vr-p)}
.s360vr-check input:checked::after{content:"";width:8px;height:15px;border:solid #fff;border-width:0 3px 3px 0;transform:rotate(45deg) translate(-1px,-2px)}
.s360vr-check.is-mal input{border-color:#ff6b61}
.s360vr-pie{position:absolute;right:20px;bottom:14px;font:500 12.5px/1 Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:color-mix(in srgb,var(--vr-mut) 80%,transparent);letter-spacing:.02em;pointer-events:none;z-index:21}
.s360vr-atr{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:clamp(14px,2.4vh,26px);padding:0 24px clamp(64px,11vh,130px);text-align:center;background:none;border:0;color:inherit;font-family:inherit;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .6s}
.s360vr-atr .s360vr-h1{font-size:clamp(30px,6vh,68px);max-width:18ch;text-shadow:0 4px 30px rgba(0,0,0,.55)}
.s360vr-atr__cta{display:inline-flex;align-items:center;gap:14px;min-height:68px;padding:0 34px;border-radius:999px;background:var(--vr-p);color:#fff;font-weight:700;font-size:clamp(18px,2.4vh,24px);box-shadow:0 0 0 0 color-mix(in srgb,var(--vr-p) 60%,transparent);animation:s360vr-pulso 2.2s infinite}
.s360vr-atr__cta svg{width:28px;height:28px}
@keyframes s360vr-pulso{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--vr-p) 55%,transparent)}70%{box-shadow:0 0 0 26px transparent}100%{box-shadow:0 0 0 0 transparent}}
.s360vr-ov.is-atr .s360vr-card{transform:translateX(-40px);opacity:0;pointer-events:none}
.s360vr-ov.is-atr .s360vr-atr{opacity:1;pointer-events:auto}
.s360vr-ov.is-atr .s360vr-ov__velo{opacity:.55}
.s360vr-puntos{font-weight:800;font-size:clamp(54px,10vh,110px);line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.s360vr-puntos small{font-size:.26em;font-weight:600;color:var(--vr-mut);margin-left:.4em;letter-spacing:0}
.s360vr-lb{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.s360vr-lb li{display:grid;grid-template-columns:38px 1fr auto;gap:12px;align-items:center;padding:10px 16px;border-radius:14px;border:1px solid var(--vr-line);background:color-mix(in srgb,var(--vr-f) 55%,transparent);font-size:clamp(15px,2vh,18px);font-weight:600}
.s360vr-lb li b{font-variant-numeric:tabular-nums}
.s360vr-lb li i{font-style:normal;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--vr-p) 22%,transparent);font-weight:800;font-size:15px}
.s360vr-lb li:first-child i{background:var(--vr-a);color:#1a1404}
.s360vr-lb li.is-yo{border-color:var(--vr-p);background:color-mix(in srgb,var(--vr-p) 16%,transparent)}
.s360vr-cuenta{color:var(--vr-mut);font-size:15px;text-align:center}
.s360vr-kpis{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.s360vr-kpis div{padding:12px 16px;border:1px solid var(--vr-line);border-radius:14px;background:color-mix(in srgb,var(--vr-f) 55%,transparent)}
.s360vr-kpis b{display:block;font-size:26px;font-weight:800;font-variant-numeric:tabular-nums}.s360vr-kpis span{color:var(--vr-mut);font-size:13.5px}
.s360vr-pin{display:flex;justify-content:center;gap:14px;margin:4px 0}
.s360vr-pin i{width:18px;height:18px;border-radius:50%;border:2px solid var(--vr-line)}.s360vr-pin i.is-on{background:var(--vr-p);border-color:var(--vr-p)}
.s360vr-teclado{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.s360vr-tecla{appearance:none;min-height:64px;border-radius:16px;border:1.5px solid var(--vr-line);background:color-mix(in srgb,var(--vr-f) 55%,transparent);color:var(--vr-fg);font-weight:700;font-size:24px;line-height:1;font-family:inherit;cursor:pointer}
.s360vr-tecla:active{background:var(--vr-p)}
.s360vr-card--angosta{width:min(440px,calc(100% - 40px))}
.s360vr-card--scroll{overflow:auto;touch-action:pan-y}
.s360vr-aviso-txt{color:var(--vr-mut);font-size:15.5px;line-height:1.5;overflow:auto;touch-action:pan-y;max-height:46vh;white-space:pre-line;-webkit-user-select:text;user-select:text}
@media (max-width:820px),(orientation:portrait){
  .s360vr-ov__velo{background:linear-gradient(0deg,color-mix(in srgb,var(--vr-f) 94%,transparent) 0%,color-mix(in srgb,var(--vr-f) 78%,transparent) 55%,color-mix(in srgb,var(--vr-f) 20%,transparent) 100%)}
  .s360vr-card{margin:auto auto clamp(34px,4.5vh,70px);width:min(640px,calc(100% - 24px));max-height:calc(100% - 60px);border-radius:24px}
  .s360vr-ov.is-atr .s360vr-card{transform:translateY(40px)}
  .s360vr-pie{right:0;left:0;text-align:center;bottom:10px}
  .s360vr-card{overflow:auto;touch-action:pan-y;scrollbar-width:none}
  .s360vr-hud__marca{display:none}
  .s360vr-toast,.s360vr-ayuda{bottom:max(92px,calc(env(safe-area-inset-bottom) + 84px))}
}
@media (max-width:480px){.s360vr-ayuda{border-radius:18px;width:calc(100% - 28px);padding:10px 16px;line-height:1.35}.s360vr-card{gap:10px;padding-top:18px;padding-bottom:18px}.s360vr-pasos svg{width:34px;height:34px}.s360vr-pasos li span{display:none}.s360vr-pasos li{padding-top:8px;padding-bottom:8px}}
@media (max-height:700px){.s360vr-pasos li{padding:6px 12px}.s360vr-card{gap:10px;padding:18px 22px}.s360vr-btn{min-height:64px}}
html.s360vr-en-vr .s360vr-ov,html.s360vr-en-vr .s360vr-hud,html.s360vr-en-vr .s360vr-salir,html.s360vr-en-vr .s360vr-ayuda{visibility:hidden}
.s360vr-puntos{white-space:nowrap;max-width:100%}
.s360vr-tk{position:absolute;left:0;right:0;bottom:0;z-index:30;padding:10px max(10px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));background:color-mix(in srgb,var(--vr-f) 92%,var(--vr-p) 8%);border-top:1px solid var(--vr-line);font-family:Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;transform:translateY(105%);visibility:hidden;transition:transform .3s cubic-bezier(.2,.8,.2,1),visibility 0s linear .3s;touch-action:manipulation;box-shadow:0 -20px 60px rgba(0,0,0,.45);-webkit-user-select:none;user-select:none}
.s360vr-tk *{box-sizing:border-box}
.s360vr-tk.is-on{transform:none;visibility:visible;transition:transform .3s cubic-bezier(.2,.8,.2,1),visibility 0s}
.s360vr-tk__in{max-width:1120px;margin:0 auto;display:grid;gap:8px}
.s360vr-tk__f{display:flex;gap:8px;justify-content:center}
.s360vr-tk button{appearance:none;flex:1 1 0;min-width:0;height:clamp(52px,6.2vmin,78px);padding:0;border-radius:12px;border:1px solid var(--vr-line);background:color-mix(in srgb,var(--vr-card) 82%,#fff 7%);color:var(--vr-fg);font-weight:600;font-size:clamp(19px,2.6vmin,29px);line-height:1;font-family:inherit;cursor:pointer;touch-action:manipulation}
.s360vr-tk button:active,.s360vr-tk button.is-on{background:var(--vr-p);border-color:var(--vr-p);color:#fff}
.s360vr-tk button[data-k=esp]{flex:4.2;font-size:clamp(13px,1.7vmin,17px);color:var(--vr-mut)}
.s360vr-tk button[data-a]{flex:1.7;font-size:clamp(14px,1.9vmin,20px);font-weight:700}
.s360vr-tk button[data-k=sig]{flex:2.4;background:var(--vr-p);border-color:var(--vr-p);color:#fff}
html.s360vr-tk-on .s360vr-ov .s360vr-card{max-height:calc(100% - var(--vr-tk-h,0px) - 26px);margin-top:auto;margin-bottom:calc(var(--vr-tk-h,0px) + 14px);overflow:auto;touch-action:pan-y;scrollbar-width:none}
html.s360vr-tk-on .s360vr-pie{display:none}
html.s360vr-en-vr .s360vr-tk{visibility:hidden}
@media (orientation:portrait) and (min-width:900px) and (min-height:1400px){.s360vr-card,.s360vr-hud,.s360vr-salir,.s360vr-toast,.s360vr-ayuda,.s360vr-atr,.s360vr-pie{zoom:1.5}html.s360vr-tk-on .s360vr-ov .s360vr-card{max-height:calc(100% - var(--vr-tk-h,0px)/1.5 - 20px);margin-bottom:calc(var(--vr-tk-h,0px)/1.5 + 10px)}}
@media (prefers-reduced-motion:reduce){.s360vr-atr__cta{animation:none}.s360vr-card,.s360vr-ov,.s360vr-hud,.s360vr-toast{transition-duration:.01s}}
`;
  document.head.appendChild(el('style', { id: 's360vr-css', text: css }));
  document.documentElement.classList.add('s360vr-raiz');
}

const SVG = {
  lentes: '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 22c0-3.3 2.7-6 6-6h26c3.3 0 6 2.700 6 6v10c0 3.300-2.700 6-6 6h-6.500c-1.400 0-2.700-.700-3.500-1.900l-1.300-2c-.800-1.200-2.600-1.200-3.400 0l-1.300 2c-.800 1.200-2.100 1.900-3.500 1.900H15c-3.300 0-6-2.700-6-6V22Z"/><path d="M9 25H5.500M47 25h3.500M17 16c2-4.500 6-7 11-7s9 2.500 11 7"/><circle cx="19" cy="26.500" r="3.200"/><circle cx="37" cy="26.500" r="3.200"/></svg>',
  control: '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="19" r="12"/><circle cx="24" cy="19" r="4.200"/><path d="M30.500 29.200 37 44.500c1 2.400-.100 5.100-2.500 6.100s-5.100-.100-6.100-2.500L22 32"/><path d="M40 12c2.500 1.200 4.300 3.300 5 6M43 6.500c3.800 1.800 6.600 5.100 7.600 9.300" stroke-width="2"/></svg>',
  area: '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="28" cy="40" rx="21" ry="8.500" stroke-dasharray="4.500 5"/><circle cx="28" cy="13" r="5"/><path d="M28 18v15M28 23l-7 5M28 23l7 5M28 33l-4.500 8M28 33l4.500 8"/></svg>',
  vr: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.500c0-1.700 1.300-3 3-3h16c1.700 0 3 1.300 3 3v7c0 1.700-1.300 3-3 3h-3.800c-.800 0-1.600-.400-2-1.100l-.600-1c-.700-1.200-2.500-1.200-3.200 0l-.600 1c-.400.700-1.200 1.100-2 1.100H6c-1.700 0-3-1.300-3-3v-7Z"/><circle cx="9" cy="13.500" r="1.800"/><circle cx="19" cy="13.500" r="1.800"/></svg>',
  pantalla: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="22" height="14" rx="2.500"/><path d="M10 23.500h8M14 19v4.500"/></svg>',
  escudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4.500 6v5.500c0 4.600 3.100 8.200 7.500 9.500 4.400-1.300 7.500-4.900 7.500-9.500V6L12 3Z"/><path d="m8.700 12.200 2.300 2.300 4.300-4.600"/></svg>',
  toque: '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 13V6.500a2 2 0 1 1 4 0V12l5.300 1.100c1.300.300 2.200 1.500 2 2.800l-.800 5.600c-.200 1.400-1.400 2.500-2.900 2.500h-5.800c-1 0-1.900-.500-2.500-1.300L6 17.500c-.600-.900-.300-2.100.600-2.600.800-.500 1.800-.300 2.400.300L11 17"/><path d="M7.500 8.500a5.500 5.500 0 0 1 11 0" opacity=".6"/></svg>',
  salir: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
function marcaDOM(cfg) { const m = cfg.marca; return m.logo ? el('span', { class: 's360vr-marca' }, el('img', { src: m.logo, alt: m.nombre })) : el('span', { class: 's360vr-marca' }, [m.simbolo === false ? null : el('i'), m.nombre]); }
function capaOv(cont, clase = '') { const ov = el('div', { class: 's360vr-ov ' + clase }, el('div', { class: 's360vr-ov__velo' })); cont.appendChild(ov); requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('is-on'))); ov.cerrar = () => new Promise((r) => { ov.classList.remove('is-on'); setTimeout(() => { ov.remove(); r(); }, 460); }); return ov; }
const kitTouch = (cfg) => (window.S360 && window.S360.lead && window.S360.config && window.S360.config.id === cfg.id ? window.S360 : null);

/** Modal con el aviso de privacidad. */
function abrirAviso(cont, cfg) {
  const a = cfg.registro.aviso || {}, ov = capaOv(cont, 's360vr-ov--centro'); ov.style.zIndex = 60;
  const texto = a.texto || `${cfg.marca.nombre} es responsable del tratamiento de los datos personales que proporcionas en este registro (nombre, correo electrónico, empresa y teléfono).\n\nLos usaremos para identificar tu participación en esta experiencia, darte seguimiento comercial y enviarte información de nuestros productos y servicios. No compartimos tus datos con terceros sin tu consentimiento, salvo las excepciones previstas en la ley.\n\nPuedes ejercer tus derechos de acceso, rectificación, cancelación u oposición escribiendo a ${a.contacto || 'nuestro correo de contacto'}.`;
  ov.appendChild(el('div', { class: 's360vr-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': a.titulo || 'Aviso de privacidad' }, [el('h2', { class: 's360vr-h1', style: 'font-size:clamp(22px,3.2vh,30px)', text: a.titulo || 'Aviso de privacidad' }), el('div', { class: 's360vr-aviso-txt', text: texto }), el('button', { type: 'button', class: 's360vr-btn', text: 'Entendido', onclick: () => ov.cerrar() })]));
}

/* Teclado en pantalla del registro: para kioscos táctiles sin teclado físico. En celular se usa el del sistema.
   config.registro.teclado: 'auto' (por defecto: pantallas táctiles con lado corto de 700 px o más), true (siempre) o false (nunca). */
function tecladoEnPantalla(cfg) { const t = cfg.registro ? cfg.registro.teclado : null; if (t === true || t === 'siempre') return true; if (t === false || t === 'nunca') return false; return (navigator.maxTouchPoints || 0) > 0 && Math.min(window.innerWidth, window.innerHeight) >= 700; }
function crearTeclado(cont, entradas, forzado) {
  cont.querySelectorAll('.s360vr-tk').forEach((x) => x.remove());
  const FILAS = [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ñ'], ['may', 'z', 'x', 'c', 'v', 'b', 'n', 'm', 'bor'], ['@', '.', '_', '-', 'esp', '.com', 'sig']];
  const NOMBRE = { may: 'Mayús', bor: 'Borrar', esp: 'espacio', sig: 'Siguiente' }, raizHtml = document.documentElement;
  let activo = null, may = false, tOcultar = null, puntero = forzado ? 'touch' : 'mouse';
  const dentro = el('div', { class: 's360vr-tk__in' }), raiz = el('div', { class: 's360vr-tk', role: 'group', 'aria-label': 'Teclado en pantalla' }, dentro), letras = [];
  FILAS.forEach((f) => dentro.appendChild(el('div', { class: 's360vr-tk__f' }, f.map((k) => { const b = el('button', { type: 'button', tabindex: '-1', 'data-k': k, 'data-a': (NOMBRE[k] && k !== 'esp') || k === '.com' ? '1' : null, 'aria-label': NOMBRE[k] || k, text: NOMBRE[k] || k }); if (k.length === 1 && /[a-zñ]/.test(k)) letras.push(b); return b; }))));
  cont.appendChild(raiz);
  const bMay = raiz.querySelector('[data-k=may]');
  const pintar = () => { letras.forEach((b) => { b.textContent = may ? b.dataset.k.toUpperCase() : b.dataset.k; }); bMay.classList.toggle('is-on', may); const ult = activo && entradas.indexOf(activo) === entradas.length - 1; raiz.querySelector('[data-k=sig]').textContent = ult ? 'Listo' : 'Siguiente'; };
  const autoMay = () => { may = !!activo && activo.type === 'text' && (activo.value === '' || /\s$/.test(activo.value)); };
  const medir = () => { raizHtml.style.setProperty('--vr-tk-h', raiz.offsetHeight + 'px'); };
  function mostrar(inp) { clearTimeout(tOcultar); activo = inp; autoMay(); pintar(); raiz.classList.add('is-on'); raizHtml.classList.add('s360vr-tk-on'); medir(); setTimeout(() => { if (activo === inp && inp.isConnected) { try { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* */ } } }, 80); }
  function ocultar() { activo = null; raiz.classList.remove('is-on'); raizHtml.classList.remove('s360vr-tk-on'); }
  function pulsar(k) {
    const i = activo; if (!i || !i.isConnected) return; const v = i.value; let a = v.length, b = v.length; try { if (i.selectionStart != null) { a = i.selectionStart; b = i.selectionEnd; } } catch (e) { /* los campos de correo no dan la posición del cursor */ }
    const fijar = (txt, pos) => { i.value = txt; try { i.setSelectionRange(pos, pos); } catch (e) { /* */ } }, max = i.maxLength > 0 ? i.maxLength : 120;
    if (k === 'may') { may = !may; pintar(); return; }
    if (k === 'sig') { const n = entradas[entradas.indexOf(i) + 1]; if (n && n.isConnected) n.focus({ preventScroll: true }); else { i.blur(); ocultar(); } return; }
    if (k === 'bor') { if (a !== b) fijar(v.slice(0, a) + v.slice(b), a); else if (a > 0) fijar(v.slice(0, a - 1) + v.slice(a), a - 1); }
    else { const t = k === 'esp' ? ' ' : (may && k.length === 1 ? k.toUpperCase() : k); if (v.length - (b - a) + t.length <= max) fijar(v.slice(0, a) + t + v.slice(b), a + t.length); }
    i.dispatchEvent(new Event('input', { bubbles: true })); autoMay(); pintar();
  }
  raiz.addEventListener('pointerdown', (ev) => { ev.preventDefault(); const b = ev.target.closest && ev.target.closest('button'); if (!b) return; const i = activo; pulsar(b.dataset.k); if (i && activo === i && document.activeElement !== i) i.focus({ preventScroll: true }); });
  raiz.addEventListener('mousedown', (ev) => ev.preventDefault());
  const alPuntero = (ev) => { puntero = forzado ? 'touch' : (ev.pointerType || 'mouse'); };
  cont.addEventListener('pointerdown', alPuntero, true);
  entradas.forEach((inp) => {
    inp.setAttribute('inputmode', 'none');
    inp.addEventListener('pointerdown', (ev) => { if ((forzado || ev.pointerType !== 'mouse') && document.activeElement === inp) mostrar(inp); });
    inp.addEventListener('focus', () => { clearTimeout(tOcultar); if (puntero !== 'mouse' || activo) mostrar(inp); });
    inp.addEventListener('blur', () => { clearTimeout(tOcultar); tOcultar = setTimeout(() => { if (!entradas.includes(document.activeElement)) ocultar(); }, 140); });
  });
  window.addEventListener('resize', medir);
  return { el: raiz, ocultar, destruir() { clearTimeout(tOcultar); ocultar(); cont.removeEventListener('pointerdown', alPuntero, true); window.removeEventListener('resize', medir); raiz.remove(); } };
}
/** Reduce la letra de un elemento de una línea hasta que quepa en su caja (puntajes largos en celular). */
function ajustarTexto(e, min = 30) { if (!e || !e.isConnected) return; e.style.fontSize = ''; let f = parseFloat(getComputedStyle(e).fontSize) || 60, n = 0; while (e.scrollWidth > e.clientWidth + 1 && f > min && n++ < 40) { f *= 0.94; e.style.fontSize = f.toFixed(1) + 'px'; } }

/** Formulario de registro (propio, o el del kit touch si está cargado). → Promise<registro | null> */
export function pedirRegistro({ config, contenedor = document.body, datos = null, dentro = null } = {}) {
  const cfg = config.marca && config.textos ? config : normalizar(config), R = cfg.registro, D = datos || crearDatos(cfg), kit = kitTouch(cfg);
  if (kit && !dentro) return kit.lead.open({ titulo: R.titulo, subtitulo: R.subtitulo });
  return new Promise((resolver) => {
    const campos = (R.campos || []).map((c) => { const inp = el('input', { id: 's360vr-c-' + c.id, name: c.id, type: c.tipo === 'correo' ? 'email' : c.tipo === 'telefono' ? 'tel' : 'text', inputmode: c.tipo === 'correo' ? 'email' : c.tipo === 'telefono' ? 'tel' : 'text', placeholder: c.ejemplo || '', autocomplete: 'off', autocapitalize: c.tipo === 'correo' ? 'off' : 'words', spellcheck: 'false', maxlength: 120 }), err = el('em'), caja = el('div', { class: 's360vr-campo' }, [el('label', { for: inp.id, text: c.etiqueta + (c.requerido ? '' : ' (opcional)') }), inp, err]); inp.addEventListener('input', () => { caja.classList.remove('is-mal'); err.textContent = ''; }); return { c, inp, err, caja }; });
    const chk = el('input', { type: 'checkbox', id: 's360vr-acepta' }), cajaChk = el('label', { class: 's360vr-check', for: 's360vr-acepta' }, [chk, el('span', {}, ['Acepto el ', el('button', { type: 'button', class: 's360vr-link', text: 'aviso de privacidad', onclick: (e) => { e.preventDefault(); abrirAviso(contenedor, cfg); } }), '.'])]);
    chk.addEventListener('change', () => cajaChk.classList.remove('is-mal'));
    const form = el('form', { class: 's360vr-form', novalidate: true }, [...campos.map((x) => x.caja), cajaChk, el('button', { type: 'submit', class: 's360vr-btn', text: R.boton || 'Continuar' }), R.permitirOmitir ? el('button', { type: 'button', class: 's360vr-link s360vr-link--centro', text: R.omitir || 'Ahora no', onclick: () => fin(null) }) : null]);
    let ov = null; const cuerpo = [el('h2', { class: 's360vr-h1', style: 'font-size:clamp(24px,3.6vh,36px)', text: R.titulo }), el('p', { class: 's360vr-p', text: R.subtitulo }), form];
    let tk = null;
    function fin(v) { if (tk) { tk.destruir(); tk = null; } if (ov) ov.cerrar(); resolver(v); }
    form.addEventListener('submit', (e) => {
      e.preventDefault(); let ok = true; const out = {};
      campos.forEach(({ c, inp, err, caja }) => { const v = inp.value.trim(); let m = ''; if (c.requerido && !v) m = 'Este dato es necesario.'; else if (v && c.tipo === 'correo' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) m = 'Revisa el correo: falta algo.'; else if (v && c.tipo === 'telefono' && v.replace(/\D/g, '').length < 10) m = 'Escribe los 10 dígitos.'; err.textContent = m; caja.classList.toggle('is-mal', !!m); if (m && ok) { ok = false; inp.focus(); } out[c.id] = v; });
      if (!chk.checked) { cajaChk.classList.add('is-mal'); ok = false; }
      if (!ok) return; out.acepta = true; fin(D.saveLead(out));
    });
    if (dentro) { dentro.replaceChildren(...cuerpo); } else { ov = capaOv(contenedor, 's360vr-ov--centro'); ov.appendChild(el('div', { class: 's360vr-card s360vr-card--scroll', role: 'dialog', 'aria-modal': 'true' }, cuerpo)); }
    if (tecladoEnPantalla(cfg)) tk = crearTeclado(contenedor, campos.map((x) => x.inp), cfg.registro.teclado === true || cfg.registro.teclado === 'siempre');
  });
}

/* ================================================================== */
/*  Lobby: pantalla de entrada 2D (antes de ponerse los lentes)        */
/* ================================================================== */
/**
 * Muestra la pantalla de entrada. Devuelve { el, cerrar(), atraccion(b) }.
 * @param {{config:object, app?:object, contenedor?:HTMLElement, visitante?:object,
 *          onEntrarVR?:(visitante)=>void, onPantalla?:(visitante)=>void}} o
 * Importante: onEntrarVR se llama dentro del clic del usuario; ahí mismo debe llamarse app.entrarVR().
 */
export function showLobby({ config, app = null, contenedor = null, visitante = null, onEntrarVR, onPantalla } = {}) {
  const cfg = config.marca && config.textos && config.sesion ? config : normalizar(config); inyectarEstilos(cfg);
  const cont = contenedor || (app ? app.contenedor : document.body), T = cfg.textos, datos = app ? app.datos : crearDatos(cfg);
  const ov = capaOv(cont), cuerpo = el('div', { style: 'display:contents' });
  const tarjeta = el('div', { class: 's360vr-card', role: 'dialog', 'aria-label': T.titulo }, [el('div', { class: 's360vr-card__top' }, [marcaDOM(cfg), el('span', { class: 's360vr-chip', text: T.etiqueta })]), cuerpo]);
  const atr = el('button', { type: 'button', class: 's360vr-atr', 'aria-label': T.comenzar }, [el('span', { class: 's360vr-h1', text: T.titulo }), el('span', { class: 's360vr-atr__cta', html: SVG.toque + `<span>${esc(T.comenzar)}</span>` })]);
  ov.append(tarjeta, atr); if (cfg.pie) ov.appendChild(el('div', { class: 's360vr-pie', text: cfg.pie }));
  let vis = visitante, tAtr = null, cerrado = false, enForm = false;
  const MARGEN_LISTO = 45, MARGEN_FORM = 30;   // segundos mínimos antes de volver a atracción: recién registrado (falta un toque) y con el formulario abierto
  const despertar = () => { ov.classList.remove('is-atr'); clearTimeout(tAtr); if (cfg.pantalla.atraccion > 0 && !cerrado) tAtr = setTimeout(() => { const ocupado = enForm && [...tarjeta.querySelectorAll('input')].some((i) => i.value || i === document.activeElement); if (ocupado || cont.querySelector('.s360vr-ov--centro')) { despertar(); return; } ov.classList.add('is-atr'); /* quien se registró (o dijo «ahora no») y se fue no le deja su lugar al siguiente */ if (enForm || api.listo || vis !== visitante) { vis = visitante; api.listo = null; pasoBienvenida(); } }, Math.max(cfg.pantalla.atraccion, api.listo ? MARGEN_LISTO : enForm ? MARGEN_FORM : 0) * 1000); };
  ['pointerdown', 'keydown', 'input'].forEach((e) => ov.addEventListener(e, () => { if (app) app.audio.desbloquear(); despertar(); }, true));
  atr.addEventListener('click', despertar);

  function pasoBienvenida() {
    enForm = false;
    const bVR = el('button', { type: 'button', class: 's360vr-btn', html: SVG.vr + `<span>${esc(T.entrarVR)}</span>` }), bPan = el('button', { type: 'button', class: 's360vr-btn s360vr-btn--sec', html: SVG.pantalla + `<span>${esc(T.verPantalla)}</span>` });
    const nota = el('p', { class: 's360vr-p', style: 'font-size:clamp(13px,1.7vh,15px);display:none', text: T.sinVR });
    const elegir = (cual) => async (ev) => {
      if (cfg.registro.momento === 'antes' && !vis && !elegir.omitido) { pasoRegistro(cual); return; }
      if (cual === 'vr') { if (onEntrarVR) onEntrarVR(vis, ev); } else if (onPantalla) onPantalla(vis, ev);
    };
    bVR.addEventListener('click', elegir('vr')); bPan.addEventListener('click', elegir('pantalla'));
    cuerpo.replaceChildren(
      el('h1', { class: 's360vr-h1', text: T.titulo }), el('p', { class: 's360vr-p', text: T.subtitulo }),
      el('ol', { class: 's360vr-pasos' }, (T.pasos || []).map((p) => el('li', { html: (SVG[p.icono] || SVG.lentes) + `<div><b>${esc(p.titulo)}</b><span>${esc(p.texto)}</span></div>` }))),
      el('div', { class: 's360vr-nota', html: SVG.escudo + `<span>${esc(T.higiene)}</span>` }),
      el('div', { class: 's360vr-btns' }, [bVR, bPan]), nota);
    const disp = app ? app.vrDisponible() : (navigator.xr ? navigator.xr.isSessionSupported('immersive-vr').catch(() => false) : Promise.resolve(false));
    disp.then((ok) => { if (ok) return; bVR.disabled = true; bVR.classList.add('s360vr-btn--sec'); bPan.classList.remove('s360vr-btn--sec'); bPan.parentNode.insertBefore(bPan, bVR); nota.style.display = ''; });
    pasoBienvenida.elegir = elegir;
  }
  function pasoRegistro(cual) {
    enForm = true; const kit = kitTouch(cfg);
    const seguir = (reg) => { enForm = false; if (reg) vis = reg; pasoBienvenida(); pasoBienvenida.elegir.omitido = true; if (reg || cfg.registro.permitirOmitir) { /* el navegador exige un gesto para entrar a VR: se pide un toque más */ api.listo = cual; resaltar(cual); } despertar(); };
    if (kit) kit.lead.open({ titulo: cfg.registro.titulo, subtitulo: cfg.registro.subtitulo }).then(seguir); else pedirRegistro({ config: cfg, contenedor: cont, datos, dentro: cuerpo }).then(seguir);
  }
  function resaltar(cual) { const b = cuerpo.querySelectorAll('.s360vr-btn'); b.forEach((x) => { const esVR = x.innerHTML.includes(esc(T.entrarVR)); if ((cual === 'vr') === esVR && !x.disabled) { x.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 700, iterations: 2 }); x.focus({ preventScroll: true }); } }); const h = cuerpo.querySelector('.s360vr-h1'); if (h && vis && vis.nombre) h.textContent = `¡Listo, ${String(vis.nombre).trim().split(/\s+/)[0]}!`; const p = cuerpo.querySelector('.s360vr-p'); if (p && vis) p.textContent = cual === 'vr' ? 'Ponte los lentes y toca el botón para entrar.' : 'Toca el botón para comenzar el recorrido.'; }
  const api = { el: ov, listo: null, get visitante() { return vis; }, atraccion(b) { ov.classList.toggle('is-atr', !!b); if (!b) despertar(); }, cerrar() { cerrado = true; clearTimeout(tAtr); return ov.cerrar(); } };
  pasoBienvenida(); despertar();
  return api;
}

/* ================================================================== */
/*  Pantalla final: puntaje y mejores del día                          */
/* ================================================================== */
/**
 * @param {{config:object, app?:object, contenedor?:HTMLElement, resumen?:{puntos?:number, nombre?:string, idPuntaje?:string, posicion?:number},
 *          segundos?:number, onVolver?:()=>void}} o   → { el, cerrar() }
 */
export function showFinal({ config, app = null, contenedor = null, resumen = {}, segundos = null, onVolver } = {}) {
  const cfg = config.marca && config.textos && config.sesion ? config : normalizar(config); inyectarEstilos(cfg);
  const cont = contenedor || (app ? app.contenedor : document.body), T = cfg.textos, datos = app ? app.datos : crearDatos(cfg), ov = capaOv(cont, 's360vr-ov--centro');
  const conPuntos = typeof resumen.puntos === 'number', top = conPuntos ? datos.leaderboard.top(5) : [];
  let s = segundos == null ? cfg.sesion.segundosFinal : segundos, iv = null, hecho = false;
  const cuenta = el('div', { class: 's360vr-cuenta' }), pinta = () => { cuenta.textContent = `Regresamos al inicio en ${s} s`; };
  const volver = () => { if (hecho) return; hecho = true; clearInterval(iv); window.removeEventListener('resize', cabe); ov.cerrar().then(() => onVolver && onVolver()); };
  const nombre = resumen.nombre ? String(resumen.nombre).trim().split(/\s+/)[0] : '';
  ov.appendChild(el('div', { class: 's360vr-card s360vr-card--scroll', role: 'dialog', 'aria-label': T.finTitulo }, [
    el('div', { class: 's360vr-card__top' }, [marcaDOM(cfg), conPuntos && resumen.posicion ? el('span', { class: 's360vr-chip', text: `Lugar ${resumen.posicion} de hoy` }) : null]),
    el('h1', { class: 's360vr-h1', text: nombre ? T.finTitulo.replace('!', `, ${nombre}!`) : T.finTitulo }), el('p', { class: 's360vr-p', text: T.finSubtitulo }),
    conPuntos ? el('div', {}, [el('div', { class: 's360vr-p', style: 'font-weight:600', text: T.puntaje }), el('div', { class: 's360vr-puntos', html: `${esc(fmtNum(resumen.puntos))}<small>${esc(cfg.mejores.sufijo || '')}</small>` })]) : null,
    top.length ? el('div', { class: 's360vr-p', style: 'font-weight:700;color:var(--vr-fg)', text: T.mejores }) : null,
    top.length ? el('ol', { class: 's360vr-lb' }, top.map((x) => el('li', { class: x.id === resumen.idPuntaje ? 'is-yo' : '' }, [el('i', { text: String(x.posicion) }), el('span', { text: x.nombre }), el('b', { text: fmtNum(x.puntos) })]))) : null,
    el('button', { type: 'button', class: 's360vr-btn', text: T.volver, onclick: volver }), cuenta,
  ]));
  if (cfg.pie) ov.appendChild(el('div', { class: 's360vr-pie', text: cfg.pie }));
  pinta(); if (s > 0) iv = setInterval(() => { s--; pinta(); if (s <= 0) volver(); }, 1000); else cuenta.remove();
  const cabe = () => ajustarTexto(ov.querySelector('.s360vr-puntos')); cabe(); requestAnimationFrame(cabe); window.addEventListener('resize', cabe);
  return { el: ov, cerrar: volver };
}

/* ================================================================== */
/*  Menú del personal (PIN): reiniciar, exportar CSV, sonido, etc.     */
/* ================================================================== */
/** Abre el menú del personal. Si el kit touch está cargado se usa su panel de administración. */
export function menuPersonal({ config, app = null, contenedor = null, onReiniciar } = {}) {
  const cfg = config.marca && config.textos && config.sesion ? config : normalizar(config), kit = kitTouch(cfg); if (kit && kit.admin) { kit.admin.open(); return null; }
  const cont = contenedor || (app ? app.contenedor : document.body), datos = app ? app.datos : crearDatos(cfg), ov = capaOv(cont, 's360vr-ov--centro'); ov.style.zIndex = 50;
  const tarjeta = el('div', { class: 's360vr-card s360vr-card--angosta s360vr-card--scroll', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Menú del personal' }); ov.appendChild(tarjeta);
  const cerrar = () => ov.cerrar(); let pin = '';
  function pedirPin() {
    const puntos = el('div', { class: 's360vr-pin' }, [0, 1, 2, 3].map(() => el('i'))), msg = el('p', { class: 's360vr-p', style: 'text-align:center', text: 'Escribe el PIN del personal' });
    const tocar = (d) => { if (d === 'x') { cerrar(); return; } if (d === '<') pin = pin.slice(0, -1); else if (pin.length < 8) pin += d; [...puntos.children].forEach((p, i) => p.classList.toggle('is-on', i < pin.length)); if (pin.length >= String(cfg.pin).length) { if (pin === String(cfg.pin)) panel(); else { pin = ''; msg.textContent = 'PIN incorrecto. Intenta de nuevo.'; [...puntos.children].forEach((p) => p.classList.remove('is-on')); } } };
    tarjeta.replaceChildren(el('h2', { class: 's360vr-h1', style: 'font-size:26px;text-align:center', text: 'Personal del stand' }), msg, puntos, el('div', { class: 's360vr-teclado' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', '0', '<'].map((d) => el('button', { type: 'button', class: 's360vr-tecla', 'aria-label': d === 'x' ? 'Cerrar' : d === '<' ? 'Borrar' : d, style: d === 'x' || d === '<' ? 'font-size:16px' : null, text: d === 'x' ? 'Salir' : d === '<' ? 'Borrar' : d, onclick: () => tocar(d) }))));
  }
  function panel() {
    const st = datos.stats(), b = (t, fn, clase = 's360vr-btn--sec') => el('button', { type: 'button', class: 's360vr-btn ' + clase, text: t, onclick: fn });
    const bSon = b(app && app.audio.mudo ? 'Activar sonido' : 'Silenciar sonido', () => { if (!app) return; app.audio.silencio(!app.audio.mudo); bSon.textContent = app.audio.mudo ? 'Activar sonido' : 'Silenciar sonido'; });
    tarjeta.replaceChildren(el('h2', { class: 's360vr-h1', style: 'font-size:26px', text: 'Menú del personal' }),
      el('div', { class: 's360vr-kpis' }, [['Registros hoy', st.registrosHoy], ['Registros totales', st.registros], ['Sesiones hoy', st.partidasHoy], ['Sesiones totales', st.partidas]].map(([t, v]) => el('div', {}, [el('b', { text: fmtNum(v) }), el('span', { text: t })]))),
      b('Reiniciar la experiencia', () => { cerrar(); onReiniciar && onReiniciar(); }, ''),
      b('Exportar registros (CSV)', () => datos.exportCSV('registros')), b('Exportar sesiones (CSV)', () => datos.exportCSV('partidas')), bSon,
      b('Pantalla completa', () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => {}); }),
      app ? b('Ver rendimiento', () => { app.stats(!document.querySelector('.s360vr-stats')); }) : null,
      b('Borrar todos los datos', function () { if (this.dataset.ok) { datos.limpiar(); panel(); } else { this.dataset.ok = '1'; this.textContent = 'Toca otra vez para confirmar el borrado'; } }, 's360vr-btn--peligro'),
      b('Cerrar', cerrar));
  }
  pedirPin(); return { el: ov, cerrar };
}

/* ================================================================== */
/*  experiencia(): flujo completo de expo                              */
/*  lobby → sesión (VR o pantalla) → pantalla final → lobby            */
/* ================================================================== */
/**
 * @param {{config:object, contenedor?:HTMLElement,
 *   construir:(app)=>void|Promise<void>,          // arma la escena (una sola vez)
 *   alIniciar?:(app, ctx:{modo:'vr'|'pantalla', visitante:object|null})=>void,   // cada vez que entra un visitante
 *   alTerminar?:(app, resumen:{motivo,puntos,duracion,modo,visitante})=>void,
 *   alPedirTerminar?:(app)=>boolean|void,          // botón «Terminar»: devuelve false para cerrar tú la sesión
 *   datosPartida?:(app, resumen)=>object,          // columnas extra que se guardan en la partida
 *   conPuntos?:boolean, duracion?:number }} o
 * @returns {Promise<{app, lobby:()=>void, terminar:(motivo?)=>void}>}
 */
export async function experiencia({ config, contenedor = document.body, construir, alIniciar, alTerminar, alPedirTerminar, datosPartida, conPuntos = false, duracion } = {}) {
  const app = createVRApp({ container: contenedor, config }), cfg = app.config, T = cfg.textos;
  if (construir) await construir(app);
  let lobby = null, final = null, visitante = null, aviso = null, enFlujo = false;
  const ayuda = el('div', { class: 's360vr-ayuda', text: T.pasosPantalla }), bSalir = el('button', { type: 'button', class: 's360vr-salir', 'aria-label': 'Terminar recorrido', html: SVG.salir + '<span>Terminar</span>' });
  app.capa.append(ayuda, bSalir);
  // «Terminar»: si la experiencia da alPedirTerminar(app) y devuelve false, ella misma cierra (p. ej. muestra su resultado antes)
  bSalir.addEventListener('click', () => { if (alPedirTerminar) { let r; try { r = alPedirTerminar(app); } catch (e) { console.error('[s360vr] alPedirTerminar', e); } if (r === false) return; } app.sesion.terminar('completado'); });
  const esqDer = el('div', { class: 's360vr-esquina s360vr-esquina--der', 'aria-hidden': 'true' }); app.contenedor.appendChild(esqDer); let tAdm = null;
  esqDer.addEventListener('pointerdown', () => { tAdm = setTimeout(() => menuPersonal({ config: cfg, app, onReiniciar: () => app.emit('reiniciar', { origen: 'menu' }) }), 3000); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => esqDer.addEventListener(e, () => clearTimeout(tAdm)));

  function restablecer() { app.restablecer(); }
  function irLobby() {
    if (final) { final = null; } cerrarAviso(); visitante = null; enFlujo = false; ayuda.classList.remove('is-on'); bSalir.classList.remove('is-on'); app.hud.mostrar(false); app.setModo('espera'); app.audio.ambiente(false); restablecer();
    if (lobby) return;
    lobby = showLobby({ config: cfg, app,
      onPantalla: (v) => { visitante = v; cerrarLobby(); app.setModo('pantalla'); arrancar('pantalla'); },
      onEntrarVR: async (v) => { visitante = v; const ok = await app.entrarVR(); if (ok) { cerrarLobby(); arrancar('vr'); } else app.ui.toast('No fue posible iniciar los lentes. Revisa que estén conectados e inténtalo de nuevo.', { tipo: 'mal', ms: 4200 }); },
    });
  }
  function cerrarLobby() { if (lobby) { lobby.cerrar(); lobby = null; } }
  function arrancar(modo) {
    enFlujo = true; app.inicio(app._inicio); app.audio.ambiente(true); app.audio.play('inicio');
    app.sesion.iniciar({ duracion: duracion == null ? cfg.sesion.duracion : duracion, conPuntos });
    if (modo === 'pantalla') { ayuda.classList.add('is-on'); bSalir.classList.add('is-on'); setTimeout(() => ayuda.classList.remove('is-on'), 9000); }
    try { alIniciar && alIniciar(app, { modo, visitante }); } catch (e) { console.error('[s360vr] alIniciar', e); }
  }
  app.on('sesion:fin', async (r) => {
    ayuda.classList.remove('is-on'); bSalir.classList.remove('is-on'); cerrarAviso(); app.audio.ambiente(false);
    const resumen = { ...r, visitante };
    try { alTerminar && alTerminar(app, resumen); } catch (e) { console.error('[s360vr] alTerminar', e); }
    if (app.enVR) await app.salirVR();
    app.setModo('espera');
    const silencioso = r.motivo === 'reinicio' || r.motivo === 'inactividad';
    let reg = visitante;
    if (!silencioso && cfg.registro.momento === 'despues' && !reg) reg = await pedirRegistro({ config: cfg, contenedor: app.contenedor, datos: app.datos });
    const play = { modo: r.modo, motivo: r.motivo, duracion: r.duracion }; if (conPuntos) play.puntos = r.puntos; if (reg) { play.nombre = reg.nombre || ''; play.registro = reg.id; }
    // columnas extra de la partida (una sola fila en el CSV): datosPartida(app, resumen) → objeto
    if (datosPartida) { try { const x = datosPartida(app, resumen); if (x && typeof x === 'object') for (const k of Object.keys(x)) if (!(k in play)) play[k] = x[k]; } catch (e) { console.error('[s360vr] datosPartida', e); } }
    app.datos.savePlay(play);
    // una partida sin puntos no entra a la tabla de mejores
    let pos = null; if (conPuntos && !silencioso && r.puntos > 0) pos = app.datos.leaderboard.add(reg && reg.nombre ? reg.nombre : 'Visitante', r.puntos);
    if (silencioso || !cfg.sesion.mostrarFinal) { irLobby(); return; }
    final = showFinal({ config: cfg, app, resumen: { puntos: conPuntos ? r.puntos : undefined, nombre: reg && reg.nombre, idPuntaje: pos && pos.id, posicion: pos && pos.posicion }, onVolver: irLobby });
  });
  app.on('vr:fin', () => { if (app.sesion.activa) app.sesion.terminar('salida'); });
  app.on('reiniciar', () => { if (document.querySelector('.s360vr-ov input:focus')) return; if (app.sesion.activa) app.sesion.terminar('reinicio'); else { if (final) { const f = final; final = null; f.cerrar(); } else { cerrarLobby(); irLobby(); } } app.ui.toast('Experiencia reiniciada', { ms: 1500 }); });
  // inactividad
  function cerrarAviso() { if (aviso) { clearInterval(aviso.iv); aviso.ov.cerrar(); aviso = null; } }
  function abrirAvisoInactividad() {
    let s = cfg.avisoInactividad; const ov = capaOv(app.contenedor, 's360vr-ov--centro'), n = el('div', { class: 's360vr-puntos', style: 'text-align:center', text: String(s) });
    const seguir = () => { cerrarAviso(); app.emit('actividad'); tUlt = performance.now(); };
    ov.appendChild(el('div', { class: 's360vr-card s360vr-card--angosta', role: 'alertdialog', 'aria-label': T.sigues }, [n, el('h2', { class: 's360vr-h1', style: 'font-size:28px;text-align:center', text: T.sigues }), el('p', { class: 's360vr-p', style: 'text-align:center', text: T.siguesTexto }), el('button', { type: 'button', class: 's360vr-btn', text: T.continuar, onclick: seguir })]));
    aviso = { ov, iv: setInterval(() => { s--; n.textContent = String(Math.max(0, s)); if (s <= 0) { cerrarAviso(); app.sesion.terminar('inactividad'); } }, 1000) };
  }
  let tUlt = performance.now(); app.on('actividad', () => { tUlt = performance.now(); });
  const ivInact = setInterval(() => {
    if (!app.sesion.activa || !cfg.inactividad) return; const quieto = (performance.now() - tUlt) / 1000;
    if (app.enVR) { if (quieto > Math.max(120, cfg.inactividad * 3)) app.sesion.terminar('inactividad'); }
    else if (!aviso && quieto > cfg.inactividad) abrirAvisoInactividad();
  }, 1000);
  const destruir0 = app.destruir; app.destruir = () => { clearInterval(ivInact); cerrarAviso(); cerrarLobby(); destruir0(); };
  irLobby();
  return { app, lobby: irLobby, terminar: (m) => app.sesion.terminar(m) };
}
