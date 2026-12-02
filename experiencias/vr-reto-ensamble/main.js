/* =====================================================================
   RETO DE ENSAMBLE · STANDS 360
   Arma el motor contra reloj. Una sola escena, tres modos:
     · pantalla / touch  → arrastrar cada pieza con el dedo o el ratón
     · lentes Meta Quest → tomar cada pieza con el control
     · espectador        → el motor se arma solo en ciclo con la tabla del día
   Todo el contenido (marca, piezas, textos, tiempos) está en config.js.
   Motor del kit: ../kit/s360vr.js · Modelos: ../kit/s360models.js
   ===================================================================== */
import * as THREE from 'three';
import { createVRApp, showLobby, menuPersonal } from '../kit/s360vr.js';
import * as M from '../kit/s360models.js';
import { crearTaller, MESA, MESA_Y, SOPORTE } from './escena.js';

const V3 = THREE.Vector3, PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const suave = (k) => k * k * (3 - 2 * k);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = (n) => { try { return Number(n).toLocaleString('es-MX'); } catch (e) { return String(n); } };
/** 83.4 → "1:23.4" */
const fmtT = (s, dec = true) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60, e = Math.floor(r); return `${m}:${String(e).padStart(2, '0')}` + (dec ? `.${Math.floor((r - e) * 10)}` : ''); };
function h(tag, attrs, hijos) { const e = document.createElement(tag); if (attrs) for (const k of Object.keys(attrs)) { const v = attrs[k]; if (v === false || v == null) continue; if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } [].concat(hijos || []).forEach((x) => { if (x) e.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); return e; }
const ICO = {
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/></svg>',
  salir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  copa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8.5 20h7"/></svg>',
};

/* ================================================================== */
/*  Arranque                                                           */
/* ================================================================== */
/* Ajustes rápidos por URL (para el personal; no hace falta tocar config.js):
     ?espectador=1   pantalla de atracción permanente (el motor se arma solo + tabla del día)
     ?nivel=facil    fija el nivel y se salta la pantalla de niveles
     ?calidad=baja   equipos lentos: menos resolución y sin sombras
     ?tiempo=180     segundos de reloj para todos los niveles (p. ej. público infantil) */
const URLP = new URLSearchParams(location.search), CFG0 = window.S360_CONFIG || {};
if (URLP.get('calidad') === 'baja') { CFG0.pantalla = { ...(CFG0.pantalla || {}), pixelRatioMax: 0.6 }; CFG0.render = { ...(CFG0.render || {}), sombras: false }; }
if (URLP.get('nivel') && CFG0.juego && CFG0.juego.niveles && CFG0.juego.niveles[URLP.get('nivel')]) { CFG0.juego.nivel = URLP.get('nivel'); CFG0.juego.elegirNivel = false; }
if (Number(URLP.get('tiempo')) > 0 && CFG0.juego && CFG0.juego.niveles) Object.values(CFG0.juego.niveles).forEach((n) => { n.tiempoBase = n.tiempo; n.tiempo = Math.min(900, Math.round(Number(URLP.get('tiempo')))); });   // el bono por segundos sobrantes se sigue calculando con el tiempo del config (no se inflan puntajes)
const app = createVRApp({ config: CFG0 });
const cfg = app.config, T = cfg.textos, J = Object.assign({ nivel: 'normal', elegirNivel: true, penalizacion: 5, puntosPorPieza: 100, puntosPorSegundo: 10, puntosPorError: 50, iman: 0.24, tutorial: 15, segundosFicha: 2, segundosFinal: 25, niveles: {} }, cfg.juego || {});
const NIVELES = Object.keys(J.niveles).length ? J.niveles : { normal: { nombre: 'Normal', descripcion: '', tiempo: 120, piezas: 'todas', silueta: true, resaltar: false, multiplicador: 1 } };
if (!NIVELES[J.nivel]) J.nivel = Object.keys(NIVELES)[0];
const SOLO_ESPECTADOR = URLP.has('espectador') || URLP.get('modo') === 'espectador';
const MOV_REDUCIDO = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = app.scene, cam = app.espectador.camara;
const P_COLOR = new THREE.Color(cfg.marca.colores.primario), VERDE = new THREE.Color('#2fe27c'), ROJO = new THREE.Color('#ff4a3d');
document.title = `${T.etiqueta || 'Reto de ensamble'} · ${cfg.marca.nombre}`;

/* ---------- escena ---------- */
const taller = crearTaller(cfg); scene.add(taller.grupo);
app.nav.zonas([{ x1: -1.9, z1: MESA.fondo / 2 + 0.08, x2: 1.9, z2: 1.9, y: 0 }]);
app.inicio({ x: 0, z: MESA.fondo / 2 + 0.14, giro: 0 });
app.nav.bloquear(taller.mesa);

/* ---------- producto y piezas ---------- */
const motor = M.motorElectrico({ color: cfg.marca.colorProducto || '#2563d8', colorCubierta: cfg.marca.colorCubierta || '#20242b', marca: cfg.marca.nombre, potencia: (cfg.producto && cfg.producto.potencia) || undefined });
motor.updateMatrixWorld(true);
const montaje = new THREE.Group(); montaje.name = 'montaje'; montaje.position.set(SOPORTE.x, MESA_Y + SOPORTE.alto + 0.0035, SOPORTE.z); montaje.rotation.y = PI / 2; scene.add(montaje); montaje.updateMatrixWorld(true);
const Q_ARMADO = montaje.getWorldQuaternion(new THREE.Quaternion());
const matFantasma = new THREE.MeshBasicMaterial({ color: P_COLOR.clone().lerp(new THREE.Color('#ffffff'), 0.25), transparent: true, opacity: 0.3, depthWrite: true, toneMapped: false });
const GIRAN = new Set((motor.userData.rotacion && motor.userData.rotacion.piezas) || []);
const giratorias = [];

const PZ = (cfg.piezas || []).map((def, i) => {
  const partes = (def.partes || [def.id]).map((n) => motor.getObjectByName(n)).filter(Boolean);
  if (!partes.length) { console.warn('[reto] La pieza', def.id, 'no existe en el modelo'); return null; }
  const caja = new THREE.Box3(); partes.forEach((x) => caja.expandByObject(x));
  const centro = caja.getCenter(new V3()), tam = caja.getSize(new V3());
  const obj = new THREE.Group(); obj.name = 'pieza:' + def.id;
  partes.forEach((x) => { obj.add(x); x.position.sub(centro); if (GIRAN.has(x.name)) giratorias.push(x); });
  obj.updateMatrixWorld(true);
  // silueta fantasma (misma geometría, material translúcido)
  const fantasma = new THREE.Group(); fantasma.name = 'fantasma:' + def.id; fantasma.visible = false;
  obj.traverse((o) => { if (!o.isMesh) return; const f = new THREE.Mesh(o.geometry, matFantasma); f.matrixAutoUpdate = false; f.matrix.copy(o.matrixWorld); f.raycast = () => {}; f.renderOrder = 6; f.castShadow = f.receiveShadow = false; fantasma.add(f); });
  montaje.add(fantasma);
  // cómo descansa en la mesa
  const info = partes[0].userData.info || {}, ent = new V3(...(def.entrada || [0, 0.18, 0]));
  const qInclina = new THREE.Quaternion(); if (def.reposo === 'plano') qInclina.setFromAxisAngle(new V3(1, 0, 0), ent.z >= 0 ? -PI / 2 : PI / 2);
  obj.quaternion.copy(qInclina); obj.position.set(0, 0, 0); obj.updateMatrixWorld(true);
  const cr = new THREE.Box3().setFromObject(obj), tr = cr.getSize(new V3());
  scene.add(obj);
  return { def, i, id: def.id, nombre: def.nombre || info.nombre || def.id, paraQue: def.paraQue || info.descripcion || '', obj, fantasma, centro, tam, entrada: ent, qInclina,
    altoReposo: -cr.min.y, altoTotal: tr.y, radio: Math.max(tr.x, tr.z) / 2, largo: tr.z > tr.x * 1.6 || tr.x > tr.z * 1.6,
    estado: 'oculta', jugada: true, reposo: { pos: new V3(), quat: new THREE.Quaternion() }, levita: 0 };
}).filter(Boolean);
PZ.forEach((p, i) => { p.i = i; });
const finalW = (p) => montaje.localToWorld(p.centro.clone());
const aproxW = (p) => montaje.localToWorld(p.centro.clone().add(p.entrada));
PZ.forEach((p) => { p.fW = finalW(p); p.aW = aproxW(p); });

/* ---------- ayudas visuales ---------- */
const texRadial = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const sombraMano = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: texRadial([[0, 'rgba(0,0,0,0.75)'], [0.55, 'rgba(0,0,0,0.32)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, toneMapped: false }));
sombraMano.visible = false; sombraMano.renderOrder = 2; sombraMano.raycast = () => {}; scene.add(sombraMano);
const aroPista = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: P_COLOR.clone().lerp(new THREE.Color('#fff'), 0.3), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
aroPista.visible = false; aroPista.renderOrder = 3; aroPista.raycast = () => {}; scene.add(aroPista);
const destello = new THREE.Sprite(new THREE.SpriteMaterial({ map: texRadial([[0, 'rgba(255,255,255,0)'], [0.62, 'rgba(255,255,255,0)'], [0.8, 'rgba(255,255,255,0.95)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.AdditiveBlending, color: 0x8dffc0 }));
destello.visible = false; destello.renderOrder = 30; destello.raycast = () => {}; scene.add(destello);
// confeti 3D (se ve igual en pantalla y con lentes)
const N_CONF = MOV_REDUCIDO ? 0 : 150;
const confeti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.022, 0.034), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), Math.max(1, N_CONF));
confeti.frustumCulled = false; confeti.visible = false; confeti.raycast = () => {}; scene.add(confeti);
const conf = { p: [], t: -1 }; { const cols = [cfg.marca.colores.primario, cfg.marca.colores.acento, '#ffffff', '#2fe27c', '#8fb0ff'].map((c) => new THREE.Color(c)); for (let i = 0; i < N_CONF; i++) { conf.p.push({ pos: new V3(), vel: new V3(), rot: new THREE.Euler(), vr: new V3() }); confeti.setColorAt(i, cols[i % cols.length]); } }
const _o = new THREE.Object3D();
function lanzarConfeti() { if (!N_CONF) return; const c = montaje.getWorldPosition(new V3()); conf.p.forEach((q) => { q.pos.set(c.x + (Math.random() - 0.5) * 0.5, c.y + 0.25 + Math.random() * 0.1, c.z + (Math.random() - 0.5) * 0.2); const a = Math.random() * PI * 2, v = 0.6 + Math.random() * 1.5; q.vel.set(Math.cos(a) * v, 2.2 + Math.random() * 2.2, Math.sin(a) * v * 0.7 + 0.25); q.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); q.vr.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14); }); conf.t = 0; confeti.visible = true; }
function tickConfeti(dt) { if (conf.t < 0) return; conf.t += dt; if (conf.t > 3.4) { conf.t = -1; confeti.visible = false; return; } conf.p.forEach((q, i) => { q.vel.y -= 5.2 * dt; q.vel.multiplyScalar(1 - 1.4 * dt); q.pos.addScaledVector(q.vel, dt); if (q.pos.y < MESA_Y + 0.012 && Math.abs(q.pos.x) < MESA.ancho / 2 && Math.abs(q.pos.z) < MESA.fondo / 2) { q.pos.y = MESA_Y + 0.012; q.vel.set(0, 0, 0); q.vr.set(0, 0, 0); q.rot.x = PI / 2; q.rot.y = 0; } q.rot.x += q.vr.x * dt; q.rot.y += q.vr.y * dt; q.rot.z += q.vr.z * dt; _o.position.copy(q.pos); _o.rotation.copy(q.rot); _o.scale.setScalar(conf.t > 2.8 ? Math.max(0.001, (3.4 - conf.t) / 0.6) : 1); _o.updateMatrix(); confeti.setMatrixAt(i, _o.matrix); }); confeti.instanceMatrix.needsUpdate = true; }

/* ---------- luces del soporte ---------- */
const led = { color: P_COLOR.clone(), meta: P_COLOR.clone(), pulso: 0 };
function luzSoporte(color, torre) { led.meta.copy(color); const L = taller.soporte.userData.luces; L.rojo.emissiveIntensity = torre === 'rojo' ? 2.4 : 0.05; L.ambar.emissiveIntensity = torre === 'ambar' ? 2.2 : 0.05; L.verde.emissiveIntensity = torre === 'verde' ? 2.6 : 0.05; }

/* ---------- sonido del motor al arrancar (WebAudio propio; lo demás es del kit) ---------- */
let ctxMotor = null;
function sonidoMotor(seg = 4) {
  if (!cfg.sonido.efectos || app.audio.mudo) return;
  try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctxMotor = ctxMotor || new AC(); if (ctxMotor.state === 'suspended') ctxMotor.resume().catch(() => {}); if (ctxMotor.state !== 'running') return;
    const c = ctxMotor, t = c.currentTime, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(180, t); lp.frequency.exponentialRampToValueAtTime(1400, t + 1.6); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * cfg.sonido.volumen, t + 0.5); g.gain.setValueAtTime(0.16 * cfg.sonido.volumen, t + seg - 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + seg); lp.connect(g); g.connect(c.destination);
    [[1, 'sawtooth', 0.5], [2.01, 'triangle', 0.3], [6, 'sine', 0.12]].forEach(([m, tipo, v]) => { const o = c.createOscillator(), go = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(22 * m, t); o.frequency.exponentialRampToValueAtTime(58 * m, t + 1.7); go.gain.value = v; o.connect(go); go.connect(lp); o.start(t); o.stop(t + seg + 0.1); });
  } catch (e) { /* sin audio */ }
}
const vibrar = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* */ } };

/* ---------- animaciones y agenda propias (se cancelan juntas al reiniciar) ---------- */
const misTw = new Set(); let agenda = [];
function anim(o) { const tw = app.tween({ ...o, onDone: () => { misTw.delete(tw); if (o.onDone) o.onDone(); } }); misTw.add(tw); return tw; }
function luego(seg, fn) { agenda.push({ t: app.tiempo + seg, fn }); }
function cancelarTodo() { misTw.forEach((tw) => tw.cancelar()); misTw.clear(); agenda = []; }

/* ================================================================== */
/*  Estado de la partida                                               */
/* ================================================================== */
const E = { fase: 'carga', modo: 'pantalla', nivelId: J.nivel, nivel: NIVELES[J.nivel], idx: 0, errores: 0, colocadas: 0, total: 0, t0: 0, penal: 0, tFin: 0, visitante: null, giro: 0, giroMeta: 0, ultimaEntrada: performance.now(), demo: false };
const jugando = () => E.fase === 'jugando';
const transcurrido = () => (E.fase === 'jugando' ? (performance.now() - E.t0) / 1000 + E.penal : E.tFin);
const restante = () => Math.max(0, E.nivel.tiempo - transcurrido());
const actual = () => PZ[E.idx] || null;

/* ---------- acomodo de piezas en la mesa ---------- */
/* Dos acomodos según la pantalla: horizontal (y lentes) usa los costados de la mesa; vertical junta las piezas
   en una fila por extremo para que se vean más grandes en un celular. */
const ACOMODO = {
  horizontal: { lados: (() => { const l = []; [-1, 1].forEach((sx) => [0.8, 1.1].forEach((x) => [-0.36, -0.04, 0.28].forEach((z) => l.push({ x: sx * x, z })))); return l; })(), frente: [{ x: -0.46, z: 0.43 }, { x: 0.46, z: 0.43 }], largo: { x: 0, z: 0.43 }, extX: 1.3 },
  vertical: { lados: (() => { const l = []; [-1, 1].forEach((sx) => [-0.42, -0.14, 0.14, 0.42].forEach((z) => l.push({ x: sx * 0.82, z }))); return l; })(), frente: [{ x: -0.43, z: 0.44 }, { x: 0.43, z: 0.44 }], largo: { x: 0, z: 0.43 }, extX: 0.99 },
};
const esVertical = () => { const r = app.lienzo.getBoundingClientRect(); return !app.enVR && r.width / Math.max(1, r.height) < 0.82; };
let acomodo = ACOMODO.horizontal;
function yaw(a) { return new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), a); }
function repartir(animado) {
  acomodo = esVertical() && E.modo !== 'vr' ? ACOMODO.vertical : ACOMODO.horizontal;
  const libres = acomodo.lados.slice().sort(() => Math.random() - 0.5), frente = acomodo.frente.slice().sort(() => Math.random() - 0.5);
  PZ.forEach((p, n) => {
    p.estado = p.jugada ? 'mesa' : 'oculta'; p.obj.visible = p.jugada; p.obj.scale.setScalar(1); p.levita = 0;
    let s; if (p.largo && p.radio > 0.16) s = { x: acomodo.largo.x + (Math.random() - 0.5) * 0.08, z: acomodo.largo.z, a: PI / 2 + (Math.random() - 0.5) * 0.24 };
    else if (p.radio < 0.07 && frente.length) { s = frente.pop(); s = { ...s, a: Math.random() * 6.28 }; }
    else { s = libres.pop() || { x: 0, z: 0.4 }; s = { x: s.x + (Math.random() - 0.5) * 0.024, z: s.z + (Math.random() - 0.5) * 0.024, a: (Math.random() - 0.5) * (p.def.reposo === 'plano' ? 6 : 0.9) + (p.def.reposo === 'plano' ? 0 : (Math.random() < 0.5 ? 0 : PI)) }; }
    p.reposo.pos.set(s.x, MESA_Y + p.altoReposo, s.z); p.reposo.quat.copy(yaw(s.a)).multiply(p.qInclina);
    if (animado && p.obj.visible) { const p0 = p.obj.position.clone(), q0 = p.obj.quaternion.clone(); p.estado = 'volando'; luego(n * 0.07, () => anim({ dur: 0.6, facil: 'entradaSalida', onUpdate: (k) => { p.obj.position.lerpVectors(p0, p.reposo.pos, k); p.obj.position.y += Math.sin(k * PI) * 0.22; p.obj.quaternion.slerpQuaternions(q0, p.reposo.quat, k); }, onDone: () => { p.estado = 'mesa'; } })); }
    else { p.obj.position.copy(p.reposo.pos); p.obj.quaternion.copy(p.reposo.quat); }
  });
  giratorias.forEach((x) => { x.rotation.z = 0; }); app.sombras.actualizar();
}

/* ---------- encajar / rechazar ---------- */
function efectoEncaje(p, silencio) {
  destello.position.copy(p.fW); destello.visible = true; destello.material.opacity = 1; const r = Math.max(0.12, p.radio * 1.6);
  anim({ dur: 0.45, onUpdate: (k) => { destello.scale.setScalar(r * (0.5 + k * 1.6)); destello.material.opacity = 1 - k; }, onDone: () => { destello.visible = false; } });
  led.pulso = 1; if (!silencio) { app.audio.play('encaje', { posicion: p.fW }); app.haptic('ambas', 1, 70); vibrar(28); }
  anim({ dur: 0.22, onUpdate: (k) => p.obj.scale.setScalar(1 + 0.05 * Math.sin(k * PI)), onDone: () => p.obj.scale.setScalar(1) });
  app.sombras.actualizar();
}
/** Lleva la pieza a su lugar: vuela al punto de entrada y se desliza hasta encajar. */
function encajar(p, { arco = 0, lento = 1, aparece = false, silencio = false, alTerminar = null } = {}) {
  p.estado = 'volando'; p.levita = 0; app.grab.remove(p.obj);
  if (aparece) { p.obj.visible = true; p.obj.position.copy(p.aW).add(new V3(0, 0.1, 0)); p.obj.quaternion.copy(Q_ARMADO); p.obj.scale.setScalar(0.001); }
  const p0 = p.obj.position.clone(), q0 = p.obj.quaternion.clone(), d1 = clamp(p0.distanceTo(p.aW) * 0.8, 0.14, 0.55) * lento;
  anim({ dur: d1, facil: 'salida', onUpdate: (k) => { p.obj.position.lerpVectors(p0, p.aW, k); if (arco) p.obj.position.y += Math.sin(k * PI) * arco; p.obj.quaternion.slerpQuaternions(q0, Q_ARMADO, k); if (aparece) p.obj.scale.setScalar(Math.max(0.001, k)); }, onDone: () => {
    anim({ dur: 0.3 * lento, facil: 'entradaSalida', onUpdate: (k) => p.obj.position.lerpVectors(p.aW, p.fW, k), onDone: () => { p.obj.position.copy(p.fW); p.obj.quaternion.copy(Q_ARMADO); p.estado = 'puesta'; efectoEncaje(p, silencio); if (alTerminar) alTerminar(p); } });
  } });
}
/** Pieza equivocada: rebota a su lugar en la mesa, suena el error y suma segundos. */
function rechazar(p) {
  p.estado = 'volando'; p.levita = 0; E.errores++; E.penal += J.penalizacion;
  app.audio.play('error', { posicion: p.obj.position }); app.haptic('ambas', 0.9, 160); vibrar([40, 50, 70]);
  luzSoporte(ROJO, 'rojo'); luego(0.7, () => { if (jugando()) luzSoporte(P_COLOR, 'ambar'); });
  ui.penalizar(); if (app.enVR) app.ui.toast(`Esa pieza todavía no va: +${J.penalizacion} s`, { tipo: 'mal', ms: 1800 });
  const p0 = p.obj.position.clone(), q0 = p.obj.quaternion.clone();
  anim({ dur: 0.55, facil: 'salida', onUpdate: (k) => { p.obj.position.lerpVectors(p0, p.reposo.pos, k); p.obj.position.y += Math.sin(k * PI) * 0.2; p.obj.quaternion.slerpQuaternions(q0, p.reposo.quat, k); p.obj.rotateZ(Math.sin(k * PI * 5) * 0.12 * (1 - k)); }, onDone: () => { p.obj.position.copy(p.reposo.pos); p.obj.quaternion.copy(p.reposo.quat); p.estado = 'mesa'; registrarAgarre(p); app.sombras.actualizar(); } });
}
/** La pieza queda en la mesa donde se soltó (o regresa a su lugar si cae fuera o sobre el soporte). */
function dejarEnMesa(p, x, z) {
  const m = p.radio * 0.6, enMesa = Math.abs(x) < MESA.ancho / 2 - 0.04 && Math.abs(z) < MESA.fondo / 2 - 0.03, enSoporte = Math.abs(x - SOPORTE.x) < SOPORTE.ancho / 2 + m && Math.abs(z - SOPORTE.z) < SOPORTE.fondo / 2 + m;
  if (enMesa && !enSoporte) { p.reposo.pos.set(clamp(x, -MESA.ancho / 2 + 0.08, MESA.ancho / 2 - 0.08), MESA_Y + p.altoReposo, clamp(z, -MESA.fondo / 2 + 0.07, MESA.fondo / 2 - 0.07)); const e = new THREE.Euler().setFromQuaternion(p.obj.quaternion, 'YXZ'); if (app.enVR) p.reposo.quat.copy(yaw(e.y)).multiply(p.qInclina); }
  p.estado = 'volando'; p.levita = 0; const p0 = p.obj.position.clone(), q0 = p.obj.quaternion.clone(), lejos = p0.distanceTo(p.reposo.pos) > 0.3;
  anim({ dur: lejos ? 0.4 : 0.16, facil: lejos ? 'entradaSalida' : 'lineal', onUpdate: (k) => { p.obj.position.lerpVectors(p0, p.reposo.pos, lejos ? k : k * k); if (lejos) p.obj.position.y += Math.sin(k * PI) * 0.12; p.obj.quaternion.slerpQuaternions(q0, p.reposo.quat, k); }, onDone: () => { p.estado = 'mesa'; registrarAgarre(p); app.sombras.actualizar(); } });
  app.audio.play('soltar', { posicion: p.obj.position });
}
const dXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Distancia de un punto al lugar de la pieza (punto de entrada o posición final). */
function distLugar(p, pos, en3D) { return en3D ? Math.min(pos.distanceTo(p.aW), pos.distanceTo(p.fW)) : Math.min(dXZ(pos, p.aW), dXZ(pos, p.fW)); }
/** ¿La pieza equivocada se está intentando colocar? (cerca de su propio lugar, del lugar de la pieza en turno o del centro del soporte) */
function intentoEquivocado(p, pos, k, en3D) {
  const a = actual(), R = J.iman * k; if (distLugar(p, pos, en3D) < R) return true; if (a && distLugar(a, pos, en3D) < R) return true;
  return en3D ? pos.distanceTo(montaje.position) < 0.2 * k + 0.08 : Math.hypot(pos.x - SOPORTE.x, pos.z - SOPORTE.z) < 0.2 * k;
}
/** El jugador acertó: encaja, muestra la ficha y pasa a la siguiente. */
function acierto(p) {
  E.idx++; E.colocadas++; ui.progreso();
  encajar(p, { alTerminar: () => { ui.ficha(p); revisarFin(); } });
  avanzar();
}
/** Coloca solas las piezas que este nivel no juega y prepara la siguiente. */
function avanzar() {
  let n = 0;
  while (E.idx < PZ.length && !PZ[E.idx].jugada) { const q = PZ[E.idx]; E.idx++; q.estado = 'volando'; luego(0.25 + n * 0.3, () => encajar(q, { aparece: true, silencio: true, alTerminar: revisarFin })); n++; }
  ui.siguiente(); if (jugando()) luzSoporte(P_COLOR, 'ambar');
}
function revisarFin() { if (jugando() && E.idx >= PZ.length && PZ.every((p) => p.estado === 'puesta')) terminar('completado'); }

/* ================================================================== */
/*  Entrada en pantalla: arrastrar con dedo o ratón                    */
/* ================================================================== */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plano = new THREE.Plane(new V3(0, 1, 0), 0), _v = new V3(), _w = new V3();
const puntero = { x: 0, y: 0, nx: 0, ny: 0, dentro: false };
let arrastre = null, sobre = null;
const ALTURA_AGARRE = 0.13;
function aPantalla(v, out = {}) { const r = app.lienzo.getBoundingClientRect(); _w.copy(v).project(cam); out.x = r.left + (_w.x + 1) / 2 * r.width; out.y = r.top + (1 - _w.y) / 2 * r.height; out.detras = _w.z > 1; return out; }
function radioPx(p) { const a = aPantalla(p.obj.position), camDer = _v.set(1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar(Math.max(0.05, p.radio)).add(p.obj.position), b = aPantalla(camDer); return Math.hypot(b.x - a.x, b.y - a.y); }
function piezaEn(cx, cy, tactil) {
  let mejor = null, dm = 1e9;
  PZ.forEach((p) => { if (p.estado !== 'mesa' || !p.obj.visible) return; const s = aPantalla(p.obj.position), r = radioPx(p), d = Math.hypot(s.x - cx, s.y - cy), lim = Math.max(r * 1.05, tactil ? 46 : 30) + (tactil ? 14 : 6); if (d < lim && d - r * 0.5 < dm) { dm = d - r * 0.5; mejor = p; } });
  return mejor;
}
function puntoPlano(cx, cy, y, out) { const r = app.lienzo.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); plano.constant = -y; return ray.ray.intersectPlane(plano, out); }
function alBajar(ev) {
  E.ultimaEntrada = performance.now(); app.audio.desbloquear(); puntero.x = ev.clientX; puntero.y = ev.clientY;
  if (!jugando() || app.enVR || arrastre || ev.button > 0) return;
  const tactil = ev.pointerType !== 'mouse', p = piezaEn(ev.clientX, ev.clientY, tactil); if (!p) return;
  const y = p.reposo.pos.y + ALTURA_AGARRE, pt = puntoPlano(ev.clientX, ev.clientY, y, new V3()); if (!pt) return;
  arrastre = { p, id: ev.pointerId, y, off: new V3(p.obj.position.x - pt.x, 0, p.obj.position.z - pt.z), meta: p.obj.position.clone().setY(y), tactil, vel: new V3() };
  // el desfase inicial se limita para que la pieza quede bajo el dedo sin brincar
  if (arrastre.off.length() > p.radio) arrastre.off.setLength(p.radio);
  p.estado = 'mano'; try { app.lienzo.setPointerCapture(ev.pointerId); } catch (e) { /* */ }
  app.lienzo.style.cursor = 'grabbing'; app.audio.play('agarrar', { posicion: p.obj.position }); vibrar(12); ui.tip(null); ui.enMano(p);
  ev.preventDefault();
}
function alMover(ev) {
  const r = app.lienzo.getBoundingClientRect(); puntero.x = ev.clientX; puntero.y = ev.clientY; puntero.nx = clamp(((ev.clientX - r.left) / r.width) * 2 - 1, -1, 1); puntero.ny = clamp(((ev.clientY - r.top) / r.height) * 2 - 1, -1, 1); puntero.dentro = true;
  if (arrastre && ev.pointerId === arrastre.id) { E.ultimaEntrada = performance.now(); return; }
  if (!jugando() || app.enVR || ev.pointerType !== 'mouse') return;
  const p = piezaEn(ev.clientX, ev.clientY, false); if (p !== sobre) { sobre = p; app.lienzo.style.cursor = p ? 'grab' : ''; if (p) app.audio.play('hover'); }
  ui.tip(p, ev.clientX, ev.clientY);
}
function alSubir(ev) {
  if (!arrastre || ev.pointerId !== arrastre.id) return; const a = arrastre, p = a.p; arrastre = null; sombraMano.visible = false; app.lienzo.style.cursor = '';
  try { app.lienzo.releasePointerCapture(ev.pointerId); } catch (e) { /* */ } ui.enMano(null);
  if (p.estado !== 'mano') return;                       // ya encajó o fue rechazada mientras se arrastraba
  if (!jugando()) { dejarEnMesa(p, p.reposo.pos.x, p.reposo.pos.z); return; }
  if (p === actual() && distLugar(p, a.meta) < J.iman) acierto(p);
  else if (p !== actual() && intentoEquivocado(p, a.meta, 1)) rechazar(p);
  else dejarEnMesa(p, a.meta.x, a.meta.z);
}
app.lienzo.addEventListener('pointerdown', alBajar); app.lienzo.addEventListener('pointermove', alMover);
app.lienzo.addEventListener('pointerup', alSubir); app.lienzo.addEventListener('pointercancel', alSubir);
app.lienzo.addEventListener('pointerleave', () => { puntero.dentro = false; if (!arrastre) { sobre = null; ui.tip(null); } });
window.addEventListener('keydown', () => { E.ultimaEntrada = performance.now(); });
const q1 = new THREE.Quaternion();
function tickArrastre(dt) {
  if (!arrastre) return; const a = arrastre, p = a.p;
  if (p.estado !== 'mano' || !jugando()) return;
  // posición objetivo: bajo el dedo, sobre el plano de la mesa (con las piezas un poco arriba del dedo en touch)
  const pt = puntoPlano(puntero.x, puntero.y - (a.tactil ? 34 : 0), a.y, _v);
  if (pt) { a.meta.set(clamp(pt.x + a.off.x, -MESA.ancho / 2 + 0.05, MESA.ancho / 2 - 0.05), a.y, clamp(pt.z + a.off.z, -MESA.fondo / 2 + 0.04, MESA.fondo / 2 + 0.02)); a.off.multiplyScalar(Math.exp(-dt * 3)); }
  const esActual = p === actual(), d = distLugar(p, a.meta);
  if (esActual && d < J.iman * 0.5) { arrastre = null; sombraMano.visible = false; app.lienzo.style.cursor = ''; ui.enMano(null); acierto(p); return; }
  // una pieza equivocada solo se castiga al soltarla sobre el soporte: pasar por encima no cuenta
  // imán: cerca de su lugar la pieza se despega del dedo y se va alineando
  let f = 0; if (esActual && d < J.iman) f = suave(1 - d / J.iman);
  const cerca = dXZ(a.meta, p.aW) < dXZ(a.meta, p.fW) ? p.aW : p.fW, destino = _w.copy(a.meta).lerp(cerca, f * 0.8);
  // al pasar sobre el soporte la pieza se eleva para no atravesar lo ya armado
  const sobreSoporte = clamp(1 - (Math.hypot((a.meta.x - SOPORTE.x) / (SOPORTE.ancho / 2 + 0.22), (a.meta.z - SOPORTE.z) / (SOPORTE.fondo / 2 + 0.16)) - 0.75) / 0.25, 0, 1);
  destino.y = Math.max(destino.y, a.y + suave(sobreSoporte) * (0.34 - ALTURA_AGARRE) * (1 - f));
  const k = 1 - Math.exp(-dt * 20), antes = _v.copy(p.obj.position); p.obj.position.lerp(destino, k);
  a.vel.lerp(_v.subVectors(p.obj.position, antes).divideScalar(Math.max(dt, 0.001)), 0.25);
  // ligera inclinación según el movimiento + alineación al acercarse
  q1.copy(p.reposo.quat); if (f > 0) q1.slerp(Q_ARMADO, f * 0.9);
  const incl = new THREE.Quaternion().setFromEuler(new THREE.Euler(clamp(a.vel.z * 0.25, -0.3, 0.3), 0, clamp(-a.vel.x * 0.25, -0.3, 0.3)));
  p.obj.quaternion.slerp(incl.multiply(q1), 1 - Math.exp(-dt * 12));
  const alt = p.obj.position.y - p.reposo.pos.y; sombraMano.visible = true; sombraMano.position.set(p.obj.position.x, MESA_Y + 0.003, p.obj.position.z); const s = (p.radio * 2.2 + alt * 0.9); sombraMano.scale.set(s, 1, s); sombraMano.material.opacity = clamp(0.75 - alt * 1.2, 0.2, 0.75) * (1 - sobreSoporte * 0.7);
}

/* ================================================================== */
/*  Lentes: tomar con el control (agarre del kit)                      */
/* ================================================================== */
function registrarAgarre(p) {
  if (E.modo !== 'vr' || !jugando() || !p.jugada) return;
  app.grab.add(p.obj, { label: p.nombre, alSoltar: 'quedar',
    onGrab: () => { p.estado = 'manoVR'; },
    onRelease: () => { if (p.estado !== 'manoVR') return; const pos = p.obj.getWorldPosition(new V3());
      if (!jugando()) { dejarEnMesa(p, p.reposo.pos.x, p.reposo.pos.z); return; }
      if (p === actual() && distLugar(p, pos, true) < J.iman * 1.15) acierto(p);
      else if (p !== actual() && intentoEquivocado(p, pos, 1, true)) rechazar(p);
      else dejarEnMesa(p, pos.x, pos.z); } });
}
function tickVR() {
  if (!app.enVR || !jugando()) return;
  PZ.forEach((p) => { if (p.estado !== 'manoVR') return; p.obj.getWorldPosition(_v);
    if (p === actual() && distLugar(p, _v, true) < J.iman * 0.6) app.grab.remove(p.obj);                 // se imanta: suelta y encaja (onRelease → acierto)
  });
}
const quitarAgarres = () => PZ.forEach((p) => app.grab.remove(p.obj));

/* ================================================================== */
/*  Cámara (pantalla y espectador): fija, con leve paralaje            */
/* ================================================================== */
const camE = { pos: new V3(1.6, 1.8, 2.4), mira: new V3(0, 1.05, -0.1), fov: 46, off: new THREE.Vector2(), par: new THREE.Vector2(), listo: false };
const MZ = MESA.fondo / 2 + 0.02, PTS_MESA = [[-1.34, MESA_Y, MZ], [1.34, MESA_Y, MZ], [-1.34, MESA_Y, -MZ], [1.34, MESA_Y, -MZ], [0, 1.34, -0.05]].map((a) => new V3(...a));
const PTS_MESA_V = [[-1, MESA_Y, MZ], [1, MESA_Y, MZ], [-1, MESA_Y, -MZ], [1, MESA_Y, -MZ]].map((a) => new V3(...a));
const PTS_MURO = [[-0.8, 2.12, -0.87], [0.8, 2.12, -0.87]].map((a) => new V3(...a));
const PTS_MOTOR = [[-0.48, MESA_Y, 0.2], [0.48, MESA_Y, 0.2], [-0.45, 1.36, -0.1], [0.45, 1.36, -0.1]].map((a) => new V3(...a));
const _m = new THREE.Matrix4(), _qc = new THREE.Quaternion(), ARRIBA = new V3(0, 1, 0);
/** Campo de visión vertical (grados) para que todos los puntos queden dentro del cuadro con márgenes. */
function fovPara(pos, mira, puntos, aspecto, lim) {
  _m.lookAt(pos, mira, ARRIBA); _qc.setFromRotationMatrix(_m).invert(); let t = 0.05;
  puntos.forEach((p) => { _v.copy(p).sub(pos).applyQuaternion(_qc); const z = Math.max(0.05, -_v.z); t = Math.max(t, Math.abs(_v.x) / z / aspecto / lim.x, _v.y > 0 ? _v.y / z / lim.arriba : -_v.y / z / lim.abajo); });
  return clamp(THREE.MathUtils.radToDeg(Math.atan(t)) * 2, 18, 96);
}
const camObj = { pos: new V3(), mira: new V3(), fov: 46, ox: 0, oy: 0 };
function objetivoCamara(t) {
  const r = app.lienzo.getBoundingClientRect(), asp = Math.max(0.2, r.width / Math.max(1, r.height)), vertical = asp < 0.82, o = camObj; o.ox = 0; o.oy = 0;
  const vaiven = MOV_REDUCIDO ? 0 : 1;
  if (E.fase === 'celebra') {
    if (vertical) { o.pos.set(0.55 + Math.sin(t * 0.5) * 0.25 * vaiven, 1.7, 1.9); o.mira.set(0, 1.08, -0.05); o.fov = fovPara(o.pos, o.mira, PTS_MOTOR, asp, { x: 0.9, arriba: 0.55, abajo: 0.6 }); }
    else { o.pos.set(0.85 + Math.sin(t * 0.5) * 0.3 * vaiven, 1.5, 1.25); o.mira.set(0, 1.07, -0.05); o.fov = fovPara(o.pos, o.mira, PTS_MOTOR, asp, { x: 0.62, arriba: 0.5, abajo: 0.62 }); }
  } else if (['jugando', 'cuenta', 'tutorial', 'nivel', 'fin', 'final'].includes(E.fase)) {
    if (vertical) { PTS_MESA_V.forEach((p, i) => { p.x = (i % 2 ? 1 : -1) * acomodo.extX; }); o.pos.set(-0.8, 3.7, 0); o.mira.set(0.03, MESA_Y, 0); o.fov = fovPara(o.pos, o.mira, PTS_MESA_V, asp, { x: 0.99, arriba: 0.7, abajo: 0.8 }); }
    else { o.pos.set(0, 2.5, 3.05); o.mira.set(0, 1.34, -0.45); o.fov = fovPara(o.pos, o.mira, PTS_MESA.concat(PTS_MURO), asp, { x: 0.9, arriba: 0.7, abajo: 0.84 }); }
  } else {                                                // entrada / atracción / espectador
    const atr = ui.enAtraccion();
    if (vertical) { o.pos.set(Math.sin(t * 0.16) * 0.7 * vaiven, 2.1, 2.9); o.mira.set(0, 1.15, -0.2); o.fov = fovPara(o.pos, o.mira, PTS_MESA, asp, { x: 0.96, arriba: 0.9, abajo: 0.9 }); o.oy = atr ? -0.06 : -0.2; }
    else { o.pos.set(0.5 + Math.sin(t * 0.14) * 1.0 * vaiven, 1.85 + Math.sin(t * 0.1) * 0.08 * vaiven, 2.25); o.mira.set(0, 1.15, -0.25); o.fov = fovPara(o.pos, o.mira, PTS_MESA, asp, { x: atr ? 0.86 : 0.56, arriba: 0.9, abajo: 0.9 }); o.ox = atr ? 0 : 0.17; }
  }
  return o;
}
function tickCamara(dt, t) {
  if (app.enVR) return; const o = objetivoCamara(t), k = camE.listo ? 1 - Math.exp(-dt * 2.8) : 1; camE.listo = true;
  camE.pos.lerp(o.pos, k); camE.mira.lerp(o.mira, k); camE.fov += (o.fov - camE.fov) * k; camE.off.x += (o.ox - camE.off.x) * k; camE.off.y += (o.oy - camE.off.y) * k;
  const conPar = !MOV_REDUCIDO && puntero.dentro && (jugando() || E.fase === 'cuenta'); camE.par.x += ((conPar ? puntero.nx : 0) - camE.par.x) * (1 - Math.exp(-dt * 3)); camE.par.y += ((conPar ? puntero.ny : 0) - camE.par.y) * (1 - Math.exp(-dt * 3));
  cam.position.copy(camE.pos); cam.up.copy(ARRIBA); cam.lookAt(camE.mira);
  if (camE.par.lengthSq() > 1e-6) { cam.position.addScaledVector(_v.set(1, 0, 0).applyQuaternion(cam.quaternion), camE.par.x * 0.05).addScaledVector(_v.set(0, 1, 0).applyQuaternion(cam.quaternion), -camE.par.y * 0.03); cam.lookAt(camE.mira); }
  if (Math.abs(cam.fov - camE.fov) > 0.01) { cam.fov = camE.fov; cam.updateProjectionMatrix(); }
  const W = app.lienzo.width, H = app.lienzo.height, ox = Math.round(-camE.off.x * W), oy = Math.round(-camE.off.y * H), v = cam.view;
  if (!ox && !oy) { if (v && v.enabled) cam.clearViewOffset(); } else if (!v || !v.enabled || v.offsetX !== ox || v.offsetY !== oy || v.fullWidth !== W || v.fullHeight !== H) cam.setViewOffset(W, H, ox, oy, W, H);
  cam.updateMatrixWorld(true);
}

/* ================================================================== */
/*  Interfaz 2D                                                        */
/* ================================================================== */
const ui = (() => {
  const raiz = h('div', { class: 're' }); app.capa.appendChild(raiz);
  const marca = cfg.marca.logo ? h('span', { class: 're-marca' }, h('img', { src: cfg.marca.logo, alt: cfg.marca.nombre })) : h('span', { class: 're-marca', text: cfg.marca.nombre });
  const nivel = h('span', { class: 're-nivel' }), relT = h('span', { class: 're-reloj__t', text: '0:00' }), relD = h('span', { class: 're-reloj__d', text: '.0' }), pen = h('div', { class: 're-pen', text: `+${J.penalizacion} s` });
  const reloj = h('div', { class: 're-reloj', role: 'timer', 'aria-label': 'Tiempo restante' }, [h('div', { class: 're-reloj__caja' }, [relT, relD]), pen]);
  const sig = h('div', { class: 're-sig' }); reloj.appendChild(sig);
  const pips = h('div', { class: 're-pips' }), cont = h('span', { class: 're-cont' }), err = h('span', { class: 're-err', html: ICO.error + '<span>0</span>' });
  const hud = h('div', { class: 're-hud' }, [h('div', { class: 're-hud__izq' }, h('div', { class: 're-chip' }, [marca, nivel])), reloj, h('div', { class: 're-hud__der' }, [h('div', { class: 're-chip' }, [pips]), h('div', { class: 're-chip' }, [cont, err])])]);
  const ficha = h('div', { class: 're-ficha', role: 'status', 'aria-live': 'polite' }, [h('div', { class: 're-ficha__ico', html: ICO.ok }), h('div', {}, [h('div', { class: 're-ficha__n' }), h('div', { class: 're-ficha__t' })]), h('div', { class: 're-ficha__num' })]);
  const tip = h('div', { class: 're-tip' }), cuenta = h('div', { class: 're-cuenta' });
  const salir = h('button', { type: 'button', class: 're-salir', 'aria-label': 'Salir del juego', html: ICO.salir + '<span>Salir</span>', onclick: () => { if (['jugando', 'cuenta'].includes(E.fase)) terminar('salida'); } });
  raiz.append(hud, cuenta, ficha, tip, salir);
  // tabla de la pantalla de atracción
  const atr = h('div', { class: 're-atr', 'aria-hidden': 'true' }); app.contenedor.appendChild(atr);
  let tFicha = null, ultimoSeg = -1, enMano = null;
  const listaTop = (top, yo, n = 5) => { const ol = h('ol', { class: 're-lb' }); for (let i = 0; i < n; i++) { const x = top[i]; ol.appendChild(x ? h('li', { class: x.id === yo ? 'is-yo' : '' }, [h('i', { text: String(i + 1) }), h('span', { text: x.nombre }), h('em', { text: (x.extra && x.extra.tiempoTxt) || '' }), h('b', { text: fmtNum(x.puntos) })]) : h('li', { class: 'is-vacio' }, [h('i', { text: String(i + 1) }), h('span', { text: i === 0 && !top.length ? 'Sé el primero del día' : 'Lugar disponible' }), h('em'), h('b', { text: '—' })])); } return ol; };
  const api = {
    raiz, listaTop,
    hud(b) { hud.classList.toggle('is-on', !!b); salir.classList.toggle('is-on', !!b); if (!b) { ficha.classList.remove('is-on'); tip.classList.remove('is-on'); } },
    preparar() { nivel.textContent = E.nivel.nombre || ''; pips.replaceChildren(...PZ.filter((p) => p.jugada).map(() => h('i'))); err.classList.remove('is-mal'); err.lastChild.textContent = '0'; api.progreso(); api.reloj(true); },
    progreso() { const n = E.colocadas; [...pips.children].forEach((x, i) => { x.classList.toggle('is-ok', i < n); x.classList.toggle('is-act', i === n && jugando()); }); cont.textContent = `Pieza ${Math.min(n + 1, E.total)} de ${E.total}`; err.lastChild.textContent = String(E.errores); err.classList.toggle('is-mal', E.errores > 0); },
    siguiente() { const a = actual(); let txt = ''; if (enMano) txt = `<b>${esc(enMano.nombre)}</b>`; else if (jugando() && a && a.jugada && (E.nivel.silueta || E.nivel.resaltar)) txt = `Siguiente: <b>${esc(a.nombre)}</b>`; else if (jugando() && a) txt = 'Tú decides cuál sigue'; sig.innerHTML = txt; },
    enMano(p) { enMano = p; api.siguiente(); },
    reloj(forzar) {
      const r = E.fase === 'jugando' ? restante() : E.fase === 'fin' || E.fase === 'celebra' ? Math.max(0, E.nivel.tiempo - E.tFin) : E.nivel.tiempo, txt = fmtT(r), i = txt.indexOf('.');
      relT.textContent = txt.slice(0, i); relD.textContent = txt.slice(i); reloj.classList.toggle('is-poco', r <= 20 && r > 10); reloj.classList.toggle('is-critico', r <= 10 && E.fase === 'jugando');
      const s = Math.ceil(r); if (s !== ultimoSeg || forzar) { ultimoSeg = s; taller.pantalla.tiempo(fmtT(r, false), r <= 10 ? '#ff8f86' : r <= 20 ? '#ffcf70' : '#eef2fc'); if (E.fase === 'jugando' && s <= 10 && s > 0) app.audio.play('tic'); if (app.enVR) app.hud.set({ tiempo: r }); }
    },
    penalizar() { api.progreso(); pen.classList.remove('is-on'); raiz.classList.remove('is-sacude'); void pen.offsetWidth; pen.classList.add('is-on'); raiz.classList.add('is-sacude'); },
    ficha(p) {
      if (!jugando() && E.fase !== 'celebra') return;
      if (app.enVR) { app.ui.toast(`${p.nombre}: ${p.paraQue}`, { tipo: 'ok', ms: J.segundosFicha * 1000 + 600 }); return; }
      ficha.children[1].children[0].textContent = p.nombre; ficha.children[1].children[1].textContent = p.paraQue; ficha.children[2].textContent = `${E.colocadas} / ${E.total}`;
      ficha.classList.add('is-on'); clearTimeout(tFicha); tFicha = setTimeout(() => ficha.classList.remove('is-on'), J.segundosFicha * 1000);
    },
    tip(p, x, y) { if (!p) { tip.classList.remove('is-on'); return; } tip.textContent = p.nombre; tip.classList.add('is-on'); const w = tip.offsetWidth; tip.style.transform = `translate(${clamp(x - w / 2, 8, window.innerWidth - w - 8)}px,${Math.max(8, y - 58)}px)`; },
    numero(txt, ya) { cuenta.replaceChildren(h('span', { class: ya ? 'is-ya' : '', text: txt })); },
    limpiarNumero() { cuenta.replaceChildren(); },
    tabla() { const top = app.datos.leaderboard.top(5); atr.replaceChildren(h('div', { class: 're-atr__t' }, [h('span', { text: T.mejores || 'Mejores del día' }), h('small', { text: 'Hoy' })]), listaTop(top, null)); taller.pantalla.set({ top, titulo: T.mejores || 'Mejores del día' }); },
    atraccion(b) { atr.classList.toggle('is-on', !!b); },
    enAtraccion: () => SOLO_ESPECTADOR || !!(lobby && lobby.el.classList.contains('is-atr')),
  };
  return api;
})();

/* ---------- ventanas ---------- */
let ovActual = null;
function abrirOv(contenido, clase = '') { cerrarOv(); const ov = h('div', { class: 're-ov ' + clase }, [h('div', { class: 're-ov__velo' }), contenido]); app.contenedor.appendChild(ov); requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('is-on'))); ov._iv = []; ovActual = ov; return ov; }
function cerrarOv() { const ov = ovActual; if (!ov) return; ovActual = null; ov._iv.forEach((x) => { clearInterval(x); clearTimeout(x); }); ov.classList.remove('is-on'); ov.classList.add('is-fuera'); setTimeout(() => ov.remove(), 420); }
const marcaDOM = () => (cfg.marca.logo ? h('span', { class: 're-marca' }, h('img', { src: cfg.marca.logo, alt: cfg.marca.nombre })) : h('span', { class: 're-marca', text: cfg.marca.nombre }));
let panelVR = null; const cerrarPanelVR = () => { if (panelVR) { panelVR.cerrar(); panelVR = null; } };

/* ================================================================== */
/*  Flujo: entrada → nivel → tutorial → 3-2-1 → juego → final          */
/* ================================================================== */
let lobby = null, avisoIna = null;
function cerrarLobby() { if (lobby) { lobby.cerrar(); lobby = null; } }
function limpiar() { cancelarTodo(); cerrarOv(); cerrarPanelVR(); cerrarAviso(); quitarAgarres(); arrastre = null; sobre = null; sombraMano.visible = false; aroPista.visible = false; destello.visible = false; ui.limpiarNumero(); ui.hud(false); ui.enMano(null); app.hud.mostrar(false); app.lienzo.style.cursor = ''; E.giroMeta = 0; PZ.forEach((p) => { p.fantasma.visible = false; p.obj.scale.setScalar(1); }); }

function irLobby() {
  limpiar(); E.fase = 'lobby'; E.visitante = null; E.modo = 'pantalla'; E.giro = 0; app.audio.ambiente(false); app.inicio(app._inicio);
  PZ.forEach((p) => { p.jugada = true; }); repartir(false); luzSoporte(P_COLOR, null); ui.tabla(); taller.pantalla.set({ sub: 'Arma el motor', pie: 'y gana al reloj' }); taller.pantalla.tiempo(fmtT(NIVELES[J.nivel].tiempo, false)); iniciarDemo();
  if (SOLO_ESPECTADOR) { ui.atraccion(true); if (!document.querySelector('.re-esp')) { app.contenedor.appendChild(h('div', { class: 're-esp' }, [h('h1', { class: 're-h1', text: T.titulo }), h('p', { class: 're-p', text: (cfg.textos.espectador || 'Pide tu turno al personal del stand y pon tu nombre en la tabla.') })])); if (cfg.pie) app.contenedor.appendChild(h('div', { class: 're-pie', text: cfg.pie })); } return; }
  cerrarLobby();
  lobby = showLobby({ config: cfg, app,
    onPantalla: (v) => { cerrarLobby(); comenzar('pantalla', v); },
    onEntrarVR: async (v) => { const ok = await app.entrarVR(); if (ok) { cerrarLobby(); comenzar('vr', v); } else app.ui.toast('No fue posible iniciar los lentes. Revisa que estén conectados e inténtalo de nuevo.', { tipo: 'mal', ms: 4200 }); },
  });
}
function comenzar(modo, visitante) {
  limpiar(); E.demo = false; E.modo = modo; E.visitante = visitante || null; E.ultimaEntrada = performance.now(); ui.atraccion(false);
  PZ.forEach((p) => { p.jugada = true; }); repartir(false); luzSoporte(P_COLOR, null);
  if (J.elegirNivel && Object.keys(NIVELES).length > 1) pantallaNivel(); else { fijarNivel(J.nivel); pantallaTutorial(); }
}
function fijarNivel(id) {
  E.nivelId = NIVELES[id] ? id : J.nivel; E.nivel = NIVELES[E.nivelId]; const lista = E.nivel.piezas;
  PZ.forEach((p) => { p.jugada = !Array.isArray(lista) || lista.includes(p.id); }); E.total = PZ.filter((p) => p.jugada).length;
  E.idx = 0; E.errores = 0; E.colocadas = 0; E.penal = 0; E.tFin = 0; repartir(false); ui.preparar();
}
function pantallaNivel() {
  E.fase = 'nivel'; const ids = Object.keys(NIVELES);
  const elegir = (id) => { if (E.fase !== 'nivel') return; app.audio.play('clic'); cerrarOv(); cerrarPanelVR(); fijarNivel(id); pantallaTutorial(); };
  if (E.modo === 'vr') { panelVR = app.ui.panel({ etiqueta: cfg.marca.nombre, titulo: 'Elige tu nivel', texto: ids.map((id) => `${NIVELES[id].nombre}: ${NIVELES[id].descripcion}`).join('\n'), ancho: 1.15, posicion: [0, 1.62, -0.62], botones: ids.map((id) => ({ texto: NIVELES[id].nombre, primario: id === J.nivel, onClick: () => elegir(id) })) }); luego(40, () => { if (E.fase === 'nivel') elegir(J.nivel); }); return; }
  const nombre = E.visitante && E.visitante.nombre ? String(E.visitante.nombre).trim().split(/\s+/)[0] : '';
  const ov = abrirOv(h('div', { class: 're-card', role: 'dialog', 'aria-label': 'Elige tu nivel' }, [
    h('div', { class: 're-card__top' }, [marcaDOM(), h('span', { class: 're-et', text: T.etiqueta || 'Reto de ensamble' })]),
    h('h1', { class: 're-h1', text: nombre ? `${nombre}, elige tu nivel` : 'Elige tu nivel' }),
    h('p', { class: 're-p', text: 'Los niveles difíciles dan más puntos para la tabla del día.' }),
    h('div', { class: 're-niveles' }, ids.map((id, i) => { const n = NIVELES[id]; return h('button', { type: 'button', class: 're-nivelbtn' + (id === J.nivel ? ' is-rec' : ''), 'data-nivel': id, onclick: () => elegir(id) }, [h('div', { class: 're-barras' }, [0, 1, 2].map((k) => h('i', { class: k <= i * 2 / Math.max(1, ids.length - 1) ? 'is-on' : '' }))), h('b', { text: n.nombre }), h('span', { text: n.descripcion }), h('em', { text: `${fmtT(n.tiempo, false)} min · puntos ×${n.multiplicador || 1}` })]); })),
    h('div', { class: 're-nota', text: 'Si no eliges, volvemos al inicio en unos segundos.' }),
  ]));
  ov._iv.push(setTimeout(() => { if (E.fase === 'nivel') irLobby(); }, 60000));
}
function pantallaTutorial() {
  E.fase = 'tutorial'; const seg = Number(J.tutorial) || 0; if (seg <= 0) { cuentaRegresiva(); return; }
  const listo = () => { if (E.fase !== 'tutorial') return; app.audio.play('clic'); cerrarOv(); cerrarPanelVR(); cuentaRegresiva(); };
  if (E.modo === 'vr') { panelVR = app.ui.panel({ etiqueta: 'Así se juega', titulo: 'Toma, lleva y encaja', texto: `Apunta a una pieza y mantén presionado el gatillo o el botón lateral para tomarla.\nLlévala al soporte: cuando está cerca de su lugar se imanta sola.\nUna pieza equivocada rebota y suma ${J.penalizacion} segundos.`, ancho: 1.15, posicion: [0, 1.62, -0.62], botones: [{ texto: 'Comenzar', onClick: listo }] }); luego(seg, listo); return; }
  const tactil = window.matchMedia && window.matchMedia('(pointer: coarse)').matches, barra = h('i');
  const ov = abrirOv(h('div', { class: 're-card', role: 'dialog', 'aria-label': 'Así se juega' }, [
    h('div', { class: 're-card__top' }, [h('span', { class: 're-et', text: 'Así se juega' }), h('span', { class: 're-et', text: `${E.nivel.nombre} · ${fmtT(E.nivel.tiempo, false)}` })]),
    h('h1', { class: 're-h1', text: `Arma el motor en ${E.total} piezas` }),
    h('div', { class: 're-tut' }, [
      ['1', 'Toma la pieza', tactil ? 'Mantén el dedo sobre una pieza y arrástrala.' : 'Haz clic sobre una pieza y arrástrala sin soltar.'],
      ['2', E.nivel.silueta ? 'Llévala a la silueta' : 'Llévala al soporte', 'Cuando está cerca de su lugar se imanta y encaja sola.'],
      ['3', 'Respeta el orden', `Una pieza equivocada rebota y suma ${J.penalizacion} segundos.`],
    ].map(([n, t, d]) => h('div', { class: 're-paso' }, [h('div', { class: 're-demo re-demo--' + n }, [h('div', { class: 're-demo__hueco' }), h('div', { class: 're-demo__pieza' }), h('div', { class: 're-demo__dedo' })]), h('b', { text: t }), h('span', { text: d })]))),
    h('div', { class: 're-prog' }, barra),
    h('button', { type: 'button', class: 're-btn', 'data-accion': 'comenzar', text: 'Comenzar ya', onclick: listo }),
  ]));
  barra.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: seg * 1000, fill: 'forwards', easing: 'linear' });
  ov._iv.push(setTimeout(listo, seg * 1000));
}
function cuentaRegresiva() {
  E.fase = 'cuenta'; ui.hud(E.modo !== 'vr'); ui.preparar(); ui.siguiente(); app.audio.ambiente(true);
  let etVR = null; const quitarVR = () => { if (etVR) { etVR.cerrar(); etVR = null; } };
  const paso = (n) => { if (E.fase !== 'cuenta') { quitarVR(); return; }
    if (E.modo === 'vr') { quitarVR(); etVR = app.ui.etiqueta({ texto: n > 0 ? String(n) : '¡Ya!', posicion: [0, 1.6, -0.5], alto: 0.3 }); } else ui.numero(n > 0 ? String(n) : '¡Ya!', n === 0);
    if (n > 0) { app.audio.play('tic'); app.audio.play('aviso', { volumen: 0.5 }); app.haptic('ambas', 0.4, 40); luego(0.85, () => paso(n - 1)); }
    else { app.audio.play('inicio'); app.haptic('ambas', 0.8, 120); empezar(); luego(0.8, () => { quitarVR(); ui.limpiarNumero(); }); } };
  paso(3);
}
function empezar() {
  E.fase = 'jugando'; E.t0 = performance.now(); E.penal = 0; E.ultimaEntrada = performance.now(); luzSoporte(P_COLOR, 'ambar');
  if (E.modo === 'vr') { app.hud.set({ tiempo: E.nivel.tiempo, texto: '', puntos: null, progreso: 0 }); app.hud.mostrar(true); PZ.forEach(registrarAgarre); }
  taller.pantalla.set({ sub: `Pieza 1 de ${E.total}`, pie: E.nivel.nombre });
  avanzar(); ui.progreso();
}
function puntaje(motivo) {
  const mult = Number(E.nivel.multiplicador) || 1, sobra = motivo === 'completado' ? Math.max(0, Math.min(E.nivel.tiempo, E.nivel.tiempoBase || E.nivel.tiempo) - E.tFin) : 0;
  return Math.max(0, Math.round((E.colocadas * J.puntosPorPieza + sobra * J.puntosPorSegundo) * mult - E.errores * J.puntosPorError));
}
function terminar(motivo) {
  if (!['jugando', 'cuenta', 'tutorial', 'nivel'].includes(E.fase)) return;
  const enJuego = E.fase === 'jugando'; E.tFin = enJuego ? Math.min(E.nivel.tiempo, transcurrido()) : 0;
  const modo = E.modo, reg = E.visitante, silencioso = motivo === 'reinicio' || motivo === 'inactividad' || motivo === 'salida';
  if (arrastre) { const p = arrastre.p; arrastre = null; sombraMano.visible = false; if (p.estado === 'mano') { p.obj.position.copy(p.reposo.pos); p.obj.quaternion.copy(p.reposo.quat); p.estado = 'mesa'; } }
  quitarAgarres(); cerrarAviso(); ui.enMano(null); PZ.forEach((p) => { p.fantasma.visible = false; }); aroPista.visible = false;
  if (!enJuego) { irLobby(); return; }
  E.fase = motivo === 'completado' ? 'celebra' : 'fin'; ui.reloj(true); app.audio.ambiente(false);
  const puntos = puntaje(motivo), datos = { modo, motivo, duracion: Math.round(E.tFin), puntos, nivel: E.nivelId, errores: E.errores, piezas: E.colocadas, tiempo: Math.round(E.tFin * 10) / 10 };
  if (reg) { datos.nombre = reg.nombre || ''; datos.registro = reg.id; }
  app.datos.savePlay(datos);
  if (silencioso) { if (app.enVR) app.salirVR(); irLobby(); return; }
  // una partida sin puntos no entra a la tabla de mejores
  const lugar = puntos <= 0 ? { id: null, posicion: 0 } : app.datos.leaderboard.add(reg && reg.nombre ? reg.nombre : 'Visitante', puntos, { tiempoTxt: motivo === 'completado' ? fmtT(E.tFin) : `${E.colocadas}/${E.total} piezas`, tiempo: datos.tiempo, errores: E.errores, nivel: E.nivelId });
  ui.tabla(); taller.pantalla.set({ yo: lugar.id, sub: motivo === 'completado' ? `${fmtNum(puntos)} pts` : 'Tiempo agotado', pie: lugar.posicion ? `Lugar ${lugar.posicion} de hoy` : 'Inténtalo otra vez' });
  const res = { motivo, puntos, lugar, tiempo: E.tFin, errores: E.errores, colocadas: E.colocadas, total: E.total, nivel: E.nivel, nombre: reg && reg.nombre };
  if (motivo === 'completado') {
    luzSoporte(VERDE, 'verde'); E.giroMeta = 26; app.audio.play('exito'); sonidoMotor(4.4); lanzarConfeti(); app.haptic('ambas', 1, 300); vibrar([60, 40, 60, 40, 140]);
    if (app.enVR) { app.hud.set({ texto: '¡Motor armado!', tiempo: null }); panelVR = app.ui.panel({ etiqueta: lugar.posicion ? `Lugar ${lugar.posicion} de hoy` : '', titulo: `¡Motor armado en ${fmtT(E.tFin)}!`, texto: `${fmtNum(puntos)} puntos. Quítate los lentes para ver la tabla de mejores.`, ancho: 1.1, posicion: [0, 1.66, -0.62] }); }
    luego(app.enVR ? 6 : 4.2, () => pantallaFinal(res));
  } else {
    luzSoporte(ROJO, 'rojo'); app.audio.play('fin'); app.haptic('ambas', 0.8, 250); vibrar(200);
    if (app.enVR) panelVR = app.ui.panel({ titulo: T.finTiempoTitulo || 'Se acabó el tiempo', texto: `Colocaste ${E.colocadas} de ${E.total} piezas. Quítate los lentes para ver tu resultado.`, ancho: 1.1, posicion: [0, 1.66, -0.62] }); else app.ui.toast(T.finTiempoTitulo || 'Se acabó el tiempo', { tipo: 'mal', ms: 1800 });
    luego(app.enVR ? 4 : 1.8, () => pantallaFinal(res));
  }
}
async function pantallaFinal(res) {
  if (E.fase !== 'celebra' && E.fase !== 'fin') return; const celebra = E.fase === 'celebra';
  cerrarPanelVR(); app.hud.mostrar(false); if (app.enVR) { saliendoVR = true; await app.salirVR(); saliendoVR = false; }
  E.fase = celebra ? 'celebra' : 'final'; ui.hud(false);
  const ok = res.motivo === 'completado', nombre = res.nombre ? String(res.nombre).trim().split(/\s+/)[0] : '';
  let s = Number(J.segundosFinal) || 25; const nota = h('div', { class: 're-nota' }), pinta = () => { nota.textContent = `Regresamos al inicio en ${s} s`; }; pinta();
  const volver = () => { if (E.fase !== 'final' && E.fase !== 'celebra') return; app.audio.play('clic'); irLobby(); };
  const titulo = ok ? (nombre ? (T.finTitulo || '¡Motor armado!').replace('!', `, ${nombre}!`) : (T.finTitulo || '¡Motor armado!')) : (T.finTiempoTitulo || 'Se acabó el tiempo');
  const ov = abrirOv(h('div', { class: 're-card', role: 'dialog', 'aria-label': titulo }, [
    h('div', { class: 're-card__top' }, [marcaDOM(), h('span', { class: 're-et', text: `Nivel ${res.nivel.nombre}` })]),
    h('div', { class: 're-final' }, [
      h('div', { class: 're-col' }, [
        h('h1', { class: 're-h1', text: titulo }),
        h('p', { class: 're-p', text: ok ? ((cfg.producto && cfg.producto.remate) || '') : `Colocaste ${res.colocadas} de ${res.total} piezas. ¡Inténtalo otra vez!` }),
        h('div', {}, [h('div', { class: 're-sub', text: 'Tu puntaje' }), h('div', { class: 're-puntos', 'data-puntos': res.puntos, html: `${esc(fmtNum(res.puntos))}<small>${esc(cfg.mejores.sufijo || 'pts')}</small>` })]),
        res.lugar.posicion ? h('div', { class: 're-lugar', 'data-lugar': res.lugar.posicion, html: ICO.copa + `<span>Lugar ${res.lugar.posicion} de hoy</span>` }) : null,
        h('div', { class: 're-stats' }, [[ok ? 'Tiempo' : 'Piezas', ok ? fmtT(res.tiempo) : `${res.colocadas}/${res.total}`], ['Errores', String(res.errores)], ['Bono nivel', `×${res.nivel.multiplicador || 1}`]].map(([a, b]) => h('div', { class: 're-stat' }, [h('span', { text: a }), h('b', { text: b })]))),
      ]),
      h('div', { class: 're-col' }, [
        h('div', { class: 're-sub', text: T.mejores || 'Mejores del día' }), ui.listaTop(app.datos.leaderboard.top(5), res.lugar.id),
        h('button', { type: 'button', class: 're-btn', 'data-accion': 'siguiente', text: T.siguiente || 'Siguiente jugador', onclick: volver }), nota,
      ]),
    ]),
  ]));
  if (cfg.pie) ov.appendChild(h('div', { class: 're-pie', text: cfg.pie }));
  ov._iv.push(setInterval(() => { s--; pinta(); if (s <= 0) volver(); }, 1000));
}

/* ---------- inactividad ---------- */
function cerrarAviso() { if (avisoIna) { clearInterval(avisoIna.iv); avisoIna.ov.classList.remove('is-on'); avisoIna.ov.classList.add('is-fuera'); const o = avisoIna.ov; setTimeout(() => o.remove(), 400); avisoIna = null; } }
function abrirAviso() {
  let s = cfg.avisoInactividad || 10; const n = h('div', { class: 're-puntos', style: 'text-align:center', text: String(s) }), seguir = () => { E.ultimaEntrada = performance.now(); cerrarAviso(); };
  const ov = h('div', { class: 're-ov', style: 'z-index:26' }, [h('div', { class: 're-ov__velo' }), h('div', { class: 're-card re-card--angosta', role: 'alertdialog', 'aria-label': T.sigues }, [n, h('h2', { class: 're-h1', style: 'text-align:center;font-size:28px', text: T.sigues }), h('p', { class: 're-p', style: 'text-align:center', text: T.siguesTexto }), h('button', { type: 'button', class: 're-btn', 'data-accion': 'seguir', text: T.continuar, onclick: seguir })])]);
  app.contenedor.appendChild(ov); requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('is-on')));
  avisoIna = { ov, iv: setInterval(() => { s--; n.textContent = String(Math.max(0, s)); if (s <= 0) { cerrarAviso(); terminar('inactividad'); } }, 1000) };
}

/* ---------- personal del stand ---------- */
let saliendoVR = false;
app.on('reiniciar', () => { if (document.querySelector('.s360vr-ov input:focus')) return; if (E.fase === 'jugando') terminar('reinicio'); else { if (app.enVR) app.salirVR(); irLobby(); } app.ui.toast('Juego reiniciado', { ms: 1500 }); });
app.on('vr:fin', () => { if (saliendoVR) return; if (['jugando', 'cuenta', 'tutorial', 'nivel'].includes(E.fase) && E.modo === 'vr') terminar('salida'); });
{ const esq = h('div', { class: 's360vr-esquina s360vr-esquina--der', 'aria-hidden': 'true' }); app.contenedor.appendChild(esq); let t = null;
  esq.addEventListener('pointerdown', () => { t = setTimeout(() => menuPersonal({ config: cfg, app, onReiniciar: () => app.emit('reiniciar', { origen: 'menu' }) }), 3000); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => esq.addEventListener(e, () => clearTimeout(t))); }
// la tabla se actualiza si otra pantalla del mismo equipo guarda un puntaje (o si el personal borra los datos)
try { if (typeof BroadcastChannel !== 'undefined') { const bc = new BroadcastChannel(app.datos.clave('bus')); bc.onmessage = () => ui.tabla(); } } catch (e) { /* sin canal */ }
window.addEventListener('storage', (ev) => { if (ev.key && ev.key.startsWith(`s360:${cfg.id}:`)) ui.tabla(); });

/* ================================================================== */
/*  Demostración: el motor se arma solo (entrada y modo espectador)    */
/* ================================================================== */
function iniciarDemo() { E.demo = true; E.idx = 0; E.giroMeta = 0; luego(1.6, pasoDemo); }
function pasoDemo() {
  if (!E.demo || E.fase !== 'lobby') return;
  if (E.idx < PZ.length) { const p = PZ[E.idx++]; if (E.idx <= PZ.length) taller.pantalla.set({ sub: p.nombre, pie: `Pieza ${E.idx} de ${PZ.length}` }); encajar(p, { arco: 0.16, lento: 1.7, silencio: true, alTerminar: () => { if (E.demo && E.idx >= PZ.length && PZ.every((x) => x.estado === 'puesta')) { luzSoporte(VERDE, 'verde'); E.giroMeta = 22; taller.pantalla.set({ sub: 'Motor armado', pie: '¿Lo armas más rápido?' }); luego(5.5, () => { if (!E.demo || E.fase !== 'lobby') return; E.giroMeta = 0; luzSoporte(P_COLOR, null); luego(1.0, () => { if (!E.demo || E.fase !== 'lobby') return; repartir(true); E.idx = 0; taller.pantalla.set({ sub: 'Arma el motor', pie: 'y gana al reloj' }); luego(2.2, pasoDemo); }); }); } } }); if (E.idx < PZ.length) luego(1.35, pasoDemo); }
}

/* ================================================================== */
/*  Cuadro a cuadro                                                    */
/* ================================================================== */
const _c = new THREE.Color();
app.onUpdate((dt, t) => {
  // la cámara va primero: el kit recoloca su cámara de espectador en cada cuadro y el arrastre necesita la nuestra ya puesta
  tickCamara(dt, t);
  for (let i = agenda.length - 1; i >= 0; i--) if (agenda[i].t <= t) { const a = agenda.splice(i, 1)[0]; try { a.fn(); } catch (e) { console.error('[reto]', e); } }
  // reloj
  if (E.fase === 'jugando') {
    ui.reloj(); if (app.enVR) { const a = actual(); app.hud.set({ texto: a && (E.nivel.silueta || E.nivel.resaltar) ? `Siguiente: ${a.nombre}` : `Pieza ${Math.min(E.colocadas + 1, E.total)} de ${E.total}`, progreso: E.colocadas / Math.max(1, E.total) }); }
    taller.pantalla.set({ sub: `Pieza ${Math.min(E.colocadas + 1, E.total)} de ${E.total}` });
    if (restante() <= 0) terminar('tiempo');
    else if (!app.enVR && cfg.inactividad && !avisoIna && (performance.now() - E.ultimaEntrada) / 1000 > cfg.inactividad) abrirAviso();
  }
  tickArrastre(dt); tickVR();
  // silueta de la pieza en turno: entra una y otra vez para mostrar dónde y cómo va
  const a = actual(), verSilueta = E.fase === 'jugando' && E.nivel.silueta && a && a.jugada;
  PZ.forEach((p) => { const v = verSilueta && p === a; if (p.fantasma.visible !== v) p.fantasma.visible = v; });
  if (verSilueta) { const k = (t * 0.62) % 1, e = suave(clamp(k / 0.7, 0, 1)); a.fantasma.position.copy(a.centro).addScaledVector(a.entrada, 1 - e); matFantasma.opacity = (0.3 + 0.16 * Math.sin(t * 5) ** 2) * (k > 0.88 ? (1 - k) / 0.12 : Math.min(1, k / 0.1)) + 0.06; }
  // aro bajo la siguiente pieza (nivel con pistas)
  const verAro = E.fase === 'jugando' && E.nivel.resaltar && a && a.jugada && a.estado === 'mesa';
  aroPista.visible = !!verAro; if (verAro) { aroPista.position.set(a.obj.position.x, MESA_Y + 0.004, a.obj.position.z); const s = (a.radio + 0.045) * (1 + 0.07 * Math.sin(t * 5)); aroPista.scale.set(s, 1, s); aroPista.material.opacity = 0.6 + 0.35 * Math.sin(t * 5); }
  // pieza bajo el cursor: se levanta apenas
  PZ.forEach((p) => { if (p.estado !== 'mesa') return; const m = p === sobre && jugando() ? 1 : 0; if (Math.abs(p.levita - m) > 0.002 || m) { p.levita += (m - p.levita) * (1 - Math.exp(-dt * 14)); p.obj.position.y = p.reposo.pos.y + p.levita * 0.014; } });
  // motor en marcha
  E.giro += (E.giroMeta - E.giro) * (1 - Math.exp(-dt * 1.3)); if (E.giro > 0.02) { giratorias.forEach((x) => { x.rotation.z += E.giro * dt; }); if (app.enVR && (t * 8 | 0) !== ((t - dt) * 8 | 0)) app.sombras.actualizar(); }
  // luces del soporte
  led.color.lerp(led.meta, 1 - Math.exp(-dt * 8)); led.pulso = Math.max(0, led.pulso - dt * 2.4); _c.copy(led.color).lerp(VERDE, led.pulso * 0.8);
  taller.soporte.userData.led.color.copy(_c); taller.soporte.userData.resplandor.color.copy(_c); taller.soporte.userData.resplandor.opacity = 0.42 + 0.14 * Math.sin(t * 2.2) + led.pulso * 0.4;
  tickConfeti(dt);
  if (E.fase === 'lobby') ui.atraccion(ui.enAtraccion());
});

/* ---------- utilidades para pruebas y soporte (consola: RETO.estado()) ---------- */
window.RETO = {
  app, config: cfg,
  estado: () => ({ fase: E.fase, modo: E.modo, nivel: E.nivelId, idx: E.idx, siguiente: actual() ? actual().id : null, errores: E.errores, colocadas: E.colocadas, total: E.total, restante: Math.round(restante() * 10) / 10, transcurrido: Math.round(transcurrido() * 10) / 10 }),
  piezas: () => PZ.map((p) => { const s = aPantalla(p.obj.position); return { id: p.id, nombre: p.nombre, estado: p.estado, jugada: p.jugada, x: Math.round(s.x), y: Math.round(s.y), r: Math.round(radioPx(p)) }; }),
  /** Punto de la pantalla donde hay que soltar la pieza (sobre el plano de arrastre). */
  destino: (id) => { const p = PZ.find((x) => x.id === id) || actual(); if (!p) return null; const s = aPantalla(new V3(p.aW.x, p.reposo.pos.y + ALTURA_AGARRE, p.aW.z)); return { id: p.id, x: Math.round(s.x), y: Math.round(s.y) }; },
  puntoMesa: (x, z) => { const s = aPantalla(new V3(x, MESA_Y + ALTURA_AGARRE, z)); return { x: Math.round(s.x), y: Math.round(s.y) }; },
  acortarTiempo: (seg) => { E.penal = Math.max(E.penal, E.nivel.tiempo - (performance.now() - E.t0) / 1000 - seg); },
  stats: () => app.stats(),
  /** Posición en el mundo de una pieza y de su lugar en el soporte (pruebas con lentes). */
  mundo: (id) => { const p = PZ.find((x) => x.id === id) || actual(); if (!p) return null; const w = p.obj.getWorldPosition(new V3()); return { id: p.id, estado: p.estado, pos: w.toArray(), lugar: [p.aW.x, p.aW.y, p.aW.z] }; },
  mapa: (x, y, alto) => { const v = puntoPlano(x, y, alto, new V3()); return v && [v.x, v.y, v.z]; }, arrastre: () => arrastre && { meta: arrastre.meta.toArray(), off: arrastre.off.toArray(), y: arrastre.y, px: puntero.x, py: puntero.y, pos: arrastre.p.obj.position.toArray() },
  /** Solo para capturas de control de calidad: salta directo al juego. */
  saltar: (nivel = J.nivel) => { cerrarLobby(); limpiar(); E.demo = false; E.modo = 'pantalla'; E.visitante = null; ui.atraccion(false); fijarNivel(nivel); E.fase = 'cuenta'; ui.hud(true); ui.preparar(); empezar(); },
};

irLobby();
