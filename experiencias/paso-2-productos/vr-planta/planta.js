/* =====================================================================
   Recorrido virtual de planta · armado de la escena completa
   Devuelve las estaciones (posición, punto de información, animación),
   las zonas donde se puede caminar y la ruta de la cámara espectadora.
   ===================================================================== */
import * as THREE from 'three';
import { crearComun } from './comun.js';
import { construirNave, NAVE } from './nave.js';
import { estRecepcion, estMaquinado, estLinea } from './est-a.js';
import { estPruebas, estCalidad, estEmbarque } from './est-b.js';
import { hornearGlobales } from './util3d.js';

/* Dónde queda cada área dentro de la nave (metros). punto = donde se para el visitante; mira = hacia dónde voltea;
   info = punto de información; panel = panel de texto con lentes. */
const AREAS = {
  recepcion: { punto: { x: -2.0, z: 12.4 }, mira: { x: -7.2, z: 12.6 }, info: [-4.4, 1.55, 12.9], panel: [-3.7, 1.5, 10.8], fn: estRecepcion },
  maquinado: { punto: { x: 2.0, z: 6.5 }, mira: { x: 7.0, z: 6.6 }, info: [3.75, 1.62, 6.5], panel: [3.6, 1.5, 8.6], fn: estMaquinado },
  linea: { punto: { x: -2.0, z: 0.3 }, mira: { x: -5.2, z: 0.3 }, info: [-4.1, 1.6, 0.8], panel: [-3.5, 1.5, 2.2], fn: estLinea },
  pruebas: { punto: { x: 2.1, z: -6.3 }, mira: { x: 5.3, z: -6.3 }, info: [4.25, 1.6, -6.8], panel: [3.6, 1.5, -4.3], fn: estPruebas },
  calidad: { punto: { x: -2.0, z: -12.0 }, mira: { x: -7.0, z: -12.3 }, info: [-4.6, 1.62, -11.6], panel: [-3.7, 1.5, -10.2], fn: estCalidad },
  embarque: { punto: { x: 1.0, z: -16.5 }, mira: { x: 4.4, z: -21.5 }, info: [2.9, 1.7, -19.2], panel: [1.4, 1.5, -19.0], fn: estEmbarque },
};
/* Rectángulos donde NO se puede parar el visitante: [x1, z1, x2, z2, altura que tapa el puntero] */
const OBSTACULOS = [
  [-11.7, 7.3, -9.9, 19.3, 5.4], [-8.8, 15.4, -5.3, 18.9, 1.5], [-4.95, 15.5, -3.55, 18.95, 0.5], [-5.4, 13.8, -3.3, 15.9, 1.3], [-5.1, 7.85, -3.55, 9.55, 0.95], [-7.8, 8.1, -6.2, 9.5, 0.9], [-9.85, 9.0, -8.45, 15.8, 2.3],
  [6.75, 1.9, 9.95, 9.8, 2.3], [3.8, 3.6, 4.95, 9.35, 1.3], [4.4, 9.55, 6.3, 10.55, 2.1], [5.7, 5.25, 6.7, 6.55, 1.0],
  [-5.65, -5.0, -4.15, 4.65, 1.8], [-7.9, -4.1, -5.65, 4.2, 2.1], [-3.4, -4.55, -3.1, -1.25, 1.1], [-3.4, 1.75, -3.1, 5.05, 1.1], [-5.6, -6.6, -4.2, -5.1, 0.9], [-4.4, 1.5, -3.6, 2.9, 1.2],
  [4.4, -8.3, 6.2, -4.3, 1.8], [6.2, -6.4, 8.95, -3.5, 2.5], [3.5, -8.95, 4.5, -7.9, 1.6], [8.85, -9.1, 9.75, -7.9, 2.0],
  [-9.95, -15.65, -9.45, -8.35, 3.0], [-9.8, -15.75, -6.1, -14.95, 2.7], [-9.8, -8.75, -7.5, -8.3, 3.0], [-9.75, -9.95, -8.7, -8.8, 2.0], [-7.2, -14.0, -5.5, -12.0, 2.0], [-6.2, -10.0, -4.0, -8.95, 1.3],
  [6.2, -21.2, 10.8, -16.4, 1.6], [-11.7, -21.85, -9.9, -15.85, 5.4], [-8.8, -21.0, -5.6, -17.7, 1.6], [1.1, -21.5, 2.7, -20.4, 1.3], [3.8, -21.4, 5.4, -16.5, 1.6],
];

export function construirPlanta(app, CFG) {
  const { scene } = app, C = crearComun(CFG);
  const estaciones = (CFG.estaciones || []).filter((e) => AREAS[e.escena]).map((e, i) => ({ ...e, ...AREAS[e.escena], indice: i }));
  const naveInfo = construirNave(app, C, estaciones);

  // áreas: se construyen todas (aunque alguna no esté en la lista del config, sigue siendo parte de la nave)
  const partes = {}; Object.keys(AREAS).forEach((k) => { const def = estaciones.find((e) => e.escena === k); partes[k] = AREAS[k].fn(app, C, def || null); });
  estaciones.forEach((e) => { e.parte = partes[e.escena]; e.centro = e.parte.centro; e.giro = Math.atan2(-(e.mira.x - e.punto.x), -(e.mira.z - e.punto.z)); });
  C.M.calidad('vr');
  hornearGlobales(scene);       // cartón, madera, huacales, vidrio y señales: una malla por material para toda la nave

  // navegación
  app.nav.zonas(naveInfo.zonas);
  const cajas = new THREE.Group();
  OBSTACULOS.forEach(([x1, z1, x2, z2, h]) => { app.nav.obstaculo({ x1: x1 - 0.22, z1: z1 - 0.22, x2: x2 + 0.22, z2: z2 + 0.22 }); const b = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, h, z2 - z1)); b.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2); cajas.add(b); });
  { // un solo objeto invisible que tapa el puntero (barato de calcular)
    cajas.updateMatrixWorld(true); const gs = cajas.children.map((b) => b.geometry.clone().applyMatrix4(b.matrixWorld).toNonIndexed()); let n = 0; gs.forEach((q) => { n += q.attributes.position.count; });
    const pos = new Float32Array(n * 3); let o = 0; gs.forEach((q) => { pos.set(q.attributes.position.array, o); o += q.attributes.position.array.length; q.dispose(); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.computeBoundingSphere(); geo.computeBoundingBox();
    const tapa = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false })); tapa.name = 'tapaPuntero'; scene.add(tapa); app.nav.bloquear(tapa);
  }

  // luz: se afina la que trae la nave
  const L = naveInfo.luces; if (L) { L.ambiente.intensity = 0.5; L.principal.intensity = 3.1; { const chico = /OculusBrowser|Quest|Android|iPhone|iPad|Mobile/i.test(navigator.userAgent); L.principal.shadow.mapSize.set(chico ? 2048 : 4096, chico ? 2048 : 4096); } L.principal.shadow.radius = 5; L.principal.shadow.bias = -0.0005; }

  const ruta = [
    { pos: [0, 1.7, 20.2], mira: [0, 1.5, 8] }, { pos: [-0.9, 1.75, 15.2], mira: [-6.8, 1.2, 12.4] }, { pos: [-1.9, 1.6, 11.6], mira: [-7.4, 1.4, 13.2] },
    { pos: [1.0, 1.7, 9.6], mira: [5.2, 1.1, 7.4] }, { pos: [2.6, 1.5, 6.6], mira: [6.0, 1.15, 7.6] },
    { pos: [-0.9, 1.7, 3.6], mira: [-5.0, 1.1, 0.4] }, { pos: [-2.6, 1.45, -1.0], mira: [-5.6, 1.15, 0.9] },
    { pos: [1.2, 1.7, -3.2], mira: [5.3, 1.0, -6.2] }, { pos: [3.0, 1.35, -7.4], mira: [5.4, 1.05, -6.1] },
    { pos: [-1.0, 1.7, -9.6], mira: [-7.5, 1.6, -12.3] }, { pos: [-3.4, 1.55, -12.4], mira: [-8.6, 1.7, -12.6] },
    { pos: [0.4, 1.75, -15.4], mira: [4.6, 1.5, -21.5] }, { pos: [2.2, 1.9, -17.6], mira: [5.4, 1.6, -22] },
    { pos: [0, 3.3, -9], mira: [0, 3.0, -22] }, { pos: [0, 3.0, 6], mira: [0, 2.0, -12] },
  ];
  return { C, estaciones, partes, ruta, detalles: C.detalles, nave: naveInfo.nave, NAVE };
}
