/* DG Interiors — hero 3D scene (source).
   Build:  npm run build   →  js/scene.js  (classic script, works from file:// too)  */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/* Palette — keep in sync with css/style.css (60 forest / 30 ivory / 10 brass) */
const C = {
  bg: "#08130c", wall: "#112219", flute: "#1d3a28", floor: "#0d1b12",
  ivory: "#ece5d1", oat: "#c9b995", brass: "#e7b84f", brassDeep: "#b98a2a",
};

const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- procedural textures ---------- */
function canvasTex(size, draw, repeat) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const woodTex = () => canvasTex(512, (g, s) => {
  const n = 8, w = s / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = `hsl(150,${14 + Math.random() * 6}%,${7 + Math.random() * 3}%)`;
    g.fillRect(i * w, 0, w, s);
    for (let k = 0; k < 26; k++) {
      g.strokeStyle = `rgba(0,0,0,${Math.random() * 0.22})`; g.lineWidth = Math.random() * 1.6;
      const x = i * w + Math.random() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, s * .3, x - 5, s * .7, x + 2, s); g.stroke();
    }
    g.fillStyle = "rgba(231,184,79,.10)"; g.fillRect(i * w, 0, 1, s);
  }
}, [4, 4]);
const plasterTex = () => canvasTex(256, (g, s) => {
  g.fillStyle = C.wall; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() > .5 ? "255,255,255" : "0,0,0"},${Math.random() * 0.05})`; g.fillRect(Math.random() * s, Math.random() * s, 2, 2); }
}, [6, 2]);
const blueprintTex = () => canvasTex(1024, (g, s) => {
  const c = s / 2; g.clearRect(0, 0, s, s); g.strokeStyle = "rgba(231,184,79,1)";
  for (let r = 1; r <= 8; r++) { g.globalAlpha = r % 4 === 0 ? .85 : .28; g.lineWidth = r % 4 === 0 ? 2.2 : 1; g.beginPath(); g.arc(c, c, (r / 8) * (c - 6), 0, 7); g.stroke(); }
  for (let a = 0; a < 72; a++) {
    const th = (a / 72) * Math.PI * 2, long = a % 6 === 0; g.globalAlpha = long ? .6 : .25; g.lineWidth = 1;
    g.beginPath(); g.moveTo(c + Math.cos(th) * (c - 6), c + Math.sin(th) * (c - 6)); g.lineTo(c + Math.cos(th) * (c - (long ? 46 : 22)), c + Math.sin(th) * (c - (long ? 46 : 22))); g.stroke();
  }
  g.globalAlpha = .3; g.lineWidth = 1; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(c + i * 60, c - 330); g.lineTo(c + i * 60, c + 330); g.stroke(); g.beginPath(); g.moveTo(c - 330, c + i * 60); g.lineTo(c + 330, c + i * 60); g.stroke(); }
});
const glowTex = () => canvasTex(128, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, "rgba(255,214,130,.9)"); r.addColorStop(.35, "rgba(231,184,79,.25)"); r.addColorStop(1, "rgba(231,184,79,0)");
  g.fillStyle = r; g.fillRect(0, 0, s, s);
});

/* ---------- procedural sofa (used until / unless dg_couch.glb loads) ---------- */
function buildSofa() {
  const g = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({ color: C.oat, roughness: 0.92 });
  const fabric2 = new THREE.MeshStandardMaterial({ color: "#d8cba8", roughness: 0.95 });
  const brass = new THREE.MeshStandardMaterial({ color: C.brass, roughness: 0.28, metalness: 0.9 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  add(new RoundedBoxGeometry(2.7, 0.32, 1.05, 4, 0.08), fabric, 0, 0.34, 0);
  for (let i = -1; i <= 1; i++) add(new RoundedBoxGeometry(0.82, 0.2, 0.84, 5, 0.09), fabric2, i * 0.84, 0.6, 0.06);
  add(new RoundedBoxGeometry(2.7, 0.62, 0.24, 5, 0.1), fabric, 0, 0.82, -0.44);
  for (let i = -1; i <= 1; i++) { const b = add(new RoundedBoxGeometry(0.8, 0.46, 0.2, 5, 0.1), fabric2, i * 0.84, 0.86, -0.28); b.rotation.x = -0.18; }
  for (const s of [-1, 1]) add(new RoundedBoxGeometry(0.24, 0.55, 1.05, 5, 0.1), fabric, s * 1.3, 0.6, 0);
  for (const x of [-1.15, 1.15]) for (const z of [-0.38, 0.38]) add(new THREE.CylinderGeometry(0.03, 0.022, 0.2, 14), brass, x, 0.1, z);
  return g;
}

/* ---------- init ---------- */
export function init(opts) {
  const { canvas, modelUrl, dracoPath, hotspots = [], onProgress, onReady, onFail } = opts;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smallScreen = innerWidth < 760;
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || smallScreen;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (e) { onFail && onFail(e); return null; }

  let dprMax = Math.min(devicePixelRatio || 1, lowPower ? 1.25 : 1.75);
  let dpr = dprMax;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !lowPower || !smallScreen;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.bg);
  scene.fog = new THREE.Fog(C.bg, 10, 24);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  scene.environmentIntensity = 0.38;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);

  /* --- room --- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.42, metalness: 0.15, color: "#cfe0d4" }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.MeshStandardMaterial({ map: plasterTex(), roughness: 0.95 }));
  wall.position.set(0, 6, -2.5); wall.receiveShadow = true; scene.add(wall);

  const brass = new THREE.MeshStandardMaterial({ color: C.brass, roughness: 0.25, metalness: 0.9 });
  const fluteMat = new THREE.MeshStandardMaterial({ color: C.flute, roughness: 0.55 });
  const flutes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 3.7, 0.09), fluteMat, 34);
  const tmp = new THREE.Object3D();
  for (let i = 0; i < 34; i++) { tmp.position.set(-2.1 + i * 0.125, 1.85, -2.42); tmp.updateMatrix(); flutes.setMatrixAt(i, tmp.matrix); }
  flutes.castShadow = flutes.receiveShadow = true; scene.add(flutes);
  const strip = (x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 3.7, 0.05), new THREE.MeshBasicMaterial({ color: "#ffdca0", toneMapped: false })); m.position.set(x, 1.85, -2.36); scene.add(m); };
  strip(-2.22); strip(2.22);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.04, 0.12), brass); cap.position.set(0, 3.72, -2.38); scene.add(cap);

  const archShape = new THREE.Shape(); archShape.moveTo(-.42, 0); archShape.lineTo(-.42, 1.5); archShape.absarc(0, 1.5, .42, Math.PI, 0, true); archShape.lineTo(.42, 0);
  const arch = new THREE.Mesh(new THREE.ShapeGeometry(archShape, 28), new THREE.MeshBasicMaterial({ color: "#f3d79c", toneMapped: false }));
  arch.position.set(3.6, 0.0, -2.46); scene.add(arch);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(.07, .11, .34, 24), new THREE.MeshStandardMaterial({ color: C.flute, roughness: .3 }));
  vase.position.set(3.6, 0.17, -2.2); scene.add(vase);

  /* --- stage: platform, blueprint rings, glow --- */
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.3, 0.07, 72), new THREE.MeshStandardMaterial({ color: "#14261a", roughness: 0.5, metalness: 0.3 }));
  platform.position.set(0, 0.035, -0.5); platform.receiveShadow = true; platform.castShadow = false; scene.add(platform);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: "#ffd88a", toneMapped: false }));
  ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.075, -0.5); scene.add(ring);
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), new THREE.MeshBasicMaterial({ map: blueprintTex(), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  bp.rotation.x = -Math.PI / 2; bp.position.set(0, 0.012, -0.5); scene.add(bp);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.008, -0.5); scene.add(glow);

  /* --- props --- */
  const table = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .04, 48), new THREE.MeshStandardMaterial({ color: C.ivory, roughness: .25 })); top.position.y = .4; top.castShadow = true;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.1, .2, .38, 32), brass); base.position.y = .19; base.castShadow = true;
  table.add(top, base); table.position.set(.7, 0.07, 1.0); scene.add(table);

  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, 1.7, 10), brass); pole.position.y = .85;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(.24, .3, 32, 1, true), new THREE.MeshBasicMaterial({ color: "#ffe2a8", side: THREE.DoubleSide, toneMapped: false }));
  shade.position.y = 1.75;
  const lbase = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .03, 28), brass);
  lamp.add(pole, shade, lbase); lamp.position.set(-3.1, 0, -1.4); scene.add(lamp);
  const lampLight = new THREE.PointLight("#ffc77a", 7, 7, 1.6); lampLight.position.set(-3.1, 1.6, -1.3); scene.add(lampLight);

  const plant = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.22, .17, .45, 28), new THREE.MeshStandardMaterial({ color: C.oat, roughness: .8 })); pot.position.y = .225; pot.castShadow = true; plant.add(pot);
  const leafMat = new THREE.MeshStandardMaterial({ color: "#3d6b45", roughness: .6, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), leafMat); leaf.scale.set(.35, 1, .08);
    const a = (i / 14) * Math.PI * 2; leaf.position.set(Math.cos(a) * .15, .75 + (i % 5) * .09, Math.sin(a) * .15); leaf.rotation.set(Math.sin(a) * .6, a, Math.cos(a) * .6); leaf.castShadow = true; plant.add(leaf);
  }
  plant.position.set(3.0, 0, -1.5); scene.add(plant);

  /* --- motes --- */
  const MOTES = lowPower ? 70 : 150, mp = new Float32Array(MOTES * 3), ms = new Float32Array(MOTES);
  for (let i = 0; i < MOTES; i++) { mp[i * 3] = (Math.random() - .5) * 12; mp[i * 3 + 1] = Math.random() * 4.5; mp[i * 3 + 2] = (Math.random() - .5) * 9 - 1; ms[i] = Math.random(); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3)); mg.setAttribute("seed", new THREE.BufferAttribute(ms, 1));
  const motesMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uPR: { value: dpr } },
    vertexShader: `uniform float uT; uniform float uPR; attribute float seed; varying float vA;
      void main(){ vec3 p=position; p.y=mod(p.y+uT*(.05+seed*.08),4.6); p.x+=sin(uT*.3+seed*20.)*.25; p.z+=cos(uT*.25+seed*17.)*.25;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=(1.5+seed*2.5)*uPR*(6./-mv.z);
      vA=smoothstep(0.,.5,p.y)*(1.-smoothstep(3.6,4.6,p.y))*(.35+seed*.5); }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,d)*vA; gl_FragColor=vec4(1.,.78,.4,a); }`,
  });
  scene.add(new THREE.Points(mg, motesMat));

  /* --- lights --- */
  scene.add(new THREE.HemisphereLight("#cfe6d6", "#0a150e", 0.5));
  const key = new THREE.SpotLight("#ffe2b0", 85, 20, 0.5, 0.65, 1.3);
  key.position.set(3.2, 6.5, 4.2); key.target.position.set(0, 0.5, -0.5);
  key.castShadow = renderer.shadowMap.enabled; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight("#8fb69b", 0.9); rim.position.set(-5, 3, -3); scene.add(rim);

  /* --- couch --- */
  const pivot = new THREE.Group(); pivot.position.set(0, 0.07, -0.5); scene.add(pivot);
  const hotLocal = hotspots.map(() => new THREE.Vector3());
  let sofaKind = "procedural";

  function place(model, fromGLB) {
    const holder = new THREE.Group();
    model.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material && o.material.envMapIntensity !== undefined) o.material.envMapIntensity = 1.1; } });
    holder.add(model);
    const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    model.position.set(-ctr.x, -box.min.y, -ctr.z);
    const horizontal = Math.max(size.x, size.z);
    holder.scale.setScalar(fromGLB ? 2.9 / horizontal : 1);
    if (fromGLB && size.z > size.x) holder.rotation.y = Math.PI / 2;
    pivot.clear(); pivot.add(holder); pivot.rotation.y = 0; pivot.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(holder); b.min.sub(pivot.position); b.max.sub(pivot.position);
    hotspots.forEach((h, i) => hotLocal[i].set(
      THREE.MathUtils.lerp(b.min.x, b.max.x, (h.p[0] + 1) / 2),
      THREE.MathUtils.lerp(b.min.y, b.max.y, h.p[1]),
      THREE.MathUtils.lerp(b.min.z, b.max.z, (h.p[2] + 1) / 2)));
  }
  place(buildSofa(), false);

  let readyFired = false;
  const fireReady = (kind) => { if (readyFired) return; readyFired = true; sofaKind = kind; onReady && onReady(kind); };

  if (modelUrl) {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader(); draco.setDecoderPath(dracoPath || "assets/vendor/draco/"); loader.setDRACOLoader(draco);
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(modelUrl,
      (gltf) => { place(gltf.scene, true); fireReady("glb"); },
      (e) => { onProgress && onProgress(e.total ? (e.loaded / e.total) * 100 : 0); },
      () => { fireReady("procedural"); });
  } else fireReady("procedural");

  /* --- camera path (Catmull-Rom → continuous velocity, no stops at keyframes) --- */
  const posCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(5.6, 2.9, 7.6), new THREE.Vector3(1.2, 2.3, 6.2),
    new THREE.Vector3(-3.0, 1.7, 4.4), new THREE.Vector3(-0.6, 1.15, 2.7)], false, "centripetal");
  const tgtCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.4, 0.8, -0.6), new THREE.Vector3(0, 0.75, -0.6),
    new THREE.Vector3(0, 0.7, -0.6), new THREE.Vector3(0, 0.62, -0.7)], false, "centripetal");
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), look = new THREE.Vector3();

  /* --- interaction --- */
  let dragging = false, dragId = null, startX = 0, startY = 0, lastX = 0, lastT = 0, yaw = 0, yawVel = 0, idleT = 0;
  let mx = 0, my = 0, smx = 0, smy = 0;
  canvas.style.touchAction = "pan-y";
  canvas.addEventListener("pointerdown", (e) => { dragging = true; dragId = e.pointerId; startX = lastX = e.clientX; startY = e.clientY; lastT = performance.now(); idleT = 0; });
  addEventListener("pointermove", (e) => {
    mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
    if (!dragging || e.pointerId !== dragId) return;
    const now = performance.now(), dx = e.clientX - lastX, dt = Math.max(1, now - lastT) / 1000;
    if (Math.abs(e.clientX - startX) < 3 && Math.abs(e.clientY - startY) < 3) return;
    yaw += dx * 0.006; yawVel = damp(yawVel, (dx * 0.006) / dt, 25, dt); lastX = e.clientX; lastT = now; idleT = 0;
    canvas.classList.add("is-dragging");
  }, { passive: true });
  const endDrag = (e) => { if (e.pointerId !== dragId) return; dragging = false; dragId = null; canvas.classList.remove("is-dragging"); };
  addEventListener("pointerup", endDrag); addEventListener("pointercancel", endDrag);

  /* --- sizing --- */
  let w = 1, h = 1;
  function resize() {
    w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const portrait = w / h < 0.85;
    camera.fov = portrait ? 50 : w / h < 1.3 ? 42 : 36;
    const ox = portrait ? 0 : -w * 0.13, oy = portrait ? h * 0.14 : 0;
    camera.setViewOffset(w, h, ox, oy, w, h);
    camera.updateProjectionMatrix();
    distScale = portrait ? 1.28 : 1;
  }
  let distScale = 1; resize();
  new ResizeObserver(resize).observe(canvas.parentElement || canvas);

  /* --- loop --- */
  let targetP = 0, smoothP = 0, active = true, running = false, last = performance.now(), t = 0;
  let ema = 16.7, frames = 0, lastStage = -1;
  const v = new THREE.Vector3();

  function frame(now) {
    if (!active || document.hidden) { running = false; return; }
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
    ema = damp(ema, dt * 1000, 2, dt); frames++;

    smoothP = damp(smoothP, targetP, 5.5, dt);
    smx = damp(smx, mx, 3, dt); smy = damp(smy, my, 3, dt);
    const u = clamp(smoothP, 0, 1);
    posCurve.getPoint(u, camPos); tgtCurve.getPoint(u, camTgt);
    camPos.sub(camTgt).multiplyScalar(distScale).add(camTgt);
    camPos.x += smx * 0.7; camPos.y -= smy * 0.35;
    camera.position.copy(camPos); look.copy(camTgt); camera.lookAt(look);

    idleT += dt;
    if (!dragging) {
      yaw += yawVel * dt; yawVel *= Math.exp(-3.2 * dt);
      if (!reduceMotion && idleT > 1.2 && Math.abs(yawVel) < 0.08) yaw += 0.16 * dt * Math.min(1, (idleT - 1.2) / 2);
    }
    pivot.rotation.y = yaw;
    bp.rotation.z = -t * 0.04; ring.material.opacity = 1;
    lampLight.intensity = 6.6 + Math.sin(t * 1.6) * 0.25;
    motesMat.uniforms.uT.value = t;

    renderer.render(scene, camera);

    // hotspots → screen
    for (let i = 0; i < hotspots.length; i++) {
      const el = hotspots[i].el; if (!el) continue;
      v.copy(hotLocal[i]).add(pivot.position).sub(pivot.position); v.applyMatrix4(pivot.matrixWorld);
      const dCam = camera.position.distanceTo(v);
      v.project(camera);
      const sx = (v.x * 0.5 + 0.5) * w, sy = (-v.y * 0.5 + 0.5) * h;
      const front = dCam < camera.position.distanceTo(pivot.position) + 0.35;
      el.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0)`;
      el.classList.toggle("is-behind", !front);
    }

    // adaptive resolution
    if (frames % 90 === 0 && !reduceMotion) {
      if (ema > 24 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); motesMat.uniforms.uPR.value = dpr; resize(); }
      else if (ema < 13 && dpr < dprMax) { dpr = Math.min(dprMax, dpr + 0.25); renderer.setPixelRatio(dpr); motesMat.uniforms.uPR.value = dpr; resize(); }
    }
  }
  function start() { if (running || !active) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  document.addEventListener("visibilitychange", start);
  start();

  return {
    setScroll(p) { targetP = clamp(p, 0, 1); },
    setActive(a) { active = a; if (a) start(); },
    kind: () => sofaKind,
  };
}
