// "Every piece, designed for you" — floating 3D web-design pieces with little tricks
// (Your New Idea homepage). Pointer clicks the button, code catches fire, stars fill in,
// fonts swap, swatches fan out, shine sweeps. Hover lifts a piece; click spins it.
import * as THREE from 'three';
import { RoomEnvironment } from '/vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from '/vendor/RoundedBoxGeometry.js';

const canvas = document.getElementById('orbs');
const hero = document.getElementById('design');
const stage = document.querySelector('.pieces-copy');
if (canvas && hero && stage) (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);

function start() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) { return; }
  const small = matchMedia('(max-width: 940px)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(devicePixelRatio, small ? 1.5 : 2);
  renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 16);
  const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8c89ff, 2.2); rim.position.set(6, -2, -6); scene.add(rim);

  const M = (o) => new THREE.MeshPhysicalMaterial(Object.assign({ roughness: 0.2, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 }, o));
  const mat = {
    violet: M({ color: 0x5f5cff }),
    pearl: M({ color: 0xeef0f7, roughness: 0.28 }),
    onyx: M({ color: 0x101219, roughness: 0.14, metalness: 0.3 }),
    cyan: M({ color: 0x47d3db }),
    pink: M({ color: 0xff6fae }),
  };
  const HEAD = "600 {s}px 'Inter Tight', 'Inter', system-ui, sans-serif";

  // ---------- helpers ----------
  function faceCanvas(w, h, px = 512) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); return c; }
  function faceMesh(c, w, h) {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  }
  function face(w, h, draw) { const c = faceCanvas(w, h); draw(c.getContext('2d'), c.width, c.height); return faceMesh(c, w, h); }
  function rbox(w, h, d, r, m) { return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 6, r), m); }
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));

  // a sweep of light, clipped to a rounded rectangle
  function sheen(w, h, r) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      uniforms: { p: { value: -1 }, s: { value: new THREE.Vector2(w, h) }, r: { value: r } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float p;uniform vec2 s;uniform float r;varying vec2 vUv;' +
        'float sd(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}' +
        'void main(){vec2 q=(vUv-.5)*s;float m=1.-smoothstep(-.01,.01,sd(q,s*.5,r));float x=(vUv.x+vUv.y*.3)-p;float b=exp(-x*x*70.);gl_FragColor=vec4(vec3(1.),b*.65*m);}'
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  }

  const group = new THREE.Group();
  scene.add(group);
  const pieces = [];
  function add(obj, pos, rot, f = {}) {
    if (!pos) return null;
    obj.position.set(...pos); obj.rotation.set(...rot);
    Object.assign(obj.userData, { p: obj.position.clone(), r: obj.rotation.clone(), sp: f.sp || 0.5 + Math.random() * 0.4, ph: Math.random() * 6.28, amp: f.amp || 0.14, wob: f.wob || 0.08, hov: 0, spin: -9, press: 0, base: obj.scale.x });
    group.add(obj); pieces.push(obj);
    return obj;
  }

  // ---------- the pieces ----------
  // 1. mouse pointer
  let ptr, tipLocal;
  {
    const s = new THREE.Shape();
    const P = [[0, 0], [0, -1.7], [0.44, -1.3], [0.76, -1.98], [1.02, -1.86], [0.7, -1.2], [1.22, -1.2]];
    s.moveTo(...P[0]); P.slice(1).forEach(p => s.lineTo(...p)); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 });
    geo.computeBoundingBox();
    const c = new THREE.Vector3(); geo.boundingBox.getCenter(c);
    geo.translate(-c.x, -c.y, -c.z);
    tipLocal = new THREE.Vector3(-c.x, -c.y, 0);
    ptr = new THREE.Mesh(geo, mat.pearl);
    ptr.scale.setScalar(0.85);
    add(ptr, small ? [-1.7, 3.55, 1.1] : [-5.6, 1.5, 1.1], [0.15, 0.35, 0.28], { amp: 0.16 });
    ptr.userData.kind = 'pointer';
  }
  // 2. "Get started" button (shine + click ripple)
  let btn, btnSheen, ripple;
  {
    btn = rbox(2.1, 0.66, 0.26, 0.32, mat.violet);
    const f = face(2.1, 0.66, (g, w, h) => { g.fillStyle = '#fff'; g.font = HEAD.replace('{s}', Math.round(h * 0.36)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Get started  →', w / 2, h / 2 + 2); });
    f.position.z = 0.135; btn.add(f);
    btnSheen = sheen(2.1, 0.66, 0.32); btnSheen.position.z = 0.14; btn.add(btnSheen);
    ripple = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.195, 64), new THREE.MeshBasicMaterial({ color: 0xc9c8ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    ripple.position.set(-0.35, 0.05, 0.145); ripple.userData.t = -99; btn.add(ripple);
    add(btn, small ? [1.1, -3.7, 0.9] : [5.7, -0.5, 0.9], [0.05, -0.38, -0.1]);
    btn.userData.kind = 'button';
  }
  // 3. photo card (shine)
  let card, cardSheen;
  {
    card = rbox(1.7, 1.25, 0.12, 0.1, mat.pearl);
    const f = face(1.7, 1.25, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h * 0.6); gr.addColorStop(0, '#8C89FF'); gr.addColorStop(1, '#5CE1E6');
      rr(g, w * 0.07, h * 0.08, w * 0.86, h * 0.52, 18); g.fillStyle = gr; g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(w * 0.28, h * 0.26, h * 0.07, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(w * 0.07, h * 0.6); g.lineTo(w * 0.42, h * 0.3); g.lineTo(w * 0.66, h * 0.5); g.lineTo(w * 0.76, h * 0.42); g.lineTo(w * 0.93, h * 0.6); g.fill();
      g.fillStyle = '#1b1d26'; rr(g, w * 0.07, h * 0.7, w * 0.55, h * 0.07, 8); g.fill();
      g.fillStyle = '#b7bac6'; rr(g, w * 0.07, h * 0.83, w * 0.78, h * 0.05, 8); g.fill();
    });
    f.position.z = 0.065; card.add(f);
    cardSheen = sheen(1.7, 1.25, 0.1); cardSheen.position.z = 0.07; card.add(cardSheen);
    add(card, small ? [1.5, 3.9, -0.4] : [4.9, 1.85, -0.4], [0.12, -0.42, 0.12], { amp: 0.12 });
    card.userData.kind = 'card';
  }
  // 4. code tile (catches fire)
  let code, codeMat;
  {
    codeMat = mat.onyx.clone();
    code = rbox(1.0, 1.0, 0.28, 0.2, codeMat);
    const f = face(1, 1, (g, w, h) => { g.fillStyle = '#A9A7FF'; g.font = HEAD.replace('{s}', Math.round(h * 0.36)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('</>', w / 2, h / 2 + 4); });
    f.position.z = 0.145; code.add(f);
    add(code, small ? [-1.9, -3.55, 0.6] : [-6.6, -0.6, 0.6], [-0.1, 0.45, -0.18], { amp: 0.14 });
    code.userData.kind = 'code';
  }
  // 5. color swatches (fan open and shut)
  let swatch;
  {
    swatch = new THREE.Group();
    [mat.violet, mat.cyan, mat.pink].forEach((m, i) => {
      const chip = rbox(0.62, 0.62, 0.14, 0.12, m);
      chip.position.set(i * 0.34, -i * 0.12, i * 0.08); chip.rotation.z = -0.25 + i * 0.25;
      swatch.add(chip);
    });
    add(swatch, small ? [0.1, 4.6, 0.8] : [-1.2, 2.85, 0.8], [0.2, -0.3, 0], { amp: 0.14 });
    swatch.userData.kind = 'swatch';
  }
  // 6. on/off switch (flips on its own)
  let toggle;
  {
    toggle = new THREE.Group();
    const track = rbox(1.15, 0.56, 0.22, 0.28, mat.violet);
    toggle.add(track);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.22, 40, 24), mat.pearl);
    knob.position.set(0.28, 0, 0.12); toggle.add(knob);
    add(toggle, small ? [-0.2, -4.75, -0.6] : [4.3, -2.25, -0.6], [0.1, 0.15, 0.06], { amp: 0.1 });
    Object.assign(toggle.userData, { knob, track, kind: 'switch' });
  }
  // 7. font tile (spins and swaps fonts) + 8. star rating (fills in) — desktop only
  let fontTile, fontCanvas, fontTex, fontIx = 0, stars, starCanvas, starTex, starLit = -1, starSheen;
  const FONTS = [["500 {s}px 'Fraunces', Georgia, serif", 0.46], ["700 {s}px 'Inter Tight', system-ui, sans-serif", 0.44], ["italic 500 {s}px 'Fraunces', Georgia, serif", 0.48], ["800 {s}px 'Inter Tight', system-ui, sans-serif", 0.4]];
  function drawFont() {
    const g = fontCanvas.getContext('2d'), w = fontCanvas.width, h = fontCanvas.height;
    g.clearRect(0, 0, w, h); g.fillStyle = '#16181f';
    g.font = FONTS[fontIx][0].replace('{s}', Math.round(h * FONTS[fontIx][1])); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Aa', w / 2, h / 2 + 4);
    fontTex.needsUpdate = true;
  }
  function drawStars(n) {
    if (n === starLit) return; starLit = n;
    const g = starCanvas.getContext('2d'), w = starCanvas.width, h = starCanvas.height;
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      const cx = w * (0.16 + i * 0.17), cy = h / 2, R = h * 0.26;
      g.fillStyle = i < n ? '#FFB547' : '#D4D6DF';
      g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r2 = k % 2 ? R * 0.45 : R; g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); } g.fill();
    }
    starTex.needsUpdate = true;
  }
  if (!small) {
    fontTile = rbox(0.95, 0.95, 0.22, 0.18, mat.pearl);
    fontCanvas = faceCanvas(0.95, 0.95);
    const fm = faceMesh(fontCanvas, 0.95, 0.95); fontTex = fm.material.map; drawFont();
    fm.position.z = 0.115; fontTile.add(fm);
    add(fontTile, [-4.3, -2.2, -0.3], [0.05, 0.3, 0.1], { amp: 0.12 });
    fontTile.userData.kind = 'font';

    stars = rbox(1.55, 0.5, 0.16, 0.25, mat.pearl);
    starCanvas = faceCanvas(1.55, 0.5);
    const sm = faceMesh(starCanvas, 1.55, 0.5); starTex = sm.material.map; drawStars(5);
    sm.position.z = 0.085; stars.add(sm);
    starSheen = sheen(1.55, 0.5, 0.25); starSheen.position.z = 0.09; stars.add(starSheen);
    add(stars, [1.6, -2.9, 0.5], [-0.15, -0.1, 0.05], { amp: 0.1 });
    stars.userData.kind = 'stars';
  }
  // small glossy dots for depth
  (small ? [[mat.violet, [2.3, -4.6, -1.2], 0.13], [mat.cyan, [-2.4, 4.6, -1.5], 0.11]] : [[mat.violet, [2.4, 2.9, -1.2], 0.15], [mat.cyan, [7.0, 1.0, -1.5], 0.13], [mat.violet, [-7.1, 1.9, -1.6], 0.11], [mat.cyan, [-2.2, -3.1, -1.4], 0.1]]).forEach(([m, p, s]) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); d.scale.setScalar(s); add(d, p, [0, 0, 0], { amp: 0.2 });
  });

  // ---------- fire and smoke ----------
  function particles(n, additive, colorCode) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), lifeA = new Float32Array(n), size = new Float32Array(n);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aLife', new THREE.BufferAttribute(lifeA, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uPx: { value: 1 } },
      vertexShader: 'attribute float aLife;attribute float aSize;uniform float uPx;varying float vL;void main(){vL=aLife;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*uPx/-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying float vL;void main(){if(vL<=0.)discard;float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);' + colorCode + '}'
    });
    const pts = new THREE.Points(geo, m);
    pts.frustumCulled = false;
    return { pts, pos, size, geo, m, n, life: new Float32Array(n), max: new Float32Array(n), vel: new Float32Array(n * 3), next: 0 };
  }
  const fire = particles(small ? 90 : 150, true, 'vec3 c=mix(vec3(1.,.22,.04),mix(vec3(1.,.58,.1),vec3(1.,.93,.62),smoothstep(.6,1.,vL)),smoothstep(.15,.6,vL));gl_FragColor=vec4(c,a*smoothstep(0.,.3,vL)*.9);');
  const smoke = particles(small ? 40 : 70, false, 'gl_FragColor=vec4(vec3(.58,.59,.66),a*.32*smoothstep(0.,.5,vL)*(1.-smoothstep(.88,1.,vL)));');
  group.add(smoke.pts, fire.pts);
  function emit(sys, at, kind) {
    const i = sys.next; sys.next = (sys.next + 1) % sys.n;
    sys.pos[i * 3] = at.x + (Math.random() - 0.5) * 0.7; sys.pos[i * 3 + 1] = at.y + Math.random() * 0.08; sys.pos[i * 3 + 2] = at.z + 0.1 + (Math.random() - 0.5) * 0.2;
    if (kind === 'fire') { sys.vel[i * 3] = (Math.random() - 0.5) * 0.25; sys.vel[i * 3 + 1] = small ? 0.8 + Math.random() * 0.6 : 1.4 + Math.random() * 1.1; sys.max[i] = 0.6 + Math.random() * 0.5; sys.size[i] = 32 + Math.random() * 34; }
    else { sys.vel[i * 3] = (Math.random() - 0.5) * 0.3 + 0.12; sys.vel[i * 3 + 1] = 0.55 + Math.random() * 0.4; sys.max[i] = 1.6 + Math.random() * 1.2; sys.size[i] = 30 + Math.random() * 30; }
    sys.life[i] = sys.max[i];
  }
  function stepParticles(sys, dt, grow) {
    const L = sys.geo.attributes.aLife.array;
    for (let i = 0; i < sys.n; i++) {
      if (sys.life[i] > 0) {
        sys.life[i] -= dt;
        sys.pos[i * 3] += sys.vel[i * 3] * dt; sys.pos[i * 3 + 1] += sys.vel[i * 3 + 1] * dt;
        sys.vel[i * 3] *= 0.98;
        if (grow) sys.size[i] += dt * 22;
      }
      L[i] = sys.life[i] > 0 ? sys.life[i] / sys.max[i] : 0;
    }
    sys.geo.attributes.position.needsUpdate = true; sys.geo.attributes.aLife.needsUpdate = true; sys.geo.attributes.aSize.needsUpdate = true;
  }

  // ---------- show schedule ----------
  let fireStart = -99, clickStart = -99, starStart = -99, fontStart = -99, fanStart = -99, cardShine = -99, btnShine = -99;
  const FIRE_ON = 3.2, SMOKE_ON = 3.4;
  const clickTarget = small ? card : btn;
  function ignite(t) { if (t - fireStart > FIRE_ON + 1) fireStart = t; }
  function clickNow(t) { if (t - clickStart > 5) clickStart = t; }

  // ---------- layout ----------
  const v = new THREE.Vector3();
  function layout() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const cx = (sr.left + sr.width / 2 - hr.left) / w * 2 - 1;
    const cy = -((sr.top + sr.height * 0.5 - hr.top) / h * 2 - 1);
    v.set(cx, cy, 0.5).unproject(camera).sub(camera.position).normalize();
    group.position.copy(camera.position.clone().add(v.multiplyScalar(-camera.position.z / v.z)));
    const worldH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const secW = w / h * worldH;
    group.scale.setScalar(small ? Math.min(0.9, secW / 6.2) : Math.min(1.15, secW / 16.5));
    // particle size: aSize/100 world units at the group's scale
    fire.m.uniforms.uPx.value = smoke.m.uniforms.uPx.value = 16 * group.scale.x * h * DPR / worldH / 100;
  }

  // ---------- hover and click ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hovered = null, mx = 0, my = 0, tx = 0, ty = 0;
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pieces, true)[0];
    if (!hit) return null;
    let o = hit.object; while (o && !pieces.includes(o)) o = o.parent;
    return o;
  }
  canvas.addEventListener('pointermove', (e) => {
    tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5;
    if (e.pointerType !== 'mouse') return;
    hovered = pick(e); canvas.style.cursor = hovered && hovered.userData.kind ? 'pointer' : '';
  });
  canvas.addEventListener('pointerleave', () => { hovered = null; canvas.style.cursor = ''; });
  const clock = new THREE.Clock();
  function trigger(o) {
    const t = clock.getElapsedTime(), k = o.userData.kind;
    o.userData.spin = t;
    if (k === 'code') ignite(t);
    if (k === 'button') { btn.userData.press = t; btnShine = t; ripple.userData.t = t; }
    if (k === 'stars') starStart = t;
    if (k === 'font') fontStart = t;
    if (k === 'swatch') fanStart = t;
    if (k === 'card') cardShine = t;
    if (k === 'pointer') clickNow(t);
    go();
  }
  canvas.addEventListener('click', (e) => { const o = pick(e); if (o) trigger(o); });

  // let the little guy (buddy.js) find pieces on screen and tap them
  const byKind = {};
  pieces.forEach(o => { if (o.userData.kind) byKind[o.userData.kind] = o; });
  const wp = new THREE.Vector3();
  window.yniPieces = {
    kinds: () => Object.keys(byKind).filter(k => k !== 'pointer' && k !== 'switch'),
    pos: (k) => {
      const o = byKind[k]; if (!o || !visible) return null;
      o.getWorldPosition(wp); wp.project(camera);
      const r = canvas.getBoundingClientRect();
      return { x: r.left + (wp.x + 1) / 2 * r.width, y: r.top + (1 - wp.y) / 2 * r.height };
    },
    tap: (k) => { const o = byKind[k]; if (o) trigger(o); },
    section: hero
  };

  // ---------- animation ----------
  let visible = false, raf = 0, last = 0;
  const tmp = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), mid = new THREE.Vector3();
  // true once each time the clock crosses start + n*period (works even when frames are slow)
  const every = (t, prev, start, period) => t >= start && Math.floor((t - start) / period) !== Math.floor((prev - start) / period);
  function frame() {
    raf = 0;
    const t = clock.getElapsedTime(), prev = last, dt = Math.max(0.001, Math.min(0.05, t - last)); last = t;
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    group.rotation.y = Math.sin(t * 0.12) * 0.06 + mx * 0.22;
    group.rotation.x = my * 0.14;

    // automatic show: each trick on its own clock
    if (every(t, prev, 1.5, 11)) clickNow(t);
    if (every(t, prev, 5, 14)) ignite(t);
    if (every(t, prev, 3, 9)) starStart = t;
    if (every(t, prev, 1, 6.5)) fontStart = t;
    if (every(t, prev, 4, 8)) fanStart = t;
    if (every(t, prev, 6.5, 7)) cardShine = t;

    for (const o of pieces) {
      const u = o.userData;
      if (!u.driven) {
        o.position.y = u.p.y + Math.sin(t * u.sp + u.ph) * u.amp;
        o.position.x = u.p.x + Math.cos(t * u.sp * 0.7 + u.ph) * u.amp * 0.4;
        o.position.z = u.p.z;
      }
      o.rotation.x = u.r.x + Math.sin(t * u.sp * 0.8 + u.ph) * u.wob;
      o.rotation.y = u.r.y + Math.cos(t * u.sp * 0.6 + u.ph) * u.wob * 1.5;
      o.rotation.z = u.r.z;
      u.hov += ((o === hovered ? 1 : 0) - u.hov) * 0.15;              // hover lift
      o.position.z += u.hov * 0.6;
      const sp = clamp01((t - u.spin) / 0.8);                          // click spin + hop
      if (sp < 1) { o.rotation.y += ease(sp) * Math.PI * 2; o.position.y += Math.sin(sp * Math.PI) * 0.35; }
      let s = u.base * (1 + u.hov * 0.1);
      if (u.press) { const q = (t - u.press) / 0.35; if (q >= 0 && q < 1) { const d = Math.sin(q * Math.PI); s *= 1 - d * 0.07; o.position.z -= d * 0.18; } }
      o.scale.setScalar(s);
    }

    // switch flips
    { const u = toggle.userData, on = Math.sin(t * 0.9) > 0; u.knob.position.x += ((on ? 0.28 : -0.28) - u.knob.position.x) * 0.12; u.track.material = on ? mat.violet : mat.onyx; }

    // swatches fan open, hold, close
    { const q = clamp01((t - fanStart) / 2.6), f = Math.sin(q * Math.PI);
      swatch.children.forEach((c, i) => { const k = i - 1; c.position.x = i * 0.34 + k * f * 0.42; c.position.y = -i * 0.12 - Math.abs(k) * f * 0.05; c.rotation.z = -0.25 + i * 0.25 + k * f * 0.45; }); }

    // shine sweeps
    btnSheen.material.uniforms.p.value = -0.6 + clamp01((t - btnShine) / 0.9) * 2.4;
    cardSheen.material.uniforms.p.value = -0.6 + clamp01((t - cardShine) / 1.1) * 2.2;

    // font tile spins and swaps
    if (fontTile) { const q = clamp01((t - fontStart) / 0.8); if (q < 1) { fontTile.rotation.y += ease(q) * Math.PI * 2; if (q > 0.5 && !fontTile.userData.swapped) { fontIx = (fontIx + 1) % FONTS.length; drawFont(); fontTile.userData.swapped = true; } } else fontTile.userData.swapped = false; }

    // stars empty out, fill one by one, then shine
    if (stars) { const q = t - starStart; if (q >= 0 && q < 0.25) drawStars(0); else if (q >= 0.25 && q < 1.6) drawStars(Math.min(5, 1 + Math.floor((q - 0.25) / 0.25))); else drawStars(5);
      starSheen.material.uniforms.p.value = -0.6 + clamp01((q - 1.6) / 0.8) * 2.4; }

    // pointer flies over in an arc, clicks, flies home
    {
      const u = ptr.userData, q = t - clickStart;
      if (q >= 0 && q < 4.4) {
        u.driven = true;
        const tg = clickTarget.position;
        tmp.copy(tipLocal).multiplyScalar(ptr.scale.x).applyEuler(ptr.rotation);
        to.set(tg.x - 0.35, tg.y + 0.05, tg.z + 0.5).sub(tmp);
        from.copy(u.p);
        mid.set((from.x + to.x) / 2, Math.max(from.y, to.y) + (small ? 1.2 : 2.6), 1.8);
        const bez = (a, b, c, k) => a * (1 - k) * (1 - k) + 2 * b * (1 - k) * k + c * k * k;
        const k = q < 1.3 ? ease(q / 1.3) : q < 2.5 ? 1 : 1 - ease(clamp01((q - 2.5) / 1.6));
        ptr.position.set(bez(from.x, mid.x, to.x, k), bez(from.y, mid.y, to.y, k), bez(from.z, mid.z, to.z, k) + u.hov * 0.6);
        if (q > 1.4 && q < 1.65) { const d = Math.sin((q - 1.4) / 0.25 * Math.PI); ptr.position.z -= d * 0.25; ptr.scale.setScalar(u.base * (1 - d * 0.08)); }
        if (q > 1.5 && !(clickTarget.userData.press > clickStart)) {
          clickTarget.userData.press = t;
          if (clickTarget === btn) { btnShine = t + 0.1; ripple.userData.t = t; } else cardShine = t;
        }
      } else u.driven = false;
      const rq = clamp01((t - ripple.userData.t) / 0.7);
      ripple.material.opacity = rq < 1 ? (1 - rq) * (1 - rq) : 0;
      ripple.scale.setScalar(1 + ease(rq) * 2.6);
    }

    // fire, then smoke
    {
      const q = t - fireStart;
      const top = tmp.set(0, 0.48, 0).applyEuler(code.rotation).multiplyScalar(code.scale.x).add(code.position);
      if (q >= 0 && q < FIRE_ON) { for (let i = 0; i < (small ? 3 : 4); i++) emit(fire, top, 'fire'); if (Math.random() < 0.35) emit(smoke, top, 'smoke'); }
      else if (q >= FIRE_ON && q < FIRE_ON + SMOKE_ON && Math.random() < 0.45) emit(smoke, top, 'smoke');
      const heat = q >= 0 && q < FIRE_ON + 1.2 ? Math.min(1, q * 2) * (1 - clamp01((q - FIRE_ON) / 1.2)) : 0;
      codeMat.emissive.setRGB(0.32 * heat, 0.06 * heat, 0.01 * heat);
      if (heat > 0) code.position.x += (Math.random() - 0.5) * 0.02 * heat;
      stepParticles(fire, dt, false); stepParticles(smoke, dt, true);
    }

    renderer.render(scene, camera);
    if (visible && !document.hidden && !reduce) raf = requestAnimationFrame(frame);
  }
  function go() { if (!raf) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) go(); }, { rootMargin: '100px' }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
  addEventListener('resize', () => { layout(); go(); });
  layout(); frame();
  canvas.classList.add('ready');
}
