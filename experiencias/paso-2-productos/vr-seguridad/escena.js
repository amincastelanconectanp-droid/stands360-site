/* =====================================================================
   Recorrido de seguridad · escena
   Arma el área de trabajo (almacén, línea de producción y pasillo
   peatonal) y los 12 riesgos del banco, cada uno con dos estados:
   "riesgo" y "correcto". No hace falta editar este archivo para un
   cliente nuevo: los textos y reglas viven en config.js.
   Unidades en metros. Nave de 16 × 24 m centrada en el origen.
   ===================================================================== */
import * as M from '../kit/s360models.js';
import { THREE, lote, compactar, azar, lienzo, textura, matLetrero, textoCentrado, matCarton, matFranjas, pinturaPiso, planoPiso, tarimaEn, cajasEn, mergeGeometries, FUENTE } from './util.js';

const PI = Math.PI;
const AMARILLO = '#e9b20e', VERDE_PASO = '#2c7a50', ROJO = '#c8281e', BLANCO = '#f2f2ee';

export function construirEscena(app, CFG) {
  const { scene } = app;
  const marca = CFG.marca.nombre, colorEq = CFG.marca.colorEquipos || '#2563d8', lema = CFG.marca.lema || 'Seguridad primero';
  const r = azar(360);
  M.calidad('ligero');

  /* ------------------------------------------------------------------ */
  /*  Nave                                                              */
  /* ------------------------------------------------------------------ */
  const nave = M.naveIndustrial({ ancho: 16, largo: 24, alto: 6.5 });
  scene.add(nave);
  nave.traverse((o) => { if (o.name === 'franjas') o.visible = false; if (o.name === 'piso' && o.material) { o.material.roughness = 0.34; o.material.envMapIntensity = 1.35; o.material.color.set('#9a9da2'); } });
  if (nave.userData.luces) { nave.userData.luces.ambiente.intensity = 0.95; nave.userData.luces.principal.intensity = 2.5; nave.userData.luces.principal.position.set(5, 11, 6); }
  app.nav.zonas([{ x1: -7.4, z1: -11.4, x2: 7.4, z2: 11.3, y: 0 }]);
  app.inicio({ x: 0, z: 10.3, giro: 0 });

  const mCarton = matCarton(), mMadera = M.mat.madera(), mFranjas = matFranjas();
  const mAmarillo = M.mat.pintura('#f0b020'), mNegro = M.mat.plastico('#16181c', 0.6), mGris = M.mat.lamina('#5a6068'), mGrisClaro = M.mat.lamina('#cfd3d1'), mAcero = M.mat.acero(), mAceroO = M.mat.aceroOscuro(), mGalv = M.mat.galvanizado(), mRojo = M.mat.pintura(ROJO), mEq = M.mat.pintura(colorEq), mAzulO = M.mat.pintura('#27406b');

  const est = new THREE.Group(); est.name = 'estatico';     // todo lo fijo: al final se une por material
  const obst = (x1, z1, x2, z2) => app.nav.obstaculo({ x1, z1, x2, z2 }, 0);
  const senuelos = [];      // volúmenes "esto está en orden" (señalarlos penaliza)
  const matVol = new THREE.MeshBasicMaterial({ visible: false });
  /** Volumen invisible para tocar/apuntar. */
  const vol = (nombre, c, s, giro = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s[0], s[1], s[2]), matVol); m.position.set(c[0], c[1], c[2]); m.rotation.y = giro; m.name = 'vol:' + nombre; scene.add(m); return m; };
  const senuelo = (nombre, c, s, giro = 0) => { const v = vol(nombre, c, s, giro); senuelos.push(v); return v; };

  /* ------------------------------------------------------------------ */
  /*  Pintura de piso: pasillo peatonal, zonas de almacenamiento         */
  /* ------------------------------------------------------------------ */
  const pp = pinturaPiso();
  pp.rect(-1.1, -11.3, 1.1, 11.3, VERDE_PASO, 0.003);
  pp.rect(-1.2, -11.3, -1.1, 11.3, AMARILLO, 0.005).rect(1.1, -11.3, 1.2, 11.3, AMARILLO, 0.005);
  pp.marco(-5.1, -10.3, -3.3, -3.6, AMARILLO);                 // estiba a piso
  pp.marco(-7.0, 7.3, -3.5, 9.5, AMARILLO);                    // estacionamiento de montacargas
  pp.marco(-7.72, 1.15, -6.05, 3.85, AMARILLO);                // químicos
  pp.rect(-7.6, -0.5, -6.6, 0.5, ROJO, 0.004).marco(-7.6, -0.5, -6.6, 0.5, BLANCO, 0.06, 0.006);     // extintor (almacén)
  pp.rect(6.6, -0.5, 7.6, 0.5, ROJO, 0.004).marco(6.6, -0.5, 7.6, 0.5, BLANCO, 0.06, 0.006);         // extintor (producción)
  pp.marco(2.55, -0.25, 5.0, 2.45, AMARILLO, 0.1);             // perímetro de la máquina
  pp.marco(4.15, -8.3, 5.65, -2.7, AMARILLO, 0.08);            // transportador
  est.add(pp.malla());
  // zonas que deben quedar libres: frente a la salida y frente al tablero eléctrico
  const gFr = mergeGeometries([planoPiso(-0.95, -11.75, 0.95, -10.55), planoPiso(6.55, -2.15, 7.25, -1.05)], false);
  const fr = new THREE.Mesh(gFr, mFranjas); fr.receiveShadow = true; est.add(fr);
  // rótulos pintados en el piso
  const rotuloPiso = (txt, x, z, w, h, giro = 0, color = '#f4f4ee') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textura(lienzo(512, Math.round(512 * h / w), (c, W, H) => { textoCentrado(c, txt, W / 2, H / 2 + 4, W - 20, H * 0.82, 800, color); })), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.rotation.set(-PI / 2, 0, giro); m.position.set(x, 0.008, z); m.receiveShadow = true; scene.add(m); return m;
  };
  rotuloPiso('PASILLO PEATONAL', 0, 8.6, 1.8, 0.3);
  rotuloPiso('PASILLO PEATONAL', 0, -3.2, 1.8, 0.3);
  rotuloPiso('NO OBSTRUIR', 0, -10.3, 1.5, 0.28, 0, '#f4f4ee');
  rotuloPiso('MONTACARGAS', -5.25, 9.75, 1.9, 0.3, 0, AMARILLO);

  /* ------------------------------------------------------------------ */
  /*  Almacén: estanterías con carga, estiba a piso                      */
  /* ------------------------------------------------------------------ */
  const RACK_X = -7.2, RACKS_Z = [-9.1, -6.2, -3.3], NIV = [0, 1.467, 2.933];   // alturas de carga (piso, nivel 1, nivel 2)
  RACKS_Z.forEach((z) => { const k = M.estanteria({ ancho: 2.7, alto: 3.6, niveles: 2, carga: false }); k.position.set(RACK_X, 0, z); k.rotation.y = PI / 2; est.add(k); });
  const ESTIBA = { x: RACK_X, y: NIV[2] + 0.055, z: RACKS_Z[1] + 0.675 };      // hueco reservado para el riesgo de estiba
  {
    const L = lote();
    RACKS_Z.forEach((zc, ri) => NIV.forEach((yn, ni) => [-0.675, 0.675].forEach((dz, si) => {
      if (ri === 1 && ni === 2 && si === 1) return;                 // el hueco del riesgo
      if (r() < 0.1 && ni > 0) return;
      const y = ni === 0 ? 0 : yn + 0.055, z = zc + dz; tarimaEn(L, mMadera, RACK_X, y, z, PI / 2);
      cajasEn(L, mCarton, RACK_X, y + 0.144, z, { capas: ni === 2 ? 2 + (r() < 0.5 ? 1 : 0) : 2, alto: ni === 2 ? 0.42 : 0.5, ancho: 1.12, fondo: 0.9, giro: PI / 2, r });
    })));
    // estiba a piso
    [-9.5, -8.1, -6.7, -4.5].forEach((z, i) => { tarimaEn(L, mMadera, -4.2, 0, z, 0); cajasEn(L, mCarton, -4.2, 0.144, z, { capas: i === 3 ? 2 : 3, alto: 0.4, ancho: 1.14, fondo: 0.94, r }); });
    // tarimas vacías apiladas al fondo
    for (let i = 0; i < 6; i++) tarimaEn(L, mMadera, -2.6, i * 0.146, -11.05, (r() - 0.5) * 0.08);
    est.add(L.grupo('cargas'));
  }
  obst(-7.9, -10.6, -6.45, -1.8); obst(-5.05, -10.25, -3.35, -3.7); obst(-3.35, -11.7, -1.85, -10.4);
  RACKS_Z.forEach((z, i) => senuelo('rack' + i, [RACK_X - 0.05, 1.8, z], [0.95, 3.6, 2.7]));
  senuelo('estibaPiso', [-4.2, 0.7, -8.1], [1.25, 1.4, 3.9]); senuelo('estibaPiso2', [-4.2, 0.55, -4.5], [1.25, 1.1, 1.05]); senuelo('tarimasVacias', [-2.6, 0.45, -11.05], [1.25, 0.9, 1.05]);

  /* ------------------------------------------------------------------ */
  /*  Línea de producción: transportador, máquina, plataforma            */
  /* ------------------------------------------------------------------ */
  const cinta = M.cintaTransportadora({ largo: 5, ancho: 0.62, alto: 0.85, velocidad: 0.28 });
  cinta.position.set(4.9, 0, -5.5); cinta.rotation.y = PI / 2; scene.add(cinta);
  obst(4.2, -8.25, 5.6, -2.75); senuelo('transportador', [4.9, 0.55, -5.5], [0.95, 1.2, 5.1]);
  // cajas que avanzan sobre la banda
  const cajasBanda = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.24, 0.3), mCarton, 5); cajasBanda.castShadow = false; cajasBanda.receiveShadow = true; cajasBanda.frustumCulled = false; scene.add(cajasBanda);
  const _mi = new THREE.Matrix4(); let avance = 0;
  const moverCajas = (dt) => { avance = (avance + dt * 0.28) % 1; for (let i = 0; i < 5; i++) { const k = ((i + avance) / 5), z = -3.25 - k * 4.5; _mi.makeRotationY(i * 1.7 % 0.3 - 0.15); _mi.setPosition(4.9, 0.85 + 0.12, z); cajasBanda.setMatrixAt(i, _mi); } cajasBanda.instanceMatrix.needsUpdate = true; };
  moverCajas(0);

  // --- Máquina con transmisión por banda (riesgo: guarda) ---
  const MAQ = { x: 3.75, z: 1.1 };
  const maq = new THREE.Group(); maq.position.set(MAQ.x, 0, MAQ.z);
  {
    const L = lote();
    L.cajaR(mEq, 1.5, 0.92, 2.0, [0, 0.46, 0], null, 0.04).cajaR(mGris, 1.56, 0.08, 2.06, [0, 0.04, 0], null, 0.01);
    L.cajaR(mGrisClaro, 1.1, 0.72, 1.25, [0.1, 1.28, -0.2], null, 0.05).cajaR(mGris, 0.9, 0.5, 0.62, [0.15, 1.2, 0.7], null, 0.04);
    L.cil(mGalv, 0.36, 0.2, 0.42, [0.1, 1.85, -0.2], null, 20).cil(mGalv, 0.37, 0.37, 0.04, [0.1, 2.07, -0.2], null, 20);
    L.cajaR(mGris, 0.035, 1.42, 1.72, [-0.768, 0.8, 0], null, 0.01);                                        // placa de la transmisión
    L.cil(mAzulO, 0.17, 0.17, 0.5, [-0.5, 0.42, -0.45], [0, 0, PI / 2], 20).cajaR(mAzulO, 0.3, 0.06, 0.34, [-0.5, 0.23, -0.45], null, 0.01);   // motor
    L.cil(mAcero, 0.03, 0.03, 0.12, [-0.82, 0.42, -0.45], [0, 0, PI / 2], 10).cil(mAcero, 0.045, 0.045, 0.12, [-0.82, 0.95, 0.3], [0, 0, PI / 2], 12);   // flechas
    L.cajaR(mGrisClaro, 0.34, 0.46, 0.14, [-0.3, 1.25, 1.07], null, 0.02).cil(mAcero, 0.02, 0.02, 0.5, [-0.3, 0.98, 1.05], null, 8);                    // botonera
    L.cil(mRojo, 0.045, 0.045, 0.04, [-0.3, 1.36, 1.155], [PI / 2, 0, 0], 16).cil(M.mat.plastico('#1c8f4d', 0.4), 0.028, 0.028, 0.025, [-0.38, 1.2, 1.15], [PI / 2, 0, 0], 12).cil(mNegro, 0.028, 0.028, 0.025, [-0.22, 1.2, 1.15], [PI / 2, 0, 0], 12);
    L.cil(mNegro, 0.025, 0.025, 0.4, [0.55, 1.84, -0.7], null, 8).cil(M.mat.luz('#35e07f', 2.2), 0.045, 0.045, 0.09, [0.55, 2.07, -0.7], null, 14).cil(M.mat.plastico('#b8860b', 0.4), 0.045, 0.045, 0.09, [0.55, 2.165, -0.7], null, 14).cil(M.mat.plastico('#7a1c16', 0.4), 0.045, 0.045, 0.09, [0.55, 2.26, -0.7], null, 14);
    // banda (contorno entre las dos poleas)
    const c1 = { u: 0.45, v: 0.42, r: 0.14 }, c2 = { u: -0.3, v: 0.95, r: 0.31 }, ruta = (p, k) => { const dx = c2.u - c1.u, dy = c2.v - c1.v, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), b = Math.acos((c1.r - c2.r) / d); p.absarc(c1.u, c1.v, c1.r + k, a + b, a - b + 2 * PI, false); p.absarc(c2.u, c2.v, c2.r + k, a - b, a + b, false); p.closePath(); return p; };
    const sh = ruta(new THREE.Shape(), 0.022); sh.holes.push(ruta(new THREE.Path(), -0.004));
    L.geo(M.mat.hule(), new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: false, curveSegments: 24 }), [-0.862, 0, 0], [0, PI / 2, 0]);
    maq.add(L.grupo('maquina'));
  }
  est.add(maq);
  const polea = (rad, x, y, z) => { const L = lote(), g = new THREE.Group(); L.cil(M.mat.fundicion(), rad, rad, 0.06, [0, 0, 0], [0, 0, PI / 2], 28).cil(mAceroO, rad * 0.3, rad * 0.3, 0.085, [0, 0, 0], [0, 0, PI / 2], 14); for (let i = 0; i < 4; i++) { const a = i * PI / 2; L.cil(mNegro, rad * 0.2, rad * 0.2, 0.066, [0, Math.cos(a) * rad * 0.62, Math.sin(a) * rad * 0.62], [0, 0, PI / 2], 12); } L.caja(mAmarillo, 0.07, rad * 0.5, 0.05, [0, rad * 0.68, 0]); const q = L.grupo('polea', { sombra: false }); g.add(q); g.position.set(MAQ.x + x, y, MAQ.z + z); scene.add(g); return g; };
  const poleaChica = polea(0.14, -0.84, 0.42, -0.45), poleaGrande = polea(0.31, -0.84, 0.95, 0.3);
  obst(2.5, -0.2, 4.95, 2.4);
  senuelo('maquina', [MAQ.x + 0.1, 1.05, MAQ.z], [1.5, 2.1, 2.05]);

  // --- Plataforma elevada con barandal (riesgo: barandal) ---
  const PLAT = { x1: 3.6, x2: 7.8, z1: -11.9, z2: -9.3, y: 1.05 };
  {
    const L = lote(), cx = (PLAT.x1 + PLAT.x2) / 2, cz = (PLAT.z1 + PLAT.z2) / 2, w = PLAT.x2 - PLAT.x1, d = PLAT.z2 - PLAT.z1;
    L.caja(mGalv, w, 0.05, d, [cx, PLAT.y - 0.025, cz]);
    [[PLAT.x1 + 0.06, PLAT.z2 - 0.06], [cx, PLAT.z2 - 0.06], [PLAT.x2 - 0.06, PLAT.z2 - 0.06], [PLAT.x1 + 0.06, PLAT.z1 + 0.06], [cx, PLAT.z1 + 0.06], [PLAT.x2 - 0.06, PLAT.z1 + 0.06]].forEach(([x, z]) => L.caja(mAzulO, 0.11, PLAT.y - 0.05, 0.11, [x, (PLAT.y - 0.05) / 2, z]));
    L.caja(mAzulO, w, 0.16, 0.08, [cx, PLAT.y - 0.13, PLAT.z2 - 0.04]).caja(mAzulO, 0.08, 0.16, d, [PLAT.x1 + 0.04, PLAT.y - 0.13, cz]).caja(mAzulO, w, 0.16, 0.08, [cx, PLAT.y - 0.13, PLAT.z1 + 0.04]);
    L.caja(mAmarillo, w, 0.1, 0.012, [cx, PLAT.y + 0.05, PLAT.z2 - 0.006]).caja(mAmarillo, 0.012, 0.1, 1.5, [PLAT.x1 + 0.006, PLAT.y + 0.05, PLAT.z2 - 0.75]);   // rodapié
    // escalera (baja hacia −X)
    for (let i = 1; i <= 4; i++) L.caja(mGalv, 0.27, 0.035, 0.9, [PLAT.x1 - 0.14 - (i - 1) * 0.25, PLAT.y - i * 0.21, -11.2]);
    [-11.67, -10.73].forEach((z) => { L.tubo(mAzulO, [PLAT.x1, PLAT.y - 0.1, z], [PLAT.x1 - 1.1, 0.04, z], 0.04, 6); L.tubo(mAmarillo, [PLAT.x1, PLAT.y + 1.0, z], [PLAT.x1 - 1.1, 1.0, z], 0.022, 8); L.tubo(mAmarillo, [PLAT.x1 - 1.1, 1.0, z], [PLAT.x1 - 1.1, 0, z], 0.022, 8); L.tubo(mAmarillo, [PLAT.x1 - 0.55, PLAT.y * 0.5 + 0.95, z], [PLAT.x1 - 0.55, PLAT.y * 0.5 - 0.02, z], 0.02, 8); L.tubo(mAmarillo, [PLAT.x1, PLAT.y + 1.0, z], [PLAT.x1, PLAT.y, z], 0.022, 8); });
    est.add(L.grupo('plataforma'));
    const b1 = M.barandal({ largo: 1.43, alto: 1.0 }); b1.position.set(PLAT.x1 + 0.03, PLAT.y, PLAT.z2 - 0.745); b1.rotation.y = PI / 2; est.add(b1);       // lateral fijo
    const b2 = M.barandal({ largo: 2.1, alto: 1.0 }); b2.position.set(PLAT.x2 - 1.05, PLAT.y, PLAT.z2 - 0.03); est.add(b2);                                // tramo B (fijo)
    const comp = M.compresor({ color: colorEq, marca }); comp.position.set(6.25, PLAT.y, -10.75); est.add(comp);
    obst(2.3, -11.95, 7.9, -9.15);
    senuelo('plataforma', [cx, PLAT.y / 2, cz + 0.1], [w, PLAT.y, d - 0.2]); senuelo('compresor', [6.25, PLAT.y + 0.6, -10.75], [1.3, 1.2, 0.7]); senuelo('escalera', [3.05, 0.6, -11.2], [1.1, 1.2, 1.0]);
    senuelo('barandalB', [PLAT.x2 - 1.05, PLAT.y + 0.5, PLAT.z2 - 0.03], [2.1, 1.0, 0.16]);
  }

  /* ------------------------------------------------------------------ */
  /*  Muros: salida de emergencia, cortina, rótulos, señales             */
  /* ------------------------------------------------------------------ */
  const senal = (tipo, x, y, z, ry, tam = 0.36, destino = est) => { const s = M.senalSeguridad(tipo, { tam }); s.position.set(x, y, z); s.rotation.y = ry; destino.add(s); return s; };
  {
    const L = lote();
    // puerta de emergencia (muro del fondo)
    L.caja(mGris, 1.24, 2.22, 0.07, [0, 1.11, -11.96]).cajaR(M.mat.lamina('#dfe3e0'), 1.06, 2.08, 0.05, [0, 1.06, -11.925], null, 0.006);
    L.cajaR(mAcero, 0.86, 0.06, 0.05, [0, 1.02, -11.875], null, 0.02).caja(mNegro, 0.06, 0.12, 0.05, [-0.43, 1.02, -11.89]).caja(mNegro, 0.06, 0.12, 0.05, [0.43, 1.02, -11.89]);
    // cortina metálica (muro de la entrada)
    L.caja(mGris, 5.3, 4.5, 0.08, [-4.2, 2.25, 11.95]); for (let i = 0; i < 18; i++) L.caja(mGalv, 5.0, 0.2, 0.03, [-4.2, 0.2 + i * 0.235, 11.9]);
    L.caja(mAzulO, 0.2, 4.5, 0.16, [-6.8, 2.25, 11.88]).caja(mAzulO, 0.2, 4.5, 0.16, [-1.6, 2.25, 11.88]).caja(mAzulO, 5.4, 0.3, 0.2, [-4.2, 4.6, 11.86]);
    // puerta de personal (entrada)
    L.caja(mGris, 1.14, 2.2, 0.07, [3.4, 1.1, 11.96]).cajaR(M.mat.lamina('#dfe3e0'), 0.98, 2.06, 0.05, [3.4, 1.05, 11.925], null, 0.006).cil(mAcero, 0.02, 0.02, 0.14, [3.02, 1.02, 11.88], [0, 0, PI / 2], 8);
    // botiquín, cargador del montacargas, contenedores, canaleta eléctrica
    L.cajaR(M.mat.lamina('#f1f3f1'), 0.1, 0.5, 0.42, [7.93, 1.5, 7.6], null, 0.01);
    L.cajaR(mGris, 0.3, 0.9, 0.6, [-7.82, 0.75, 8.4], null, 0.02).cil(M.mat.luz('#35e07f', 1.6), 0.02, 0.02, 0.01, [-7.665, 1.05, 8.25], [0, 0, PI / 2], 8);
    [[6.9, 9.6, '#3a7d3f'], [6.9, 10.35, '#2d5fa8']].forEach(([x, z, c]) => { L.cajaR(M.mat.plastico(c, 0.6), 0.58, 0.95, 0.6, [x, 0.5, z], null, 0.04).cajaR(M.mat.plastico('#22252a', 0.6), 0.62, 0.07, 0.64, [x, 1.0, z], null, 0.02); });
    L.caja(mGalv, 0.06, 0.1, 9.5, [7.95, 3.0, -3.0]).caja(mGalv, 0.06, 1.0, 0.1, [7.95, 2.5, -1.6]);
    // mesa de trabajo con tornillo de banco
    est.add(L.grupo('muros'));
    const mesa = M.mesaTrabajo({ ancho: 1.8, fondo: 0.75, alto: 0.9 }); mesa.position.set(7.25, 0, 4.4); mesa.rotation.y = -PI / 2; est.add(mesa);
    const motor = M.motorElectrico({ color: colorEq, marca }); motor.position.set(7.25, 0.9, 4.1); motor.rotation.y = -1.2; est.add(motor);
    obst(6.6, 3.3, 7.9, 5.5); obst(6.5, 9.2, 7.4, 10.8);
    senuelo('mesa', [7.25, 0.65, 4.4], [0.8, 1.3, 1.9]); senuelo('contenedores', [6.9, 0.55, 9.97], [0.66, 1.1, 1.45]); senuelo('botiquin', [7.9, 1.5, 7.6], [0.16, 0.56, 0.48]); senuelo('cargador', [-7.82, 0.75, 8.4], [0.34, 1.0, 0.7]); senuelo('cortina', [-4.2, 2.2, 11.9], [5.2, 4.4, 0.16]); senuelo('puerta', [3.4, 1.1, 11.9], [1.1, 2.2, 0.16]);
  }
  // rótulos luminosos y de pared
  const placa = (w, h, x, y, z, ry, dibujar, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matLetrero(w, h, dibujar, o)); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  placa(1.3, 0.34, 0, 2.52, -11.93, 0, (c, W, H) => { c.fillStyle = '#0b7a43'; c.fillRect(0, 0, W, H); c.strokeStyle = '#eafff3'; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16); textoCentrado(c, 'SALIDA DE EMERGENCIA', W / 2, H / 2 + 3, W - 50, H * 0.46, 800, '#f2fff7'); }, { luz: true });
  placa(5.2, 0.9, 0, 4.55, -11.97, 0, (c, W, H) => { c.fillStyle = '#16233f'; c.fillRect(0, 0, W, H); c.fillStyle = CFG.marca.colores.primario; c.fillRect(0, H - 10, W, 10); textoCentrado(c, marca.toUpperCase(), W * 0.3, H / 2, W * 0.5, H * 0.5, 800, '#f2f4fa'); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(W * 0.585, H * 0.25, 2, H * 0.5); textoCentrado(c, lema, W * 0.79, H / 2, W * 0.36, H * 0.3, 600, '#c9d3ea'); });
  placa(1.5, 0.36, -7.96, 2.55, 2.5, PI / 2, (c, W, H) => { c.fillStyle = '#f0b90f'; c.fillRect(0, 0, W, H); c.strokeStyle = '#15171a'; c.lineWidth = 8; c.strokeRect(6, 6, W - 12, H - 12); textoCentrado(c, 'ALMACÉN DE QUÍMICOS', W / 2, H / 2 + 3, W - 44, H * 0.44, 800, '#15171a'); });
  placa(0.3, 0.3, 7.875, 1.5, 7.6, -PI / 2, (c, W, H) => { c.fillStyle = '#f4f6f4'; c.fillRect(0, 0, W, H); c.fillStyle = '#0f8a4b'; c.fillRect(W * 0.4, H * 0.18, W * 0.2, H * 0.64); c.fillRect(W * 0.18, H * 0.4, W * 0.64, H * 0.2); });
  senal('salida', 0, 2.98, -11.96, 0, 0.42);
  senal('precaucion', -7.96, 2.05, 1.6, PI / 2, 0.36); senal('guantes', -7.96, 2.05, 2.05, PI / 2, 0.36); senal('lentes', -7.96, 2.05, 2.5, PI / 2, 0.36);
  senal('montacargas', -7.96, 2.2, 6.4, PI / 2, 0.44); senal('electrico', 7.96, 2.0, -2.5, -PI / 2, 0.36); senal('emergencia', 7.96, 2.15, 7.6, -PI / 2, 0.36);
  senal('precaucion', 7.96, 2.2, 1.6, -PI / 2, 0.4); senal('casco', 7.96, 2.2, 2.1, -PI / 2, 0.4);

  /* ================================================================== */
  /*  RIESGOS                                                            */
  /* ================================================================== */
  const R = {}, mcRef = {};
  /** Registra un riesgo. malo/bueno = grupos de cada estado; alCambiar(b) para lógica extra. */
  const riesgo = (clave, o) => {
    const x = { clave, radio: 0.6, siempre: true, ...o };
    x.fijar = (activo) => {
      x.activo = !!activo; if (x.malo) x.malo.visible = x.activo; if (x.bueno) x.bueno.visible = !x.activo;
      app.interact.activar(x.vol, x.activo || x.siempre);
      if (x.obst && Array.isArray(app.nav._obstaculos)) { const l = app.nav._obstaculos, i = l.indexOf(x.obst); if (x.activo && i < 0) l.push(x.obst); if (!x.activo && i >= 0) l.splice(i, 1); }
      if (x.alCambiar) x.alCambiar(x.activo);
    };
    R[clave] = x; return x;
  };
  const rect = (x1, z1, x2, z2) => ({ x1, z1, x2, z2 });
  const fijo = (g) => { const f = compactar(M.fusionar(g)); scene.add(f); return f; };       // un estado = pocas mallas

  // 1 · Derrame de aceite en el pasillo -------------------------------
  {
    const g = new THREE.Group(), rr = azar(11);
    const mancha = (rx, rz, n, seed) => { const q = azar(seed), pts = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, k = 0.72 + q() * 0.5; pts.push(new THREE.Vector2(Math.cos(a) * rx * k, Math.sin(a) * rz * k)); } const s = new THREE.Shape(new THREE.SplineCurve(pts.concat([pts[0]])).getPoints(72)); return new THREE.ShapeGeometry(s).rotateX(-PI / 2); };
    const mAceite = new THREE.MeshStandardMaterial({ color: '#0a0705', roughness: 0.24, metalness: 0.0, envMapIntensity: 0.22, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    const mHalo = new THREE.MeshStandardMaterial({ color: '#140e07', roughness: 0.35, envMapIntensity: 0.4, transparent: true, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
    const halo = new THREE.Mesh(mancha(0.98, 0.72, 13, 5), mHalo); halo.position.set(0.42, 0.009, -0.3); halo.receiveShadow = true;
    const charco = new THREE.Mesh(mergeGeometries([mancha(0.8, 0.56, 12, 3), mancha(0.24, 0.2, 9, 8).translate(0.86, 0, 0.42), mancha(0.1, 0.08, 7, 9).translate(-0.72, 0, -0.5), mancha(0.07, 0.07, 7, 12).translate(1.12, 0, 0.6), mancha(0.05, 0.05, 6, 14).translate(-0.3, 0, 0.72)], false), mAceite); charco.position.set(0.42, 0.011, -0.3); charco.receiveShadow = true;
    // cubeta volcada de donde salió el aceite
    const L = lote(), mCub = M.mat.plastico('#1b5fb4', 0.45);
    L.cil(mCub, 0.15, 0.125, 0.36, [1.62, 0.148, 0.28], [0, 0.5, PI / 2], 20, true).cil(mCub, 0.125, 0.125, 0.01, [1.62 + 0.158, 0.148, 0.28 - 0.086], [0, 0.5, PI / 2], 20).cil(M.mat.negro(), 0.143, 0.143, 0.01, [1.62 - 0.14, 0.148, 0.28 + 0.077], [0, 0.5, PI / 2], 20);
    L.cil(mCub, 0.156, 0.156, 0.022, [1.95, 0.012, 0.86], [0, 0, 0], 20).cil(M.mat.plastico('#14467f', 0.45), 0.13, 0.13, 0.026, [1.95, 0.012, 0.86], [0, 0, 0], 20);
    const cub = L.grupo('cubeta'); g.add(halo, charco, cub); scene.add(g); void rr;
    riesgo('derrame', { malo: g, bueno: null, siempre: false, centro: [0.5, 0.05, -0.2], radio: 1.0, vista: [-0.3, 2.9], vol: vol('derrame', [0.62, 0.1, -0.12], [2.5, 0.34, 1.9]) });
  }

  // 2 · Extintor obstruido --------------------------------------------
  const estacionExtintor = (lado) => {      // lado −1 almacén (riesgo), +1 producción (siempre correcto)
    const x = lado * 7.56, e = M.extintor(); e.position.set(x, 0.85, 0); e.rotation.y = lado < 0 ? PI / 2 : -PI / 2; est.add(e);
    const L = lote(); L.caja(mRojo, 0.03, 0.32, 0.22, [lado * 7.64, 1.05, 0]).caja(mAcero, 0.1, 0.03, 0.05, [lado * 7.6, 0.85, 0]); est.add(L.grupo('soporte'));
    senal('extintor', lado * 7.625, 2.05, 0, lado < 0 ? PI / 2 : -PI / 2, 0.4);
  };
  estacionExtintor(-1); estacionExtintor(1); senuelo('extintor2', [7.5, 1.2, 0], [0.5, 1.2, 0.5]); senuelo('senalExtintor2', [7.6, 2.05, 0], [0.12, 0.44, 0.44]);
  {
    const L = lote(), q = azar(4);
    L.caja(mCarton, 0.62, 0.5, 0.58, [-7.22, 0.25, -0.16], [0, 0.05, 0]).caja(mCarton, 0.6, 0.5, 0.56, [-7.2, 0.25, 0.46], [0, -0.08, 0]).caja(mCarton, 0.62, 0.48, 0.6, [-7.2, 0.74, 0.12], [0, 0.12, 0]);
    L.caja(mCarton, 0.56, 0.46, 0.5, [-6.6, 0.23, 0.02], [0, 0.3, 0]).caja(mCarton, 0.5, 0.42, 0.46, [-6.62, 0.67, 0.0], [0, -0.14, 0]).caja(mCarton, 0.46, 0.36, 0.42, [-6.58, 0.2, 0.6], [0, 0.7, 0]);
    void q;
    const g = L.grupo('cajasExtintor'); scene.add(g);
    riesgo('extintor', { malo: g, bueno: null, centro: [-7.1, 0.95, 0.1], radio: 0.95, vista: [-4.3, 0.9], obst: rect(-7.7, -0.6, -6.2, 0.95), vol: vol('extintor', [-7.05, 1.2, 0.1], [1.3, 2.4, 1.5]) });
  }

  // 3 · Tarima mal estibada en altura ----------------------------------
  {
    const Lb = lote(), q = azar(2); tarimaEn(Lb, mMadera, ESTIBA.x, ESTIBA.y, ESTIBA.z, PI / 2); cajasEn(Lb, mCarton, ESTIBA.x, ESTIBA.y + 0.144, ESTIBA.z, { capas: 2, alto: 0.42, ancho: 1.12, fondo: 0.9, giro: PI / 2, r: q });
    const bueno = Lb.grupo('estibaBien'); scene.add(bueno);
    const Lm = lote(), x0 = ESTIBA.x + 0.42, y0 = ESTIBA.y, z0 = ESTIBA.z;          // la tarima sobresale 42 cm del rack
    tarimaEn(Lm, mMadera, x0, y0, z0, PI / 2 + 0.1);
    Lm.caja(mCarton, 0.92, 0.42, 1.1, [x0, y0 + 0.144 + 0.21, z0], [0, 0.1, 0]);
    Lm.caja(mCarton, 0.86, 0.42, 1.04, [x0 + 0.1, y0 + 0.144 + 0.63, z0 + 0.03], [0, -0.06, -0.05]);
    Lm.caja(mCarton, 0.8, 0.4, 0.98, [x0 + 0.24, y0 + 0.144 + 1.05, z0 - 0.02], [0, 0.16, -0.12]);
    Lm.caja(mCarton, 0.62, 0.36, 0.7, [x0 + 0.42, y0 + 0.144 + 1.43, z0 + 0.08], [0.03, -0.2, -0.21]);
    Lm.caja(mCarton, 0.44, 0.3, 0.46, [x0 + 0.66, y0 + 0.144 + 1.72, z0 - 0.1], [0, 0.5, -0.36]);
    const malo = Lm.grupo('estibaMal'); scene.add(malo);
    riesgo('estiba', { malo, bueno, centro: [ESTIBA.x + 0.55, ESTIBA.y + 1.0, ESTIBA.z], radio: 1.15, vista: [-1.45, -5.3], vol: vol('estiba', [ESTIBA.x + 0.35, ESTIBA.y + 1.0, ESTIBA.z], [1.9, 2.3, 1.45]) });
  }

  // 4 · Cable eléctrico cruzando el paso -------------------------------
  let aspas = null;
  {
    // ventilador industrial (lado almacén) y carrete de extensión (lado producción): siempre presentes
    const L = lote(), fx = -2.15, fz = 6.35, cx = 2.05, cz = 6.2, mNar = M.mat.plastico('#e8590c', 0.5);
    L.geo(mNegro, new THREE.TorusGeometry(0.36, 0.035, 8, 28), [fx, 0.52, fz], [0, PI / 2, 0]).cil(mNegro, 0.36, 0.36, 0.2, [fx, 0.52, fz], [0, 0, PI / 2], 28, true);
    L.geo(M.mat.rejilla('#1b1e23'), new THREE.CircleGeometry(0.355, 24), [fx + 0.1, 0.52, fz], [0, PI / 2, 0]).geo(M.mat.rejilla('#1b1e23'), new THREE.CircleGeometry(0.355, 24), [fx - 0.1, 0.52, fz], [0, -PI / 2, 0]);
    [-0.33, 0.33].forEach((d) => { L.tubo(mNegro, [fx, 0.52, fz + d * 1.12], [fx - 0.2, 0.03, fz + d * 1.12], 0.018).tubo(mNegro, [fx, 0.52, fz + d * 1.12], [fx + 0.2, 0.03, fz + d * 1.12], 0.018).tubo(mNegro, [fx - 0.22, 0.03, fz + d * 1.12], [fx + 0.22, 0.03, fz + d * 1.12], 0.018); });
    L.cil(mNegro, 0.07, 0.07, 0.12, [fx - 0.04, 0.52, fz], [0, 0, PI / 2], 12);
    // carrete
    L.cil(mNegro, 0.19, 0.19, 0.02, [cx, 0.24, cz - 0.09], [PI / 2, 0, 0], 20).cil(mNegro, 0.19, 0.19, 0.02, [cx, 0.24, cz + 0.09], [PI / 2, 0, 0], 20).cil(mNar, 0.14, 0.14, 0.16, [cx, 0.24, cz], [PI / 2, 0, 0], 20);
    [-0.12, 0.12].forEach((d) => { L.tubo(mAcero, [cx - 0.16, 0.012, cz + d], [cx + 0.16, 0.012, cz + d], 0.012).tubo(mAcero, [cx - 0.14, 0.012, cz + d], [cx, 0.24, cz + d], 0.012).tubo(mAcero, [cx + 0.14, 0.012, cz + d], [cx, 0.24, cz + d], 0.012).tubo(mAcero, [cx, 0.24, cz + d], [cx, 0.5, cz + d], 0.012); });
    L.tubo(mAcero, [cx, 0.5, cz - 0.12], [cx, 0.5, cz + 0.12], 0.014);
    est.add(L.grupo('ventiladorCarrete'));
    aspas = new THREE.Group(); { const La = lote(); for (let i = 0; i < 3; i++) La.caja(M.mat.aluminio(), 0.012, 0.3, 0.11, [0, Math.cos(i * 2.094) * 0.17, Math.sin(i * 2.094) * 0.17], [i * 2.094 + 0.0, 0, 0.35]); aspas.add(La.grupo('aspas', { sombra: false })); } aspas.position.set(fx, 0.52, fz); scene.add(aspas);
    obst(fx - 0.4, fz - 0.55, fx + 0.4, fz + 0.55); obst(cx - 0.3, cz - 0.3, cx + 0.3, cz + 0.3);
    senuelo('ventilador', [fx, 0.5, fz], [0.5, 1.0, 0.95]); senuelo('carrete', [cx, 0.3, cz], [0.5, 0.6, 0.45]);
    // cable tendido (riesgo)
    const pts = [[cx - 0.1, 0.14, cz], [cx - 0.35, 0.022, cz + 0.12], [1.3, 0.022, cz + 0.42], [0.55, 0.022, cz + 0.1], [-0.2, 0.022, cz + 0.36], [-0.95, 0.022, cz + 0.02], [-1.55, 0.022, cz + 0.3], [fx + 0.3, 0.022, fz + 0.12], [fx + 0.06, 0.2, fz + 0.02]].map((p) => new THREE.Vector3(...p));
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), 90, 0.019, 8), mNar); cable.castShadow = true; cable.receiveShadow = true;
    const g = new THREE.Group(); g.add(cable); scene.add(g);
    // extensión recogida (correcto): un tramo corto colgando del carrete
    const corto = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[cx - 0.1, 0.14, cz], [cx - 0.2, 0.06, cz + 0.05], [cx - 0.16, 0.02, cz + 0.16]].map((p) => new THREE.Vector3(...p))), 16, 0.019, 8), mNar); scene.add(corto);
    riesgo('cable', { malo: g, bueno: corto, siempre: false, centro: [0, 0.06, cz + 0.22], radio: 1.15, vista: [0.15, 8.75], vol: vol('cable', [-0.05, 0.09, cz + 0.2], [3.6, 0.3, 0.75]) });
  }

  // 5 · Guarda abierta con la máquina en movimiento ---------------------
  let guarda = null;
  {
    guarda = new THREE.Group(); guarda.position.set(MAQ.x - 0.77, 0, MAQ.z + 0.78);       // bisagra vertical
    const L = lote(), mMalla = M.mat.malla('#f0b020', 0.045), A = 1.58, H0 = 0.12, H1 = 1.44, P = 0.24;   // ancho (hacia −Z), alturas, profundidad (hacia −X)
    const t = (a, b) => L.tubo(mAmarillo, a, b, 0.02, 8);
    [[0, 0], [0, -A], [-P, 0], [-P, -A]].forEach(([x, z]) => t([x, H0, z], [x, H1, z]));
    [H0, H1].forEach((y) => { t([0, y, 0], [0, y, -A]); t([-P, y, 0], [-P, y, -A]); t([0, y, 0], [-P, y, 0]); t([0, y, -A], [-P, y, -A]); });
    t([-P, (H0 + H1) / 2, 0], [-P, (H0 + H1) / 2, -A]);
    L.geo(mMalla, new THREE.PlaneGeometry(A, H1 - H0), [-P, (H0 + H1) / 2, -A / 2], [0, -PI / 2, 0]).geo(mMalla, new THREE.PlaneGeometry(P, H1 - H0), [-P / 2, (H0 + H1) / 2, -A], [0, PI, 0]).geo(mMalla, new THREE.PlaneGeometry(P, H1 - H0), [-P / 2, (H0 + H1) / 2, 0], [0, 0, 0]).geo(mMalla, new THREE.PlaneGeometry(A, P), [-P / 2, H1, -A / 2], [-PI / 2, 0, PI / 2]);
    L.caja(mNegro, 0.03, 0.14, 0.05, [-P - 0.02, 0.85, -A + 0.08]);
    const gg = L.grupo('guarda'); guarda.add(gg);
    const s = M.senalSeguridad('precaucion', { tam: 0.26 }); s.position.set(-P - 0.024, 1.12, -A / 2); s.rotation.y = -PI / 2; guarda.add(s);
    scene.add(guarda);
    riesgo('guarda', { centro: [MAQ.x - 1.1, 0.85, MAQ.z - 0.05], radio: 1.0, vista: [0.2, 3.0], vol: vol('guarda', [MAQ.x - 1.3, 0.82, MAQ.z + 0.05], [1.15, 1.6, 1.95]), alCambiar: (b) => { guarda.rotation.y = b ? 1.95 : 0; } });
  }

  // 6 · Salida de emergencia bloqueada ---------------------------------
  {
    const L = lote(), q = azar(9);
    tarimaEn(L, mMadera, -0.25, 0, -11.2, 0.05); cajasEn(L, mCarton, -0.25, 0.144, -11.2, { capas: 3, alto: 0.45, ancho: 1.12, fondo: 0.92, giro: 0.05, r: q, desorden: 0.04 });
    L.caja(mCarton, 0.55, 0.5, 0.5, [0.62, 0.25, -10.75], [0, 0.3, 0]).caja(mCarton, 0.5, 0.4, 0.45, [0.6, 0.7, -10.78], [0, -0.1, 0]);
    const g = L.grupo('bloqueoSalida'); const tb = M.tambo({ color: '#3d7d3a' }); tb.position.set(0.72, 0, -11.45); g.add(tb); const f = fijo(g);
    riesgo('salida', { malo: f, bueno: null, centro: [0, 1.05, -11.2], radio: 1.15, vista: [-0.1, -7.9], obst: rect(-1.0, -11.9, 1.15, -10.4), vol: vol('salida', [0.05, 1.3, -11.3], [1.9, 2.6, 1.3]) });
  }

  // 7 · Tambo de químico abierto y sin etiqueta --------------------------
  {
    const L = lote(); L.cajaR(M.mat.plastico('#e0a90f', 0.55), 1.5, 0.16, 2.5, [-6.9, 0.08, 2.5], null, 0.02).cajaR(M.mat.plastico('#16181c', 0.6), 1.36, 0.02, 2.36, [-6.9, 0.165, 2.5], null, 0.004); est.add(L.grupo('contencion'));
    const Y = 0.175, lugares = [[-7.25, 1.75, '#1f4fa8'], [-7.25, 2.5, '#1f4fa8'], [-7.25, 3.25, '#c8281e'], [-6.55, 3.15, '#1f4fa8']];
    lugares.forEach(([x, z, c]) => { const t = M.tambo({ color: c }); t.position.set(x, Y, z); est.add(t); });
    // etiqueta de identificación (misma para todos los tambos)
    const mEt = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textura(lienzo(256, 256, (c, W, H) => { c.fillStyle = '#f6f6f2'; c.fillRect(0, 0, W, H); c.strokeStyle = '#c8281e'; c.lineWidth = 12; c.save(); c.translate(W / 2, 92); c.rotate(PI / 4); c.strokeRect(-48, -48, 96, 96); c.restore(); c.fillStyle = '#15171a'; c.beginPath(); c.moveTo(W / 2, 62); c.quadraticCurveTo(W / 2 + 30, 96, W / 2, 122); c.quadraticCurveTo(W / 2 - 30, 96, W / 2, 62); c.fill(); textoCentrado(c, 'PRODUCTO QUÍMICO', W / 2, 186, W - 30, 26, 800, '#15171a'); c.fillStyle = '#15171a'; c.fillRect(34, 210, W - 68, 5); c.fillRect(34, 224, W - 110, 5); c.fillRect(34, 238, W - 90, 5); })) });
    const etq = (x, z) => new THREE.CylinderGeometry(0.2965, 0.2965, 0.3, 20, 1, true, PI / 2 - 0.62, 1.24).translate(x, Y + 0.44, z);
    const mEtq = new THREE.Mesh(mergeGeometries(lugares.map(([x, z]) => etq(x, z)), false), mEt); mEtq.receiveShadow = true; scene.add(mEtq);
    const TX = -6.55, TZ = 1.9, tb = new THREE.Group(), t0 = M.tambo({ color: '#1f4fa8' }); t0.position.set(TX, Y, TZ); tb.add(t0); const e0 = new THREE.Mesh(etq(TX, TZ), mEt); tb.add(e0);
    const bueno = fijo(tb);
    // estado de riesgo: mismo tambo, sin etiqueta, destapado, con la tapa recargada y escurrimiento
    const Lm = lote(), mAz = M.mat.pintura('#1f4fa8'), rr = 0.29, perfil = [[rr - 0.012, 0.01], [rr, 0], [rr, 0.28], [rr + 0.009, 0.3], [rr, 0.32], [rr, 0.56], [rr + 0.009, 0.58], [rr, 0.6], [rr, 0.86], [rr + 0.008, 0.875], [rr - 0.014, 0.875], [rr - 0.014, 0.02]].map(([a, b]) => new THREE.Vector2(a, b));
    Lm.geo(mAz, new THREE.LatheGeometry(perfil, 32), [TX, Y, TZ]).cil(mAz, rr, rr, 0.012, [TX, Y + 0.006, TZ], null, 24);
    Lm.cil(new THREE.MeshPhysicalMaterial({ color: '#2f3a12', roughness: 0.08, clearcoat: 1, envMapIntensity: 1.6 }), rr - 0.014, rr - 0.014, 0.01, [TX, Y + 0.7, TZ], null, 24);
    Lm.cil(mAz, 0.3, 0.3, 0.02, [TX + 0.44, 0.31, TZ - 0.22], [0, 0.4, 1.2], 24).cil(M.mat.zinc(), 0.03, 0.03, 0.03, [TX + 0.47, 0.42, TZ - 0.16], [0, 0.4, 1.2], 10);
    Lm.caja(new THREE.MeshPhysicalMaterial({ color: '#2a3310', roughness: 0.12, clearcoat: 1 }), 0.006, 0.52, 0.07, [TX + rr + 0.003, Y + 0.6, TZ + 0.06]).caja(new THREE.MeshPhysicalMaterial({ color: '#2a3310', roughness: 0.12, clearcoat: 1 }), 0.006, 0.3, 0.04, [TX + rr + 0.003, Y + 0.72, TZ - 0.07]);
    const malo = Lm.grupo('tamboAbierto'); scene.add(malo);
    obst(-7.75, 1.1, -6.0, 3.9);
    senuelo('tambos', [-7.25, 0.62, 2.5], [0.64, 1.1, 2.2]); senuelo('tambo4', [-6.55, 0.62, 3.15], [0.62, 1.1, 0.64]);
    riesgo('tambo', { malo, bueno, centro: [TX + 0.1, 0.72, TZ], radio: 0.7, vista: [-4.3, 2.3], vol: vol('tambo', [TX + 0.14, 0.62, TZ - 0.04], [0.98, 1.15, 0.82]) });
  }

  // 8 · Barandal faltante en un desnivel ---------------------------------
  {
    const b = M.barandal({ largo: 2.1, alto: 1.0 }); b.position.set(PLAT.x1 + 1.05, PLAT.y, PLAT.z2 - 0.03); const g1 = new THREE.Group(); g1.add(b); const bueno = fijo(g1);
    // el tramo retirado quedó recargado abajo; en el borde solo quedan las placas base
    const g2 = new THREE.Group(), q = M.barandal({ largo: 2.1, alto: 1.0 }); q.position.set(PLAT.x1 + 1.2, 0.03, PLAT.z2 + 0.3); q.rotation.set(-0.24, 0.05, 0); g2.add(q);
    const L = lote(); [0, 1.05, 2.1].forEach((dx) => L.caja(mAmarillo, 0.13, 0.012, 0.13, [PLAT.x1 + dx + (dx === 0 ? 0.07 : 0), PLAT.y + 0.006, PLAT.z2 - 0.075]).cil(mAcero, 0.03, 0.03, 0.05, [PLAT.x1 + dx + (dx === 0 ? 0.07 : 0), PLAT.y + 0.03, PLAT.z2 - 0.075], null, 10)); g2.add(L.grupo('bases'));
    const malo = fijo(g2);
    riesgo('barandal', { malo, bueno, centro: [PLAT.x1 + 1.05, PLAT.y + 0.55, PLAT.z2], radio: 1.1, vista: [1.9, -6.3], vol: vol('barandal', [PLAT.x1 + 1.05, PLAT.y + 0.2, PLAT.z2 + 0.12], [2.2, 2.4, 0.75]) });
  }

  // 9 · Montacargas con las horquillas elevadas --------------------------
  {
    const mc = M.montacargas({ color: '#f0b020' }); mc.position.set(-5.7, 0, 8.4); mc.rotation.y = PI / 2; scene.add(mc); mcRef.cuerpo = mc;
    const L = lote(), q = azar(6), cg = new THREE.Group(); tarimaEn(L, mMadera, 0, 0.06, 1.2, 0); cajasEn(L, mCarton, 0, 0.204, 1.2, { capas: 2, alto: 0.44, ancho: 1.1, fondo: 0.9, r: q }); cg.add(L.grupo('cargaMontacargas'));
    mc.getObjectByName('horquillas').add(cg);
    obst(-7.0, 7.5, -3.5, 9.3);
    riesgo('montacargas', { centro: [-4.5, 1.75, 8.4], radio: 1.15, vista: [-1.7, 9.7], vol: vol('montacargas', [-5.3, 1.3, 8.4], [3.3, 2.6, 1.35]), alCambiar: (b) => { mc.userData.horquillas(b ? 1.42 : 0.0); cg.visible = b; } });
  }

  // 10 · Señal de seguridad caída ---------------------------------------
  {
    // tablero de seguridad de la entrada (autosoportado, mira hacia el visitante)
    const T = new THREE.Group(); T.position.set(3.2, 0, 7.75); T.rotation.y = -1.03;
    const L = lote(); L.cajaR(mAzulO, 2.3, 1.5, 0.05, [0, 1.6, 0], null, 0.01); [-1.02, 1.02].forEach((x) => { L.caja(mGris, 0.07, 2.36, 0.07, [x, 1.18, -0.06]).caja(mGris, 0.5, 0.03, 0.5, [x, 0.015, -0.06]); });
    T.add(L.grupo('tableroSeg'));
    const cab = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 0.34), matLetrero(2.14, 0.34, (c, W, H) => { c.fillStyle = '#f2f4f8'; c.fillRect(0, 0, W, H); c.fillStyle = '#16233f'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = `800 ${H * 0.46}px ${FUENTE}`; c.fillText(lema.toUpperCase(), 22, H / 2 + 2, W * 0.58); c.textAlign = 'right'; c.font = `700 ${H * 0.3}px ${FUENTE}`; c.fillStyle = '#4a5a7c'; c.fillText(marca, W - 22, H / 2 + 2, W * 0.34); })); cab.position.set(0, 2.12, 0.027); T.add(cab);
    const pie = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 0.3), matLetrero(2.14, 0.3, (c, W, H) => { c.fillStyle = '#16233f'; c.fillRect(0, 0, W, H); textoCentrado(c, 'EQUIPO DE PROTECCIÓN OBLIGATORIO EN ESTA ÁREA', W / 2, H / 2 + 2, W - 40, H * 0.36, 700, '#dfe6f7'); })); pie.position.set(0, 1.02, 0.027); T.add(pie);
    [['casco', -0.72], ['guantes', 0.72]].forEach(([t, x]) => { const s = M.senalSeguridad(t, { tam: 0.56 }); s.position.set(x, 1.56, 0.03); T.add(s); });
    const base = fijo(T); void base;
    const local = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -1.03).add(new THREE.Vector3(3.2, 0, 7.75));
    const sB = M.senalSeguridad('lentes', { tam: 0.56 }); sB.position.copy(local(0, 1.56, 0.03)); sB.rotation.y = -1.03; scene.add(sB);
    // caída: recargada en el piso contra el tablero; en su lugar quedan la marca y los taquetes
    const gM = new THREE.Group(), sM = M.senalSeguridad('lentes', { tam: 0.56 }); sM.position.copy(local(0.22, 0.012, 0.62)); sM.rotation.set(-PI / 2, 0, 0.55); gM.add(sM);
    const hueco = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), matLetrero(0.58, 0.58, (c, W, H) => { c.fillStyle = '#31496f'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(210,222,245,0.55)'; c.setLineDash([18, 14]); c.lineWidth = 6; c.strokeRect(14, 14, W - 28, H - 28); c.fillStyle = '#0c1220'; [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); }); })); hueco.position.copy(local(0, 1.56, 0.028)); hueco.rotation.y = -1.03; gM.add(hueco);
    scene.add(gM);
    obst(2.3, 6.6, 4.1, 8.9);
    const cs = local(0.22, 0.05, 0.62), cv = local(0.1, 1.0, 0.36);
    senuelo('tableroSegIzq', local(-0.75, 1.5, 0).toArray(), [0.8, 1.6, 0.2], -1.03); senuelo('tableroSegDer', local(0.75, 1.5, 0).toArray(), [0.8, 1.6, 0.2], -1.03);
    riesgo('senal', { malo: gM, bueno: sB, centro: [cs.x, 0.08, cs.z], radio: 0.62, centro2: local(0, 1.56, 0.06).toArray(), vista: [0.5, 10.1], vol: vol('senal', [cv.x, 1.0, cv.z], [0.86, 2.0, 1.1], -1.03) });
  }

  // 11 · Tablero eléctrico abierto ---------------------------------------
  {
    const mk = (abierto) => { const t = M.tableroControl({ marca }); t.userData.abrirPuerta(abierto); const g = new THREE.Group(); t.position.set(7.52, 0, -1.6); t.rotation.y = -PI / 2; g.add(t); return fijo(g); };
    const bueno = mk(0), malo = mk(1);
    obst(6.5, -2.2, 7.9, -1.0);
    riesgo('tablero', { malo, bueno, centro: [7.0, 1.15, -1.6], radio: 1.0, vista: [4.6, -1.3], vol: vol('tablero', [7.1, 1.0, -1.75], [1.35, 2.0, 1.5]) });
  }

  // 12 · Pasillo peatonal obstruido --------------------------------------
  {
    const L = lote(), q = azar(13); tarimaEn(L, mMadera, 0.12, 0, -6.1, 0.28); cajasEn(L, mCarton, 0.12, 0.144, -6.1, { capas: 3, alto: 0.4, ancho: 1.12, fondo: 0.92, giro: 0.28, r: q, desorden: 0.03 });
    const g = L.grupo('tarimaPasillo'); scene.add(g);
    riesgo('pasillo', { malo: g, bueno: null, siempre: false, centro: [0.12, 0.75, -6.1], radio: 1.05, vista: [-0.2, -2.9], obst: rect(-0.75, -6.85, 1.0, -5.35), vol: vol('pasillo', [0.12, 0.7, -6.1], [1.5, 1.4, 1.35], 0.28) });
  }

  /* ------------------------------------------------------------------ */
  /*  Cierre: unir lo fijo, registrar volúmenes                          */
  /* ------------------------------------------------------------------ */
  const fijoEscena = compactar(M.fusionar(est), { sombraTexturas: (o) => o.material === mCarton || o.material === mMadera }); fijoEscena.name = 'escenaFija'; scene.add(fijoEscena);
  compactar(cinta); { const mc = mcRef.cuerpo, hk = mc.getObjectByName('horquillas'); mc.remove(hk); compactar(mc); compactar(hk); mc.add(hk); } [poleaChica, poleaGrande, guarda, aspas].forEach((o) => compactar(o));
  [poleaChica, poleaGrande, aspas].forEach((o) => o.traverse((x) => { if (x.isMesh) x.castShadow = false; }));     // giran: sin sombra (con lentes las sombras son fijas)
  M.calidad('vr');

  let giro = 0;
  const actualizar = (dt) => {
    cinta.userData.actualizar(dt); moverCajas(dt);
    giro += dt; poleaGrande.rotation.x = giro * 5.2; poleaChica.rotation.x = giro * 5.2 * (0.31 / 0.14);
    if (aspas) aspas.rotation.x += dt * (R.cable && R.cable.activo ? 16 : 0);
  };

  // recorrido de la cámara espectadora: pasa frente a cada riesgo
  const ORDEN = ['senal', 'cable', 'montacargas', 'tambo', 'extintor', 'guarda', 'derrame', 'tablero', 'pasillo', 'estiba', 'barandal', 'salida'];
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const ruta = ORDEN.map((k) => { const x = R[k], dx = x.vista[0] - x.centro[0], dz = x.vista[1] - x.centro[2], d = Math.hypot(dx, dz) || 1, e = d + 2.4; return { pos: [lim(x.centro[0] + dx / d * e, -6.2, 6.2), 2.05, lim(x.centro[2] + dz / d * e, -10.4, 10.9)], mira: [x.centro[0], Math.max(0.6, x.centro[1]), x.centro[2]] }; });
  return { riesgos: R, orden: ORDEN, senuelos, actualizar, ruta, nave };
}
