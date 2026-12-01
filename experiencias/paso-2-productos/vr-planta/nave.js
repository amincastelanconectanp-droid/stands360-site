/* =====================================================================
   Recorrido virtual de planta · la nave: piso epóxico, señalización de
   piso, estructura, grúa viajera, tuberías, letreros colgantes y marca.
   ===================================================================== */
import * as THREE from 'three';
import * as M from '../kit/s360models.js';
import { caja, cil, plano, hornear, lienzo, textura, manchas, azar, tono, FUENTE, MAT_MARCAS } from './util3d.js';

const PI = Math.PI;
export const NAVE = { ancho: 24, largo: 44, alto: 8.5 };

export function construirNave(app, C, estaciones) {
  const { scene } = app, { m, liso, marca, colN } = C, hx = NAVE.ancho / 2, hz = NAVE.largo / 2, H = NAVE.alto;
  const nave = M.naveIndustrial({ ancho: NAVE.ancho, largo: NAVE.largo, alto: H, claro: 5.5 });
  scene.add(nave);

  /* ---- piso epóxico pulido ---- */
  const cvPiso = lienzo(1024, 1024, (c, w, h) => {
    c.fillStyle = '#878e94'; c.fillRect(0, 0, w, h); manchas(c, w, h, { n: 320, seed: 3, claro: 0.08, oscuro: 0.09, rMin: 30, rMax: 220 });
    const r = azar(5); for (let i = 0; i < 2600; i++) { const v = r() < 0.5 ? 30 : 235; c.fillStyle = `rgba(${v},${v},${v},${0.03 + r() * 0.05})`; c.beginPath(); c.arc(r() * w, r() * h, 0.5 + r() * 1.6, 0, 7); c.fill(); }
    for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(30,32,36,${0.03 + r() * 0.05})`; c.lineWidth = 1 + r() * 2; const x = r() * w, y = r() * h, a = r() * 7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * 80, y + Math.sin(a) * 40, x + Math.cos(a) * 190, y + Math.sin(a) * 150); c.stroke(); }
    c.strokeStyle = 'rgba(50,54,60,0.5)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h);
  });
  const cvRug = lienzo(512, 512, (c, w, h) => { c.fillStyle = 'rgb(58,58,58)'; c.fillRect(0, 0, w, h); manchas(c, w, h, { n: 220, seed: 8, claro: 0.2, oscuro: 0.14, rMin: 20, rMax: 130 }); });
  const rep = [NAVE.ancho / 4, NAVE.largo / 4];
  const mPiso = new THREE.MeshStandardMaterial({ map: textura(cvPiso, { rep, aniso: 16 }), roughnessMap: textura(cvRug, { rep: [rep[0] * 0.7, rep[1] * 0.7], srgb: false }), roughness: 1, metalness: 0, envMapIntensity: 1.35 });
  const piso = nave.getObjectByName('piso'); if (piso) piso.material = mPiso;
  const fr = nave.getObjectByName('franjas'); if (fr) fr.visible = false;
  if (colN.toLowerCase() !== '#27406b') { const mc = M.mat.pintura(colN); ['columnas', 'trabes'].forEach((n) => { const o = nave.getObjectByName(n); if (o) o.material = mc; }); }

  /* ---- señalización pintada en el piso ---- */
  const marcas = new THREE.Group(), gPlano = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
  const pinta = (x1, z1, x2, z2, mat, y = 0.004) => { const q = new THREE.Mesh(gPlano, mat); q.scale.set(Math.abs(x2 - x1), 1, Math.abs(z2 - z1)); q.position.set((x1 + x2) / 2, y, (z1 + z2) / 2); marcas.add(q); return q; };
  const mVerde = liso('#3b8f73', 0.42, 0), mAm = liso('#efb810', 0.5, 0), mBl = liso('#e8eaec', 0.5, 0), mGrisClaro = liso('#9aa3aa', 0.3, 0);
  const marco = (x1, z1, x2, z2, mat = mAm, t = 0.09) => { pinta(x1, z1, x2, z1 + t, mat, 0.006); pinta(x1, z2 - t, x2, z2, mat, 0.006); pinta(x1, z1, x1 + t, z2, mat, 0.006); pinta(x2 - t, z1, x2, z2, mat, 0.006); };
  pinta(-1.3, -20.4, 1.3, 20.6, mVerde);                                         // pasillo peatonal
  [-1.3, 1.3].forEach((x) => pinta(x - 0.06, -20.4, x + 0.06, 20.6, mAm, 0.006));
  for (let z = -19.6; z <= 20; z += 4.4) { pinta(-0.09, z - 0.75, 0.09, z + 0.75, mBl, 0.006); }           // eje punteado
  // cruces peatonales hacia cada estación (cebra)
  estaciones.forEach((e) => { const s = Math.sign(e.punto.x) || 1; for (let i = 0; i < 4; i++) pinta(s * 1.45, e.punto.z - 0.78 + i * 0.44, s * (Math.abs(e.punto.x) + 0.75), e.punto.z - 0.78 + i * 0.44 + 0.2, mBl, 0.006); });
  // zonas de trabajo delimitadas
  marco(-10.2, 7.4, -3.0, 19.6); marco(3.0, 1.6, 10.6, 10.6); marco(-8.2, -5.6, -3.0, 5.2); marco(3.0, -10.2, 9.8, -2.6);
  pinta(-9.6, -15.4, -3.1, -8.6, mGrisClaro, 0.005); marco(-9.6, -15.4, -3.1, -8.6, mBl, 0.07);                   // piso claro del laboratorio
  // posiciones de tarima
  [[-7.9, 16.2], [-6.2, 16.2], [-7.9, 18.0], [-6.2, 18.0]].forEach(([x, z]) => marco(x - 0.72, z - 0.62, x + 0.72, z + 0.62, mAm, 0.05));
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) marco(7.0 + i * 1.5 - 0.7, -20.3 + k * 1.5 - 0.62, 7.0 + i * 1.5 + 0.7, -20.3 + k * 1.5 + 0.62, mAm, 0.05);
  // franja amarilla y negra frente a los andenes
  [-4.6, 4.6].forEach((cx) => { for (let i = 0; i < 12; i++) pinta(cx - 1.8 + i * 0.3, -19.15, cx - 1.8 + i * 0.3 + 0.15, -18.95, i % 2 ? mAm : liso('#1b1d21', 0.6, 0), 0.006); pinta(cx - 1.8, -19.2, cx + 1.8, -19.15, mAm, 0.006); });
  const marcasH = hornear(marcas, { material: MAT_MARCAS, sombra: false, nombre: 'senalizacionPiso' }); scene.add(marcasH);

  /* ---- estructura: grúa viajera, tuberías, franja de color ---- */
  const est = new THREE.Group();
  const lam = nave.getObjectByName('lamparas');
  ['columnas', 'trabes', 'largueros', 'lamparas'].forEach((n) => { const o = nave.getObjectByName(n); if (o) est.add(o); });      // se unen a la estructura horneada
  [-1, 1].forEach((s) => {
    caja(est, 0.28, 0.5, NAVE.largo - 0.8, m.planta, s * (hx - 0.55), 6.15, 0);                          // trabe carril
    for (let z = -hz + 0.25; z <= hz; z += (NAVE.largo - 0.5) / 8) caja(est, 0.5, 0.28, 0.3, m.planta, s * (hx - 0.42), 5.78, z);   // ménsulas
    caja(est, 0.02, 0.22, NAVE.largo - 0.1, m.planta, s * (hx - 0.012), 1.42, 0);                         // franja de color en muro
    [[4.75, 0.055, '#2f6fb5'], [4.98, 0.045, '#3c9a5f'], [5.22, 0.07, '#b9bec4']].forEach(([y, r, col]) => cil(est, r, NAVE.largo - 1.2, liso(col, 0.4, col === '#b9bec4' ? 0.8 : 0.1), s * (hx - 0.3 - (y - 4.75) * 0.25), y, 0, { eje: 'z', seg: 10 }));
    for (let z = -hz + 2; z <= hz; z += 5.5) caja(est, 0.36, 0.62, 0.05, m.galvanizado, s * (hx - 0.24), 4.98, z);
    caja(est, 0.35, 0.07, NAVE.largo - 1.2, m.galvanizado, s * (hx - 0.3), 4.3, 0);                       // charola de cables
  });
  [-1, 1].forEach((s) => caja(est, NAVE.ancho - 0.1, 0.22, 0.02, m.planta, 0, 1.42, s * (hz - 0.012)));
  // puente de la grúa
  const zg = -2.4;
  [-0.45, 0.45].forEach((dz) => caja(est, NAVE.ancho - 1.4, 0.62, 0.3, m.amarillo, 0, 6.72, zg + dz));
  [-1, 1].forEach((s) => { caja(est, 0.5, 0.42, 1.8, m.amarillo, s * (hx - 0.55), 6.62, zg); [-0.65, 0.65].forEach((dz) => cil(est, 0.14, 0.2, m.aceroOsc, s * (hx - 0.55), 6.47, zg + dz, { eje: 'x', seg: 14 })); });
  caja(est, 1.1, 0.42, 1.3, m.grisOsc, 3.4, 7.2, zg, { r: 0.04 }); cil(est, 0.2, 0.7, m.aceroOsc, 3.4, 6.82, zg, { eje: 'x', seg: 16 }); caja(est, 0.5, 0.3, 0.4, m.amarillo, 3.9, 7.5, zg);
  [-0.08, 0.08].forEach((dx) => cil(est, 0.012, 1.75, m.aceroOsc, 3.4 + dx, 5.75, zg, { seg: 6 }));
  caja(est, 0.3, 0.34, 0.16, m.amarillo, 3.4, 4.74, zg, { r: 0.03 }); { const gh = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 16, PI * 1.45), m.aceroOsc); gh.position.set(3.4, 4.44, zg); gh.rotation.z = -PI * 0.25; est.add(gh); }
  // muro de fondo: marcos de los andenes
  const estH = hornear(est, { nombre: 'estructura' }); scene.add(estH);

  /* ---- letreros colgantes de estación (un solo atlas) ---- */
  const N = estaciones.length, CW = 1024, CH = 256, cols = 2, filas = Math.ceil(N / cols);
  const cvL = lienzo(CW * cols, CH * filas, (c) => {
    estaciones.forEach((e, i) => { const x0 = (i % cols) * CW, y0 = Math.floor(i / cols) * CH;
      c.fillStyle = '#10151f'; c.fillRect(x0, y0, CW, CH); c.fillStyle = colN; c.fillRect(x0, y0, 250, CH); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(x0 + 250, y0, 4, CH);
      c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `800 150px ${FUENTE}`; c.fillText(String(i + 1).padStart(2, '0'), x0 + 125, y0 + CH / 2 + 8);
      c.textAlign = 'left'; c.fillStyle = '#8fa3c8'; c.font = `700 34px ${FUENTE}`; c.fillText('ESTACIÓN', x0 + 292, y0 + 72);
      c.fillStyle = '#f2f5fa'; let f = 78; const txt = e.corto || e.nombre; do { c.font = `800 ${f}px ${FUENTE}`; f -= 4; } while (c.measureText(txt).width > CW - 330 && f > 36); c.fillText(txt, x0 + 290, y0 + 154);
    });
  });
  const mLetrero = new THREE.MeshStandardMaterial({ map: textura(cvL), roughness: 0.55, emissive: '#ffffff', emissiveMap: textura(cvL), emissiveIntensity: 0.22 }); mLetrero.name = 'letreros'; mLetrero.userData.sinSombra = true;
  const let3 = new THREE.Group();
  estaciones.forEach((e, i) => { const s = Math.sign(e.punto.x) || 1, x = e.letrero ? e.letrero[0] : s * 3.3, z = e.letrero ? e.letrero[1] : e.punto.z - 1.6, y = 3.75, w = 2.7, h = w * CH / CW;
    const u0 = (i % cols) / cols, u1 = u0 + 1 / cols, v1 = 1 - Math.floor(i / cols) / filas, v0 = v1 - 1 / filas;
    [0, PI].forEach((ry) => { const p = plano(let3, w, h, mLetrero, x, y, z + (ry ? -0.032 : 0.032), { ry }); p.geometry.attributes.uv.set([u0, v1, u1, v1, u0, v0, u1, v0]); });
    caja(let3, w + 0.08, h + 0.08, 0.05, m.negro, x, y, z); [-1, 1].forEach((k) => cil(let3, 0.008, H - y - h / 2 - 0.3, m.aceroOsc, x + k * (w / 2 - 0.2), (H - 0.3 + y + h / 2) / 2, z, { seg: 5 }));
  });
  /* ---- marca en el muro del fondo ---- */
  const cvM = lienzo(1536, 320, (c, w, h) => { c.fillStyle = colN; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(0, h - 14, w, 14); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; let f = 190; const t = marca.toUpperCase(); if ('letterSpacing' in c) c.letterSpacing = '14px'; do { c.font = `800 ${f}px ${FUENTE}`; f -= 6; } while (c.measureText(t).width > w - 160 && f > 60); c.fillText(t, w / 2, h / 2 + 4); });
  const mMarca = new THREE.MeshStandardMaterial({ map: textura(cvM), roughness: 0.5, emissive: '#ffffff', emissiveMap: textura(cvM), emissiveIntensity: 0.3 }); mMarca.name = 'marcaMuro'; mMarca.userData.sinSombra = true;
  plano(let3, 8.4, 1.75, mMarca, 0, 6.35, -hz + 0.07); caja(let3, 8.6, 1.95, 0.06, m.negro, 0, 6.35, -hz + 0.035);
  plano(let3, 5.6, 1.17, mMarca, 0, 5.9, hz - 0.07, { ry: PI }); caja(let3, 5.75, 1.3, 0.06, m.negro, 0, 5.9, hz - 0.035);
  scene.add(hornear(let3, { nombre: 'letreros', sombra: false }));

  /* ---- reflejo suave de las lámparas en el piso (da lectura de piso pulido) ---- */
  const cvG = lienzo(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,248,232,0.9)'); g.addColorStop(0.25, 'rgba(255,246,228,0.35)'); g.addColorStop(1, 'rgba(255,246,228,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  if (lam && lam.isInstancedMesh) {
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: textura(cvG), transparent: true, opacity: 0.20, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), lam.count), mx = new THREE.Matrix4(), p = new THREE.Vector3(), o = new THREE.Object3D();
    for (let i = 0; i < lam.count; i++) { lam.getMatrixAt(i, mx); p.setFromMatrixPosition(mx); o.position.set(p.x, 0.008, p.z); o.scale.set(3.4, 1, 3.4); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.instanceMatrix.needsUpdate = true; im.name = 'reflejosLamparas'; im.raycast = () => {}; im.renderOrder = 1; scene.add(im);
  }
  return { nave, luces: nave.userData.luces, zonas: nave.userData.zonas };
}
