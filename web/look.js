// Hair, eyebrows, shirt, camera helpers. Called once the mouth is built.
import * as THREE from 'three';
export function dressUp(S, opts = {}) {
  const hairCol = new THREE.Color(opts.hair ?? 0x2a1d14), shirtCol = new THREE.Color(opts.shirt ?? 0x2f6fbd);
  S.head.attach(S.hair);
  S.hair.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.copy(hairCol); o.frustumCulled = false; } });
  S.root.traverse(o => { if (o.isMesh && o.name === 'Eyebrows') { o.material = o.material.clone(); o.material.color.set(0x2a1d14); } });
  // shirt: skinned shell cut from the torso/upper-arm triangles of the body mesh
  const body = S.body, g = body.geometry, P = g.attributes.position, N = g.attributes.normal;
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = body.skeleton.bones;
  const ok = new Set(['spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'neck_01']);
  const CUT = (x) => 1.57 - 0.06 * Math.exp(-Math.pow(x / 0.07, 2));   // smooth round neckline (applied per pixel below)
  const dom = v => { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; bi = si.getComponent(v, k); } } return bones[bi].name; };
  const dm = new Array(P.count); for (let v = 0; v < P.count; v++) dm[v] = dom(v);
  const idx = []; const src = g.index.array;
  for (let t = 0; t < src.length; t += 3) {
    const a = src[t], b = src[t + 1], c = src[t + 2];
    if (![a, b, c].every(v => ok.has(dm[v]) && P.getY(v) < 1.62)) continue;
    idx.push(a, b, c);
  }
  const ng = new THREE.BufferGeometry();
  const pos = new Float32Array(P.count * 3);
  for (let v = 0; v < P.count; v++) for (let k = 0; k < 3; k++) pos[v * 3 + k] = P.array[v * 3 + k] + N.array[v * 3 + k] * 0.006;
  ng.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  ng.setAttribute('normal', N); ng.setAttribute('skinIndex', si); ng.setAttribute('skinWeight', sw);
  ng.setIndex(idx);
  ng.setAttribute('rest', P);   // bind-pose position, used for the neckline cut
  const mat = new THREE.MeshStandardMaterial({color: shirtCol, roughness: 0.85, side: THREE.DoubleSide});
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest;\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('void main() {', 'void main() {\n  if (vRest.y > 1.57 - 0.06 * exp(-pow(vRest.x / 0.07, 2.0))) discard;');
  };
  const shirt = new THREE.SkinnedMesh(ng, mat);
  shirt.frustumCulled = false; body.parent.add(shirt); shirt.bind(body.skeleton, body.bindMatrix);
  S.shirt = shirt;
}
export function frameCamera(S, {dist = 1.0, fov = 30, aspect = 9 / 16, dy = 0.0, track = 1} = {}) {
  const p = new THREE.Vector3(0, 1.64 + dy, 0.0).applyMatrix4(S.rig.matrixWorld);
  const base = new THREE.Vector3(0, 1.64 + dy, 0);
  const t = base.lerp(p, track);
  S.cam.fov = fov; S.cam.aspect = aspect; S.cam.updateProjectionMatrix();
  S.cam.position.set(t.x, t.y, t.z + dist); S.cam.lookAt(t.x, t.y, t.z);
}
