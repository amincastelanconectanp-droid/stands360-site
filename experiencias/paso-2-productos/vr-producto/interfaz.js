/* =====================================================================
   Producto por dentro · Interfaz
   1) Controles en pantalla (HTML): selector de productos, ficha, barra
      de botones grandes, subtítulos.
   2) Consola de botones 3D para usar con lentes.
   ===================================================================== */
import * as THREE from 'three';

const sv = (d, t = 26) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONO = {
  explotar: sv('<rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 9 4 4M4 4h3.5M4 4v3.5M15 9l5-5M20 4h-3.5M20 4v3.5M9 15l-5 5M4 20h3.5M4 20v-3.5M15 15l5 5M20 20h-3.5M20 20v-3.5"/>'),
  armar: sv('<rect x="9" y="9" width="6" height="6" rx="1"/><path d="M3.5 3.5 8 8M8 8H4.8M8 8V4.8M20.5 3.5 16 8M16 8h3.2M16 8V4.8M3.5 20.5 8 16M8 16H4.8M8 16v3.2M20.5 20.5 16 16M16 16h3.2M16 16v3.2"/>'),
  rayos: sv('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path d="M12 2v1.5M12 20.5V22"/>'),
  funcionar: sv('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
  girar: sv('<path d="M20 12a8 8 0 0 1-13.9 5.4M4 12a8 8 0 0 1 13.9-5.4"/><path d="M18.5 3v4h-4M5.5 21v-4h4"/>'),
  tamano: sv('<path d="M4 20 20 4M14 4h6v6M10 20H4v-6"/>'),
  guiado: sv('<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5Z" fill="currentColor"/>'),
  detener: sv('<circle cx="12" cy="12" r="9"/><rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor"/>'),
  salir: sv('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h9"/>', 20),
  pista: sv('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/>', 20),
  check: sv('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 18),
  cerrar: sv('<path d="M6 6l12 12M18 6 6 18"/>', 20),
  estrella: sv('<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8Z"/>', 28),
  dedo: sv('<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3-2 5.5-5.5 5.5S7.6 19 6.5 17l-2-3.6a1.4 1.4 0 0 1 2.3-1.5L9 14"/>', 22),
  beneficio: sv('<path d="M12 3 4 6.5V12c0 4.4 3.2 7.6 8 9 4.8-1.4 8-4.6 8-9V6.5Z"/><path d="m8.8 12.2 2.3 2.3 4.2-4.6"/>', 24),
};

function el(tag, attrs, hijos) { const e = document.createElement(tag); if (attrs) for (const k of Object.keys(attrs)) { const v = attrs[k]; if (v === false || v == null) continue; if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); } if (hijos) (Array.isArray(hijos) ? hijos : [hijos]).forEach((h) => { if (h) e.appendChild(h); }); return e; }

/* ================================================================== */
/*  1) Interfaz en pantalla                                            */
/* ================================================================== */
export function crearInterfaz(app, CFG, acc) {
  const SR = CFG.showroom, raiz = el('div', { class: 'vrp' }), gestos = el('div', { class: 'vrp-gestos' });
  const prods = el('nav', { class: 'vrp-prods vrp-panel', 'aria-label': 'Productos' });
  const ficha = el('aside', { class: 'vrp-ficha vrp-panel', 'aria-live': 'polite' });
  const sub = el('div', { class: 'vrp-sub', role: 'status' }, [el('b'), el('span'), el('i')]);
  const tip = el('div', { class: 'vrp-tip' });
  const progT = el('div', { class: 'vrp-prog__t' }), progB = el('i');
  const bPista = el('button', { type: 'button', class: 'vrp-mini vrp-mini--pista', 'aria-label': 'Ver componentes faltantes', html: ICONO.pista + '<span>Ver faltantes</span>', onclick: () => acc.pista() });
  const bSalir = el('button', { type: 'button', class: 'vrp-mini', html: ICONO.salir + '<span>Terminar</span>', onclick: () => acc.terminar() });
  const prog = el('div', { class: 'vrp-prog' }, [progT, el('div', { class: 'vrp-prog__b' }, progB), bPista, bSalir]);
  const DEF = [['explotar', 'Explotar', ICONO.explotar], ['rayos', 'Rayos X', ICONO.rayos], ['funcionar', 'Funcionando', ICONO.funcionar], ['girar', 'Girar', ICONO.girar], ['tamano', 'Tamaño', ICONO.tamano], ['guiado', 'Guiado', ICONO.guiado]];
  const btn = {};
  const btns = el('div', { class: 'vrp-btns' }, DEF.map(([id, texto, ico]) => { const b = el('button', { type: 'button', class: 'vrp-ctl', 'data-ctl': id, 'aria-pressed': 'false', html: `${ico}<span>${texto}</span>`, onclick: () => acc.control(id) }); btn[id] = b; return b; }));
  const dock = el('footer', { class: 'vrp-dock vrp-panel' }, [prog, btns]);
  raiz.append(gestos, prods, ficha, sub, dock, tip); app.capa.appendChild(raiz);

  /* Disposición según la forma de la pantalla */
  let col = false;
  function medir() {
    const w = app.contenedor === document.body ? window.innerWidth : app.contenedor.clientWidth, h = app.contenedor === document.body ? window.innerHeight : app.contenedor.clientHeight;
    col = w < 860 || w < h * 0.95; raiz.classList.toggle('vrp--col', col);
    const d = Math.round(h - dock.getBoundingClientRect().top + 0) || 190; raiz.style.setProperty('--dock', d + 'px'); document.documentElement.style.setProperty('--vrp-dock', d + 'px');
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null; if (ro) { ro.observe(document.documentElement); ro.observe(dock); } window.addEventListener('resize', medir); medir();

  let fichaTipo = '';
  const poner = (...n) => ficha.replaceChildren(...n.filter(Boolean));
  const cerrarX = () => el('button', { type: 'button', class: 'vrp-x', 'aria-label': 'Cerrar ficha', html: ICONO.cerrar, onclick: () => acc.cerrarFicha() });
  const api = {
    raiz, gestos, get columna() { return col; }, medir,
    mostrar(b) { raiz.classList.toggle('is-on', !!b); if (b) requestAnimationFrame(medir); },
    /** Lista de productos: [{ id, nombre, total, descubiertas }], id actual. */
    productos(lista, actual) {
      if (prods.children.length !== lista.length + 1) {
        prods.replaceChildren(el('div', { class: 'vrp-prods__t', text: 'Productos' }), ...lista.map((p) => el('button', { type: 'button', class: 'vrp-prod', 'data-prod': p.id, 'aria-label': 'Ver ' + p.nombre, onclick: () => acc.producto(p.id) }, [
          el('span', { class: 'vrp-prod__img' }, el('img', { src: p.imagen, alt: '', draggable: 'false', onerror: (e) => { e.target.style.display = 'none'; } })),
          el('span', { class: 'vrp-prod__x' }, [el('span', { class: 'vrp-prod__n', text: p.nombre }), el('span', { class: 'vrp-prod__nc', text: p.corto || p.nombre }), el('span', { class: 'vrp-prod__p' }, [el('span', { class: 'vrp-prod__b' }, el('i')), el('span', { class: 'vrp-prod__c' }), el('span', { class: 'vrp-prod__ok', html: ICONO.check })])]),
        ])));
      }
      lista.forEach((p) => { const b = prods.querySelector(`[data-prod="${p.id}"]`); if (!b) return; b.classList.toggle('is-act', p.id === actual); b.classList.toggle('is-ok', p.descubiertas >= p.total); b.setAttribute('aria-current', p.id === actual ? 'true' : 'false'); b.querySelector('.vrp-prod__b i').style.width = (p.descubiertas / p.total * 100) + '%'; b.querySelector('.vrp-prod__c').textContent = `${p.descubiertas}/${p.total}`; });
    },
    progreso(n, total) { progT.innerHTML = `${SR.etiquetaContador || 'Componentes descubiertos'} <b>${n} de ${total}</b>`; progB.style.width = (total ? n / total * 100 : 0) + '%'; bPista.style.display = n >= total ? 'none' : ''; },
    boton(id, { activo, texto, icono, deshabilitado, nota } = {}) { const b = btn[id]; if (!b) return; if (activo != null) { b.classList.toggle('is-act', !!activo); b.setAttribute('aria-pressed', activo ? 'true' : 'false'); } if (texto != null || icono != null || nota !== undefined) { const t = texto != null ? texto : b.querySelector('span').textContent, i = icono || b.querySelector('svg').outerHTML, n = nota === undefined ? (b.querySelector('small') ? b.querySelector('small').textContent : '') : nota; b.innerHTML = `${i}<span>${t}</span>${n ? `<small>${n}</small>` : ''}`; } if (deshabilitado != null) b.disabled = !!deshabilitado; },
    get fichaAbierta() { return ficha.classList.contains('is-on'); }, get fichaTipo() { return fichaTipo; },
    cerrarFicha() { ficha.classList.remove('is-on'); fichaTipo = ''; },
    fichaIntro(P) {
      if (col) { api.cerrarFicha(); return; }      // en pantallas angostas el espacio es para el producto
      fichaTipo = 'intro'; ficha.classList.remove('is-fin');
      poner(el('div', { class: 'vrp-ficha__ceja', text: CFG.marca.nombre }), el('h2', { class: 'vrp-ficha__t', text: P.nombre }), el('p', { class: 'vrp-ficha__d', text: P.resumen }), el('div', { class: 'vrp-pista', html: ICONO.dedo + `<span>${SR.textoInicio || ''}</span>` }), col ? cerrarX() : null);
      ficha.classList.add('is-on'); ficha.scrollTop = 0;
    },
    fichaComponente(P, p, nueva) {
      fichaTipo = 'componente'; ficha.classList.remove('is-fin');
      poner(cerrarX(), el('div', { class: 'vrp-ficha__ceja', text: P.nombre }), el('h2', { class: 'vrp-ficha__t', text: p.info.nombre }), el('p', { class: 'vrp-ficha__d', text: p.info.descripcion }),
        p.info.beneficio ? el('div', { class: 'vrp-ben', html: ICONO.beneficio + `<div><b>Beneficio</b><span></span></div>` }) : null,
        el('div', { class: 'vrp-ficha__pie' }, [el('span', { class: 'vrp-nuevo', html: ICONO.check + `<span>${nueva ? 'Componente descubierto' : 'Ya lo descubriste'}</span>` }), el('span', { text: `${P.descubiertas} de ${P.total}` })]));
      const s = ficha.querySelector('.vrp-ben span'); if (s) s.textContent = p.info.beneficio;
      ficha.classList.add('is-on'); ficha.scrollTop = 0;
    },
    fichaResumen(P, { siguiente, todos }) {
      fichaTipo = 'resumen'; ficha.classList.add('is-fin');
      const dl = el('dl', { class: 'vrp-specs' }); P.especificaciones.forEach(([k, v]) => { dl.append(el('dt', { text: k }), el('dd', { text: v })); });
      poner(cerrarX(), el('div', { class: 'vrp-medalla', html: ICONO.estrella }), el('div', { class: 'vrp-ficha__ceja', text: SR.textoCompleto || 'Producto completo' }), el('h2', { class: 'vrp-ficha__t', text: P.nombre }), el('p', { class: 'vrp-ficha__d', text: P.resumen }), dl,
        el('div', { class: 'vrp-acc' }, [
          siguiente ? el('button', { type: 'button', class: 'vrp-btn vrp-btn--p', 'data-acc': 'siguiente', text: 'Ver ' + siguiente.nombre.toLowerCase(), onclick: () => acc.producto(siguiente.id) }) : null,
          todos ? el('button', { type: 'button', class: 'vrp-btn vrp-btn--p', 'data-acc': 'terminar', text: 'Terminar recorrido', onclick: () => acc.terminar() }) : null,
          el('button', { type: 'button', class: 'vrp-btn', 'data-acc': 'seguir', text: 'Seguir explorando', onclick: () => acc.cerrarFicha() }),
        ]));
      ficha.classList.add('is-on'); ficha.scrollTop = 0;
    },
    subtitulo(texto, etiqueta, progreso) { const [b, s, i] = sub.children; if (!texto) { sub.classList.remove('is-on'); return; } b.textContent = etiqueta || ''; b.style.display = etiqueta ? '' : 'none'; s.textContent = texto; i.style.width = progreso == null ? '0' : (progreso * 100) + '%'; sub.classList.add('is-on'); },
    subProgreso(k) { sub.children[2].style.width = (k * 100) + '%'; },
    tip(texto, x, y) { if (!texto) { tip.classList.remove('is-on'); return; } if (tip.textContent !== texto) tip.textContent = texto; tip.style.transform = `translate(${Math.round(x + 16)}px,${Math.round(y + 18)}px)`; tip.classList.add('is-on'); },
    /** Zona de la pantalla que queda libre para el producto (px CSS). */
    libre() {
      const R = raiz.getBoundingClientRect(), W = R.width, H = R.height, d = dock.getBoundingClientRect(), pr = prods.getBoundingClientRect(), fi = ficha.getBoundingClientRect(), abierta = ficha.classList.contains('is-on');
      const sb = sub.classList.contains('is-on') ? sub.getBoundingClientRect().top : 1e9;
      if (col) { const y0 = pr.bottom - R.top + 6, y1 = Math.min(abierta ? Math.min(d.top, fi.top) : d.top, sb) - R.top - 6; return { x0: 0, x1: W, y0, y1: Math.max(y0 + 120, y1), W, H }; }
      const fx = abierta ? W - (fi.width + 20) - 12 : W - 24;      // posición final de la ficha (no la animada)
      return { x0: pr.right - R.left + 12, x1: fx, y0: 78, y1: Math.min(d.top, sb) - R.top - 10, W, H };
    },
    destruir() { if (ro) ro.disconnect(); window.removeEventListener('resize', medir); raiz.remove(); },
  };
  return api;
}

/** Rótulos para la pantalla de espectador (segunda pantalla sin interacción). */
export function crearEspectador(app, CFG) {
  const sub = el('div', { class: 'vrp-sub' }, [el('b'), el('span'), el('i')]), t = el('div', { class: 'vrp-esp__t' }), ceja = el('div', { class: 'vrp-esp__ceja', text: CFG.marca.nombre });
  const raiz = el('div', { class: 'vrp-esp' }, [el('div', { class: 'vrp-esp__top' }, [ceja, t]), sub]); app.capa.appendChild(raiz);
  return {
    mostrar(b) { raiz.classList.toggle('is-on', !!b); },
    titulo(x) { t.textContent = x || ''; },
    subtitulo(texto, etiqueta) { const [b, s] = sub.children; if (!texto) { sub.classList.remove('is-on'); return; } b.textContent = etiqueta || ''; b.style.display = etiqueta ? '' : 'none'; s.textContent = texto; sub.classList.add('is-on'); },
    subProgreso(k) { sub.children[2].style.width = (k * 100) + '%'; },
  };
}

/* ================================================================== */
/*  2) Consola 3D para lentes                                          */
/* ================================================================== */
const FUENTE = 'Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
function boton3D(app, { texto, ancho = 0.25, alto = 0.105, onClick, primario }) {
  const PX = 1024, W = Math.round(ancho * PX), H = Math.round(alto * PX), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, fog: false })); m.name = 'botonVR';
  const st = { texto, activo: false, sobre: false, apagado: false };
  function pintar() {
    c.clearRect(0, 0, W, H); c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 22);
    c.fillStyle = st.activo ? primario : st.sobre ? 'rgba(52,64,96,0.98)' : 'rgba(14,18,30,0.94)'; c.fill();
    c.lineWidth = 3; c.strokeStyle = st.activo ? 'rgba(255,255,255,0.7)' : st.sobre ? 'rgba(170,195,255,0.9)' : 'rgba(150,175,235,0.35)'; c.stroke();
    c.fillStyle = st.apagado ? 'rgba(238,242,252,0.35)' : '#eef2fc'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 38px ${FUENTE}`; c.fillText(st.texto, W / 2, H / 2 + 2, W - 30);
    tex.needsUpdate = true;
  }
  pintar();
  app.interact.add(m, { label: '', onHover: () => { st.sobre = true; pintar(); }, onHoverEnd: () => { st.sobre = false; pintar(); }, onSelect: () => { if (!st.apagado && onClick) onClick(); } });
  return { objeto: m, set(n) { let c2 = false; for (const k in n) if (st[k] !== n[k]) { st[k] = n[k]; c2 = true; } if (c2) pintar(); } };
}

/** Consola de botones frente al visitante (solo visible con lentes). */
export function crearConsolaVR(app, CFG, acc) {
  const g = new THREE.Group(); g.name = 'consolaVR'; g.visible = false;
  const primario = CFG.marca.colores.primario;
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: 0x0c0f16, roughness: 0.35, metalness: 0.6 })); base.position.z = -0.014; g.add(base);
  const DEF = [['explotar', 'Explotar'], ['rayos', 'Rayos X'], ['funcionar', 'Funcionando'], ['girar', 'Girar'], ['tamano', 'Tamaño'], ['guiado', 'Recorrido guiado'], ['siguiente', 'Otro producto'], ['terminar', 'Terminar']];
  const btn = {};
  DEF.forEach(([id, texto], i) => { const b = boton3D(app, { texto, primario, onClick: () => (id === 'siguiente' ? acc.siguiente() : id === 'terminar' ? acc.terminar() : acc.control(id)) }); b.objeto.position.set(-0.405 + (i % 4) * 0.27, i < 4 ? 0.066 : -0.066, 0); g.add(b.objeto); btn[id] = b; });
  g.position.set(0, 0.98, 1.12); g.rotation.x = -0.6; app.scene.add(g);
  return { grupo: g, boton(id, o) { if (btn[id]) btn[id].set(o); }, mostrar(b) { g.visible = !!b; } };
}
