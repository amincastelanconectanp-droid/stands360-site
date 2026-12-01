/* =====================================================================
   PRODUCTO POR DENTRO · Showroom virtual con vista explosionada
   STANDS 360 · Experiencias
   Una sola escena y tres modos (los da el kit): lentes Meta Quest,
   pantalla táctil / computadora y espectador (pantalla de atracción).
   Todo el contenido sale de config.js.
   ===================================================================== */
import * as THREE from 'three';
import { experiencia } from '../kit/s360vr.js';
import { crearShowroom, texPunto } from './escena.js';
import { crearProducto, crearVitrina, MODELOS } from './producto.js';
import { crearInterfaz, crearEspectador, crearConsolaVR, ICONO } from './interfaz.js';

const CFG = window.S360_CONFIG || {};
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), envolver = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const SOLO_ESPECTADOR = /[?&]espectador=1/.test(location.search);
const SR = CFG.showroom = Object.assign({ productos: ['motor', 'bomba', 'valvula'], tamanoInicial: 'ampliado', giroAutomatico: true, reflejoPiso: true, textoInicio: 'Toca cualquier componente para descubrirlo.', textoCompleto: '¡Descubriste todos los componentes!', etiquetaContador: 'Componentes descubiertos' }, CFG.showroom || {});
const GU = CFG.guiado = Object.assign({ segundos: 60, voz: false, idiomaVoz: 'es-MX', enAtraccion: true }, CFG.guiado || {});
if (/[?&]voz=1/.test(location.search)) GU.voz = true;
if (SOLO_ESPECTADOR) document.documentElement.classList.add('vrp-solo-espectador');

/* Estado de la experiencia */
const E = {
  app: null, sala: null, ui: null, esp: null, consola: null, prods: [], porId: new Map(), actual: null, ocupado: false, kSwap: 1,
  giro: 0.55, velGiro: 0, giroMeta: null, kAuto: 0, autoGiro: !!SR.giroAutomatico, elev: 0.13, zoom: 1, zoomMeta: 1, tUltToque: -99,
  tam: SR.tamanoInicial === 'real' ? 'real' : 'ampliado', escala: 1, escalaMeta: 1, hPed: 0.8, hPedMeta: 0.8,
  cam: { dist: 4, ty: 1.3, ox: 0, oy: 0, listo: false }, guiado: null, ses: null, extra: null, permiteFantasma: false,
  torna: null, escalaG: null, rotulo: null, panelVR: null, confeti: null, vrGiro: false,
};

const arrancar = () => experiencia({
  config: CFG,

  /* ------------------------------------------------------------------ */
  /*  Se ejecuta UNA vez: arma el showroom                               */
  /* ------------------------------------------------------------------ */
  construir(app) {
    E.app = app; const { scene } = app;
    const sala = E.sala = crearShowroom(app, app.config);
    app.inicio({ x: 0, z: 2.45, giro: 0 });
    app.nav.zona({ x1: -4.2, z1: -3.6, x2: 4.2, z2: 4.2 });
    app.nav.obstaculo({ x1: -1, z1: -1, x2: 1, z2: 1 }, 0);

    /* Plato giratorio del pedestal central */
    E.torna = new THREE.Group(); E.torna.name = 'torna'; E.escalaG = new THREE.Group(); E.torna.add(E.escalaG); scene.add(E.torna);

    /* Productos */
    const ids = (SR.productos || []).filter((id, i, a) => MODELOS.includes(id) && CFG.productos && CFG.productos[id] && a.indexOf(id) === i).slice(0, 6);
    if (!ids.length) ids.push('motor');
    ids.forEach((id) => {
      const def = (CFG.productos && CFG.productos[id]) || {}, P = crearProducto(id, def, app.config); if (!P) return;
      const mayor = Math.max(P.tam.x, P.tam.y, P.tam.z);
      P.escalaAmp = def.escalaAmpliada > 0 ? def.escalaAmpliada : +(1.15 / mayor).toFixed(2);
      P.imagen = def.miniatura || `../kit/img/prod-${id}.webp`;
      P.celebrado = false;
      P.vit = crearVitrina(id, def, app.config); sala.grupo.add(P.vit.grupo);
      P.etq = app.ui.etiqueta({ texto: P.nombre, alto: 0.075 }); sala.reflejo.ocultar(P.etq.objeto); P.etq.objeto.raycast = () => {};
      app.interact.add(P.vit.grupo, { label: 'Ver ' + P.nombre.toLowerCase(), onSelect: () => elegirProducto(id) });
      // Cada componente se puede señalar (láser con lentes). En pantalla lo resuelve la capa de gestos.
      P.piezas.forEach((p) => {
        p.mallas.forEach((me) => { const r0 = me.raycast; me.raycast = function (rc, hits) { if (!E.permiteFantasma && P.esFantasma(p)) return; r0.call(this, rc, hits); }; });
        app.interact.add(p.obj, { label: p.info.nombre, sonido: false, onSelect: () => elegirPieza(P, p), onHover: () => { if (E.actual === P) P.sobre(p); }, onHoverEnd: () => { if (P.estado.sobre === p) P.sobre(null); } });
      });
      E.prods.push(P); E.porId.set(id, P);
    });
    sala.ranuras.forEach((r) => { app.nav.obstaculo({ x1: r.x - 0.6, z1: r.z - 0.6, x2: r.x + 0.6, z2: r.z + 0.6 }, 0); });

    /* Rótulo 3D del componente señalado */
    E.rotulo = app.ui.etiqueta({ texto: ' ', alto: 0.06 }); E.rotulo.objeto.visible = false; E.rotulo.objeto.material.depthTest = false; E.rotulo.objeto.renderOrder = 30; E.rotulo.objeto.raycast = () => {}; sala.reflejo.ocultar(E.rotulo.objeto);

    /* Interfaz */
    E.ui = crearInterfaz(app, app.config, { control, producto: elegirProducto, pista, terminar, cerrarFicha: () => { deseleccionar(); E.ui.cerrarFicha(); } });
    E.esp = crearEspectador(app, app.config);
    E.consola = crearConsolaVR(app, app.config, { control, siguiente: () => { const s = siguienteDe(E.actual); if (s) elegirProducto(s.id); }, terminar }); sala.reflejo.ocultar(E.consola.grupo);
    E.confeti = crearConfeti(scene);
    prepararGestos(app); prepararVR(app);

    montar(E.prods[0], true); acomodar();

    /* Cámara espectadora: órbita lenta alrededor del pedestal central */
    const ruta = [[-0.78, 3.0, 1.55], [-0.42, 2.7, 1.95], [0, 2.95, 1.6], [0.42, 2.65, 2.0], [0.78, 3.0, 1.55], [0.4, 3.3, 1.75], [0, 3.1, 2.05], [-0.4, 3.3, 1.7]].map(([a, r, y]) => ({ pos: [Math.sin(a) * r * 1.22, y, Math.cos(a) * r * 1.22], mira: [0, 1.42, 0] }));
    app.espectador.ruta(ruta, { segundosPorTramo: 6.5 });

    /* Guardado: la partida que escribe el kit lleva además lo que vio el visitante */
    const guardar = app.datos.savePlay; app.datos.savePlay = (o) => { const x = E.extra; E.extra = null; return guardar(x ? { ...o, ...x } : o); };
    window.addEventListener('pagehide', () => { if (app.sesion.activa && E.ses) guardar({ modo: app.modo, motivo: 'cierre', duracion: Math.round(app.sesion.transcurrido), ...resumenSesion() }); });

    app.on('restablecer', restablecerTodo);
    app.on('modo', ({ modo }) => {
      document.documentElement.classList.toggle('vrp-espera', modo === 'espera');
      if (modo !== 'pantalla') { app.camera.clearViewOffset(); app.camera.updateProjectionMatrix(); E.cam.listo = false; E.ui.mostrar(false); }
      E.consola.mostrar(modo === 'vr');
      if (modo === 'espera') programarAtraccion();
    });
    document.documentElement.classList.add('vrp-espera');
    app.onUpdate(cuadro);
    programarAtraccion();
    window.VRP = depuracion();
  },

  /* ------------------------------------------------------------------ */
  /*  Cada visitante                                                     */
  /* ------------------------------------------------------------------ */
  alIniciar(app, { modo, visitante }) {
    detenerGuiado(true); restablecerTodo();
    E.ses = { vistos: new Set([E.actual.id]), guiados: 0 };
    E.tUltToque = app.tiempo;
    E.ui.mostrar(modo === 'pantalla'); E.esp.mostrar(false); E.consola.mostrar(modo === 'vr');
    refrescar(); E.ui.fichaIntro(E.actual);
    if (modo === 'vr') { panelVR({ etiqueta: app.config.marca.nombre, titulo: E.actual.nombre, texto: E.actual.resumen + '\nApunta a cualquier componente y presiona el gatillo. Botón lateral: gira el producto.' }); }
    const nombre = visitante && visitante.nombre ? String(visitante.nombre).trim().split(/\s+/)[0] : '';
    if (nombre) app.ui.toast(`Bienvenido, ${nombre}.`, { ms: 2600 });
  },

  alTerminar(app) {
    detenerGuiado(true); E.extra = resumenSesion(); E.ses = null;
    E.ui.mostrar(false); cerrarPanelVR(); deseleccionar();
  },
});

/* ==================================================================== */
/*  Productos: montar en el centro y acomodar los demás                  */
/* ==================================================================== */
function escalaDe(P) { return E.tam === 'real' ? 1 : P.escalaAmp; }
function montar(P, inmediato) {
  E.actual = P; E.escalaG.add(P.modelo);
  E.escalaMeta = escalaDe(P); E.hPedMeta = P.huella.alto * E.escalaMeta > 1.3 ? 0.16 : 0.8;
  if (inmediato) { E.escala = E.escalaMeta; E.hPed = E.hPedMeta; }
  if (E.ses) E.ses.vistos.add(P.id);
}
function acomodar() {
  const otros = E.prods.filter((p) => p !== E.actual), sala = E.sala;
  sala.ranuras.forEach((r, i) => {
    const P = otros[i]; r.pedestal.grupo.visible = !!P; r.prod = P || null; if (!P) return;
    const v = P.vit, h = r.pedestal.alto; v.grupo.visible = true; v.grupo.position.set(r.x, h, r.z); v.grupo.rotation.y = (r.x < 0 ? 0.75 : -0.75) + (P.id === 'valvula' ? Math.PI / 2 : 0); v.escalaBase = v.escala; v.grupo.scale.setScalar(v.escala);
    r.pedestal.sombra(v.tam.x * v.escala * 1.5, v.tam.z * v.escala * 1.5, 0.75);
    P.etq.objeto.visible = true; P.etq.objeto.position.set(r.x, h + v.tam.y * v.escala + 0.17, r.z);
  });
  E.actual.vit.grupo.visible = false; E.actual.etq.objeto.visible = false;
}
function siguienteDe(P) { const i = E.prods.indexOf(P); for (let k = 1; k < E.prods.length; k++) { const Q = E.prods[(i + k) % E.prods.length]; if (!Q.completo) return Q; } return E.prods.length > 1 && !E.ses ? E.prods[(i + 1) % E.prods.length] : null; }

function elegirProducto(id, { inmediato = false, alTerminar } = {}) {
  const N = E.porId.get(id), app = E.app; if (!N || N === E.actual || E.ocupado) return false;
  if (E.guiado && !E.guiado.atraccion) detenerGuiado(true);
  const A = E.actual; E.ocupado = true; deseleccionar(); E.ui.cerrarFicha(); cerrarPanelVR();
  const cambiar = () => { A.restablecer(false); E.escalaG.remove(A.modelo); montar(N, false); E.escala = E.escalaMeta; E.hPed += (E.hPedMeta - E.hPed) * 0.999; acomodar(); E.giro = 0.55; E.velGiro = 0; E.giroMeta = null; E.zoomMeta = 1; E.elev = 0.13; refrescar(); };
  const listo = () => { E.ocupado = false; E.kSwap = 1; if (E.ses) { E.ui.fichaIntro(N); if (app.enVR) panelVR({ etiqueta: app.config.marca.nombre, titulo: N.nombre, texto: N.resumen }); } app.sombras.actualizar(); if (alTerminar) alTerminar(); };
  if (inmediato) { cambiar(); listo(); return true; }
  app.audio.play('whoosh');
  app.tween({ dur: 0.3, facil: 'entradaSalida', onUpdate: (k) => { E.kSwap = 1 - k; }, onDone: () => { cambiar(); app.tween({ dur: 0.55, facil: 'salida', onUpdate: (k) => { E.kSwap = k; }, onDone: listo }); } });
  return true;
}

/* ==================================================================== */
/*  Controles                                                           */
/* ==================================================================== */
function control(id) {
  const app = E.app, P = E.actual; if (!P || E.ocupado) return; tocar();
  if (id === 'guiado') { if (E.guiado) { detenerGuiado(); app.ui.toast('Recorrido detenido. Ahora explora a tu ritmo.', { ms: 2200 }); } else iniciarGuiado(); return; }
  if (E.guiado) return;
  if (id === 'explotar') { P.explotar(!P.explotado); app.audio.play('whoosh'); if (P.explotado && P.estado.funcionando && P.flujo) app.ui.toast('El flujo se muestra con el equipo armado.', { ms: 2400 }); }
  else if (id === 'rayos') { P.rayosX(!P.estado.xray); app.audio.play('clic'); }
  else if (id === 'funcionar') {
    P.funcionar(!P.estado.funcionando); app.audio.play(P.estado.funcionando ? 'inicio' : 'clic');
    if (P.estado.funcionando && !P.explotado && !P.estado.xray && (P.def.rayosX || []).length) { P.rayosX(true); app.ui.toast('Activamos los rayos X para que veas el mecanismo por dentro.', { ms: 3000 }); }
  }
  else if (id === 'girar') { E.autoGiro = !E.autoGiro; E.tUltToque = -99; app.audio.play('clic'); }
  else if (id === 'tamano') {
    E.tam = E.tam === 'real' ? 'ampliado' : 'real'; E.escalaMeta = escalaDe(P); E.hPedMeta = P.huella.alto * E.escalaMeta > 1.3 ? 0.16 : 0.8; app.audio.play('whoosh');
    const cm = Math.round(Math.max(P.tam.x, P.tam.y, P.tam.z) * 100), dim = P.tam.y >= Math.max(P.tam.x, P.tam.z) ? 'de alto' : 'de largo';
    app.ui.toast(E.tam === 'real' ? `Tamaño real (escala 1:1): mide ${cm} cm ${dim}.` : `${textoEscala(P.escalaAmp, true)} para ver cada detalle.`, { ms: 3000 });
  }
  refrescar();
}
function textoEscala(s, largo) { if (Math.abs(s - 1) < 0.02) return largo ? 'Tamaño real' : '1:1'; if (s > 1) return largo ? `Ampliado ${+s.toFixed(1)} veces` : `${+s.toFixed(1)}×`; const d = +(1 / s).toFixed(1); return largo ? `Reducido a escala 1:${d}` : `1:${d}`; }
function pista() { const P = E.actual; if (!P || E.guiado) return; tocar(); P.pista(3); if (!P.explotado) { P.explotar(true); } const faltanFantasma = P.piezas.some((p) => !p.descubierta && P.estado.xray && p.xray); E.app.ui.toast(faltanFantasma ? 'Los que brillan te faltan. Apaga los rayos X para tocar la carcasa.' : 'Los componentes que brillan son los que te faltan.', { ms: 2800 }); refrescar(); }
function terminar() { const app = E.app; if (app.sesion.activa) app.sesion.terminar('completado'); }
function tocar() { E.tUltToque = E.app.tiempo; E.app.emit('actividad'); }
function deseleccionar() { if (E.actual) { E.actual.seleccionar(null); E.actual.sobre(null); } if (E.rotulo) E.rotulo.objeto.visible = false; }

/** Actualiza botones, contador y lista de productos. */
function refrescar() {
  const P = E.actual, ui = E.ui, app = E.app; if (!P) return; const st = P.estado, g = !!E.guiado;
  ui.boton('explotar', { activo: P.explotado, texto: P.explotado ? 'Armar' : 'Explotar', icono: P.explotado ? ICONO.armar : ICONO.explotar, deshabilitado: g });
  ui.boton('rayos', { activo: st.xray, deshabilitado: g }); ui.boton('funcionar', { activo: st.funcionando, deshabilitado: g });
  ui.boton('girar', { activo: E.autoGiro, deshabilitado: g }); ui.boton('tamano', { activo: false, nota: textoEscala(escalaDe(P)), deshabilitado: g });
  ui.boton('guiado', { activo: g, texto: g ? 'Detener' : 'Guiado', icono: g ? ICONO.detener : ICONO.guiado });
  ui.progreso(P.descubiertas, P.total);
  ui.productos(E.prods.map((p) => ({ id: p.id, nombre: p.nombre, corto: p.def.nombreCorto, total: p.total, descubiertas: p.descubiertas, imagen: p.imagen })), P.id);
  const c = E.consola; c.boton('explotar', { activo: P.explotado, texto: P.explotado ? 'Armar' : 'Explotar', apagado: g }); c.boton('rayos', { activo: st.xray, apagado: g }); c.boton('funcionar', { activo: st.funcionando, apagado: g }); c.boton('girar', { activo: E.autoGiro, apagado: g }); c.boton('tamano', { texto: 'Tamaño ' + textoEscala(escalaDe(P)), apagado: g }); c.boton('guiado', { activo: g, texto: g ? 'Detener recorrido' : 'Recorrido guiado' }); c.boton('siguiente', { apagado: E.prods.length < 2 });
  if (app.sesion.activa) app.hud.set(app.enVR ? { texto: `${SR.etiquetaContador} ${P.descubiertas} de ${P.total}`, progreso: P.descubiertas / P.total } : { texto: !app.config.sesion.duracion && ui.columna ? app.config.marca.nombre : '', progreso: null });
}

/* ==================================================================== */
/*  Componentes                                                         */
/* ==================================================================== */
function elegirPieza(P, p, { deGuiado = false } = {}) {
  const app = E.app; if (!P || !p || P !== E.actual || E.ocupado) return; if (E.guiado && !deGuiado) return;
  const cuenta = !!E.ses, nueva = cuenta ? P.descubrir(p) : false;
  P.seleccionar(p); E.rotulo.set(p.info.nombre); E.rotulo.objeto.visible = true;
  if (!deGuiado) { tocar(); app.audio.play(nueva ? 'encaje' : 'clic'); if (nueva) app.haptic('ambas', 0.5, 40); }
  if (E.ses) {
    if (!deGuiado) { E.ui.fichaComponente(P, p, nueva); if (app.enVR) panelVR({ etiqueta: `${P.nombre} · ${P.descubiertas} de ${P.total}`, titulo: p.info.nombre, texto: p.info.descripcion + (p.info.beneficio ? '\nBeneficio: ' + p.info.beneficio : '') }); }
    refrescar();
    if (P.completo && !P.celebrado && !deGuiado) { P.celebrado = true; setTimeout(() => { if (E.ses && E.actual === P) celebrar(P); }, 1300); }
  }
}
function celebrar(P) {
  const app = E.app; deseleccionar(); P.explotar(false);
  E.confeti.lanzar(0, E.hPed + P.huella.alto * E.escala * 0.6, 0, app.config.marca.colores); app.audio.play('exito'); setTimeout(() => app.audio.play('encaje'), 260); app.haptic('ambas', 0.9, 160);
  const sig = siguienteDe(P), todos = E.prods.every((x) => x.completo);
  E.ui.fichaResumen(P, { siguiente: sig, todos });
  if (app.enVR) panelVR({ etiqueta: SR.textoCompleto, titulo: P.nombre, texto: P.especificaciones.map(([k, v]) => `${k}: ${v}`).join('\n'), botones: [sig ? { texto: 'Ver ' + sig.nombre.toLowerCase(), onClick: () => elegirProducto(sig.id) } : { texto: 'Terminar', onClick: terminar }, { texto: 'Seguir', primario: false, onClick: () => cerrarPanelVR() }] });
  refrescar();
}

/* Panel de ficha dentro del visor */
function panelVR(o) { const app = E.app; if (!app.enVR) return; const op = { etiqueta: '', titulo: '', texto: '', botones: [], ...o }; if (E.panelVR) E.panelVR.set(op); else { E.panelVR = app.ui.panel({ ...op, ancho: 0.86, posicion: [1.28, 1.52, 0.55] }); E.sala.reflejo.ocultar(E.panelVR.objeto); } }
function cerrarPanelVR() { if (E.panelVR) { E.panelVR.cerrar(); E.panelVR = null; } }

/* ==================================================================== */
/*  Modo guiado / atracción                                              */
/* ==================================================================== */
function decir(texto, etiqueta) {
  const g = E.guiado; if (!texto) return;
  if (g && g.atraccion) { if (SOLO_ESPECTADOR) E.esp.subtitulo(texto, etiqueta); } else { E.ui.subtitulo(texto, etiqueta); if (E.app.enVR) panelVR({ etiqueta: 'Recorrido guiado', titulo: etiqueta || '', texto }); }
  if (GU.voz && (!g || !g.atraccion || SOLO_ESPECTADOR) && 'speechSynthesis' in window) {
    try { const ss = window.speechSynthesis; ss.cancel(); const u = new SpeechSynthesisUtterance(texto); u.lang = GU.idiomaVoz || 'es-MX'; const vs = ss.getVoices() || [], v = vs.find((x) => x.lang === u.lang) || vs.find((x) => /^es/i.test(x.lang)); if (v) u.voice = v; u.rate = 1; ss.speak(u); } catch (e) { /* sin voz en este equipo */ }
  }
}
function callar() { E.ui.subtitulo(null); E.esp.subtitulo(null); try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { /* */ } }
function orientarA(P, p) {
  const v = p.centro.clone(); if (p.directa) v.addScaledVector(p.explode, P.def.apertura == null ? 0.65 : P.def.apertura); v.add(P.modelo.position);
  if (Math.hypot(v.x, v.z) < 0.035) return; const meta = 0.5 - Math.atan2(v.x, v.z); E.giroMeta = E.giro + envolver(meta - E.giro);
}
function iniciarGuiado({ atraccion = false } = {}) {
  const P = E.actual, app = E.app; if (!P) return; detenerGuiado(true);
  const R = P.def.recorrido || {}, pasos = (R.pasos || []).map((s) => ({ p: P.pieza(s.pieza), texto: s.texto })).filter((s) => s.p);
  const T = Math.max(20, GU.segundos || 60), tIni = 5.5, tFin = 9.5, d = Math.max(3.5, (T - tIni - tFin) / Math.max(1, pasos.length)), ev = [];
  ev.push({ en: 0, fn: () => { deseleccionar(); E.ui.cerrarFicha(); P.explotar(false); P.rayosX(false); P.funcionar(false); decir(R.inicio || `Conoce por dentro: ${P.nombre}.`, P.nombre); if (SOLO_ESPECTADOR) E.esp.titulo(P.nombre); } });
  ev.push({ en: 2.4, fn: () => { P.explotar(true); app.audio.play('whoosh'); } });
  pasos.forEach((s, i) => ev.push({ en: tIni + i * d, fn: () => { elegirPieza(P, s.p, { deGuiado: true }); if (!E.ses) { P.seleccionar(s.p); E.rotulo.set(s.p.info.nombre); E.rotulo.objeto.visible = true; } orientarA(P, s.p); decir(s.texto, s.p.info.nombre); app.audio.play('tic'); } }));
  const tc = tIni + pasos.length * d;
  ev.push({ en: tc, fn: () => { deseleccionar(); E.giroMeta = null; P.explotar(false); app.audio.play('whoosh'); decir(R.cierre || P.resumen, P.nombre); } });
  ev.push({ en: tc + 2.3, fn: () => { P.rayosX(true); P.funcionar(true); } });
  ev.push({ en: tc + tFin - 1.4, fn: () => { P.funcionar(false); P.rayosX(false); } });
  E.guiado = { P, ev, i: 0, t: 0, total: tc + tFin, atraccion, tAct: 0 };
  if (!atraccion && E.ses) E.ses.guiados++;
  refrescar();
}
function detenerGuiado(silencio) {
  const g = E.guiado; if (!g) { if (silencio) callar(); return; } E.guiado = null; callar(); E.giroMeta = null;
  const P = g.P; P.funcionar(false); P.rayosX(false); P.explotar(false); if (E.actual === P) deseleccionar();
  refrescar();
}
function finGuiado() {
  const g = E.guiado; if (!g) return; const app = E.app;
  if (g.atraccion) { E.guiado = null; callar(); const i = E.prods.indexOf(E.actual), N = E.prods[(i + 1) % E.prods.length]; const seguir = () => { if (app.modo === 'espera' && !E.ses) iniciarGuiado({ atraccion: true }); }; if (N !== E.actual) { if (!elegirProducto(N.id, { alTerminar: seguir })) seguir(); } else seguir(); return; }
  detenerGuiado(); const P = g.P;
  if (E.ses) { if (P.completo && !P.celebrado) { P.celebrado = true; celebrar(P); } else { E.ui.fichaIntro(P); app.ui.toast('Recorrido terminado. Ahora explora a tu ritmo.', { ms: 2600 }); } }
}
let tAtr = null;
function programarAtraccion() {
  clearTimeout(tAtr); if (!GU.enAtraccion && !SOLO_ESPECTADOR) return;
  tAtr = setTimeout(() => { const app = E.app; if (app.modo !== 'espera' || E.ses || E.guiado) return; if (SOLO_ESPECTADOR) E.esp.mostrar(true); iniciarGuiado({ atraccion: true }); }, 1800);
}

/* ==================================================================== */
/*  Sesión                                                              */
/* ==================================================================== */
function resumenSesion() {
  const s = E.ses || { vistos: new Set(), guiados: 0 }, vistos = E.prods.filter((p) => s.vistos.has(p.id));
  return {
    productos_vistos: vistos.map((p) => p.nombre).join('; '),
    productos_completos: E.prods.filter((p) => p.completo).length,
    componentes_descubiertos: E.prods.reduce((n, p) => n + p.descubiertas, 0),
    componentes_total: E.prods.reduce((n, p) => n + p.total, 0),
    detalle: E.prods.map((p) => `${p.nombre} ${p.descubiertas}/${p.total}`).join('; '),
    recorridos_guiados: s.guiados,
  };
}
function restablecerTodo() {
  const app = E.app; clearTimeout(tAtr); if (E.guiado) { E.guiado = null; } callar();
  E.prods.forEach((p) => { p.restablecer(true); p.celebrado = false; });
  E.ocupado = false; E.kSwap = 1;
  if (E.actual !== E.prods[0]) { E.escalaG.remove(E.actual.modelo); }
  E.tam = SR.tamanoInicial === 'real' ? 'real' : 'ampliado'; montar(E.prods[0], true); acomodar();
  Object.assign(E, { giro: 0.55, velGiro: 0, giroMeta: null, autoGiro: !!SR.giroAutomatico, elev: 0.13, zoom: 1, zoomMeta: 1 }); E.cam.listo = false;
  deseleccionar(); E.ui.cerrarFicha(); cerrarPanelVR(); E.confeti.apagar(); refrescar(); app.sombras.actualizar();
  if (app.modo === 'espera') programarAtraccion();
}

/* ==================================================================== */
/*  Gestos en pantalla: un dedo gira, pellizco acerca, toque selecciona  */
/* ==================================================================== */
const rayo = new THREE.Raycaster(), ndc = new THREE.Vector2();
function apuntarA(cx, cy, fantasmas) {
  const app = E.app, r = E.ui.gestos.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  app.rig.updateMatrixWorld(true); rayo.setFromCamera(ndc, app.camera); E.permiteFantasma = !!fantasmas;
  const objs = [E.actual.modelo]; E.prods.forEach((p) => { if (p.vit.grupo.visible) objs.push(p.vit.grupo); });
  const hits = rayo.intersectObjects(objs, true); E.permiteFantasma = false;
  for (const h of hits) { const p = E.actual.piezaDe(h.object); if (p) return { pieza: p, punto: h.point }; for (let o = h.object; o; o = o.parent) if (o.userData && o.userData.vitrinaDe) return { producto: o.userData.vitrinaDe, punto: h.point }; }
  return null;
}
function prepararGestos(app) {
  const zona = E.ui.gestos, pts = new Map(); let pinza = null, ultTap = 0, raton = null;
  const distancia = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  zona.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0 || app.modo !== 'pantalla') return; app.audio.desbloquear(); tocar();
    try { zona.setPointerCapture(ev.pointerId); } catch (e) { /* */ }
    pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, t0: performance.now(), t: performance.now(), movido: false });
    if (pts.size === 2) { pinza = { d: distancia(), z: E.zoomMeta }; pts.forEach((p) => { p.movido = true; }); }
    zona.classList.add('is-arr'); E.ui.tip(null); E.velGiro = 0;
  });
  zona.addEventListener('pointermove', (ev) => {
    if (app.modo !== 'pantalla') return; const p = pts.get(ev.pointerId);
    if (!p) { if (ev.pointerType === 'mouse') raton = { x: ev.clientX, y: ev.clientY, sucio: true }; return; }
    const dx = ev.clientX - p.x, dy = ev.clientY - p.y, ahora = performance.now(), dt = Math.max(0.004, (ahora - p.t) / 1000); p.x = ev.clientX; p.y = ev.clientY; p.t = ahora;
    if (!p.movido && Math.hypot(p.x - p.x0, p.y - p.y0) > 8) p.movido = true;
    if (pts.size === 1 && p.movido) { const k = clamp(5.6 / zona.clientWidth, 0.0042, 0.012); E.giro += dx * k; E.velGiro = clamp(E.velGiro * 0.5 + (dx * k / dt) * 0.5, -9, 9); E.elev = clamp(E.elev + dy * 0.0055, -0.06, 1.08); E.giroMeta = null; tocar(); }
    else if (pts.size === 2 && pinza) { E.zoomMeta = clamp(pinza.z * pinza.d / distancia(), 0.42, 1.7); tocar(); }
  });
  const soltar = (ev) => {
    const p = pts.get(ev.pointerId); if (!p) return; pts.delete(ev.pointerId); try { zona.releasePointerCapture(ev.pointerId); } catch (e) { /* */ }
    if (pts.size < 2) pinza = null; if (!pts.size) zona.classList.remove('is-arr');
    if (performance.now() - p.t > 90) E.velGiro = 0;
    if (ev.type === 'pointercancel' || p.movido || performance.now() - p.t0 > 480 || app.modo !== 'pantalla') return;
    E.velGiro = 0; let r = apuntarA(ev.clientX, ev.clientY, false) || apuntarA(ev.clientX, ev.clientY, true); const ahora = performance.now();
    if (!r && ev.pointerType !== 'mouse') { const rad = 14; for (let i = 0; i < 8 && !r; i++) { const a = i / 8 * TAU; r = apuntarA(ev.clientX + Math.cos(a) * rad, ev.clientY + Math.sin(a) * rad, false); } }   // el dedo no es un puntero fino
    if (r && r.pieza) elegirPieza(E.actual, r.pieza);
    else if (r && r.producto && !E.ui.columna) elegirProducto(r.producto);      // en celular se elige con las fichas de arriba (evita cambios por accidente)
    else { if (ahora - ultTap < 320) { E.zoomMeta = 1; E.elev = 0.13; } else if (E.ui.fichaTipo === 'componente' && !E.guiado) { deseleccionar(); E.ui.fichaIntro(E.actual); } ultTap = ahora; }
  };
  zona.addEventListener('pointerup', soltar); zona.addEventListener('pointercancel', soltar);
  zona.addEventListener('pointerleave', () => { raton = null; E.ui.tip(null); if (E.actual) E.actual.sobre(null); zona.classList.remove('is-pieza'); });
  zona.addEventListener('wheel', (ev) => { if (app.modo !== 'pantalla') return; ev.preventDefault(); E.zoomMeta = clamp(E.zoomMeta * Math.exp(ev.deltaY * 0.0012), 0.42, 1.7); tocar(); }, { passive: false });
  zona.addEventListener('contextmenu', (ev) => ev.preventDefault());
  window.addEventListener('keydown', (ev) => {
    if (app.modo !== 'pantalla' || !app.sesion.activa) return; const a = document.activeElement; if (a && /INPUT|TEXTAREA/.test(a.tagName)) return;
    if (ev.key === 'ArrowLeft') { E.giro -= 0.12; E.giroMeta = null; tocar(); } else if (ev.key === 'ArrowRight') { E.giro += 0.12; E.giroMeta = null; tocar(); }
    else if (ev.key === 'ArrowUp') { E.elev = clamp(E.elev + 0.06, -0.06, 1.08); tocar(); } else if (ev.key === 'ArrowDown') { E.elev = clamp(E.elev - 0.06, -0.06, 1.08); tocar(); }
    else if (ev.key === '+' || ev.key === '=') { E.zoomMeta = clamp(E.zoomMeta * 0.9, 0.42, 1.7); tocar(); } else if (ev.key === '-') { E.zoomMeta = clamp(E.zoomMeta / 0.9, 0.42, 1.7); tocar(); }
  });
  E.gestos = { arrastrando: () => pts.size > 0, raton: () => raton };
}

/* ==================================================================== */
/*  Con lentes: girar el producto con el botón lateral                   */
/* ==================================================================== */
function prepararVR(app) {
  const v = new THREE.Vector3(), angulo = (c) => { c.getWorldPosition(v); return Math.atan2(v.x, v.z); };
  E.manos = [0, 1].map((i) => { const c = app.renderer.xr.getController(i), s = { c, on: false, a: 0 };
    c.addEventListener('squeezestart', () => { if (!app.sesion.activa) return; s.on = true; s.a = angulo(c); E.velGiro = 0; E.giroMeta = null; app.haptic(i, 0.4, 30); });
    c.addEventListener('squeezeend', () => { s.on = false; }); c.addEventListener('disconnected', () => { s.on = false; });
    return s; });
  E.vr = { tick(dt) { let alguno = false; E.manos.forEach((s) => { if (!s.on) return; const a = angulo(s.c), d = envolver(a - s.a); s.a = a; E.giro += d * 1.6; E.velGiro = clamp(d * 1.6 / Math.max(dt, 0.005), -6, 6); alguno = true; }); if (alguno) tocar(); E.vrGiro = alguno; } };
  app.on('vr:fin', () => { E.manos.forEach((s) => { s.on = false; }); E.vrGiro = false; });
}

/* ==================================================================== */
/*  Confeti 3D                                                          */
/* ==================================================================== */
function crearConfeti(scene) {
  const N = 220, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), base = [];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 6);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.05, map: texPunto(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true })); pts.visible = false; pts.raycast = () => {}; pts.frustumCulled = false; pts.renderOrder = 40; scene.add(pts);
  let vida = 0; const c = new THREE.Color();
  return {
    objeto: pts,
    lanzar(x, y, z, colores) { const pal = [colores.primario, colores.acento, '#ffffff', colores.primario]; base.length = 0;
      for (let i = 0; i < N; i++) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; const a = Math.random() * TAU, e = Math.random() * 1.2 + 0.25, s = 1.6 + Math.random() * 2.6; vel[i * 3] = Math.cos(a) * Math.cos(e) * s * 0.75; vel[i * 3 + 1] = Math.sin(e) * s; vel[i * 3 + 2] = Math.sin(a) * Math.cos(e) * s * 0.75; c.set(pal[i % pal.length]); base.push(c.r, c.g, c.b); }
      vida = 2.6; pts.visible = true; },
    apagar() { vida = 0; pts.visible = false; },
    tick(dt) { if (vida <= 0) return; vida -= dt; if (vida <= 0) { pts.visible = false; return; } const b = Math.min(1, vida / 0.9);
      for (let i = 0; i < N; i++) { vel[i * 3 + 1] -= 3.4 * dt; const f = Math.exp(-dt * 0.9); vel[i * 3] *= f; vel[i * 3 + 2] *= f; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] = Math.max(0.02, pos[i * 3 + 1] + vel[i * 3 + 1] * dt); pos[i * 3 + 2] += vel[i * 3 + 2] * dt; col[i * 3] = base[i * 3] * b; col[i * 3 + 1] = base[i * 3 + 1] * b; col[i * 3 + 2] = base[i * 3 + 2] * b; }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; },
  };
}

/* ==================================================================== */
/*  Cada cuadro                                                         */
/* ==================================================================== */
const _v = new THREE.Vector3(), _c = new THREE.Vector3();
let tSombra = 0, giroPrev = 0;
const Q = { t: 0, n: 0, nivel: 0, sinReflejo: false, t0: performance.now(), tReal() { return Math.max(0.001, (performance.now() - Q.t0) / 1000); }, reiniciar() { Q.t = 0; Q.n = 0; Q.t0 = performance.now(); } };
function cuadro(dt, t) {
  const app = E.app, P = E.actual, sala = E.sala; if (!P) return;
  const pantalla = app.modo === 'pantalla', espera = app.modo === 'espera';

  /* Tamaño y altura del pedestal */
  const k5 = 1 - Math.exp(-dt * 5); E.escala += (E.escalaMeta - E.escala) * k5; E.hPed += (E.hPedMeta - E.hPed) * k5;
  if (Math.abs(sala.central.alto - E.hPed) > 0.0005) sala.central.altura(E.hPed);
  E.torna.position.y = E.hPed + 0.017; E.escalaG.scale.setScalar(Math.max(0.0005, E.escala * E.kSwap)); P.escala(E.escala);
  sala.central.sombra(P.huella.ancho * E.escala * 1.45, P.huella.fondo * E.escala * 1.45, 0.8 * E.kSwap * (1 - 0.6 * P.estado.kExp));
  E.prods.forEach((p) => { if (p.vit.grupo.visible) p.vit.grupo.scale.setScalar(p.vit.escala * (0.4 + 0.6 * Math.max(0.001, E.kSwap))); });

  /* Giro del plato */
  if (app.enVR) E.vr.tick(dt);
  const arrastrando = E.gestos.arrastrando() || E.vrGiro;
  const auto = (espera || (E.autoGiro && !P.estado.sel && t - E.tUltToque > 2.6)) && E.giroMeta == null && !arrastrando;
  E.kAuto += ((auto ? 1 : 0) - E.kAuto) * (1 - Math.exp(-dt * 2.5));
  if (!arrastrando) {
    if (E.giroMeta != null) { const d = E.giroMeta - E.giro; E.giro += d * (1 - Math.exp(-dt * 2.6)); E.velGiro = 0; if (Math.abs(d) < 0.004 && !E.guiado) E.giroMeta = null; }
    else { E.giro += E.velGiro * dt; E.velGiro *= Math.exp(-dt * 3.2); if (Math.abs(E.velGiro) < 0.01) E.velGiro = 0; E.giro += dt * 0.24 * E.kAuto * (espera ? 1.25 : 1); }
  }
  E.torna.rotation.y = E.giro; if (sala.central.plato) sala.central.plato.rotation.y = E.giro;

  /* Producto y recorrido guiado */
  const movio = P.actualizar(dt);
  const g = E.guiado;
  if (g && !E.ocupado) {
    g.t += dt; while (g.i < g.ev.length && g.ev[g.i].en <= g.t) { try { g.ev[g.i].fn(); } catch (e) { console.error(e); } g.i++; if (E.guiado !== g) break; }
    if (E.guiado === g) { const k = Math.min(1, g.t / g.total); if (g.atraccion) E.esp.subProgreso(k); else { E.ui.subProgreso(k); g.tAct += dt; if (g.tAct > 1) { g.tAct = 0; app.emit('actividad'); } } if (g.t >= g.total) finGuiado(); }
  }
  E.confeti.tick(dt);

  /* Puntero del ratón: resalta y nombra el componente */
  if (pantalla && !arrastrando && !E.ocupado) { const m = E.gestos.raton(); if (m && m.sucio) { m.sucio = false; const r = E.guiado ? null : apuntarA(m.x, m.y, false); P.sobre(r && r.pieza ? r.pieza : null); E.ui.gestos.classList.toggle('is-pieza', !!(r && (r.pieza || r.producto))); const rc = E.ui.raiz.getBoundingClientRect(); E.ui.tip(r && r.pieza ? r.pieza.info.nombre : r && r.producto ? 'Ver ' + E.porId.get(r.producto).nombre.toLowerCase() : null, m.x - rc.left, m.y - rc.top); } }

  /* Cámara en pantalla: siempre de frente; el producto gira sobre su plato */
  const esc = E.escala, en = P.encuadre();
  if (pantalla) {
    const cam = app.camera, L = E.ui.libre(), W = L.W, H = L.H, vertical = W < H, fov = vertical ? 46 : 36;
    E.zoom += (E.zoomMeta - E.zoom) * (1 - Math.exp(-dt * 9));
    const tv = Math.tan(THREE.MathUtils.degToRad(fov / 2)), fy = clamp((L.y1 - L.y0) / H, 0.25, 1), fx = clamp((L.x1 - L.x0) / W, 0.25, 1);
    const escCam = E.tam === 'real' && P.escalaAmp > 1.2 ? esc + (P.escalaAmp - esc) * 0.45 : esc;
    const medioAlto = en.medioAlto * escCam, radio = en.radioXZ * escCam, alto = medioAlto * Math.cos(E.elev) + radio * Math.sin(E.elev);
    const kx = P.estado.kExp, margen = (vertical ? 1.16 : 1.42) * (1 - kx) + (vertical ? 0.98 : 1.04) * kx;
    const dist = (Math.max(alto / (tv * fy), radio * (1 - 0.2 * kx) / (tv * (W / H) * fx)) + radio * (0.85 - 0.35 * kx)) * margen * E.zoom;
    const ty = E.hPed + 0.017 + en.centroY * esc, ox = W / 2 - (L.x0 + L.x1) / 2, oy = H / 2 - (L.y0 + L.y1) / 2, c = E.cam;
    if (!c.listo) { c.dist = dist; c.ty = ty; c.ox = ox; c.oy = oy; c.listo = true; } else { const k = 1 - Math.exp(-dt * 6); c.dist += (dist - c.dist) * k; c.ty += (ty - c.ty) * k; c.ox += (ox - c.ox) * k; c.oy += (oy - c.oy) * k; }
    const y = Math.max(0.22, c.ty + Math.sin(E.elev) * c.dist), z = Math.cos(E.elev) * c.dist;
    app.rig.position.set(0, 0, z); app.rig.rotation.set(0, 0, 0); cam.position.set(0, y, 0); cam.rotation.set(-Math.atan2(y - c.ty, z), 0, 0);
    if (Math.abs(cam.fov - fov) > 0.01) cam.fov = fov;
    cam.setViewOffset(W, H, c.ox, c.oy, W, H); cam.updateProjectionMatrix();
  }

  /* Rótulo del componente señalado */
  const sel = P.estado.sel, ro = E.rotulo.objeto;
  if (sel && ro.visible) { P.centroMundo(sel, _v); const camA = espera ? app.espectador.camara : app.camera; camA.getWorldPosition(_c); const d = _v.distanceTo(_c), h = app.enVR ? 0.05 : Math.max(0.035, d * (E.ui.columna ? 0.03 : 0.022)), a = ro.scale.x / ro.scale.y; ro.position.copy(_v); ro.position.y += (sel.caja.max.y - sel.caja.min.y) * 0.5 * esc + h * 0.95; ro.scale.set(h * a, h, 1); }

  /* Con lentes las sombras son estáticas: se refrescan solo si algo se movió */
  if (app.enVR) { tSombra += dt; if ((movio || Math.abs(E.giro - giroPrev) > 0.002) && tSombra > 0.09) { tSombra = 0; giroPrev = E.giro; app.sombras.actualizar(); } }

  /* Calidad automática: si el equipo no sostiene la fluidez, baja nitidez y luego el reflejo */
  if (SR.calidadAutomatica !== false && !app.enVR) {
    Q.t += dt; Q.n++; if (Q.tReal() >= 3) { const fps = Q.n / Q.tReal(); Q.reiniciar(); if (fps < 24 && Q.nivel < 3 && t > 4) { Q.nivel++; const pc = app.config.pantalla; if (Q.nivel === 1) pc.pixelRatioMax = Math.min(pc.pixelRatioMax, 1); else if (Q.nivel === 2) Q.sinReflejo = true; else pc.pixelRatioMax = Math.min(pc.pixelRatioMax, 0.75); window.dispatchEvent(new Event('resize')); } }
  }

  /* Reflejo en el piso (no con lentes) */
  if (SR.reflejoPiso && !Q.sinReflejo && !app.enVR) sala.reflejo.render(espera ? app.espectador.camara : app.camera, 0.7); else if (sala.reflejo.activo) sala.reflejo.apagar();
}

/* ==================================================================== */
/*  Apoyo para pruebas y diagnóstico (consola del navegador: VRP)        */
/* ==================================================================== */
function depuracion() {
  return {
    E,
    estado() { const P = E.actual, app = E.app; return { modo: app.modo, sesion: app.sesion.activa, producto: P.id, descubiertas: P.descubiertas, total: P.total, explotado: P.explotado, kExp: +P.estado.kExp.toFixed(3), xray: P.estado.xray, funcionando: P.estado.funcionando, giro: +E.giro.toFixed(3), zoom: +E.zoom.toFixed(3), tam: E.tam, escala: +E.escala.toFixed(3), guiado: E.guiado ? { t: +E.guiado.t.toFixed(1), total: +E.guiado.total.toFixed(1), atraccion: E.guiado.atraccion } : null, seleccion: P.estado.sel ? P.estado.sel.clave : null, faltan: P.piezas.filter((p) => !p.descubierta).map((p) => p.clave), ficha: E.ui.fichaTipo, ocupado: E.ocupado }; },
    /** Posición en pantalla (px) del centro de un componente del producto actual. */
    enPantalla(clave) { const P = E.actual, p = P.pieza(clave), app = E.app; if (!p) return null; const v = P.centroMundo(p).project(app.camera), r = E.ui.gestos.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; },
    /** ¿Qué componente quedaría seleccionado al tocar ese punto? */
    queHay(x, y) { const r = apuntarA(x, y, false) || apuntarA(x, y, true); return r ? (r.pieza ? r.pieza.clave : 'producto:' + r.producto) : null; },
    /** Puntos de la superficie de un componente proyectados a pantalla (para pruebas de toque real). */
    puntosDe(clave, n = 14) { const P = E.actual, p = P.pieza(clave), app = E.app, r = E.ui.gestos.getBoundingClientRect(), out = []; if (!p) return out; const v = new THREE.Vector3(); p.mallas.forEach((me) => { const a = me.geometry.attributes.position; if (!a) return; me.updateWorldMatrix(true, false); const paso = Math.max(1, Math.floor(a.count / n)); for (let i = 0; i < a.count; i += paso) { v.fromBufferAttribute(a, i); if (me.isInstancedMesh) { const m = new THREE.Matrix4(); me.getMatrixAt(0, m); v.applyMatrix4(m); } v.applyMatrix4(me.matrixWorld).project(app.camera); out.push({ x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }); } }); return out; },
    seleccionar(clave) { const P = E.actual; elegirPieza(P, P.pieza(clave)); },
    rendimiento() { const s = E.app.stats(), r = E.sala.reflejo.costo; return { ...s, calidad: Q.nivel, pixelRatio: E.app.renderer.getPixelRatio(), reflejo: r, totalDrawCalls: s.drawCalls + r.drawCalls, totalTriangulos: s.triangulos + r.triangulos }; },
    control, elegirProducto, iniciarGuiado, detenerGuiado, resumenSesion,
  };
}

arrancar();
