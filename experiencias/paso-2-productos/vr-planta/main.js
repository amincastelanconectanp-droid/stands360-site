/* =====================================================================
   Recorrido virtual de planta · STANDS 360
   Flujo de la visita: estaciones, ruta luminosa, paneles de información,
   narración, cierre y guardado. La escena se arma en planta.js.
   Todo el contenido sale de config.js. API del kit: ../kit/API_VR.md
   ===================================================================== */
import * as THREE from 'three';
import { experiencia } from '../kit/s360vr.js';
import { construirPlanta } from './planta.js';
import { lienzo, textura, FUENTE } from './util3d.js';

const CFG = window.S360_CONFIG || {};
const R = Object.assign({
  bienvenida: 'Bienvenido a la planta. Sigue la ruta luminosa hasta la primera estación.', bienvenidaNombre: 'Bienvenido, {nombre}. Sigue la ruta luminosa hasta la primera estación.',
  etiquetaEstacion: 'Estación {n} de {total}', alLlegar: 'Toca el punto de información para conocer esta área', siguiente: 'Siguiente estación', cerrar: 'Cerrar', verInfo: 'Ver información', pendientes: 'Te faltan {n} estaciones',
  finalEtiqueta: 'Recorrido completo', finalTitulo: 'Ya conoces nuestra planta', finalTexto: 'Visitaste las {total} estaciones en {tiempo}. Ahora platiquemos de tu proyecto: un asesor te espera en el stand.', finalBoton: 'Hablar con un asesor', finalSeguir: 'Seguir explorando',
  resumenCompleto: 'Recorriste las {total} estaciones de la planta en {tiempo}. Acércate a un asesor del stand para platicar de tu proyecto.', resumenParcial: 'Visitaste {n} de {total} estaciones. Acércate a un asesor del stand y con gusto te contamos el resto.', abrirAlLlegar: false,
}, CFG.recorrido || {});
const NARR = Object.assign({ subtitulos: true, voz: true, idioma: 'es-MX', velocidad: 1, volumen: 1 }, CFG.narracion || {});
const llenar = (t, d) => String(t).replace(/\{(\w+)\}/g, (_, k) => (d[k] != null ? d[k] : ''));
const fmtTiempo = (s) => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), r = s % 60; return m ? `${m} min ${String(r).padStart(2, '0')} s` : `${r} s`; };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const SVG_VOZ = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const SVG_FLECHA = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

let P = null;            // la planta (estaciones, ruta…)
let E = null;            // estado de la visita en curso
let UI = null;           // interfaz propia (tarjeta, botón, ruta)

/* ------------------------------------------------------------------ */
/*  Narración: subtítulos por frase + voz del sistema (opcional)       */
/* ------------------------------------------------------------------ */
const narrador = (() => {
  let turno = 0, timers = [];
  const ss = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);
  const voz = () => { const s = ss(); if (!s || !NARR.voz) return null; let vs = []; try { vs = s.getVoices() || []; } catch (e) { return null; } const id = String(NARR.idioma || 'es-MX').toLowerCase(); return vs.find((v) => v.lang && v.lang.toLowerCase() === id) || vs.find((v) => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(id.slice(0, 2) + '-')) || vs.find((v) => v.lang && v.lang.toLowerCase().startsWith(id.slice(0, 2))) || null; };
  try { const s = ss(); if (s) { s.getVoices(); if (s.addEventListener) s.addEventListener('voiceschanged', () => {}); } } catch (e) { /* sin voz */ }
  function callar() { turno++; timers.forEach(clearTimeout); timers = []; const s = ss(); if (s) { try { s.cancel(); } catch (e) { /* */ } } }
  /** Dice el texto frase por frase. alCambiar(frase | null) actualiza el subtítulo. */
  function decir(texto, alCambiar, alTerminar) {
    callar(); const yo = turno, frases = String(texto || '').match(/[^.!?]+[.!?]*/g) || []; let i = 0; const v = voz(), s = ss();
    const sigue = () => {
      if (yo !== turno) return; if (i >= frases.length) { if (alTerminar) alTerminar(); return; }
      const f = frases[i++].trim(); if (!f) { sigue(); return; } if (alCambiar) alCambiar(f, i, frases.length);
      const dur = Math.max(2.6, f.length / 13) * 1000 / (NARR.velocidad || 1); let hecho = false; const fin = () => { if (hecho || yo !== turno) return; hecho = true; sigue(); };
      if (v && s) {
        let inicio = false;
        try { const u = new SpeechSynthesisUtterance(f); u.voice = v; u.lang = v.lang; u.rate = NARR.velocidad || 1; u.volume = NARR.volumen == null ? 1 : NARR.volumen; u.onstart = () => { inicio = true; }; u.onend = () => timers.push(setTimeout(fin, 250)); u.onerror = () => { if (!inicio) return; fin(); }; s.speak(u); } catch (e) { /* */ }
        timers.push(setTimeout(() => { if (!inicio) timers.push(setTimeout(fin, Math.max(0, dur - 1500))); }, 1500));     // si la voz no arrancó, se sigue por tiempo
        timers.push(setTimeout(fin, dur * 2.2 + 3000));
      } else timers.push(setTimeout(fin, dur));
    };
    sigue();
  }
  return { decir, callar };
})();

/* ------------------------------------------------------------------ */
/*  Interfaz propia                                                    */
/* ------------------------------------------------------------------ */
function crearUI(app) {
  const N = P.estaciones.length, prim = app.config.marca.colores.primario;
  /* ---- tarjeta de información (pantalla) ---- */
  const tarjeta = el('div', 'vp-tarjeta'); tarjeta.setAttribute('role', 'dialog'); tarjeta.setAttribute('aria-live', 'polite');
  const tEt = el('div', 'vp-et'), tTit = el('h2', 'vp-tit'), tLin = el('ul', 'vp-lineas'), tCif = el('div', 'vp-cifra'), tSub = el('div', 'vp-sub'), tBtns = el('div', 'vp-btns');
  const tSubP = el('p'); tSub.innerHTML = SVG_VOZ; tSub.appendChild(tSubP);
  const bSig = el('button', 'vp-btn'); bSig.type = 'button'; const bCer = el('button', 'vp-btn vp-btn--sec', R.cerrar); bCer.type = 'button'; tBtns.append(bSig, bCer);
  const tCuerpo = el('div', 'vp-cuerpo'); tCuerpo.append(tLin, tCif, tSub); tarjeta.append(tEt, tTit, tCuerpo, tBtns); app.capa.appendChild(tarjeta);
  /* ---- botón fijo "siguiente estación" ---- */
  const bGuia = el('button', 'vp-guia'); bGuia.type = 'button'; bGuia.innerHTML = `<span></span>${SVG_FLECHA}`; app.capa.appendChild(bGuia);
  let panelVR = null, subVR = null, modoTarjeta = null;     // 'estacion' | 'final'
  const frenar = (e) => e.stopPropagation(); [tarjeta, bGuia].forEach((x) => ['pointerdown', 'pointerup', 'click', 'wheel'].forEach((ev) => x.addEventListener(ev, frenar)));
  bCer.addEventListener('click', () => { app.emit('actividad'); if (modoTarjeta === 'final') cerrar(); else cerrar(true); });
  bSig.addEventListener('click', () => { app.emit('actividad'); accionPrincipal(app); });

  // En pantallas angostas o verticales la tarjeta ocupa la mitad inferior: se inclina la vista para que el área quede arriba, a la vista.
  const angosta = () => window.matchMedia('(max-width:760px),(orientation:portrait)').matches; let inclinada = false, twI = null;
  function inclinar(b) { if (app.enVR || b === inclinada) return; inclinada = b; if (twI) twI.cancelar(); const de = app.camera.rotation.x, a = b ? -0.36 : 0; twI = app.tween({ dur: 0.5, facil: 'entradaSalida', onUpdate: (k) => { app.camera.rotation.x = de + (a - de) * k; } }); }
  function cerrar(revisarFinal = false) {
    narrador.callar(); tarjeta.classList.remove('is-on'); inclinar(false); modoTarjeta = null; if (panelVR) { panelVR.cerrar(); panelVR = null; } if (subVR) { subVR.cerrar(); subVR = null; }
    if (E) { E.abierta = -1; actualizarGuia(app); if (revisarFinal && E.vistos.size >= N && !E.finalVisto) mostrarFinal(app); }
  }
  function abrirEstacion(i) {
    const e = P.estaciones[i]; if (!e || !E) return; cerrar(); E.abierta = i; modoTarjeta = 'estacion';
    const completo = E.vistos.size >= N, sigTxt = completo && !E.finalVisto ? 'Ver resumen' : R.siguiente, etq = llenar(R.etiquetaEstacion, { n: i + 1, total: N });
    const subt = (f) => { if (!NARR.subtitulos) return; tSubP.textContent = f || ''; if (subVR) subVR.set({ texto: f || ' ' }); };
    if (app.enVR) {
      const texto = (e.lineas || []).join('\n') + (e.cifra ? `\n${e.cifra.valor} · ${e.cifra.nota}` : '');
      panelVR = app.ui.panel({ etiqueta: etq, titulo: e.nombre, texto, ancho: 1.15, posicion: e.panel, botones: [{ texto: sigTxt, onClick: () => accionPrincipal(app) }, { texto: R.cerrar, primario: false, onClick: () => cerrar(true) }] });
      if (NARR.subtitulos && e.narracion) subVR = app.ui.panel({ texto: ' ', ancho: 1.15, posicion: [e.panel[0], e.panel[1] - (panelVR.objeto.userData.alto || 0.7) / 2 - 0.2, e.panel[2]] });
    } else {
      tEt.textContent = etq; tTit.textContent = e.nombre; tLin.replaceChildren(...(e.lineas || []).map((l) => el('li', null, l)));
      tCif.replaceChildren(); if (e.cifra) { tCif.append(el('b', null, e.cifra.valor), el('span', null, e.cifra.nota)); tCif.style.display = ''; } else tCif.style.display = 'none';
      tSub.style.display = NARR.subtitulos && e.narracion ? '' : 'none'; tSubP.textContent = ''; tLin.style.display = ''; bSig.innerHTML = `<span>${sigTxt}</span>${SVG_FLECHA}`; bCer.textContent = R.cerrar;
      tarjeta.classList.remove('vp-tarjeta--final'); tarjeta.classList.add('is-on'); tCuerpo.scrollTop = 0; if (angosta()) inclinar(true);
    }
    if (e.narracion) narrador.decir(e.narracion, subt, () => { if (E && E.abierta === i && E.vistos.size >= N && !E.finalVisto) setTimeout(() => { if (E && E.abierta === i && !E.finalVisto) mostrarFinal(app); }, 2500); });
    actualizarGuia(app);
  }
  function abrirFinal() {
    cerrar(); modoTarjeta = 'final'; const datos = { total: N, n: E.vistos.size, tiempo: fmtTiempo(app.sesion.transcurrido) }, texto = llenar(R.finalTexto, datos);
    const terminar = () => { cerrar(); if (app.sesion.activa) app.sesion.terminar('completado'); };
    if (app.enVR) {
      const p = app.nav.posicion(), d = new THREE.Vector3(); app.camera.getWorldDirection(d); d.y = 0; d.normalize();
      panelVR = app.ui.panel({ etiqueta: R.finalEtiqueta, titulo: R.finalTitulo, texto, ancho: 1.2, posicion: [p.x + d.x * 1.7, 1.5, p.z + d.z * 1.7], botones: [{ texto: R.finalBoton, onClick: terminar }, { texto: R.finalSeguir, primario: false, onClick: () => cerrar() }] });
    } else {
      tEt.textContent = R.finalEtiqueta; tTit.textContent = R.finalTitulo; tLin.replaceChildren(el('li', null, texto)); tCif.replaceChildren(el('b', null, `${datos.n} de ${N}`), el('span', null, 'estaciones visitadas en ' + datos.tiempo)); tCif.style.display = ''; tSub.style.display = 'none';
      bSig.innerHTML = `<span>${R.finalBoton}</span>${SVG_FLECHA}`; bCer.textContent = R.finalSeguir; bSig.onclick = null; tarjeta.classList.add('vp-tarjeta--final', 'is-on');
    }
    tarjeta._terminar = terminar;
  }
  function accionPrincipal(a) { if (modoTarjeta === 'final') { const t = tarjeta._terminar; if (t) t(); return; } if (E && E.vistos.size >= N && !E.finalVisto) { mostrarFinal(a); return; } irSiguiente(a); }

  /* ---- marcas de estación en el piso (punto de teletransporte numerado) ---- */
  const marcas = P.estaciones.map((e, i) => {
    const cv = lienzo(256, 256), c = cv.getContext('2d'), tx = textura(cv), g = new THREE.Group(); g.name = 'marcaEstacion'; g.position.set(e.punto.x, 0.016, e.punto.z);
    const disco = new THREE.Mesh(new THREE.CircleGeometry(0.62, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); disco.renderOrder = 3; g.add(disco);
    const pinta = (visto) => { c.clearRect(0, 0, 256, 256); const col = visto ? '#2fbf71' : prim; c.fillStyle = 'rgba(8,14,30,0.82)'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.strokeStyle = col; c.lineWidth = 14; c.beginPath(); c.arc(128, 128, 114, 0, 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; c.beginPath(); c.arc(128, 128, 98, 0, 7); c.stroke();
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (visto) { c.strokeStyle = '#ffffff'; c.lineWidth = 20; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(84, 132); c.lineTo(116, 164); c.lineTo(176, 98); c.stroke(); } else { c.font = `800 132px ${FUENTE}`; c.fillText(String(i + 1), 128, 136); }
      tx.needsUpdate = true; };
    pinta(false); app.scene.add(g);
    app.interact.add(g, { label: `${i + 1} · ${e.corto || e.nombre}`, sonido: false, onSelect: () => app.nav.ir(e.punto.x, e.punto.z, { giro: e.giro }) });
    return { g, disco, pinta };
  });
  /* ---- puntos de información ---- */
  const puntos = P.estaciones.map((e, i) => app.ui.hotspot({ posicion: e.info, icono: 'info', etiqueta: e.nombre, tam: 0.17, onSelect: () => { verEstacion(app, i); } }));
  /* ---- ruta luminosa hacia la siguiente estación + faro ---- */
  const cvR = lienzo(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round'; [18, 82].forEach((y) => { c.beginPath(); c.moveTo(12, y + 30); c.lineTo(32, y); c.lineTo(52, y + 30); c.stroke(); }); });
  const txR = textura(cvR, { rep: [1, 4] });
  const ruta = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: txR, color: prim, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }));
  ruta.name = 'rutaLuminosa'; ruta.raycast = () => {}; ruta.visible = false; ruta.renderOrder = 4; app.scene.add(ruta);
  const cvF = lienzo(8, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.75)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const faro = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.6, 32, 1, true), new THREE.MeshBasicMaterial({ map: textura(cvF), color: prim, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  faro.name = 'faro'; faro.raycast = () => {}; faro.visible = false; faro.renderOrder = 5; app.scene.add(faro);
  const v = new THREE.Vector3();
  function trazarRuta(destino) {
    if (!destino || app.modo === 'espera') { ruta.visible = false; faro.visible = false; return; }
    app.nav.posicion(v); const dx = destino.punto.x - v.x, dz = destino.punto.z - v.z, d = Math.hypot(dx, dz);
    faro.visible = d > 1.2; faro.position.set(destino.punto.x, 1.3, destino.punto.z);
    if (d < 2.2) { ruta.visible = false; return; }
    const largo = d - 1.5, ux = dx / d, uz = dz / d; ruta.visible = true; ruta.scale.set(0.5, 1, largo); ruta.position.set(v.x + ux * (0.75 + largo / 2), 0.02, v.z + uz * (0.75 + largo / 2)); ruta.rotation.y = Math.atan2(-ux, -uz); txR.repeat.set(1, Math.max(1, Math.round(largo / 0.9)));
  }
  return { tarjeta, bGuia, cerrar, abrirEstacion, abrirFinal, marcas, puntos, trazarRuta, ruta, faro, txR, get modoTarjeta() { return modoTarjeta; } };
}

/* ------------------------------------------------------------------ */
/*  Lógica del recorrido                                               */
/* ------------------------------------------------------------------ */
function siguientePendiente() { if (!E) return null; const N = P.estaciones.length; for (let k = 1; k <= N; k++) { const i = ((E.actual >= 0 ? E.actual : -1) + k + N) % N; if (!E.vistos.has(i)) return P.estaciones[i]; } return null; }
function sugerida() { if (!E) return null; const p = siguientePendiente(); if (p) return p; const N = P.estaciones.length; return P.estaciones[((E.actual >= 0 ? E.actual : -1) + 1) % N]; }
function irSiguiente(app) { if (!E) return; UI.cerrar(); const e = sugerida(); if (e) app.nav.ir(e.punto.x, e.punto.z, { giro: e.giro }); }
function verEstacion(app, i) {
  if (!E) return; const N = P.estaciones.length, nueva = !E.vistos.has(i);
  if (nueva) { E.vistos.add(i); UI.marcas[i].pinta(true); UI.puntos[i].set({ icono: 'check', color: '#2fbf71' }); app.audio.play('exito', { volumen: 0.6 }); }
  UI.abrirEstacion(i); actualizarGuia(app);
}
function mostrarFinal(app) { if (!E || E.finalVisto) return; E.finalVisto = true; app.audio.play('exito'); UI.abrirFinal(); actualizarGuia(app); }
function actualizarGuia(app) {
  if (!E || !UI) return; const N = P.estaciones.length, n = E.vistos.size, sig = siguientePendiente(), aqui = E.actual >= 0 ? P.estaciones[E.actual] : null;
  const chica = window.innerWidth < 560; let texto; if (aqui) texto = llenar(R.etiquetaEstacion, { n: E.actual + 1, total: N }) + (chica ? '' : ` · ${aqui.corto || aqui.nombre}`); else if (sig) texto = chica ? `Sigue: estación ${sig.indice + 1}` : `Siguiente: estación ${sig.indice + 1} · ${sig.corto || sig.nombre}`; else texto = R.finalEtiqueta;
  app.hud.set({ texto, progreso: n / N });
  const destino = sig && sig !== aqui ? sig : null;
  E.destino = destino; UI.trazarRuta(destino);
  const hayTarjeta = UI.tarjeta.classList.contains('is-on'), pendienteAqui = aqui && !E.vistos.has(E.actual);
  const span = UI.bGuia.firstChild; span.textContent = pendienteAqui ? R.verInfo : (sig ? `${R.siguiente} · ${sig.indice + 1}` : (E.finalVisto ? R.siguiente : 'Ver resumen'));
  UI.bGuia.classList.toggle('is-on', app.modo === 'pantalla' && !hayTarjeta && app.sesion.activa); UI.bGuia.dataset.accion = pendienteAqui ? 'info' : (sig ? 'ir' : (E.finalVisto ? 'ir' : 'final'));
}

experiencia({
  config: CFG,
  conPuntos: false,

  /* Se ejecuta UNA vez: arma la nave y la interfaz. */
  construir(app) {
    P = construirPlanta(app, CFG);
    app.inicio({ x: 0, z: 19.4, giro: 0 });
    app.espectador.ruta(P.ruta, { segundosPorTramo: (app.config.espectador && app.config.espectador.segundosPorTramo) || 6.5 });
    UI = crearUI(app);
    // el botón fijo cambia de función según el momento
    UI.bGuia.onclick = () => { app.emit('actividad'); if (!E) return; const a = UI.bGuia.dataset.accion; if (a === 'info' && E.actual >= 0) verEstacion(app, E.actual); else if (a === 'final') mostrarFinal(app); else irSiguiente(app); };

    // sombras estáticas en todos los modos (los objetos móviles llevan sombra suave propia): rinde mejor en visor y celular
    const fijarSombras = () => { app.renderer.shadowMap.autoUpdate = false; app.renderer.shadowMap.needsUpdate = true; };
    fijarSombras(); app.on('modo', () => { fijarSombras(); if (UI) { if (app.modo !== 'pantalla') UI.bGuia.classList.remove('is-on'); if (E) actualizarGuia(app); else UI.trazarRuta(null); } });
    setTimeout(fijarSombras, 600);

    // la partida se guarda una sola vez (lo hace el kit) con los datos del recorrido
    const guardar = app.datos.savePlay.bind(app.datos);
    app.datos.savePlay = (o) => guardar({ ...o, ...(app._extraVisita || {}) });

    // animación de estaciones: se activan al acercarse (o todas, en la pantalla de atracción)
    const niveles = P.estaciones.map(() => 0), nivelParte = {}; Object.keys(P.partes).forEach((k) => { nivelParte[k] = 0; });
    const pos = new THREE.Vector3(), ojo = new THREE.Vector3(); let lento = 0, tGuia = 0;
    const ctx = { sonido: false, cuadroLento: false, sonar: (n, obj, vol = 1) => { if (ctx.sonido) app.audio.play(n, { posicion: obj, volumen: vol }); } };
    app.onUpdate((dt, t) => {
      const espera = app.modo === 'espera'; app.nav.posicion(pos); ctx.sonido = !espera && app.sesion.activa; lento += dt; ctx.cuadroLento = lento >= 0.16; if (ctx.cuadroLento) lento = 0;
      Object.keys(P.partes).forEach((k) => { const p = P.partes[k], cerca = espera || Math.hypot(pos.x - p.centro.x, pos.z - p.centro.z) < 6.2; nivelParte[k] += ((cerca ? 1 : 0) - nivelParte[k]) * Math.min(1, dt * 1.4); if (nivelParte[k] < 0.002 && !cerca) nivelParte[k] = 0; p.anim(dt, t, nivelParte[k], ctx); });
      // equipos de detalle: solo se dibujan cerca (ahorra triángulos en visor)
      (espera ? app.espectador.camara : app.camera).getWorldPosition(ojo);
      P.detalles.forEach((d) => { const ver = Math.hypot(ojo.x - d.centro.x, ojo.z - d.centro.z) < d.dist + (d.obj.visible ? 1.5 : 0); if (ver !== d.obj.visible) { d.obj.visible = ver; if (ver) app.renderer.shadowMap.needsUpdate = true; } });
      // ruta luminosa y marcas
      UI.txR.offset.y = (t * 0.9) % 1; const lat = 0.5 + 0.5 * Math.sin(t * 3);
      UI.faro.material.opacity = 0.32 + 0.25 * lat; UI.faro.scale.set(1 + 0.06 * lat, 1, 1 + 0.06 * lat);
      UI.marcas.forEach((m, i) => { const e = P.estaciones[i], d = Math.hypot(pos.x - e.punto.x, pos.z - e.punto.z); m.g.visible = espera || d > 0.9; const k = E && E.destino === e ? 1 + 0.08 * lat : 1; m.disco.scale.set(k, 1, k); UI.puntos[i].visible(!espera && d < 13); });
      if (!E || espera) return;
      // ¿en qué estación está el visitante?
      let actual = -1, mejor = 1.9; P.estaciones.forEach((e, i) => { const d = Math.hypot(pos.x - e.punto.x, pos.z - e.punto.z); if (d < mejor) { mejor = d; actual = i; } });
      if (actual !== E.actual) {
        const antes = E.actual; E.actual = actual;
        if (actual >= 0) { const e = P.estaciones[actual]; if (!E.vistos.has(actual)) { if (R.abrirAlLlegar) setTimeout(() => { if (E && E.actual === actual && E.abierta < 0) verEstacion(app, actual); }, 900); else app.ui.toast(R.alLlegar, { ms: 3200 }); } }
        else if (antes >= 0 && E.abierta === antes && UI.modoTarjeta === 'estacion') UI.cerrar(true);
        actualizarGuia(app);
      }
      tGuia += dt; if (tGuia > 0.25) { tGuia = 0; UI.trazarRuta(E.destino); }
    });
    app.on('teleport', () => { if (E) setTimeout(() => { if (E) UI.trazarRuta(E.destino); }, 380); });
    app.on('restablecer', () => { narrador.callar(); if (UI) { UI.cerrar(); UI.bGuia.classList.remove('is-on'); UI.trazarRuta(null); UI.marcas.forEach((m) => m.pinta(false)); UI.puntos.forEach((p) => p.set({ icono: 'info', color: app.config.marca.colores.primario })); } });
    app.planta = P;      // útil para depurar desde la consola (window.S360VR_APP.planta)
  },

  /* Cada vez que entra un visitante. */
  alIniciar(app, { modo, visitante }) {
    E = { vistos: new Set(), actual: -1, abierta: -1, destino: null, finalVisto: false, modo };
    app._extraVisita = null;
    const nombre = visitante && visitante.nombre ? String(visitante.nombre).trim().split(/\s+/)[0] : '';
    app.ui.toast(nombre ? llenar(R.bienvenidaNombre, { nombre }) : R.bienvenida, { ms: 4200 });
    actualizarGuia(app);
  },

  /* Al terminar (por completar, por tiempo o por salir): prepara lo que se guarda y el texto de despedida. */
  alTerminar(app, resumen) {
    narrador.callar();
    const N = P.estaciones.length, vistos = E ? [...E.vistos].sort((a, b) => a - b) : [], n = vistos.length;
    app._extraVisita = { estaciones: n, estacionesTotal: N, estacionesVistas: vistos.map((i) => P.estaciones[i].escena).join(' | '), completo: n >= N ? 'sí' : 'no' };
    app.datos.set('ultimaVisita', { ...app._extraVisita, duracion: resumen.duracion, motivo: resumen.motivo, modo: resumen.modo, fecha: new Date().toISOString() });
    app.config.textos.finSubtitulo = llenar(n >= N ? R.resumenCompleto : R.resumenParcial, { n, total: N, tiempo: fmtTiempo(resumen.duracion) });
    if (UI) { UI.cerrar(); UI.bGuia.classList.remove('is-on'); UI.trazarRuta(null); }
    E = null;
  },
});
