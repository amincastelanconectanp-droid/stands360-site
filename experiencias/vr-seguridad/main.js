/* =====================================================================
   Recorrido de seguridad: encuentra los riesgos · STANDS 360
   Lógica del juego. La escena está en escena.js y todo el contenido
   editable (riesgos, textos, tiempos, marca) en config.js.
   Tres modos con la misma escena: lentes, pantalla/touch y atracción.
   ===================================================================== */
import * as THREE from 'three';
import { experiencia } from '../kit/s360vr.js';
import { construirEscena } from './escena.js';
import { lienzo, textura } from './util.js';

const CFG = window.S360_CONFIG || {};
/* Ayudas de prueba (?prueba=1&tiempo=…): SOLO funcionan abriendo la página en el mismo equipo (localhost).
   En un link publicado se ignoran, para que nadie cambie el reloj ni las reglas desde la dirección. */
const Q = new URLSearchParams(location.search), LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), PRUEBA = LOCAL && Q.get('prueba') === '1';

if (PRUEBA && Q.get('rapido') === '1') { CFG.pantalla = { ...(CFG.pantalla || {}), pixelRatioMax: 0.5 }; CFG.render = { ...(CFG.render || {}), sombras: false }; }   // solo para pruebas automáticas en equipos sin tarjeta gráfica
/* ---------- Valores por defecto (por si el config omite algo) ---------- */
const J = Object.assign({ tiempo: 120, riesgosPorPartida: 8, avisoTiempo: 20, pausarEnFicha: true, segundosFicha: 9, puntosAcierto: 100, penalizacion: 25, puntosPorSegundo: 5, costoPista: 20, pistaSegundos: 22, pistaDuracion: 9, repaso: true, segundosRepaso: 7, segundosResultado: 40 }, CFG.juego || {});
if (PRUEBA && Q.get('tiempo')) J.tiempo = Math.max(5, +Q.get('tiempo') || J.tiempo);
if (PRUEBA && Q.get('pista')) J.pistaSegundos = Math.max(1, +Q.get('pista'));
if (PRUEBA && Q.get('ficha') != null) J.segundosFicha = +Q.get('ficha') || 0;
if (PRUEBA && Q.get('lento') === '1') { J.segundosResultado = 0; J.segundosRepaso = 0; }
const T = Object.assign({ contador: 'Riesgos {n} de {total}', bienvenida: 'Encuentra {total} riesgos. Toca lo que veas mal.', acierto: '¡Riesgo encontrado!', yaEncontrado: 'Este riesgo ya lo encontraste.', error: 'Aquí todo está en orden.', pistaBoton: 'Pista', pista: 'Revisa {zona}.', etiquetaRiesgo: 'Qué puede pasar', etiquetaCorreccion: 'Cómo se corrige', etiquetaProducto: 'La solución de {marca}', continuar: 'Continuar', todos: '¡Encontraste todos los riesgos!', resultadoEtiqueta: 'Resultado', aciertos: 'Riesgos encontrados', tiempoUsado: 'Tiempo', errores: 'Señalamientos equivocados', verFaltantes: 'Ver los que faltaron', verTabla: 'Ver mi puntaje', repasoEtiqueta: 'Te faltó', siguiente: 'Siguiente', atraccion: 'Ejemplo de riesgo', puntaje: 'Tu puntaje' }, CFG.textos || {});
const NIVELES = (CFG.niveles && CFG.niveles.length ? CFG.niveles.slice() : [{ minimo: 8, nombre: 'Inspector experto', texto: '' }, { minimo: 5, nombre: 'Buen ojo', texto: '' }, { minimo: 0, nombre: 'A repasar', texto: '' }]).sort((a, b) => b.minimo - a.minimo);
const MARCA = (CFG.marca && CFG.marca.nombre) || 'TU MARCA', SUF = (CFG.mejores && CFG.mejores.sufijo) || 'pts';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtN = (n) => Number(n || 0).toLocaleString('es-MX');
const fmtT = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const ICO = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  alerta: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6v8"/><path d="M12 18.2v.1"/></svg>',
  foco: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1.1 2.2h5c.1-.9.5-1.7 1.1-2.2A6 6 0 0 0 12 3z"/></svg>',
  escudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7.5 2.8v5.4c0 4.6-3 8.3-7.5 9.8-4.5-1.5-7.5-5.2-7.5-9.8V5.800z"/><path d="M8.600 12.200l2.400 2.400 4.600-4.800"/></svg>',
};

let E = null;        // escena: { riesgos, senuelos, actualizar, ruta, orden }
let P = null;        // partida en curso
let banco = [];      // riesgos habilitados en el config (con sus textos)
let extraPartida = null, ultimoConjunto = [];

experiencia({
  config: CFG,
  conPuntos: true,
  duracion: 0,         // el reloj del juego lo lleva este archivo (config.juego.tiempo)

  construir(app) {
    E = construirEscena(app, CFG);
    banco = (CFG.riesgos || []).filter((r) => r && r.activo !== false && E.riesgos[r.clave]);
    Object.keys(E.riesgos).forEach((k) => { if (!(CFG.riesgos || []).some((r) => r.clave === k)) banco.push({ clave: k, titulo: k, riesgo: '', correccion: '', zona: 'el área' }); });
    const infoDe = (clave) => banco.find((r) => r.clave === clave) || { clave, titulo: clave };
    const total = () => Math.max(1, Math.min(J.riesgosPorPartida, banco.length));
    ultimoConjunto = app.datos.get('ultimoConjunto', []) || [];

    /* ---------- Conjunto de riesgos de la partida ---------- */
    const sortear = () => {
      const n = total(); let c = [];
      for (let intento = 0; intento < 12; intento++) {
        const a = banco.map((r) => r.clave); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        c = a.slice(0, n).sort(); if (banco.length <= n || c.join() !== ultimoConjunto.slice().sort().join()) break;
      }
      return c;
    };
    const aplicar = (claves) => { Object.values(E.riesgos).forEach((r) => r.fijar(claves.includes(r.clave))); app.sombras.actualizar(); };
    let enEspera = sortear(); aplicar(enEspera);

    /* ---------- Marcadores (anillos) ---------- */
    const texAnillo = (color, icono) => textura(lienzo(256, 256, (c) => {
      c.clearRect(0, 0, 256, 256); c.shadowColor = color; c.shadowBlur = 16; c.strokeStyle = color; c.lineWidth = 11; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke(); c.shadowBlur = 0;
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2.5; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke();
      c.fillStyle = color; c.beginPath(); c.arc(202, 54, 34, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.lineWidth = 8; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
      if (icono === 'check') { c.moveTo(187, 55); c.lineTo(198, 66); c.lineTo(218, 43); } else { c.moveTo(202, 38); c.lineTo(202, 58); c.moveTo(202, 70); c.lineTo(202, 70.5); } c.stroke();
    }));
    const geoPlano = new THREE.PlaneGeometry(1, 1);
    const matOk = new THREE.MeshBasicMaterial({ map: texAnillo('#22c773', 'check'), transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
    const matFoco = new THREE.MeshBasicMaterial({ map: texAnillo('#f2a915', 'alerta'), transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
    const matToque = new THREE.MeshBasicMaterial({ map: textura(lienzo(128, 128, (c) => { c.strokeStyle = 'rgba(235,240,255,0.9)'; c.lineWidth = 7; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); })), transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, opacity: 0 });
    const marcadores = new Map();     // clave → { m, r, t }
    const nuevoMarcador = (mat) => { const m = new THREE.Mesh(geoPlano, mat); m.renderOrder = 30; m.raycast = () => {}; m.frustumCulled = false; m.visible = false; app.scene.add(m); return m; };
    const foco = { m: nuevoMarcador(matFoco), r: null, t: 0 };
    const toque = nuevoMarcador(matToque); let tToque = 9;
    const marcar = (clave) => { let x = marcadores.get(clave); if (!x) { x = { m: nuevoMarcador(matOk), r: E.riesgos[clave], t: 0 }; marcadores.set(clave, x); } x.t = 0; x.m.visible = true; };
    const limpiarMarcadores = () => { marcadores.forEach((x) => { x.m.visible = false; }); foco.r = null; foco.m.visible = false; };
    const enfocar = (r) => { if (foco.r !== r) { foco.r = r; foco.t = 0; } foco.m.visible = !!r; };
    const camAct = () => (app.modo === 'espera' && !app.enVR ? app.espectador.camara : app.camera);
    const _c = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
    const orientar = (x, dt) => {
      if (!x.m.visible || !x.r) return; x.t += dt; const cam = camAct(); cam.getWorldPosition(_c); _p.set(x.r.centro[0], x.r.centro[1], x.r.centro[2]);
      const d = _p.distanceTo(_c), base = Math.max(x.r.radio * 2, d * 0.1), entra = Math.min(1, x.t / 0.35), rebote = 1 + (1 - entra) * 0.9, pulso = x === foco ? 1 + 0.06 * Math.sin(x.t * 4.2) : 1;
      x.m.position.copy(_p); x.m.scale.setScalar(base * rebote * pulso); _m4.lookAt(_c, _p, UP); x.m.quaternion.setFromRotationMatrix(_m4);
    };

    /* ---------- Faro de pista ---------- */
    const faro = new THREE.Group(); faro.visible = false; app.scene.add(faro);
    {
      const haz = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 5.5, 40, 1, true), new THREE.MeshBasicMaterial({ map: textura(lienzo(8, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,186,40,0)'); g.addColorStop(0.75, 'rgba(255,186,40,0.16)'); g.addColorStop(1, 'rgba(255,186,40,0.5)'); c.fillStyle = g; c.fillRect(0, 0, w, h); })), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); haz.position.y = 2.75; haz.raycast = () => {};
      const aro = new THREE.Mesh(new THREE.RingGeometry(1.22, 1.38, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb92a', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, fog: false })); aro.position.y = 0.03; aro.raycast = () => {};
      faro.add(haz, aro); faro.userData = { haz, aro };
    }

    /* ---------- Interfaz HTML (modo pantalla) ---------- */
    const ui = el('div', 'seg-ui'); app.capa.appendChild(ui);
    const ficha = el('div', 'seg-ficha'); ficha.setAttribute('role', 'dialog'); ui.appendChild(ficha);
    const bPista = el('button', 'seg-pista', `${ICO.foco}<span>${esc(T.pistaBoton)}</span>${J.costoPista ? `<small>−${J.costoPista} ${esc(SUF)}</small>` : ''}`); bPista.type = 'button'; ui.appendChild(bPista);
    const res = el('div', 'seg-res'); ui.appendChild(res);
    let tFicha = null, alCerrarFicha = null, panelVR = null;
    const cerrarPanelVR = () => { if (panelVR) { panelVR.cerrar(); panelVR = null; } };
    const frenteA = (dist = 1.5, y = 1.45) => { const p = app.nav.posicion(new THREE.Vector3()), d = new THREE.Vector3(); app.camera.getWorldDirection(d); d.y = 0; d.normalize(); return [p.x + d.x * dist, p.y + y, p.z + d.z * dist]; };
    const haciaRiesgo = (r, dist = 1.4) => { const p = app.nav.posicion(new THREE.Vector3()), d = new THREE.Vector3(r.centro[0] - p.x, 0, r.centro[2] - p.z), l = d.length() || 1; d.multiplyScalar(1 / l); const k = Math.min(dist, Math.max(0.9, l * 0.55)); const lado = new THREE.Vector3(-d.z, 0, d.x); return [p.x + d.x * k + lado.x * 0.55, p.y + 1.42, p.z + d.z * k + lado.z * 0.55]; };

    /** Muestra la ficha de un riesgo (acierto o repaso). */
    function abrirFicha(clave, { repaso = false, indice = 0, de = 1, boton = T.continuar, segundos = J.segundosFicha, alCerrar } = {}) {
      const r = infoDe(clave), prod = r.producto && r.producto.nombre ? r.producto : null;
      cerrarFicha(true); alCerrarFicha = alCerrar || null;
      const encabezado = repaso ? `${T.repasoEtiqueta} · ${indice + 1} de ${de}` : T.contador.replace('{n}', P ? P.encontrados.size : 0).replace('{total}', P ? P.activos.length : total());
      if (P && P.modo === 'vr') {
        const texto = `${T.etiquetaRiesgo}: ${r.riesgo || ''}\n${T.etiquetaCorreccion}: ${r.correccion || ''}` + (prod ? `\n${T.etiquetaProducto.replace('{marca}', MARCA)}: ${prod.nombre}` : '');
        panelVR = app.ui.panel({ etiqueta: encabezado, titulo: r.titulo, texto, ancho: 1.05, posicion: haciaRiesgo(E.riesgos[clave]), botones: [{ texto: boton, onClick: () => cerrarFicha() }] });
      } else {
        ficha.className = 'seg-ficha' + (repaso ? ' seg-ficha--repaso' : '');
        ficha.innerHTML = `<div class="seg-ficha__top"><span class="seg-insignia${repaso ? ' seg-insignia--falta' : ''}">${repaso ? ICO.alerta : ICO.check}</span><span class="seg-chip">${esc(encabezado)}</span>${repaso ? `<span class="seg-puntos">${Array.from({ length: de }, (_, i) => `<i class="${i <= indice ? 'is-on' : ''}"></i>`).join('')}</span>` : `<span class="seg-mas">+${J.puntosAcierto}</span>`}</div>
          <h2>${esc(r.titulo)}</h2>
          ${r.riesgo ? `<div class="seg-bloque"><b>${esc(T.etiquetaRiesgo)}</b><p>${esc(r.riesgo)}</p></div>` : ''}
          ${r.correccion ? `<div class="seg-bloque"><b>${esc(T.etiquetaCorreccion)}</b><p>${esc(r.correccion)}</p></div>` : ''}
          ${prod ? `<div class="seg-producto"><b>${esc(T.etiquetaProducto.replace('{marca}', MARCA))}</b><strong>${esc(prod.nombre)}</strong>${prod.texto ? `<span>${esc(prod.texto)}</span>` : ''}</div>` : ''}
          <button type="button" class="seg-btn"><i></i><span>${esc(boton)}</span></button>`;
        ficha.querySelector('.seg-btn').addEventListener('click', () => { app.audio.play('clic'); cerrarFicha(); });
        requestAnimationFrame(() => ficha.classList.add('is-on')); app.capa.classList.add('seg-con-ficha');
        if (segundos > 0) { const barra = ficha.querySelector('.seg-btn i'); barra.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: segundos * 1000, fill: 'forwards', easing: 'linear' }); }
      }
      if (segundos > 0) tFicha = setTimeout(() => cerrarFicha(), segundos * 1000);
    }
    function cerrarFicha(silencio = false) {
      clearTimeout(tFicha); tFicha = null; ficha.classList.remove('is-on'); app.capa.classList.remove('seg-con-ficha'); cerrarPanelVR();
      const fn = alCerrarFicha; alCerrarFicha = null; if (!silencio && fn) fn();
    }

    /* ---------- Partida ---------- */
    const puntosAhora = () => (P ? Math.max(0, P.encontrados.size * J.puntosAcierto - P.errores * J.penalizacion - P.pistas * J.costoPista) : 0);
    const pintarHud = () => { if (!P) return; const n = P.encontrados.size, t = P.activos.length; app.hud.set({ texto: T.contador.replace('{n}', n).replace('{total}', t), progreso: n / t, tiempo: P.restante }); app.sesion.fijarPuntos(puntosAhora()); };
    const jugando = () => !!(P && P.fase === 'jugando');

    function acierto(clave, e) {
      P.encontrados.add(clave); P.sinAcierto = 0; marcar(clave); ocultarPista();
      app.audio.play('exito', { posicion: e && e.punto }); app.haptic(e && typeof e.mano === 'number' ? e.mano : 'ambas', 0.9, 90);
      pintarHud();
      const todos = P.encontrados.size >= P.activos.length;
      P.fase = 'ficha';
      abrirFicha(clave, { boton: T.continuar, alCerrar: () => { if (!P) return; if (todos) finalizar('completado'); else P.fase = 'jugando'; } });
    }
    function error(e) {
      const ahora = performance.now(); if (ahora - P.tError < 650) return; P.tError = ahora; P.errores++;
      app.audio.play('error', { posicion: e && e.punto, volumen: 0.45 }); app.haptic(e && typeof e.mano === 'number' ? e.mano : 'ambas', 0.25, 30);
      if (e && e.punto) { toque.position.copy(e.punto); tToque = 0; toque.visible = true; }
      app.ui.toast(`${T.error}${J.penalizacion ? `  −${J.penalizacion} ${SUF}` : ''}`, { ms: 1700 });
      pintarHud();
    }
    /* Las zonas que se pueden señalar son cajas invisibles alrededor de cada objeto. Un toque que solo las atraviesa
       rumbo al piso no es un señalamiento: se toma como «quiero caminar ahí» y no penaliza. */
    const _ry = new THREE.Raycaster(), _ro = new THREE.Vector3(), _rd = new THREE.Vector3(), _rl = new THREE.Vector3(), _rn = new THREE.Vector3(); _ry.far = 60;
    const seVe = (o) => { for (let x = o; x; x = x.parent) { if (!x.visible || x === app.rig) return false; } return true; };
    /** true = tocó algo sólido dentro del volumen · { x, z } = tocó el piso a través del volumen · false = el toque siguió de largo */
    function sobreObjeto(volumen, e) {
      if (!e || !e.punto) return true;
      try {
        if (typeof e.mano === 'number') app.renderer.xr.getController(e.mano).getWorldPosition(_ro); else app.camera.getWorldPosition(_ro);
        _rd.copy(e.punto).sub(_ro); const d0 = _rd.length(); if (d0 < 1e-3) return true; _rd.multiplyScalar(1 / d0); _ry.set(_ro, _rd);
        const hits = _ry.intersectObjects(app.scene.children, true);
        for (const hit of hits) {
          const o = hit.object, m = o.material; if (!o.isMesh || (o.name || '').startsWith('vol:') || !seVe(o) || !m || m.visible === false || m.depthTest === false) continue;
          if (hit.distance <= d0 + 0.03) return true;     // algo sólido delante o en la cara del volumen: sí es un señalamiento
          if (hit.face) { _rn.copy(hit.face.normal).transformDirection(o.matrixWorld); const y = app.nav.permitido(hit.point.x, hit.point.z); if (_rn.y > 0.85 && y !== null && Math.abs(hit.point.y - y) < 0.05) return { x: hit.point.x, z: hit.point.z }; if (_rn.y > 0.85 && hit.point.y < 0.05) return false; }
          const g = volumen.geometry.parameters; _rl.copy(hit.point); volumen.worldToLocal(_rl);
          return Math.abs(_rl.x) <= g.width / 2 + 0.08 && Math.abs(_rl.y) <= g.height / 2 + 0.08 && Math.abs(_rl.z) <= g.depth / 2 + 0.08;
        }
        return false;
      } catch (err) { return true; }
    }
    function enFalso(volumen, e) { const s = sobreObjeto(volumen, e); if (s === true) { error(e); return; } if (s && P && P.modo !== 'vr') app.nav.ir(s.x, s.z); }
    function tocar(clave, e) {
      if (!jugando()) return; const r = E.riesgos[clave];
      if (!r.activo) return enFalso(r.vol, e);
      if (P.encontrados.has(clave)) { app.ui.toast(T.yaEncontrado, { ms: 1400, tipo: 'ok' }); return; }
      acierto(clave, e);
    }
    Object.values(E.riesgos).forEach((r) => app.interact.add(r.vol, { sonido: false, onSelect: (e) => tocar(r.clave, e) }));
    E.senuelos.forEach((v) => app.interact.add(v, { sonido: false, onSelect: (e) => { if (jugando()) enFalso(v, e); } }));
    Object.values(E.riesgos).forEach((r) => r.fijar(r.activo));      // respeta "activo" después de registrar

    /* ---------- Pista ---------- */
    let tFaro = 0;
    function ocultarPista() { bPista.classList.remove('is-on'); if (P) P.pistaLista = false; }
    function darPista(costo = true) {
      if (!jugando()) return; const faltan = P.activos.filter((k) => !P.encontrados.has(k)); if (!faltan.length) return;
      const pos = app.nav.posicion(new THREE.Vector3()); faltan.sort((a, b) => Math.hypot(E.riesgos[a].centro[0] - pos.x, E.riesgos[a].centro[2] - pos.z) - Math.hypot(E.riesgos[b].centro[0] - pos.x, E.riesgos[b].centro[2] - pos.z));
      const k = faltan[0], r = E.riesgos[k], info = infoDe(k);
      if (costo && J.costoPista) P.pistas++;
      { const a = Math.random() * Math.PI * 2, d = 0.45 + Math.random() * 0.4; faro.position.set(r.centro[0] + Math.cos(a) * d, 0, r.centro[2] + Math.sin(a) * d); } faro.visible = true;   // marca la zona, no el punto exacto
       tFaro = J.pistaDuracion; P.sinAcierto = 0; ocultarPista();
      app.audio.play('aviso', { volumen: 0.6 }); app.ui.toast(T.pista.replace('{zona}', info.zona || 'el área'), { ms: 4200 });
      if (P.modo !== 'vr') girarHacia(r.centro, 0.9);
      pintarHud();
    }
    bPista.addEventListener('click', () => { app.audio.play('clic'); darPista(true); });

    /* ---------- Cámara (modo pantalla): girar y volar a un punto ---------- */
    const rumbo = (desde, hacia) => Math.atan2(-(hacia[0] - desde.x), -(hacia[2] - desde.z));
    const corto = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    let twCam = null;
    function girarHacia(centro, dur = 0.8) {
      const p = app.rig.position, y0 = app.rig.rotation.y, dy = corto(rumbo(p, centro) - y0), x0 = app.camera.rotation.x, d = Math.hypot(centro[0] - p.x, centro[2] - p.z), x1 = THREE.MathUtils.clamp(Math.atan2(centro[1] - (p.y + app.camera.position.y), Math.max(0.5, d)), -1.1, 1.1);
      if (twCam) twCam.cancelar(); twCam = app.tween({ dur, facil: 'entradaSalida', onUpdate: (k) => { app.rig.rotation.y = y0 + dy * k; app.camera.rotation.x = x0 + (x1 - x0) * k; }, onDone: () => { twCam = null; } });
    }
    function volarA(vista, centro, dur = 1.5) {
      const p0 = app.rig.position.clone(), p1 = new THREE.Vector3(vista[0], 0, vista[1]), y0 = app.rig.rotation.y, dy = corto(rumbo(p1, centro) - y0), x0 = app.camera.rotation.x, d = Math.hypot(centro[0] - p1.x, centro[2] - p1.z), x1 = THREE.MathUtils.clamp(Math.atan2(centro[1] - app.camera.position.y, Math.max(0.5, d)), -1.1, 1.1);
      if (twCam) twCam.cancelar(); twCam = app.tween({ dur, facil: 'entradaSalida', onUpdate: (k) => { app.rig.position.lerpVectors(p0, p1, k); app.rig.rotation.y = y0 + dy * k; app.camera.rotation.x = x0 + (x1 - x0) * k; }, onDone: () => { twCam = null; } });
    }

    /* ---------- Final: resultado → repaso → tabla ---------- */
    let tRes = null;
    function finalizar(motivo) {
      if (!P || P.fase === 'resultado' || P.fase === 'repaso' || P.fase === 'fin') return;
      cerrarFicha(true); ocultarPista(); faro.visible = false; P.fase = 'resultado'; P.motivo = motivo; app.capa.classList.add('seg-fin');
      const n = P.encontrados.size, t = P.activos.length, todos = n >= t;
      P.usado = Math.round(J.tiempo - P.restante); P.bono = todos ? Math.floor(P.restante) * J.puntosPorSegundo : 0; P.total = puntosAhora() + P.bono;
      P.nivel = NIVELES.find((v) => n >= Math.min(v.minimo, t)) || NIVELES[NIVELES.length - 1]; if (todos) P.nivel = NIVELES[0];
      P.faltan = E.orden.filter((k) => P.activos.includes(k) && !P.encontrados.has(k));
      app.sesion.fijarPuntos(P.total); app.hud.set({ tiempo: null });
      app.audio.play(todos ? 'exito' : 'fin'); app.haptic('ambas', 0.6, 120);
      const hayRepaso = J.repaso && P.faltan.length > 0;
      const seguir = () => { clearTimeout(tRes); tRes = null; res.classList.remove('is-on'); cerrarPanelVR(); if (!P) return; if (hayRepaso) repasar(0); else concluir(); };
      const saltar = () => { clearTimeout(tRes); tRes = null; res.classList.remove('is-on'); cerrarPanelVR(); concluir(); };
      if (P.modo === 'vr') {
        panelVR = app.ui.panel({ etiqueta: T.resultadoEtiqueta, titulo: P.nivel.nombre, texto: `${T.aciertos}: ${n} de ${t}\n${T.tiempoUsado}: ${fmtT(P.usado)}   ·   ${T.errores}: ${P.errores}\n${T.puntaje}: ${fmtN(P.total)} ${SUF}`, ancho: 1.1, posicion: frenteA(1.6, 1.45),
          botones: hayRepaso ? [{ texto: T.verFaltantes, onClick: seguir }, { texto: T.verTabla, primario: false, onClick: saltar }] : [{ texto: T.verTabla, onClick: saltar }] });
      } else {
        res.innerHTML = `<div class="seg-res__card" role="dialog" aria-label="${esc(T.resultadoEtiqueta)}">
          <div class="seg-medalla">${ICO.escudo}</div><span class="seg-chip">${esc(todos ? T.todos : T.resultadoEtiqueta)}</span>
          <h1>${esc(P.nivel.nombre)}</h1><p class="seg-res__txt">${esc(P.nivel.texto || '')}</p>
          <div class="seg-datos"><div class="seg-dato"><b>${n}<small>de ${t}</small></b><span>${esc(T.aciertos)}</span></div><div class="seg-dato"><b>${fmtT(P.usado)}</b><span>${esc(T.tiempoUsado)}</span></div><div class="seg-dato"><b>${P.errores}</b><span>${esc(T.errores)}</span></div></div>
          <div class="seg-total"><span>${esc(T.puntaje)}</span><b>${fmtN(P.total)}<small>${esc(SUF)}</small></b></div>
          <div class="seg-res__btns">${hayRepaso ? `<button type="button" class="seg-btn" data-a="repaso"><i></i><span>${esc(T.verFaltantes)} (${P.faltan.length})</span></button><button type="button" class="seg-btn seg-btn--sec" data-a="tabla"><span>${esc(T.verTabla)}</span></button>` : `<button type="button" class="seg-btn" data-a="tabla"><i></i><span>${esc(T.verTabla)}</span></button>`}</div></div>`;
        res.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', () => { app.audio.play('clic'); (b.dataset.a === 'repaso' ? seguir : saltar)(); }));
        requestAnimationFrame(() => res.classList.add('is-on'));
        if (J.segundosResultado > 0) { const barra = res.querySelector('.seg-btn i'); if (barra) barra.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: J.segundosResultado * 1000, fill: 'forwards', easing: 'linear' }); }
      }
      if (J.segundosResultado > 0) tRes = setTimeout(seguir, J.segundosResultado * 1000);
    }
    function repasar(i) {
      if (!P) return; if (i >= P.faltan.length) { concluir(); return; }
      P.fase = 'repaso'; const clave = P.faltan[i], r = E.riesgos[clave];
      if (P.modo === 'vr') app.nav.ir(r.vista[0], r.vista[1], { giro: rumbo({ x: r.vista[0], z: r.vista[1] }, r.centro), forzar: true }); else volarA(r.vista, r.centro, i === 0 ? 1.6 : 1.3);
      enfocar(r); app.audio.play('whoosh', { volumen: 0.5 });
      setTimeout(() => { if (!P || P.fase !== 'repaso' || P.faltan[i] !== clave) return; abrirFicha(clave, { repaso: true, indice: i, de: P.faltan.length, boton: i < P.faltan.length - 1 ? T.siguiente : T.verTabla, segundos: J.segundosRepaso, alCerrar: () => repasar(i + 1) }); }, P.modo === 'vr' ? 450 : 700);
    }
    function concluir() {
      if (!P || P.fase === 'fin') return; const motivo = P.motivo === 'tiempo' ? 'tiempo' : 'completado'; P.fase = 'fin'; enfocar(null); cerrarFicha(true);
      app.sesion.fijarPuntos(P.total); app.sesion.terminar(motivo);
    }

    /* El botón «Terminar» del kit cerraría la sesión sin mostrar el resultado: primero se muestra (gancho alPedirTerminar). */
    construir.pedirTerminar = () => {
      if (!P) return true;
      if (P.fase === 'jugando' || P.fase === 'ficha') finalizar('completado'); else if (P.fase === 'resultado' || P.fase === 'repaso') { clearTimeout(tRes); res.classList.remove('is-on'); concluir(); }
      return false;
    };

    /* ---------- Datos extra de cada partida (una sola fila en el CSV) ---------- */
    construir.datosPartida = () => { const x = extraPartida; extraPartida = null; return x; };   // gancho datosPartida del kit

    /* ---------- Atracción: resalta un riesgo de ejemplo mientras pasa la cámara ---------- */
    const etq = app.ui.etiqueta({ texto: ' ', alto: 0.16, posicion: [0, -10, 0], color: '#f2a915' }); etq.objeto.material.depthTest = false; etq.objeto.renderOrder = 31; etq.objeto.raycast = () => {}; etq.visible(false);
    let ejemplo = null, tEjemplo = 0; const _d = new THREE.Vector3(), _v = new THREE.Vector3();
    function atraccion(dt) {
      const cam = app.espectador.camara; cam.getWorldPosition(_c); cam.getWorldDirection(_d); tEjemplo += dt;
      let mejor = null, mp = 0.86;
      enEspera.forEach((k) => { const r = E.riesgos[k]; _v.set(r.centro[0], Math.max(0.5, r.centro[1]), r.centro[2]).sub(_c); const dist = _v.length(); if (dist > 9.5 || dist < 1.2) return; const p = _v.normalize().dot(_d) + (r === ejemplo ? 0.05 : 0); if (p > mp) { mp = p; mejor = r; } });
      if (mejor !== ejemplo && (tEjemplo > 1.2 || !mejor)) { ejemplo = mejor; tEjemplo = 0; if (mejor) { etq.set(`${T.atraccion}: ${infoDe(mejor.clave).titulo}`); } }
      enfocar(ejemplo); etq.visible(!!ejemplo);
      if (ejemplo) { const d = _c.distanceTo(_v.set(ejemplo.centro[0], ejemplo.centro[1], ejemplo.centro[2])), base = Math.max(ejemplo.radio * 2, d * 0.1); etq.objeto.position.set(ejemplo.centro[0], ejemplo.centro[1] + base * 0.5 + d * 0.035 + 0.08, ejemplo.centro[2]); const h = Math.max(0.12, d * 0.034), w = etq.objeto.scale.x / etq.objeto.scale.y; etq.objeto.scale.set(h * w, h, 1); }
    }

    /* ---------- Cada cuadro ---------- */
    let tAct = 0;
    app.onUpdate((dt) => {
      E.actualizar(dt);
      marcadores.forEach((x) => orientar(x, dt)); orientar(foco, dt);
      if (tToque < 0.6) { tToque += dt; const k = tToque / 0.6; camAct().getWorldPosition(_c); const d = toque.position.distanceTo(_c); toque.scale.setScalar((0.12 + k * 0.22) * Math.max(1, d * 0.45)); matToque.opacity = 0.9 * (1 - k); _m4.lookAt(_c, toque.position, UP); toque.quaternion.setFromRotationMatrix(_m4); } else toque.visible = false;
      if (faro.visible) { tFaro -= dt; const s = 1 + 0.07 * Math.sin(app.tiempo * 5); faro.userData.aro.scale.set(s, 1, s); faro.userData.haz.material.opacity = Math.min(1, tFaro * 1.5) * (0.75 + 0.25 * Math.sin(app.tiempo * 5)); if (tFaro <= 0) faro.visible = false; }
      if (!P) { if (app.modo === 'espera') atraccion(dt); else { enfocar(null); etq.visible(false); } return; }
      etq.visible(false);
      if (P.fase === 'jugando' || (P.fase === 'ficha' && !J.pausarEnFicha)) {
        const antes = Math.ceil(P.restante); P.restante = Math.max(0, P.restante - dt); const s = Math.ceil(P.restante); app.hud.set({ tiempo: P.restante });
        if (s !== antes) { if (s === J.avisoTiempo && J.tiempo > J.avisoTiempo) { app.audio.play('aviso'); app.haptic('ambas', 0.5, 100); app.ui.toast(`Quedan ${s} segundos`, { ms: 2400 }); } if (s <= 5 && s > 0) app.audio.play('tic'); }
        if (P.restante <= 0) { finalizar('tiempo'); return; }
      }
      if (P.fase === 'jugando' && J.pistaSegundos > 0) {
        P.sinAcierto += dt;
        if (!P.pistaLista && !faro.visible && P.sinAcierto >= J.pistaSegundos) { if (P.modo === 'vr') darPista(false); else { P.pistaLista = true; bPista.classList.add('is-on'); } }
      }
      // durante el resultado y el repaso nadie tiene que tocar la pantalla: se evita el aviso de inactividad
      if (P.fase === 'resultado' || P.fase === 'repaso' || P.fase === 'ficha') { const ahora = performance.now(); if (ahora - tAct > 1000) { tAct = ahora; app.emit('actividad'); } }   // con reloj real: no depende de los cuadros por segundo
    });

    /* ---------- Entre visitantes ---------- */
    app.on('restablecer', () => {
      app.capa.classList.remove('seg-fin'); clearTimeout(tRes); tRes = null; cerrarFicha(true); res.classList.remove('is-on'); ocultarPista(); faro.visible = false; limpiarMarcadores(); if (twCam) { twCam.cancelar(); twCam = null; }
      app.camera.rotation.x = 0; enEspera = sortear(); aplicar(enEspera); ejemplo = null;
    });

    app.espectador.ruta(E.ruta, { segundosPorTramo: 6.5 });

    /* ---------- Para el flujo de experiencia() ---------- */
    construir.iniciar = (modo, visitante) => {
      const activos = sortear(); ultimoConjunto = activos.slice(); app.datos.set('ultimoConjunto', activos); aplicar(activos); enEspera = activos; limpiarMarcadores();
      P = { modo, activos, encontrados: new Set(), errores: 0, pistas: 0, restante: J.tiempo, fase: 'jugando', sinAcierto: 0, pistaLista: false, tError: 0, usado: 0, total: 0, bono: 0, nivel: null, faltan: [] };
      pintarHud();
      const nombre = visitante && visitante.nombre ? String(visitante.nombre).trim().split(/\s+/)[0] : '';
      app.ui.toast((nombre ? `${nombre}, ` : '') + (nombre ? T.bienvenida.charAt(0).toLowerCase() + T.bienvenida.slice(1) : T.bienvenida).replace('{total}', activos.length), { ms: 4200 });
    };
    construir.terminar = (resumen) => {
      app.capa.classList.remove('seg-fin'); clearTimeout(tRes); tRes = null; cerrarFicha(true); res.classList.remove('is-on'); ocultarPista(); faro.visible = false; enfocar(null);
      if (P) { const n = P.encontrados.size; extraPartida = { aciertos: n, riesgos: P.activos.length, errores: P.errores, pistas: P.pistas, segundos: P.usado || Math.round(J.tiempo - P.restante), nivel: P.nivel ? P.nivel.nombre : '', encontrados: [...P.encontrados].join(' | '), faltaron: P.activos.filter((k) => !P.encontrados.has(k)).join(' | ') }; }
      P = null; void resumen;
    };

    /* ---------- Ganchos de prueba (solo con ?prueba=1) ---------- */
    if (PRUEBA) {
      const proy = (x, y, z) => { const cam = camAct(); cam.updateMatrixWorld(true); const v = new THREE.Vector3(x, y, z).project(cam), r = app.lienzo.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, visible: v.z > -1 && v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.96 }; };
      window.__SEG = {
        proy, get partida() { return P ? { ...P, encontrados: [...P.encontrados], nivel: P.nivel && P.nivel.nombre } : null; }, get enEspera() { return enEspera.slice(); },
        riesgos: () => Object.values(E.riesgos).map((r) => ({ clave: r.clave, activo: r.activo, centro: r.centro, vista: r.vista, radio: r.radio, titulo: infoDe(r.clave).titulo })),
        senuelos: () => E.senuelos.map((v) => ({ nombre: v.name, centro: v.position.toArray() })),
        camara: () => ({ x: app.rig.position.x, z: app.rig.position.z, giro: app.rig.rotation.y, inclinacion: app.camera.rotation.x, fov: app.camera.fov, modo: app.modo }),
        ejemplo: () => (ejemplo ? ejemplo.clave : null), faro: () => (faro.visible ? faro.position.toArray() : null), stats: () => app.stats(),
        /** Solo para capturas de control de calidad: coloca la cámara frente a un riesgo. */
        mirar: (clave) => { const r = E.riesgos[clave]; app.rig.position.set(r.vista[0], 0, r.vista[1]); app.rig.rotation.y = rumbo({ x: r.vista[0], z: r.vista[1] }, r.centro); app.camera.rotation.x = THREE.MathUtils.clamp(Math.atan2(r.centro[1] - app.camera.position.y, Math.hypot(r.centro[0] - r.vista[0], r.centro[2] - r.vista[1])), -1.1, 1.1); },
        fijar: (claves) => { enEspera = claves; if (P) P.activos = claves; aplicar(claves); },
      };
    }
  },

  alIniciar(app, { modo, visitante }) { construir.iniciar(modo, visitante); },
  alTerminar(app, resumen) { construir.terminar(resumen); },
  alPedirTerminar() { return construir.pedirTerminar ? construir.pedirTerminar() : true; },
  datosPartida() { return construir.datosPartida ? construir.datosPartida() : null; },
});

/* Enlace entre construir() y los ganchos de experiencia() */
function construir() {}
