/* =====================================================================
   STANDS 360 · Experiencias — s360models.js
   Biblioteca de modelos 3D procedurales de producto industrial (PBR).
   Todo se genera por código: sin archivos externos, funciona sin internet.

   Uso:
     import * as M from '../kit/s360models.js';
     const motor = M.motorElectrico({ color:'#2563d8', marca:'TU MARCA' });
     scene.add(motor);
     M.explotar(motor, 1);            // vista explosionada (0 = armado, 1 = abierto)
     M.piezas(motor)                  // → arreglo de sub-piezas (THREE.Group con nombre)

   Convenciones:
     · Unidades en metros, escala real. Origen = centro de la base, sobre el piso (y = 0).
     · Eje de giro de las máquinas a lo largo de Z (el frente del producto mira a +Z).
     · Cada sub-pieza es un THREE.Group con:
         name                   → identificador (p. ej. 'tapaDelantera')
         userData.esPieza       → true
         userData.info          → { nombre, descripcion }  (español)
         userData.explode       → THREE.Vector3 (desplazamiento en vista explosionada)
         userData.home          → THREE.Vector3 (posición armada)
     · El grupo raíz trae userData.producto = { nombre, descripcion, datos:[[etiqueta,valor],…] }.
   Documentación completa: API_VR.md
   ===================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/*  Calidad: 'vr' (ligero, 72 fps en visor) o 'estudio' (renders)      */
/* ------------------------------------------------------------------ */
let CAL = 'vr';
const MATS = new Map();
const TEXS = new Map();
/** Cambia la calidad global ANTES de crear modelos:
 *  'estudio' (renders de catálogo) · 'vr' (por defecto: producto protagonista en visor) · 'ligero' (relleno de escena). */
export function calidad(q) { CAL = q === 'estudio' || q === 'ligero' ? q : 'vr'; MATS.clear(); GEO.clear(); return CAL; }
const S = (n) => Math.max(6, Math.round(n * (CAL === 'estudio' ? 1.6 : CAL === 'ligero' ? 0.5 : 0.75)));

/* ------------------------------------------------------------------ */
/*  Texturas procedurales                                              */
/* ------------------------------------------------------------------ */
function azar(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function lienzo(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function ruido(tam = 256, seed = 1, { oct = 4, base = 8 } = {}) {
  const r = azar(seed);
  return lienzo(tam, tam, (c) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, tam, tam);
    for (let o = 0; o < oct; o++) {
      const n = Math.min(tam, base << o);
      const t = lienzo(n, n, (cc) => { const id = cc.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = r() * 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; } cc.putImageData(id, 0, 0); });
      c.globalAlpha = 0.55 / (o * 0.7 + 1); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(t, 0, 0, tam, tam);
    }
    c.globalAlpha = 1;
  });
}
function normalDesde(cv, fuerza = 1) {
  const w = cv.width, h = cv.height, src = cv.getContext('2d').getImageData(0, 0, w, h).data;
  return lienzo(w, h, (c) => {
    const id = c.createImageData(w, h), d = id.data;
    const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (H(x - 1, y) - H(x + 1, y)) * fuerza, dy = (H(x, y - 1) - H(x, y + 1)) * fuerza;
      const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      d[i] = (dx / l * 0.5 + 0.5) * 255; d[i + 1] = (-dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
    c.putImageData(id, 0, 0);
  });
}
function tex(clave, crear, { rep = [1, 1], srgb = false } = {}) {
  const k = clave + '|' + rep.join(',');
  if (TEXS.has(k)) return TEXS.get(k);
  let base = TEXS.get('cv:' + clave); if (!base) { base = crear(); TEXS.set('cv:' + clave, base); }
  const t = new THREE.CanvasTexture(base);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  TEXS.set(k, t); return t;
}
const cvCepillado = () => lienzo(512, 512, (c, w, h) => {
  const r = azar(7); c.fillStyle = '#b0b0b0'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) { const v = 90 + r() * 165 | 0; c.strokeStyle = `rgba(${v},${v},${v},${0.10 + r() * 0.22})`; c.lineWidth = r() < 0.9 ? 1 : 2; const y = r() * h, x = r() * w, l = 60 + r() * 380; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); if (x + l > w) { c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + l - w, y); c.stroke(); } }
});
const cvLaminado = () => lienzo(64, 256, (c, w, h) => { const r = azar(3); for (let y = 0; y < h; y += 2) { const v = 120 + r() * 110 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, w, 2); } });
const cvAlambre = () => lienzo(128, 128, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = -h; i < w + h; i += 8) { const g = c.createLinearGradient(i, 0, i + 8, 0); g.addColorStop(0, '#303030'); g.addColorStop(0.5, '#f0f0f0'); g.addColorStop(1, '#303030'); c.fillStyle = g; c.fillRect(i, 0, 8, h); } });
const cvRosca = () => lienzo(32, 128, (c, w, h) => { for (let y = 0; y < h; y += 8) { const g = c.createLinearGradient(0, y, 0, y + 8); g.addColorStop(0, '#202020'); g.addColorStop(0.5, '#f4f4f4'); g.addColorStop(1, '#202020'); c.fillStyle = g; c.fillRect(0, y, w, 8); } });
const cvRejilla = () => lienzo(512, 512, (c, w, h) => {   // rejilla circular de la cubierta del ventilador (alfa)
  c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, TAU); c.fill();
  c.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 6; k++) { const r0 = 36 + k * 36; c.lineWidth = 17; c.lineCap = 'round'; for (let j = 0; j < 8; j++) { const a0 = j * TAU / 8 + 0.07, a1 = (j + 1) * TAU / 8 - 0.07; c.beginPath(); c.arc(w / 2, h / 2, r0, a0, a1); c.stroke(); } }
  c.globalCompositeOperation = 'source-over';
});
const cvMalla = () => lienzo(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 9; c.strokeRect(0, 0, w, h); });
const cvRanuras = () => lienzo(64, 64, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#3c4046'; c.fillRect(22, 0, 20, 44); });

/* ------------------------------------------------------------------ */
/*  Materiales PBR compartidos                                         */
/* ------------------------------------------------------------------ */
function M_(clave, crear) { if (!MATS.has(clave)) { const m = crear(); m.name = clave.split('|')[0]; MATS.set(clave, m); } return MATS.get(clave); }
const nGrano = (rep) => tex('nGrano', () => normalDesde(ruido(256, 11, { oct: 3, base: 32 }), 2.2), { rep });
const rGrano = (rep) => tex('rGrano', () => ruido(256, 5, { oct: 4, base: 16 }), { rep });
/** Catálogo de materiales. Se comparten entre modelos (menos draw calls y memoria). */
export const mat = {
  /** Pintura industrial sobre fundición (ligera piel de naranja). */
  pintura: (color = '#2563d8') => M_('pintura|' + color + CAL, () => CAL === 'estudio'
    ? new THREE.MeshPhysicalMaterial({ color, metalness: 0.0, roughness: 0.46, roughnessMap: rGrano([3, 3]), normalMap: nGrano([5, 5]), normalScale: new THREE.Vector2(0.22, 0.22), clearcoat: 0.55, clearcoatRoughness: 0.28, envMapIntensity: 1.0 })
    : new THREE.MeshStandardMaterial({ color, metalness: 0.05, roughness: 0.42, normalMap: nGrano([5, 5]), normalScale: new THREE.Vector2(0.2, 0.2) })),
  /** Pintura lisa (lámina, gabinetes). */
  lamina: (color = '#cfd3d1') => M_('lamina|' + color + CAL, () => new THREE.MeshStandardMaterial({ color, metalness: 0.1, roughness: 0.48, normalMap: nGrano([8, 8]), normalScale: new THREE.Vector2(0.06, 0.06) })),
  acero: () => M_('acero', () => new THREE.MeshStandardMaterial({ color: '#c9ccd2', metalness: 1, roughness: 0.62, roughnessMap: tex('cepillado', cvCepillado, { rep: [1, 3] }) })),
  aceroPulido: () => M_('aceroPulido', () => new THREE.MeshStandardMaterial({ color: '#e6e8ec', metalness: 1, roughness: 0.2 })),
  aceroOscuro: () => M_('aceroOscuro', () => new THREE.MeshStandardMaterial({ color: '#4a4e55', metalness: 0.9, roughness: 0.55, roughnessMap: tex('cepillado', cvCepillado, { rep: [1, 2] }) })),
  laminado: () => M_('laminado', () => new THREE.MeshStandardMaterial({ color: '#7d828a', metalness: 0.85, roughness: 0.75, roughnessMap: tex('laminado', cvLaminado, { rep: [1, 6] }), bumpMap: tex('laminado', cvLaminado, { rep: [1, 6] }), bumpScale: 0.6 })),
  fundicion: () => M_('fundicion', () => new THREE.MeshStandardMaterial({ color: '#5b5f66', metalness: 0.75, roughness: 0.68, normalMap: nGrano([6, 6]), normalScale: new THREE.Vector2(0.5, 0.5) })),
  aluminio: () => M_('aluminio', () => new THREE.MeshStandardMaterial({ color: '#d6d9dd', metalness: 1, roughness: 0.7, roughnessMap: tex('cepillado', cvCepillado, { rep: [1, 2] }) })),
  galvanizado: () => M_('galvanizado', () => new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 0.85, roughness: 0.5, roughnessMap: rGrano([2, 2]) })),
  zinc: () => M_('zinc', () => new THREE.MeshStandardMaterial({ color: '#c3c8cf', metalness: 1, roughness: 0.32 })),
  cobre: () => M_('cobre', () => new THREE.MeshStandardMaterial({ color: '#d0733a', metalness: 1, roughness: 0.3 })),
  cobreBobina: () => M_('cobreBobina', () => new THREE.MeshStandardMaterial({ color: '#c9682f', metalness: 0.9, roughness: 0.38, normalMap: tex('nAlambre', () => normalDesde(cvAlambre(), 3), { rep: [40, 3] }), normalScale: new THREE.Vector2(0.9, 0.9) })),
  laton: () => M_('laton', () => new THREE.MeshStandardMaterial({ color: '#cda349', metalness: 1, roughness: 0.3 })),
  bronce: () => M_('bronce', () => new THREE.MeshStandardMaterial({ color: '#b98a4a', metalness: 1, roughness: 0.42, normalMap: nGrano([4, 4]), normalScale: new THREE.Vector2(0.25, 0.25) })),
  rosca: () => M_('rosca', () => new THREE.MeshStandardMaterial({ color: '#c3c8cf', metalness: 1, roughness: 0.35, normalMap: tex('nRosca', () => normalDesde(cvRosca(), 4), { rep: [1, 60] }), normalScale: new THREE.Vector2(1, 1) })),
  hule: () => M_('hule', () => new THREE.MeshStandardMaterial({ color: '#15161a', metalness: 0, roughness: 0.82, normalMap: nGrano([6, 6]), normalScale: new THREE.Vector2(0.25, 0.25) })),
  /** Plástico de color liso. Dentro de una pieza se hornea como color por vértice (un solo draw call para todos los plásticos). */
  plastico: (color = '#1c1e22', rug = 0.5) => M_('plastico|' + color + rug, () => { const m = new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: rug }); m.userData.vc = { color: new THREE.Color(color), rug: rug <= 0.4 ? 0.35 : rug <= 0.62 ? 0.52 : 0.8 }; return m; }),
  _plasticoVC: (rug) => M_('plasticoVC|' + rug, () => new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, metalness: 0, roughness: rug })),
  negro: () => M_('negro', () => new THREE.MeshStandardMaterial({ color: '#050608', metalness: 0, roughness: 1 })),
  madera: () => M_('madera', () => new THREE.MeshStandardMaterial({ color: '#b08a5a', metalness: 0, roughness: 0.8, map: tex('madera', () => lienzo(256, 256, (c, w, h) => { const r = azar(21); c.fillStyle = '#c9a26e'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(${90 + r() * 50 | 0},${60 + r() * 30 | 0},${30 + r() * 20 | 0},${0.08 + r() * 0.2})`; c.lineWidth = 1 + r() * 2; const y = r() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + r() * 8 - 4, w * 0.7, y + r() * 8 - 4, w, y); c.stroke(); } }), { srgb: true }) })),
  carton: () => M_('carton', () => new THREE.MeshStandardMaterial({ color: '#b98f5e', metalness: 0, roughness: 0.9 })),
  vidrio: () => M_('vidrio', () => new THREE.MeshStandardMaterial({ color: '#cfe4ee', metalness: 0, roughness: 0.05, transparent: true, opacity: 0.28 })),
  luz: (color = '#ffffff', i = 1.6) => M_('luz|' + color + i, () => new THREE.MeshStandardMaterial({ color: '#111', emissive: color, emissiveIntensity: i, roughness: 0.4 })),
  rejilla: (color = '#1b1e23') => M_('rejilla|' + color, () => new THREE.MeshStandardMaterial({ color, metalness: 0.2, roughness: 0.5, alphaMap: tex('rejilla', cvRejilla), alphaTest: 0.5, side: THREE.DoubleSide })),
  malla: (color = '#16181c', celda = 0.014) => M_('malla|' + color + celda, () => new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.45, alphaMap: tex('malla', cvMalla, { rep: [1 / celda, 1 / celda] }), alphaTest: 0.5, side: THREE.DoubleSide })),
};

/* ------------------------------------------------------------------ */
/*  Geometría: utilidades                                              */
/* ------------------------------------------------------------------ */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function tr(g, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e); _p.set(p[0], p[1], p[2]);
  if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  g.applyMatrix4(_m.compose(_p, _q, _s)); return g;
}
const EZ = [PI / 2, 0, 0];      // eje del torno Y → Z
const EX = [0, 0, -PI / 2];     // eje del torno Y → X
// Caja con aristas redondeadas. En visor, las piezas diminutas usan caja simple (12 triángulos).
const caja = (w, h, d, r = 0.003, s = 2) => (CAL !== 'estudio' && (r < 0.0028 || CAL === 'ligero') ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, CAL === 'estudio' ? s : Math.min(s, r >= 0.008 ? 2 : 1), Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
const cil = (r, l, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, l, S(n));
function hex(r, h) { const g = new THREE.CylinderGeometry(r, r, h, 6).toNonIndexed(); g.computeVertexNormals(); return g; }

/** Torno con aristas vivas y bisel automático. pts = [[radio, altura, suave?], …] en sentido antihorario
 *  (cara exterior subiendo). Devuelve geometría de revolución alrededor de Y. */
function torno(pts, o = {}) {
  const segs = S(o.segs ?? 48), b = o.bisel ?? 0.0012, cerrado = o.cerrado !== false, phi0 = o.phi0 ?? 0, phiL = o.phiL ?? TAU;
  const P = pts.map((p) => ({ r: Math.max(0, p[0]), y: p[1], s: !!p[2] })), n = P.length, Q = [];
  for (let i = 0; i < n; i++) {
    const p = P[i], a = P[(i - 1 + n) % n], c = P[(i + 1) % n];
    if (p.s || b <= 0 || p.r < 1e-6 || (!cerrado && (i === 0 || i === n - 1))) { Q.push(p); continue; }
    const d1r = a.r - p.r, d1y = a.y - p.y, l1 = Math.hypot(d1r, d1y), d2r = c.r - p.r, d2y = c.y - p.y, l2 = Math.hypot(d2r, d2y);
    if (l1 < 1e-7 || l2 < 1e-7 || (d1r * d2r + d1y * d2y) / (l1 * l2) < -0.95) { Q.push(p); continue; }
    const bb = Math.min(b, l1 * 0.35, l2 * 0.35);
    Q.push({ r: Math.max(0, p.r + d1r / l1 * bb), y: p.y + d1y / l1 * bb }, { r: Math.max(0, p.r + d2r / l2 * bb), y: p.y + d2y / l2 * bb });
  }
  const N = Q.length, ns = cerrado ? N : N - 1, sn = [];
  let total = 0;
  for (let k = 0; k < ns; k++) { const a = Q[k], c = Q[(k + 1) % N], dr = c.r - a.r, dy = c.y - a.y, l = Math.hypot(dr, dy) || 1e-9; sn.push({ nr: dy / l, ny: -dr / l, l }); total += l; }
  const vn = (i, k) => { if (!Q[i].s) return sn[k]; const k0 = (i - 1 + ns) % ns, k1 = i % ns; if (!cerrado && (i === 0 || i === N - 1)) return sn[k]; const x = sn[k0].nr + sn[k1].nr, y = sn[k0].ny + sn[k1].ny, l = Math.hypot(x, y) || 1; return { nr: x / l, ny: y / l }; };
  const pos = [], nor = [], uv = [], idx = []; let acc = 0, base = 0;
  for (let k = 0; k < ns; k++) {
    const i0 = k, i1 = (k + 1) % N, a = Q[i0], c = Q[i1];
    if (sn[k].l < 1e-7 || (a.r < 1e-7 && c.r < 1e-7)) { acc += sn[k].l; continue; }
    const na = vn(i0, k), nc = vn(i1, k), v0 = acc / total, v1 = (acc + sn[k].l) / total;
    for (let j = 0; j <= segs; j++) {
      const ph = phi0 + j / segs * phiL, sx = Math.sin(ph), cz = Math.cos(ph), u = j / segs;
      pos.push(a.r * sx, a.y, a.r * cz, c.r * sx, c.y, c.r * cz);
      nor.push(na.nr * sx, na.ny, na.nr * cz, nc.nr * sx, nc.ny, nc.nr * cz);
      uv.push(u, v0, u, v1);
    }
    for (let j = 0; j < segs; j++) { const q = base + j * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    base += (segs + 1) * 2; acc += sn[k].l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
/** Tubo hueco (anillo) de revolución alrededor de Y, de y0 a y1. */
const tubo = (rExt, rInt, y0, y1, o) => torno([[rInt, y0], [rExt, y0], [rExt, y1], [rInt, y1]], o);
/** Macizo de revolución escalonado: tramos = [[y, radio], …] (y creciente). */
function escalonado(tramos, yFin, o) {
  const p = [[0, tramos[0][0]]];
  tramos.forEach(([y, r], i) => { const y2 = i < tramos.length - 1 ? tramos[i + 1][0] : yFin; p.push([r, y], [r, y2]); });
  p.push([0, yFin]); return torno(p, { cerrado: false, ...o });
}
function arco(cx, cy, rad, a0, a1, n = 8) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 1]); } return o; }
function extruir(puntos, prof, { bisel = 0.0015, hoyos = [], curva = 12 } = {}) {
  const sh = new THREE.Shape(puntos.map(([x, y]) => new THREE.Vector2(x, y)));
  hoyos.forEach((h) => sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))));
  return new THREE.ExtrudeGeometry(sh, { depth: prof - bisel * 2, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 1, curveSegments: curva }).translate(0, 0, bisel);
}
function circulo(r, n = 32, a0 = 0) { const o = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; }

function unir(gs) {
  const n = gs.map((g) => {
    const q = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') q.deleteAttribute(k);
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    if (!q.attributes.normal) q.computeVertexNormals();
    q.morphAttributes = {}; q.clearGroups();
    return q;
  });
  return n.length === 1 ? n[0] : mergeGeometries(n, false);
}

/** Constructor de sub-pieza: acumula geometrías por material y las une (1 draw call por material). */
class Pieza {
  constructor(nombre, titulo, descripcion, ex = [0, 0, 0]) {
    const g = this.g = new THREE.Group(); g.name = nombre;
    g.userData = { esPieza: true, info: { nombre: titulo, descripcion }, explode: new THREE.Vector3(ex[0], ex[1], ex[2]) };
    this.l = new Map();
  }
  add(geo, m, t) {
    if (t) tr(geo, t);
    if (m.userData && m.userData.vc) { const c = m.userData.vc.color, n = geo.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); m = mat._plasticoVC(m.userData.vc.rug); }
    let a = this.l.get(m); if (!a) this.l.set(m, a = []); a.push(geo); return this;
  }
  obj(o) { this.g.add(o); return this; }
  fin(padre, pos) {
    for (const [m, gs] of this.l) { const me = new THREE.Mesh(unir(gs), m); me.castShadow = !m.transparent; me.receiveShadow = true; me.name = this.g.name + '·' + (m.name || 'malla'); this.g.add(me); }
    this.l.clear(); if (pos) this.g.position.set(pos[0], pos[1], pos[2]);
    this.g.userData.home = this.g.position.clone(); if (padre) padre.add(this.g); return this.g;
  }
}
function producto(nombre, titulo, descripcion, datos = []) { const g = new THREE.Group(); g.name = nombre; g.userData = { producto: { nombre: titulo, descripcion, datos } }; return g; }

/* Tornillería instanciada: lista = [{ p:[x,y,z], d:[dx,dy,dz] }] (d = hacia dónde mira la cabeza) */
const GEO = new Map();
function geoTornillo(r, largo) {
  const k = 't' + r + '|' + largo + CAL; if (GEO.has(k)) return GEO.get(k);
  const g = unir([hex(r, r * 0.9).translate(0, r * 0.45 + r * 0.16, 0), cil(r * 1.28, r * 0.16, 16).translate(0, r * 0.08, 0), cil(r * 0.55, largo, 8).translate(0, -largo / 2, 0)]);
  GEO.set(k, g); return g;
}
function geoTuerca(r) { const k = 'n' + r; if (GEO.has(k)) return GEO.get(k); const g = unir([hex(r, r * 1.0).translate(0, r * 0.5 + r * 0.16, 0), cil(r * 1.28, r * 0.16, 16).translate(0, r * 0.08, 0), cil(r * 0.55, r * 0.5, 8).translate(0, r * 1.3, 0)]); GEO.set(k, g); return g; }
function instancias(geo, material, lista) {
  const im = new THREE.InstancedMesh(geo, material, lista.length), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), o = new THREE.Object3D();
  lista.forEach((t, i) => { o.position.set(t.p[0], t.p[1], t.p[2]); d.set(...(t.d || [0, 1, 0])).normalize(); o.quaternion.setFromUnitVectors(up, d); if (t.giro) o.rotateY(t.giro); const s = t.s ?? 1; if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(s[0], s[1], s[2]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); im.computeBoundingBox(); return im;
}
const tornillos = (lista, r = 0.005, largo = 0.012) => instancias(geoTornillo(r, largo), mat.zinc(), lista);
const tuercas = (lista, r = 0.005) => instancias(geoTuerca(r), mat.zinc(), lista);
const anillo = (n, r, fn, a0 = 0) => Array.from({ length: n }, (_, i) => fn(Math.cos(a0 + i / n * TAU) * r, Math.sin(a0 + i / n * TAU) * r, a0 + i / n * TAU, i));

/* Placa de datos (aluminio grabado) */
function placaDatos({ marca = 'TU MARCA', titulo = '', filas = [], w = 0.07, h = 0.045 } = {}) {
  const cv = lienzo(560, 360, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#d9dcdf'); g.addColorStop(0.5, '#f2f3f4'); g.addColorStop(1, '#c4c8cc'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#1a1d22'; c.lineWidth = 5; c.strokeRect(12, 12, W - 24, H - 24);
    c.fillStyle = '#12151a'; c.fillRect(12, 12, W - 24, 78);
    c.fillStyle = '#f4f5f6'; c.font = '800 44px Inter, Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText(marca, 30, 53);
    c.font = '600 22px Inter, Arial, sans-serif'; c.textAlign = 'right'; c.fillText(titulo, W - 30, 53); c.textAlign = 'left';
    c.fillStyle = '#12151a'; const col = 2, cw = (W - 48) / col;
    filas.forEach((f, i) => { const x = 24 + (i % col) * cw, y = 104 + Math.floor(i / col) * 58; c.strokeRect(x + 4, y, cw - 8, 50); c.lineWidth = 2; c.font = '600 15px Inter, Arial, sans-serif'; c.fillText(f[0], x + 12, y + 14); c.font = '700 24px Inter, Arial, sans-serif'; c.fillText(f[1], x + 12, y + 35); });
    [[26, 26]].forEach(() => { [[24, H - 24], [W - 24, H - 24]].forEach(([x, y]) => { c.fillStyle = '#6b7078'; c.beginPath(); c.arc(x, y - 4, 6, 0, TAU); c.fill(); }); });
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, metalness: 0.55, roughness: 0.38 }));
  m.name = 'placaDatos'; m.receiveShadow = true; return m;
}

/** Entorno de estudio fotográfico (cajas de luz sobre fondo oscuro) para reflejos de catálogo en metales y pintura.
 *  Devuelve una textura PMREM lista para `scene.environment`. */
export function entornoEstudio(renderer) {
  const sc = new THREE.Scene();
  const cj = new THREE.Mesh(new THREE.BoxGeometry(24, 14, 24), new THREE.MeshBasicMaterial({ color: 0x2c3038, side: THREE.BackSide })); cj.position.y = 5; sc.add(cj);
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ color: 0x4a4f58 })); ps.rotation.x = -PI / 2; ps.position.y = -1.9; sc.add(ps);
  const luz = (w, h, pos, i, color = '#ffffff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0.5, 0); sc.add(m); };
  luz(9, 6, [1, 10, 3], 7);                    // caja de luz cenital
  luz(3, 8, [-9, 4, 4], 6, '#e3ebff');         // tira lateral izquierda
  luz(3, 8, [9.5, 4, 0], 4.5, '#fff0df');      // tira lateral derecha
  luz(12, 3, [0, 6, -10], 4, '#cfe0ff');       // contraluz
  luz(7, 2, [0, 0.2, 10], 1.6);                // relleno frontal bajo
  luz(5, 5, [-5, 5, 9], 2.6);                  // caja de luz frontal
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(sc, 0.025).texture; pm.dispose();
  sc.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return t;
}

/* ------------------------------------------------------------------ */
/*  API de consulta                                                    */
/* ------------------------------------------------------------------ */
/** Lista las sub-piezas (grupos con userData.esPieza) de un modelo. */
export function piezas(modelo) { const o = []; modelo.traverse((x) => { if (x !== modelo && x.userData && x.userData.esPieza) o.push(x); }); return o; }
/** Vista explosionada: t = 0 armado … 1 totalmente separado. `escala` multiplica las distancias. */
export function explotar(modelo, t = 1, escala = 1) { piezas(modelo).forEach((p) => { const h = p.userData.home, e = p.userData.explode; p.position.set(h.x + e.x * t * escala, h.y + e.y * t * escala, h.z + e.z * t * escala); }); return modelo; }
/** Cuenta triángulos y mallas de un objeto (para vigilar el presupuesto en VR). */
export function medir(obj) { let tri = 0, mallas = 0; obj.traverse((o) => { if (o.isMesh) { const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tri += n * (o.isInstancedMesh ? o.count : 1); mallas++; } }); return { triangulos: Math.round(tri), mallas }; }
/** Fusiona un modelo en una malla por material (mucho menos draw calls). Úsalo para equipos de fondo que no se
 *  van a desarmar ni animar: se pierden las sub-piezas. Devuelve un grupo nuevo con la misma posición/rotación/escala. */
export function fusionar(modelo) {
  modelo.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(modelo.matrixWorld).invert(), lotes = new Map(), g = new THREE.Group();
  g.name = modelo.name + 'Fusionado'; g.userData = { producto: modelo.userData.producto, fusionado: true }; g.position.copy(modelo.position); g.quaternion.copy(modelo.quaternion); g.scale.copy(modelo.scale);
  const m4 = new THREE.Matrix4();
  modelo.traverse((o) => {
    if (!o.isMesh || !o.visible) return; m4.multiplyMatrices(inv, o.matrixWorld);
    const meter = (mx) => { const q = o.geometry.clone().applyMatrix4(mx); let a = lotes.get(o.material); if (!a) lotes.set(o.material, a = []); a.push(q); };
    if (o.isInstancedMesh) { const mi = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mi); meter(new THREE.Matrix4().multiplyMatrices(m4, mi)); } } else meter(m4.clone());
  });
  for (const [m, gs] of lotes) { const conColor = gs.every((q) => q.attributes.color); if (!conColor) gs.forEach((q) => q.attributes.color && q.deleteAttribute('color')); const me = new THREE.Mesh(unir(gs), m); me.castShadow = !m.transparent; me.receiveShadow = true; me.name = m.name || 'malla'; g.add(me); }
  return g;
}
/** Libera geometrías de un modelo (los materiales y texturas son compartidos: no se liberan). */
export function liberar(obj) { obj.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); obj.removeFromParent(); }

/* ================================================================== */
/*  RODAMIENTO (partes reutilizables)                                  */
/* ================================================================== */
function perfilesRodamiento(d, D, B) {
  const rp = (D + d) / 4, rb = (D - d) / 2 * 0.3, rg = rb * 1.04, re = rp + rb * 0.58, ri = rp - rb * 0.58, t1 = Math.acos((re - rp) / rg), h = B / 2;
  const ext = [[re, -h], [D / 2, -h], [D / 2, h], [re, h], ...arco(rp, 0, rg, t1, -t1, 10).map(([r, y]) => [r, y, 1])];
  const int = [[d / 2, -h], [ri, -h], ...arco(rp, 0, rg, PI + t1, PI - t1, 10).map(([r, y]) => [r, y, 1]), [ri, h], [d / 2, h]];
  ext[4][2] = 0; ext[ext.length - 1][2] = 0; int[2][2] = 0; int[int.length - 3][2] = 0;
  return { rp, rb, re, ri, ext, int, nb: Math.max(7, Math.floor(TAU * rp / (rb * 2) * 0.62)) };
}
function selloRodamiento(P, z, texto) {
  const cv = lienzo(512, 512, (c, w, h) => { c.fillStyle = '#1a1b20'; c.fillRect(0, 0, w, h); c.fillStyle = '#9aa0aa'; c.font = '700 30px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const R = w * 0.5 * ((P.re + P.ri) / 2 / P.re) * 0.985; const ch = texto.split(''); const paso = 0.085; [0, PI].forEach((a0) => { ch.forEach((l, i) => { const a = a0 - PI / 2 + (i - (ch.length - 1) / 2) * paso; c.save(); c.translate(w / 2 + Math.cos(a) * R, h / 2 + Math.sin(a) * R); c.rotate(a + PI / 2); c.fillText(l, 0, 0); c.restore(); }); }); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = new THREE.RingGeometry(P.ri + 0.0002, P.re - 0.0002, S(64), 1);
  const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / P.re * 0.5 + 0.5, pos.getY(i) / P.re * 0.5 + 0.5);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, metalness: 0.05, side: THREE.DoubleSide })); m.position.z = z; if (z < 0) m.rotation.y = PI; m.receiveShadow = true; return m;
}
function rodamientoCompacto(nombre, titulo, desc, ex, { d, D, B }) {
  const P = perfilesRodamiento(d, D, B), pz = new Pieza(nombre, titulo, desc, ex);
  pz.add(torno(P.ext, { segs: 40, bisel: 0.0006 }), mat.aceroPulido(), { r: EZ }).add(torno(P.int, { segs: 40, bisel: 0.0006 }), mat.aceroPulido(), { r: EZ });
  pz.add(tubo(P.re - 0.0003, P.ri + 0.0003, B * 0.36, B * 0.40, { segs: 40, bisel: 0 }), mat.hule(), { r: EZ }).add(tubo(P.re - 0.0003, P.ri + 0.0003, -B * 0.40, -B * 0.36, { segs: 40, bisel: 0 }), mat.hule(), { r: EZ });
  pz.obj(instancias(new THREE.SphereGeometry(P.rb, 12, 8), mat.aceroPulido(), anillo(P.nb, P.rp, (x, y) => ({ p: [x, y, 0] }))));
  return pz;
}

/** Rodamiento rígido de bolas (por defecto 6208: 40 × 80 × 18 mm). Es pequeño: usa `escala` si lo quieres exhibir grande.
 *  Sub-piezas: aroExterior, aroInterior, bolas, jaula, selloDelantero, selloTrasero */
export function rodamiento({ d = 0.040, D = 0.080, B = 0.018, marca = 'TU MARCA', modelo = '6208-2RS', escala = 1 } = {}) {
  const P = perfilesRodamiento(d, D, B), g = producto('rodamiento', 'Rodamiento rígido de bolas', 'Soporta cargas radiales y axiales con muy baja fricción. Sellado y lubricado de por vida.', [['Modelo', modelo], ['Diámetro interior', (d * 1000).toFixed(0) + ' mm'], ['Diámetro exterior', (D * 1000).toFixed(0) + ' mm'], ['Ancho', (B * 1000).toFixed(0) + ' mm']]);
  const y = D / 2, k = D / 0.08;
  new Pieza('aroExterior', 'Aro exterior', 'Pista exterior de acero templado y rectificado; se aloja en la carcasa de la máquina.', [0, 0, -0.045 * k]).add(torno(P.ext, { segs: 96, bisel: 0.0007 }), mat.aceroPulido(), { r: EZ }).fin(g, [0, y, 0]);
  new Pieza('aroInterior', 'Aro interior', 'Pista interior que se monta a presión sobre el eje.', [0, 0, 0]).add(torno(P.int, { segs: 96, bisel: 0.0007 }), mat.aceroPulido(), { r: EZ }).fin(g, [0, y, 0]);
  new Pieza('bolas', 'Bolas', 'Elementos rodantes de acero al cromo de alta precisión.', [0, 0, 0.04 * k]).obj(instancias(new THREE.SphereGeometry(P.rb, S(24), S(16)), mat.aceroPulido(), anillo(P.nb, P.rp, (x, yy) => ({ p: [x, yy, 0] })))).fin(g, [0, y, 0]);
  const ja = new Pieza('jaula', 'Jaula', 'Mantiene las bolas separadas a la misma distancia para que giren sin rozarse.', [0, 0, 0.075 * k]);
  ja.add(tubo(P.rp + P.rb * 0.36, P.rp - P.rb * 0.36, -P.rb * 0.78, -P.rb * 0.62, { segs: 96, bisel: 0.0003 }), mat.laton(), { r: EZ });
  { const hueco = TAU * P.rp / P.nb - P.rb * 2.12; anillo(P.nb, P.rp, (x, yy, a) => { ja.add(caja(P.rb * 0.72, hueco, P.rb * 1.28, 0.0006, 1), mat.laton(), { p: [x, yy, -P.rb * 0.06], r: [0, 0, a] }); }, PI / P.nb); }
  ja.fin(g, [0, y, 0]);
  new Pieza('selloDelantero', 'Sello delantero', 'Sello de hule que retiene la grasa y evita la entrada de polvo y humedad.', [0, 0, 0.11 * k]).obj(selloRodamiento(P, B * 0.38, `${marca}  ${modelo}`)).fin(g, [0, y, 0]);
  new Pieza('selloTrasero', 'Sello trasero', 'Segundo sello: el rodamiento queda protegido por ambos lados.', [0, 0, -0.09 * k]).obj(selloRodamiento(P, -B * 0.38, `${marca}  ${modelo}`)).fin(g, [0, y, 0]);
  g.userData.rotacion = { eje: 'z', piezas: ['aroInterior'] };
  g.scale.setScalar(escala); return g;
}

/* ================================================================== */
/*  MOTOR ELÉCTRICO                                                    */
/* ================================================================== */
/** Motor eléctrico trifásico de inducción (armazón tipo 132). Interior completo.
 *  Sub-piezas: carcasa, base, estator, bobinado, rotor, eje, rodamientoDelantero, rodamientoTrasero,
 *  tapaDelantera, tapaTrasera, ventilador, cubiertaVentilador, cajaConexiones, bornera, tapaCaja,
 *  tornillosDelanteros, tornillosTraseros */
export function motorElectrico({ color = '#2563d8', colorCubierta = '#20242b', marca = 'TU MARCA', potencia = '7.5 kW (10 HP)', interior = true } = {}) {
  const H = 0.132, g = producto('motorElectrico', 'Motor eléctrico trifásico', 'Motor de inducción de alta eficiencia para servicio continuo en bombas, ventiladores, bandas y compresores.', [['Potencia', potencia], ['Velocidad', '1,760 rpm'], ['Tensión', '220 / 440 V'], ['Eficiencia', 'IE3 Premium'], ['Protección', 'IP55']]);
  const pin = mat.pintura(color), at = [0, H, 0];

  // --- Carcasa aletada (hueca) ---
  const ca = new Pieza('carcasa', 'Carcasa', 'Cuerpo de fundición con aletas que disipan el calor del motor.', [0, 0.30, 0]);
  ca.add(tubo(0.112, 0.100, -0.13, 0.13, { segs: 64 }), pin, { r: EZ });
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, top = Math.abs(Math.atan2(Math.sin(a - PI / 2), Math.cos(a - PI / 2))) < 0.42, bot = Math.abs(Math.atan2(Math.sin(a + PI / 2), Math.cos(a + PI / 2))) < 0.95; if (top || bot) continue; const lat = Math.abs(Math.cos(a)) > 0.93 && Math.cos(a) > 0; const hh = lat ? 0.008 : 0.019; ca.add(caja(0.0036, hh, 0.246, 0.0012, 1), pin, { p: [Math.cos(a) * (0.110 + hh / 2), Math.sin(a) * (0.110 + hh / 2), 0], r: [0, 0, a - PI / 2] }); }
  ca.add(caja(0.096, 0.02, 0.096, 0.004), pin, { p: [0, 0.117, 0] });
  ca.add(caja(0.012, 0.062, 0.084, 0.003), pin, { p: [0.1165, 0, 0] });                            // plano para la placa
  ca.add(cil(0.012, 0.012, 16), pin, { p: [0, 0.113, 0.098] });
  ca.add(new THREE.TorusGeometry(0.014, 0.0042, S(10), S(24)), mat.zinc(), { p: [0, 0.138, 0.098], r: [0, PI / 2, 0] }).add(cil(0.006, 0.012, 12), mat.zinc(), { p: [0, 0.122, 0.098] });
  const pl = placaDatos({ marca, titulo: 'MOTOR 3~', filas: [['POTENCIA', potencia], ['RPM', '1760'], ['VOLTS', '220/440'], ['AMP', '26.4/13.2'], ['EFIC.', 'IE3 91.7%'], ['ARMAZÓN', '132M · IP55']], w: 0.074, h: 0.05 });
  pl.position.set(0.1228, 0, 0); pl.rotation.y = PI / 2; ca.obj(pl);
  ca.fin(g, at);

  // --- Base (patas) ---
  const ba = new Pieza('base', 'Base de montaje', 'Patas con barrenos para atornillar el motor a su cimentación.', [0, -0.14, 0]);
  const pie = [[0.060, -0.132], [0.137, -0.132], [0.137, -0.118], [0.108, -0.118], [0.100, -0.046], [0.060, -0.090]];
  ba.add(extruir(pie, 0.20, { bisel: 0.002 }), pin, { p: [0, 0, -0.10] }).add(extruir(pie.map(([x, y]) => [-x, y]).reverse(), 0.20, { bisel: 0.002 }), pin, { p: [0, 0, -0.10] });
  [[0.123, 0.07], [0.123, -0.07], [-0.123, 0.07], [-0.123, -0.07]].forEach(([x, z]) => ba.add(cil(0.0062, 0.0008, 16), mat.negro(), { p: [x, -0.1177, z] }));
  ba.fin(g, at);

  if (interior) {
    // --- Estator: paquete de láminas ranurado ---
    const es = new Pieza('estator', 'Estator', 'Paquete de láminas de acero al silicio. Aloja el bobinado y crea el campo magnético giratorio.', [0, 0, 0]);
    const ran = 24, hoyo = []; for (let i = 0; i < ran; i++) { const a = i / ran * TAU, w = TAU / ran; [[0.062, -0.5], [0.062, -0.2], [0.066, -0.2], [0.068, -0.3], [0.081, -0.3], [0.081, 0.3], [0.068, 0.3], [0.066, 0.2], [0.062, 0.2]].forEach(([r, f]) => hoyo.push([Math.cos(a + f * w) * r, Math.sin(a + f * w) * r])); }
    es.add(extruir(circulo(0.0995, S(64)), 0.14, { bisel: 0, hoyos: [hoyo.reverse()], curva: 4 }), mat.laminado(), { p: [0, 0, -0.07] });
    es.fin(g, at);
    // --- Bobinado de cobre ---
    const bo = new Pieza('bobinado', 'Bobinado', 'Bobinas de alambre de cobre esmaltado. Al energizarse generan el campo magnético que mueve al rotor.', [0, 0, 0]);
    for (let i = 0; i < ran; i++) { const a = i / ran * TAU; bo.add(caja(0.0115, 0.0105, 0.142, 0.002, 1), mat.cobreBobina(), { p: [Math.cos(a) * 0.0745, Math.sin(a) * 0.0745, 0], r: [0, 0, a] }); }
    [-1, 1].forEach((s) => { bo.add(new THREE.TorusGeometry(0.0775, 0.0155, S(14), S(64)), mat.cobreBobina(), { p: [0, 0, s * 0.087], s: [1, 1, 1.25] }); });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13; [-1, 1].forEach((s) => bo.add(new THREE.TorusGeometry(0.0162, 0.0016, 6, 16), mat.plastico('#e9e6da', 0.8), { p: [Math.cos(a) * 0.0775, Math.sin(a) * 0.0775, s * 0.087], r: [PI / 2, 0, a], s: [1, 1.25, 1] })); }
    bo.fin(g, at);
    // --- Rotor jaula de ardilla ---
    const ro = new Pieza('rotor', 'Rotor', 'Jaula de ardilla de aluminio inyectado sobre láminas de acero. Es la parte que gira.', [0, 0, 0.34]);
    const cvR = () => lienzo(256, 128, (c, w, h) => { c.fillStyle = '#6c7078'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9ccd1'; c.lineWidth = 5; for (let i = -4; i < 36; i++) { c.beginPath(); c.moveTo(i * 9.14, 0); c.lineTo(i * 9.14 + 18.3, h); c.stroke(); } });
    const mr = M_('rotorLam', () => new THREE.MeshStandardMaterial({ map: tex('rotor', cvR, { srgb: true }), metalness: 0.9, roughness: 0.42 }));
    ro.add(tubo(0.0608, 0.0235, -0.07, 0.07, { segs: 56, bisel: 0.0008 }), mr, { r: EZ });
    [-1, 1].forEach((s) => { ro.add(tubo(0.058, 0.040, s > 0 ? 0.07 : -0.083, s > 0 ? 0.083 : -0.07, { segs: 48 }), mat.aluminio(), { r: EZ }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; ro.add(caja(0.014, 0.003, 0.012, 0.001, 1), mat.aluminio(), { p: [Math.cos(a) * 0.049, Math.sin(a) * 0.049, s * 0.089], r: [0, 0, a] }); } });
    ro.fin(g, at);
  }
  // --- Eje ---
  const ej = new Pieza('eje', 'Eje', 'Flecha de acero rectificado que transmite el giro a la máquina. Incluye cuña de arrastre.', [0, 0, 0.34]);
  ej.add(escalonado([[-0.228, 0.011], [-0.185, 0.0175], [-0.125, 0.021], [-0.07, 0.0238], [0.07, 0.021], [0.125, 0.0175], [0.186, 0.016]], 0.268, { segs: 32, bisel: 0.001 }), mat.acero(), { r: EZ });
  ej.add(caja(0.0052, 0.005, 0.052, 0.0012, 1), mat.aceroOscuro(), { p: [0, 0.0162, 0.232] });
  ej.fin(g, at);
  rodamientoCompacto('rodamientoDelantero', 'Rodamiento delantero', 'Rodamiento de bolas del lado de la carga. Soporta el eje y la fuerza de la transmisión.', [0, 0, 0.47], { d: 0.035, D: 0.072, B: 0.017 }).fin(g, [0, H, 0.150]);
  rodamientoCompacto('rodamientoTrasero', 'Rodamiento trasero', 'Rodamiento de bolas del lado del ventilador.', [0, 0, -0.20], { d: 0.035, D: 0.072, B: 0.017 }).fin(g, [0, H, -0.150]);

  // --- Tapas ---
  const perfTapa = [[0.0205, 0.004], [0.0995, 0.004], [0.0995, 0.0], [0.118, 0.0], [0.118, 0.016], [0.104, 0.016], [0.088, 0.034], [0.050, 0.042], [0.050, 0.052], [0.0205, 0.052]];
  const td = new Pieza('tapaDelantera', 'Tapa delantera', 'Tapa del lado de la carga. Centra el eje y aloja el rodamiento delantero.', [0, 0, 0.60]);
  td.add(torno(perfTapa, { segs: 64 }), pin, { r: EZ, p: [0, 0, 0.13] });
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; td.add(caja(0.02, 0.026, 0.016, 0.003, 1), pin, { p: [Math.cos(a) * 0.121, Math.sin(a) * 0.121, 0.138], r: [0, 0, a + PI / 2] }); }
  td.fin(g, at);
  const tt = new Pieza('tapaTrasera', 'Tapa trasera', 'Tapa del lado del ventilador. Aloja el rodamiento trasero.', [0, 0, -0.33]);
  tt.add(torno(perfTapa.map(([r, a]) => [r, -a]).reverse(), { segs: 64 }), pin, { r: EZ, p: [0, 0, -0.13] });
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; tt.add(caja(0.02, 0.026, 0.016, 0.003, 1), pin, { p: [Math.cos(a) * 0.121, Math.sin(a) * 0.121, -0.138], r: [0, 0, a + PI / 2] }); }
  tt.fin(g, at);
  new Pieza('tornillosDelanteros', 'Tornillos de la tapa delantera', 'Cuatro tornillos pasantes que unen la tapa con la carcasa.', [0, 0, 0.74]).obj(tornillos(anillo(4, 0.125, (x, y) => ({ p: [x, y, 0.146], d: [0, 0, 1] }), PI / 4), 0.0058, 0.03)).fin(g, at);
  new Pieza('tornillosTraseros', 'Tornillos de la tapa trasera', 'Cuatro tornillos pasantes del lado del ventilador.', [0, 0.16, -0.33]).obj(tornillos(anillo(4, 0.125, (x, y) => ({ p: [x, y, -0.146], d: [0, 0, -1] }), PI / 4), 0.0058, 0.03)).fin(g, at);

  // --- Ventilador y cubierta ---
  const ve = new Pieza('ventilador', 'Ventilador', 'Impulsa aire sobre las aletas de la carcasa para enfriar el motor.', [0, 0, -0.50]);
  const pv = mat.plastico('#1a1c20', 0.55);
  ve.add(tubo(0.026, 0.011, -0.226, -0.192, { segs: 32 }), pv, { r: EZ }).add(tubo(0.098, 0.024, -0.196, -0.192, { segs: 48, bisel: 0.0006 }), pv, { r: EZ });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ve.add(caja(0.070, 0.0032, 0.030, 0.001, 1), pv, { p: [Math.cos(a) * 0.062, Math.sin(a) * 0.062, -0.211], r: [0, 0, a] }); }
  ve.fin(g, at);
  const cu = new Pieza('cubiertaVentilador', 'Cubierta del ventilador', 'Protege el ventilador y dirige el aire hacia las aletas. Rejilla de seguridad.', [0, 0, -0.68]);
  const pc = mat.pintura(colorCubierta);
  cu.add(torno([[0.106, -0.2505], [0.112, -0.2505], [0.1255, -0.236], [0.1255, -0.137], [0.1232, -0.137], [0.1232, -0.235], [0.111, -0.2482], [0.106, -0.2482]], { segs: 64, bisel: 0.0006 }), pc, { r: EZ });
  const rej = new THREE.Mesh(new THREE.CircleGeometry(0.1075, S(48)), mat.rejilla(colorCubierta)); rej.position.z = -0.2494; rej.rotation.y = PI; rej.castShadow = true; cu.obj(rej);
  cu.obj(tornillos(anillo(4, 0.1258, (x, y, a) => ({ p: [x, y, -0.152], d: [Math.cos(a), Math.sin(a), 0] }), PI / 4), 0.0042, 0.006));
  cu.fin(g, at);

  // --- Caja de conexiones ---
  const cx = new Pieza('cajaConexiones', 'Caja de conexiones', 'Aquí llega la alimentación eléctrica. Protege las terminales contra polvo y agua.', [0, 0.40, 0]);
  const yb = 0.127; // base de la caja
  cx.add(caja(0.104, 0.005, 0.104, 0.002, 1), pin, { p: [0, yb + 0.0025, 0] });
  [[0, 0.05, 0.104, 0.005], [0, -0.05, 0.104, 0.005], [0.05, 0, 0.005, 0.104], [-0.05, 0, 0.005, 0.104]].forEach(([x, z, w, d]) => cx.add(caja(w, 0.046, d, 0.002, 1), pin, { p: [x, yb + 0.026, z] }));
  cx.add(hex(0.016, 0.012), mat.plastico('#8d9299', 0.45), { p: [0.058, yb + 0.024, 0.012], r: [0, 0, PI / 2] }).add(cil(0.011, 0.02, 16, 0.008), mat.plastico('#8d9299', 0.45), { p: [0.073, yb + 0.024, 0.012], r: [0, 0, -PI / 2] }).add(cil(0.006, 0.05, 12), mat.hule(), { p: [0.105, yb + 0.024, 0.012], r: [0, 0, PI / 2] });
  cx.fin(g, at);
  const bn = new Pieza('bornera', 'Bornera', 'Tablilla con seis terminales para conectar el motor en estrella o delta.', [0, 0.52, 0]);
  bn.add(caja(0.074, 0.012, 0.05, 0.002, 1), mat.plastico('#2a211c', 0.6), { p: [0, yb + 0.011, 0] });
  for (let i = 0; i < 6; i++) { const x = -0.024 + (i % 3) * 0.024, z = i < 3 ? -0.012 : 0.012; bn.add(cil(0.003, 0.016, 10), mat.laton(), { p: [x, yb + 0.024, z] }).add(hex(0.0058, 0.004), mat.laton(), { p: [x, yb + 0.021, z] }); }
  for (let i = 0; i < 3; i++) bn.add(caja(0.008, 0.0016, 0.032, 0.0005, 1), mat.cobre(), { p: [-0.024 + i * 0.024, yb + 0.018, 0] });
  bn.fin(g, at);
  const tc = new Pieza('tapaCaja', 'Tapa de la caja de conexiones', 'Tapa atornillada con empaque. Se retira para conectar los cables.', [0, 0.66, 0]);
  tc.add(caja(0.110, 0.011, 0.110, 0.004), pin, { p: [0, yb + 0.0545, 0] }).add(caja(0.07, 0.003, 0.07, 0.0015, 1), pin, { p: [0, yb + 0.061, 0] });
  tc.obj(tornillos([[0.044, 0.044], [0.044, -0.044], [-0.044, 0.044], [-0.044, -0.044]].map(([x, z]) => ({ p: [x, yb + 0.06, z] })), 0.004, 0.01));
  tc.fin(g, at);
  g.userData.rotacion = { eje: 'z', piezas: ['rotor', 'eje', 'ventilador'] };
  return g;
}

/* ================================================================== */
/*  BOMBA CENTRÍFUGA                                                   */
/* ================================================================== */
function barridoVoluta({ a0 = 0.42, zc = 0.040, r0 = 0.020, r1 = 0.038, R = 0.098, pasos = 72, lados = 18 }) {
  pasos = S(pasos); lados = S(lados);
  const pos = [], idx = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos, ph = a0 + t * (TAU - a0), rs = r0 + (r1 - r0) * t, Rc = R + rs * 0.6, cx = Math.cos(ph), sy = Math.sin(ph);
    for (let j = 0; j <= lados; j++) { const ps = j / lados * TAU, rr = Rc + Math.cos(ps) * rs; pos.push(cx * rr, sy * rr, zc + Math.sin(ps) * rs); }
  }
  for (let i = 0; i < pasos; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const uv = new Float32Array(pos.length / 3 * 2); for (let i = 0, k = 0; i <= pasos; i++) for (let j = 0; j <= lados; j++) { uv[k++] = i / pasos * 6; uv[k++] = j / lados; } g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  // costura: promediar normales del primer y último lado de cada anillo
  const n = g.attributes.normal; for (let i = 0; i <= pasos; i++) { const a = i * (lados + 1), b = a + lados; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
function resorte(r, alambre, z0, z1, vueltas) { const pts = []; const n = vueltas * 16; for (let i = 0; i <= n; i++) { const a = i / 16 * TAU; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z0 + (z1 - z0) * i / n)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, alambre, 6, false); }

/** Bomba centrífuga horizontal de succión axial (tipo proceso). Interior completo.
 *  Sub-piezas: voluta, impulsor, junta, selloMecanico, tapaTrasera, tornillosCarcasa, soporte, eje,
 *  rodamientoDelantero, rodamientoTrasero, tapaRodamiento, cople, base */
export function bombaCentrifuga({ color = '#2563d8', marca = 'TU MARCA' } = {}) {
  const H = 0.20, at = [0, H, 0], pin = mat.pintura(color);
  const g = producto('bombaCentrifuga', 'Bomba centrífuga', 'Bomba de succión axial para agua y procesos industriales. Diseño de desmontaje posterior: se le da servicio sin desconectar la tubería.', [['Gasto', '45 m³/h'], ['Carga', '32 m'], ['Succión × descarga', '3" × 2"'], ['Velocidad', '1,750 rpm'], ['Sello', 'Mecánico']]);

  // --- Voluta (carcasa) ---
  const vo = new Pieza('voluta', 'Voluta', 'Carcasa en espiral: convierte la velocidad que el impulsor da al líquido en presión. Succión al frente, descarga hacia arriba.', [0, 0, 0.46]);
  vo.add(torno([[0.100, 0], [0.138, 0], [0.138, 0.014], [0.118, 0.062], [0.070, 0.070], [0.062, 0.075], [0.062, 0.130], [0.085, 0.130], [0.085, 0.146], [0.040, 0.146], [0.040, 0.066], [0.100, 0.058]], { segs: 72, bisel: 0.0018 }), pin, { r: EZ });
  vo.add(barridoVoluta({}), pin);
  const xd = 0.098 + 0.038 * 0.6, zd = 0.040;
  vo.add(tubo(0.038, 0.030, -0.01, 0.19, { segs: 40 }), pin, { p: [xd, 0, zd] }).add(torno([[0.030, 0.19], [0.076, 0.19], [0.076, 0.208], [0.046, 0.208], [0.046, 0.211], [0.030, 0.211]], { segs: 48 }), pin, { p: [xd, 0, zd] });
  anillo(4, 0.060, (x, z) => vo.add(cil(0.0075, 0.0008, 16), mat.negro(), { p: [xd + x, 0.2082, zd + z] }), PI / 4);
  anillo(8, 0.068, (x, y) => vo.add(cil(0.0075, 0.0008, 16), mat.negro(), { p: [x, y, 0.1462], r: [PI / 2, 0, 0] }), PI / 8);
  vo.add(caja(0.15, 0.062, 0.05, 0.004), pin, { p: [0, -0.150, 0.040] }).add(caja(0.21, 0.012, 0.075, 0.003), pin, { p: [0, -0.174, 0.040] });
  vo.add(hex(0.009, 0.008), mat.laton(), { p: [0, -0.137, 0.094], r: [PI / 2, 0, 0] }).add(hex(0.009, 0.008), mat.laton(), { p: [-0.055, 0.118, 0.066], r: [0.5, 0, 0.45] });
  vo.obj(tornillos([[0.085, 0.02], [0.085, 0.06], [-0.085, 0.02], [-0.085, 0.06]].map(([x, z]) => ({ p: [x, -0.168, z] })), 0.0065, 0.02));
  vo.fin(g, at);

  // --- Impulsor ---
  const im = new Pieza('impulsor', 'Impulsor', 'Rodete de bronce con álabes curvos. Al girar lanza el líquido hacia la voluta: es el corazón de la bomba.', [0, 0, 0.33]);
  const br = mat.bronce();
  im.add(tubo(0.092, 0.0138, 0.012, 0.0175, { segs: 64, bisel: 0.0008 }), br, { r: EZ }).add(torno([[0.0138, 0.0175], [0.030, 0.0175], [0.022, 0.046], [0.0138, 0.046]], { segs: 32, bisel: 0.0008, cerrado: true }), br, { r: EZ });
  const alabe = (() => { const ext = [], int = [], r1 = 0.030, r2 = 0.0915, be = 1.25, n = 14; for (let i = 0; i <= n; i++) { const r = r1 + (r2 - r1) * i / n, th = -be * Math.log(r / r1), dt = 0.0021 / r; ext.push([Math.cos(th + dt) * r, Math.sin(th + dt) * r]); int.push([Math.cos(th - dt) * r, Math.sin(th - dt) * r]); } return [...ext, ...int.reverse()]; })();
  for (let i = 0; i < 6; i++) im.add(extruir(alabe, 0.024, { bisel: 0.0006 }), br, { p: [0, 0, 0.017], r: [0, 0, i / 6 * TAU] });
  im.add(hex(0.014, 0.011), mat.zinc(), { p: [0, 0, 0.0515], r: [PI / 2, 0, 0] }).add(new THREE.SphereGeometry(0.0115, 16, 8, 0, TAU, 0, PI / 2), mat.zinc(), { p: [0, 0, 0.056], r: [PI / 2, 0, 0] });
  im.fin(g, at);

  new Pieza('junta', 'Junta de la carcasa', 'Empaque plano que sella la unión entre la voluta y la tapa trasera.', [0, 0, 0.17]).add(tubo(0.137, 0.101, -0.0008, 0.0008, { segs: 64, bisel: 0 }), mat.plastico('#3d6b55', 0.9), { r: EZ }).fin(g, at);

  // --- Sello mecánico ---
  const se = new Pieza('selloMecanico', 'Sello mecánico', 'Evita fugas por el eje: una cara de carbón gira contra un asiento cerámico, presionadas por un resorte.', [0, 0, 0.235]);
  se.add(tubo(0.030, 0.0178, -0.043, -0.036, { segs: 32, bisel: 0.0006 }), mat.plastico('#eceae4', 0.25), { r: EZ }).add(tubo(0.0275, 0.0178, -0.0355, -0.029, { segs: 32, bisel: 0.0006 }), mat.plastico('#18191b', 0.35), { r: EZ });
  se.add(resorte(0.0235, 0.0017, -0.028, -0.005, 5), mat.aceroPulido()).add(tubo(0.0275, 0.0172, -0.0045, 0.004, { segs: 32, bisel: 0.0006 }), mat.aceroPulido(), { r: EZ });
  se.fin(g, at);

  // --- Tapa trasera ---
  const ta = new Pieza('tapaTrasera', 'Tapa trasera', 'Cierra la carcasa por atrás y forma la cámara donde trabaja el sello mecánico.', [0, 0, 0.10]);
  ta.add(torno([[0.019, -0.05], [0.045, -0.05], [0.045, -0.016], [0.138, -0.016], [0.138, 0], [0.0995, 0], [0.0995, 0.010], [0.032, 0.010], [0.032, -0.044], [0.019, -0.044]], { segs: 72 }), pin, { r: EZ });
  ta.fin(g, at);
  new Pieza('tornillosCarcasa', 'Tornillos de la carcasa', 'Ocho espárragos con tuerca que unen voluta, tapa trasera y soporte.', [0, 0, -0.13]).obj(tuercas(anillo(8, 0.127, (x, y) => ({ p: [x, y, -0.045], d: [0, 0, -1] }), PI / 8), 0.0072)).fin(g, at);

  // --- Soporte de rodamientos ---
  const so = new Pieza('soporte', 'Soporte de rodamientos', 'Cuerpo de fundición que sostiene el eje sobre dos rodamientos y lo mantiene alineado.', [0, 0, 0]);
  so.add(torno([[0.0405, -0.262], [0.075, -0.262], [0.075, -0.250], [0.064, -0.250], [0.064, -0.105], [0.120, -0.045], [0.138, -0.045], [0.138, -0.016], [0.050, -0.016], [0.050, -0.095], [0.0405, -0.095]], { segs: 72, bisel: 0.0018 }), pin, { r: EZ });
  so.add(caja(0.085, 0.13, 0.085, 0.005), pin, { p: [0, -0.115, -0.195] }).add(caja(0.17, 0.013, 0.11, 0.003), pin, { p: [0, -0.1735, -0.195] });
  so.add(tubo(0.014, 0.0, 0.064, 0.070, { segs: 20, bisel: 0.0008 }), mat.laton(), { p: [0, 0, -0.17], r: [0, 0, -PI / 2] }).add(cil(0.0105, 0.0006, 20), mat.vidrio(), { p: [0.0703, 0, -0.17], r: [0, 0, PI / 2] });
  [-0.235, -0.115].forEach((z) => so.add(cil(0.004, 0.012, 8), mat.zinc(), { p: [0, 0.069, z] }).add(new THREE.SphereGeometry(0.0045, 10, 8), mat.zinc(), { p: [0, 0.076, z] }));
  so.obj(tornillos([[0.07, -0.16], [0.07, -0.23], [-0.07, -0.16], [-0.07, -0.23]].map(([x, z]) => ({ p: [x, -0.167, z] })), 0.0065, 0.02));
  const pl = placaDatos({ marca, titulo: 'BOMBA', filas: [['GASTO', '45 m³/h'], ['CARGA', '32 m'], ['RPM', '1750'], ['TAMAÑO', '3×2-8'], ['IMPULSOR', '184 mm'], ['SERIE', 'S360-0425']], w: 0.062, h: 0.042 });
  pl.position.set(0, 0.0655, -0.175); pl.rotation.x = -PI / 2; const pad = caja(0.07, 0.006, 0.05, 0.002, 1); so.add(pad, pin, { p: [0, 0.062, -0.175] }); so.obj(pl);
  so.fin(g, at);

  // --- Eje, rodamientos, tapa y cople ---
  const ej = new Pieza('eje', 'Eje', 'Flecha de acero inoxidable que lleva el giro del motor al impulsor.', [0, 0.26, 0]);
  ej.add(escalonado([[-0.36, 0.016], [-0.285, 0.0185], [-0.248, 0.020], [-0.22, 0.0245], [-0.13, 0.020], [-0.10, 0.0172], [0.0, 0.0138]], 0.050, { segs: 32, bisel: 0.001 }), mat.acero(), { r: EZ });
  ej.add(caja(0.005, 0.005, 0.045, 0.001, 1), mat.aceroOscuro(), { p: [0, 0.0162, -0.332] });
  ej.fin(g, at);
  rodamientoCompacto('rodamientoDelantero', 'Rodamiento delantero', 'Rodamiento del lado del impulsor; soporta la carga radial.', [0, 0.26, 0], { d: 0.040, D: 0.080, B: 0.018 }).fin(g, [0, H, -0.115]);
  rodamientoCompacto('rodamientoTrasero', 'Rodamiento trasero', 'Rodamiento del lado del cople; fija el eje en sentido axial.', [0, 0.26, 0], { d: 0.040, D: 0.080, B: 0.018 }).fin(g, [0, H, -0.235]);
  const tr2 = new Pieza('tapaRodamiento', 'Tapa del rodamiento', 'Retiene el rodamiento trasero y la grasa dentro del soporte.', [0, 0, -0.14]);
  tr2.add(tubo(0.070, 0.0195, -0.272, -0.262, { segs: 48 }), pin, { r: EZ }).obj(tornillos(anillo(4, 0.058, (x, y) => ({ p: [x, y, -0.272], d: [0, 0, -1] }), PI / 4), 0.0048, 0.012));
  tr2.fin(g, at);
  const co = new Pieza('cople', 'Cople', 'Medio cople que une el eje de la bomba con el del motor.', [0, 0.26, -0.10]);
  co.add(tubo(0.031, 0.0158, -0.36, -0.30, { segs: 40 }), mat.fundicion(), { r: EZ }).add(tubo(0.052, 0.030, -0.362, -0.344, { segs: 48 }), mat.fundicion(), { r: EZ });
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; co.add(caja(0.018, 0.02, 0.016, 0.003, 1), mat.fundicion(), { p: [Math.cos(a) * 0.04, Math.sin(a) * 0.04, -0.369], r: [0, 0, a] }); }
  co.add(tubo(0.0518, 0.03, -0.3445, -0.3395, { segs: 40, bisel: 0 }), mat.plastico('#c9461f', 0.7), { r: EZ });
  co.fin(g, at);

  // --- Base ---
  const bs = new Pieza('base', 'Base', 'Base de acero estructural que mantiene alineados bomba y motor.', [0, -0.14, 0]);
  bs.add(caja(0.30, 0.02, 0.56, 0.004), mat.lamina('#23272e'), { p: [0, -0.19, -0.115] });
  [[-0.12, 0.13], [0.12, 0.13], [-0.12, -0.36], [0.12, -0.36]].forEach(([x, z]) => bs.add(cil(0.009, 0.0008, 16), mat.negro(), { p: [x, -0.1797, z] }));
  bs.fin(g, at);
  g.userData.rotacion = { eje: 'z', piezas: ['impulsor', 'eje', 'cople'] };
  return g;
}

/* ================================================================== */
/*  VÁLVULA DE COMPUERTA                                               */
/* ================================================================== */
/** Válvula de compuerta bridada de vástago ascendente (3", clase 150). El flujo va a lo largo de X.
 *  Sub-piezas: cuerpo, asientos, compuerta, junta, bonete, tornillosBonete, vastago, empaquetadura,
 *  prensaestopas, volante, tuercaVolante.   userData.abrir(t) abre/cierra (0 cerrada … 1 abierta). */
export function valvulaCompuerta({ color = '#2563d8', colorVolante = '#c8281e', marca = 'TU MARCA' } = {}) {
  const H = 0.10, at = [0, H, 0], pin = mat.pintura(color);
  const g = producto('valvulaCompuerta', 'Válvula de compuerta', 'Válvula bridada de paso completo para abrir o cerrar el flujo. Vástago ascendente: de un vistazo se sabe si está abierta.', [['Tamaño', '3" (DN 80)'], ['Clase', '150'], ['Cuerpo', 'Acero al carbono'], ['Interiores', 'Acero inoxidable'], ['Extremos', 'Bridados RF']]);

  const cu = new Pieza('cuerpo', 'Cuerpo', 'Pieza principal por donde pasa el fluido. Bridas en ambos extremos para atornillarse a la tubería.', [0, 0, 0]);
  cu.add(torno([[0.040, -0.12], [0.066, -0.12], [0.066, -0.117], [0.10, -0.117], [0.10, -0.097], [0.060, -0.097], [0.054, -0.082], [0.068, -0.034], [0.068, 0.034], [0.054, 0.082], [0.060, 0.097], [0.10, 0.097], [0.10, 0.117], [0.066, 0.117], [0.066, 0.12], [0.040, 0.12]], { segs: 72, bisel: 0.0018 }), pin, { r: EX });
  cu.add(caja(0.098, 0.09, 0.088, 0.012, 3), pin, { p: [0, 0.075, 0] }).add(caja(0.172, 0.018, 0.128, 0.006), pin, { p: [0, 0.119, 0] });
  cu.add(caja(0.112, 0.0008, 0.034, 0.0003, 1), mat.negro(), { p: [0, 0.1282, 0] });
  [-1, 1].forEach((s) => anillo(4, 0.0795, (y, z) => cu.add(cil(0.0085, 0.0008, 16), mat.negro(), { p: [s * 0.1172, y, z], r: [0, 0, PI / 2] }), PI / 4));
  cu.add(extruir([[-0.03, -0.006], [0.012, -0.006], [0.012, -0.014], [0.034, 0], [0.012, 0.014], [0.012, 0.006], [-0.03, 0.006]], 0.004, { bisel: 0.0008 }), pin, { p: [0, -0.01, 0.0665] });
  cu.fin(g, at);
  const as = new Pieza('asientos', 'Asientos', 'Dos anillos de acero inoxidable contra los que cierra la compuerta para lograr el sello.', [0, -0.02, 0.24]);
  [-1, 1].forEach((s) => as.add(tubo(0.049, 0.040, s * 0.013 - 0.004, s * 0.013 + 0.004, { segs: 48, bisel: 0.0008 }), mat.aceroPulido(), { r: EX }));
  as.fin(g, at);
  const cm = new Pieza('compuerta', 'Compuerta', 'Cuña que sube y baja: abajo bloquea el paso por completo; arriba deja el tubo libre.', [0, 0.215, 0]);
  cm.add(torno([[0, -0.009], [0.050, -0.009], [0.050, 0.009], [0, 0.009]], { segs: 56, bisel: 0.002, cerrado: false }), mat.acero(), { r: EX });
  cm.add(caja(0.022, 0.03, 0.05, 0.004), mat.acero(), { p: [0, 0.052, 0] });
  cm.fin(g, at);
  new Pieza('junta', 'Junta del bonete', 'Empaque de grafito que sella la unión entre cuerpo y bonete.', [0, 0.07, 0]).add(caja(0.166, 0.002, 0.122, 0.0008, 1), mat.plastico('#2b2d31', 0.7), { p: [0, 0.129, 0] }).fin(g, at);

  const bo = new Pieza('bonete', 'Bonete', 'Tapa superior del cuerpo. Guía al vástago y sostiene el yugo con el volante.', [0, 0.36, 0]);
  bo.add(caja(0.172, 0.018, 0.128, 0.006), pin, { p: [0, 0.139, 0] });
  bo.add(torno([[0.0125, 0.148], [0.050, 0.148], [0.032, 0.235], [0.032, 0.272], [0.0125, 0.272]], { segs: 48, bisel: 0.002 }), pin);
  bo.add(caja(0.118, 0.016, 0.036, 0.004), pin, { p: [0, 0.250, 0] });
  [-1, 1].forEach((s) => bo.add(caja(0.015, 0.165, 0.030, 0.004), pin, { p: [s * 0.050, 0.335, 0] }));
  bo.add(caja(0.118, 0.028, 0.05, 0.006), pin, { p: [0, 0.405, 0] });
  bo.add(tubo(0.024, 0.0118, 0.419, 0.432, { segs: 32 }), mat.laton());
  const pl = placaDatos({ marca, titulo: 'VÁLVULA', filas: [['TAMAÑO', '3" · 150#'], ['CUERPO', 'WCB'], ['INT.', 'TRIM 8'], ['TEMP. MÁX', '425 °C']], w: 0.05, h: 0.026 });
  pl.position.set(0, 0.405, 0.0256); bo.obj(pl);
  bo.fin(g, at);
  const tb = new Pieza('tornillosBonete', 'Tornillos del bonete', 'Seis tornillos con tuerca que mantienen apretada la unión cuerpo–bonete.', [0, 0.36, 0.20]);
  const pb = []; [-0.068, 0, 0.068].forEach((x) => [-0.05, 0.05].forEach((z) => pb.push([x, z])));
  tb.obj(tornillos(pb.map(([x, z]) => ({ p: [x, 0.148, z] })), 0.0075, 0.036)).obj(tuercas(pb.map(([x, z]) => ({ p: [x, 0.110, z], d: [0, -1, 0] })), 0.0075));
  tb.fin(g, at);

  const va = new Pieza('vastago', 'Vástago', 'Barra roscada que une el volante con la compuerta. Al girar el volante, sube o baja.', [0, 0.47, 0]);
  va.add(cil(0.011, 0.26, 24), mat.aceroPulido(), { p: [0, 0.17, 0] }).add(cil(0.0112, 0.205, 24), mat.rosca(), { p: [0, 0.40, 0] });
  va.add(caja(0.032, 0.012, 0.03, 0.002, 1), mat.acero(), { p: [0, 0.046, 0] });
  va.fin(g, at);
  const em = new Pieza('empaquetadura', 'Empaquetadura', 'Anillos de grafito trenzado que sellan alrededor del vástago para que no haya fugas.', [0, 0.36, 0.17]);
  for (let i = 0; i < 4; i++) em.add(new THREE.TorusGeometry(0.0165, 0.0042, 8, S(28)), mat.hule(), { p: [0, 0.243 + i * 0.008, 0], r: [PI / 2, 0, 0] });
  em.fin(g, at);
  const pr = new Pieza('prensaestopas', 'Prensaestopas', 'Brida que comprime la empaquetadura. Se reaprieta para eliminar pequeñas fugas.', [0, 0.36, 0.29]);
  pr.add(tubo(0.0215, 0.0118, 0.268, 0.292, { segs: 32 }), mat.zinc()).add(caja(0.092, 0.011, 0.032, 0.005), mat.zinc(), { p: [0, 0.293, 0] });
  pr.obj(tornillos([[-0.034, 0], [0.034, 0]].map(([x, z]) => ({ p: [x, 0.2985, z] })), 0.0055, 0.045));
  pr.fin(g, at);

  const vl = new Pieza('volante', 'Volante', 'Se gira a mano para abrir o cerrar la válvula.', [0, 0.50, 0]);
  const pv = mat.pintura(colorVolante), yv = 0.452;
  vl.add(new THREE.TorusGeometry(0.110, 0.0105, S(14), S(64)), pv, { p: [0, yv, 0], r: [PI / 2, 0, 0] });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; vl.add(caja(0.088, 0.011, 0.016, 0.004), pv, { p: [Math.cos(a) * 0.062, yv - 0.004, Math.sin(a) * 0.062], r: [0, -a, 0] }); }
  vl.add(torno([[0.0125, yv - 0.02], [0.030, yv - 0.02], [0.026, yv + 0.012], [0.0125, yv + 0.012]], { segs: 32, bisel: 0.002 }), pv);
  vl.fin(g, at);
  new Pieza('tuercaVolante', 'Tuerca del volante', 'Fija el volante al buje roscado del yugo.', [0, 0.60, 0]).add(hex(0.021, 0.012), mat.zinc(), { p: [0, yv + 0.019, 0] }).fin(g, at);

  /** Abre o cierra la válvula: t = 0 cerrada … 1 abierta (mueve compuerta, vástago y gira el volante). */
  g.userData.abrir = (t) => { t = Math.min(1, Math.max(0, t)); const d = 0.092 * t; ['compuerta', 'vastago'].forEach((n) => { const p = g.getObjectByName(n); p.userData.home.y = H + d; p.position.y = H + d; }); g.getObjectByName('volante').rotation.y = -t * TAU * 4; g.userData.apertura = t; };
  g.userData.apertura = 0;
  return g;
}

/* Curva un plano (en XY) sobre un cilindro de radio R con eje X: lo "pega" a un tanque. */
function curvar(g, R, a0 = 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getY(i) / R + a0; p.setXYZ(i, p.getX(i), R * Math.sin(a), R * Math.cos(a)); } g.computeVertexNormals(); return g; }

/* ================================================================== */
/*  COMPRESOR DE PISTÓN                                                */
/* ================================================================== */
function estadio(ax, ay, ra, bx, by, rb, n = 20) {     // contorno de banda alrededor de dos poleas
  const d = Math.hypot(bx - ax, by - ay), ga = Math.atan2(by - ay, bx - ax), al = Math.asin(Math.max(-1, Math.min(1, (rb - ra) / d))), o = [];
  for (let i = 0; i <= n; i++) { const a = ga - (PI / 2 + al) + i / n * (PI + 2 * al); o.push([bx + Math.cos(a) * rb, by + Math.sin(a) * rb]); }
  for (let i = 0; i <= n; i++) { const a = ga + (PI / 2 + al) + i / n * (PI - 2 * al); o.push([ax + Math.cos(a) * ra, ay + Math.sin(a) * ra]); }
  return o;
}
function caratula(texto = 'psi', max = 200) {
  return lienzo(256, 256, (c, w) => { const m = w / 2; c.fillStyle = '#f4f4f2'; c.beginPath(); c.arc(m, m, m, 0, TAU); c.fill(); c.strokeStyle = '#15171a'; c.fillStyle = '#15171a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i <= 40; i++) { const a = PI * 0.75 + i / 40 * PI * 1.5, l = i % 5 === 0 ? 20 : 10; c.lineWidth = i % 5 === 0 ? 4 : 2; c.beginPath(); c.moveTo(m + Math.cos(a) * (m - 14), m + Math.sin(a) * (m - 14)); c.lineTo(m + Math.cos(a) * (m - 14 - l), m + Math.sin(a) * (m - 14 - l)); c.stroke(); if (i % 10 === 0) { c.font = '700 22px Arial'; c.fillText(String(max * i / 40), m + Math.cos(a) * (m - 54), m + Math.sin(a) * (m - 54)); } }
    c.strokeStyle = '#c8281e'; c.lineWidth = 8; c.beginPath(); c.arc(m, m, m - 10, PI * 0.75 + PI * 1.5 * 0.82, PI * 0.75 + PI * 1.5); c.stroke();
    c.font = '600 20px Arial'; c.fillText(texto, m, m + 44); c.strokeStyle = '#c8281e'; c.lineWidth = 5; const an = PI * 0.75 + PI * 1.5 * 0.6; c.beginPath(); c.moveTo(m - Math.cos(an) * 18, m - Math.sin(an) * 18); c.lineTo(m + Math.cos(an) * (m - 40), m + Math.sin(an) * (m - 40)); c.stroke(); c.fillStyle = '#15171a'; c.beginPath(); c.arc(m, m, 10, 0, TAU); c.fill(); });
}
function manometro(r = 0.032) {
  const g = new THREE.Group(); g.name = 'manometroCuerpo';
  const c = new THREE.Mesh(unir([tr(torno([[0, 0], [r, 0], [r, 0.022], [r - 0.004, 0.022], [r - 0.004, 0.019], [0, 0.019]], { segs: 32, bisel: 0.001, cerrado: false }), { r: EZ })]), mat.aceroPulido()); c.castShadow = true;
  const t = new THREE.CanvasTexture(caratula()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const d = new THREE.Mesh(new THREE.CircleGeometry(r - 0.0045, 32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); d.position.z = 0.0195;
  const v = new THREE.Mesh(new THREE.CircleGeometry(r - 0.0042, 32), mat.vidrio()); v.position.z = 0.0215;
  g.add(c, d, v); return g;
}

/** Compresor de aire de pistón, dos cilindros en V, tanque horizontal de 300 L, transmisión por banda.
 *  Sub-piezas: tanque, motor, carter, cilindros, cabezas, filtrosAire, volante, poleaMotor, banda,
 *  guardaBanda, tuberiaDescarga, presostato, manometro, valvulaSeguridad, valvulaSalida */
export function compresor({ color = '#2563d8', colorGuarda = '#f0b020', marca = 'TU MARCA' } = {}) {
  const g = producto('compresor', 'Compresor de aire', 'Compresor de pistón de dos cilindros con tanque de 300 litros. Aire comprimido confiable para taller y línea de producción.', [['Potencia', '7.5 kW (10 HP)'], ['Tanque', '300 L'], ['Presión máx.', '175 psi (12 bar)'], ['Entrega de aire', '990 L/min'], ['Transmisión', 'Banda en V']]);
  const pin = mat.pintura(color), osc = mat.pintura('#20242b'), Yt = 0.42, R = 0.25, L = 0.42, Yp = 0.711;
  // --- Tanque ---
  const ta = new Pieza('tanque', 'Tanque', 'Recipiente a presión de acero. Almacena el aire comprimido y amortigua los pulsos del compresor.', [0, 0, 0]);
  const pt = [[0, -L - 0.11]]; for (let i = 1; i <= 10; i++) { const t = -PI / 2 + i / 10 * PI / 2; pt.push([R * Math.cos(t), -L + 0.11 * Math.sin(t), 1]); } for (let i = 0; i < 10; i++) { const t = i / 10 * PI / 2; pt.push([R * Math.cos(t), L + 0.11 * Math.sin(t), 1]); } pt.push([0, L + 0.11]);
  ta.add(torno(pt, { segs: 64, cerrado: false, bisel: 0 }), pin, { r: EX, p: [0, Yt, 0] });
  [-L, L].forEach((x) => ta.add(new THREE.TorusGeometry(R + 0.0006, 0.0038, 6, S(64)), pin, { p: [x, Yt, 0], r: [0, PI / 2, 0] }));
  [-0.30, 0.30].forEach((x) => [-0.17, 0.17].forEach((z) => { ta.add(caja(0.065, 0.23, 0.05, 0.004), pin, { p: [x, 0.135, z] }).add(caja(0.10, 0.008, 0.09, 0.002, 1), pin, { p: [x, 0.019, z] }).add(caja(0.09, 0.015, 0.08, 0.004, 1), mat.hule(), { p: [x, 0.0075, z] }); }));
  ta.add(caja(0.95, 0.012, 0.36, 0.003), osc, { p: [0, Yp - 0.006, 0] });
  [-0.30, 0.30].forEach((x) => ta.add(caja(0.03, 0.075, 0.30, 0.003), osc, { p: [x, Yp - 0.045, 0] }));
  ta.add(hex(0.012, 0.014), mat.laton(), { p: [0, Yt - R - 0.006, 0] }).add(cil(0.005, 0.03, 8), mat.laton(), { p: [0.018, Yt - R - 0.012, 0], r: [0, 0, PI / 2] });
  const pl = placaDatos({ marca, titulo: 'COMPRESOR', filas: [['TANQUE', '300 L'], ['P. MÁX', '175 psi'], ['MOTOR', '10 HP'], ['ENTREGA', '990 L/min'], ['AÑO', '2026'], ['SERIE', 'S360-1187']], w: 0.11, h: 0.072 });
  pl.geometry.dispose(); pl.geometry = curvar(new THREE.PlaneGeometry(0.11, 0.072, 1, 6), R + 0.0015, 0.12); pl.position.set(0.16, Yt, 0); pl.rotation.set(0, 0, 0); ta.obj(pl);
  const lg = new THREE.Mesh(curvar(new THREE.PlaneGeometry(0.38, 0.078, 1, 8), R + 0.0012, 0.12), new THREE.MeshStandardMaterial({ map: (() => { const t = new THREE.CanvasTexture(lienzo(680, 140, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4f6fa'; c.font = '800 96px Inter, Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText(marca, 6, h / 2 + 4, w - 12); })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })(), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  lg.position.set(-0.19, Yt, 0); lg.name = 'rotulo'; ta.obj(lg);
  ta.fin(g);
  // --- Motor (modelo completo, a escala) ---
  const mo = motorElectrico({ color, marca }); mo.name = 'motor'; mo.scale.setScalar(0.8); mo.position.set(-0.20, Yp, -0.02);
  mo.userData.esPieza = true; mo.userData.info = { nombre: 'Motor eléctrico', descripcion: 'Motor trifásico de 10 HP que mueve al compresor por medio de la banda.' }; mo.userData.explode = new THREE.Vector3(-0.28, 0.32, 0); mo.userData.home = mo.position.clone();
  mo.traverse((o) => { if (o !== mo && o.userData.esPieza) o.userData.esPieza = false; });
  g.add(mo);
  const Am = [-0.20, Yp + 0.132 * 0.8], Bc = [0.24, Yp + 0.185], zc = -0.02;
  // --- Cabezal de compresión ---
  const ca = new Pieza('carter', 'Cárter', 'Aloja el cigüeñal y el aceite que lubrica bielas y pistones.', [0.30, 0.25, 0]);
  ca.add(caja(0.20, 0.25, 0.20, 0.02, 3), pin, { p: [0.24, Yp + 0.125, zc] }).add(caja(0.24, 0.012, 0.24, 0.003, 1), pin, { p: [0.24, Yp + 0.006, zc] });
  ca.add(tubo(0.05, 0.016, 0, 0.02, { segs: 32 }), pin, { r: EZ, p: [Bc[0], Bc[1], zc + 0.10] }).add(cil(0.016, 0.085, 20), mat.acero(), { p: [Bc[0], Bc[1], zc + 0.14], r: [PI / 2, 0, 0] });
  ca.add(tubo(0.016, 0, 0, 0.006, { segs: 20, bisel: 0.0008 }), mat.laton(), { r: EZ, p: [0.24, Yp + 0.06, zc + 0.10] }).add(cil(0.012, 0.0006, 20), mat.vidrio(), { p: [0.24, Yp + 0.06, zc + 0.1064], r: [PI / 2, 0, 0] });
  ca.add(hex(0.014, 0.012), mat.plastico('#c8281e', 0.5), { p: [0.31, Yp + 0.255, zc + 0.05] });
  ca.obj(tornillos([[0.14, 0.09], [0.14, -0.09], [0.34, 0.09], [0.34, -0.09]].map(([x, z]) => ({ p: [x, Yp + 0.012, zc + z] })), 0.007, 0.02));
  ca.fin(g);
  const ang = 0.50, bases = [[0.24 - 0.05, -ang], [0.24 + 0.05, ang]];
  const loc = (geo, yl, xl, s) => tr(tr(geo, { p: [xl || 0, yl, 0] }), { r: [0, 0, -s], p: [0.24 + Math.sin(s) * 0.02, Yp + 0.225, zc] });
  const ci = new Pieza('cilindros', 'Cilindros', 'Dentro de cada cilindro un pistón comprime el aire. Las aletas disipan el calor de la compresión.', [0.36, 0.52, 0]);
  const pf = [[0, 0], [0.050, 0]]; for (let i = 0; i < 9; i++) { const y = 0.02 + i * 0.0145; pf.push([0.050, y], [0.070, y], [0.070, y + 0.0055], [0.050, y + 0.0055]); } pf.push([0.050, 0.155], [0, 0.155]);
  bases.forEach(([, s]) => ci.add(loc(torno(pf, { segs: 40, cerrado: false, bisel: 0.0008 }), 0, 0, s), pin));
  ci.fin(g);
  const cb = new Pieza('cabezas', 'Cabezas', 'Contienen las válvulas de admisión y descarga de cada cilindro.', [0.42, 0.78, 0]);
  bases.forEach(([, s]) => { cb.add(loc(caja(0.145, 0.04, 0.145, 0.008), 0.175, 0, s), pin); for (let i = 0; i < 7; i++) cb.add(loc(caja(0.006, 0.016, 0.135, 0.002, 1), 0.202, -0.054 + i * 0.018, s), pin); });
  cb.obj(tornillos(bases.flatMap(([, s]) => [[0.058, 0.058], [0.058, -0.058], [-0.058, 0.058], [-0.058, -0.058]].map(([x, z]) => { const v = new THREE.Vector3(x, 0.195, z).applyAxisAngle(new THREE.Vector3(0, 0, 1), -s); return { p: [0.24 + Math.sin(s) * 0.02 + v.x, Yp + 0.225 + v.y, zc + v.z], d: [Math.sin(s), Math.cos(s), 0] }; })), 0.006, 0.01));
  cb.fin(g);
  const fi = new Pieza('filtrosAire', 'Filtros de aire', 'Limpian el aire que entra al compresor para proteger pistones y válvulas.', [0.62, 0.80, 0.12]);
  bases.forEach(([, s]) => { const sg = Math.sign(s); fi.add(loc(tr(cil(0.042, 0.07, 28), { r: [0, 0, PI / 2] }), 0.176, sg * 0.112, s), mat.plastico('#16181c', 0.6)).add(loc(tr(cil(0.0435, 0.012, 28), { r: [0, 0, PI / 2] }), 0.176, sg * 0.112, s), mat.zinc()); });
  fi.fin(g);
  // --- Transmisión ---
  const zb = 0.150;
  const vo = new Pieza('volante', 'Volante', 'Polea grande con masa: suaviza el giro y sus rayos ventilan los cilindros.', [0.30, 0.25, 0.42]);
  vo.add(torno([[0.150, 0], [0.171, 0], [0.171, 0.010], [0.163, 0.014], [0.171, 0.018], [0.171, 0.022], [0.163, 0.026], [0.171, 0.030], [0.171, 0.040], [0.150, 0.040]], { segs: 72, bisel: 0.0008 }), osc, { r: EZ, p: [Bc[0], Bc[1], zb - 0.012] });
  vo.add(tubo(0.038, 0.0155, 0, 0.044, { segs: 32 }), osc, { r: EZ, p: [Bc[0], Bc[1], zb - 0.014] });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; vo.add(caja(0.118, 0.026, 0.014, 0.005), osc, { p: [Bc[0] + Math.cos(a) * 0.094, Bc[1] + Math.sin(a) * 0.094, zb + 0.008], r: [0.35, 0, a] }); }
  vo.fin(g);
  const pm = new Pieza('poleaMotor', 'Polea del motor', 'Polea pequeña montada en el eje del motor.', [-0.28, 0.32, 0.36]);
  pm.add(torno([[0.0128, 0], [0.047, 0], [0.047, 0.010], [0.039, 0.014], [0.047, 0.018], [0.047, 0.022], [0.039, 0.026], [0.047, 0.030], [0.047, 0.040], [0.0128, 0.040]], { segs: 40, bisel: 0.0008 }), mat.aceroOscuro(), { r: EZ, p: [Am[0], Am[1], zb - 0.012] });
  pm.fin(g);
  const bd = new Pieza('banda', 'Banda', 'Banda en V de hule reforzado: transmite la potencia del motor al compresor.', [0, 0.30, 0.58]);
  [0.0, 0.012].forEach((dz) => bd.add(extruir(estadio(Am[0], Am[1], 0.047, Bc[0], Bc[1], 0.171, S(28)), 0.008, { bisel: 0.001, hoyos: [estadio(Am[0], Am[1], 0.040, Bc[0], Bc[1], 0.164, S(28)).reverse()] }), mat.hule(), { p: [0, 0, zb - 0.004 + dz] }));
  bd.fin(g);
  const gu = new Pieza('guardaBanda', 'Guarda de la banda', 'Protección de malla que evita el contacto con poleas y banda en movimiento.', [0, 0.30, 0.80]);
  const pg = mat.pintura(colorGuarda), cont = estadio(Am[0], Am[1], 0.085, Bc[0], Bc[1], 0.205, S(28));
  gu.add(extruir(cont, 0.085, { bisel: 0.0015, hoyos: [estadio(Am[0], Am[1], 0.081, Bc[0], Bc[1], 0.201, S(28)).reverse()] }), pg, { p: [0, 0, zb - 0.045] });
  gu.add(extruir(cont, 0.004, { bisel: 0, hoyos: [estadio(Am[0], Am[1], 0.070, Bc[0], Bc[1], 0.190, S(28)).reverse()] }), pg, { p: [0, 0, zb + 0.040] });
  const ml = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(estadio(Am[0], Am[1], 0.075, Bc[0], Bc[1], 0.195, S(28)).map(([x, y]) => new THREE.Vector2(x, y)))), mat.malla(colorGuarda, 0.016)); ml.position.z = zb + 0.042; ml.castShadow = true; gu.obj(ml);
  gu.fin(g);
  // --- Tubería y control ---
  const tu = new Pieza('tuberiaDescarga', 'Tubería de descarga', 'Tubo de cobre que lleva el aire caliente de las cabezas al tanque; también lo enfría.', [0.1, 0.45, -0.38]);
  const cabeza = (s) => new THREE.Vector3(0, 0.185, -0.075).applyAxisAngle(new THREE.Vector3(0, 0, 1), -s).add(new THREE.Vector3(0.24 + Math.sin(s) * 0.02, Yp + 0.225, zc));
  bases.forEach(([, s]) => { const a = cabeza(s); tu.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().add(new THREE.Vector3(0, 0, -0.05)), new THREE.Vector3(0.24, Yp + 0.20, zc - 0.17), new THREE.Vector3(0.24, Yp + 0.02, zc - 0.185), new THREE.Vector3(0.20, 0.63, -0.21), new THREE.Vector3(0.16, 0.585, -0.19)]), S(40), 0.0075, 8), mat.cobre()).add(hex(0.012, 0.012), mat.laton(), { p: [a.x, a.y, a.z - 0.004], r: [PI / 2, 0, 0] }); });
  tu.add(hex(0.016, 0.03), mat.laton(), { p: [0.155, 0.59, -0.185], r: [0.9, 0, 0.3] });
  tu.fin(g);
  const xs = -0.415, zs = 0.06;
  const ps = new Pieza('presostato', 'Presostato', 'Interruptor de presión: apaga el motor al llegar a la presión máxima y lo arranca cuando baja.', [-0.42, 0.20, 0.12]);
  ps.add(cil(0.011, 0.10, 16), mat.laton(), { p: [xs, Yp + 0.05, zs] }).add(caja(0.075, 0.085, 0.07, 0.008), mat.plastico('#30343a', 0.55), { p: [xs, Yp + 0.14, zs] }).add(cil(0.011, 0.012, 16), mat.plastico('#c8281e', 0.4), { p: [xs, Yp + 0.189, zs] });
  ps.add(hex(0.013, 0.02), mat.laton(), { p: [xs, Yp + 0.045, zs] });
  ps.fin(g);
  const mn = new Pieza('manometro', 'Manómetro', 'Indica la presión del aire dentro del tanque.', [-0.42, 0.20, 0.34]);
  const mm = manometro(0.032); mm.position.set(xs, Yp + 0.058, zs + 0.03); mn.obj(mm).add(cil(0.006, 0.03, 10), mat.laton(), { p: [xs, Yp + 0.045, zs + 0.016], r: [PI / 2, 0, 0] });
  mn.fin(g);
  const vs = new Pieza('valvulaSeguridad', 'Válvula de seguridad', 'Libera aire automáticamente si la presión rebasa el límite. Protege al tanque y a las personas.', [-0.62, 0.22, 0]);
  vs.add(cil(0.008, 0.05, 12), mat.laton(), { p: [xs - 0.03, Yp + 0.045, zs], r: [0, 0, PI / 2] }).add(hex(0.011, 0.03), mat.laton(), { p: [xs - 0.058, Yp + 0.045, zs], r: [0, 0, PI / 2] }).add(new THREE.TorusGeometry(0.009, 0.0016, 6, 16), mat.zinc(), { p: [xs - 0.08, Yp + 0.045, zs] });
  vs.fin(g);
  const vsal = new Pieza('valvulaSalida', 'Válvula de salida', 'Válvula de esfera para abrir o cerrar el paso de aire hacia la línea.', [0.30, 0, 0.18]);
  vsal.add(cil(0.014, 0.05, 16), mat.laton(), { p: [L + 0.125, Yt, 0], r: [0, 0, PI / 2] }).add(hex(0.02, 0.03), mat.laton(), { p: [L + 0.155, Yt, 0], r: [0, 0, PI / 2] }).add(hex(0.017, 0.016), mat.laton(), { p: [L + 0.185, Yt, 0], r: [0, 0, PI / 2] }).add(caja(0.012, 0.006, 0.10, 0.002, 1), mat.plastico('#c8281e', 0.45), { p: [L + 0.155, Yt + 0.03, 0.03] }).add(cil(0.006, 0.014, 10), mat.zinc(), { p: [L + 0.155, Yt + 0.022, 0] });
  vsal.fin(g);
  g.userData.rotacion = { eje: 'z', piezas: ['volante', 'poleaMotor'] };
  return g;
}

/* ================================================================== */
/*  TABLERO DE CONTROL                                                 */
/* ================================================================== */
function rotulo(texto, w, h, { fondo = '#15181d', tinta = '#f2f4f7', peso = 700, metal = 0.3 } = {}) {
  const W = 512, Hh = Math.round(W * h / w);
  const t = new THREE.CanvasTexture(lienzo(W, Hh, (c) => { c.fillStyle = fondo; c.fillRect(0, 0, W, Hh); c.fillStyle = tinta; c.textAlign = 'center'; c.textBaseline = 'middle'; let fs = Hh * 0.56; c.font = `${peso} ${fs}px Inter, Arial, sans-serif`; const mw = c.measureText(texto).width; if (mw > W * 0.88) { fs *= W * 0.88 / mw; c.font = `${peso} ${fs}px Inter, Arial, sans-serif`; } c.fillText(texto, W / 2, Hh / 2 + fs * 0.04); }));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: metal })); m.receiveShadow = true; return m;
}
function pantallaHMI(acento, marca) {
  return lienzo(1024, 640, (c, w, h) => {
    c.fillStyle = '#0a1020'; c.fillRect(0, 0, w, h); c.fillStyle = '#111a33'; c.fillRect(0, 0, w, 70);
    c.fillStyle = '#eef2fc'; c.font = '700 30px Inter, Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText(marca + '  ·  Línea 1', 28, 36);
    c.fillStyle = '#39d98a'; c.beginPath(); c.arc(w - 190, 36, 9, 0, TAU); c.fill(); c.fillStyle = '#a3afcf'; c.font = '600 24px Inter, Arial, sans-serif'; c.fillText('EN MARCHA', w - 170, 37);
    const tile = (x, y, tw, th, t, v, u) => { c.fillStyle = '#0f1a36'; c.beginPath(); c.roundRect(x, y, tw, th, 14); c.fill(); c.strokeStyle = '#22305a'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#a3afcf'; c.font = '600 22px Inter, Arial, sans-serif'; c.fillText(t, x + 20, y + 32); c.fillStyle = '#eef2fc'; c.font = '700 60px Inter, Arial, sans-serif'; c.fillText(v, x + 20, y + 92); const vw = c.measureText(v).width; c.fillStyle = '#a3afcf'; c.font = '600 24px Inter, Arial, sans-serif'; c.fillText(u, x + 30 + vw, y + 102); };
    tile(28, 96, 304, 140, 'Velocidad', '1,760', 'rpm'); tile(360, 96, 304, 140, 'Presión', '6.8', 'bar'); tile(692, 96, 304, 140, 'Corriente', '13.2', 'A');
    c.fillStyle = '#0f1a36'; c.beginPath(); c.roundRect(28, 262, 636, 350, 14); c.fill(); c.strokeStyle = '#22305a'; c.stroke();
    c.fillStyle = '#a3afcf'; c.font = '600 22px Inter, Arial, sans-serif'; c.fillText('Producción por hora', 48, 296);
    const r = azar(4); for (let i = 0; i < 12; i++) { const bh = 90 + r() * 170; c.fillStyle = i === 11 ? '#c9a45a' : acento; c.beginPath(); c.roundRect(60 + i * 49, 590 - bh, 32, bh, 6); c.fill(); }
    c.fillStyle = '#0f1a36'; c.beginPath(); c.roundRect(692, 262, 304, 350, 14); c.fill(); c.strokeStyle = '#22305a'; c.stroke();
    c.lineWidth = 26; c.lineCap = 'round'; c.strokeStyle = '#22305a'; c.beginPath(); c.arc(844, 460, 104, PI * 0.8, PI * 2.2); c.stroke(); c.strokeStyle = acento; c.beginPath(); c.arc(844, 460, 104, PI * 0.8, PI * 1.82); c.stroke();
    c.fillStyle = '#eef2fc'; c.font = '700 64px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('73%', 844, 462); c.fillStyle = '#a3afcf'; c.font = '600 22px Inter, Arial, sans-serif'; c.fillText('Carga del motor', 844, 300); c.textAlign = 'left';
  });
}

/** Tablero de control autosoportado (0.8 × 1.9 × 0.4 m) con HMI, botonería y equipo interior.
 *  Sub-piezas: gabinete, zocalo, puerta (con: hmi, pilotos, botones, paroEmergencia, manijaPrincipal),
 *  placaMontaje, canaletas, interruptorPrincipal, termomagneticos, contactores, variador, plc, fuente,
 *  bornes, cableado.   userData.abrirPuerta(t) abre la puerta (0 … 1). */
export function tableroControl({ color = '#d3d6d4', acento = '#2563d8', marca = 'TU MARCA' } = {}) {
  const g = producto('tableroControl', 'Tablero de control', 'Gabinete de control y fuerza con pantalla táctil, variador de frecuencia y PLC. Listo para automatizar motores y bombas.', [['Tensión', '440 V · 3F · 60 Hz'], ['Control', 'PLC + pantalla táctil 10"'], ['Variador', '7.5 kW (10 HP)'], ['Protección', 'NEMA 12 / IP54'], ['Medidas', '0.8 × 1.9 × 0.4 m']]);
  const lam = mat.lamina(color), W = 0.8, HH = 1.8, D = 0.4, y0 = 0.1, yc = y0 + HH / 2, zf = D / 2;
  const ga = new Pieza('gabinete', 'Gabinete', 'Envolvente de lámina de acero con pintura electrostática. Protege el equipo contra polvo y salpicaduras.', [0, 0, 0]);
  ga.add(caja(W, HH, 0.018, 0.004), lam, { p: [0, yc, -zf + 0.009] });
  [-1, 1].forEach((s) => { ga.add(caja(0.018, HH, D, 0.004), lam, { p: [s * (W / 2 - 0.009), yc, 0] }).add(caja(0.03, HH - 0.036, 0.012, 0.002, 1), lam, { p: [s * (W / 2 - 0.03), yc, zf - 0.008] }); });
  [y0 + 0.009, y0 + HH - 0.009].forEach((y) => ga.add(caja(W, 0.018, D, 0.004), lam, { p: [0, y, 0] }));
  ga.add(caja(W + 0.03, 0.012, D + 0.03, 0.004), lam, { p: [0, y0 + HH + 0.006, 0.006] });
  [[W / 2 + 0.002, 0.45], [-W / 2 - 0.002, 1.50]].forEach(([x, y]) => { ga.add(caja(0.008, 0.24, 0.24, 0.003, 1), mat.plastico('#22252a', 0.6), { p: [x, y, 0] }); for (let i = 0; i < 9; i++) ga.add(caja(0.012, 0.007, 0.21, 0.002, 1), mat.plastico('#2d3137', 0.6), { p: [x + Math.sign(x) * 0.003, y - 0.092 + i * 0.023, 0], r: [0, 0, Math.sign(x) * 0.5] }); });
  [-0.28, 0.28].forEach((x) => ga.add(torno([[0.012, 0], [0.022, 0], [0.022, 0.012], [0.012, 0.012]], { segs: 20 }), mat.zinc(), { p: [x, y0 + HH + 0.012, 0] }).add(new THREE.TorusGeometry(0.02, 0.005, 8, 20), mat.zinc(), { p: [x, y0 + HH + 0.04, 0] }));
  ga.fin(g);
  new Pieza('zocalo', 'Zócalo', 'Base que separa el gabinete del piso y permite la entrada de cables por abajo.', [0, 0, -0.35]).add(caja(W - 0.01, y0, D - 0.02, 0.004), mat.lamina('#2a2e34'), { p: [0, y0 / 2, 0] }).fin(g);

  // --- Puerta (bisagra del lado izquierdo; el origen de la pieza está en la bisagra) ---
  const xh = -W / 2 + 0.01, pu = new Pieza('puerta', 'Puerta', 'Puerta con empaque perimetral y cerraduras de un cuarto de vuelta. Lleva la pantalla y los mandos.', [-0.95, 0, 0.30]);
  const X = (x) => x - xh;          // x del gabinete → x local de la puerta
  pu.add(caja(W - 0.02, HH - 0.02, 0.022, 0.006), lam, { p: [X(0), yc, 0.011] });
  [0.5, 1.6].forEach((y) => pu.add(torno([[0, 0], [0.016, 0], [0.016, 0.006], [0, 0.006]], { segs: 20, cerrado: false, bisel: 0.0015 }), mat.zinc(), { r: EZ, p: [X(0.345), y, 0.022] }).add(caja(0.006, 0.014, 0.004, 0.001, 1), mat.aceroOscuro(), { p: [X(0.345), y, 0.029] }));
  [0.35, 1.0, 1.65].forEach((y) => pu.add(cil(0.008, 0.07, 12), mat.zinc(), { p: [-0.004, y, 0.012] }));
  const rm = rotulo(marca, 0.24, 0.05, { fondo: '#12151a' }); rm.position.set(X(0), 1.775, 0.0226); pu.obj(rm);
  const av = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.115), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, map: (() => { const t = new THREE.CanvasTexture(lienzo(260, 230, (c, w, h) => { c.clearRect(0, 0, w, h); c.lineJoin = 'round'; c.fillStyle = '#f5c518'; c.strokeStyle = '#15171a'; c.lineWidth = 14; c.beginPath(); c.moveTo(w / 2, 14); c.lineTo(w - 12, h - 14); c.lineTo(12, h - 14); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#15171a'; c.beginPath(); c.moveTo(142, 62); c.lineTo(104, 132); c.lineTo(128, 132); c.lineTo(112, 196); c.lineTo(160, 116); c.lineTo(134, 116); c.closePath(); c.fill(); })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })() }));
  av.position.set(X(0), 0.62, 0.0226); pu.obj(av);
  pu.g.position.set(xh, 0, zf); const puerta = pu.fin(g);
  const sub = (n, t, d, fn) => { const p = new Pieza(n, t, d, [0, 0, 0.16]); fn(p); p.fin(puerta); return p.g; };
  sub('hmi', 'Pantalla táctil (HMI)', 'Desde aquí el operador ve el estado del proceso, cambia parámetros y consulta alarmas.', (p) => {
    p.add(caja(0.31, 0.215, 0.012, 0.006), mat.plastico('#16181c', 0.45), { p: [X(-0.07), 1.47, 0.028] });
    const t = new THREE.CanvasTexture(pantallaHMI(acento, marca)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.272, 0.17), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.0, roughness: 0.2 })); s.position.set(X(-0.07), 1.475, 0.0343); s.name = 'pantalla'; p.obj(s);
  });
  const bisel = () => torno([[0, 0], [0.019, 0], [0.019, 0.004], [0.015, 0.008], [0, 0.008]], { segs: 24, cerrado: false, bisel: 0.0008 });
  sub('pilotos', 'Luces piloto', 'Indican de un vistazo si el equipo está en marcha, en alarma o en falla.', (p) => {
    [[-0.19, '#2fd27a', 'EN MARCHA'], [-0.07, '#ffb020', 'ALARMA'], [0.05, '#ff4338', 'FALLA']].forEach(([x, c, txt]) => {
      p.add(bisel(), mat.aceroPulido(), { r: EZ, p: [X(x), 1.25, 0.022] }).add(new THREE.SphereGeometry(0.0135, 20, 10, 0, TAU, 0, PI / 2), mat.luz(c, 1.4), { r: [PI / 2, 0, 0], p: [X(x), 1.25, 0.027] });
      const r = rotulo(txt, 0.07, 0.016); r.position.set(X(x), 1.212, 0.0226); p.obj(r);
    });
  });
  sub('botones', 'Botones y selector', 'Arranque, paro y selector manual–automático para operar sin usar la pantalla.', (p) => {
    [[-0.19, '#1f9d55', 'ARRANQUE'], [-0.07, '#c8281e', 'PARO']].forEach(([x, c, txt]) => { p.add(bisel(), mat.aceroPulido(), { r: EZ, p: [X(x), 1.11, 0.022] }).add(cil(0.0135, 0.008, 24), mat.plastico(c, 0.35), { r: [PI / 2, 0, 0], p: [X(x), 1.11, 0.032] }); const r = rotulo(txt, 0.07, 0.016); r.position.set(X(x), 1.072, 0.0226); p.obj(r); });
    p.add(bisel(), mat.aceroPulido(), { r: EZ, p: [X(0.05), 1.11, 0.022] }).add(cil(0.014, 0.01, 24), mat.plastico('#16181c', 0.4), { r: [PI / 2, 0, 0], p: [X(0.05), 1.11, 0.033] }).add(caja(0.008, 0.034, 0.014, 0.003, 1), mat.plastico('#16181c', 0.4), { p: [X(0.05), 1.11, 0.043], r: [0, 0, 0.6] });
    const r = rotulo('MAN · 0 · AUTO', 0.08, 0.016); r.position.set(X(0.05), 1.072, 0.0226); p.obj(r);
  });
  sub('paroEmergencia', 'Paro de emergencia', 'Botón tipo hongo: al oprimirlo corta la energía de control de inmediato.', (p) => {
    p.add(torno([[0, 0], [0.05, 0], [0.05, 0.0015], [0, 0.0015]], { segs: 40, cerrado: false, bisel: 0 }), mat.plastico('#f5c518', 0.5), { r: EZ, p: [X(-0.07), 0.93, 0.022] });
    p.add(torno([[0, 0], [0.018, 0], [0.018, 0.014], [0.030, 0.016], [0.030, 0.024], [0.022, 0.034, 1], [0.01, 0.038, 1], [0, 0.039]], { segs: 32, cerrado: false, bisel: 0.001 }), mat.plastico('#d0211a', 0.3), { r: EZ, p: [X(-0.07), 0.93, 0.0235] });
  });
  sub('manijaPrincipal', 'Interruptor principal', 'Manija giratoria que conecta o desconecta toda la energía del tablero. Se puede bloquear con candado.', (p) => {
    p.add(caja(0.095, 0.095, 0.004, 0.004, 1), mat.plastico('#f5c518', 0.5), { p: [X(0.25), 1.47, 0.024] }).add(cil(0.03, 0.012, 28), mat.plastico('#d0211a', 0.35), { r: [PI / 2, 0, 0], p: [X(0.25), 1.47, 0.032] }).add(caja(0.022, 0.085, 0.02, 0.008), mat.plastico('#d0211a', 0.35), { p: [X(0.25), 1.47, 0.046], r: [0, 0, -0.5] });
  });

  // --- Interior ---
  const zp = -zf + 0.03, gal = mat.galvanizado();
  const pm = new Pieza('placaMontaje', 'Placa de montaje', 'Platina galvanizada donde se fija todo el equipo sobre riel DIN.', [0, 0, 0.55]);
  pm.add(caja(0.70, 1.64, 0.004, 0.001, 1), gal, { p: [0, yc, zp] });
  [1.46, 1.10, 0.72, 0.36].forEach((y) => pm.add(caja(0.60, 0.035, 0.0075, 0.001, 1), mat.zinc(), { p: [0, y, zp + 0.006] }));
  pm.fin(g);
  const zc = zp + 0.002;
  const cn = new Pieza('canaletas', 'Canaletas', 'Ductos ranurados que ordenan y protegen el cableado.', [0, 0, 0.68]);
  const mcan = M_('canaleta', () => new THREE.MeshStandardMaterial({ color: '#b4b9bf', roughness: 0.6 }));
  [1.63, 1.28, 0.90, 0.53, 0.20].forEach((y) => cn.add(caja(0.66, 0.05, 0.06, 0.003, 1), mcan, { p: [0, y, zc + 0.03] }));
  [-0.32, 0.32].forEach((x) => cn.add(caja(0.045, 1.38, 0.06, 0.003, 1), mcan, { p: [x, 0.915, zc + 0.03] }));
  [1.63, 1.28, 0.90, 0.53, 0.20].forEach((y) => { for (let i = 0; i < 26; i++) cn.add(caja(0.006, 0.03, 0.002, 0.0005, 1), mat.plastico('#5d6168', 0.7), { p: [-0.25 + i * 0.02, y, zc + 0.0603] }); });
  cn.fin(g);
  const eq = (n, t, d, fn) => { const p = new Pieza(n, t, d, [0, 0, 0.82]); fn(p); p.fin(g); };
  const blanco = mat.plastico('#e6e7e4', 0.45), gris = mat.plastico('#30343a', 0.5), negro = mat.plastico('#17191c', 0.5);
  eq('interruptorPrincipal', 'Interruptor principal', 'Interruptor termomagnético de caja moldeada: protege todo el tablero contra cortocircuito y sobrecarga.', (p) => {
    p.add(caja(0.105, 0.165, 0.085, 0.006), gris, { p: [-0.20, 1.455, zc + 0.05] }).add(caja(0.085, 0.07, 0.01, 0.003, 1), blanco, { p: [-0.20, 1.46, zc + 0.095] }).add(caja(0.02, 0.03, 0.022, 0.003, 1), negro, { p: [-0.20, 1.47, zc + 0.108], r: [-0.35, 0, 0] });
    [-0.035, 0, 0.035].forEach((x) => p.add(hex(0.007, 0.006), mat.zinc(), { p: [-0.20 + x, 1.53, zc + 0.07], r: [PI / 2, 0, 0] }).add(hex(0.007, 0.006), mat.zinc(), { p: [-0.20 + x, 1.385, zc + 0.07], r: [PI / 2, 0, 0] }));
  });
  eq('termomagneticos', 'Interruptores termomagnéticos', 'Protegen cada circuito por separado; si uno falla, los demás siguen trabajando.', (p) => {
    for (let i = 0; i < 12; i++) { const x = -0.075 + i * 0.0182; p.add(caja(0.0172, 0.086, 0.066, 0.002, 1), blanco, { p: [x, 1.46, zc + 0.043] }).add(caja(0.0172, 0.045, 0.01, 0.002, 1), blanco, { p: [x, 1.46, zc + 0.08] }).add(caja(0.008, 0.016, 0.014, 0.002, 1), i % 4 === 3 ? mat.plastico('#c8281e', 0.5) : negro, { p: [x, 1.468, zc + 0.09], r: [-0.4, 0, 0] }); }
  });
  eq('contactores', 'Contactores', 'Interruptores operados eléctricamente: conectan y desconectan los motores cuando el control lo ordena.', (p) => {
    for (let i = 0; i < 4; i++) { const x = -0.235 + i * 0.058; p.add(caja(0.046, 0.078, 0.082, 0.004, 1), gris, { p: [x, 1.12, zc + 0.05] }).add(caja(0.04, 0.03, 0.012, 0.002, 1), blanco, { p: [x, 1.12, zc + 0.095] }).add(caja(0.012, 0.012, 0.006, 0.001, 1), mat.plastico(acento, 0.4), { p: [x, 1.12, zc + 0.103] }).add(caja(0.046, 0.05, 0.07, 0.004, 1), blanco, { p: [x, 1.045, zc + 0.044] }).add(cil(0.006, 0.006, 12), mat.plastico(acento, 0.4), { p: [x + 0.008, 1.045, zc + 0.081], r: [PI / 2, 0, 0] }); }
  });
  eq('variador', 'Variador de frecuencia', 'Regula la velocidad del motor: arranques suaves, ahorro de energía y control fino del proceso.', (p) => {
    p.add(caja(0.14, 0.27, 0.16, 0.008), mat.plastico('#c9cdd2', 0.5), { p: [0.17, 1.095, zc + 0.082] }).add(caja(0.12, 0.17, 0.008, 0.004, 1), gris, { p: [0.17, 1.12, zc + 0.165] }).add(caja(0.12, 0.05, 0.008, 0.003, 1), mat.plastico(acento, 0.45), { p: [0.17, 0.99, zc + 0.165] });
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.035), mat.luz('#5fd0ff', 0.9)); d.position.set(0.17, 1.165, zc + 0.1694); p.obj(d);
    for (let i = 0; i < 6; i++) p.add(cil(0.0065, 0.004, 12), blanco, { p: [0.14 + (i % 3) * 0.03, 1.105 - Math.floor(i / 3) * 0.032, zc + 0.170], r: [PI / 2, 0, 0] });
    for (let i = 0; i < 9; i++) p.add(caja(0.004, 0.012, 0.13, 0.001, 1), negro, { p: [0.114 + i * 0.014, 1.236, zc + 0.082] });
  });
  eq('plc', 'PLC', 'Controlador lógico programable: el cerebro que ejecuta la secuencia automática de la máquina.', (p) => {
    p.add(caja(0.075, 0.105, 0.075, 0.004, 1), gris, { p: [-0.225, 0.72, zc + 0.045] });
    for (let i = 0; i < 5; i++) { const x = -0.165 + i * 0.037; p.add(caja(0.035, 0.105, 0.07, 0.003, 1), gris, { p: [x, 0.72, zc + 0.043] }).add(caja(0.022, 0.05, 0.004, 0.001, 1), mat.plastico('#1f9d55', 0.5), { p: [x, 0.705, zc + 0.079] }); for (let k = 0; k < 4; k++) p.add(caja(0.004, 0.004, 0.002, 0.0005, 1), mat.luz(k % 3 === 0 ? '#ffb020' : '#39d98a', 1.2), { p: [x - 0.009 + k * 0.006, 0.757, zc + 0.0785] }); }
    p.add(caja(0.03, 0.02, 0.004, 0.001, 1), mat.luz('#5fd0ff', 0.7), { p: [-0.225, 0.745, zc + 0.0835] });
  });
  eq('fuente', 'Fuente de alimentación', 'Convierte la tensión de línea a 24 V de corriente directa para el control.', (p) => {
    p.add(caja(0.065, 0.125, 0.11, 0.004, 1), mat.aluminio(), { p: [0.10, 0.72, zc + 0.06] }).add(caja(0.055, 0.02, 0.012, 0.002, 1), mat.plastico('#1f9d55', 0.5), { p: [0.10, 0.672, zc + 0.118] }).add(caja(0.004, 0.004, 0.002, 0.0005, 1), mat.luz('#39d98a', 1.3), { p: [0.118, 0.765, zc + 0.1155] });
    p.add(caja(0.09, 0.125, 0.10, 0.004, 1), gris, { p: [0.215, 0.72, zc + 0.055] }).add(caja(0.07, 0.03, 0.008, 0.002, 1), blanco, { p: [0.215, 0.74, zc + 0.108] });
  });
  eq('bornes', 'Clemas de conexión', 'Bornes donde llegan los cables de campo: motores, sensores y alimentación.', (p) => {
    for (let i = 0; i < 56; i++) { const x = -0.275 + i * 0.01, c = i % 14 === 13 ? '#3aa655' : (i % 7 === 6 ? '#2f6fd6' : '#a9adb3'); p.add(caja(0.0092, 0.058, 0.044, 0.0015, 1), mat.plastico(c, 0.55), { p: [x, 0.36, zc + 0.032] }); }
    for (let i = 0; i < 56; i += 1) p.add(cil(0.0026, 0.002, 6), mat.zinc(), { p: [-0.275 + i * 0.01, 0.375, zc + 0.0545], r: [PI / 2, 0, 0] });
  });
  eq('cableado', 'Cableado', 'Conductores identificados por color que unen los equipos a través de las canaletas.', (p) => {
    const r = azar(9), cols = ['#c8281e', '#17191c', '#2f6fd6', '#e6e7e4', '#3aa655'];
    const hilo = (x, y0, y1, z, c) => p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, y0, z), new THREE.Vector3(x + (r() - 0.5) * 0.012, (y0 + y1) / 2, z + 0.012 + r() * 0.01), new THREE.Vector3(x + (r() - 0.5) * 0.006, y1, zc + 0.05)]), 8, 0.0022, 5), mat.plastico(c, 0.6));
    for (let i = 0; i < 12; i++) { const x = -0.075 + i * 0.0182; hilo(x, 1.415, 1.305, zc + 0.05, cols[i % 3]); hilo(x, 1.505, 1.605, zc + 0.05, cols[i % 3]); }
    for (let i = 0; i < 4; i++) for (let k = -1; k <= 1; k++) { const x = -0.235 + i * 0.058 + k * 0.012; hilo(x, 1.16, 1.255, zc + 0.06, cols[k + 1]); hilo(x, 1.02, 0.925, zc + 0.05, cols[k + 1]); }
    for (let i = 0; i < 28; i++) hilo(-0.27 + i * 0.02, 0.39, 0.505, zc + 0.04, cols[i % 5]);
    for (let i = 0; i < 28; i++) hilo(-0.27 + i * 0.02, 0.33, 0.225, zc + 0.04, cols[(i + 2) % 5]);
    for (let i = 0; i < 10; i++) hilo(-0.165 + i * 0.018, 0.665, 0.555, zc + 0.05, cols[(i + 1) % 5]);
  });
  /** Abre o cierra la puerta: t = 0 cerrada … 1 abierta (115°). */
  g.userData.abrirPuerta = (t) => { puerta.rotation.y = -Math.min(1, Math.max(0, t)) * 2.0; g.userData.puertaAbierta = t; };
  return g;
}

/* ================================================================== */
/*  ENTORNO INDUSTRIAL (utilería ligera para escenas VR)               */
/* ================================================================== */
const sombra = (o, emite = true) => { o.traverse((x) => { if (x.isMesh) { x.castShadow = emite; x.receiveShadow = true; } }); return o; };
function grupo(nombre, fn) { const p = new Pieza(nombre, nombre, ''); fn(p); const g = p.fin(); g.userData = { utileria: true }; return g; }

/** Piso de concreto pulido con juntas y (opcional) franjas amarillas de seguridad. Centrado en el origen. */
export function pisoIndustrial({ ancho = 20, largo = 30, color = '#8d9096', juntas = 4, franjas = true } = {}) {
  const cv = () => lienzo(1024, 1024, (c, w, h) => {
    const r = azar(31); c.fillStyle = '#8f9297'; c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.5; c.globalCompositeOperation = 'overlay'; c.drawImage(ruido(512, 17, { oct: 5, base: 4 }), 0, 0, w, h); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    for (let i = 0; i < 1400; i++) { const v = r() < 0.5 ? 40 : 215; c.fillStyle = `rgba(${v},${v},${v},${0.03 + r() * 0.06})`; c.beginPath(); c.arc(r() * w, r() * h, 0.6 + r() * 2.2, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(40,42,46,0.55)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h);
  });
  const rep = [ancho / juntas, largo / juntas];
  const m = M_('piso|' + color + rep, () => new THREE.MeshStandardMaterial({ color, map: tex('piso', cv, { rep, srgb: true }), roughnessMap: tex('rPiso', () => ruido(512, 23, { oct: 5, base: 4 }), { rep }), roughness: 0.62, metalness: 0.0 }));
  const g = new THREE.Group(); g.name = 'pisoIndustrial'; g.userData = { utileria: true };
  const p = new THREE.Mesh(new THREE.PlaneGeometry(ancho, largo), m); p.rotation.x = -PI / 2; p.receiveShadow = true; p.name = 'piso'; g.add(p);
  if (franjas) {
    const am = M_('franja', () => new THREE.MeshStandardMaterial({ color: '#e0a80c', roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const gs = [], mx = ancho / 2 - 1.2, mz = largo / 2 - 1.2, t = 0.1;
    [[0, -mz, mx * 2, t], [0, mz, mx * 2, t], [-mx, 0, t, mz * 2], [mx, 0, t, mz * 2]].forEach(([x, z, w, l]) => gs.push(tr(new THREE.PlaneGeometry(w, l), { r: [-PI / 2, 0, 0], p: [x, 0.002, z] })));
    const f = new THREE.Mesh(unir(gs), am); f.receiveShadow = true; f.name = 'franjas'; g.add(f);
  }
  return g;
}

/** Nave industrial completa: piso, muros, columnas, trabes, techo, ventanas altas luminosas y lámparas.
 *  Incluye luces (userData.luces) y la zona caminable (userData.zonas) lista para app.nav.zonas(). */
export function naveIndustrial({ ancho = 20, largo = 30, alto = 8, claro = 6, luces = true } = {}) {
  const g = new THREE.Group(); g.name = 'naveIndustrial'; g.userData = { utileria: true };
  g.add(pisoIndustrial({ ancho, largo }));
  const hx = ancho / 2, hz = largo / 2;
  const mMuro = M_('muroNave', () => new THREE.MeshStandardMaterial({ color: '#aab0b8', roughness: 0.8, metalness: 0.1, normalMap: tex('nLamina', () => normalDesde(lienzo(64, 8, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#000'); gr.addColorStop(0.35, '#fff'); gr.addColorStop(0.65, '#fff'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), 3), { rep: [60, 1] }) }));
  const mZoc = M_('zocaloNave', () => new THREE.MeshStandardMaterial({ color: '#7d8187', roughness: 0.9, normalMap: nGrano([14, 2]), normalScale: new THREE.Vector2(0.5, 0.5) }));
  const mAcero = mat.pintura('#27406b'), mTecho = M_('techoNave', () => new THREE.MeshStandardMaterial({ color: '#aeb2b7', roughness: 0.8, metalness: 0.2, side: THREE.DoubleSide }));
  const hv = Math.min(1.6, alto * 0.2), yv = alto - hv - 0.5, hz0 = 1.3;
  const muros = [], zoc = [], vent = [];
  [[0, -hz, 0, ancho], [0, hz, PI, ancho], [-hx, 0, PI / 2, largo], [hx, 0, -PI / 2, largo]].forEach(([x, z, ry, w], i) => {
    zoc.push(tr(new THREE.PlaneGeometry(w, hz0), { r: [0, ry, 0], p: [x, hz0 / 2, z] }));
    const conVent = i >= 2;
    if (conVent) { muros.push(tr(new THREE.PlaneGeometry(w, yv - hz0), { r: [0, ry, 0], p: [x, hz0 + (yv - hz0) / 2, z] }), tr(new THREE.PlaneGeometry(w, alto - yv - hv), { r: [0, ry, 0], p: [x, yv + hv + (alto - yv - hv) / 2, z] })); vent.push(tr(new THREE.PlaneGeometry(w, hv), { r: [0, ry, 0], p: [x, yv + hv / 2, z] })); }
    else muros.push(tr(new THREE.PlaneGeometry(w, alto - hz0), { r: [0, ry, 0], p: [x, hz0 + (alto - hz0) / 2, z] }));
  });
  const mm = new THREE.Mesh(unir(muros), mMuro); mm.receiveShadow = true; mm.name = 'muros'; g.add(mm);
  const mz = new THREE.Mesh(unir(zoc), mZoc); mz.receiveShadow = true; mz.name = 'zocalo'; g.add(mz);
  const cvV = () => lienzo(256, 64, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#eaf3ff'); gr.addColorStop(1, '#b9d2f2'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#39424f'; for (let i = 0; i <= 4; i++) c.fillRect(i * w / 4 - 3, 0, 6, h); c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5); c.fillRect(0, h / 2 - 2, w, 4); });
  const mv = new THREE.Mesh(unir(vent), M_('ventanaNave|' + largo, () => new THREE.MeshBasicMaterial({ map: tex('ventana', cvV, { rep: [largo / 3, 1], srgb: true }), toneMapped: false }))); mv.name = 'ventanas'; g.add(mv);
  const tc = new THREE.Mesh(new THREE.PlaneGeometry(ancho, largo), mTecho); tc.rotation.x = PI / 2; tc.position.y = alto; tc.name = 'techo'; g.add(tc);
  // estructura: columnas IPR y trabes (instanciadas)
  const n = Math.max(2, Math.round(largo / claro)), cols = [], trabes = [], largueros = [];
  const perfilI = (b, h, t) => [[-b / 2, -h / 2], [b / 2, -h / 2], [b / 2, -h / 2 + t], [t / 2, -h / 2 + t], [t / 2, h / 2 - t], [b / 2, h / 2 - t], [b / 2, h / 2], [-b / 2, h / 2], [-b / 2, h / 2 - t], [-t / 2, h / 2 - t], [-t / 2, -h / 2 + t], [-b / 2, -h / 2 + t]];
  const gCol = tr(extruir(perfilI(0.25, 0.3, 0.02), 1, { bisel: 0 }), { r: [-PI / 2, 0, 0] });      // unidad de 1 m hacia +Y
  const gTr = tr(extruir(perfilI(0.2, 0.45, 0.02), 1, { bisel: 0 }), { r: [0, PI / 2, 0], p: [-0.5, 0, 0] });
  for (let i = 0; i <= n; i++) { const z = -hz + 0.25 + i * (largo - 0.5) / n; [-1, 1].forEach((s) => cols.push({ p: [s * (hx - 0.2), 0, z], s: [1, alto - 0.25, 1], giro: PI / 2 })); trabes.push({ p: [0, alto - 0.25, z], s: [ancho - 0.3, 1, 1] }); }
  const ic = instancias(gCol, mAcero, cols); ic.name = 'columnas'; g.add(ic);
  const it = instancias(gTr, mAcero, trabes); it.name = 'trabes'; g.add(it);
  const nl = Math.max(2, Math.round(ancho / 2.5)); for (let i = 0; i <= nl; i++) largueros.push({ p: [-hx + 0.4 + i * (ancho - 0.8) / nl, alto - 0.02, 0], s: [0.1, 0.06, largo - 0.2] });
  const il = instancias(new THREE.BoxGeometry(1, 1, 1), mat.galvanizado(), largueros); il.castShadow = false; il.name = 'largueros'; g.add(il);
  // lámparas tipo campana
  const lam = [], nx = Math.max(1, Math.round(ancho / 7)), nz = Math.max(1, Math.round(largo / 7));
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) lam.push({ p: [-hx + (i + 0.5) * ancho / nx, alto - 1.3, -hz + (k + 0.5) * largo / nz] });
  const gL = unir([torno([[0.05, 0.16], [0.24, 0], [0.26, 0], [0.07, 0.19], [0.07, 0.30], [0.05, 0.30]], { segs: 20, bisel: 0 }), cil(0.008, 0.9, 6).translate(0, 0.75, 0)]);
  const iL = instancias(gL, mat.plastico('#22252a', 0.5), lam); iL.castShadow = false; iL.name = 'lamparas'; g.add(iL);
  const iD = instancias(new THREE.CircleGeometry(0.235, 20).rotateX(PI / 2), M_('focoNave', () => new THREE.MeshBasicMaterial({ color: '#fff6e0', toneMapped: false })), lam.map((l) => ({ p: [l.p[0], l.p[1] + 0.012, l.p[2]] }))); iD.castShadow = false; iD.name = 'focos'; g.add(iD);
  if (luces) {
    const hemi = new THREE.HemisphereLight(0xdfeaff, 0x4a4f58, 0.7); hemi.name = 'luzAmbiente';
    const sol = new THREE.DirectionalLight(0xfff1dc, 2.8); sol.name = 'luzPrincipal'; sol.position.set(hx * 0.8, alto * 1.6, hz * 0.35); sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03; sol.shadow.radius = 4;
    const sc = sol.shadow.camera, r = Math.max(ancho, largo) * 0.6; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = alto * 4 + r;
    g.add(hemi, sol, sol.target); g.userData.luces = { ambiente: hemi, principal: sol };
  }
  g.userData.zonas = [{ x1: -hx + 0.8, z1: -hz + 0.8, x2: hx - 0.8, z2: hz - 0.8, y: 0 }];
  g.userData.medidas = { ancho, largo, alto };
  return g;
}

/** Estantería selectiva (rack) con carga opcional de cajas. Fondo hacia −Z, centrada en X. */
export function estanteria({ ancho = 2.7, alto = 4, fondo = 1.0, niveles = 3, carga = true, colorPoste = '#1f4fa8', colorViga = '#e06a16' } = {}) {
  const g = new THREE.Group(); g.name = 'estanteria'; g.userData = { utileria: true };
  const postes = [], vigas = [], diag = [], cajas = [], tar = [];
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => postes.push({ p: [sx * ancho / 2, alto / 2, sz * fondo / 2], s: [0.09, alto, 0.07] })));
  [-1, 1].forEach((sx) => { for (let k = 0; k < Math.floor(alto / 0.9); k++) diag.push({ p: [sx * ancho / 2, 0.5 + k * 0.9, 0], s: [0.03, 0.03, Math.hypot(fondo, 0.6)], d: [0, 1, 0], rx: (k % 2 ? 1 : -1) * Math.atan2(0.6, fondo) }); });
  const r = azar(Math.round(ancho * 100 + alto * 10));
  for (let i = 1; i <= niveles; i++) {
    const y = i * (alto - 0.3) / (niveles + 0.25);
    [-1, 1].forEach((sz) => vigas.push({ p: [0, y, sz * fondo / 2], s: [ancho - 0.09, 0.11, 0.05] }));
    if (carga) for (let k = 0; k < 2; k++) { const x = (k - 0.5) * ancho / 2; if (r() < 0.12) continue; tar.push({ p: [x, y + 0.055 + 0.07, 0], s: [1.1, 0.12, 0.95] }); const h = 0.5 + r() * 0.45; cajas.push({ p: [x, y + 0.055 + 0.14 + h / 2, 0], s: [1.0 - r() * 0.15, h, 0.85] }); }
  }
  const u = new THREE.BoxGeometry(1, 1, 1);
  const ip = instancias(u, mat.pintura(colorPoste), postes); ip.name = 'postes';
  const iv = instancias(u, mat.pintura(colorViga), vigas); iv.name = 'vigas'; g.add(ip, iv);
  const dg = new THREE.Group(); diag.forEach((d) => { const m = new THREE.Mesh(u, mat.galvanizado()); m.position.set(...d.p); m.scale.set(...d.s); m.rotation.x = d.rx; m.castShadow = true; dg.add(m); }); dg.name = 'diagonales'; g.add(dg);
  if (cajas.length) { const it = instancias(u, mat.madera(), tar); it.name = 'tarimas'; const icj = instancias(caja(1, 1, 1, 0.012, 1), mat.carton(), cajas); icj.name = 'cajas'; g.add(it, icj); }
  return g;
}

/** Tarima de madera estándar (1.2 × 1.0 × 0.144 m). */
export function tarima({ ancho = 1.2, fondo = 1.0 } = {}) {
  return grupo('tarima', (p) => { const m = mat.madera();
    for (let i = 0; i < 7; i++) p.add(caja(0.1, 0.022, fondo, 0.003, 1), m, { p: [-ancho / 2 + 0.05 + i * (ancho - 0.1) / 6, 0.133, 0] });
    [-1, 0, 1].forEach((k) => { p.add(caja(ancho, 0.022, 0.1, 0.003, 1), m, { p: [0, 0.111, k * (fondo / 2 - 0.05)] }).add(caja(ancho, 0.022, 0.1, 0.003, 1), m, { p: [0, 0.011, k * (fondo / 2 - 0.05)] }); [-1, 0, 1].forEach((j) => p.add(caja(0.14, 0.078, 0.1, 0.003, 1), m, { p: [j * (ancho / 2 - 0.07), 0.061, k * (fondo / 2 - 0.05)] })); });
  });
}

/** Tambo metálico de 200 L (0.58 × 0.88 m). */
export function tambo({ color = '#1f4fa8' } = {}) {
  return grupo('tambo', (p) => { const r = 0.29, pts = [[0, 0], [r, 0]];
    [0.02, 0.30, 0.58, 0.86].forEach((y, i) => { if (i === 0 || i === 3) pts.push([r + 0.006, y, 1], [r, y + 0.012]); else pts.push([r, y - 0.02], [r + 0.009, y, 1], [r, y + 0.02]); });
    pts.push([r, 0.88], [r - 0.012, 0.88], [r - 0.012, 0.862], [0, 0.862]);
    p.add(torno(pts, { segs: 40, cerrado: false, bisel: 0.002 }), mat.pintura(color)).add(cil(0.03, 0.012, 16), mat.zinc(), { p: [0.17, 0.868, 0] }).add(cil(0.014, 0.01, 12), mat.zinc(), { p: [-0.19, 0.867, 0.05] });
  });
}

/** Barandal de seguridad tubular amarillo, a lo largo de X. */
export function barandal({ largo = 2, alto = 1.05, color = '#f0b020' } = {}) {
  return grupo('barandal', (p) => { const m = mat.pintura(color), n = Math.max(1, Math.round(largo / 1.5));
    for (let i = 0; i <= n; i++) { const x = -largo / 2 + i * largo / n; p.add(cil(0.024, alto, 14), m, { p: [x, alto / 2, 0] }).add(caja(0.12, 0.01, 0.12, 0.002, 1), m, { p: [x, 0.005, 0] }); }
    [alto, alto * 0.52].forEach((y) => p.add(cil(0.021, largo, 14), m, { p: [0, y, 0], r: [0, 0, PI / 2] }));
    [-1, 1].forEach((s) => p.add(new THREE.SphereGeometry(0.024, 12, 8), m, { p: [s * largo / 2, alto, 0] }));
  });
}

/** Cinta transportadora de banda. userData.actualizar(dt) mueve la banda; userData.velocidad en m/s. */
export function cintaTransportadora({ largo = 4, ancho = 0.6, alto = 0.85, velocidad = 0.35 } = {}) {
  const g = grupo('cintaTransportadora', (p) => { const m = mat.pintura('#2a2e35'), al = mat.aluminio();
    [-1, 1].forEach((s) => { p.add(caja(largo, 0.12, 0.03, 0.004, 1), al, { p: [0, alto - 0.06, s * (ancho / 2 + 0.02)] }); const n = Math.max(2, Math.round(largo / 1.5)); for (let i = 0; i < n; i++) { const x = -largo / 2 + 0.25 + i * (largo - 0.5) / (n - 1); p.add(caja(0.06, alto - 0.1, 0.06, 0.004, 1), m, { p: [x, (alto - 0.1) / 2, s * (ancho / 2 + 0.02)] }).add(caja(0.14, 0.012, 0.12, 0.002, 1), m, { p: [x, 0.006, s * (ancho / 2 + 0.02)] }); if (s > 0) p.add(caja(0.04, 0.04, ancho, 0.003, 1), m, { p: [x, 0.3, 0] }); } });
    [-1, 1].forEach((s) => p.add(cil(0.055, ancho, 20), mat.acero(), { p: [s * (largo / 2 - 0.055), alto - 0.06, 0], r: [PI / 2, 0, 0] }));
    p.add(caja(0.22, 0.22, 0.16, 0.01), mat.pintura('#2563d8'), { p: [largo / 2 - 0.12, alto - 0.2, ancho / 2 + 0.13] }).add(cil(0.07, 0.2, 20), mat.pintura('#2563d8'), { p: [largo / 2 - 0.12, alto - 0.2, ancho / 2 + 0.31], r: [PI / 2, 0, 0] });
  });
  const cvB = () => lienzo(128, 128, (c, w, h) => { c.fillStyle = '#1a1b1e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#26282c'; c.lineWidth = 3; for (let i = -h; i < w; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } });
  const t = new THREE.CanvasTexture(cvB()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(largo / 0.25, ancho / 0.25); t.colorSpace = THREE.SRGBColorSpace;
  const b = new THREE.Mesh(caja(largo - 0.11, 0.115, ancho - 0.01, 0.055, 4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })); b.position.y = alto - 0.06; b.receiveShadow = true; b.castShadow = true; b.name = 'banda'; g.add(b);
  g.userData.velocidad = velocidad; g.userData.superficie = alto; g.userData.actualizar = (dt) => { t.offset.x -= dt * g.userData.velocidad / 0.25; };
  return g;
}

/** Señal de seguridad (0.3 × 0.3 m por defecto). tipo: 'casco' | 'lentes' | 'guantes' | 'electrico' | 'montacargas'
 *  | 'precaucion' | 'prohibido' | 'salida' | 'extintor' | 'emergencia' */
export function senalSeguridad(tipo = 'casco', { tam = 0.3 } = {}) {
  const AZ = '#1257a6', AM = '#f5c518', RJ = '#c8281e', VD = '#0f8a4b', NG = '#15171a', BL = '#ffffff';
  const cv = lienzo(512, 512, (c, w, h) => {
    const m = w / 2; c.lineJoin = 'round'; c.lineCap = 'round'; c.fillStyle = BL; c.beginPath(); c.roundRect(0, 0, w, h, 28); c.fill();
    const txt = (t, col = NG) => { c.fillStyle = col; c.font = '800 44px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, m, h - 46, w - 40); };
    const disco = (col) => { c.fillStyle = col; c.beginPath(); c.arc(m, 214, 180, 0, TAU); c.fill(); };
    const tri = () => { c.fillStyle = AM; c.strokeStyle = NG; c.lineWidth = 22; c.beginPath(); c.moveTo(m, 44); c.lineTo(m + 196, 384); c.lineTo(m - 196, 384); c.closePath(); c.fill(); c.stroke(); };
    if (tipo === 'casco') { disco(AZ); c.fillStyle = BL; c.beginPath(); c.arc(m, 236, 100, PI, 0); c.fill(); c.beginPath(); c.roundRect(m - 132, 232, 264, 30, 12); c.fill(); c.fillStyle = AZ; c.fillRect(m - 9, 132, 18, 98); txt('USE CASCO'); }
    else if (tipo === 'lentes') { disco(AZ); c.strokeStyle = BL; c.lineWidth = 22; c.beginPath(); c.roundRect(m - 128, 176, 108, 82, 30); c.stroke(); c.beginPath(); c.roundRect(m + 20, 176, 108, 82, 30); c.stroke(); c.beginPath(); c.moveTo(m - 20, 206); c.lineTo(m + 20, 206); c.stroke(); txt('USE LENTES'); }
    else if (tipo === 'guantes') { disco(AZ); c.fillStyle = BL; c.beginPath(); c.roundRect(m - 62, 190, 124, 140, 26); c.fill(); for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(m - 62 + i * 32, 104 + Math.abs(i - 1.5) * 12, 27, 120, 13); c.fill(); } c.save(); c.translate(m + 60, 232); c.rotate(0.7); c.beginPath(); c.roundRect(-8, -58, 30, 86, 14); c.fill(); c.restore(); txt('USE GUANTES'); }
    else if (tipo === 'electrico') { tri(); c.fillStyle = NG; c.beginPath(); c.moveTo(m + 22, 132); c.lineTo(m - 46, 250); c.lineTo(m - 4, 250); c.lineTo(m - 30, 350); c.lineTo(m + 52, 220); c.lineTo(m + 8, 220); c.closePath(); c.fill(); txt('RIESGO ELÉCTRICO'); }
    else if (tipo === 'montacargas') { tri(); c.fillStyle = NG; c.fillRect(m - 70, 250, 96, 60); c.fillRect(m - 60, 196, 12, 60); c.fillRect(m - 60, 196, 70, 12); c.fillRect(m + 2, 196, 12, 60); c.fillRect(m + 36, 190, 12, 136); c.fillRect(m + 36, 314, 76, 12); c.beginPath(); c.arc(m - 44, 320, 22, 0, TAU); c.arc(m + 6, 320, 22, 0, TAU); c.fill(); txt('PASO DE MONTACARGAS'); }
    else if (tipo === 'precaucion') { tri(); c.fillStyle = NG; c.beginPath(); c.roundRect(m - 16, 150, 32, 130, 14); c.fill(); c.beginPath(); c.arc(m, 326, 20, 0, TAU); c.fill(); txt('PRECAUCIÓN'); }
    else if (tipo === 'prohibido') { c.fillStyle = NG; c.beginPath(); c.arc(m, 150, 30, 0, TAU); c.fill(); c.beginPath(); c.roundRect(m - 34, 186, 68, 110, 18); c.fill(); c.fillRect(m - 30, 290, 24, 76); c.fillRect(m + 6, 290, 24, 76); c.strokeStyle = RJ; c.lineWidth = 36; c.beginPath(); c.arc(m, 214, 166, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(m - 118, 96); c.lineTo(m + 118, 332); c.stroke(); txt('NO PASAR', RJ); }
    else if (tipo === 'extintor') { c.fillStyle = RJ; c.beginPath(); c.roundRect(20, 20, w - 40, 390, 22); c.fill(); c.fillStyle = BL; c.beginPath(); c.roundRect(m - 56, 150, 112, 216, 34); c.fill(); c.fillRect(m - 18, 108, 36, 50); c.fillRect(m - 62, 96, 96, 20); c.strokeStyle = BL; c.lineWidth = 14; c.beginPath(); c.moveTo(m + 34, 106); c.quadraticCurveTo(m + 108, 110, m + 96, 214); c.stroke(); txt('EXTINTOR', RJ); }
    else { c.fillStyle = VD; c.beginPath(); c.roundRect(20, 20, w - 40, 390, 22); c.fill(); c.fillStyle = BL; if (tipo === 'emergencia') { c.fillRect(m - 34, 96, 68, 236); c.fillRect(m - 118, 180, 236, 68); txt('PRIMEROS AUXILIOS', VD); } else { c.beginPath(); c.moveTo(m + 150, 214); c.lineTo(m + 30, 108); c.lineTo(m + 30, 176); c.lineTo(m - 150, 176); c.lineTo(m - 150, 252); c.lineTo(m + 30, 252); c.lineTo(m + 30, 320); c.closePath(); c.fill(); txt('SALIDA', VD); } }
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = new THREE.Group(); g.name = 'senal-' + tipo; g.userData = { utileria: true, tipo };
  const b = new THREE.Mesh(caja(tam, tam, 0.004, 0.002, 1), mat.aluminio()); b.castShadow = true;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(tam * 0.985, tam * 0.985), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 })); f.position.z = 0.0025;
  g.add(b, f); return g;
}

/** Extintor de polvo químico de 6 kg con manguera y manómetro (0.55 m de alto). */
export function extintor() {
  return grupo('extintor', (p) => { const rj = mat.pintura('#c8281e');
    p.add(torno([[0, 0], [0.078, 0], [0.08, 0.012], [0.08, 0.36], [0.07, 0.41, 1], [0.045, 0.445, 1], [0.024, 0.455], [0.024, 0.47], [0, 0.47]], { segs: 32, cerrado: false, bisel: 0.002 }), rj);
    p.add(cil(0.02, 0.04, 16), mat.laton(), { p: [0, 0.49, 0] }).add(caja(0.016, 0.014, 0.12, 0.004, 1), mat.plastico('#16181c', 0.5), { p: [0, 0.515, 0.04], r: [-0.25, 0, 0] }).add(caja(0.016, 0.012, 0.11, 0.004, 1), mat.plastico('#16181c', 0.5), { p: [0, 0.49, 0.045], r: [0.08, 0, 0] });
    p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.49, -0.02), new THREE.Vector3(0, 0.47, -0.085), new THREE.Vector3(0.01, 0.30, -0.095), new THREE.Vector3(0.02, 0.14, -0.088)]), 20, 0.009, 8), mat.hule()).add(cil(0.012, 0.07, 12, 0.02), mat.plastico('#16181c', 0.5), { p: [0.022, 0.105, -0.088] });
    p.add(cil(0.017, 0.01, 16), mat.zinc(), { p: [0.022, 0.49, 0], r: [0, 0, PI / 2] });
    const et = rotulo('EXTINTOR · PQS 6 kg', 0.13, 0.05, { fondo: '#f4f4f2', tinta: '#15171a' }); const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.0806, 0.0806, 0.11, 24, 1, true, -0.8, 1.6), et.material); lb.position.y = 0.24; p.obj(lb);
  });
}

/** Montacargas eléctrico sencillo (contrabalanceado). Frente hacia +Z. userData.horquillas(y) sube/baja las horquillas. */
export function montacargas({ color = '#f0b020' } = {}) {
  const g = grupo('montacargas', (p) => { const am = mat.pintura(color), ng = mat.pintura('#1c1f24'), hu = mat.hule();
    p.add(caja(1.05, 0.55, 1.5, 0.06, 3), am, { p: [0, 0.55, -0.35] }).add(caja(1.07, 0.5, 0.5, 0.1, 3), ng, { p: [0, 0.62, -1.05] }).add(caja(0.9, 0.1, 1.1, 0.03), ng, { p: [0, 0.86, -0.3] });
    p.add(caja(0.5, 0.1, 0.48, 0.04), mat.plastico('#16181c', 0.7), { p: [0, 0.98, -0.55] }).add(caja(0.5, 0.45, 0.1, 0.04), mat.plastico('#16181c', 0.7), { p: [0, 1.2, -0.8], r: [-0.15, 0, 0] });
    p.add(cil(0.018, 0.5, 10), ng, { p: [0, 1.1, 0.02], r: [0.5, 0, 0] }).add(new THREE.TorusGeometry(0.17, 0.018, 8, 24), ng, { p: [0, 1.32, -0.12], r: [PI / 2 - 0.5, 0, 0] });
    [[-0.46, 0.28], [0.46, 0.28], [-0.46, -1.0], [0.46, -1.0]].forEach(([x, z]) => p.add(cil(0.045, 1.25, 10), ng, { p: [x, 1.5, z], r: [z > 0 ? 0.12 : 0, 0, 0] }));
    p.add(caja(1.02, 0.05, 1.42, 0.02), ng, { p: [0, 2.13, -0.36] }); for (let i = 0; i < 6; i++) p.add(caja(0.9, 0.02, 0.03, 0.005, 1), ng, { p: [0, 2.16, -0.9 + i * 0.22] });
    [[-0.5, 0.3, 0.3], [0.5, 0.3, 0.3], [-0.46, -0.95, 0.24], [0.46, -0.95, 0.24]].forEach(([x, z, r]) => p.add(tr(cil(r, 0.2, 28), { r: [0, 0, PI / 2] }), hu, { p: [x, r, z] }).add(tr(cil(r * 0.55, 0.205, 20), { r: [0, 0, PI / 2] }), am, { p: [x, r, z] }));
    [-0.3, 0.3].forEach((x) => p.add(caja(0.1, 2.1, 0.12, 0.01), ng, { p: [x, 1.12, 0.5] })); [0.25, 1.2, 2.1].forEach((y) => p.add(caja(0.7, 0.08, 0.06, 0.01), ng, { p: [0, y, 0.5] }));
    p.add(cil(0.035, 1.5, 12), mat.aceroPulido(), { p: [0, 0.95, 0.46] });
  });
  const hk = grupo('horquillas', (p) => { const ng = mat.pintura('#1c1f24'); p.add(caja(0.95, 0.5, 0.05, 0.01), ng, { p: [0, 0.3, 0.6] }); [-0.25, 0.25].forEach((x) => p.add(caja(0.1, 0.5, 0.045, 0.008), mat.aceroOscuro(), { p: [x, 0.27, 0.645] }).add(caja(0.1, 0.04, 1.05, 0.008), mat.aceroOscuro(), { p: [x, 0.04, 1.15] })); });
  g.add(hk); g.userData.horquillas = (y) => { hk.position.y = Math.min(1.5, Math.max(0, y)); };
  return g;
}

/** Mesa de trabajo de acero con cubierta de madera y entrepaño. userData.superficie = altura de la cubierta. */
export function mesaTrabajo({ ancho = 1.6, fondo = 0.75, alto = 0.9, color = '#2a2e35' } = {}) {
  const g = grupo('mesaTrabajo', (p) => { const m = mat.pintura(color);
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => p.add(caja(0.05, alto - 0.04, 0.05, 0.004, 1), m, { p: [sx * (ancho / 2 - 0.05), (alto - 0.04) / 2, sz * (fondo / 2 - 0.05)] }).add(cil(0.03, 0.012, 12), mat.hule(), { p: [sx * (ancho / 2 - 0.05), 0.006, sz * (fondo / 2 - 0.05)] })));
    [-1, 1].forEach((sz) => p.add(caja(ancho - 0.1, 0.05, 0.03, 0.003, 1), m, { p: [0, alto - 0.07, sz * (fondo / 2 - 0.05)] })); [-1, 1].forEach((sx) => p.add(caja(0.03, 0.05, fondo - 0.1, 0.003, 1), m, { p: [sx * (ancho / 2 - 0.05), alto - 0.07, 0] }));
    p.add(caja(ancho - 0.08, 0.02, fondo - 0.08, 0.003, 1), mat.galvanizado(), { p: [0, 0.22, 0] });
    p.add(caja(ancho, 0.04, fondo, 0.006), mat.madera(), { p: [0, alto - 0.02, 0] });
  });
  g.userData.superficie = alto; return g;
}
