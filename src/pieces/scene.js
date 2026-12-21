// The opponent stage: twelve turned pieces on the player's own board, in rating
// order. Renders only while something is moving; no idle animation loop.
import {
  ACESFilmicToneMapping, BoxGeometry, CanvasTexture, Color, DirectionalLight, ExtrudeGeometry, Fog, Group,
  HemisphereLight, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, PMREMGenerator, Raycaster, RepeatWrapping, Scene, Shape, SphereGeometry,
  SpotLight, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HEIGHTS, KNIGHT_HEAD, profilePoints } from './profiles.js';

function grain(base, streak, amount) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 150; i++) {
    g.strokeStyle = streak; g.globalAlpha = rnd() * amount; g.lineWidth = 0.5 + rnd() * 2.2;
    const x = rnd() * 256, w = rnd() * 9;
    g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + w, 80, x - w, 170, x, 256); g.stroke();
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function buildPiece(type, mat, dark) {
  const g = new Group();
  const add = (geo, m = mat) => { const o = new Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(new LatheGeometry(profilePoints(type, 12).map(([x, y]) => new Vector2(x, y)), 72));
  if (type === 'n') {
    const s = new Shape();
    s.moveTo(...KNIGHT_HEAD.start);
    for (const [k, ...n] of KNIGHT_HEAD.segs) k === 'L' ? s.lineTo(...n) : s.bezierCurveTo(...n);
    s.closePath();
    const geo = new ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.035, bevelOffset: -0.02, bevelSegments: 6, curveSegments: 18 });
    geo.translate(0, 0, -0.06);
    add(geo);
    for (const z of [-0.125, 0.125]) { const e = add(new SphereGeometry(0.024, 14, 10), dark); e.position.set(0.12, 0.985, z); }
    g.rotation.y = -0.35;
  }
  if (type === 'r') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, s = new Shape();
      s.absarc(0, 0, 0.29, a, a + 0.72, false); s.absarc(0, 0, 0.19, a + 0.72, a, true);
      const geo = new ExtrudeGeometry(s, { depth: 0.11, bevelEnabled: false, curveSegments: 10 });
      geo.rotateX(-Math.PI / 2); geo.translate(0, 1.02, 0);
      add(geo);
    }
  }
  if (type === 'q') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      add(new SphereGeometry(0.036, 16, 12)).position.set(Math.cos(a) * 0.242, 1.545, Math.sin(a) * 0.242);
    }
  }
  if (type === 'k') {
    add(new BoxGeometry(0.07, 0.27, 0.055)).position.y = 1.87;
    add(new BoxGeometry(0.21, 0.07, 0.055)).position.y = 1.89;
  }
  return g;
}

// opts: { pieces: [{ type, wood, beaten }], selected, board: {light, dark}, theme, reduced, onPick }
export function createStage(canvas, opts) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  pm.dispose();

  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  const hemi = new HemisphereLight('#ffffff', '#20301f', 0.5);
  const sun = new DirectionalLight('#ffe9c8', 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 22 });
  sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
  const spot = new SpotLight('#ffdfae', 60, 16, 0.2, 0.9, 1.7);
  scene.add(hemi, sun, sun.target, spot, spot.target);

  const boxTex = grain('#d3a262', '#7d4a1c', 0.4), ebonyTex = grain('#33241b', '#0d0806', 0.65);
  const boxwood = new MeshPhysicalMaterial({ map: boxTex, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  const ebony = new MeshPhysicalMaterial({ map: ebonyTex, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.22 });
  const dark = new MeshStandardMaterial({ color: '#120c08', roughness: 0.3 });

  // the board runs past both ends of the ladder and fades into the page
  const COLS = 34, ROWS = 14, X0 = -11, Z0 = -9;
  const tile = new BoxGeometry(1, 0.1, 1);
  const tileMat = { a: new MeshStandardMaterial({ roughness: 0.62 }), b: new MeshStandardMaterial({ roughness: 0.62 }) };
  const m4 = new Matrix4();
  for (const k of ['a', 'b']) {
    const inst = new InstancedMesh(tile, tileMat[k], (COLS * ROWS) / 2);
    let i = 0;
    for (let x = 0; x < COLS; x++) for (let z = 0; z < ROWS; z++) if (((x + z) % 2 === 0) === (k === 'a')) inst.setMatrixAt(i++, m4.makeTranslation(X0 + x, -0.05, Z0 + z));
    inst.receiveShadow = true; inst.frustumCulled = false;
    scene.add(inst);
  }

  const figures = opts.pieces.map((p, i) => {
    const holder = new Group();           // position on the board
    const body = buildPiece(p.type, p.wood === 'box' ? boxwood : ebony, dark);
    const tip = new Group(); tip.rotation.order = 'YXZ'; tip.add(body); holder.add(tip);
    holder.position.x = i;
    holder.userData.index = i;
    scene.add(holder);
    return { holder, tip, z: 0, fall: 0 };
  });

  let state = { ...opts }, camX = opts.selected, raf = 0, last = 0, dead = false, narrow = false;
  const look = new Vector3();

  function place() {
    figures.forEach((f, i) => {
      f.holder.position.z = f.z;
      f.holder.position.y = Math.sin(Math.min(1, f.z) * Math.PI) * 0.1; // lifted, not slid
      f.tip.rotation.set(-f.fall * 1.5, f.fall * 0.95, 0); // topple away and sideways, so the profile shows
      f.tip.position.y = f.fall * 0.34;
    });
    // framing follows the height of the chosen piece
    const lo = Math.max(0, Math.min(figures.length - 1, Math.floor(camX))), hi = Math.min(figures.length - 1, lo + 1);
    const h = MathUtils.lerp(HEIGHTS[state.pieces[lo].type], HEIGHTS[state.pieces[hi].type], camX - lo);
    const d = narrow ? 5.6 : 5.3;
    camera.position.set(camX - (narrow ? 1.7 : 2.5), 1.15 + h * 0.42, 1 + d);
    look.set(camX + (narrow ? 0.28 : 0.62), 0.42 + h * 0.3, 0.6);
    camera.lookAt(look);
    sun.position.set(camX - 5, 8, 5.5); sun.target.position.set(camX + 1.5, 0, 0);
    spot.position.set(camX - 1.2, 6.2, 4.4); spot.target.position.set(camX, 0.5, 1);
  }

  function step(now) {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const k = state.reduced ? 1 : 1 - Math.exp(-dt * 7.5);
    let moving = false;
    const ease = (v, to) => { const n = v + (to - v) * k; if (Math.abs(to - n) < 0.0008) return to; moving = true; return n; };
    camX = ease(camX, state.selected);
    figures.forEach((f, i) => {
      const on = i === state.selected;
      f.z = ease(f.z, on ? 1 : 0);
      f.fall = ease(f.fall, state.pieces[i].beaten && !on ? 1 : 0);
    });
    place();
    renderer.render(scene, camera);
    if (moving) wake();
  }
  function wake() { if (!raf && !dead) raf = requestAnimationFrame(step); }

  function paint() {
    const light = state.theme === 'light';
    const bg = new Color(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0f1c17');
    renderer.setClearColor(bg, 1);
    // fog is tone-mapped but the clear colour is not, so the page edge is masked in CSS
    scene.fog = new Fog(bg, 6.5, 14.5);
    renderer.toneMappingExposure = light ? 0.95 : 0.92;
    scene.environmentIntensity = light ? 0.55 : 0.42;
    hemi.intensity = light ? 0.7 : 0.4; sun.intensity = light ? 1.9 : 1.5; spot.intensity = light ? 18 : 75;
    tileMat.a.color.set(state.board.light); tileMat.b.color.set(state.board.dark);
  }

  const ro = new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    narrow = w < 560;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = narrow ? 31 : w / h < 1.25 ? 32 : 28;
    camera.updateProjectionMatrix();
    place(); renderer.render(scene, camera); wake();
  });
  ro.observe(canvas);

  // tap a piece to choose it; drag sideways to walk the ladder (vertical scroll stays native)
  const ray = new Raycaster(), pt = new Vector2();
  const hit = (e) => {
    const r = canvas.getBoundingClientRect();
    pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pt, camera);
    const h = ray.intersectObjects(figures.map((f) => f.holder), true)[0];
    if (!h) return -1;
    let o = h.object; while (o && o.userData.index == null) o = o.parent;
    return o ? o.userData.index : -1;
  };
  let drag = null;
  const down = (e) => { if (e.isPrimary && e.button === 0) { drag = { x: e.clientX, from: state.selected, moved: false }; canvas.setPointerCapture(e.pointerId); } };
  const move = (e) => {
    if (!drag) { if (e.pointerType === 'mouse') canvas.style.cursor = hit(e) >= 0 ? 'pointer' : 'grab'; return; }
    const dx = drag.x - e.clientX;
    if (Math.abs(dx) > 8) drag.moved = true;
    if (!drag.moved) return;
    const n = MathUtils.clamp(drag.from + Math.round(dx / 64), 0, figures.length - 1);
    if (n !== state.selected) state.onPick(n);
  };
  const up = (e) => { if (drag && !drag.moved) { const n = hit(e); if (n >= 0) state.onPick(n); } drag = null; };
  const cancel = () => { drag = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', cancel);

  figures.forEach((f, i) => { f.fall = opts.pieces[i].beaten && i !== opts.selected ? 1 : 0; });
  paint(); wake();

  return {
    update(next) { state = { ...state, ...next }; paint(); wake(); },
    dispose() {
      dead = true; cancelAnimationFrame(raf); ro.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', cancel);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      [boxwood, ebony, dark, tileMat.a, tileMat.b, boxTex, ebonyTex, env].forEach((x) => x.dispose());
      renderer.dispose();
    },
  };
}
