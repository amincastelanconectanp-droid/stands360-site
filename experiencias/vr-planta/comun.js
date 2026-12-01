/* =====================================================================
   Recorrido virtual de planta · materiales, texturas y utilería común
   ===================================================================== */
import * as THREE from 'three';
import * as M from '../kit/s360models.js';
import { caja, cil, plano, torno, hornear, aplanar, lienzo, textura, manchas, azar, tono, FUENTE, MAT_HORNEADO } from './util3d.js';

const PI = Math.PI;

/** Crea el contexto compartido por todas las estaciones: colores, materiales y fábricas de utilería. */
export function crearComun(CFG) {
  const marca = (CFG.marca && CFG.marca.nombre) || 'TU MARCA';
  const colP = (CFG.marca && CFG.marca.colorProducto) || '#2563d8';      // pintura de producto
  const colN = (CFG.marca && CFG.marca.colorPlanta) || '#27406b';        // color institucional de la nave
  const primario = (CFG.marca && CFG.marca.colores && CFG.marca.colores.primario) || '#4f7dff';

  /* ---- materiales lisos (se hornean a color por vértice) ---- */
  const cache = new Map();
  const liso = (color, rug = 0.5, metal = 0) => { const k = color + '|' + rug + '|' + metal; if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rug, metalness: metal })); return cache.get(k); };
  const m = {
    liso,
    producto: liso(colP, 0.42, 0.05), productoOsc: liso(tono(colP, -0.35), 0.45, 0.05),
    planta: liso(colN, 0.5, 0.05),
    amarillo: liso('#f0b020', 0.45, 0.05), naranja: liso('#e8661a', 0.4, 0.05), rojo: liso('#c8281e', 0.42, 0.05), verde: liso('#2f8f5b', 0.45, 0),
    blanco: liso('#e9ecee', 0.5, 0.05), gris: liso('#b7bcc2', 0.5, 0.1), grisMedio: liso('#7d838b', 0.55, 0.15), grisOsc: liso('#3a3f47', 0.55, 0.2), negro: liso('#17191d', 0.6, 0.1),
    acero: liso('#c4c8ce', 0.38, 1), aceroPulido: liso('#e2e5e9', 0.18, 1), aceroOsc: liso('#50555d', 0.5, 0.9), galvanizado: liso('#aeb4bb', 0.48, 0.85), fundicion: liso('#5d6168', 0.7, 0.6),
    hule: liso('#141518', 0.85, 0), madera: liso('#b48d5c', 0.82, 0), concreto: liso('#8c9096', 0.9, 0), granito: liso('#33363b', 0.28, 0.1),
    vidrio: new THREE.MeshStandardMaterial({ color: '#bfd6e2', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false }),
    envoltura: new THREE.MeshStandardMaterial({ color: '#e6eef4', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false }),
  };
  m.vidrio.name = 'vidrio'; m.envoltura.name = 'envoltura'; m.vidrio.userData.global = true; m.envoltura.userData.global = true; M.mat.madera().userData.global = true;
  /** Material con luz propia que se puede prender y apagar durante la visita (no se hornea). */
  const luz = (color, i = 0.15) => { const x = new THREE.MeshStandardMaterial({ color: tono(color, -0.75), emissive: color, emissiveIntensity: i, roughness: 0.35 }); x.userData.sinSombra = true; x.userData.dinamico = true; return x; };
  /** Luz propia que no cambia (se hornea junto con lo demás: no cuesta draw calls). */
  const luzFija = (color, i = 1) => { const k = 'luz|' + color + '|' + i; if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: tono(color, -0.75), emissive: color, emissiveIntensity: i, roughness: 0.35 })); return cache.get(k); };

  /* ---- texturas dibujadas ---- */
  const cvCarton = lienzo(256, 256, (c, w, h) => {
    c.fillStyle = '#b78d5d'; c.fillRect(0, 0, w, h); manchas(c, w, h, { n: 60, seed: 4, claro: 0.06, oscuro: 0.07, rMin: 10, rMax: 60 });
    c.fillStyle = 'rgba(190,160,110,0.9)'; c.fillRect(0, 112, w, 32); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 111, w, 1); c.fillRect(0, 144, w, 1);
    c.strokeStyle = 'rgba(60,40,20,0.55)'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3);
    c.fillStyle = '#f4f2ec'; c.fillRect(24, 26, 120, 66); c.fillStyle = '#1d2530'; c.font = `800 17px ${FUENTE}`; c.textBaseline = 'top'; c.fillText(marca.slice(0, 11), 31, 32, 106);
    const r = azar(9); let x = 31; while (x < 136) { const bw = 1 + Math.floor(r() * 3); c.fillRect(x, 56, bw, 26); x += bw + 1 + Math.floor(r() * 3); }
    c.strokeStyle = '#3b2b1b'; c.lineWidth = 4; [186, 216].forEach((ax) => { c.beginPath(); c.moveTo(ax, 86); c.lineTo(ax, 36); c.moveTo(ax - 9, 48); c.lineTo(ax, 34); c.lineTo(ax + 9, 48); c.stroke(); }); c.beginPath(); c.moveTo(172, 92); c.lineTo(230, 92); c.stroke();
    c.fillStyle = colP; c.fillRect(24, 176, 208, 12); c.fillStyle = 'rgba(40,28,16,0.75)'; c.font = `700 15px ${FUENTE}`; c.fillText('HECHO EN MÉXICO', 24, 200);
  });
  const cvHuacal = lienzo(256, 256, (c, w, h) => {
    c.fillStyle = '#c29a66'; c.fillRect(0, 0, w, h); const r = azar(12);
    for (let i = 0; i < 6; i++) { const x = i * w / 6; c.fillStyle = `rgba(${90 + r() * 40 | 0},${60 + r() * 30 | 0},${30 + r() * 20 | 0},${0.10 + r() * 0.12})`; c.fillRect(x, 0, w / 6, h); c.fillStyle = 'rgba(50,32,15,0.55)'; c.fillRect(x, 0, 2, h); }
    for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(70,45,20,${0.05 + r() * 0.1})`; c.lineWidth = 1; const x = r() * w; c.beginPath(); c.moveTo(x, r() * h); c.lineTo(x + (r() - 0.5) * 6, r() * h); c.stroke(); }
    c.fillStyle = '#a57c4c'; [[0, 0, w, 30], [0, h - 30, w, 30], [0, 0, 30, h], [w - 30, 0, 30, h]].forEach((q) => c.fillRect(...q)); c.strokeStyle = 'rgba(50,32,15,0.6)'; c.lineWidth = 2; c.strokeRect(30, 30, w - 60, h - 60); c.strokeRect(1, 1, w - 2, h - 2);
    c.fillStyle = '#5d6168'; [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); });
    c.fillStyle = 'rgba(28,30,36,0.86)'; c.font = `900 30px ${FUENTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(marca.toUpperCase().slice(0, 12), w / 2, 104, w - 84);
    c.font = `700 14px ${FUENTE}`; c.fillText('EQUIPO INDUSTRIAL · FRÁGIL', w / 2, 136, w - 84);
    c.strokeStyle = 'rgba(28,30,36,0.86)'; c.lineWidth = 5; [w / 2 - 22, w / 2 + 22].forEach((ax) => { c.beginPath(); c.moveTo(ax, 206); c.lineTo(ax, 164); c.moveTo(ax - 9, 176); c.lineTo(ax, 162); c.lineTo(ax + 9, 176); c.stroke(); });
  });
  const mCarton = new THREE.MeshStandardMaterial({ map: textura(cvCarton), roughness: 0.88 }); mCarton.name = 'carton'; mCarton.userData.global = true;
  const mHuacal = new THREE.MeshStandardMaterial({ map: textura(cvHuacal), roughness: 0.82 }); mHuacal.name = 'huacal'; mHuacal.userData.global = true;

  /* ---- utilería ---- */
  M.calidad('ligero');
  /** Tarima con carga. tipo: 'cajas' | 'huacal' | 'huacal2' | 'bobina' | 'vacia'. Devuelve el grupo (sin hornear). */
  function tarimaCargada(padre, x, z, { ry = 0, tipo = 'cajas', capas = 3, envuelta = true, y = 0 } = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.add(M.tarima());
    if (tipo === 'cajas') {
      const bw = 0.385, bh = 0.31, bd = 0.46;
      for (let k = 0; k < capas; k++) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { if (k === capas - 1 && !envuelta && (i + j) % 3 === 0) continue; caja(g, bw - 0.008, bh - 0.006, bd - 0.008, mCarton, (i - 1) * bw, 0.144 + bh / 2 + k * bh, (j - 0.5) * bd); }
      if (envuelta) caja(g, 3 * bw + 0.03, capas * bh + 0.02, 2 * bd + 0.03, m.envoltura, 0, 0.144 + capas * bh / 2, 0);
    } else if (tipo === 'huacal' || tipo === 'huacal2') {
      caja(g, 1.08, 0.86, 0.92, mHuacal, 0, 0.144 + 0.43, 0);
      [-0.43, 0.43].forEach((yy) => [-1, 1].forEach((s) => caja(g, 1.12, 0.035, 0.035, m.galvanizado, 0, 0.144 + 0.43 + yy * 0.6, s * 0.3)));
      if (tipo === 'huacal2') caja(g, 0.9, 0.6, 0.8, mHuacal, 0.05, 0.144 + 0.86 + 0.3, 0.02, { ry: 0.06 });
    } else if (tipo === 'bobina') {
      torno(g, [[0.26, 0], [0.56, 0], [0.57, 0.02], [0.57, 0.4], [0.56, 0.42], [0.26, 0.42], [0.26, 0]], m.acero, 0, 0.15, 0, 28);
      [0, 1, 2].forEach((i) => { const a = i * PI * 2 / 3; caja(g, 0.33, 0.44, 0.035, m.negro, Math.cos(a) * 0.415, 0.36, Math.sin(a) * 0.415, { ry: -a }); });
    }
    if (padre) padre.add(g); return g;
  }
  /** Poste de seguridad amarillo (bolardo). */
  function bolardo(padre, x, z, alto = 1.0) { cil(padre, 0.07, alto, m.amarillo, x, alto / 2, z, { seg: 14 }); cil(padre, 0.072, 0.1, m.negro, x, alto * 0.72, z, { seg: 14 }); cil(padre, 0.12, 0.012, m.amarillo, x, 0.006, z, { seg: 14 }); }
  /** Torre de luces (rojo, ámbar, verde). Devuelve { grupo, set(r,a,v) } con intensidades 0–1. */
  function torreLuces(padre, x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); const mats = ['#ff3b30', '#ffb020', '#2fdc6a'].map((c) => luz(c, 0.12));
    cil(g, 0.018, 0.22, m.aceroOsc, 0, 0.11, 0, { seg: 8 }); mats.forEach((mt, i) => { const c = cil(g, 0.045, 0.075, mt, 0, 0.26 + (2 - i) * 0.08, 0, { seg: 14 }); c.castShadow = false; }); cil(g, 0.047, 0.012, m.negro, 0, 0.495, 0, { seg: 14 });
    if (padre) padre.add(g);
    return { grupo: g, set(r, a, v) { mats[0].emissiveIntensity = 0.1 + r * 2.4; mats[1].emissiveIntensity = 0.1 + a * 2.4; mats[2].emissiveIntensity = 0.1 + v * 2.4; } };
  }
  /** Pantalla animada dibujada en canvas. dibujar(c, w, h, t, k). Devuelve { malla, pintar(t,k) }. */
  function pantalla(padre, w, h, px, py, dibujar, x, y, z, { ry = 0, rx = 0, brillo = 1 } = {}) {
    const cv = lienzo(px, py), c = cv.getContext('2d'), t = textura(cv, { aniso: 4 }), mt = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: new THREE.Color(brillo, brillo, brillo) });
    const malla = plano(padre, w, h, mt, x, y, z, { ry, rx }); malla.userData.dinamico = true; dibujar(c, px, py, 0, 0); t.needsUpdate = true;
    return { malla, pintar(tt, k) { dibujar(c, px, py, tt, k); t.needsUpdate = true; } };
  }
  /** Motor de baja resolución para la banda (se instancia). Eje a lo largo de X. */
  function geoMotorSimple() {
    const g = new THREE.Group();
    cil(g, 0.105, 0.3, m.producto, 0, 0.16, 0, { eje: 'x', seg: 10 }); for (let i = 0; i < 6; i++) cil(g, 0.114, 0.014, m.productoOsc, -0.12 + i * 0.048, 0.16, 0, { eje: 'x', seg: 10 });
    cil(g, 0.1, 0.035, m.gris, 0.165, 0.16, 0, { eje: 'x', seg: 10 }); cil(g, 0.108, 0.09, m.negro, -0.195, 0.16, 0, { eje: 'x', seg: 10 }); cil(g, 0.02, 0.12, m.aceroPulido, 0.24, 0.16, 0, { eje: 'x', seg: 8 });
    caja(g, 0.26, 0.022, 0.24, m.productoOsc, 0, 0.011, 0); [-1, 1].forEach((s) => caja(g, 0.2, 0.06, 0.03, m.productoOsc, 0, 0.045, s * 0.07));
    caja(g, 0.11, 0.06, 0.1, m.producto, 0, 0.285, 0, { r: 0.008 }); caja(g, 0.07, 0.03, 0.002, m.aceroPulido, 0.03, 0.16, 0.106);
    const h = hornear(g); return h.children[0].geometry;
  }

  /** Sombra suave falsa para objetos que se mueven (las sombras reales son estáticas para rendir en visor). */
  const cvS = lienzo(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.6, 'rgba(0,0,0,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const mSombra = new THREE.MeshBasicMaterial({ map: textura(cvS, { srgb: false }), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  function sombraFalsa(padre, w, d, x = 0, z = 0, y = 0.012) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), mSombra); q.position.set(x, y, z); q.raycast = () => {}; q.renderOrder = 2; q.name = 'sombraFalsa'; if (padre) padre.add(q); return q; }
  /** Marca un grupo ya horneado como móvil: no proyecta sombra real. */
  const movil = (g) => { g.traverse((o) => { if (o.isMesh && o.name !== 'sombraFalsa') o.castShadow = false; }); return g; };

  /* ---- señales de seguridad: todas en una sola textura (un draw call para toda la nave) ---- */
  const TIPOS = ['casco', 'lentes', 'guantes', 'electrico', 'montacargas', 'precaucion', 'salida', 'extintor'];
  const cvSen = lienzo(1024, 512, (c) => { TIPOS.forEach((t, i) => { const sm = M.senalSeguridad(t); let img = null; sm.traverse((o) => { if (o.isMesh && o.material.map) img = o.material.map.image; }); if (img) c.drawImage(img, (i % 4) * 256, Math.floor(i / 4) * 256, 256, 256); sm.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) { o.material.map.dispose(); o.material.dispose(); } } }); }); });
  const mSenal = new THREE.MeshStandardMaterial({ map: textura(cvSen), roughness: 0.55 }); mSenal.name = 'senales'; mSenal.userData.global = true; mSenal.userData.sinSombra = true;
  function senal(padre, tipo, tam, x, y, z, ry = 0) {
    const i = Math.max(0, TIPOS.indexOf(tipo)), u0 = (i % 4) / 4, v1 = 1 - Math.floor(i / 4) / 2, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const p = plano(g, tam, tam, mSenal, 0, 0, 0.004); p.geometry.attributes.uv.set([u0, v1, u0 + 0.25, v1, u0, v1 - 0.5, u0 + 0.25, v1 - 0.5]); caja(g, tam + 0.012, tam + 0.012, 0.006, m.gris, 0, 0, 0); if (padre) padre.add(g); return g;
  }
  /* ---- equipos de detalle: se ocultan a distancia para ahorrar triángulos ---- */
  const detalles = [];
  const detalle = (obj, centro, dist = 21) => { detalles.push({ obj, centro, dist }); return obj; };

  return { sombraFalsa, movil, luzFija, senal, detalles, detalle, aplanar, CFG, marca, colP, colN, primario, m, liso, luz, mCarton, mHuacal, tarimaCargada, bolardo, torreLuces, pantalla, geoMotorSimple, M, MAT_HORNEADO };
}
