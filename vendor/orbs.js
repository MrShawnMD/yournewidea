// Floating 3D web-design pieces around the "Every piece, designed for you" line (Your New Idea homepage)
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
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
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

  // a flat printed face that sits on the front of a piece
  function face(w, h, draw, px = 512) {
    const c = document.createElement('canvas');
    c.width = px; c.height = Math.round(px * h / w);
    const g = c.getContext('2d');
    draw(g, c.width, c.height);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  }
  function rbox(w, h, d, r, m) { return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 6, r), m); }
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }

  const group = new THREE.Group();
  scene.add(group);
  const pieces = [];
  function add(obj, pos, rot, f = {}) {
    if (!pos) return;
    obj.position.set(...pos); obj.rotation.set(...rot);
    Object.assign(obj.userData, { p: obj.position.clone(), r: obj.rotation.clone(), sp: f.sp || 0.5 + Math.random() * 0.4, ph: Math.random() * 6.28, amp: f.amp || 0.14, wob: f.wob || 0.08 });
    group.add(obj); pieces.push(obj);
  }

  // 1. mouse pointer
  {
    const s = new THREE.Shape();
    const P = [[0, 0], [0, -1.7], [0.44, -1.3], [0.76, -1.98], [1.02, -1.86], [0.7, -1.2], [1.22, -1.2]];
    s.moveTo(...P[0]); P.slice(1).forEach(p => s.lineTo(...p)); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 });
    geo.center();
    const ptr = new THREE.Mesh(geo, mat.pearl);
    ptr.scale.setScalar(0.85);
    add(ptr, small ? [-1.7, 3.55, 1.1] : [-5.6, 1.5, 1.1], [0.15, 0.35, 0.28], { amp: 0.16 });
  }
  // 2. "Get started" button
  {
    const b = rbox(2.1, 0.66, 0.26, 0.32, mat.violet);
    const f = face(2.1, 0.66, (g, w, h) => { g.fillStyle = '#fff'; g.font = HEAD.replace('{s}', Math.round(h * 0.36)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Get started  →', w / 2, h / 2 + 2); });
    f.position.z = 0.135; b.add(f);
    add(b, small ? [1.1, -3.7, 0.9] : [5.7, -0.5, 0.9], [0.05, -0.38, -0.1]);
  }
  // 3. photo card
  {
    const c = rbox(1.7, 1.25, 0.12, 0.1, mat.pearl);
    const f = face(1.7, 1.25, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h * 0.6); gr.addColorStop(0, '#8C89FF'); gr.addColorStop(1, '#5CE1E6');
      rr(g, w * 0.07, h * 0.08, w * 0.86, h * 0.52, 18); g.fillStyle = gr; g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(w * 0.28, h * 0.26, h * 0.07, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(w * 0.07, h * 0.6); g.lineTo(w * 0.42, h * 0.3); g.lineTo(w * 0.66, h * 0.5); g.lineTo(w * 0.76, h * 0.42); g.lineTo(w * 0.93, h * 0.6); g.fill();
      g.fillStyle = '#1b1d26'; rr(g, w * 0.07, h * 0.7, w * 0.55, h * 0.07, 8); g.fill();
      g.fillStyle = '#b7bac6'; rr(g, w * 0.07, h * 0.83, w * 0.78, h * 0.05, 8); g.fill();
    });
    f.position.z = 0.065; c.add(f);
    add(c, small ? [1.5, 3.9, -0.4] : [4.9, 1.85, -0.4], [0.12, -0.42, 0.12], { amp: 0.12 });
  }
  // 4. code tile
  {
    const t = rbox(1.0, 1.0, 0.28, 0.2, mat.onyx);
    const f = face(1, 1, (g, w, h) => { g.fillStyle = '#A9A7FF'; g.font = HEAD.replace('{s}', Math.round(h * 0.36)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('</>', w / 2, h / 2 + 4); });
    f.position.z = 0.145; t.add(f);
    add(t, small ? [-1.9, -3.55, 0.6] : [-6.6, -0.6, 0.6], [-0.1, 0.45, -0.18], { amp: 0.14 });
  }
  // 5. color swatches
  {
    const sw = new THREE.Group();
    [mat.violet, mat.cyan, mat.pink].forEach((m, i) => {
      const chip = rbox(0.62, 0.62, 0.14, 0.12, m);
      chip.position.set(i * 0.34, -i * 0.12, i * 0.08); chip.rotation.z = -0.25 + i * 0.25;
      sw.add(chip);
    });
    add(sw, small ? [0.1, 4.6, 0.8] : [-1.2, 2.85, 0.8], [0.2, -0.3, 0], { amp: 0.14 });
  }
  // 6. on/off switch (flips on its own)
  {
    const sw = new THREE.Group();
    const track = rbox(1.15, 0.56, 0.22, 0.28, mat.violet);
    sw.add(track);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.22, 40, 24), mat.pearl);
    knob.position.set(0.28, 0, 0.12); sw.add(knob);
    sw.userData.isSwitch = true; sw.userData.knob = knob; sw.userData.track = track;
    add(sw, small ? [-0.2, -4.75, -0.6] : [4.3, -2.25, -0.6], [0.1, 0.15, 0.06], { amp: 0.1 });
  }
  if (!small) {
    // 7. font tile
    const t = rbox(0.95, 0.95, 0.22, 0.18, mat.pearl);
    const f = face(0.95, 0.95, (g, w, h) => { g.fillStyle = '#16181f'; g.font = "500 " + Math.round(h * 0.46) + "px 'Fraunces', Georgia, serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Aa', w / 2, h / 2 + 4); });
    f.position.z = 0.115; t.add(f);
    add(t, [-4.3, -2.2, -0.3], [0.05, 0.3, 0.1], { amp: 0.12 });
    // 8. star rating pill
    const pill = rbox(1.55, 0.5, 0.16, 0.25, mat.pearl);
    const pf = face(1.55, 0.5, (g, w, h) => {
      g.fillStyle = '#FFB547';
      for (let i = 0; i < 5; i++) { const cx = w * (0.16 + i * 0.17), cy = h / 2, R = h * 0.26; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r2 = k % 2 ? R * 0.45 : R; g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); } g.fill(); }
    });
    pf.position.z = 0.085; pill.add(pf);
    add(pill, [1.6, -2.9, 0.5], [-0.15, -0.1, 0.05], { amp: 0.1 });
  }
  // a few small glossy dots for depth
  (small ? [[mat.violet, [2.3, -4.6, -1.2], 0.13], [mat.cyan, [-2.4, 4.6, -1.5], 0.11]] : [[mat.violet, [2.4, 2.9, -1.2], 0.15], [mat.cyan, [7.0, 1.0, -1.5], 0.13], [mat.violet, [-7.1, 1.9, -1.6], 0.11], [mat.cyan, [-2.2, -3.1, -1.4], 0.1]]).forEach(([m, p, s]) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); d.scale.setScalar(s); add(d, p, [0, 0, 0], { amp: 0.2 });
  });

  // place the set behind the devices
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
  }

  let mx = 0, my = 0, tx = 0, ty = 0;
  if (!small) addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });

  let visible = true, raf = 0;
  const clock = new THREE.Clock();
  function frame() {
    raf = 0;
    const t = clock.getElapsedTime();
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    group.rotation.y = Math.sin(t * 0.12) * 0.08 + mx * 0.3;
    group.rotation.x = my * 0.18;
    for (const o of pieces) {
      const u = o.userData;
      o.position.y = u.p.y + Math.sin(t * u.sp + u.ph) * u.amp;
      o.position.x = u.p.x + Math.cos(t * u.sp * 0.7 + u.ph) * u.amp * 0.4;
      o.rotation.x = u.r.x + Math.sin(t * u.sp * 0.8 + u.ph) * u.wob;
      o.rotation.y = u.r.y + Math.cos(t * u.sp * 0.6 + u.ph) * u.wob * 1.5;
      if (u.isSwitch) {
        const on = Math.sin(t * 0.9) > 0;
        u.knob.position.x += ((on ? 0.28 : -0.28) - u.knob.position.x) * 0.12;
        u.track.material = on ? mat.violet : mat.onyx;
      }
    }
    renderer.render(scene, camera);
    if (visible && !document.hidden && !reduce) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) go(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
  addEventListener('resize', () => { layout(); go(); });
  layout(); frame();
  canvas.classList.add('ready');
}
