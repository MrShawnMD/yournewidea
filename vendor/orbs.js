// Floating 3D spheres behind the hero devices (Your New Idea homepage)
import * as THREE from 'three';
import { RoomEnvironment } from '/vendor/RoomEnvironment.js';

const canvas = document.getElementById('orbs');
const hero = document.querySelector('.hero');
const stage = document.querySelector('.stage');
if (canvas && hero && stage) start();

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

  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8c89ff, 2.2); rim.position.set(6, -2, -6); scene.add(rim);

  const mats = {
    violet: new THREE.MeshPhysicalMaterial({ color: 0x5552ff, roughness: 0.16, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 }),
    deep:   new THREE.MeshPhysicalMaterial({ color: 0x2b28b8, roughness: 0.22, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1 }),
    pearl:  new THREE.MeshPhysicalMaterial({ color: 0xe8e9f3, roughness: 0.22, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.12 }),
    onyx:   new THREE.MeshPhysicalMaterial({ color: 0x0b0c12, roughness: 0.12, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 }),
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xc9cbd6, roughness: 0.12, metalness: 1.0 }),
  };
  const sphere = new THREE.SphereGeometry(1, small ? 40 : 64, small ? 28 : 48);

  // fixed layout (seeded) so it looks the same every visit
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = ['violet', 'violet', 'pearl', 'deep', 'violet', 'onyx', 'pearl', 'violet', 'deep', 'pearl', 'violet', 'onyx', 'violet', 'pearl'];
  const count = small ? 10 : 14;
  const group = new THREE.Group();
  scene.add(group);
  const orbs = [];
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, r = 0.55 + rnd() * 0.6;
    const m = new THREE.Mesh(sphere, mats[pick[i % pick.length]]);
    const s = 0.28 + rnd() * 0.62;
    m.scale.setScalar(s);
    m.position.set(Math.cos(a) * r * 4.4 + 1.0, Math.sin(a) * r * (small ? 2.3 : 2.7) + 0.35, (rnd() - 0.6) * 3.2);
    m.userData = { y: m.position.y, x: m.position.x, sp: 0.35 + rnd() * 0.5, ph: rnd() * 6.28, amp: 0.08 + rnd() * 0.16 };
    group.add(m); orbs.push(m);
  }
  // one chrome ring, like a small planet
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 24, 96), mats.chrome);
  ring.position.set(-3.1, 2.3, 0.6); ring.rotation.set(1.15, 0.3, 0.2);
  const ringCore = new THREE.Mesh(sphere, mats.pearl); ringCore.scale.setScalar(0.34); ringCore.position.copy(ring.position);
  group.add(ring, ringCore);

  // place the cluster behind the devices
  const v = new THREE.Vector3();
  function layout() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const cx = (sr.left + sr.width / 2 - hr.left) / w * 2 - 1;
    const cy = -((sr.top + sr.height * (small ? 0.5 : 0.42) - hr.top) / h * 2 - 1);
    v.set(cx, cy, 0.5).unproject(camera).sub(camera.position).normalize();
    const d = -camera.position.z / v.z;
    const p = camera.position.clone().add(v.multiplyScalar(d));
    group.position.copy(p);
    const worldH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const stageW = sr.width / h * worldH;
    group.scale.setScalar(Math.max(0.45, Math.min(1.2, stageW / (small ? 7.6 : 6.6))));
  }

  // mouse parallax
  let mx = 0, my = 0, tx = 0, ty = 0;
  if (!small) addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });

  let visible = true, raf = 0;
  const clock = new THREE.Clock();
  function frame() {
    raf = 0;
    const t = clock.getElapsedTime();
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    group.rotation.y = Math.sin(t * 0.12) * 0.12 + mx * 0.35;
    group.rotation.x = my * 0.22;
    for (const o of orbs) {
      const u = o.userData;
      o.position.y = u.y + Math.sin(t * u.sp + u.ph) * u.amp;
      o.position.x = u.x + Math.cos(t * u.sp * 0.7 + u.ph) * u.amp * 0.5;
    }
    ring.rotation.z = t * 0.25;
    renderer.render(scene, camera);
    if (visible && !document.hidden && !reduce) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) go(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
  addEventListener('resize', () => { layout(); go(); });

  layout();
  frame();
  canvas.classList.add('ready');
  if (document.fonts) document.fonts.ready.then(() => { layout(); go(); });
}
