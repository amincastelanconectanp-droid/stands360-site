/* =====================================================================
   Utilidades de modelado para el recorrido de seguridad.
   Todo se arma con geometría sencilla y se une por material para gastar
   pocos "draw calls" (meta: 72 fps en Meta Quest).
   ===================================================================== */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const FUENTE = 'Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

/** Deja una geometría lista para unirse con otras (sin índice y solo posición, normal y uv). */
export function limpia(g) {
  let q = g.index ? g.toNonIndexed() : g;
  Object.keys(q.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal' && k !== 'uv') q.deleteAttribute(k); });
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
  if (!q.attributes.normal) q.computeVertexNormals();
  q.morphAttributes = {}; q.clearGroups();
  return q;
}

/** Acumulador de piezas: une todo lo del mismo material en una sola malla. */
export function lote() {
  const mapa = new Map();
  const api = {
    geo(mat, g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
      p = p || [0, 0, 0]; r = r || [0, 0, 0]; s = s || [1, 1, 1];
      const q = limpia(g); _m.compose(_p.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(s[0], s[1], s[2])); q.applyMatrix4(_m);
      let a = mapa.get(mat); if (!a) mapa.set(mat, a = []); a.push(q); return api;
    },
    caja(mat, w, h, d, p, r) { return api.geo(mat, new THREE.BoxGeometry(w, h, d), p, r); },
    cajaR(mat, w, h, d, p, r, radio = 0.02) { return api.geo(mat, new RoundedBoxGeometry(w, h, d, 2, Math.min(radio, w / 2.01, h / 2.01, d / 2.01)), p, r); },
    cil(mat, r1, r2, h, p, r, seg = 16, abierto = false) { return api.geo(mat, new THREE.CylinderGeometry(r1, r2, h, seg, 1, abierto), p, r); },
    /** Tubo recto entre dos puntos. */
    tubo(mat, a, b, radio = 0.02, seg = 8) {
      const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), l = d.length(); if (l < 1e-5) return api;
      const g = limpia(new THREE.CylinderGeometry(radio, radio, l, seg, 1, false)); _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); _m.compose(va.add(vb).multiplyScalar(0.5), _q, _s.set(1, 1, 1)); g.applyMatrix4(_m);
      let arr = mapa.get(mat); if (!arr) mapa.set(mat, arr = []); arr.push(g); return api;
    },
    /** Convierte lo acumulado en un grupo con una malla por material. */
    grupo(nombre = 'lote', { sombra = true, recibe = true } = {}) {
      const g = new THREE.Group(); g.name = nombre;
      for (const [mat, gs] of mapa) { const me = new THREE.Mesh(gs.length > 1 ? mergeGeometries(gs, false) : gs[0], mat); me.castShadow = sombra && !mat.transparent; me.receiveShadow = recibe; g.add(me); }
      mapa.clear(); return g;
    },
  };
  return api;
}

/** Reduce "draw calls": une en dos mallas (metálica y mate) todas las piezas lisas de un grupo, horneando su color
 *  por vértice. Las piezas con textura, transparencia o luz propia se quedan como están. */
export function compactar(grupo, { sombraTexturas = null } = {}) {
  grupo.updateMatrixWorld(true); const inv = grupo.matrixWorld.clone().invert(), cub = { metal: [], mate: [], luz: [] }, fuera = [], col = new THREE.Color();
  grupo.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return; const m = o.material;
    const tris = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    const esLuz = !!(m && m.isMeshStandardMaterial && !m.map && m.emissiveIntensity > 0 && m.emissive && m.emissive.getHex() !== 0);
    if (!m || !m.isMeshStandardMaterial || m.map || m.alphaMap || m.transparent || m.alphaTest > 0 || m.visible === false || m.polygonOffset || m.side === THREE.DoubleSide || m.clearcoat > 0) { if (tris < 100 || (sombraTexturas && m && m.map && !sombraTexturas(o))) o.castShadow = false; return; }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); const n = g.attributes.position.count, c0 = m.vertexColors && g.attributes.color ? g.attributes.color : null, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { if (esLuz) col.copy(m.emissive).multiplyScalar(Math.min(1.6, m.emissiveIntensity)); else if (c0) col.setRGB(c0.getX(i) * m.color.r, c0.getY(i) * m.color.g, c0.getZ(i) * m.color.b); else col.copy(m.color); a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    Object.keys(g.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); }); if (!g.attributes.normal) g.computeVertexNormals(); g.morphAttributes = {}; g.clearGroups();
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    cub[esLuz ? 'luz' : m.metalness > 0.5 ? 'metal' : 'mate'].push(g); fuera.push(o);
  });
  fuera.forEach((o) => { o.removeFromParent(); });
  [['metal', 0.85, 0.5], ['mate', 0.04, 0.5]].forEach(([k, metal, rug]) => { if (!cub[k].length) return; const me = new THREE.Mesh(cub[k].length > 1 ? mergeGeometries(cub[k], false) : cub[k][0], new THREE.MeshStandardMaterial({ vertexColors: true, metalness: metal, roughness: rug })); me.castShadow = true; me.receiveShadow = true; me.name = 'compacto-' + k; grupo.add(me); });
  if (cub.luz.length) { const me = new THREE.Mesh(cub.luz.length > 1 ? mergeGeometries(cub.luz, false) : cub.luz[0], new THREE.MeshBasicMaterial({ vertexColors: true })); me.name = 'compacto-luz'; grupo.add(me); }
  return grupo;
}

/** Generador de números al azar con semilla (siempre da la misma escena). */
export function azar(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function lienzo(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
export function textura(cv, { rep = null } = {}) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }

/** Letrero plano con texto (rótulos de pared, tableros). Devuelve un material. */
export function matLetrero(w, h, dibujar, { luz = false, rug = 0.6 } = {}) {
  const k = 512 / Math.max(w, h), cv = lienzo(Math.round(w * k), Math.round(h * k), (c, W, H) => dibujar(c, W, H, FUENTE));
  const t = textura(cv);
  return luz ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: rug, metalness: 0 });
}

/** Texto ajustado al ancho, centrado. */
export function textoCentrado(c, txt, x, y, anchoMax, px, peso = 800, color = '#fff') {
  let f = px; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  do { c.font = `${peso} ${f}px ${FUENTE}`; f -= 2; } while (c.measureText(txt).width > anchoMax && f > 10);
  c.fillText(txt, x, y);
}

/** Material de cartón con cinta y etiqueta (misma textura en las seis caras). */
export function matCarton() {
  const cv = lienzo(256, 256, (c, w, h) => {
    const r = azar(7); c.fillStyle = '#b88d58'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { c.strokeStyle = `rgba(${70 + r() * 60 | 0},${45 + r() * 40 | 0},${20 + r() * 20 | 0},${0.05 + r() * 0.07})`; c.lineWidth = 0.6 + r(); const y = r() * h; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + (r() - 0.5) * 3); c.stroke(); }
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0.16)'); g.addColorStop(0.08, 'rgba(0,0,0,0)'); g.addColorStop(0.92, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.2)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const g2 = c.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,0.16)'); g2.addColorStop(0.06, 'rgba(0,0,0,0)'); g2.addColorStop(0.94, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.18)'); c.fillStyle = g2; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(214,186,140,0.85)'; c.fillRect(0, h * 0.44, w, h * 0.12); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(0, h * 0.44, w, 3);
    c.fillStyle = '#f1efe9'; c.fillRect(w * 0.6, h * 0.66, w * 0.28, h * 0.2); c.fillStyle = '#23262b'; c.fillRect(w * 0.63, h * 0.7, w * 0.16, 5); c.fillRect(w * 0.63, h * 0.75, w * 0.22, 3); c.fillRect(w * 0.63, h * 0.79, w * 0.12, 3);
    for (let i = 0; i < 9; i++) c.fillRect(w * 0.63 + i * 6, h * 0.815, i % 3 ? 2 : 4, 8);
  });
  return new THREE.MeshStandardMaterial({ map: textura(cv), roughness: 0.88, metalness: 0 });
}

/** Material de franjas diagonales amarillo/negro para zonas que deben quedar libres (uv en metros). */
export function matFranjas(c1 = '#e9b20e', c2 = '#16181b') {
  const cv = lienzo(128, 128, (c, w, h) => { c.fillStyle = c1; c.fillRect(0, 0, w, h); c.fillStyle = c2; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 32, 0); c.lineTo(i * 64 + 32 + 128, 128); c.lineTo(i * 64 + 128, 128); c.closePath(); c.fill(); } });
  return new THREE.MeshStandardMaterial({ map: textura(cv, { rep: [1, 1] }), roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
}

/** Pintura de piso: rectángulos de color unidos en una sola malla (colores por vértice). */
export function pinturaPiso() {
  const gs = [];
  const api = {
    rect(x1, z1, x2, z2, color, y = 0.004) {
      const w = Math.abs(x2 - x1), l = Math.abs(z2 - z1), g = new THREE.PlaneGeometry(w, l).toNonIndexed(); g.rotateX(-Math.PI / 2); g.translate((x1 + x2) / 2, y, (z1 + z2) / 2);
      const col = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); gs.push(g); return api;
    },
    /** Contorno rectangular (líneas de ancho t). */
    marco(x1, z1, x2, z2, color, t = 0.1, y = 0.006) { api.rect(x1, z1, x2, z1 + t, color, y).rect(x1, z2 - t, x2, z2, color, y).rect(x1, z1, x1 + t, z2, color, y).rect(x2 - t, z1, x2, z2, color, y); return api; },
    malla() { const m = new THREE.Mesh(mergeGeometries(gs, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; m.name = 'pinturaPiso'; return m; },
  };
  return api;
}

/** Plano sobre el piso con uv en metros (para franjas). */
export function planoPiso(x1, z1, x2, z2, y = 0.007, escala = 1.6) {
  const w = Math.abs(x2 - x1), l = Math.abs(z2 - z1), g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); g.translate((x1 + x2) / 2, y, (z1 + z2) / 2);
  const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * escala, pos.getZ(i) * escala); return g;
}

/** Tarima sencilla dentro de un lote (1.2 × 0.144 × 1.0). */
export function tarimaEn(L, mat, x, y, z, giro = 0) {
  const c = Math.cos(giro), s = Math.sin(giro), en = (dx, dz) => [x + dx * c + dz * s, 0, z - dx * s + dz * c];
  [-0.45, 0, 0.45].forEach((dz) => { const p = en(0, dz); L.caja(mat, 1.2, 0.095, 0.1, [p[0], y + 0.0475, p[2]], [0, giro, 0]); });
  for (let i = 0; i < 5; i++) { const p = en(-0.52 + i * 0.26, 0); L.caja(mat, 0.16, 0.024, 1.0, [p[0], y + 0.107, p[2]], [0, giro, 0]); }
  L.caja(mat, 1.2, 0.022, 1.0, [x, y + 0.131, z], [0, giro, 0]);
  return L;
}

/** Pila de cajas de cartón sobre una base. filas = [[cajas por fila…]] alto de cada capa. */
export function cajasEn(L, mat, x, y, z, { capas = 2, alto = 0.4, ancho = 1.1, fondo = 0.92, giro = 0, r = Math.random, desorden = 0 } = {}) {
  const c = Math.cos(giro), s = Math.sin(giro); let yy = y;
  for (let k = 0; k < capas; k++) {
    const n = r() < 0.5 ? 2 : 1, h = alto * (0.85 + r() * 0.3);
    for (let i = 0; i < n; i++) { const w = ancho / n - 0.02, dx = (i - (n - 1) / 2) * (ancho / n) + (r() - 0.5) * desorden, dz = (r() - 0.5) * desorden; L.caja(mat, w, h - 0.008, fondo - r() * 0.06, [x + dx * c + dz * s, yy + h / 2, z - dx * s + dz * c], [0, giro + (r() - 0.5) * desorden, 0]); }
    yy += h;
  }
  return yy;
}

export { THREE, mergeGeometries, RoundedBoxGeometry, FUENTE };
