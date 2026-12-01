/* =====================================================================
   Recorrido virtual de planta · estaciones 4 a 6
   4) Banco de pruebas   5) Control de calidad   6) Producto terminado y embarque
   ===================================================================== */
import * as THREE from 'three';
import { caja, cil, plano, torno, tuberia, hornear, lienzo, textura, azar, tono, FUENTE } from './util3d.js';

const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), suave = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const ruido = (t) => Math.sin(t * 1.7) * 0.5 + Math.sin(t * 4.3 + 1.3) * 0.3 + Math.sin(t * 9.1 + 0.4) * 0.2;

/* ------------------------------------------------------------------ */
/*  4) Banco de pruebas                                                */
/* ------------------------------------------------------------------ */
export function estPruebas(app, C) {
  const { scene } = app, { m, M, liso, luz, luzFija, senal, aplanar, colP, marca, movil, torreLuces, pantalla } = C, g = new THREE.Group(), gD = new THREE.Group();
  const BX = 5.3, BZ = -6.3, S = 2.4, YS = 0.55, YAX = YS + 0.2 * S, ZM = BZ - 0.85, ZP = BZ + 0.718;
  // patín de acero
  [-0.5, 0.5].forEach((dx) => caja(g, 0.14, 0.36, 3.5, m.planta, BX + dx, 0.27, BZ)); [-1.5, -0.5, 0.5, 1.5].forEach((dz) => caja(g, 0.9, 0.2, 0.12, m.planta, BX, 0.3, BZ + dz));
  caja(g, 1.3, 0.1, 3.5, m.grisOsc, BX, YS - 0.05, BZ, { r: 0.01 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { caja(g, 0.26, 0.09, 0.26, m.aceroOsc, BX + a * 0.5, 0.045, BZ + b * 1.55); cil(g, 0.03, 0.06, m.acero, BX + a * 0.58, 0.11, BZ + b * 1.55, { seg: 6 }); });
  caja(g, 0.86, 0.163, 0.62, m.grisOsc, BX, YS + 0.0815, ZM, { r: 0.01 });
  // equipos a prueba (modelos del kit a mayor escala)
  M.calidad('ligero');
  const motor = M.motorElectrico({ color: colP, marca, interior: false }); motor.scale.setScalar(S); motor.position.set(BX, YS + 0.163, ZM);
  const bomba = M.bombaCentrifuga({ color: colP, marca }); bomba.scale.setScalar(S); bomba.position.set(BX, YS, ZP);
  aplanar(motor); aplanar(bomba);
  const tmp = new THREE.Group(); tmp.add(motor, bomba); tmp.updateMatrixWorld(true);
  const rot = new THREE.Group(); rot.position.set(BX, YAX, 0); rot.updateMatrixWorld(true);
  [[motor, ['eje', 'ventilador']], [bomba, ['eje', 'cople', 'impulsor']]].forEach(([mod, ns]) => ns.forEach((n) => { const p = mod.getObjectByName(n); if (p) rot.attach(p); }));
  { const zc = ZM + 0.268 * S - 0.1; cil(rot, 0.085, 0.13, m.amarillo, 0, 0, zc, { eje: 'z', seg: 20 }); caja(rot, 0.03, 0.176, 0.135, m.negro, 0, 0, zc); caja(rot, 0.176, 0.03, 0.135, m.negro, 0, 0, zc); cil(rot, 0.1, 0.02, m.aceroOsc, 0, 0, zc + 0.075, { eje: 'z', seg: 20 }); }
  const rotH = movil(hornear(rot, { nombre: 'ejeGiratorio' }));
  gD.add(motor, bomba);
  // tuberías: succión, descarga, válvula y tanque
  const mTubo = liso('#9aa6b2', 0.38, 0.75), TX = BX + 2.75, TZ = BZ + 1.95, DX = BX + 0.121 * S, DZ = ZP + 0.04 * S, YD = 2.42;
  tuberia(g, [[BX, YAX, ZP + 0.165 * S], [BX, YAX, TZ], [TX - 0.5, YAX, TZ]], 0.078, mTubo, { codo: 0.22 });
  tuberia(g, [[DX, YS + 0.405 * S, DZ], [DX, YD, DZ], [TX, YD, DZ], [TX, YD, TZ], [TX, 2.0, TZ]], 0.062, mTubo, { codo: 0.2 });
  [[BX, YAX, ZP + 0.165 * S + 0.03, 'z', 0.125], [BX, YAX, TZ - 0.55, 'z', 0.125], [DX, YS + 0.405 * S + 0.03, DZ, 'y', 0.105], [DX + 0.55, YD, DZ, 'x', 0.105], [DX + 1.5, YD, DZ, 'x', 0.105]].forEach(([x, y, z, eje, r]) => cil(g, r, 0.035, m.acero, x, y, z, { eje, seg: 18 }));
  { const v = M.valvulaCompuerta({ color: colP, marca }); v.scale.setScalar(1.45); v.position.set(DX + 1.02, YD - 0.115 * 1.45, DZ); gD.add(aplanar(v)); }
  cil(g, 0.105, 0.34, liso(tono(colP, -0.2), 0.4, 0.2), DX + 1.95, YD, DZ, { eje: 'x', seg: 18 }); caja(g, 0.16, 0.12, 0.05, m.negro, DX + 1.95, YD + 0.15, DZ - 0.05, { r: 0.01 });
  [0.4, 1.4].forEach((dz) => { cil(g, 0.02, YD - 0.1, m.galvanizado, TX, (YD - 0.1) / 2, DZ + dz, { seg: 8 }); });
  // tanque
  cil(g, 0.62, 1.5, m.acero, TX, 1.2, TZ, { seg: 32 }); { const d = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 8, 0, PI * 2, 0, PI / 2), m.acero); d.scale.y = 0.28; d.position.set(TX, 1.95, TZ); g.add(d); const d2 = d.clone(); d2.rotation.x = PI; d2.position.y = 0.45; g.add(d2); }
  [0, 1, 2].forEach((i) => { const a = i * PI * 2 / 3 + 0.5; cil(g, 0.035, 0.5, m.aceroOsc, TX + Math.cos(a) * 0.5, 0.25, TZ + Math.sin(a) * 0.5, { seg: 8 }); }); cil(g, 0.625, 0.22, m.producto, TX, 1.5, TZ, { seg: 32 });
  cil(g, 0.014, 1.0, m.vidrio, TX - 0.66, 1.2, TZ - 0.1, { seg: 8 }); [0.7, 1.7].forEach((y) => caja(g, 0.06, 0.04, 0.04, m.aceroOsc, TX - 0.64, y, TZ - 0.1));
  // manómetros (carátula dibujada + aguja móvil)
  const cvMan = lienzo(128, 128, (c) => { c.fillStyle = '#f4f5f6'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#15171b'; c.lineWidth = 3; for (let i = 0; i <= 20; i++) { const a = PI * 0.75 + i / 20 * PI * 1.5, r0 = i % 5 ? 50 : 44; c.lineWidth = i % 5 ? 2 : 4; c.beginPath(); c.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0); c.lineTo(64 + Math.cos(a) * 57, 64 + Math.sin(a) * 57); c.stroke(); } c.strokeStyle = '#d2281e'; c.lineWidth = 5; c.beginPath(); c.arc(64, 64, 54, PI * 0.75 + PI * 1.5 * 0.82, PI * 0.75 + PI * 1.5); c.stroke(); c.fillStyle = '#15171b'; c.font = `700 15px ${FUENTE}`; c.textAlign = 'center'; c.fillText('bar', 64, 96); });
  const mMan = new THREE.MeshBasicMaterial({ map: textura(cvMan), toneMapped: false, color: '#dcdcdc' }), agujas = [];
  [[DX, 2.02, DZ, 'y'], [BX, YAX + 0.3, ZP + 0.165 * S + 0.42, 'yv']].forEach(([x, y, z, tipo]) => {
    const xc = x - (tipo === 'y' ? 0.2 : 0.14), yc = y + (tipo === 'yv' ? 0.02 : 0);
    if (tipo === 'y') cil(g, 0.014, 0.16, m.acero, x - 0.1, y, z, { eje: 'x', seg: 8 }); else cil(g, 0.014, 0.3, m.acero, x, y - 0.14, z, { seg: 8 });
    cil(g, 0.092, 0.05, m.aceroPulido, tipo === 'y' ? xc + 0.03 : x - 0.03, yc, z, { eje: 'x', seg: 22 });
    const car = new THREE.Mesh(new THREE.CircleGeometry(0.082, 28), mMan); car.position.set((tipo === 'y' ? xc + 0.03 : x - 0.03) - 0.027, yc, z); car.rotation.y = -PI / 2; car.userData.noHornear = true; g.add(car);
    const ag = new THREE.Group(); caja(ag, 0.004, 0.07, 0.008, m.rojo, 0, 0.025, 0); cil(ag, 0.01, 0.006, m.negro, 0, 0, 0, { eje: 'x', seg: 8 }); const agH = movil(hornear(ag, { nombre: 'aguja', sombra: false })); agH.position.set(car.position.x - 0.004, yc, z); scene.add(agH); agujas.push(agH);
  });
  // consola del operador con pantalla
  const cons = new THREE.Group(); cons.position.set(3.95, 0, BZ - 2.05); cons.rotation.y = -PI / 2 + 0.55;
  caja(cons, 0.5, 0.92, 0.38, liso('#d9dde0', 0.45, 0.1), 0, 0.46, 0, { r: 0.015 }); caja(cons, 0.56, 0.08, 0.44, m.grisOsc, 0, 0.04, 0); caja(cons, 0.76, 0.5, 0.07, m.grisOsc, 0, 1.2, -0.02, { rx: -0.35, r: 0.015 });
  const hmi = pantalla(cons, 0.68, 0.425, 384, 240, (c, w, h, t, k) => {
    c.fillStyle = '#06101b'; c.fillRect(0, 0, w, h); c.fillStyle = '#12283f'; c.fillRect(0, 0, w, 34); c.fillStyle = '#e4eefb'; c.font = `700 17px ${FUENTE}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('BANCO DE PRUEBAS 02', 12, 18);
    const corre = k > 0.35; c.fillStyle = corre ? '#1f9d55' : '#b7791f'; c.beginPath(); c.roundRect(w - 146, 7, 136, 21, 10); c.fill(); c.fillStyle = '#fff'; c.font = `700 12px ${FUENTE}`; c.textAlign = 'center'; c.fillText(corre ? 'PRUEBA EN CURSO' : 'EN ESPERA', w - 78, 18);
    const vals = [['RPM', (1780 * k + ruido(t) * 6 * k).toFixed(0)], ['Presión · bar', (6.2 * k + ruido(t + 3) * 0.08 * k).toFixed(1)], ['Caudal · m³/h', (42 * k + ruido(t + 7) * 0.6 * k).toFixed(1)], ['Temp. · °C', (24 + 23 * k + ruido(t * 0.3) * 0.4).toFixed(1)]];
    vals.forEach(([et, v], i) => { const x = 10 + i * 92; c.fillStyle = '#0d1c2e'; c.beginPath(); c.roundRect(x, 44, 86, 58, 8); c.fill(); c.textAlign = 'left'; c.fillStyle = '#7f9bbb'; c.font = `600 11px ${FUENTE}`; c.fillText(et, x + 8, 58); c.fillStyle = '#ffffff'; c.font = `800 25px ${FUENTE}`; c.fillText(v, x + 8, 84); });
    c.fillStyle = '#0d1c2e'; c.beginPath(); c.roundRect(10, 112, w - 20, h - 122, 8); c.fill(); c.strokeStyle = 'rgba(127,155,187,0.25)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(18, 112 + i * 28); c.lineTo(w - 18, 112 + i * 28); c.stroke(); }
    [['#4f9dff', 0, 0.62], ['#39d98a', 5, 0.42]].forEach(([col, des, niv]) => { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 60; i++) { const tx = t - (60 - i) * 0.12, y = h - 22 - (niv * k + ruido(tx + des) * 0.035 * k) * 100; if (i) c.lineTo(18 + i * (w - 36) / 60, y); else c.moveTo(18, y); } c.stroke(); });
  }, 0, 1.215, 0.02, { rx: -0.35 });
  [-0.26, -0.18].forEach((dx, i) => cil(cons, 0.022, 0.02, [m.verde, m.blanco][i], dx, 0.9, 0.2, { eje: 'z', seg: 10 })); cil(cons, 0.036, 0.04, m.rojo, 0.2, 0.9, 0.2, { eje: 'z', seg: 12 });
  g.add(cons); const torre = torreLuces(cons, 0.3, 1.42, -0.12);
  // gabinete del variador al fondo y canalización
  caja(g, 0.9, 1.9, 0.45, liso('#d3d6d4', 0.48, 0.1), 9.3, 1.05, BZ - 2.2, { ry: -PI / 2, r: 0.015 }); caja(g, 0.45, 0.1, 0.9, m.grisOsc, 9.3, 0.05, BZ - 2.2);
  const mPil = luz('#2fdc6a', 0.3); [0, 1, 2].forEach((i) => { const q = cil(g, 0.022, 0.02, i ? mPil : luzFija('#ffb020', 1.2), 9.07, 1.7, BZ - 2.45 + i * 0.12, { eje: 'x', seg: 10 }); q.castShadow = false; });
  tuberia(g, [[BX, YS + 0.163 + 0.36 * S, ZM], [BX, 2.75, ZM], [9.3, 2.75, ZM], [9.3, 2.75, BZ - 2.2], [9.3, 2.0, BZ - 2.2]], 0.022, m.galvanizado, { seg: 6, codo: 0.1 });
  senal(g, 'electrico', 0.3, 9.06, 1.25, BZ - 2.2, -PI / 2);
  C.bolardo(g, 4.35, BZ + 1.85); C.bolardo(g, 4.35, BZ - 1.2);
  scene.add(hornear(g, { nombre: 'bancoPruebas', global: true }));
  { const d = hornear(gD, { nombre: 'bancoEquipos' }); d.add(rotH); scene.add(d); C.detalle(d, new THREE.Vector3(BX, 1, BZ), 23); }

  let ang = 0, kPrev = 0, tt = 0;
  return {
    centro: new THREE.Vector3(BX, 1.1, BZ),
    anim(dt, t, k, ctx) {
      tt += dt; ang += dt * 15 * k; rotH.rotation.z = ang;
      const pres = k * (0.62 + ruido(t * 2) * 0.012); agujas[0].rotation.x = PI * 1.25 + pres * PI * 1.5; agujas[1].rotation.x = PI * 1.25 + (0.16 + 0.12 * k) * PI * 1.5;
      torre.set(0, k > 0.05 && k < 0.7 ? 1 : 0, k >= 0.7 ? 1 : 0.0); mPil.emissiveIntensity = 0.3 + 2 * k;
      if (ctx.cuadroLento && (k > 0.01 || kPrev > 0.01)) hmi.pintar(tt, k);
      if (kPrev < 0.25 && k >= 0.25 && ctx.sonido) ctx.sonar('whoosh', rotH, 0.7); kPrev = k;
    },
  };
}

/* ------------------------------------------------------------------ */
/*  5) Control de calidad                                              */
/* ------------------------------------------------------------------ */
export function estCalidad(app, C, def) {
  const { scene } = app, { m, M, liso, luz, luzFija, aplanar, colP, colN, marca, movil, pantalla } = C, g = new THREE.Group(), gD = new THREE.Group();
  // muros del laboratorio
  const mMuro = liso('#eceff1', 0.6, 0);
  caja(g, 0.1, 3.0, 6.9, mMuro, -9.7, 1.5, -12.0); caja(g, 0.12, 0.12, 6.9, m.planta, -9.69, 0.06, -12.0);
  caja(g, 3.5, 1.0, 0.1, mMuro, -7.95, 0.5, -15.5); caja(g, 3.5, 0.1, 0.1, m.grisOsc, -7.95, 2.65, -15.5); [-9.65, -8.5, -7.35, -6.22].forEach((x) => caja(g, 0.07, 1.7, 0.08, m.grisOsc, x, 1.85, -15.5)); caja(g, 3.4, 1.6, 0.014, m.vidrio, -7.95, 1.8, -15.5);
  caja(g, 2.1, 3.0, 0.1, mMuro, -8.65, 1.5, -8.5);
  // luminarias del laboratorio
  const mLed = luzFija('#f4f8ff', 1.6); [-10.4, -13.4].forEach((z) => { const q = caja(g, 0.32, 0.03, 1.5, mLed, -6.6, 3.28, z); q.castShadow = false; caja(g, 0.38, 0.05, 1.56, m.blanco, -6.6, 3.315, z); [-0.6, 0.6].forEach((dz) => cil(g, 0.006, 4.9, m.aceroOsc, -6.6, 3.33 + 2.45, z + dz, { seg: 5 })); });
  // pantalla mural con tablero de indicadores
  caja(g, 0.07, 1.6, 2.76, m.negro, -9.6, 2.02, -11.35, { r: 0.012 });
  const valor = (def && def.cifra && def.cifra.valor) || '99.7 %';
  const tablero = pantalla(g, 2.62, 1.474, 1024, 576, (c, w, h, t, k) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1424'); gr.addColorStop(1, '#060c17'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#ffffff'; c.font = `800 30px ${FUENTE}`; c.fillText(marca, 36, 46); const wm = c.measureText(marca).width; c.fillStyle = '#8ea4c6'; c.font = `600 24px ${FUENTE}`; c.fillText('·  Control de calidad', 36 + wm + 14, 47);
    c.fillStyle = 'rgba(57,217,138,0.16)'; c.beginPath(); c.roundRect(w - 250, 26, 214, 40, 20); c.fill(); c.fillStyle = Math.sin(t * 4) > 0 ? '#39d98a' : '#1f8f5a'; c.beginPath(); c.arc(w - 226, 46, 7, 0, 7); c.fill(); c.fillStyle = '#c8f5de'; c.font = `700 19px ${FUENTE}`; c.fillText('TURNO 1 · EN VIVO', w - 208, 47);
    const kp = [[valor, 'Aprobado a la primera', '#39d98a'], ['87 %', 'Eficiencia global de la planta', '#4f9dff'], [(1284 + Math.floor(t * 0.4)).toLocaleString('es-MX'), 'Piezas medidas hoy', '#e9c46a']];
    kp.forEach(([v, et, col], i) => { const x = 36 + i * 322, y = 92; c.fillStyle = '#0f1d33'; c.beginPath(); c.roundRect(x, y, 306, 150, 16); c.fill(); c.fillStyle = col; c.fillRect(x, y + 22, 6, 106); c.fillStyle = '#ffffff'; c.font = `800 66px ${FUENTE}`; c.fillText(v, x + 28, y + 62, 262); c.fillStyle = '#8ea4c6'; c.font = `600 21px ${FUENTE}`; c.fillText(et, x + 28, y + 118, 262); });
    // gráfica de control
    const gx = 36, gy = 268, gw = 610, gh = 272; c.fillStyle = '#0f1d33'; c.beginPath(); c.roundRect(gx, gy, gw, gh, 16); c.fill(); c.fillStyle = '#c9d6ea'; c.font = `700 21px ${FUENTE}`; c.fillText('Diámetro de eje · gráfica de control', gx + 22, gy + 32);
    c.setLineDash([8, 7]); c.strokeStyle = 'rgba(255,107,97,0.75)'; c.lineWidth = 2; [gy + 78, gy + gh - 40].forEach((y) => { c.beginPath(); c.moveTo(gx + 22, y); c.lineTo(gx + gw - 22, y); c.stroke(); }); c.setLineDash([]); c.strokeStyle = 'rgba(142,164,198,0.4)'; c.beginPath(); c.moveTo(gx + 22, gy + 155); c.lineTo(gx + gw - 22, gy + 155); c.stroke();
    const n = 26, base = Math.floor(t * 0.8); c.strokeStyle = '#4f9dff'; c.lineWidth = 3; c.beginPath(); const pts = []; for (let i = 0; i < n; i++) { const s = base + i, v = Math.sin(s * 12.9898) * 43758.5453, r = (v - Math.floor(v)) - 0.5, x = gx + 30 + i * (gw - 60) / (n - 1), y = gy + 155 + r * 96; pts.push([x, y]); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); pts.forEach(([x, y], i) => { c.fillStyle = i === n - 1 ? '#ffffff' : '#4f9dff'; c.beginPath(); c.arc(x, y, i === n - 1 ? 7 : 4.5, 0, 7); c.fill(); });
    // barras por línea
    const bx = 668, bw = 320; c.fillStyle = '#0f1d33'; c.beginPath(); c.roundRect(bx, gy, bw, gh, 16); c.fill(); c.fillStyle = '#c9d6ea'; c.font = `700 21px ${FUENTE}`; c.fillText('Cumplimiento por línea', bx + 22, gy + 32);
    [0.96, 0.99, 0.93, 0.98].forEach((v, i) => { const hh = (v - 0.8) / 0.2 * 150 * (0.92 + 0.08 * Math.sin(t * 0.7 + i)), x = bx + 34 + i * 70; c.fillStyle = '#16294a'; c.beginPath(); c.roundRect(x, gy + 62, 44, 160, 8); c.fill(); c.fillStyle = i === 2 ? '#e9c46a' : '#39d98a'; c.beginPath(); c.roundRect(x, gy + 222 - hh, 44, hh, 8); c.fill(); c.fillStyle = '#8ea4c6'; c.font = `700 18px ${FUENTE}`; c.textAlign = 'center'; c.fillText('L' + (i + 1), x + 22, gy + 246); c.textAlign = 'left'; });
  }, -9.555, 2.02, -11.35, { ry: PI / 2, brillo: 0.92 });
  // tablero de control (modelo del kit)
  M.calidad('ligero'); { const tb = M.tableroControl({ marca, acento: colP }); tb.position.set(-9.2, 0, -9.35); tb.rotation.y = PI / 2; gD.add(tb); }
  // máquina de medición por coordenadas
  const CX = -6.35, CZ = -13.0, cmm = new THREE.Group(); cmm.position.set(CX, 0, CZ); cmm.rotation.y = -PI / 2; g.add(cmm);
  caja(cmm, 1.5, 0.62, 1.1, liso('#8a9199', 0.5, 0.2), 0, 0.31, 0, { r: 0.02 }); caja(cmm, 1.52, 0.08, 1.12, m.grisOsc, 0, 0.04, 0); caja(cmm, 1.75, 0.18, 1.34, m.granito, 0, 0.71, 0, { r: 0.012 }); [-1, 1].forEach((s) => caja(cmm, 0.1, 0.04, 1.34, m.aceroPulido, s * 0.78, 0.82, 0));
  { const v = M.valvulaCompuerta({ color: colP, marca }); v.scale.setScalar(1.05); v.position.set(0, 0.8, 0.02); v.rotation.y = 0.5; const pv = new THREE.Group(); pv.position.copy(cmm.position); pv.rotation.copy(cmm.rotation); pv.add(aplanar(v)); gD.add(pv); [-0.2, 0.2].forEach((dx) => caja(cmm, 0.07, 0.05, 0.16, m.aceroOsc, dx, 0.825, 0.22)); }
  const porta = new THREE.Group(); porta.position.copy(cmm.position); porta.rotation.y = -PI / 2; scene.add(porta);
  const parte = (fn) => { const q = new THREE.Group(); fn(q); return movil(hornear(q, { nombre: 'cmm' })); };
  const puente = parte((q) => { [-1, 1].forEach((s) => { caja(q, 0.13, 0.9, 0.22, m.blanco, s * 0.78, 1.29, 0, { r: 0.02 }); caja(q, 0.15, 0.08, 0.3, m.grisOsc, s * 0.78, 0.88, 0); }); caja(q, 1.82, 0.2, 0.24, m.blanco, 0, 1.84, 0, { r: 0.02 }); caja(q, 1.6, 0.03, 0.245, m.producto, 0, 1.84, 0); }); porta.add(puente);
  const carro = parte((q) => { caja(q, 0.28, 0.36, 0.34, m.grisOsc, 0, 1.84, 0.02, { r: 0.02 }); caja(q, 0.2, 0.1, 0.02, m.producto, 0, 1.9, 0.2); }); puente.add(carro);
  const pinola = parte((q) => { caja(q, 0.07, 0.86, 0.07, m.aceroPulido, 0, 0.55, 0.0); cil(q, 0.022, 0.08, m.grisOsc, 0, 0.09, 0, { seg: 10 }); cil(q, 0.005, 0.1, m.acero, 0, 0.0, 0, { seg: 6 }); const r = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), m.rojo); r.position.y = -0.05; q.add(r); }); pinola.position.z = 0.02; carro.add(pinola);
  // mesa de inspección
  { const mesa = M.mesaTrabajo({ ancho: 1.9, fondo: 0.8, alto: 0.9, color: '#c9ced3' }); mesa.position.set(-5.1, 0, -9.45); g.add(mesa);
    torno(g, [[0.055, 0], [0.11, 0], [0.11, 0.045], [0.055, 0.045], [0.055, 0]], m.aceroPulido, -5.55, 0.9, -9.45, 24); torno(g, [[0.04, 0], [0.075, 0], [0.075, 0.035], [0.04, 0.035], [0.04, 0]], m.aceroPulido, -5.3, 0.9, -9.3, 20);
    caja(g, 0.22, 0.03, 0.16, m.granito, -4.85, 0.915, -9.5); cil(g, 0.012, 0.55, m.aceroPulido, -4.9, 1.2, -9.52, { seg: 8 }); caja(g, 0.09, 0.07, 0.05, m.producto, -4.87, 1.18, -9.5); caja(g, 0.14, 0.008, 0.012, m.aceroPulido, -4.78, 1.16, -9.5);
    caja(g, 0.44, 0.3, 0.03, m.negro, -4.4, 1.2, -9.72, { ry: -0.25, r: 0.008 }); caja(g, 0.12, 0.12, 0.1, m.grisOsc, -4.4, 0.98, -9.74); const mMon = luzFija('#8fc2ff', 0.9); { const q = caja(g, 0.4, 0.26, 0.004, mMon, -4.396, 1.2, -9.703, { ry: -0.25 }); q.castShadow = false; }
    caja(g, 0.3, 0.012, 0.03, m.aceroPulido, -5.0, 0.908, -9.2, { ry: 0.3 }); }
  // anaquel de muestras
  { const ax = -7.9, az = -15.2; [0.5, 1.0, 1.5].forEach((y) => caja(g, 1.6, 0.03, 0.36, m.blanco, ax, y, az)); [-0.8, 0.8].forEach((dx) => caja(g, 0.03, 1.6, 0.36, m.gris, ax + dx, 0.8, az));
    const r = azar(44); [0.515, 1.015, 1.515].forEach((y) => { for (let i = 0; i < 5; i++) { const x = ax - 0.62 + i * 0.31, t = Math.floor(r() * 3); if (t === 0) cil(g, 0.06 + r() * 0.03, 0.14 + r() * 0.1, i % 2 ? m.acero : m.producto, x, y + 0.1, az, { seg: 12 }); else if (t === 1) torno(g, [[0.05, 0], [0.1, 0], [0.1, 0.05], [0.05, 0.05], [0.05, 0]], m.aceroPulido, x, y, az, 16); else caja(g, 0.16, 0.12, 0.2, m.fundicion, x, y + 0.06, az, { r: 0.01 }); } }); }
  scene.add(hornear(g, { nombre: 'calidad', global: true }));
  { const d = hornear(gD, { nombre: 'calidadEquipos' }); scene.add(d); C.detalle(d, new THREE.Vector3(-7.5, 1, -11.5), 21); }

  // puntos de palpado: [x (sobre el puente), z (avance del puente), altura de contacto]
  const PTS = [[0.0, 0.02, 1.445], [0.5, 0.3, 0.815], [0.1, 0.07, 1.05], [-0.5, -0.28, 0.815], [-0.1, -0.03, 1.05]], ALTO = 1.62;
  let tt = 0, toque = -1;
  const pos = (i) => PTS[((i % PTS.length) + PTS.length) % PTS.length];
  return {
    centro: new THREE.Vector3(CX, 1.3, CZ),
    anim(dt, t, k, ctx) {
      tt += dt * k; const D = 2.6, i = Math.floor(tt / D), f = (tt / D) % 1, a = pos(i), b = pos(i + 1);
      // 0–0.35 baja y toca · 0.35–0.5 sube · 0.5–1 viaja al siguiente punto
      const viaje = suave((f - 0.5) / 0.5), x = a[0] + (b[0] - a[0]) * viaje, z = a[1] + (b[1] - a[1]) * viaje;
      const baja = f < 0.3 ? suave(f / 0.3) : f < 0.36 ? 1 : f < 0.5 ? 1 - suave((f - 0.36) / 0.14) : 0, y = ALTO - (ALTO - a[2]) * baja;
      puente.position.z = z; carro.position.x = x; pinola.position.y = y + 0.05;
      if (f >= 0.3 && f < 0.36) { if (toque !== i && k > 0.5) { toque = i; ctx.sonar('tic', carro, 1); } }
      if (ctx.cuadroLento && k > 0.01) tablero.pintar(t, k);
    },
  };
}

/* ------------------------------------------------------------------ */
/*  6) Producto terminado y embarque                                   */
/* ------------------------------------------------------------------ */
export function estEmbarque(app, C) {
  const { scene } = app, { m, M, liso, luz, luzFija, senal, colN, marca, movil, sombraFalsa, tarimaCargada, bolardo } = C, g = new THREE.Group(), ZW = -22;
  const W = 3.4, HD = 3.8;
  // cortina metálica (textura de duelas)
  const cvD = lienzo(32, 64, (c, w, h) => { for (let i = 0; i < 2; i++) { const gr = c.createLinearGradient(0, i * 32, 0, i * 32 + 32); gr.addColorStop(0, '#8e949b'); gr.addColorStop(0.25, '#d9dde2'); gr.addColorStop(0.7, '#b9bfc6'); gr.addColorStop(1, '#6f757c'); c.fillStyle = gr; c.fillRect(0, i * 32, w, 32); } });
  const texD = () => textura(cvD, { rep: [1, HD / 0.2] });
  // interior de la caja del tráiler (se ve al abrir la cortina)
  const cvT = lienzo(512, 512, (c, w, h) => {
    c.fillStyle = '#eef2f6'; c.fillRect(0, 0, w, h); const x0 = 150, x1 = 362, y0 = 140, y1 = 356;
    let gr = c.createLinearGradient(0, 0, 0, y0); gr.addColorStop(0, '#f7f9fb'); gr.addColorStop(1, '#c4cad1'); c.fillStyle = gr; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(x1, y0); c.lineTo(x0, y0); c.fill();
    gr = c.createLinearGradient(0, 0, x0, 0); gr.addColorStop(0, '#e9edf1'); gr.addColorStop(1, '#aab1b9'); c.fillStyle = gr; c.beginPath(); c.moveTo(0, 0); c.lineTo(x0, y0); c.lineTo(x0, y1); c.lineTo(0, h); c.fill();
    gr = c.createLinearGradient(w, 0, x1, 0); gr.addColorStop(0, '#e9edf1'); gr.addColorStop(1, '#aab1b9'); c.fillStyle = gr; c.beginPath(); c.moveTo(w, 0); c.lineTo(x1, y0); c.lineTo(x1, y1); c.lineTo(w, h); c.fill();
    gr = c.createLinearGradient(0, h, 0, y1); gr.addColorStop(0, '#a98860'); gr.addColorStop(1, '#6f5a40'); c.fillStyle = gr; c.beginPath(); c.moveTo(0, h); c.lineTo(w, h); c.lineTo(x1, y1); c.lineTo(x0, y1); c.fill();
    c.strokeStyle = 'rgba(90,98,108,0.35)'; c.lineWidth = 2; for (let i = 1; i < 9; i++) { const k = i / 9, e = k * k; c.beginPath(); c.moveTo(x0 * (1 - e) , y0 * (1 - e)); c.lineTo(x0 * (1 - e), h - (h - y1) * (1 - e)); c.stroke(); c.beginPath(); c.moveTo(w - x0 * (1 - e), y0 * (1 - e)); c.lineTo(w - x0 * (1 - e), h - (h - y1) * (1 - e)); c.stroke(); }
    c.strokeStyle = 'rgba(60,45,28,0.35)'; for (let i = 1; i < 8; i++) { const xb = i * w / 8, xt = x0 + i * (x1 - x0) / 8; c.beginPath(); c.moveTo(xb, h); c.lineTo(xt, y1); c.stroke(); }
    c.fillStyle = '#8d949c'; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = '#b08a5a'; c.fillRect(x0 + 14, y1 - 92, 82, 92); c.fillRect(x1 - 104, y1 - 78, 90, 78); c.fillStyle = '#c29a66'; c.fillRect(x0 + 24, y1 - 150, 66, 58); c.strokeStyle = 'rgba(50,32,15,0.5)'; c.lineWidth = 2; c.strokeRect(x0 + 14, y1 - 92, 82, 92); c.strokeRect(x1 - 104, y1 - 78, 90, 78); c.strokeRect(x0 + 24, y1 - 150, 66, 58);
  });
  const mTrailer = new THREE.MeshBasicMaterial({ map: textura(cvT), toneMapped: false, color: '#d8d8d8' });
  const andenes = [];
  [4.6, -4.6].forEach((cx, idx) => {
    [-1, 1].forEach((s) => { caja(g, 0.2, HD + 0.2, 0.22, m.grisOsc, cx + s * (W / 2 + 0.1), (HD + 0.2) / 2, ZW + 0.11); caja(g, 0.26, 0.55, 0.14, m.hule, cx + s * (W / 2 - 0.35), 0.5, ZW + 0.07); bolardo(g, cx + s * (W / 2 + 0.55), ZW + 0.75, 1.05); });
    caja(g, W + 0.7, 0.5, 0.42, m.grisOsc, cx, HD + 0.35, ZW + 0.21, { r: 0.03 }); caja(g, W + 0.72, 0.1, 0.44, m.planta, cx, HD + 0.14, ZW + 0.21);
    caja(g, 2.3, 0.024, 2.3, m.aceroOsc, cx, 0.012, ZW + 1.25); caja(g, 2.3, 0.03, 0.12, m.amarillo, cx, 0.015, ZW + 2.42);
    const mt = new THREE.MeshStandardMaterial({ map: texD(), color: '#c9ced4', roughness: 0.45, metalness: 0.55 }); mt.name = 'cortina' + idx;
    const cort = new THREE.Mesh(new THREE.PlaneGeometry(W, HD).translate(0, -HD / 2, 0), mt); cort.position.set(cx, HD, ZW + 0.1); cort.receiveShadow = true; cort.name = 'cortina';
    const barra = caja(null, W, 0.12, 0.08, m.amarillo, cx, 0.06, ZW + 0.11);
    if (idx === 0) { const p = plano(g, W, HD, mTrailer, cx, HD / 2, ZW + 0.04); p.castShadow = false; scene.add(cort); const bh = movil(hornear(barra, { nombre: 'barraCortina' })); scene.add(bh); andenes.push({ cort, mt, barra: bh }); } else { g.add(cort); cort.userData.noHornear = true; g.add(barra); }
    const mR = idx ? luzFija('#ff3b30', 1.8) : luz('#ff3b30', 0.2), mV = idx ? luzFija('#2fdc6a', 0.15) : luz('#2fdc6a', 0.2); caja(g, 0.16, 0.36, 0.1, m.negro, cx + W / 2 + 0.42, 2.9, ZW + 0.12, { r: 0.015 }); [[mR, 2.98], [mV, 2.82]].forEach(([mm, y]) => { const q = cil(g, 0.05, 0.03, mm, cx + W / 2 + 0.42, y, ZW + 0.18, { eje: 'z', seg: 14 }); q.castShadow = false; }); if (idx === 0) andenes[0].luces = [mR, mV];
  });
  { senal(g, 'salida', 0.5, 0, 3.0, ZW + 0.05); const e = M.extintor(); e.position.set(0.0, 0, ZW + 0.3); g.add(e); senal(g, 'extintor', 0.34, 0, 1.55, ZW + 0.05); }
  // producto terminado en espera
  const tipos = ['huacal', 'cajas', 'huacal2', 'cajas', 'huacal', 'huacal2', 'huacal', '', 'cajas'];
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { const tp = tipos[i * 3 + k]; if (!tp) continue; tarimaCargada(g, 7.0 + i * 1.5, -20.3 + k * 1.5, { tipo: tp, capas: 3 + ((i + k) % 2), ry: ((i * 7 + k * 3) % 5 - 2) * 0.012 }); }
  [-20.25, -17.35].forEach((z) => { const r = M.estanteria({ ancho: 2.7, alto: 5.2, niveles: 3 }); r.position.set(-10.85, 0, z); r.rotation.y = PI / 2; g.add(r); });
  tarimaCargada(g, -8.0, -20.2, { tipo: 'huacal2' }); tarimaCargada(g, -8.0, -18.5, { tipo: 'cajas', capas: 4, ry: 0.04 }); tarimaCargada(g, -6.4, -20.3, { tipo: 'huacal', ry: -0.05 });
  // mesa de etiquetado
  { const mesa = M.mesaTrabajo({ ancho: 1.4, fondo: 0.7, alto: 0.9 }); mesa.position.set(1.9, 0, -20.9); g.add(mesa); caja(g, 0.3, 0.2, 0.26, m.grisOsc, 1.55, 1.0, -20.95, { r: 0.02 }); caja(g, 0.2, 0.004, 0.14, m.blanco, 1.55, 1.07, -20.8); caja(g, 0.4, 0.28, 0.03, m.negro, 2.2, 1.18, -21.05, { r: 0.008 }); caja(g, 0.1, 0.14, 0.08, m.grisOsc, 2.2, 0.97, -21.07); const mMon = luzFija('#8fc2ff', 0.9); const q = caja(g, 0.36, 0.24, 0.004, mMon, 2.2, 1.18, -21.033); q.castShadow = false; }
  scene.add(hornear(g, { nombre: 'embarque', global: true }));

  // patín hidráulico con carga (se mueve hacia el andén)
  const pj = new THREE.Group(); [-0.2, 0.2].forEach((x) => { caja(pj, 0.16, 0.045, 1.15, m.rojo, x, 0.085, 0.6); cil(pj, 0.04, 0.1, m.hule, x, 0.04, 1.05, { eje: 'x', seg: 10 }); });
  caja(pj, 0.52, 0.32, 0.2, m.rojo, 0, 0.24, -0.08, { r: 0.03 }); cil(pj, 0.05, 0.3, m.aceroOsc, 0, 0.45, -0.1, { seg: 10 }); [-0.1, 0.1].forEach((x) => cil(pj, 0.09, 0.07, m.hule, x, 0.09, -0.14, { eje: 'x', seg: 14 }));
  { const h = cil(pj, 0.016, 0.85, m.negro, 0, 0.92, -0.3, { seg: 8 }); h.rotation.x = -0.45; const t = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.016, 8, 18), m.negro); t.position.set(0, 1.36, -0.5); t.rotation.x = PI / 2 - 0.45; pj.add(t); }
  tarimaCargada(pj, 0, 0.62, { tipo: 'huacal2', y: 0.108 });
  const pjH = movil(hornear(pj, { nombre: 'patin' })); sombraFalsa(pjH, 1.6, 2.2, 0, 0.5); pjH.rotation.y = PI; const PZ0 = -17.6; pjH.position.set(4.6, 0, PZ0); scene.add(pjH);

  let abre = 0, tt = 0, antes = 0;
  const poner = () => { const sy = 1 - 0.9 * abre, a = andenes[0]; a.cort.scale.y = sy; a.mt.map.repeat.y = (HD / 0.2) * sy; a.barra.position.y = 0.06 + HD * (1 - sy); a.luces[0].emissiveIntensity = abre > 0.9 ? 0.15 : 2.2; a.luces[1].emissiveIntensity = abre > 0.9 ? 2.4 : 0.15; };
  poner();
  return {
    centro: new THREE.Vector3(4.6, 1.5, -20.5),
    anim(dt, t, k, ctx) {
      const meta = k > 0.3 ? 1 : 0; abre = clamp(abre + Math.sign(meta - abre) * dt * 0.3, 0, 1);
      if (antes < 0.02 && abre >= 0.02 && ctx.sonido) ctx.sonar('whoosh', andenes[0].cort, 0.8); if (antes < 1 && abre >= 1 && ctx.sonido) ctx.sonar('encaje', andenes[0].cort, 0.6); antes = abre; poner();
      if (abre >= 1 && k > 0.3) tt += dt; else if (abre < 1 && tt > 0) tt = Math.max(0, tt - dt * 3);
      const T = 12, f = (tt % T) / T, av = f < 0.4 ? suave(f / 0.4) : f < 0.55 ? 1 : f < 0.95 ? 1 - suave((f - 0.55) / 0.4) : 0; pjH.position.z = PZ0 - av * 2.9;
    },
  };
}
