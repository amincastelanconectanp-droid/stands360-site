/* =====================================================================
   Reto de ensamble · escena del taller
   Estación de trabajo: mesa, soporte de ensamble, tablero de herramientas,
   lámpara, pantalla del taller (cronómetro y mejores del día) y marca en el muro.
   Todo procedural (sin archivos externos). No hace falta editar este archivo
   para personalizar: los textos y colores salen de config.js.
   ===================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as M from '../kit/s360models.js';

const PI = Math.PI;
const FUENTE = 'Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

/* Medidas de la estación (metros) */
export const MESA = { ancho: 2.6, fondo: 1.2, alto: 0.9, tapete: 0.004 };
export const MESA_Y = MESA.alto + MESA.tapete;            // superficie donde descansan las piezas
export const SOPORTE = { x: 0, z: -0.05, ancho: 0.74, fondo: 0.36, alto: 0.03 };
export const MURO_Z = -0.93;

/* ---- utilidades de geometría ---- */
function g(geo, { p = [0, 0, 0], r = [0, 0, 0], s = null } = {}) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), s ? new THREE.Vector3(...(Array.isArray(s) ? s : [s, s, s])) : new THREE.Vector3(1, 1, 1));
  geo.applyMatrix4(m); return geo;
}
const caja = (w, h, d, radio = 0.004, t) => g(radio > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(radio, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), t);
const cil = (r, h, segs = 20, t) => g(new THREE.CylinderGeometry(r, r, h, segs), t);
function malla(geos, material, { sombra = true, recibe = true, nombre = '' } = {}) {
  const lista = geos.map((x) => (x.index ? x.toNonIndexed() : x)); lista.forEach((x) => { Object.keys(x.attributes).forEach((k) => { if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); }); });
  const me = new THREE.Mesh(lista.length === 1 ? lista[0] : mergeGeometries(lista, false), material); me.castShadow = sombra; me.receiveShadow = recibe; me.name = nombre; return me;
}
function lienzo(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function textura(cv, { rep = null, srgb = true } = {}) { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
function azar(semilla) { let s = semilla >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ================================================================== */
/*  Pantalla del taller: cronómetro grande + mejores del día           */
/* ================================================================== */
function crearPantalla(cfg) {
  const W = 1280, H = 720, grupo = new THREE.Group(); grupo.name = 'pantallaTaller';
  const ancho = 1.5, alto = ancho * H / W, P = cfg.marca.colores.primario, A = cfg.marca.colores.acento;
  // marco
  grupo.add(malla([caja(ancho + 0.05, alto + 0.05, 0.035, 0.008)], new THREE.MeshStandardMaterial({ color: '#0d0f13', roughness: 0.35, metalness: 0.4 }), { nombre: 'marcoPantalla' }));
  grupo.add(malla([caja(0.12, 0.1, 0.05, 0.004, { p: [0, 0, -0.03] })], M.mat.aceroOscuro(), { sombra: false }));
  const cv = lienzo(W, H, () => {}), c = cv.getContext('2d'), tx = textura(cv);
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); cara.position.z = 0.0185; cara.name = 'caraPantalla'; grupo.add(cara);
  // cronómetro: lienzo aparte (se actualiza seguido, es pequeño)
  const TW = 512, TH = 256, cvT = lienzo(TW, TH, () => {}), ct = cvT.getContext('2d'), txT = textura(cvT);
  const reloj = new THREE.Mesh(new THREE.PlaneGeometry(ancho * 0.4, ancho * 0.4 * TH / TW), new THREE.MeshBasicMaterial({ map: txT, toneMapped: false, transparent: true })); reloj.position.set(ancho * 0.265, 0.03, 0.0195); reloj.name = 'relojPantalla'; grupo.add(reloj);
  // resplandor de la pantalla sobre el muro
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(ancho * 1.5, alto * 1.7), new THREE.MeshBasicMaterial({ map: textura(lienzo(128, 128, (x) => { const gr = x.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(120,160,255,0.34)'); gr.addColorStop(1, 'rgba(120,160,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); })), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); halo.position.z = -0.012; halo.raycast = () => {}; grupo.add(halo);

  const estado = { top: [], yo: null, titulo: 'Mejores del día', sub: '', pie: '' };
  function tabla() {
    c.fillStyle = '#070b16'; c.fillRect(0, 0, W, H);
    const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, 'rgba(79,125,255,0.16)'); gr.addColorStop(1, 'rgba(79,125,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    // encabezado
    c.fillStyle = '#eef2fc'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `800 44px ${FUENTE}`; c.fillText(String(cfg.marca.nombre).toUpperCase(), 56, 70);
    c.fillStyle = '#8fb0ff'; c.font = `700 26px ${FUENTE}`; c.textAlign = 'right'; c.fillText(String(cfg.textos.etiqueta || 'Reto de ensamble').toUpperCase(), W - 56, 70);
    c.fillStyle = P; c.fillRect(56, 112, 96, 6); c.fillStyle = 'rgba(143,176,255,0.22)'; c.fillRect(152, 114, W - 208, 2);
    // lista
    c.textAlign = 'left'; c.fillStyle = '#a3afcf'; c.font = `700 26px ${FUENTE}`; c.fillText(String(estado.titulo).toUpperCase(), 56, 166);
    const x0 = 56, wL = 650, y0 = 200, hF = 84;
    for (let i = 0; i < 5; i++) {
      const it = estado.top[i], y = y0 + i * (hF + 12), yo = it && estado.yo && it.id === estado.yo;
      c.beginPath(); c.roundRect(x0, y, wL, hF, 18); c.fillStyle = yo ? 'rgba(79,125,255,0.30)' : 'rgba(143,176,255,0.07)'; c.fill(); c.strokeStyle = yo ? P : 'rgba(143,176,255,0.20)'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.arc(x0 + 46, y + hF / 2, 26, 0, 7); c.fillStyle = i === 0 ? A : 'rgba(79,125,255,0.30)'; c.fill();
      c.fillStyle = i === 0 ? '#1a1404' : '#eef2fc'; c.font = `800 28px ${FUENTE}`; c.textAlign = 'center'; c.fillText(String(i + 1), x0 + 46, y + hF / 2 + 2);
      c.textAlign = 'left';
      if (it) { c.fillStyle = '#eef2fc'; c.font = `700 34px ${FUENTE}`; c.fillText(it.nombre, x0 + 92, y + hF / 2 + 2, wL - 290);
        c.textAlign = 'right'; c.font = `800 36px ${FUENTE}`; c.fillText(Number(it.puntos).toLocaleString('es-MX'), x0 + wL - 24, y + hF / 2 + 2);
        if (it.extra && it.extra.tiempoTxt) { c.fillStyle = '#a3afcf'; c.font = `600 24px ${FUENTE}`; c.fillText(it.extra.tiempoTxt, x0 + wL - 170, y + hF / 2 + 3); } }
      else { c.fillStyle = 'rgba(163,175,207,0.45)'; c.font = `600 28px ${FUENTE}`; c.fillText('Lugar disponible', x0 + 92, y + hF / 2 + 2); }
    }
    // columna del reloj
    const xr = x0 + wL + 44, wr = W - xr - 56;
    c.beginPath(); c.roundRect(xr, 150, wr, 430, 24); c.fillStyle = 'rgba(4,7,14,0.72)'; c.fill(); c.strokeStyle = 'rgba(143,176,255,0.24)'; c.lineWidth = 2; c.stroke();
    c.textAlign = 'center'; c.fillStyle = '#a3afcf'; c.font = `700 24px ${FUENTE}`; c.fillText('TIEMPO', xr + wr / 2, 196);
    if (estado.sub) { c.fillStyle = '#eef2fc'; c.font = `700 30px ${FUENTE}`; c.fillText(estado.sub, xr + wr / 2, 476, wr - 40); }
    if (estado.pie) { c.fillStyle = '#8fb0ff'; c.font = `600 24px ${FUENTE}`; c.fillText(estado.pie, xr + wr / 2, 528, wr - 40); }
    c.textAlign = 'left'; c.fillStyle = 'rgba(163,175,207,0.7)'; c.font = `600 22px ${FUENTE}`; c.fillText(cfg.producto && cfg.producto.nombre ? cfg.producto.nombre : '', 56, H - 40);
    tx.needsUpdate = true;
  }
  let ultimoTxt = null;
  function tiempo(txt, color = '#eef2fc') {
    const clave = txt + color; if (clave === ultimoTxt) return; ultimoTxt = clave;
    ct.clearRect(0, 0, TW, TH); ct.fillStyle = color; ct.textAlign = 'center'; ct.textBaseline = 'middle'; ct.font = `800 ${txt.length > 5 ? 128 : 150}px ${FUENTE}`; ct.fillText(txt, TW / 2, TH / 2 + 8, TW - 20); txT.needsUpdate = true;
  }
  tabla(); tiempo('0:00');
  return { grupo, set(o) { let cambia = false; for (const k of Object.keys(o)) { const v = o[k]; if (k === 'top') { if (JSON.stringify(v) !== JSON.stringify(estado.top)) { estado.top = v; cambia = true; } } else if (estado[k] !== v) { estado[k] = v; cambia = true; } } if (cambia) tabla(); }, tiempo };
}

/* ================================================================== */
/*  Letrero de marca en el muro                                        */
/* ================================================================== */
function crearLetrero(cfg) {
  const grupo = new THREE.Group(); grupo.name = 'letreroMarca';
  const W = 1536, H = 512, ancho = 1.7, alto = ancho * H / W;
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false }));
  const pintar = (img) => {
    const cv = lienzo(W, H, (c) => {
      c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle';
      const lema = cfg.marca.lema || '';
      if (img) { const k = Math.min((W - 120) / img.width, (lema ? 300 : 400) / img.height), w = img.width * k, h = img.height * k; c.drawImage(img, (W - w) / 2, (lema ? 190 : H / 2) - h / 2, w, h); }
      else { let f = 210; c.font = `800 ${f}px ${FUENTE}`; const n = String(cfg.marca.nombre).toUpperCase(); while (c.measureText(n).width > W - 140 && f > 60) { f -= 8; c.font = `800 ${f}px ${FUENTE}`; } c.shadowColor = 'rgba(160,190,255,0.55)'; c.shadowBlur = 34; c.fillStyle = '#ffffff'; c.fillText(n, W / 2, lema ? 200 : H / 2 + 8); c.shadowBlur = 0; }
      if (lema) { c.fillStyle = cfg.marca.colores.primario; c.fillRect(W / 2 - 70, 346, 140, 7); c.fillStyle = 'rgba(232,238,252,0.86)'; c.font = `600 50px ${FUENTE}`; c.fillText(lema, W / 2, 418, W - 120); }
    });
    if (cara.material.map) cara.material.map.dispose(); cara.material.map = textura(cv); cara.material.needsUpdate = true;
  };
  pintar(null);
  if (cfg.marca.logo) { const im = new Image(); im.onload = () => pintar(im); im.onerror = () => {}; im.src = cfg.marca.logo; }
  const panel = malla([caja(ancho + 0.2, alto + 0.16, 0.03, 0.01)], new THREE.MeshStandardMaterial({ color: '#111723', roughness: 0.5, metalness: 0.3 }), { nombre: 'panelMarca' });
  const filo = malla([caja(ancho + 0.2, 0.012, 0.034, 0, { p: [0, -(alto + 0.16) / 2 + 0.03, 0.001] })], new THREE.MeshBasicMaterial({ color: cfg.marca.colores.primario, toneMapped: false }), { sombra: false, recibe: false });
  cara.position.z = 0.017; grupo.add(panel, filo, cara);
  return grupo;
}

/* ================================================================== */
/*  Tablero de herramientas                                            */
/* ================================================================== */
function crearTablero(cfg) {
  const grupo = new THREE.Group(); grupo.name = 'tableroHerramientas';
  const W = 1.5, H = 1.0;
  const cvP = lienzo(256, 256, (c, w, h) => { c.fillStyle = '#2b3038'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const gx = x * 32 + 16, gy = y * 32 + 16; c.fillStyle = '#0c0e12'; c.beginPath(); c.arc(gx, gy, 4.2, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.10)'; c.beginPath(); c.arc(gx + 1, gy + 1.4, 4.4, 0.2, 2.2); c.fill(); } });
  grupo.add(malla([caja(W, H, 0.012, 0.002)], new THREE.MeshStandardMaterial({ map: textura(cvP, { rep: [W / 0.2, H / 0.2] }), roughness: 0.62, metalness: 0.25 }), { nombre: 'perforado' }));
  const mMarco = M.mat.galvanizado();
  grupo.add(malla([caja(W + 0.04, 0.03, 0.03, 0.004, { p: [0, H / 2 + 0.005, 0.004] }), caja(W + 0.04, 0.03, 0.03, 0.004, { p: [0, -H / 2 - 0.005, 0.004] }), caja(0.03, H + 0.04, 0.03, 0.004, { p: [-W / 2 - 0.005, 0, 0.004] }), caja(0.03, H + 0.04, 0.03, 0.004, { p: [W / 2 + 0.005, 0, 0.004] })], mMarco, { nombre: 'marcoTablero' }));
  const acero = [], mango = [], negro = [], amarillo = [], madera = [], z = 0.022;
  // llaves combinadas (5 medidas)
  for (let i = 0; i < 5; i++) { const L = 0.2 + i * 0.035, x = -0.62 + i * 0.105, y = 0.18 - L / 2, a = 0.016 + i * 0.002;
    acero.push(caja(a * 0.8, L, 0.006, 0.002, { p: [x, y, z] }));
    acero.push(g(new THREE.TorusGeometry(a * 1.05, a * 0.42, 8, 20), { p: [x, y + L / 2 + a * 0.6, z] }));
    acero.push(g(new THREE.TorusGeometry(a * 1.15, a * 0.45, 8, 16, PI * 1.45), { p: [x, y - L / 2 - a * 0.7, z], r: [0, 0, PI * 0.78] }));
    negro.push(cil(0.004, 0.03, 8, { p: [x, y + L / 2 + a * 0.6, z - 0.006], r: [PI / 2, 0, 0] })); }
  // desarmadores (4)
  for (let i = 0; i < 4; i++) { const x = 0.02 + i * 0.085, L = 0.12 + i * 0.02;
    mango.push(g(new THREE.CapsuleGeometry(0.0135, 0.075, 4, 12), { p: [x, 0.3, z + 0.004] })); negro.push(cil(0.0142, 0.012, 12, { p: [x, 0.262, z + 0.004] }));
    acero.push(cil(0.0032, L, 8, { p: [x, 0.25 - L / 2, z + 0.004] })); negro.push(caja(0.07, 0.014, 0.02, 0.003, { p: [x, 0.248, z - 0.004] })); }
  // martillo
  madera.push(g(new THREE.CapsuleGeometry(0.013, 0.26, 4, 10), { p: [0.46, 0.14, z + 0.004] })); acero.push(caja(0.11, 0.034, 0.03, 0.006, { p: [0.46, 0.3, z + 0.006] })); negro.push(cil(0.004, 0.03, 8, { p: [0.435, 0.275, z - 0.004], r: [PI / 2, 0, 0] }), cil(0.004, 0.03, 8, { p: [0.485, 0.275, z - 0.004], r: [PI / 2, 0, 0] }));
  // nivel
  amarillo.push(caja(0.46, 0.05, 0.018, 0.004, { p: [0.36, -0.06, z] })); negro.push(caja(0.06, 0.022, 0.02, 0.003, { p: [0.36, -0.06, z + 0.001] }), caja(0.02, 0.03, 0.02, 0.003, { p: [0.2, -0.06, z + 0.001] }), caja(0.02, 0.03, 0.02, 0.003, { p: [0.52, -0.06, z + 0.001] }));
  // pinzas
  for (let i = 0; i < 2; i++) { const x = 0.62 - i * 0.0, y = 0.22; if (i) continue; acero.push(caja(0.012, 0.08, 0.008, 0.002, { p: [x - 0.006, y + 0.07, z], r: [0, 0, 0.06] }), caja(0.012, 0.08, 0.008, 0.002, { p: [x + 0.006, y + 0.07, z], r: [0, 0, -0.06] })); mango.push(g(new THREE.CapsuleGeometry(0.008, 0.1, 4, 8), { p: [x - 0.016, y - 0.03, z], r: [0, 0, -0.12] }), g(new THREE.CapsuleGeometry(0.008, 0.1, 4, 8), { p: [x + 0.016, y - 0.03, z], r: [0, 0, 0.12] })); negro.push(cil(0.005, 0.03, 8, { p: [x, y + 0.03, z - 0.004], r: [PI / 2, 0, 0] })); }
  // gavetas de piezas
  const azul = [], gris = [];
  for (let i = 0; i < 9; i++) { const x = -0.6 + i * 0.15, y = -0.33; (i % 3 === 1 ? gris : azul).push(caja(0.13, 0.11, 0.11, 0.008, { p: [x, y, z + 0.05] })); negro.push(caja(0.108, 0.06, 0.01, 0.002, { p: [x, y + 0.018, z + 0.102] })); acero.push(caja(0.06, 0.02, 0.004, 0.001, { p: [x, y - 0.03, z + 0.106] })); }
  grupo.add(malla(acero, M.mat.zinc(), { nombre: 'herramientasAcero' }), malla(mango, new THREE.MeshStandardMaterial({ color: cfg.marca.colores.primario, roughness: 0.42 }), { nombre: 'mangos' }), malla(negro, new THREE.MeshStandardMaterial({ color: '#0d0f12', roughness: 0.7 }), { nombre: 'ganchos' }), malla(amarillo, new THREE.MeshStandardMaterial({ color: '#e0a80c', roughness: 0.5 })), malla(madera, M.mat.madera()), malla(azul, new THREE.MeshStandardMaterial({ color: '#1f4fa8', roughness: 0.5 })), malla(gris, new THREE.MeshStandardMaterial({ color: '#9aa1ab', roughness: 0.5 })));
  return grupo;
}

/* ================================================================== */
/*  Lámpara de brazo articulado                                        */
/* ================================================================== */
function crearLampara() {
  const grupo = new THREE.Group(); grupo.name = 'lampara';
  const negro = [], cromo = [];
  negro.push(cil(0.075, 0.018, 28, { p: [0, 0.009, 0] }), cil(0.016, 0.05, 14, { p: [0, 0.04, 0] }));
  const A = new THREE.Vector3(0, 0.06, 0), B = new THREE.Vector3(-0.1, 0.3, 0.01), C = new THREE.Vector3(0.14, 0.47, 0.06);
  const brazo = (a, b, r) => { const d = b.clone().sub(a), L = d.length(), geo = new THREE.CylinderGeometry(r, r, L, 10); geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); geo.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return geo; };
  cromo.push(brazo(A, B, 0.008), brazo(B, C, 0.008)); negro.push(g(new THREE.SphereGeometry(0.02, 12, 10), { p: [B.x, B.y, B.z] }), g(new THREE.SphereGeometry(0.02, 12, 10), { p: [C.x, C.y, C.z] }));
  grupo.add(malla(cromo, M.mat.aceroPulido(), { nombre: 'brazos' }), malla(negro, new THREE.MeshStandardMaterial({ color: '#15171b', roughness: 0.45, metalness: 0.3 }), { nombre: 'articulaciones' }));
  const cabeza = new THREE.Group(); cabeza.position.copy(C); cabeza.rotation.set(0.25, 0, -0.5);
  const perfil = [[0.03, 0.1], [0.045, 0.06], [0.1, 0.0], [0.104, 0.0], [0.05, 0.064], [0.034, 0.104]].map(([x, y]) => new THREE.Vector2(x, y));
  const pant = new THREE.Mesh(new THREE.LatheGeometry(perfil, 32), new THREE.MeshStandardMaterial({ color: '#1a1d22', roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide })); pant.position.y = -0.1; pant.castShadow = true;
  const foco = new THREE.Mesh(new THREE.CircleGeometry(0.092, 28).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3d6', toneMapped: false })); foco.position.y = -0.094;
  cabeza.add(pant, foco); grupo.add(cabeza);
  const luz = new THREE.SpotLight(0xffe9c4, 2.2, 3.2, 0.72, 0.7, 1.6); luz.position.copy(C).add(new THREE.Vector3(0.03, -0.08, 0.0)); luz.castShadow = false; grupo.add(luz, luz.target);
  grupo.userData.luz = luz;
  return grupo;
}

/* ================================================================== */
/*  Mesa de trabajo y soporte de ensamble                              */
/* ================================================================== */
function crearMesa(cfg) {
  const grupo = new THREE.Group(); grupo.name = 'mesa';
  const { ancho: W, fondo: D, alto: Hh } = MESA, pint = M.mat.pintura('#262a31');
  const estr = []; [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => estr.push(caja(0.06, Hh - 0.05, 0.06, 0.005, { p: [sx * (W / 2 - 0.07), (Hh - 0.05) / 2, sz * (D / 2 - 0.07)] }))));
  [-1, 1].forEach((sz) => estr.push(caja(W - 0.14, 0.07, 0.035, 0.004, { p: [0, Hh - 0.09, sz * (D / 2 - 0.07)] }), caja(W - 0.14, 0.04, 0.035, 0.004, { p: [0, 0.2, sz * (D / 2 - 0.07)] })));
  [-1, 1].forEach((sx) => estr.push(caja(0.035, 0.07, D - 0.14, 0.004, { p: [sx * (W / 2 - 0.07), Hh - 0.09, 0] })));
  estr.push(caja(W - 0.1, 0.5, 0.02, 0.004, { p: [0, Hh - 0.33, -(D / 2 - 0.05)] }));
  // cajonera
  const cajon = [caja(0.56, 0.56, D - 0.2, 0.008, { p: [-(W / 2 - 0.42), Hh - 0.36, 0] })];
  grupo.add(malla(estr, pint, { nombre: 'estructuraMesa' }), malla(cajon, M.mat.pintura(cfg.marca.colorProducto || '#2563d8'), { nombre: 'cajonera' }));
  const frentes = [], jal = []; for (let i = 0; i < 3; i++) { frentes.push(caja(0.52, 0.16, 0.012, 0.004, { p: [-(W / 2 - 0.42), Hh - 0.17 - i * 0.18, (D - 0.2) / 2 + 0.004] })); jal.push(caja(0.2, 0.014, 0.02, 0.005, { p: [-(W / 2 - 0.42), Hh - 0.13 - i * 0.18, (D - 0.2) / 2 + 0.018] })); }
  grupo.add(malla(frentes, M.mat.pintura('#1b1e24')), malla(jal, M.mat.aceroPulido()));
  grupo.add(malla([caja(W - 0.16, 0.02, D - 0.16, 0.003, { p: [0, 0.23, 0] })], M.mat.galvanizado(), { nombre: 'repisa' }));
  // cubierta de madera con canto de acero
  grupo.add(malla([caja(W, 0.05, D, 0.006, { p: [0, Hh - 0.025, 0] })], M.mat.madera(), { nombre: 'cubierta' }));
  grupo.add(malla([caja(W + 0.006, 0.03, 0.006, 0.001, { p: [0, Hh - 0.03, D / 2 + 0.002] })], M.mat.aceroOscuro(), { sombra: false }));
  // tapete de trabajo con cuadrícula
  const cvT = lienzo(512, 512, (c, w, h) => { c.fillStyle = '#20262f'; c.fillRect(0, 0, w, h); const r = azar(7); for (let i = 0; i < 2600; i++) { const v = r() < 0.5 ? 0 : 255; c.fillStyle = `rgba(${v},${v},${v},${0.012 + r() * 0.03})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    c.strokeStyle = 'rgba(150,175,215,0.13)'; c.lineWidth = 1; for (let i = 0; i <= 10; i++) { const p = i * w / 10; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.moveTo(0, p); c.lineTo(w, p); c.stroke(); }
    c.strokeStyle = 'rgba(150,175,215,0.30)'; c.lineWidth = 2; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); });
  const tw = W - 0.08, td = D - 0.06;
  const tapete = malla([caja(tw, MESA.tapete, td, 0, { p: [0, Hh + MESA.tapete / 2, 0] })], new THREE.MeshStandardMaterial({ map: textura(cvT, { rep: [tw / 0.5, td / 0.5] }), roughness: 0.86, metalness: 0 }), { sombra: false, nombre: 'tapete' });
  grupo.add(tapete);
  return grupo;
}

function crearSoporte(cfg) {
  const grupo = new THREE.Group(); grupo.name = 'soporteEnsamble';
  const { ancho: W, fondo: D, alto: Hh } = SOPORTE;
  grupo.add(malla([caja(W, Hh, D, 0.006, { p: [0, Hh / 2, 0] })], new THREE.MeshStandardMaterial({ color: '#3a3f47', metalness: 0.85, roughness: 0.42 }), { nombre: 'placaSoporte' }));
  // rieles donde asienta la base del motor
  grupo.add(malla([caja(W - 0.1, 0.004, 0.05, 0.001, { p: [0, Hh + 0.0015, 0.125] }), caja(W - 0.1, 0.004, 0.05, 0.001, { p: [0, Hh + 0.0015, -0.125] })], M.mat.acero(), { nombre: 'rieles' }));
  // marcas amarillas en las esquinas
  const esq = []; [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => { esq.push(caja(0.07, 0.002, 0.014, 0, { p: [sx * (W / 2 - 0.05), Hh + 0.001, sz * (D / 2 - 0.022)] }), caja(0.014, 0.002, 0.07, 0, { p: [sx * (W / 2 - 0.022), Hh + 0.001, sz * (D / 2 - 0.05)] })); }));
  grupo.add(malla(esq, new THREE.MeshStandardMaterial({ color: '#e0a80c', roughness: 0.55 }), { sombra: false }));
  // tira de luz perimetral (cambia de color: marca → verde al terminar → rojo en error)
  const mLed = new THREE.MeshBasicMaterial({ color: cfg.marca.colores.primario, toneMapped: false });
  grupo.add(malla([caja(W + 0.016, 0.008, 0.008, 0, { p: [0, 0.006, D / 2 + 0.004] }), caja(W + 0.016, 0.008, 0.008, 0, { p: [0, 0.006, -D / 2 - 0.004] }), caja(0.008, 0.008, D + 0.016, 0, { p: [W / 2 + 0.004, 0.006, 0] }), caja(0.008, 0.008, D + 0.016, 0, { p: [-W / 2 - 0.004, 0.006, 0] })], mLed, { sombra: false, recibe: false, nombre: 'led' }));
  const resplandor = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, D + 0.5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: textura(lienzo(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.filter = 'blur(14px)'; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 12; const mx = w * 0.25 / (W + 0.5) * 2, my = h * 0.25 / (D + 0.5) * 2; c.strokeRect(mx, my, w - mx * 2, h - my * 2); })), color: cfg.marca.colores.primario, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  resplandor.position.y = 0.0015; resplandor.raycast = () => {}; grupo.add(resplandor);
  // torre de señal (roja / ámbar / verde)
  const torre = new THREE.Group(); torre.position.set(W / 2 - 0.04, Hh, -D / 2 + 0.04); torre.name = 'torreSenal';
  torre.add(malla([cil(0.012, 0.2, 12, { p: [0, 0.1, 0] }), cil(0.024, 0.012, 16, { p: [0, 0.006, 0] }), cil(0.023, 0.012, 16, { p: [0, 0.326, 0] })], M.mat.aceroOscuro()));
  const luces = {}; [['rojo', '#ff3b30', 0.3], ['ambar', '#ffb020', 0.26], ['verde', '#2fe27c', 0.22]].forEach(([n, col, y]) => { const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.05, roughness: 0.25, transparent: true, opacity: 0.92 }); const me = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.036, 20), m); me.position.y = y; torre.add(me); luces[n] = m; });
  grupo.add(torre);
  grupo.userData = { led: mLed, resplandor: resplandor.material, luces };
  return grupo;
}

/* ================================================================== */
/*  Taller completo                                                    */
/* ================================================================== */
export function crearTaller(cfg) {
  const taller = new THREE.Group(); taller.name = 'taller';
  const AN = 9, LA = 8.5, AL = 3.4, zc = MURO_Z + LA / 2;

  // piso
  const piso = M.pisoIndustrial({ ancho: AN, largo: LA, juntas: 3, franjas: false }); piso.position.set(0, 0, zc); taller.add(piso);
  // franja amarilla de seguridad alrededor de la estación
  const fr = []; const fx = MESA.ancho / 2 + 0.45, fz0 = MURO_Z + 0.02, fz1 = MESA.fondo / 2 + 1.25, t = 0.07;
  fr.push(g(new THREE.PlaneGeometry(fx * 2, t), { r: [-PI / 2, 0, 0], p: [0, 0.003, fz1] }), g(new THREE.PlaneGeometry(t, fz1 - fz0), { r: [-PI / 2, 0, 0], p: [-fx, 0.003, (fz0 + fz1) / 2] }), g(new THREE.PlaneGeometry(t, fz1 - fz0), { r: [-PI / 2, 0, 0], p: [fx, 0.003, (fz0 + fz1) / 2] }));
  taller.add(malla(fr, new THREE.MeshStandardMaterial({ color: '#e0a80c', roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { sombra: false, nombre: 'franjaSeguridad' }));

  // muros
  // muro de block pintado: hiladas a junta alternada, tono ligeramente distinto por pieza y desgaste fino
  const cvM = lienzo(512, 512, (c, w, h) => {
    c.fillStyle = '#c4c9d0'; c.fillRect(0, 0, w, h); const r = azar(3), COLS = 4, FILAS = 6, bw = w / COLS, bh = h / FILAS;
    for (let f = 0; f < FILAS; f++) for (let k = -1; k < COLS; k++) { const x = k * bw + (f % 2 ? bw / 2 : 0), y = f * bh, v = Math.round((r() - 0.5) * 14); c.fillStyle = v > 0 ? `rgba(255,255,255,${v / 160})` : `rgba(20,26,38,${-v / 130})`; c.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
    for (let i = 0; i < 9000; i++) { const v = r() < 0.5 ? 255 : 50; c.fillStyle = `rgba(${v},${v},${v},${0.012 + r() * 0.03})`; c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
    for (let f = 0; f < FILAS; f++) { const y = f * bh; c.fillStyle = 'rgba(52,58,70,0.42)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(0, y + 2, w, 1); for (let k = 0; k <= COLS; k++) { const x = k * bw + (f % 2 ? bw / 2 : 0); c.fillStyle = 'rgba(52,58,70,0.38)'; c.fillRect(x % w, y, 2, bh); c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect((x + 2) % w, y + 2, 1, bh - 2); } }
  });
  const mMuro = new THREE.MeshStandardMaterial({ map: textura(cvM, { rep: [5, 2] }), color: '#b9c0ca', roughness: 0.92 }), mZoc = new THREE.MeshStandardMaterial({ color: '#2a3140', roughness: 0.8 });
  const muros = [], zoc = [], hz = 1.05;
  [[0, MURO_Z, 0, AN], [-AN / 2, zc, PI / 2, LA], [AN / 2, zc, -PI / 2, LA], [0, MURO_Z + LA, PI, AN]].forEach(([x, z, ry, w]) => { muros.push(g(new THREE.PlaneGeometry(w, AL - hz), { r: [0, ry, 0], p: [x, hz + (AL - hz) / 2, z] })); zoc.push(g(new THREE.PlaneGeometry(w, hz), { r: [0, ry, 0], p: [x, hz / 2, z] })); });
  taller.add(malla(muros, mMuro, { sombra: false, nombre: 'muros' }), malla(zoc, mZoc, { sombra: false, nombre: 'zoclo' }));
  taller.add(malla([caja(AN, 0.05, 0.02, 0, { p: [0, hz, MURO_Z + 0.01] })], new THREE.MeshStandardMaterial({ color: cfg.marca.colores.primario, roughness: 0.5 }), { sombra: false, nombre: 'cenefa' }));
  // luz y sombra pintadas sobre el muro del fondo: penumbra bajo el techo y en las esquinas, y el baño de cada luminaria
  const cvL = lienzo(1024, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h); let gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(8,12,22,0.50)'); gr.addColorStop(0.30, 'rgba(8,12,22,0.12)'); gr.addColorStop(0.72, 'rgba(8,12,22,0.02)'); gr.addColorStop(1, 'rgba(8,12,22,0.26)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    [0, w].forEach((x) => { gr = c.createLinearGradient(x, 0, x ? w * 0.84 : w * 0.16, 0); gr.addColorStop(0, 'rgba(8,12,22,0.40)'); gr.addColorStop(1, 'rgba(8,12,22,0)'); c.fillStyle = gr; c.fillRect(x ? w * 0.84 : 0, 0, w * 0.16, h); });
    [-2.2, 0, 2.2].forEach((x) => { const cx = (x / AN + 0.5) * w; c.save(); c.translate(cx, -h * 0.08); c.scale(1, 1.9); gr = c.createRadialGradient(0, 0, 4, 0, 0, w * 0.105); gr.addColorStop(0, 'rgba(255,246,228,0.34)'); gr.addColorStop(0.55, 'rgba(255,246,228,0.12)'); gr.addColorStop(1, 'rgba(255,246,228,0)'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, w * 0.105, 0, 7); c.fill(); c.restore(); });
  });
  const luzMuro = new THREE.Mesh(new THREE.PlaneGeometry(AN, AL - hz), new THREE.MeshBasicMaterial({ map: textura(cvL), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); luzMuro.position.set(0, hz + (AL - hz) / 2, MURO_Z + 0.004); luzMuro.name = 'luzMuro'; luzMuro.raycast = () => {}; taller.add(luzMuro);
  // instalación eléctrica a la vista: tubería galvanizada con abrazaderas, bajada a la pantalla y registros
  { const tb = [], yT = AL - 0.42, zT = MURO_Z + 0.03;
    tb.push(g(new THREE.CylinderGeometry(0.014, 0.014, AN - 0.3, 10), { r: [0, 0, PI / 2], p: [0, yT, zT] }));
    for (let x = -AN / 2 + 0.5; x < AN / 2; x += 0.95) tb.push(caja(0.03, 0.05, 0.012, 0, { p: [x, yT, zT - 0.012] }));
    [[0.62, 2.16], [-1.52, 2.34], [3.1, 1.55]].forEach(([x, yb]) => { tb.push(g(new THREE.CylinderGeometry(0.012, 0.012, yT - yb, 10), { p: [x, (yT + yb) / 2, zT] }), caja(0.1, 0.1, 0.05, 0.006, { p: [x, yT, zT] }), caja(0.085, 0.12, 0.045, 0.006, { p: [x, yb - 0.05, zT] })); });
    taller.add(malla(tb, M.mat.galvanizado(), { sombra: false, nombre: 'tuberia' })); }
  // techo y luminarias
  const techo = new THREE.Mesh(new THREE.PlaneGeometry(AN, LA).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: '#3a3f48', roughness: 0.9 })); techo.position.set(0, AL, zc); techo.name = 'techo'; taller.add(techo);
  const lum = []; [-2.2, 0, 2.2].forEach((x) => [0.3, 2.8].forEach((z) => lum.push(g(new THREE.PlaneGeometry(1.2, 0.22), { r: [PI / 2, 0, 0], p: [x, AL - 0.03, z] }))));
  taller.add(malla(lum, new THREE.MeshBasicMaterial({ color: '#f4f8ff', toneMapped: false }), { sombra: false, recibe: false, nombre: 'luminarias' }));

  // mesa, soporte, lámpara
  const mesa = crearMesa(cfg); taller.add(mesa);
  const soporte = crearSoporte(cfg); soporte.position.set(SOPORTE.x, MESA_Y, SOPORTE.z); taller.add(soporte);
  const lampara = crearLampara(); lampara.position.set(-0.52, MESA_Y, -0.5); lampara.userData.luz.target.position.set(0.6, -0.2, 0.3); taller.add(lampara);

  // muro: tablero de herramientas, pantalla, letrero
  const tablero = crearTablero(cfg); tablero.position.set(-1.52, 1.68, MURO_Z + 0.02); tablero.scale.setScalar(0.84); taller.add(tablero);
  const pantalla = crearPantalla(cfg); pantalla.grupo.position.set(0, 1.7, MURO_Z + 0.06); taller.add(pantalla.grupo);
  const letrero = crearLetrero(cfg); letrero.position.set(1.5, 1.7, MURO_Z + 0.03); letrero.scale.setScalar(0.68); taller.add(letrero);

  // utilería alrededor (da profundidad; visible sobre todo con lentes)
  M.calidad('ligero');
  const est = M.fusionar(M.estanteria({ ancho: 2.4, alto: 2.6, fondo: 0.9, niveles: 2 })); est.position.set(AN / 2 - 0.62, 0, 1.9); est.rotation.y = -PI / 2; taller.add(est);
  const t1 = M.tambo({ color: '#1f4fa8' }); t1.position.set(3.75, 0, -0.2); taller.add(t1);
  const t2 = M.tambo({ color: '#2a2e35' }); t2.position.set(3.85, 0, 0.5); taller.add(t2);
  const ext = M.extintor(); ext.position.set(-AN / 2 + 0.14, 0.9, 0.6); ext.rotation.y = PI / 2; taller.add(ext);
  const sen = M.senalSeguridad('extintor', { tam: 0.3 }); sen.position.set(-AN / 2 + 0.012, 1.85, 0.6); sen.rotation.y = PI / 2; taller.add(sen);
  const sen2 = M.senalSeguridad('lentes', { tam: 0.3 }); sen2.position.set(-2.75, 1.9, MURO_Z + 0.012); taller.add(sen2);
  const sen3 = M.senalSeguridad('guantes', { tam: 0.3 }); sen3.position.set(-3.13, 1.9, MURO_Z + 0.012); taller.add(sen3);
  const tar = M.tarima(); tar.position.set(-3.4, 0, 2.6); tar.rotation.y = 0.2; taller.add(tar);
  M.calidad('vr');
  // motor terminado en exhibición (así queda)
  const muestra = M.fusionar(M.motorElectrico({ color: cfg.marca.colorProducto || '#2563d8', colorCubierta: cfg.marca.colorCubierta || '#20242b', marca: cfg.marca.nombre, potencia: (cfg.producto && cfg.producto.potencia) || undefined, interior: false }));
  muestra.position.set(-3.4, 0.144, 2.6); muestra.rotation.y = 0.9; muestra.scale.setScalar(1.6); taller.add(muestra);

  // luces
  const hemi = new THREE.HemisphereLight(0xe6eeff, 0x4b4f58, 0.85); hemi.name = 'luzAmbiente';
  const sol = new THREE.DirectionalLight(0xfff4e2, 2.5); sol.name = 'luzPrincipal'; sol.position.set(-1.5, 4.2, 2.4); sol.target.position.set(0.1, 0.9, -0.1); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.012; sol.shadow.radius = 3.5;
  const sc = sol.shadow.camera; sc.left = -2.1; sc.right = 2.1; sc.top = 1.6; sc.bottom = -1.9; sc.near = 1; sc.far = 9;
  const relleno = new THREE.DirectionalLight(0xcfe0ff, 0.55); relleno.position.set(2.5, 2.4, 2.8); relleno.target.position.set(0, 0.9, 0);
  taller.add(hemi, sol, sol.target, relleno, relleno.target);

  return { grupo: taller, mesa, soporte, pantalla, lampara, luces: { hemi, sol, relleno } };
}
