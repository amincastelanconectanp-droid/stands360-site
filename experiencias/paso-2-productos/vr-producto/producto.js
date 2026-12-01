/* =====================================================================
   Producto por dentro · Producto vivo
   Envuelve un modelo del kit y le da: vista explosionada escalonada con
   líneas guía, rayos X, mecanismo en movimiento (con flujo de partículas),
   resaltado de componentes y registro de los que ya se descubrieron.
   ===================================================================== */
import * as THREE from 'three';
import * as M from '../kit/s360models.js';
import { texPunto } from './escena.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), suave = (k) => k * k * (3 - 2 * k);
const FABRICAS = { motor: 'motorElectrico', bomba: 'bombaCentrifuga', valvula: 'valvulaCompuerta', compresor: 'compresor', rodamiento: 'rodamiento', tablero: 'tableroControl' };
export const MODELOS = Object.keys(FABRICAS);
let TEX_PUNTO = null;

/** Crea el modelo del kit para un id de producto. */
export function fabricar(id, { color, marca }) {
  const f = M[FABRICAS[id]]; if (!f) return null;
  const o = { marca }; if (color) { if (id === 'tablero') o.acento = color; else o.color = color; }
  return f(o);
}

const piezaDe = (o, raiz) => { for (let x = o; x && x !== raiz; x = x.parent) if (x.userData && x.userData.esPieza) return x; return null; };

/* ---------- flujo de partículas dentro del equipo ---------- */
function crearFlujo(tipo, color) {
  const DEF = {
    bomba: { n: 150, tam: 0.02, vel: 0.36, color: 0x6fd0ff },
    valvula: { n: 130, tam: 0.016, vel: 0.42, color: 0x6fd0ff },
    motor: { n: 70, tam: 0.014, vel: 0.5, color: 0xdfe9ff },
  }[tipo];
  if (!DEF) return null;
  if (!TEX_PUNTO) TEX_PUNTO = texPunto();
  const n = DEF.n, pos = new Float32Array(n * 3), colr = new Float32Array(n * 3), sem = [];
  for (let i = 0; i < n; i++) sem.push({ u: Math.random(), a: Math.random() * TAU, r: Math.sqrt(Math.random()), v: 0.8 + Math.random() * 0.4 });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), 1.2);
  const mat = new THREE.PointsMaterial({ size: DEF.tam, map: TEX_PUNTO, color: color || DEF.color, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false });
  const pts = new THREE.Points(geo, mat); pts.name = 'flujo'; pts.raycast = () => {}; pts.visible = false; pts.renderOrder = 12; pts.frustumCulled = false;
  const p = new THREE.Vector3();
  function punto(s, u, extra) {      // devuelve brillo 0–1 y deja la posición en p
    if (tipo === 'bomba') {
      if (u < 0.3) { const k = u / 0.3, rr = 0.03 * s.r; p.set(Math.cos(s.a) * rr, 0.2 + Math.sin(s.a) * rr, 0.5 - 0.455 * k); return Math.min(1, k * 5); }
      if (u < 0.74) { const k = (u - 0.3) / 0.44, th = -TAU * 1.5 + k * TAU * 1.5 + s.a * 0.12, R = 0.012 + 0.108 * Math.pow(k, 0.85) + (s.r - 0.5) * 0.012; p.set(Math.cos(th) * R, 0.2 + Math.sin(th) * R, 0.04 + (s.r - 0.5) * 0.014); return 1; }
      const k = (u - 0.74) / 0.26, rr = 0.02 * s.r; p.set(0.121 + Math.cos(s.a) * rr, 0.2 + 0.36 * k, 0.04 + Math.sin(s.a) * rr); return 1 - Math.pow(k, 3);
    }
    if (tipo === 'valvula') {
      const rr = 0.034 * s.r, oy = Math.sin(s.a) * rr, x = -0.36 + 0.72 * u; p.set(x, 0.1 + oy, Math.cos(s.a) * rr);
      let b = Math.min(1, u * 8, (1 - u) * 6);
      const pasa = oy / 0.034 < -1 + 2.1 * extra;            // la compuerta abre de abajo hacia arriba
      if (!pasa && x > -0.03) b = 0; else if (!pasa && x > -0.07) b *= (-0.03 - x) / 0.04;
      return b;
    }
    // motor: aire de enfriamiento sobre las aletas
    const ang = -0.9 + (s.a / TAU) * (Math.PI + 1.8), R = 0.142 + s.r * 0.012, z = -0.27 + 0.56 * u; p.set(Math.cos(ang) * R, 0.132 + Math.sin(ang) * R, z); return Math.sin(Math.PI * u) * 0.55;
  }
  return {
    objeto: pts, tamBase: DEF.tam,
    actualizar(dt, intensidad, extra) {
      pts.visible = intensidad > 0.01; if (!pts.visible) return;
      for (let i = 0; i < n; i++) { const s = sem[i]; s.u += dt * DEF.vel * s.v * (tipo === 'valvula' ? 0.35 + 0.65 * extra : 1); if (s.u >= 1) { s.u -= 1; s.a = Math.random() * TAU; s.r = Math.sqrt(Math.random()); } const b = punto(s, s.u, extra) * intensidad; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; colr[i * 3] = colr[i * 3 + 1] = colr[i * 3 + 2] = b; }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    },
  };
}

/* ---------- producto vivo ---------- */
export function crearProducto(id, def, CFG) {
  const primario = new THREE.Color(CFG.marca.colores.primario);
  const modelo = fabricar(id, { color: def.color || CFG.marca.colorProducto, marca: CFG.marca.nombre });
  if (!modelo) return null;
  modelo.updateMatrixWorld(true);
  const base = modelo.userData.producto || {};
  const apertura = def.apertura == null ? 0.65 : def.apertura, setX = new Set(def.rayosX || []);

  /* Piezas: datos de ficha + materiales propios (para resaltar o volver translúcida una sola pieza) */
  const piezas = [], porNombre = new Map();
  M.piezas(modelo).forEach((obj) => {
    const extra = (def.componentes && def.componentes[obj.name]) || {}, info = obj.userData.info || {};
    const mats = [], mallas = [];
    obj.traverse((o) => { if (!o.isMesh || piezaDe(o, modelo) !== obj) return; o.castShadow = true; o.receiveShadow = true; const m = o.material.clone(); m.userData.o = { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, emissive: m.emissive ? m.emissive.clone() : null, emissiveIntensity: m.emissiveIntensity }; o.material = m; mats.push(m); mallas.push(o); });
    const caja = new THREE.Box3().setFromObject(obj), directa = obj.parent === modelo;
    const p = { clave: obj.name, obj, mats, mallas, caja, directa, centro: caja.getCenter(new THREE.Vector3()), explode: obj.userData.explode.clone(), xray: setX.has(obj.name), retraso: 0, k: 0, brillo: 0, descubierta: false,
      info: { nombre: extra.nombre || info.nombre || obj.name, descripcion: extra.descripcion || info.descripcion || '', beneficio: extra.beneficio || '' } };
    piezas.push(p); porNombre.set(obj.name, p);
  });
  // Orden de salida: primero lo de afuera (lo que más se aleja), al final lo de adentro
  const conMov = piezas.filter((p) => p.explode.lengthSq() > 1e-8).sort((a, b) => b.explode.length() - a.explode.length());
  conMov.forEach((p, i) => { p.retraso = conMov.length > 1 ? i / (conMov.length - 1) : 0; });

  /* Cajas: armado y abierto (espacio del modelo), para encuadrar la cámara y centrar el giro */
  const caja0 = new THREE.Box3(), caja1 = new THREE.Box3(), tmpB = new THREE.Box3(), tmpV = new THREE.Vector3();
  piezas.forEach((p) => { if (!p.directa) return; caja0.union(p.caja); tmpB.copy(p.caja).translate(tmpV.copy(p.explode).multiplyScalar(apertura)); caja1.union(tmpB); });
  caja1.union(caja0);
  const cx = (caja0.min.x + caja0.max.x) / 2, cz = (caja0.min.z + caja0.max.z) / 2;
  modelo.position.set(-cx, -caja0.min.y, -cz);                  // el eje de giro pasa por el centro del equipo
  const medidas = (b) => { const rx = Math.max(Math.abs(b.min.x - cx), Math.abs(b.max.x - cx)), rz = Math.max(Math.abs(b.min.z - cz), Math.abs(b.max.z - cz)); return { radioXZ: Math.hypot(rx, rz), alto: b.max.y - caja0.min.y, bajo: b.min.y - caja0.min.y }; };
  const m0 = medidas(caja0), m1 = medidas(caja1), tam = caja0.getSize(new THREE.Vector3());

  /* Líneas guía de la vista explosionada (un solo dibujo) */
  const conLinea = conMov.filter((p) => p.directa), lp = new Float32Array(conLinea.length * 6);
  const lGeo = new THREE.BufferGeometry(); lGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
  const lineas = new THREE.LineSegments(lGeo, new THREE.LineBasicMaterial({ color: primario.clone().lerp(new THREE.Color(0xffffff), 0.45), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  lineas.name = 'lineasGuia'; lineas.raycast = () => {}; lineas.visible = false; lineas.frustumCulled = false; modelo.add(lineas);

  const flujo = crearFlujo(id, null); if (flujo) modelo.add(flujo.objeto);
  const giran = ((modelo.userData.rotacion && modelo.userData.rotacion.piezas) || []).map((n) => modelo.getObjectByName(n)).filter(Boolean);
  const lentas = id === 'rodamiento' ? ['bolas', 'jaula'].map((n) => modelo.getObjectByName(n)).filter(Boolean) : [];
  const relacion = id === 'compresor' ? { poleaMotor: 3.4 } : {};

  const st = { kExp: 0, metaExp: 0, kX: 0, xray: false, kF: 0, funcionando: false, fase: 0, sel: null, sobre: null, pista: 0, tiempo: 0, escala: 1 };
  const emis = new THREE.Color();

  function aplicarExplosion() {
    const S = 0.55, kk = st.kExp * (1 + S);
    for (const p of piezas) { p.k = suave(clamp(kk - p.retraso * S, 0, 1)); const h = p.obj.userData.home, e = p.explode, f = p.k * apertura; p.obj.position.set(h.x + e.x * f, h.y + e.y * f, h.z + e.z * f); }
    const vis = st.kExp > 0.01; lineas.visible = vis; if (!vis) return;
    conLinea.forEach((p, i) => { const f = p.k * apertura, c = p.centro, e = p.explode; lp[i * 6] = c.x; lp[i * 6 + 1] = c.y; lp[i * 6 + 2] = c.z; lp[i * 6 + 3] = c.x + e.x * f; lp[i * 6 + 4] = c.y + e.y * f; lp[i * 6 + 5] = c.z + e.z * f; });
    lGeo.attributes.position.needsUpdate = true; lineas.material.opacity = 0.5 * Math.min(1, st.kExp * 1.6);
  }
  function aplicarMateriales() {
    const pulso = 0.5 + 0.5 * Math.sin(st.tiempo * 5.2);
    for (const p of piezas) {
      const objetivo = p === st.sel ? 0.42 + 0.3 * pulso : p === st.sobre ? 0.22 : (st.pista > 0 && !p.descubierta ? 0.3 * pulso * Math.min(1, st.pista) : 0);
      const cambia = Math.abs(objetivo - p.brillo) > 0.002; if (cambia) p.brillo += (objetivo - p.brillo) * 0.25;
      const op = p.xray ? 1 - st.kX * 0.8 : 1, tr = p.xray && st.kX > 0.01 && p !== st.sel;
      for (const m of p.mats) {
        const o = m.userData.o;
        if (m.emissive) { if (p.brillo > 0.004) { emis.copy(primario).multiplyScalar(p.brillo).add(o.emissive); m.emissive.copy(emis); m.emissiveIntensity = 1; } else { m.emissive.copy(o.emissive); m.emissiveIntensity = o.emissiveIntensity; } }
        const quiereTr = o.transparent || tr; if (m.transparent !== quiereTr) { m.transparent = quiereTr; m.needsUpdate = true; }
        m.opacity = tr ? o.opacity * op : o.opacity; m.depthWrite = tr ? false : o.depthWrite;
      }
      const sinSombra = tr && st.kX > 0.5; p.mallas.forEach((me) => { me.castShadow = !sinSombra; me.renderOrder = tr ? 8 : 0; });
    }
  }

  const api = {
    id, def, modelo, piezas, base, tam, flujo,
    nombre: def.nombre || base.nombre || id, resumen: def.resumen || base.descripcion || '',
    especificaciones: def.especificaciones || base.datos || [],
    total: piezas.length, estado: st,
    get descubiertas() { return piezas.filter((p) => p.descubierta).length; },
    get completo() { return piezas.every((p) => p.descubierta); },
    pieza: (n) => porNombre.get(n) || null,
    piezaDe: (o) => { const x = piezaDe(o, modelo); return x ? porNombre.get(x.name) : null; },
    /** Medidas para encuadrar (m, sin escala): radio horizontal, alto y centro vertical, según qué tan abierto está. */
    encuadre() { const k = suave(st.kExp), r = m0.radioXZ + (m1.radioXZ - m0.radioXZ) * k, alto = m0.alto + (m1.alto - m0.alto) * k, bajo = m1.bajo * k; return { radioXZ: r, alto, bajo, centroY: (alto + bajo) / 2, medioAlto: (alto - bajo) / 2 }; },
    huella: { ancho: tam.x, fondo: tam.z, alto: tam.y, radio: m0.radioXZ },
    /** Centro de una pieza en coordenadas del mundo (posición actual). */
    centroMundo(p, v = new THREE.Vector3()) { const f = p.k * apertura; v.copy(p.centro); if (p.directa) v.addScaledVector(p.explode, f); return modelo.localToWorld(v); },
    explotar(b) { st.metaExp = b ? 1 : 0; },
    get explotado() { return st.metaExp > 0.5; },
    rayosX(b) { st.xray = !!b; },
    funcionar(b) { st.funcionando = !!b; },
    seleccionar(p) { st.sel = p || null; },
    sobre(p) { st.sobre = p || null; },
    descubrir(p) { if (!p || p.descubierta) return false; p.descubierta = true; return true; },
    pista(seg = 2.6) { st.pista = seg; },
    /** Piezas que no deben tapar el puntero mientras están translúcidas. */
    esFantasma: (p) => p.xray && st.kX > 0.5 && p !== st.sel,
    escala(s) { st.escala = s; if (flujo) flujo.objeto.material.size = flujo.tamBase * s; },
    /** Deja el producto como nuevo (armado, sin efectos, nada descubierto). */
    restablecer(olvidar = true) {
      Object.assign(st, { kExp: 0, metaExp: 0, kX: 0, xray: false, kF: 0, funcionando: false, fase: 0, sel: null, sobre: null, pista: 0 });
      if (olvidar) piezas.forEach((p) => { p.descubierta = false; });
      piezas.forEach((p) => { p.brillo = 0; }); giran.concat(lentas).forEach((o) => { o.rotation.z = 0; });
      if (modelo.userData.abrir) modelo.userData.abrir(0); if (modelo.userData.abrirPuerta) modelo.userData.abrirPuerta(0);
      aplicarExplosion(); aplicarMateriales(); if (flujo) flujo.actualizar(0, 0, 0);
    },
    /** Avanza animaciones. Devuelve true si algo se movió (para refrescar sombras con lentes). */
    actualizar(dt) {
      st.tiempo += dt; let movio = false;
      if (st.kExp !== st.metaExp) { const d = dt / 1.5; st.kExp = st.metaExp > st.kExp ? Math.min(st.metaExp, st.kExp + d) : Math.max(st.metaExp, st.kExp - d); movio = true; }
      const mx = st.xray ? 1 : 0; if (st.kX !== mx) { st.kX = clamp(st.kX + Math.sign(mx - st.kX) * dt / 0.45, 0, 1); }
      const mf = st.funcionando ? 1 : 0; if (st.kF !== mf) st.kF = clamp(st.kF + Math.sign(mf - st.kF) * dt / (mf ? 1.2 : 0.9), 0, 1);
      if (st.pista > 0) st.pista = Math.max(0, st.pista - dt);
      if (st.kF > 0) {
        movio = true; const w = st.kF * (id === 'compresor' ? 4.2 : 7.5);
        giran.forEach((o) => { o.rotation.z += dt * w * (relacion[o.name] || 1); }); lentas.forEach((o) => { o.rotation.z += dt * w * 0.4; });
        st.fase += dt * st.kF;
        if (modelo.userData.abrir) modelo.userData.abrir(0.5 - 0.5 * Math.cos(st.fase * 0.9));
        if (modelo.userData.abrirPuerta) modelo.userData.abrirPuerta(0.5 - 0.5 * Math.cos(st.fase * 0.7));
      } else if (st.fase !== 0) {       // al apagar, la válvula cierra y la puerta regresa con suavidad
        const a = modelo.userData.abrir ? modelo.userData.apertura || 0 : modelo.userData.abrirPuerta ? modelo.userData.puertaAbierta || 0 : 0;
        if (a > 0.001) { const n = Math.max(0, a - dt * 0.9); if (modelo.userData.abrir) modelo.userData.abrir(n); else modelo.userData.abrirPuerta(n); movio = true; } else st.fase = 0;
      }
      aplicarExplosion(); aplicarMateriales();
      if (flujo) flujo.actualizar(dt, st.kF * (1 - clamp(st.kExp * 4, 0, 1)), modelo.userData.apertura || 0);
      return movio;
    },
  };
  api.restablecer(true);
  return api;
}

/** Copia ligera para los pedestales laterales: una malla por material. */
export function crearVitrina(id, def, CFG) {
  M.calidad('ligero');
  const m = fabricar(id, { color: def.color || CFG.marca.colorProducto, marca: CFG.marca.nombre });
  M.calidad('vr');
  if (!m) return null;
  m.updateMatrixWorld(true); const caja = new THREE.Box3().setFromObject(m), tam = caja.getSize(new THREE.Vector3()), c = caja.getCenter(new THREE.Vector3());
  const f = M.fusionar(m); f.position.set(-c.x, -caja.min.y, -c.z); f.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  const g = new THREE.Group(); g.name = 'vitrina-' + id; g.add(f); g.userData.vitrinaDe = id;
  const escala = Math.min(0.72 / Math.max(tam.x, tam.z), 0.9 / tam.y);
  return { grupo: g, escala, tam };
}
