/* =====================================================================
   Recorrido virtual de planta · utilidades 3D
   - Primitivas rápidas (caja, cilindro, tubo con codos)
   - hornear(): une un árbol de objetos en muy pocas mallas (color,
     rugosidad y metal por vértice) para bajar los draw calls en visor.
   - Texturas dibujadas en canvas (rótulos, pantallas, piso).
   ===================================================================== */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const FUENTE = 'Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const PI = Math.PI;

/* ---------- primitivas ---------- */
const GEO = new Map();
const geoCaja = () => { if (!GEO.has('caja')) GEO.set('caja', new THREE.BoxGeometry(1, 1, 1)); return GEO.get('caja'); };
const geoCil = (n) => { const k = 'cil' + n; if (!GEO.has(k)) GEO.set(k, new THREE.CylinderGeometry(1, 1, 1, n)); return GEO.get(k); };

/** Caja w×h×d centrada en (x,y,z). redondeo > 0 usa aristas suaves. */
export function caja(padre, w, h, d, mat, x = 0, y = 0, z = 0, { ry = 0, rx = 0, rz = 0, r = 0 } = {}) {
  let m;
  if (r > 0) m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat);
  else { m = new THREE.Mesh(geoCaja(), mat); m.scale.set(w, h, d); }
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); if (padre) padre.add(m); return m;
}
/** Cilindro de radio r y largo h. eje: 'y' | 'x' | 'z'. */
export function cil(padre, r, h, mat, x = 0, y = 0, z = 0, { eje = 'y', seg = 16, r2 = null } = {}) {
  let m;
  if (r2 !== null && r2 !== r) m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), mat);
  else { m = new THREE.Mesh(geoCil(seg), mat); m.scale.set(r, h, r); }
  m.position.set(x, y, z); if (eje === 'x') m.rotation.z = PI / 2; else if (eje === 'z') m.rotation.x = PI / 2; if (padre) padre.add(m); return m;
}
/** Tubería que pasa por una lista de puntos [x,y,z] con codos redondeados. */
export function tuberia(padre, puntos, radio, mat, { seg = 10, codo = 0.16 } = {}) {
  const pts = puntos.map((p) => new THREE.Vector3(...p)), camino = new THREE.CurvePath();
  let ini = pts[0].clone();
  for (let i = 1; i < pts.length; i++) {
    const b = pts[i], fin = b.clone();
    if (i < pts.length - 1) {
      const d1 = b.clone().sub(pts[i - 1]).normalize(), d2 = pts[i + 1].clone().sub(b).normalize(), c = Math.min(codo, b.distanceTo(pts[i - 1]) / 2.2, b.distanceTo(pts[i + 1]) / 2.2);
      const a = b.clone().addScaledVector(d1, -c), e = b.clone().addScaledVector(d2, c);
      camino.add(new THREE.LineCurve3(ini, a)); camino.add(new THREE.QuadraticBezierCurve3(a, b.clone(), e)); ini = e;
    } else camino.add(new THREE.LineCurve3(ini, fin));
  }
  const m = new THREE.Mesh(new THREE.TubeGeometry(camino, Math.max(8, pts.length * 10), radio, seg, false), mat); if (padre) padre.add(m); return m;
}
/** Sólido de revolución a partir de un perfil [[r,y],…]. */
export function torno(padre, perfil, mat, x = 0, y = 0, z = 0, seg = 24) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(perfil.map(([r, h]) => new THREE.Vector2(r, h)), seg), mat); m.position.set(x, y, z); if (padre) padre.add(m); return m;
}
/** Plano con textura (rótulos, pantallas). */
export function plano(padre, w, h, mat, x = 0, y = 0, z = 0, { ry = 0, rx = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.userData.noHornear = true; if (padre) padre.add(m); return m;
}

/* ---------- horneado: muchas piezas → pocas mallas ---------- */
function crearMatHorneado(extra = {}) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1, ...extra });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rm;\nattribute vec3 em;\nvarying vec2 vRm;\nvarying vec3 vEm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm = rm;\nvEm = em;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRm;\nvarying vec3 vEm;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vRm.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vRm.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEm;');
  };
  m.customProgramCacheKey = () => 'horneadoRME';
  return m;
}
export const MAT_HORNEADO = crearMatHorneado();
export const MAT_HORNEADO_2 = crearMatHorneado({ side: THREE.DoubleSide });
export const MAT_MARCAS = crearMatHorneado({ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });   // pintura de piso

const horneable = (m) => m && m.isMeshStandardMaterial && !m.map && !m.alphaMap && !m.transparent && !m.emissiveMap && (m.emissive.getHex() === 0 || !m.userData.dinamico) && !m.userData.noHornear;
const GLOBALES = new Map();     // material compartido → geometrías en coordenadas de mundo
function prepararGeo(g, mx) {
  const q = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') q.deleteAttribute(k);
  if (!q.attributes.normal) q.computeVertexNormals();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
  q.morphAttributes = {}; q.applyMatrix4(mx); return q;
}
/**
 * Convierte un árbol de objetos en un grupo con muy pocas mallas.
 * Los materiales lisos (sin textura, sin transparencia, sin luz propia) se unen en UNA malla;
 * los demás se agrupan por material. El grupo conserva posición/giro/escala de `raiz`.
 * opciones: { material (para pintura de piso), sombra = true, recibe = true }
 */
export function hornear(raiz, { material = null, sombra = true, recibe = true, nombre = null, global = false } = {}) {
  raiz.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert(), lisos = [], lisos2 = [], lotes = new Map(), g = new THREE.Group(), m4 = new THREE.Matrix4(), c = new THREE.Color();
  g.name = nombre || (raiz.name || 'grupo') + 'H'; g.position.copy(raiz.position); g.quaternion.copy(raiz.quaternion); g.scale.copy(raiz.scale);
  raiz.traverse((o) => {
    if (!o.isMesh) return; for (let x = o; x; x = x.parent) if (!x.visible) return;
    const mat = o.material, liso = horneable(mat) && !o.userData.noHornear;
    const meter = (mx) => {
      const q = prepararGeo(o.geometry, mx), n = q.attributes.position.count;
      if (liso) {
        const col = new Float32Array(n * 3), rm = new Float32Array(n * 2), em = new Float32Array(n * 3), prev = mat.vertexColors && q.attributes.color ? q.attributes.color : null; c.copy(mat.color); const er = mat.emissive.r * mat.emissiveIntensity, eg = mat.emissive.g * mat.emissiveIntensity, eb = mat.emissive.b * mat.emissiveIntensity;
        for (let i = 0; i < n; i++) { col[i * 3] = c.r * (prev ? prev.getX(i) : 1); col[i * 3 + 1] = c.g * (prev ? prev.getY(i) : 1); col[i * 3 + 2] = c.b * (prev ? prev.getZ(i) : 1); rm[i * 2] = mat.roughness; rm[i * 2 + 1] = mat.metalness; em[i * 3] = er; em[i * 3 + 1] = eg; em[i * 3 + 2] = eb; }
        q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setAttribute('rm', new THREE.BufferAttribute(rm, 2)); q.setAttribute('em', new THREE.BufferAttribute(em, 3)); q.deleteAttribute('uv');
        (mat.side === THREE.DoubleSide ? lisos2 : lisos).push(q);
      } else if (global && mat.userData.global) { const qw = q.applyMatrix4(raiz.matrixWorld); if (qw.attributes.color) qw.deleteAttribute('color'); let a = GLOBALES.get(mat); if (!a) GLOBALES.set(mat, a = []); a.push(qw); }
      else { let a = lotes.get(mat); if (!a) lotes.set(mat, a = []); a.push({ q }); }
    };
    m4.multiplyMatrices(inv, o.matrixWorld);
    if (o.isInstancedMesh) { const mi = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mi); meter(new THREE.Matrix4().multiplyMatrices(m4, mi)); } } else meter(m4.clone());
  });
  const agrega = (lista, mat, nom) => { if (!lista.length) return; const me = new THREE.Mesh(mergeGeometries(lista, false), mat); me.name = nom; me.castShadow = sombra; me.receiveShadow = recibe; g.add(me); lista.forEach((q) => q.dispose()); };
  agrega(lisos, material || MAT_HORNEADO, 'liso'); agrega(lisos2, material || MAT_HORNEADO_2, 'liso2');
  for (const [mat, lista] of lotes) {
    const gs = lista.map((x) => x.q), conColor = gs.every((q) => q.attributes.color); if (!conColor) gs.forEach((q) => q.attributes.color && q.deleteAttribute('color'));
    const me = new THREE.Mesh(mergeGeometries(gs, false), mat); me.name = mat.name || 'malla'; me.castShadow = sombra && !mat.transparent && mat.isMeshStandardMaterial && !mat.userData.sinSombra; me.receiveShadow = recibe && !mat.isMeshBasicMaterial; g.add(me); gs.forEach((q) => q.dispose());
  }
  return g;
}

/* ---------- texturas en canvas ---------- */
/** Crea las mallas de los materiales compartidos entre áreas (una malla por material para toda la nave). */
export function hornearGlobales(padre) {
  const g = new THREE.Group(); g.name = 'compartidos';
  for (const [mat, gs] of GLOBALES) { const me = new THREE.Mesh(mergeGeometries(gs, false), mat); me.name = mat.name || 'malla'; me.castShadow = !mat.transparent && mat.isMeshStandardMaterial && !mat.userData.sinSombra; me.receiveShadow = !mat.isMeshBasicMaterial; if (mat.transparent) me.renderOrder = 6; g.add(me); gs.forEach((q) => q.dispose()); }
  GLOBALES.clear(); if (padre) padre.add(g); return g;
}
/** Sustituye las texturas pequeñas de un producto del kit (placas de datos) por color liso para poder hornearlo completo. */
export function aplanar(modelo, color = '#d5d8dc') {
  const liso = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.4 });
  modelo.traverse((o) => { if (o.isMesh && o.material && (o.material.map || o.material.emissiveMap) && !o.material.alphaMap) o.material = liso; }); return modelo;
}
export function lienzo(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; if (fn) fn(cv.getContext('2d'), w, h); return cv; }
export function textura(cv, { rep = null, srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
}
export function azar(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** Manchas suaves al azar (para dar variación a pisos y láminas). */
export function manchas(c, w, h, { n = 260, seed = 7, claro = 0.05, oscuro = 0.06, rMin = 20, rMax = 150 } = {}) {
  const r = azar(seed);
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, rad = rMin + r() * (rMax - rMin), blanco = r() < 0.5, a = (blanco ? claro : oscuro) * (0.4 + r() * 0.6);
    for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const gr = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); gr.addColorStop(0, blanco ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2); } }
}
/** Mezcla un color con blanco (k > 0) o negro (k < 0). */
export function tono(hex, k) { const c = new THREE.Color(hex); if (k >= 0) c.lerp(new THREE.Color('#ffffff'), k); else c.lerp(new THREE.Color('#000000'), -k); return '#' + c.getHexString(); }

/* ---------- modelo del kit en UNA malla con vista explosionada por shader ---------- */
/**
 * Une un producto del kit (con sub-piezas) en una sola malla. La separación de piezas se anima con set(t)
 * (0 = armado … 1 = abierto) sin costo de draw calls. escala multiplica las distancias de separación.
 */
export function hornearExplosivo(modelo, { escala = 1 } = {}) {
  modelo.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(modelo.matrixWorld).invert(), gs = [], m4 = new THREE.Matrix4(), c = new THREE.Color();
  modelo.traverse((o) => {
    if (!o.isMesh) return; let ex = null; for (let x = o; x && x !== modelo; x = x.parent) if (x.userData && x.userData.esPieza && x.userData.explode) { ex = x.userData.explode; break; }
    const mat = o.material; if (mat.transparent && mat.opacity < 0.5) return;
    const meter = (mx) => { const q = prepararGeo(o.geometry, mx), n = q.attributes.position.count, col = new Float32Array(n * 3), rm = new Float32Array(n * 2), e = new Float32Array(n * 3), prev = mat.vertexColors && q.attributes.color ? q.attributes.color : null; c.copy(mat.color || new THREE.Color('#888'));
      for (let i = 0; i < n; i++) { col[i * 3] = c.r * (prev ? prev.getX(i) : 1); col[i * 3 + 1] = c.g * (prev ? prev.getY(i) : 1); col[i * 3 + 2] = c.b * (prev ? prev.getZ(i) : 1); rm[i * 2] = mat.roughness ?? 0.6; rm[i * 2 + 1] = mat.metalness ?? 0; if (ex) { e[i * 3] = ex.x * escala; e[i * 3 + 1] = ex.y * escala; e[i * 3 + 2] = ex.z * escala; } }
      q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setAttribute('rm', new THREE.BufferAttribute(rm, 2)); q.setAttribute('ex', new THREE.BufferAttribute(e, 3)); q.deleteAttribute('uv'); gs.push(q); };
    m4.multiplyMatrices(inv, o.matrixWorld);
    if (o.isInstancedMesh) { const mi = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mi); meter(new THREE.Matrix4().multiplyMatrices(m4, mi)); } } else meter(m4.clone());
  });
  const uT = { value: 0 }, mat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rm;\nattribute vec3 ex;\nuniform float uT;\nvarying vec2 vRm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm = rm;\ntransformed += ex * uT;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRm;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vRm.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vRm.y;');
  };
  mat.customProgramCacheKey = () => 'horneadoExplosivo';
  const malla = new THREE.Mesh(mergeGeometries(gs, false), mat); gs.forEach((q) => q.dispose()); malla.name = 'explosivo'; malla.castShadow = false; malla.receiveShadow = true; malla.frustumCulled = false;
  malla.position.copy(modelo.position); malla.quaternion.copy(modelo.quaternion); malla.scale.copy(modelo.scale);
  return { malla, set(t) { uT.value = t; } };
}
