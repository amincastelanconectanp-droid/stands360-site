/* =====================================================================
   Recorrido virtual de planta · estaciones 1 a 3
   1) Recepción de materia prima   2) Maquinado y ensamble   3) Línea de producción
   Cada función arma su área y devuelve { anim(dt, t, k), centro } donde
   k (0–1) indica qué tan "activa" está la estación (visitante cerca).
   ===================================================================== */
import * as THREE from 'three';
import { caja, cil, plano, torno, hornear, hornearExplosivo, lienzo, textura, azar, FUENTE } from './util3d.js';

const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), suave = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

/* ------------------------------------------------------------------ */
/*  1) Recepción de materia prima                                      */
/* ------------------------------------------------------------------ */
export function estRecepcion(app, C) {
  const { scene } = app, { m, M, liso, luz, luzFija, senal, tarimaCargada, sombraFalsa, movil } = C, g = new THREE.Group();
  // estantería selectiva contra el muro
  [17.65, 14.75, 11.85, 8.95].forEach((z) => { const r = M.estanteria({ ancho: 2.7, alto: 5.2, niveles: 3 }); r.position.set(-10.85, 0, z); r.rotation.y = PI / 2; g.add(r); });
  // tarimas en espera
  tarimaCargada(g, -7.9, 18.0, { tipo: 'cajas', capas: 4 }); tarimaCargada(g, -6.2, 18.0, { tipo: 'cajas', capas: 3, ry: 0.05 });
  tarimaCargada(g, -7.9, 16.2, { tipo: 'bobina' }); tarimaCargada(g, -6.2, 16.2, { tipo: 'bobina', ry: 0.6 });
  tarimaCargada(g, -7.0, 8.8, { tipo: 'cajas', capas: 2, envuelta: false, ry: -0.08 });
  // barra de acero en atados
  { const bx = -4.25, bz = 17.2, L = 3.1; [-1.05, 1.05].forEach((dz) => caja(g, 0.95, 0.1, 0.1, m.madera, bx, 0.05, bz + dz));
    [[7, 0], [6, 1], [5, 2]].forEach(([n, f]) => { for (let i = 0; i < n; i++) { const x = bx + (i - (n - 1) / 2) * 0.094, y = 0.1 + 0.047 + f * 0.081; cil(g, 0.045, L, m.acero, x, y, bz, { eje: 'z', seg: 10 }); cil(g, 0.0455, 0.012, (i + f) % 3 ? m.producto : m.rojo, x, y, bz + L / 2 + 0.004, { eje: 'z', seg: 10 }); } });
    [-0.9, 0.9].forEach((dz) => caja(g, 0.7, 0.3, 0.035, m.negro, bx, 0.24, bz + dz)); }
  // tambos y báscula de piso
  [[-4.0, 8.5, '#1f4fa8'], [-4.66, 8.34, '#1f4fa8'], [-4.3, 9.05, '#c8281e']].forEach(([x, z, col]) => { const t = M.tambo({ color: col }); t.position.set(x, 0, z); g.add(t); });
  caja(g, 1.5, 0.05, 1.5, m.aceroOsc, -4.5, 0.03, 14.7); caja(g, 1.62, 0.02, 1.62, m.amarillo, -4.5, 0.008, 14.7);
  cil(g, 0.035, 1.15, m.galvanizado, -3.55, 0.575, 15.6, { seg: 10 }); caja(g, 0.3, 0.2, 0.09, m.grisOsc, -3.55, 1.22, 15.6, { ry: PI / 2 - 0.5, r: 0.012 });
  const mBascula = luzFija('#39d98a', 1.1); { const d = caja(g, 0.2, 0.08, 0.01, mBascula, -3.50, 1.24, 15.57, { ry: PI / 2 - 0.5 }); d.castShadow = false; }
  { const t = tarimaCargada(g, -4.5, 14.7, { tipo: 'huacal', y: 0.055, ry: 0.03 }); t.scale.setScalar(0.92); }
  // señal de montacargas en poste junto al pasillo
  cil(g, 0.025, 2.0, m.galvanizado, -2.75, 1.0, 9.9, { seg: 8 }); senal(g, 'montacargas', 0.42, -2.72, 1.8, 9.9, PI / 2); senal(g, 'casco', 0.42, -2.72, 1.32, 9.9, PI / 2);
  scene.add(hornear(g, { nombre: 'recepcion', global: true }));

  // montacargas con carga (se mueve)
  const fk = M.montacargas(); fk.updateMatrixWorld(true);
  const hk = fk.getObjectByName('horquillas') || fk.children[fk.children.length - 1]; fk.remove(hk);
  const mFaro = luz('#ffb020', 0.3); cil(fk, 0.07, 0.09, mFaro, 0.3, 2.22, -0.7, { seg: 12 }); cil(fk, 0.075, 0.02, m.negro, 0.3, 2.17, -0.7, { seg: 12 });
  tarimaCargada(hk, 0, 1.17, { tipo: 'huacal', y: 0.062 });
  const fkH = movil(hornear(fk, { nombre: 'montacargas' })), hkH = movil(hornear(hk, { nombre: 'horquillas' })); fkH.add(hkH); sombraFalsa(fkH, 2.2, 4.2, 0, 0.3);
  // recorre el pasillo frente a la estantería (se ve de perfil desde la estación)
  const XF = -9.15, Z0 = 14.3; fkH.position.set(XF, 0, Z0); fkH.rotation.y = PI; hkH.position.y = 0.1; scene.add(fkH);

  let tt = 2.2, bip = 0;
  return {
    centro: new THREE.Vector3(-6.5, 1.2, 12.3),
    anim(dt, t, k, ctx) {
      tt += dt * k; const T = 13, f = (tt % T) / T;
      const av = f < 0.34 ? suave(f / 0.34) : f < 0.52 ? 1 : f < 0.86 ? 1 - suave((f - 0.52) / 0.34) : 0;
      const sube = f < 0.3 ? suave(f / 0.3) : f < 0.58 ? 1 : f < 0.88 ? 1 - suave((f - 0.58) / 0.3) : 0;
      fkH.position.z = Z0 - av * 3.4; hkH.position.y = 0.1 + sube * 1.3;
      const enReversa = f > 0.52 && f < 0.86 && k > 0.4;
      mFaro.emissiveIntensity = k > 0.05 ? (Math.sin(t * 10) > 0 ? 2.6 : 0.25) : 0.3;
      if (enReversa && ctx.sonido) { bip -= dt; if (bip <= 0) { bip = 0.75; ctx.sonar('tic', fkH, 0.9); } } else bip = 0;
    },
  };
}

/* ------------------------------------------------------------------ */
/*  2) Maquinado y ensamble                                            */
/* ------------------------------------------------------------------ */
function centroMaquinado(C, conPantalla) {
  const { m, liso, luz, luzFija, torreLuces, pantalla } = C, g = new THREE.Group(), W = 3.0, H = 2.15, D = 2.0, cuerpo = liso('#dfe3e6', 0.42, 0.1), osc = m.grisOsc;
  caja(g, W, 0.25, D, osc, 0, 0.125, 0);
  caja(g, W, H - 0.25, 0.08, cuerpo, 0, 0.25 + (H - 0.25) / 2, -D / 2 + 0.04);
  [-1, 1].forEach((s) => caja(g, 0.08, H - 0.25, D, cuerpo, s * (W / 2 - 0.04), 0.25 + (H - 0.25) / 2, 0));
  caja(g, W, 0.08, D, cuerpo, 0, H - 0.04, 0);
  caja(g, W, 0.6, 0.08, cuerpo, 0, 0.55, D / 2 - 0.04, { r: 0.015 });
  caja(g, W + 0.02, 0.3, 0.1, m.producto, 0, H - 0.15, D / 2 - 0.045, { r: 0.02 });
  caja(g, 0.42, 1.0, 0.08, cuerpo, -W / 2 + 0.21, 1.35, D / 2 - 0.04); caja(g, 0.78, 1.0, 0.08, cuerpo, W / 2 - 0.39, 1.35, D / 2 - 0.04);
  // puerta con ventana
  const px = -0.18; [0.9, 1.8].forEach((y) => caja(g, 1.8, 0.1, 0.07, osc, px, y, D / 2 - 0.01)); [-0.85, 0.85].forEach((dx) => caja(g, 0.1, 1.0, 0.07, osc, px + dx, 1.35, D / 2 - 0.01));
  caja(g, 1.6, 0.8, 0.016, m.vidrio, px, 1.35, D / 2 - 0.01); caja(g, 0.035, 0.42, 0.05, m.aceroPulido, px + 0.78, 1.35, D / 2 + 0.06, { r: 0.012 });
  // interior iluminado
  const mInt = luzFija('#d6e8ff', 0.8); { const q = caja(g, W - 0.24, 1.25, 0.02, mInt, 0, 1.36, -D / 2 + 0.1); q.castShadow = false; }
  caja(g, W - 0.2, 0.06, D - 0.2, liso('#aab0b6', 0.5, 0.4), 0, 0.82, 0);
  caja(g, 1.35, 0.14, 0.72, m.aceroOsc, px, 0.93, 0.05); caja(g, 0.5, 0.16, 0.32, m.fundicion, px, 1.08, 0.05); cil(g, 0.11, 0.2, m.aceroPulido, px, 1.26, 0.05, { seg: 20 });
  caja(g, 0.6, 1.0, 0.34, liso('#c9ced3', 0.45, 0.2), px, 1.5, -0.62);
  // tablero de control
  caja(g, 0.58, 0.76, 0.12, osc, 1.11, 1.42, D / 2 + 0.05, { r: 0.02 });
  let pant = null;
  if (conPantalla) pant = pantalla(g, 0.44, 0.3, 256, 176, (c, w, h, t, k) => {
    c.fillStyle = '#07111c'; c.fillRect(0, 0, w, h); c.fillStyle = '#16314d'; c.fillRect(0, 0, w, 26); c.fillStyle = '#d7e6f7'; c.font = `700 14px ${FUENTE}`; c.textBaseline = 'middle'; c.fillText('CNC 01 · EJE 2207', 8, 14);
    c.fillStyle = k > 0.3 ? '#2fdc6a' : '#ffb020'; c.beginPath(); c.arc(w - 14, 13, 6, 0, 7); c.fill();
    c.font = `600 13px ui-monospace, Menlo, Consolas, monospace`; const n0 = Math.floor(t * 1.5); for (let i = 0; i < 5; i++) { const n = (n0 + i) * 10 + 100; c.fillStyle = i === 2 ? '#ffffff' : '#6f8fb3'; c.fillText(`N${n} G01 X${(42 + Math.sin(n) * 18).toFixed(3)} Z${(-12 - (n % 70) * 0.4).toFixed(3)}`, 8, 44 + i * 19); }
    c.fillStyle = '#16314d'; c.fillRect(8, h - 30, w - 16, 12); c.fillStyle = '#4f9dff'; c.fillRect(8, h - 30, (w - 16) * ((t * 0.07) % 1), 12); c.fillStyle = '#9db7d6'; c.font = `600 11px ${FUENTE}`; c.fillText('Avance del ciclo', 8, h - 9);
  }, 1.11, 1.56, D / 2 + 0.112);
  [-0.14, -0.05, 0.04].forEach((dx, i) => cil(g, 0.022, 0.02, [m.verde, m.blanco, m.amarillo][i], 1.11 + dx, 1.24, D / 2 + 0.115, { eje: 'z', seg: 10 })); cil(g, 0.035, 0.035, m.rojo, 1.11 + 0.17, 1.24, D / 2 + 0.122, { eje: 'z', seg: 12 });
  const torre = torreLuces(g, 1.25, H, 0.55);
  // contenedor de rebaba
  caja(g, 0.8, 0.55, 0.9, m.productoOsc, -W / 2 - 0.5, 0.33, 0.3, { r: 0.03 }); cil(g, 0.02, 0.26, m.acero, -W / 2 - 0.5, 0.72, 0.3, { seg: 9, r2: 0.34 }).rotation.x = PI;
  // husillo (móvil)
  const hus = new THREE.Group(); caja(hus, 0.34, 0.46, 0.36, liso('#c9ced3', 0.45, 0.2), 0, 1.84, 0, { r: 0.02 }); cil(hus, 0.09, 0.2, m.aceroOsc, 0, 1.52, 0, { seg: 14 }); cil(hus, 0.05, 0.08, m.aceroPulido, 0, 1.4, 0, { seg: 12 }); cil(hus, 0.018, 0.13, m.aceroPulido, 0, 1.31, 0, { seg: 8 });
  return { g, hus, torre, pant, px };
}

export function estMaquinado(app, C) {
  const { scene } = app, { m, M, liso, luz, senal, colP, marca, movil } = C, g = new THREE.Group();
  // dos centros de maquinado (frente hacia el pasillo)
  const cn = [centroMaquinado(C, true), centroMaquinado(C, false)], pos = [[8.3, 7.7], [8.3, 3.9]], husH = [];
  cn.forEach((c, i) => { c.g.position.set(pos[i][0], 0, pos[i][1]); c.g.rotation.y = -PI / 2; g.add(c.g);
    const porta = new THREE.Group(); porta.position.copy(c.g.position); porta.rotation.y = -PI / 2; scene.add(porta); const h = movil(hornear(c.hus, { nombre: 'husillo' })); h.position.set(c.px, 0, 0.05); porta.add(h); husH.push(h); });
  // mesa de ensamble 1: motor que se arma
  const mesa1 = M.mesaTrabajo({ ancho: 2.3, fondo: 0.85, alto: 0.9 }); mesa1.position.set(4.35, 0, 8.05); mesa1.rotation.y = PI / 2; g.add(mesa1);
  caja(g, 0.5, 0.012, 1.7, m.hule, 4.35, 0.906, 8.05); [-0.3, 0.3].forEach((dz) => caja(g, 0.3, 0.07, 0.06, m.aceroOsc, 4.35, 0.945, 8.05 + dz));
  // mesa 2: prensa, piezas y gavetas
  const mesa2 = M.mesaTrabajo({ ancho: 2.3, fondo: 0.85, alto: 0.9 }); mesa2.position.set(4.35, 0, 4.9); mesa2.rotation.y = PI / 2; g.add(mesa2);
  [['#1f5fbf', 0], ['#c8281e', 1], ['#e0a80c', 2], ['#1f5fbf', 3]].forEach(([col, i]) => { const z = 4.02 + i * 0.36; caja(g, 0.42, 0.16, 0.3, liso(col, 0.5, 0), 4.6, 0.98, z, { r: 0.012 }); caja(g, 0.36, 0.01, 0.24, liso('#101216', 0.8, 0), 4.6, 1.061, z); for (let k = 0; k < 5; k++) cil(g, 0.022, 0.03, m.acero, 4.5 + (k % 3) * 0.08, 1.07, z - 0.06 + (k % 2) * 0.1, { seg: 8 }); });
  { [[4.12, 5.55, 0.095], [4.2, 5.25, 0.07], [4.05, 5.1, 0.055], [4.28, 4.98, 0.045]].forEach(([x, z, r]) => torno(g, [[r * 0.6, 0], [r, 0], [r, 0.03], [r * 0.6, 0.03], [r * 0.6, 0]], m.aceroPulido, x, 0.9, z, 20)); }
  // prensa de ensamble (base fija)
  const PX = 4.3, PZ = 4.45; caja(g, 0.3, 0.05, 0.34, m.productoOsc, PX, 0.925, PZ, { r: 0.01 }); caja(g, 0.1, 0.62, 0.12, m.productoOsc, PX + 0.14, 1.24, PZ); caja(g, 0.3, 0.14, 0.18, m.producto, PX + 0.02, 1.56, PZ, { r: 0.02 });
  cil(g, 0.055, 0.05, m.aceroOsc, PX - 0.05, 0.975, PZ, { seg: 16 }); cil(g, 0.02, 0.16, m.aceroPulido, PX - 0.05, 1.05, PZ, { seg: 10 });
  const ram = new THREE.Group(); cil(ram, 0.028, 0.3, m.aceroPulido, 0, 0.15, 0, { seg: 12 }); cil(ram, 0.045, 0.03, m.aceroOsc, 0, 0.0, 0, { seg: 12 }); const ramH = movil(hornear(ram, { nombre: 'prensa' })); ramH.position.set(PX - 0.05, 1.32, PZ); scene.add(ramH);
  // tablero de herramientas
  const cvT = lienzo(512, 320, (c, w, h) => { c.fillStyle = '#d9dde1'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(60,66,74,0.35)'; for (let y = 10; y < h; y += 16) for (let x = 10; x < w; x += 16) { c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill(); }
    c.fillStyle = colP; c.fillRect(0, 0, w, 34); c.fillStyle = '#fff'; c.font = `800 20px ${FUENTE}`; c.textBaseline = 'middle'; c.fillText('HERRAMIENTA · ÁREA DE ENSAMBLE', 14, 18);
    const sil = '#243247'; c.fillStyle = sil; c.strokeStyle = sil; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const x = 34 + i * 34, L = 150 - i * 12; c.lineWidth = 9 - i * 0.5; c.beginPath(); c.moveTo(x, 62); c.lineTo(x, 62 + L); c.stroke(); c.beginPath(); c.arc(x, 58, 11 - i * 0.6, 0, 7); c.fill(); c.beginPath(); c.arc(x, 66 + L, 9 - i * 0.5, 0, 7); c.fill(); c.fillStyle = '#d9dde1'; c.beginPath(); c.arc(x, 58, 5 - i * 0.3, 0, 7); c.fill(); c.fillStyle = sil; }
    for (let i = 0; i < 5; i++) { const x = 322 + i * 36; c.fillStyle = ['#c8281e', '#e0a80c', '#c8281e', '#1f5fbf', '#e0a80c'][i]; c.beginPath(); c.roundRect(x - 8, 58, 16, 62, 6); c.fill(); c.fillStyle = '#6d747d'; c.fillRect(x - 2.5, 120, 5, 96 - i * 8); }
    c.fillStyle = sil; c.beginPath(); c.roundRect(40, 248, 150, 22, 6); c.fill(); c.fillRect(176, 238, 46, 42); c.beginPath(); c.roundRect(260, 244, 190, 14, 5); c.fill(); c.beginPath(); c.roundRect(260, 270, 150, 14, 5); c.fill(); c.strokeStyle = sil; c.lineWidth = 7; c.beginPath(); c.arc(470, 262, 16, 0.6, 5.6); c.stroke();
  });
  const mTab = new THREE.MeshStandardMaterial({ map: textura(cvT), roughness: 0.7 }); mTab.name = 'tableroHerramienta';
  { const tb = new THREE.Group(); tb.position.set(5.35, 0, 10.05); tb.rotation.y = PI + 0.5; [-0.9, 0.9].forEach((x) => { caja(tb, 0.05, 2.0, 0.05, m.grisOsc, x, 1.0, 0); caja(tb, 0.05, 0.04, 0.6, m.grisOsc, x, 0.02, 0); }); caja(tb, 1.9, 1.2, 0.03, m.gris, 0, 1.4, 0); plano(tb, 1.84, 1.15, mTab, 0, 1.4, 0.017); g.add(tb); }
  // carro con carcasas en bruto
  { const cx = 6.2, cz = 5.9; caja(g, 0.7, 0.04, 1.0, m.grisOsc, cx, 0.42, cz); caja(g, 0.7, 0.04, 1.0, m.grisOsc, cx, 0.16, cz); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { caja(g, 0.035, 0.95, 0.035, m.grisOsc, cx + a * 0.33, 0.5, cz + b * 0.48); cil(g, 0.05, 0.04, m.hule, cx + a * 0.33, 0.05, cz + b * 0.48, { eje: 'x', seg: 10 }); }); caja(g, 0.035, 0.035, 1.0, m.grisOsc, cx + 0.33, 0.96, cz);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { cil(g, 0.115, 0.3, m.fundicion, cx - 0.16 + k * 0.32, 0.59, cz - 0.32 + i * 0.32, { seg: 14 }); cil(g, 0.075, 0.305, liso('#2a2d31', 0.8, 0.3), cx - 0.16 + k * 0.32, 0.59, cz - 0.32 + i * 0.32, { seg: 12 }); } }
  // tapetes antifatiga y extintor
  [[3.55, 8.05], [3.55, 4.9]].forEach(([x, z]) => caja(g, 0.75, 0.014, 2.0, liso('#1d2024', 0.9, 0), x, 0.007, z)); [7.05].forEach((x) => [7.7, 3.9].forEach((z) => caja(g, 0.9, 0.014, 1.9, liso('#1d2024', 0.9, 0), x - 0.42, 0.007, z)));
  { const e = M.extintor(); e.position.set(10.3, 0, 9.9); g.add(e); senal(g, 'lentes', 0.42, 5.34, 2.25, 10.02, PI + 0.5); }
  scene.add(hornear(g, { nombre: 'maquinado', global: true }));

  // motor que se arma pieza por pieza (una sola malla, animada en la GPU)
  M.calidad('ligero'); const motor = M.motorElectrico({ color: colP, marca }); motor.scale.setScalar(1.55); motor.position.set(4.35, 0.985, 8.05);
  const ex = hornearExplosivo(motor, { escala: 0.5 }); scene.add(ex.malla); ex.set(0.75); C.detalle(ex.malla, new THREE.Vector3(4.35, 1, 8.05), 24);
  { const q = C.sombraFalsa(scene, 0.7, 1.3, 4.35, 8.05, 0.916); q.material = q.material.clone(); q.material.opacity = 0.7; }

  let tt = 0, golpe = false, armado = false;
  return {
    centro: new THREE.Vector3(5.2, 1.2, 6.6),
    anim(dt, t, k, ctx) {
      tt += dt * k;
      // husillos: recorrido de corte
      husH.forEach((h, i) => { const a = tt * (i ? 0.7 : 0.9) + i * 2; h.position.x = cn[i].px + Math.sin(a) * 0.3 * Math.min(1, k * 2 + 0.0); h.position.z = 0.05 + Math.sin(a * 1.7) * 0.12; h.position.y = -0.045 + Math.abs(Math.sin(a * 0.5)) * 0.06; });
      cn.forEach((c, i) => c.torre.set(0, k < 0.3 ? 1 : 0, k >= 0.3 ? 1 : 0));
      if (cn[0].pant && k > 0.02 && ctx.cuadroLento) cn[0].pant.pintar(tt, k);
      // prensa
      const fp = (tt % 3.2) / 3.2, baja = fp < 0.25 ? suave(fp / 0.25) : fp < 0.4 ? 1 : fp < 0.6 ? 1 - suave((fp - 0.4) / 0.2) : 0; ramH.position.y = 1.32 - baja * 0.19;
      if (fp > 0.25 && fp < 0.4) { if (!golpe && k > 0.5) { golpe = true; ctx.sonar('encaje', ramH, 0.5); } } else golpe = false;
      // motor: abierto → armado → abierto
      const T = 13, f = (tt % T) / T, e = f < 0.38 ? 1 - suave(f / 0.38) : f < 0.66 ? 0 : f < 0.84 ? suave((f - 0.66) / 0.18) : 1;
      ex.set(0.75 * e + 0.0);
      if (f >= 0.38 && f < 0.66) { if (!armado && k > 0.5) { armado = true; ctx.sonar('encaje', ex.malla, 0.8); } } else armado = false;
    },
  };
}

/* ------------------------------------------------------------------ */
/*  3) Línea de producción                                             */
/* ------------------------------------------------------------------ */
export function estLinea(app, C) {
  const { scene } = app, { m, M, liso, luz, luzFija, senal, primario, movil, torreLuces, geoMotorSimple, MAT_HORNEADO } = C, g = new THREE.Group();
  const BX = -4.9, BZ = -0.2, L = 9.0, ALTO = 0.85, V = 0.3;
  // banda transportadora (la banda se mueve con su textura)
  const cinta = M.cintaTransportadora({ largo: L, ancho: 0.7, alto: ALTO, velocidad: V }); cinta.position.set(BX, 0, BZ); cinta.rotation.y = PI / 2;
  const banda = cinta.getObjectByName('banda'); if (banda) { cinta.remove(banda); const pb = new THREE.Group(); pb.position.copy(cinta.position); pb.rotation.y = PI / 2; pb.add(banda); banda.castShadow = true; scene.add(pb); }
  g.add(cinta);
  const loc = new THREE.Group(); loc.position.set(BX, 0, BZ); loc.rotation.y = PI / 2; g.add(loc);         // coordenadas locales de la línea: +X = sentido de avance
  // cabinas de entrada y salida
  [-1, 1].forEach((s) => { const x = s * (L / 2 - 0.55); caja(loc, 1.1, 0.08, 1.1, m.blanco, x, ALTO + 0.72, 0, { r: 0.02 }); [-1, 1].forEach((k) => { caja(loc, 1.1, 0.72, 0.05, m.blanco, x, ALTO + 0.36, k * 0.525); caja(loc, 0.06, ALTO + 0.72, 0.06, m.grisOsc, x - 0.5, (ALTO + 0.72) / 2, k * 0.525); caja(loc, 0.06, ALTO + 0.72, 0.06, m.grisOsc, x + 0.5, (ALTO + 0.72) / 2, k * 0.525); }); caja(loc, 1.12, 0.1, 1.12, m.producto, x, ALTO + 0.81, 0, { r: 0.02 }); caja(loc, 0.04, 0.5, 0.95, m.hule, x - s * 0.53, ALTO + 0.5, 0); });
  // arco de lectura
  const XA = 1.7; [-1, 1].forEach((k) => caja(loc, 0.08, 1.75, 0.08, m.grisOsc, XA, 0.875, k * 0.56)); caja(loc, 0.14, 0.12, 1.2, m.grisOsc, XA, 1.72, 0, { r: 0.02 });
  const mArco = luz(primario, 0.5); { const q = caja(loc, 0.05, 0.03, 0.9, mArco, XA, 1.65, 0); q.castShadow = false; }
  caja(loc, 0.05, 0.3, 0.42, m.negro, XA, 1.42, -0.86, { r: 0.01 });
  // estación de trabajo del operador (lado del pasillo)
  caja(loc, 0.9, 0.04, 0.5, m.madera, -2.2, 0.92, 0.95); [-0.4, 0.4].forEach((dx) => [0.76, 1.14].forEach((dz) => caja(loc, 0.04, 0.9, 0.04, m.grisOsc, -2.2 + dx, 0.45, dz))); caja(loc, 0.22, 0.13, 0.16, liso('#1f5fbf', 0.5, 0), -2.45, 1.005, 0.82, { r: 0.01 }); caja(loc, 0.22, 0.13, 0.16, liso('#c8281e', 0.5, 0), -2.2, 1.005, 0.82, { r: 0.01 }); caja(loc, 0.3, 0.012, 0.22, m.hule, -1.95, 0.946, 1.0);
  // base del robot, cerca de seguridad y gabinete
  const RX = -6.15, RZ = 0.6;
  caja(g, 0.55, 0.42, 0.55, m.grisOsc, RX, 0.21, RZ, { r: 0.02 }); cil(g, 0.24, 0.16, m.naranja, RX, 0.5, RZ, { seg: 20 });
  { const mMalla = M.mat.malla('#16181c', 0.05), xf = -7.45; for (let i = 0; i <= 5; i++) caja(g, 0.06, 2.0, 0.06, m.amarillo, xf, 1.0, -2.4 + i * 1.2);
    for (let i = 0; i < 5; i++) { const p = plano(g, 1.14, 1.72, mMalla, xf, 1.06, -1.8 + i * 1.2, { ry: PI / 2 }); p.castShadow = false; } [0.2, 1.92].forEach((y) => caja(g, 0.04, 0.04, 6.0, m.amarillo, xf, y, 0.6)); }
  caja(g, 0.7, 1.7, 0.42, liso('#d3d6d4', 0.48, 0.1), -7.0, 0.95, -3.4, { r: 0.015 }); caja(g, 0.7, 0.1, 0.42, m.grisOsc, -7.0, 0.05, -3.4);
  const mPil = [luzFija('#2fdc6a', 1.2), luz('#ffb020', 0.2)]; mPil.forEach((mt, i) => { const q = cil(g, 0.022, 0.02, mt, -6.65 - 0.006, 1.45, -3.5 + i * 0.1, { eje: 'x', seg: 10 }); q.position.x = -6.64; q.castShadow = false; });
  // barandal hacia el pasillo y tarima de producto empacado al final
  { const b = M.barandal({ largo: 3.0 }); b.position.set(-3.25, 0, -2.9); b.rotation.y = PI / 2; g.add(b); const b2 = M.barandal({ largo: 3.0 }); b2.position.set(-3.25, 0, 3.4); b2.rotation.y = PI / 2; g.add(b2); }
  C.tarimaCargada(g, -4.9, -5.85, { tipo: 'cajas', capas: 2, envuelta: false, ry: PI / 2 });
  const torre = torreLuces(g, -4.2, 2.58, 3.75);
  senal(g, 'precaucion', 0.4, -7.41, 1.5, 0.6, PI / 2);
  scene.add(hornear(g, { nombre: 'linea', global: true }));

  // equipos sobre la banda (instanciados)
  const N = 8, S = (L - 0.3) / N, gm = geoMotorSimple(), im = new THREE.InstancedMesh(gm, MAT_HORNEADO, N); im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; im.name = 'equiposEnLinea';
  const porta = new THREE.Group(); porta.position.set(BX, 0, BZ); porta.rotation.y = PI / 2; porta.add(im); scene.add(porta); const o = new THREE.Object3D();
  // robot articulado
  const L1 = 0.85, L2 = 0.8, SH = 0.95, rob = new THREE.Group(); rob.position.set(RX, 0.58, RZ); scene.add(rob);
  const parte = (fn) => { const q = new THREE.Group(); fn(q); return movil(hornear(q, { nombre: 'robot' })); };
  const j1 = parte((q) => { cil(q, 0.2, 0.2, m.naranja, 0, 0.1, 0, { seg: 18 }); caja(q, 0.3, 0.34, 0.26, m.naranja, 0, 0.3, 0, { r: 0.03 }); cil(q, 0.13, 0.36, m.negro, 0, SH - 0.58, 0, { eje: 'z', seg: 16 }); }); rob.add(j1);
  const j2 = parte((q) => { caja(q, 0.17, L1, 0.15, m.naranja, 0, L1 / 2, 0, { r: 0.03 }); cil(q, 0.11, 0.3, m.negro, 0, L1, 0, { eje: 'z', seg: 16 }); }); j2.position.y = SH - 0.58; j1.add(j2);
  const j3 = parte((q) => { caja(q, 0.13, L2, 0.12, m.naranja, 0, L2 / 2, 0, { r: 0.025 }); cil(q, 0.08, 0.2, m.negro, 0, L2, 0, { eje: 'z', seg: 14 }); cil(q, 0.03, L2 * 0.7, m.negro, 0.09, L2 * 0.5, 0.0, { seg: 8 }); }); j3.position.y = L1; j2.add(j3);
  const j4 = parte((q) => { cil(q, 0.055, 0.1, m.grisOsc, 0, 0.05, 0, { seg: 12 }); caja(q, 0.16, 0.05, 0.1, m.aceroOsc, 0, 0.12, 0); [-1, 1].forEach((s) => caja(q, 0.025, 0.14, 0.07, m.aceroPulido, s * 0.065, 0.21, 0)); }); j4.position.y = L2; j3.add(j4);
  const HERR = 0.28, xRobot = -(RZ - BZ), dBanda = BX - RX;      // el robot en coordenadas de la línea
  function posar(tx, ty, tz) {   // lleva la punta de la herramienta a (tx, ty, tz) relativo a la base del robot, apuntando hacia abajo
    const yaw = Math.atan2(-tz, tx), d = Math.hypot(tx, tz), h = ty + HERR - SH, r = Math.min(L1 + L2 - 0.02, Math.hypot(d, h)), phi = Math.atan2(d, h);
    const b = Math.acos(clamp((r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1)), s = phi - Math.atan2(L2 * Math.sin(b), L1 + L2 * Math.cos(b));
    j1.rotation.y = yaw; j2.rotation.z = -s; j3.rotation.z = -b; j4.rotation.z = -(PI - s - b);
  }
  let tt = 0, uPrev = 0, aPrev = 0;
  const colocar = () => { for (let i = 0; i < N; i++) { const x = -L / 2 + 0.15 + ((i * S + tt * V) % (L - 0.3)); o.position.set(x, ALTO + 0.002, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; };
  colocar(); posar(dBanda * 0.72, 1.55, 0);
  return {
    centro: new THREE.Vector3(BX, 1.2, 0.4),
    anim(dt, t, k, ctx) {
      const vel = 0.25 + 0.75 * k; tt += dt * vel; cinta.userData.velocidad = V * vel; cinta.userData.actualizar(dt); colocar();
      // fase del equipo más cercano al robot
      const u = (((tt * V - (xRobot + L / 2 - 0.15)) / S) % 1 + 1) % 1, off = (u < 0.5 ? u : u - 1) * S;      // metros respecto al robot (+ = ya pasó)
      const cerca = 1 - suave(Math.abs(off) / 0.34), baja = cerca * (0.3 + 0.7 * k);
      posar(dBanda, 1.62 - baja * 0.45, -clamp(off, -0.36, 0.36) * (1 - suave((Math.abs(off) - 0.3) / 0.18)));
      if (u < uPrev && k > 0.5) ctx.sonar('encaje', rob, 0.35); uPrev = u;
      // arco de lectura
      const ua = (((tt * V - (XA + L / 2 - 0.15)) / S) % 1 + 1) % 1, da = Math.min(ua, 1 - ua) * S; mArco.emissiveIntensity = 0.5 + 2.6 * (1 - suave(da / 0.3));
      if (ua < aPrev && k > 0.5) ctx.sonar('tic', im, 0.8); aPrev = ua;
      torre.set(0, 0, 0.5 + 0.5 * k); mPil[1].emissiveIntensity = Math.sin(t * 3) > 0.6 ? 1.6 : 0.2;
    },
  };
}
