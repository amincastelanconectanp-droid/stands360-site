/* =====================================================================
   Producto por dentro · Showroom
   Estudio de marca: piso oscuro pulido con reflejo, muro con el nombre
   de la marca retroiluminado, pedestales con luz y luz de galería.
   ===================================================================== */
import * as THREE from 'three';

const TAU = Math.PI * 2;

/* ---------- texturas generadas (sin archivos) ---------- */
function lienzo(w, h, pintar) { const c = document.createElement('canvas'); c.width = w; c.height = h; pintar(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function texRadial(stops, tam = 256) { return lienzo(tam, tam, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([p, col]) => g.addColorStop(p, col)); c.fillStyle = g; c.fillRect(0, 0, w, w); }); }
function texVertical(stops, h = 256) { return lienzo(8, h, (c, w, hh) => { const g = c.createLinearGradient(0, 0, 0, hh); stops.forEach(([p, col]) => g.addColorStop(p, col)); c.fillStyle = g; c.fillRect(0, 0, w, hh); }); }
export function texPunto() { return texRadial([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.75)'], [1, 'rgba(255,255,255,0)']], 64); }

const FUENTE = 'Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

/* ---------- piso con reflejo plano ---------- */
function crearPiso(app, CFG, color) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, envMapIntensity: 0 });
  const u = { tReflejo: { value: null }, uMatrizReflejo: { value: new THREE.Matrix4() }, uFuerza: { value: 0 }, uPaso: { value: new THREE.Vector2(0.002, 0.002) }, uRadio: { value: 7.5 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uMatrizReflejo;\nvarying vec4 vReflejo;\nvarying vec3 vMundo;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 pMundo = modelMatrix * vec4(transformed, 1.0);\nvMundo = pMundo.xyz;\nvReflejo = uMatrizReflejo * pMundo;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tReflejo;\nuniform float uFuerza;\nuniform vec2 uPaso;\nuniform float uRadio;\nvarying vec4 vReflejo;\nvarying vec3 vMundo;')
      .replace('#include <opaque_fragment>', `
        if (uFuerza > 0.001) {
          vec2 ruv = vReflejo.xy / max(vReflejo.w, 0.0001);
          float lejos = length(vMundo.xz);
          vec2 p = uPaso * (1.0 + lejos * 0.3);
          vec3 rc = texture2D(tReflejo, ruv).rgb * 0.24;
          rc += (texture2D(tReflejo, ruv + vec2(p.x, 0.0)).rgb + texture2D(tReflejo, ruv - vec2(p.x, 0.0)).rgb) * 0.11;
          rc += (texture2D(tReflejo, ruv + vec2(0.0, p.y)).rgb + texture2D(tReflejo, ruv - vec2(0.0, p.y)).rgb) * 0.13;
          rc += (texture2D(tReflejo, ruv + p).rgb + texture2D(tReflejo, ruv - p).rgb + texture2D(tReflejo, ruv + vec2(p.x, -p.y)).rgb + texture2D(tReflejo, ruv + vec2(-p.x, p.y)).rgb) * 0.07;
          vec3 vv = normalize(cameraPosition - vMundo);
          float fres = pow(1.0 - clamp(vv.y, 0.0, 1.0), 2.2);
          float borde = 1.0 - smoothstep(uRadio * 0.45, uRadio, lejos);
          outgoingLight += rc * uFuerza * borde * mix(0.4, 1.0, fres);
        }
        #include <opaque_fragment>`);
  };
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(44, 44).rotateX(-Math.PI / 2), mat); piso.name = 'piso'; piso.receiveShadow = true;

  /* Cámara espejo y destino del reflejo */
  const rt = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: true, samples: 0 }); rt.texture.colorSpace = THREE.SRGBColorSpace; rt.texture.generateMipmaps = false;
  u.tReflejo.value = rt.texture;
  const camV = new THREE.PerspectiveCamera(), normal = new THREE.Vector3(0, 1, 0), origen = new THREE.Vector3(0, 0, 0);
  const pCam = new THREE.Vector3(), vista = new THREE.Vector3(), mira = new THREE.Vector3(), objetivo = new THREE.Vector3(), rot = new THREE.Matrix4(), plano = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), tam = new THREE.Vector2();
  const ocultos = [piso]; let activo = false, llamadas = 0, triangulos = 0;
  const reflejo = {
    ocultar(o) { ocultos.push(o); return o; },
    get activo() { return activo; },
    get costo() { return { drawCalls: llamadas, triangulos }; },
    apagar() { activo = false; u.uFuerza.value = 0; llamadas = 0; triangulos = 0; },
    /** Dibuja la escena reflejada desde la cámara dada. Llamar antes del dibujo principal. */
    render(camara, fuerza = 0.5) {
      const r = app.renderer; r.getDrawingBufferSize(tam);
      const w = Math.max(64, Math.min(1024, Math.round(tam.x * 0.5))), h = Math.max(64, Math.round(w * tam.y / Math.max(1, tam.x)));
      if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      u.uPaso.value.set(1.1 / w, 1.1 / h);
      camara.updateMatrixWorld(true); pCam.setFromMatrixPosition(camara.matrixWorld);
      if (pCam.y <= 0.02) { reflejo.apagar(); return; }
      vista.subVectors(origen, pCam).reflect(normal).negate().add(origen);
      rot.extractRotation(camara.matrixWorld); mira.set(0, 0, -1).applyMatrix4(rot).add(pCam);
      objetivo.subVectors(origen, mira).reflect(normal).negate().add(origen);
      camV.position.copy(vista); camV.up.set(0, 1, 0).applyMatrix4(rot).reflect(normal); camV.lookAt(objetivo);
      camV.near = camara.near; camV.far = camara.far; camV.updateMatrixWorld(true); camV.matrixWorldInverse.copy(camV.matrixWorld).invert(); camV.projectionMatrix.copy(camara.projectionMatrix); camV.projectionMatrix.elements[8] *= -1; camV.projectionMatrixInverse.copy(camV.projectionMatrix).invert();
      u.uMatrizReflejo.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(camV.projectionMatrix).multiply(camV.matrixWorldInverse);
      // plano de recorte oblicuo: nada por debajo del piso entra al reflejo
      plano.setFromNormalAndCoplanarPoint(normal, origen).applyMatrix4(camV.matrixWorldInverse); clip.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant);
      const pm = camV.projectionMatrix.elements; q.set((Math.sign(clip.x) + pm[8]) / pm[0], (Math.sign(clip.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]); clip.multiplyScalar(2 / clip.dot(q));
      pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1 - 0.003; pm[14] = clip.w;
      const vis = ocultos.map((o) => o.visible); ocultos.forEach((o) => { o.visible = false; });
      const rtPrev = r.getRenderTarget(), xr = r.xr.enabled, sa = r.shadowMap.autoUpdate, niebla = app.scene.fog; r.xr.enabled = false; r.shadowMap.autoUpdate = false;
      r.setRenderTarget(rt); r.clear(); r.render(app.scene, camV); llamadas = r.info.render.calls; triangulos = r.info.render.triangles;
      r.setRenderTarget(rtPrev); r.xr.enabled = xr; r.shadowMap.autoUpdate = sa; app.scene.fog = niebla;
      ocultos.forEach((o, i) => { o.visible = vis[i]; });
      activo = true; u.uFuerza.value = fuerza;
    },
  };
  return { piso, reflejo };
}

/* ---------- pedestal ---------- */
function crearPedestal({ radio = 0.45, alto = 0.9, primario, acento, central = false }) {
  const g = new THREE.Group(); g.name = central ? 'pedestalCentral' : 'pedestal';
  const mCuerpo = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texVertical([[0, '#3a4257'], [0.08, '#262c3b'], [0.55, '#151923'], [1, '#0b0d13']]), roughness: 0.42, metalness: 0.45, envMapIntensity: 0.9 });
  const mTapa = new THREE.MeshStandardMaterial({ color: 0x1b202b, roughness: 0.3, metalness: 0.65, envMapIntensity: 0.8 });
  const mAro = new THREE.MeshStandardMaterial({ color: acento, roughness: 0.25, metalness: 1, envMapIntensity: 1.2 });
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, 1, central ? 72 : 48, 1, true).translate(0, 0.5, 0), mCuerpo); cuerpo.castShadow = true; cuerpo.receiveShadow = true;
  const tapa = new THREE.Mesh(new THREE.CircleGeometry(radio, central ? 72 : 48).rotateX(-Math.PI / 2), mTapa); tapa.receiveShadow = true;
  const aro = new THREE.Mesh(new THREE.TorusGeometry(radio - 0.004, 0.006, 8, central ? 96 : 64).rotateX(Math.PI / 2), mAro);
  const led = new THREE.Mesh(new THREE.CylinderGeometry(radio + 0.004, radio + 0.004, 0.022, central ? 72 : 48, 1, true), new THREE.MeshBasicMaterial({ color: primario, toneMapped: false })); led.position.y = 0.03;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(radio * 5.2, radio * 5.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texRadial([[0, 'rgba(255,255,255,0)'], [0.36, 'rgba(255,255,255,0)'], [0.4, 'rgba(255,255,255,0.75)'], [0.55, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']]), color: primario, transparent: true, opacity: central ? 0.55 : 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); halo.position.y = 0.004; halo.renderOrder = 2;
  const contacto = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texRadial([[0, 'rgba(0,0,0,0.85)'], [0.45, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,0)']]), transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); contacto.renderOrder = 3;
  g.add(cuerpo, tapa, aro, led, halo, contacto);
  let plato = null;
  if (central) {
    plato = new THREE.Group(); plato.name = 'plato';
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(radio * 0.86, radio * 0.88, 0.016, 72).translate(0, 0.008, 0), new THREE.MeshStandardMaterial({ color: 0x232936, roughness: 0.22, metalness: 0.85, envMapIntensity: 0.9 })); disco.receiveShadow = true; disco.castShadow = true;
    const marcas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.004, 0.002, 0.03), new THREE.MeshBasicMaterial({ color: acento, toneMapped: false, transparent: true, opacity: 0.8 }), 24);
    const o = new THREE.Object3D(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; o.position.set(Math.sin(a) * radio * 0.8, 0.0175, Math.cos(a) * radio * 0.8); o.rotation.y = a; o.scale.set(1, 1, i % 6 === 0 ? 1.6 : 0.8); o.updateMatrix(); marcas.setMatrixAt(i, o.matrix); } marcas.instanceMatrix.needsUpdate = true;
    plato.add(disco, marcas); g.add(plato);
  }
  const api = {
    grupo: g, plato, radio, alto: 0,
    /** Cambia la altura del pedestal (m). */
    altura(h) { api.alto = h; cuerpo.scale.y = h; tapa.position.y = h; aro.position.y = h; contacto.position.y = h + (central ? 0.019 : 0.003); if (plato) plato.position.y = h; },
    /** Tamaño de la sombra de contacto bajo el producto (m). */
    sombra(ancho, fondo, op = 0.8) { contacto.scale.set(Math.min(radio * 2.4, ancho), 1, Math.min(radio * 2.4, fondo)); contacto.material.opacity = op; },
    led, halo, contacto,
  };
  api.altura(alto); api.sombra(radio * 1.4, radio * 1.4, 0);
  return api;
}

/* ---------- muro de marca ---------- */
function crearMuro(CFG, primario, acento, alTenerLogo) {
  const g = new THREE.Group(); g.name = 'muroMarca';
  const ANCHO = 20, ALTO = 5.6, Z = -4.6;
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, ALTO), new THREE.MeshBasicMaterial({ color: 0x030406 })); fondo.position.set(0, ALTO / 2, Z); g.add(fondo);
  // Listones verticales (un solo dibujo)
  const n = 150, paso = ANCHO / n, liston = new THREE.InstancedMesh(new THREE.BoxGeometry(paso * 0.52, ALTO, 0.05), new THREE.MeshLambertMaterial({ color: 0x1a1e28 }), n);
  const o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set(-ANCHO / 2 + paso * (i + 0.5), ALTO / 2, Z + 0.03); o.updateMatrix(); liston.setMatrixAt(i, o.matrix); } liston.instanceMatrix.needsUpdate = true; g.add(liston);
  // Baño de luz que sube desde el piso y baja del techo (textura, sin luces extra)
  const bano = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, ALTO), new THREE.MeshBasicMaterial({ map: texVertical([[0, 'rgba(255,255,255,0.13)'], [0.2, 'rgba(255,255,255,0.02)'], [0.6, 'rgba(255,255,255,0.0)'], [0.88, 'rgba(255,255,255,0.03)'], [1, 'rgba(255,255,255,0.22)']]), color: new THREE.Color(primario).lerp(new THREE.Color(0xffffff), 0.55), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); bano.position.set(0, ALTO / 2, Z + 0.062); g.add(bano);
  // Panel liso con el nombre retroiluminado
  const PW = 5.0, PH = 1.42, PY = 2.06;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, 0.08), new THREE.MeshStandardMaterial({ color: 0x0c0f16, roughness: 0.3, metalness: 0.6, envMapIntensity: 0.55 })); panel.position.set(0, PY, Z + 0.11); g.add(panel);
  const filete = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.012, 0.085), new THREE.MeshBasicMaterial({ color: acento, toneMapped: false })); filete.position.set(0, PY - PH / 2 + 0.006, Z + 0.112); g.add(filete);
  const haloPanel = new THREE.Mesh(new THREE.PlaneGeometry(PW * 1.45, PH * 2.3), new THREE.MeshBasicMaterial({ map: texRadial([[0, 'rgba(255,255,255,0.55)'], [0.5, 'rgba(255,255,255,0.16)'], [1, 'rgba(255,255,255,0)']]), color: primario, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); haloPanel.position.set(0, PY, Z + 0.066); g.add(haloPanel);

  const W = 2048, H = 560, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const cvG = document.createElement('canvas'); cvG.width = W / 4; cvG.height = H / 4; const cg = cvG.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const texG = new THREE.CanvasTexture(cvG); texG.colorSpace = THREE.SRGBColorSpace;
  const nombre = String(CFG.marca.nombre || '').trim(), lema = String(CFG.marca.lema || '').trim();
  function pintar(img) {
    c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle';
    const yN = lema ? H * 0.40 : H * 0.5;
    if (img) { const k = Math.min(W * 0.72 / img.width, H * 0.5 / img.height), w = img.width * k, h = img.height * k; c.drawImage(img, (W - w) / 2, yN - h / 2, w, h); }
    else {
      let f = 215; const esp = 0.16; c.fillStyle = '#ffffff';
      const medir = () => { c.font = `800 ${f}px ${FUENTE}`; try { c.letterSpacing = `${f * esp}px`; } catch (e) { /* */ } return c.measureText(nombre.toUpperCase()).width; };
      while (medir() > W * 0.8 && f > 60) f -= 8;
      c.fillText(nombre.toUpperCase(), W / 2 + f * esp / 2, yN);
    }
    if (lema) { const f2 = 46; c.font = `500 ${f2}px ${FUENTE}`; try { c.letterSpacing = `${f2 * 0.3}px`; } catch (e) { /* */ } c.fillStyle = 'rgba(214,222,242,0.82)'; c.fillText(lema.toUpperCase(), W / 2 + f2 * 0.15, H * 0.82, W * 0.86);
      c.fillStyle = '#' + new THREE.Color(acento).getHexString(); c.fillRect(W / 2 - 60, H * 0.665, 120, 5); }
    try { c.letterSpacing = '0px'; } catch (e) { /* */ }
    cg.clearRect(0, 0, cvG.width, cvG.height); cg.filter = 'blur(14px)'; cg.drawImage(cv, 0, 0, cvG.width, cvG.height); cg.filter = 'none';
    tex.needsUpdate = true; texG.needsUpdate = true;
  }
  pintar(null);
  const src = CFG.marca.logoMuro || '';
  if (src) { const im = new Image(); im.onload = () => { pintar(im); if (alTenerLogo) alTenerLogo(); }; im.onerror = () => {}; im.src = src; }
  const wm = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.92, PW * 0.92 * H / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false })); wm.position.set(0, PY, Z + 0.156); wm.renderOrder = 4; g.add(wm);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.92, PW * 0.92 * H / W), new THREE.MeshBasicMaterial({ map: texG, color: new THREE.Color(primario).lerp(new THREE.Color(0xffffff), 0.35), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false })); glow.position.set(0, PY, Z + 0.153); glow.scale.setScalar(1.03); glow.renderOrder = 3; g.add(glow);
  g.userData.z = Z;
  return g;
}

/* ---------- showroom completo ---------- */
export function crearShowroom(app, CFG) {
  const { scene } = app, col = CFG.marca.colores, primario = new THREE.Color(col.primario), acento = new THREE.Color(col.acento), fondo = new THREE.Color(col.fondo);
  const g = new THREE.Group(); g.name = 'showroom'; scene.add(g);
  scene.background = fondo.clone();

  const { piso, reflejo } = crearPiso(app, CFG, new THREE.Color(0x0b0d13)); g.add(piso);
  const muro = crearMuro(CFG, primario, acento); g.add(muro);

  // Muros laterales y techo (apenas visibles: dan profundidad y cierran el espacio)
  const mLado = new THREE.MeshBasicMaterial({ color: 0x040509 });
  [-1, 1].forEach((s) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.6), mLado); l.position.set(s * 10, 2.8, 4); l.rotation.y = -s * Math.PI / 2; g.add(l); });
  const techo = new THREE.Mesh(new THREE.PlaneGeometry(22, 22).rotateX(Math.PI / 2), mLado); techo.position.set(0, 5.6, 4); g.add(techo);

  // Luminarias: aro sobre el pedestal central y dos líneas de luz
  const mLuz = new THREE.MeshBasicMaterial({ color: 0xfff6e8, toneMapped: false });
  const aroLuz = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.022, 10, 96).rotateX(Math.PI / 2), mLuz); aroLuz.position.set(0, 4.35, 0); g.add(aroLuz);
  const haloAro = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: texRadial([[0, 'rgba(255,255,255,0)'], [0.42, 'rgba(255,255,255,0)'], [0.54, 'rgba(255,255,255,0.5)'], [0.66, 'rgba(255,255,255,0.08)'], [1, 'rgba(255,255,255,0)']]), color: 0xfff1dc, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); haloAro.position.set(0, 4.36, 0); g.add(haloAro);
  [-3.6, 3.6].forEach((x) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 5.4), mLuz); b.position.set(x, 5.2, -1.2); g.add(b); });
  // Cono de luz tenue sobre el producto (falso volumen)
  const cono = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.5, 3.5, 48, 1, true), new THREE.MeshBasicMaterial({ map: texVertical([[0, 'rgba(255,255,255,0.5)'], [0.5, 'rgba(255,255,255,0.12)'], [1, 'rgba(255,255,255,0)']]), color: 0xfff1dc, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); cono.position.set(0, 2.6, 0); cono.renderOrder = 6; cono.raycast = () => {}; g.add(cono);

  /* Luces reales: pocas, para sostener 72 cuadros con lentes */
  const hemi = new THREE.HemisphereLight(0xcfd8ff, 0x0a0c12, 0.22); g.add(hemi);
  const clave = new THREE.SpotLight(0xfff3e0, 52, 12, 0.5, 0.65, 1.6); clave.position.set(1.1, 4.6, 2.1); clave.target.position.set(0, 1.0, 0); clave.castShadow = true;
  clave.shadow.mapSize.set(2048, 2048); clave.shadow.camera.near = 1.5; clave.shadow.camera.far = 9; clave.shadow.bias = -0.0004; clave.shadow.normalBias = 0.012; clave.shadow.radius = 5; g.add(clave, clave.target);
  const relleno = new THREE.DirectionalLight(0xbfd0ff, 0.5); relleno.position.set(-4, 3.2, 4.5); g.add(relleno);
  const contra = new THREE.DirectionalLight(primario.clone().lerp(new THREE.Color(0xffffff), 0.5), 1.25); contra.position.set(-2.5, 3.4, -4.5); g.add(contra);

  /* Pedestales */
  const central = crearPedestal({ radio: 0.6, alto: 0.8, primario, acento, central: true }); g.add(central.grupo);
  const POS = [[-1.6, -2.1], [1.6, -2.1], [-2.9, -1.15], [2.9, -1.15], [-3.5, -3.0], [3.5, -3.0]];
  const ranuras = POS.map(([x, z]) => { const p = crearPedestal({ radio: 0.4, alto: 0.92, primario, acento }); p.grupo.position.set(x, 0, z); p.grupo.visible = false; g.add(p.grupo); return { x, z, pedestal: p, soporte: null }; });

  [cono, haloAro].forEach((o) => reflejo.ocultar(o));
  return { grupo: g, piso, reflejo, muro, central, ranuras, luces: { hemi, clave, relleno, contra }, cono };
}
