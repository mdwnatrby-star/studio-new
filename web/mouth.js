// Procedural mouth for the Quaternius Superhero_Male head: jaw/lip morph targets built from the
// skin mesh, plus rounded teeth rows with gums, a tongue and a dark mouth cavity.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const Y0 = 1.622;                 // lip crease height (bind pose)
const PIVOT = new THREE.Vector3(0, 1.64, -0.03); // jaw hinge
const MAX_ANGLE = 0.32;           // rad at jaw=1
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Rhubarb shapes -> mouth parameters
export const SHAPES = {
  X: {jaw: -0.03,    up: 0,   wide: 0,   pucker: 0,   tuck: 0, tongue: 0},
  A: {jaw: -0.05,    up: 0,   wide: 0,   pucker: 0,   tuck: 0, tongue: 0},
  B: {jaw: 0.14, up: 0.5, wide: 0.5, pucker: 0,   tuck: 0, tongue: 0},
  C: {jaw: 0.42, up: 0.55, wide: 0.3, pucker: 0,  tuck: 0, tongue: 0},
  D: {jaw: 0.85, up: 0.7, wide: 0.15, pucker: 0,  tuck: 0, tongue: 0},
  E: {jaw: 0.5,  up: 0.3, wide: 0,   pucker: 0.45, tuck: 0, tongue: 0},
  F: {jaw: 0.2,  up: 0,   wide: 0,   pucker: 1.0, tuck: 0, tongue: 0},
  G: {jaw: 0.14, up: 1.0, wide: 0.25, pucker: 0,  tuck: 1, tongue: 0},
  H: {jaw: 0.42, up: 0.5, wide: 0.2, pucker: 0,   tuck: 0, tongue: 1},
};

export async function init(S) {
  let body; S.root.traverse(o => { if (o.isSkinnedMesh && o.geometry.attributes.position.count > 5000) body = o; });
  const g = body.geometry, P = g.attributes.position, N = g.attributes.normal, n = P.count;
  S.body = body;

  // ---------- morph targets ----------
  const jawT = new Float32Array(n * 3), upT = new Float32Array(n * 3), wideT = new Float32Array(n * 3),
        puckT = new Float32Array(n * 3), tuckT = new Float32Array(n * 3);
  const cosA = Math.cos(MAX_ANGLE), sinA = Math.sin(MAX_ANGLE);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = N.getY(i);
    const ax = Math.abs(x);
    if (z < 0.0 || y < 1.5 || y > 1.78) continue;
    // lower-jaw membership
    let lowerSharp;
    if (Math.abs(y - Y0) < 0.002) lowerSharp = ny > 0 ? 1 : 0; else lowerSharp = y < Y0 ? 1 : 0;
    const lowerSoft = ss(Y0 + 0.012, Y0 - 0.014, y);
    const L = lowerSharp * (1 - ss(0.034, 0.05, ax)) + lowerSoft * ss(0.034, 0.05, ax);
    const lat = 1 - ss(0.05, 0.10, ax), zf = ss(-0.02, 0.06, z), yf = ss(1.50, 1.585, y);
    const w = L * lat * zf * yf;
    if (w > 0) {
      const ry = y - PIVOT.y, rz = z - PIVOT.z;
      const y2 = ry * cosA - rz * sinA, z2 = ry * sinA + rz * cosA;
      jawT[i * 3 + 1] = (y2 - ry) * w; jawT[i * 3 + 2] = (z2 - rz) * w;
    }
    // lip region masks
    const mx = 1 - ss(0.03, 0.075, ax), my = 1 - ss(0.012, 0.034, Math.abs(y - Y0)), zm = ss(0.04, 0.08, z);
    const m = mx * my * zm;
    // upper lip lift (upper verts only)
    if (!lowerSharp && y < Y0 + 0.032) {
      const wu = (1 - ss(0.012, 0.045, ax)) * ss(Y0 + 0.032, Y0 + 0.002, y) * zm;
      upT[i * 3 + 1] = 0.0042 * wu; upT[i * 3 + 2] = 0.0006 * wu;
    }
    // widen / smile
    wideT[i * 3] = x * 0.14 * m; wideT[i * 3 + 1] = 0.0022 * m * Math.min(1, ax / 0.03);
    // pucker
    const mp = mx * my * zm;
    puckT[i * 3] = -x * 0.38 * mp; puckT[i * 3 + 1] = -(y - Y0) * 0.22 * mp; puckT[i * 3 + 2] = 0.013 * mp * (1 - ss(0.03, 0.06, ax));
    // tuck lower lip under the upper teeth (F/V)
    if (lowerSharp) {
      const wt = (1 - ss(0.01, 0.04, ax)) * ss(Y0 - 0.026, Y0, y) * zm;
      tuckT[i * 3 + 1] = 0.0045 * wt; tuckT[i * 3 + 2] = -0.0075 * wt;
    }
  }
  const mk = a => new THREE.BufferAttribute(a, 3);
  g.morphAttributes.position = [mk(jawT), mk(upT), mk(wideT), mk(puckT), mk(tuckT)];
  g.morphTargetsRelative = true;
  const MORPH = {jaw: 0, up: 1, wide: 2, pucker: 3, tuck: 4};

  // ---------- dark mouth interior: re-material the skin's inner pocket ----------
  const idx = g.index.array, keep = [], pocket = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const cx = (P.getX(a) + P.getX(b) + P.getX(c)) / 3, cy = (P.getY(a) + P.getY(b) + P.getY(c)) / 3;
    const zmax = Math.max(P.getZ(a), P.getZ(b), P.getZ(c));
    // inner lip pocket: faces that look toward the cavity centre (inner surfaces), near the midline
    let inBox = true;
    for (const v of [a, b, c]) {
      const vx = P.getX(v), vy = P.getY(v), vz = P.getZ(v);
      if (Math.abs(vx) > 0.026 || vy < 1.6150 || vy > 1.6295 || vz > 0.0895) inBox = false;
    }
    if (inBox) {
      const ax = P.getX(a), ay = P.getY(a), az = P.getZ(a);
      const e1 = [P.getX(b) - ax, P.getY(b) - ay, P.getZ(b) - az], e2 = [P.getX(c) - ax, P.getY(c) - ay, P.getZ(c) - az];
      const nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
      const nzg = Math.abs(nz) / (Math.hypot(nx, ny, nz) || 1), czm = (az + P.getZ(b) + P.getZ(c)) / 3;
      if (nzg > 0.6 && czm > 0.080) inBox = false;   // front-facing lip skin stays skin
    }
    (inBox ? pocket : keep).push(a, b, c);
  }
  console.log('pocket tris', pocket.length / 3, 'of', idx.length / 3);
  g.setIndex(new THREE.BufferAttribute(new Uint32Array([...keep, ...pocket]), 1));
  g.clearGroups(); g.addGroup(0, keep.length, 0); g.addGroup(keep.length, pocket.length, 1);
  const darkMat = new THREE.MeshStandardMaterial({color: 0x3a1114, roughness: 0.8, side: THREE.DoubleSide});
  body.material = [body.material, darkMat];
  body.updateMorphTargets();
  S.pocketMat = darkMat;

  // ---------- rig group in head-bone space (so we can use bind-pose coordinates) ----------
  S.root.updateMatrixWorld(true);
  const rig = new THREE.Group(); rig.matrixAutoUpdate = false;
  rig.matrix.copy(S.head.matrixWorld).invert();
  S.head.add(rig);
  const jawGroup = new THREE.Group(); jawGroup.position.copy(PIVOT);
  const jawInner = new THREE.Group(); jawInner.position.copy(PIVOT).negate(); jawGroup.add(jawInner);
  rig.add(jawGroup);

  // cavity (seen from inside only): fills the hole behind the open lips
  const cav = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshStandardMaterial({color: 0x2a0b0e, roughness: 1, side: THREE.BackSide}));
  cav.scale.set(0.040, 0.034, 0.050); cav.position.set(0, 1.615, 0.045); rig.add(cav);
  // throat darkness behind the tongue
  const throat = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), new THREE.MeshBasicMaterial({color: 0x120405}));
  throat.position.set(0, 1.617, 0.012); rig.add(throat);

  const toothMat = () => new THREE.MeshStandardMaterial({color: 0xffffff, vertexColors: true, roughness: 0.32, metalness: 0});
  const gumMat = new THREE.MeshStandardMaterial({color: 0xffffff, vertexColors: true, roughness: 0.55});

  function buildRow({widths, height, zF, k, yTop, tip, parent}) {
    // positions along arch by arc length
    const teeth = [];
    let s = 0; // start from midline, mirrored
    const half = [];
    let x = 0;
    for (let i = 0; i < widths.length; i++) {
      const w = widths[i]; const xc = x + w / 2; x += w; half.push({xc, w});
    }
    const zOf = xx => zF - k * xx * xx;
    const geoms = [];
    for (const side of [-1, 1]) for (const {xc, w} of half) {
      const xx = side * xc, phi = Math.atan(2 * k * xx), zz = zOf(xx);
      const geo = new RoundedBoxGeometry(w * 0.98, height, w * 0.8, 4, Math.min(0.0022, w * 0.3));
      const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
      for (let v = 0; v < pos.count; v++) {
        let vx = pos.getX(v), vy = pos.getY(v), vz = pos.getZ(v);
        const t = tip * (vy / height) + 0.5 * (1 - tip) * 0 ; // unused
        const tt = (tip > 0 ? (-vy / height + 0.5) : (vy / height + 0.5)); // 0 at gum, 1 at biting edge
        vx *= 0.86 + 0.14 * tt;                 // wider at the biting edge
        vz -= 0.0009 * (vx / w) * (vx / w) * 4;  // gently curved face
        vz *= 1 - 0.25 * (1 - tt);              // thinner toward the gum
        pos.setXYZ(v, vx, vy, vz);
        // vertex colour: warm at neck, bright mid, light grey-blue at edge, darker toward the corners
        const corner = 1 - 0.38 * ss(0.006, 0.040, Math.abs(xx));
        const base = [0.84, 0.79, 0.66], edge = [0.90, 0.88, 0.80];
        const e = ss(0.55, 1.0, tt), neck = 1 - 0.14 * (1 - ss(0.0, 0.45, tt));
        const fr = vz > 0 ? 1 : 0.9;
        for (let c = 0; c < 3; c++) col[v * 3 + c] = (base[c] * (1 - e) + edge[c] * e) * neck * corner * fr;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, toothMat());
      // upper row: yTop = gum end (tooth top), biting edge below. lower row: yTop = biting edge, gum below.
      m.position.set(xx, yTop - height / 2, zz);
      m.rotation.y = phi;
      parent.add(m);
    }
    // gum ribbon
    const xe = half.reduce((a, h) => a + h.w, 0) + 0.002, steps = 90, rows = 6;
    const gp = [], gc = [], gi = [];
    const edgeOf = xx => { // scalloped edge, lowest at tooth boundaries
      const ax = Math.abs(xx); let acc = 0;
      for (const {w} of half) { if (ax <= acc + w) { const t = (ax - acc) / w; return Math.pow(Math.sin(Math.PI * t), 0.7); } acc += w; }
      return 1;
    };
    for (let r = 0; r <= rows; r++) for (let sI = 0; sI <= steps; sI++) {
      const xx = -xe + 2 * xe * sI / steps, v = r / rows, lobe = edgeOf(xx);
      const dir = tip > 0 ? 1 : -1;               // gum extends away from the biting edge
            const yy = tip > 0 ? (yTop - 0.0030 * (1 - lobe)) + v * 0.0095 : (yTop - height + 0.0030 * (1 - lobe)) - v * 0.0095;
      const zz = zOf(xx) + 0.0002 + (0.0014 * Math.sin(Math.PI * Math.min(1, v * 1.4)) * 0.8) - 0.0055 * v * v;
      const phi = Math.atan(2 * k * xx); // offset toward arch normal
      gp.push(xx + Math.sin(phi) * 0.0004, yy, zz);
      const shade = 0.82 - 0.22 * v + 0.12 * lobe * (1 - v);
      const corner = 1 - 0.35 * ss(0.006, 0.04, Math.abs(xx));
      gc.push(0.80 * shade * corner, 0.36 * shade * corner, 0.40 * shade * corner);
    }
    for (let r = 0; r < rows; r++) for (let sI = 0; sI < steps; sI++) {
      const a = r * (steps + 1) + sI, b = a + 1, c = a + steps + 1, d = c + 1;
      if (tip > 0) gi.push(a, c, b, b, c, d); else gi.push(a, b, c, b, d, c);
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
    gg.setIndex(gi); gg.computeVertexNormals();
    const gm = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.5, side: THREE.DoubleSide}));
    parent.add(gm);
  }

  // upper row: static (skull). biting edges just below the upper lip when closed.
  buildRow({widths: [0.0088, 0.0071, 0.0055], height: 0.0105, zF: 0.0805, k: 18,
            yTop: 1.6305, tip: 1, parent: rig});
  // lower row: rotates with the jaw. Tops sit about at the lower lip edge, lower lip hides most of it.
  buildRow({widths: [0.0058, 0.0062], height: 0.0095, zF: 0.0715, k: 20,
            yTop: 1.6255, tip: -1, parent: jawInner});
  // NOTE for lower row: tip<0 means gum is below and teeth edge up; yTop is the biting edge height there.

  // tongue (in jaw group)
  const tg = new THREE.SphereGeometry(1, 28, 18), tp = tg.attributes.position, tcol = new Float32Array(tp.count * 3);
  for (let v = 0; v < tp.count; v++) {
    let x = tp.getX(v), y = tp.getY(v), z = tp.getZ(v);
    const zn = z; // -1 back .. +1 tip
    const taper = zn > 0 ? 1 - 0.55 * zn * zn : 1;
    x *= 0.018 * taper; z = z * 0.023;
    y = y > 0 ? y * 0.0042 : y * 0.0022;
    if (y > 0) y -= 0.0014 * Math.exp(-Math.pow(x / 0.0035, 2)) * (zn > -0.6 ? 1 : 0.3); // centre groove
    tp.setXYZ(v, x, y, z);
    const t = ss(-1, 1, zn);
    tcol[v * 3] = 0.62 + 0.2 * t; tcol[v * 3 + 1] = 0.22 + 0.14 * t; tcol[v * 3 + 2] = 0.27 + 0.13 * t;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3)); tg.computeVertexNormals();
  const tongue = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.45}));
  const tPivot = new THREE.Group(); tPivot.position.set(0, 1.6125, 0.034);
  tongue.position.set(0, 0, 0.020); tPivot.add(tongue); jawInner.add(tPivot);

  // ---------- public API ----------
  const cur = {jaw: 0, up: 0, wide: 0, pucker: 0, tuck: 0, tongue: 0};
  window.mouth = {
    SHAPES,
    set(p) {
      Object.assign(cur, p);
      for (const k of Object.keys(MORPH)) body.morphTargetInfluences[MORPH[k]] = cur[k];
      jawGroup.rotation.x = cur.jaw * MAX_ANGLE;
      tPivot.rotation.x = -0.7 * cur.tongue;
      tPivot.scale.set(1, 1, 1 + 0.12 * cur.tongue);
    },
  };
  S.rig = rig;
  const look = await import('/web/look.js'); look.dressUp(S, window.LOOK || {}); S.look = look;
  window.mouthReady = true;
}
