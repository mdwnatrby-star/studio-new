// Silent rooftop fight: two Quaternius characters, UAL combat clips, sequenced
// choreography with hit-stop, slow-mo, camera cuts and shake, DOM captions.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 720), H = +(Q.get('h') || 1280), FPS = +(Q.get('fps') || 24);

const renderer = new THREE.WebGLRenderer({canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true});
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(38, W / H, 0.05, 400);

// ---------- dusk sky (screen-space gradient) ----------
{
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const g = c.getContext('2d').createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#141b36'); g.addColorStop(0.45, '#3c2c50');
  g.addColorStop(0.72, '#8a4a4e'); g.addColorStop(0.88, '#d97b4a'); g.addColorStop(1.0, '#e8a35c');
  const ctx = c.getContext('2d'); ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 512);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
}
scene.fog = new THREE.Fog(0x4a3040, 30, 110);

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x8d9cc8, 0x3a2c24, 0.85));
const key = new THREE.DirectionalLight(0xffd9b0, 2.6);
key.position.set(6, 9, 5); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -7; key.shadow.camera.right = 7;
key.shadow.camera.top = 7; key.shadow.camera.bottom = -7;
key.shadow.camera.near = 2; key.shadow.camera.far = 30;
key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02;
scene.add(key);
const rim = new THREE.DirectionalLight(0x7d8fff, 1.5); rim.position.set(-6, 4, -6); scene.add(rim);
const practical = new THREE.PointLight(0xffb35c, 14, 14, 2); practical.position.set(0, 2.5, -1.8); scene.add(practical);

// ---------- helpers: canvas textures ----------
function canvasTex(w, h, draw, repX = 1, repY = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repX, repY);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const rand = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

// ---------- rooftop set ----------
const set_ = new THREE.Group(); scene.add(set_);
{
  // concrete roof with a painted ring
  const floorTex = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#5b5a5e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${30 + rand() * 60 | 0},${30 + rand() * 55 | 0},${32 + rand() * 55 | 0},${0.05 + rand() * 0.1})`;
      g.fillRect(rand() * w, rand() * h, 2 + rand() * 5, 2 + rand() * 5);
    }
    for (let i = 0; i < 26; i++) {  // stains
      g.fillStyle = `rgba(20,20,24,${0.04 + rand() * 0.08})`;
      g.beginPath(); g.ellipse(rand() * w, rand() * h, 30 + rand() * 90, 20 + rand() * 60, rand() * 3, 0, 7); g.fill();
    }
    // painted fight ring, worn
    g.strokeStyle = 'rgba(214,74,58,0.85)'; g.lineWidth = 14;
    g.beginPath(); g.arc(w / 2, h / 2, w * 0.30, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(90,90,96,0.35)'; g.lineWidth = 15;
    for (let i = 0; i < 30; i++) { const a = rand() * 7; g.beginPath(); g.arc(w / 2, h / 2, w * 0.30, a, a + 0.04 + rand() * 0.1); g.stroke(); }
    g.strokeStyle = 'rgba(230,225,210,0.5)'; g.lineWidth = 5;
    g.beginPath(); g.arc(w / 2, h / 2, w * 0.22, 0, 7); g.stroke();
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 20),
    new THREE.MeshStandardMaterial({map: floorTex, roughness: 0.94, metalness: 0.02}));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; set_.add(floor);

  // parapet + railing around the roof edge
  const parMat = new THREE.MeshStandardMaterial({color: 0x4a464c, roughness: 0.9});
  const railMat = new THREE.MeshStandardMaterial({color: 0x2c2e33, roughness: 0.5, metalness: 0.8});
  const edge = [[0, -10, 26, 0], [0, 10, 26, 0], [-13, 0, 0, 20], [13, 0, 0, 20]];
  for (const [cx, cz, lx, lz] of edge) {
    const par = new THREE.Mesh(new THREE.BoxGeometry(lx || 0.5, 0.5, lz || 0.5), parMat);
    par.position.set(cx, 0.25, cz); par.castShadow = par.receiveShadow = true; set_.add(par);
    const top = new THREE.Mesh(new THREE.BoxGeometry(lx || 0.06, 0.06, lz || 0.06), railMat);
    top.position.set(cx, 1.6, cz); set_.add(top);
    const mid = top.clone(); mid.position.y = 1.05; set_.add(mid);
    const n = Math.floor((lx || lz) / 1.3);
    for (let i = 0; i <= n; i++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), railMat);
      const t = i / n - 0.5;
      post.position.set(cx + (lx ? t * lx : 0), 1.05, cz + (lz ? t * lz : 0));
      set_.add(post);
    }
  }

  // water tower
  const wt = new THREE.Group(); wt.position.set(-6.5, 0, -5);
  const wood = new THREE.MeshStandardMaterial({color: 0x453525, roughness: 0.85});
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.1, 18), wood);
  tank.position.y = 3.5; tank.castShadow = true; wt.add(tank);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.8, 18), new THREE.MeshStandardMaterial({color: 0x3a2e22, roughness: 0.9}));
  roof.position.y = 4.95; roof.castShadow = true; wt.add(roof);
  for (let i = 0; i < 4; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6), railMat);
    const a = i * Math.PI / 2 + Math.PI / 4;
    leg.position.set(Math.cos(a) * 0.85, 1.25, Math.sin(a) * 0.85); leg.castShadow = true; wt.add(leg);
  }
  set_.add(wt);

  // AC units
  const acTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7c7f85'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#565a60'; g.beginPath(); g.arc(w / 2, h / 2, 95, 0, 7); g.fill();
    g.strokeStyle = '#3c4046'; g.lineWidth = 7;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * 95, h / 2 + Math.sin(a) * 95); g.stroke(); }
    g.fillStyle = '#3c4046'; g.beginPath(); g.arc(w / 2, h / 2, 16, 0, 7); g.fill();
  });
  for (const [x, z, r] of [[5.6, -4.2, 0.3], [6.6, -2.6, -0.2]]) {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 1.5),
      new THREE.MeshStandardMaterial({map: acTex, roughness: 0.7, metalness: 0.35}));
    ac.position.set(x, 0.5, z); ac.rotation.y = r; ac.castShadow = ac.receiveShadow = true; set_.add(ac);
  }

  // vent pipes
  for (const [x, z, hgt] of [[-4.2, -6.5, 1.4], [-3.4, -6.8, 0.9], [7.5, 3.5, 1.1]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, hgt, 14), parMat);
    p.position.set(x, hgt / 2, z); p.castShadow = true; set_.add(p);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14), railMat);
    cap.position.set(x, hgt + 0.12, z); cap.castShadow = true; set_.add(cap);
  }

  // string lights between two poles
  const poleMat = railMat;
  const p1 = new THREE.Vector3(-3.6, 0, -2.0), p2 = new THREE.Vector3(3.6, 0, -2.0);
  for (const p of [p1, p2]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 10), poleMat);
    pole.position.set(p.x, 1.4, p.z); pole.castShadow = true; set_.add(pole);
  }
  const bulbMat = new THREE.MeshStandardMaterial({color: 0xffc37a, emissive: 0xffa64d, emissiveIntensity: 2.4});
  const lineMat = new THREE.LineBasicMaterial({color: 0x14161c});
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const sag = Math.sin(t * Math.PI) * 0.55;
    pts.push(new THREE.Vector3(p1.x + (p2.x - p1.x) * t, 2.75 - sag, p1.z + (p2.z - p1.z) * t));
  }
  set_.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  for (let i = 1; i < 15; i++) {
    const t = i / 15;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), bulbMat);
    bulb.position.set(p1.x + (p2.x - p1.x) * t, 2.75 - Math.sin(t * Math.PI) * 0.55 - 0.07, p1.z);
    set_.add(bulb);
  }

  // city skyline ring (dark towers, lit windows)
  const winTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#14101e'; g.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 6; y += 14) for (let x = 8; x < w - 6; x += 12) {
      if (rand() < 0.42) {
        g.fillStyle = rand() < 0.8 ? `rgba(255,${170 + rand() * 60 | 0},90,${0.5 + rand() * 0.5})` : 'rgba(150,190,255,0.8)';
        g.fillRect(x, y, 6, 8);
      }
    }
  });
  const cityMat = new THREE.MeshStandardMaterial({map: winTex, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.55, roughness: 1});
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + rand() * 0.12;
    const r = 38 + rand() * 45;
    const bw = 6 + rand() * 10, bh = 9 + rand() * 26, bd = 6 + rand() * 10;
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), cityMat);
    b.position.set(Math.cos(a) * r, bh / 2 - 14 - rand() * 4, Math.sin(a) * r);
    b.rotation.y = rand() * Math.PI;
    set_.add(b);
  }
  // city ground glow plane far below
  const glow = new THREE.Mesh(new THREE.CircleGeometry(200, 32),
    new THREE.MeshBasicMaterial({color: 0x241a28}));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -14; set_.add(glow);
}

// ---------- characters ----------
const L = new GLTFLoader();
const load = u => new Promise((a, b) => L.load(u, a, undefined, b));
const [maleG, femaleG, hairG, browG, lib] = await Promise.all([
  load('/assets/char/Superhero_Male_FullBody.gltf'),
  load('/assets/char/Superhero_Female_FullBody.gltf'),
  load('/assets/char/Hair_SimpleParted.gltf'),
  load('/assets/char/Eyebrows_Regular.gltf'),
  load('/assets/UAL1_Standard.glb'),
]);
const clips = {}; for (const a of lib.animations) clips[a.name] = a;

const look = await import('/web/look.js');

function buildChar(gltf, opts) {
  const group = new THREE.Group(); scene.add(group);
  const root = gltf.scene; group.add(root);
  root.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
  let head, body;
  root.traverse(o => {
    if (o.isBone && o.name === 'Head') head = o;
    if (o.isSkinnedMesh && (!body || o.geometry.attributes.position.count > body.geometry.attributes.position.count)) body = o;
  });
  const hair = hairG.scene.clone(true);
  const brow = browG.scene.clone(true);
  const ps = {root, head, hair, brow, body};
  look.dressUp(ps, opts);
  if (!root.getObjectByName('Eyebrows')) head.attach(brow);
  const mixer = new THREE.AnimationMixer(root);
  return {group, root, head, body, mixer, actions: {}, segs: []};
}

const M = buildChar(maleG, {hair: 0x2a1d14, shirt: 0x2f6fbd});
const F = buildChar(femaleG, {hair: 0x17110c, shirt: 0xa12634});
const M_HOME = -0.45, F_HOME = 0.45;
M.group.position.set(M_HOME, 0, 0); M.group.rotation.y = Math.PI / 2;   // faces +X
F.group.position.set(F_HOME, 0, 0); F.group.rotation.y = -Math.PI / 2;   // faces -X

// ---------- choreography ----------
const END_T = 17.9;
const events = {impacts: [], slowmo: []};
function fighter(ch) {
  const seq = [];
  return {
    add(clip, start, {speed = 1, hold = false, loop = false, lunge = 0, recoil = 0} = {}) {
      const dur = clips[clip].duration / speed;
      const seg = {clip, start, dur, speed, hold, loop, lunge, recoil, impFrac: 0.5};
      seq.push(seg);
      return {impact: frac => { seg.impFrac = frac; events.impacts.push({t: start + dur * frac, big: frac >= 0.5}); }};
    },
    done() {
      seq.sort((a, b) => a.start - b.start);
      // fill gaps with idle
      const out = []; let cur = 0;
      for (const s of seq) {
        if (s.start > cur + 0.01) out.push({clip: 'Idle_Loop', start: cur, dur: s.start - cur, speed: 1, loop: true});
        out.push(s); cur = Math.max(cur, s.start + s.dur);
      }
      const held = seq.some(s => s.hold);
      if (cur < END_T + 1 && !held) out.push({clip: 'Idle_Loop', start: cur, dur: END_T + 1 - cur, speed: 1, loop: true});
      ch.segs = out;
      for (const s of out) {
        const a = ch.mixer.clipAction(clips[s.clip].clone());  // clone: clipAction caches per clip, segments need independent actions
        a.setLoop(s.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
        a.clampWhenFinished = true; a.play(); a.weight = 0;
        s.action = a;
      }
    },
  };
}

const mSeq = fighter(M), fSeq = fighter(F);
// standoff 0..3.3 (idle auto)
mSeq.add('Punch_Jab', 3.3, {speed: 1.4, lunge: 0.16}).impact(0.45);   // 3.58
fSeq.add('Hit_Head', 3.58, {speed: 1.3, recoil: 0.08});
fSeq.add('Punch_Cross', 4.4, {speed: 1.3, lunge: 0.16}).impact(0.62); // 4.88
mSeq.add('Hit_Chest', 4.88, {speed: 1.3, recoil: 0.08});
mSeq.add('Sword_Attack', 5.7, {speed: 1.15, lunge: 0.2}).impact(0.55); // 6.43 whiff
fSeq.add('Roll', 5.85, {speed: 1.2});
events.slowmo.push([5.95, 7.05, 0.3]);
fSeq.add('Punch_Jab', 7.4, {speed: 1.4, lunge: 0.16}).impact(0.45);   // 7.68
mSeq.add('Hit_Head', 7.68, {speed: 1.3, recoil: 0.08});
fSeq.add('Punch_Cross', 8.25, {speed: 1.35, lunge: 0.16}).impact(0.62); // 8.71
mSeq.add('Hit_Chest', 8.71, {speed: 1.2, recoil: 0.08});
mSeq.add('Punch_Jab', 9.5, {speed: 1.45, lunge: 0.16}).impact(0.45);   // 9.77
fSeq.add('Hit_Head', 9.77, {speed: 1.3, recoil: 0.08});
mSeq.add('Punch_Cross', 10.2, {speed: 1.3, lunge: 0.16}).impact(0.62);  // 10.68
fSeq.add('Hit_Chest', 10.68, {speed: 1.1, recoil: 0.09});
fSeq.add('Punch_Jab', 11.5, {speed: 1.4, lunge: 0.16}).impact(0.45);   // 11.78
mSeq.add('Hit_Head', 11.78, {speed: 1.2, recoil: 0.08});
mSeq.add('Punch_Cross', 12.4, {speed: 1.25, lunge: 0.16}).impact(0.62); // 12.9
fSeq.add('Hit_Head', 12.9, {speed: 0.95, recoil: 0.1});
mSeq.add('Sword_Attack', 13.6, {speed: 1.05, lunge: 0.22}).impact(0.52); // 14.36 finisher
fSeq.add('Death01', 14.36, {speed: 1.0, hold: true});
events.slowmo.push([13.95, 14.36, 0.32]);
mSeq.done(); fSeq.done();

// ---------- camera shots (animT) ----------
const shots = [
  {t: 0.0,  p0: [4.4, 2.1, 6.4],  p1: [4.0, 1.95, 5.9],  look: [0, 1.15, 0],  fov: 36},  // wide dolly-in
  {t: 3.3,  p0: [0.05, 1.5, 4.4], p1: [0.05, 1.44, 4.1], look: [0, 1.28, 0],  fov: 40},  // medium profile
  {t: 5.5,  p0: [2.4, 0.82, 3.55], p1: [2.6, 0.9, 3.75], look: [0.1, 1.05, 0], fov: 42},  // low close (slow-mo)
  {t: 7.4,  p0: [-0.2, 1.55, -4.3], p1: [-0.2, 1.5, -4.0], look: [-0.1, 1.28, 0], fov: 40}, // reverse medium
  {t: 10.9, p0: [-4.8, 2.3, 4.8], p1: [-4.4, 2.15, 4.4], look: [0, 1.2, 0],   fov: 36},  // wide other side
  {t: 13.3, p0: [-2.0, 0.95, 2.7], p1: [-1.85, 1.0, 2.9], look: [0.3, 0.95, 0], fov: 42}, // close low, finisher
  {t: 15.1, p0: [0.6, 3.1, 5.6],  p1: [0.6, 4.6, 7.2],   look: [0, 0.7, 0],   fov: 38},  // crane up, outro
];

// ---------- captions (animT) ----------
const caps = [
  {t0: 0.45, t1: 2.6, s: 'ROUND 1', size: 62, rot: -3, color: '#ffd83d'},
  {t0: 3.58, t1: 4.35, s: 'WHAM!', size: 58, rot: -9, color: '#ffd83d'},
  {t0: 4.88, t1: 5.5, s: 'POW!', size: 54, rot: 7, color: '#ffd83d'},
  {t0: 10.68, t1: 11.35, s: 'BAM!', size: 56, rot: -6, color: '#ffd83d'},
  {t0: 14.5, t1: 17.7, s: 'K.O.', size: 130, rot: -4, color: '#ff5545'},
];
const txtDiv = document.getElementById('txt');
const fadeDiv = document.getElementById('fade');

// ---------- integrator: build wall-frame plan ----------
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function speedAt(animT) {
  let s = 1;
  for (const [a, b, k] of events.slowmo) {
    const e = 0.22;
    s *= 1 - (1 - k) * (ss(a - e, a + e, animT) - ss(b - e, b + e, animT));
  }
  return s;
}
const plan = []; const shakeEvents = []; const audioCues = [];
{
  let animT = 0, freeze = 0; const fired = new Set();
  for (let f = 0; f < FPS * 40; f++) {
    for (const imp of events.impacts) {
      const k = imp.t.toFixed(4);
      if (!fired.has(k) && animT >= imp.t) {
        fired.add(k); freeze = 3;
        shakeEvents.push({f, amp: imp.big ? 0.05 : 0.028});
        audioCues.push({t: f / FPS, big: imp.big});
      }
    }
    plan.push({animT, wallT: f / FPS});
    let s = speedAt(animT);
    if (freeze > 0) { s = 0; freeze--; }
    animT += s / FPS;
    if (animT >= END_T) break;
  }
}
const TOTAL_F = plan.length;

// ---------- per-frame evaluation ----------
const FADE = 0.13;
function evalChar(ch, animT) {
  for (let i = 0; i < ch.segs.length; i++) {
    const s = ch.segs[i], next = ch.segs[i + 1];
    const outAt = next ? next.start : (s.hold || s.loop ? Infinity : s.start + s.dur);
    let w = 0;
    if (animT >= s.start && animT < outAt + FADE) {
      const raw = (animT - s.start) * s.speed;
      const local = s.loop ? raw : Math.min(raw, clips[s.clip].duration - 1e-4);
      w = ss(s.start, s.start + FADE, animT) * (animT < outAt ? 1 : 1 - ss(outAt, outAt + FADE, animT));
      s.action.time = s.loop ? raw % clips[s.clip].duration : local;
    }
    s.action.weight = w;
  }
  ch.mixer.update(0);
  ch.root.updateMatrixWorld(true);
}

const shakeV = new THREE.Vector3();
function shakeAt(f) {
  shakeV.set(0, 0, 0);
  for (const e of shakeEvents) {
    const d = f - e.f;
    if (d < 0 || d > 14) continue;
    const a = e.amp * Math.pow(0.78, d);
    const r = s => { const v = Math.sin(s) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
    shakeV.x += a * r(f * 12.9898);
    shakeV.y += a * r(f * 78.233);
    shakeV.z += a * 0.5 * r(f * 39.425);
  }
  return shakeV;
}

function captionAt(animT) {
  let html = '';
  for (const c of caps) {
    if (animT < c.t0 || animT > c.t1) continue;
    const pop = 1.25 - 0.25 * ss(c.t0, c.t0 + 0.14, animT);
    const op = ss(c.t0, c.t0 + 0.08, animT) * (1 - ss(c.t1 - 0.18, c.t1, animT));
    html += `<div class="cap" style="font-size:${c.size}px;color:${c.color};opacity:${op};transform:rotate(${c.rot}deg) scale(${pop})">${c.s}</div>`;
  }
  return html;
}

// strike lunge / hit recoil: small world offsets on the character groups
function offsetFor(ch, animT, home, dir) {
  let o = 0;
  for (const s of ch.segs) {
    if (animT < s.start || animT > s.start + s.dur + FADE) continue;
    const phase = Math.min(1, Math.max(0, (animT - s.start) / s.dur));
    if (s.lunge) o += dir * s.lunge * ss(0, s.impFrac, phase) * (1 - ss(s.impFrac + 0.18, 1, phase));
    if (s.recoil) o -= dir * s.recoil * ss(0, 0.35, phase) * (1 - ss(0.5, 1, phase));
  }
  ch.group.position.x = home + o;
}

window.renderAt = f => {
  const {animT, wallT} = plan[f];
  evalChar(M, animT); evalChar(F, animT);
  offsetFor(M, animT, M_HOME, 1); offsetFor(F, animT, F_HOME, -1);
  // camera
  let shot = shots[0];
  for (const s of shots) if (animT >= s.t) shot = s;
  const u = Math.min(1, (animT - shot.t) / 2.5);
  const px = shot.p0[0] + (shot.p1[0] - shot.p0[0]) * u,
        py = shot.p0[1] + (shot.p1[1] - shot.p0[1]) * u,
        pz = shot.p0[2] + (shot.p1[2] - shot.p0[2]) * u;
  const shk = shakeAt(f);
  cam.fov = shot.fov; cam.updateProjectionMatrix();
  cam.position.set(px + shk.x, py + shk.y, pz + shk.z);
  cam.lookAt(shot.look[0] + shk.x * 0.6, shot.look[1] + shk.y * 0.6, shot.look[2]);
  // overlays
  txtDiv.innerHTML = captionAt(animT);
  const fadeIn = 1 - ss(0, 0.45, wallT);
  const fadeOut = ss(plan[TOTAL_F - 1].wallT - 0.8, plan[TOTAL_F - 1].wallT, wallT);
  fadeDiv.style.opacity = Math.max(fadeIn, fadeOut);
  renderer.render(scene, cam);
};

window.fightMeta = {TOTAL_F, FPS, dur: plan[TOTAL_F - 1].wallT, audioCues};
window.fightPlan = plan.map(p => p.animT);
window.dbgM = M; window.dbgF = F;
window.fightReady = true;
