/* ---------- persone realistiche: Universal Base Characters di Quaternius (CC0) ----------
   I modelli arrivano senza animazioni e senza vestiti: le animazioni vengono trasferite da quelle dei vecchi
   personaggi (stesso movimento, scheletro diverso) e i vestiti sono dipinti sul corpo con uno shader. */
const UBC = {};
/* [osso vecchio, osso nuovo, figlio vecchio, figlio nuovo]: i figli servono ad allineare la direzione delle ossa */
const RMAP = [
  ['Hips', 'pelvis', null, null], ['Abdomen', 'spine_01', null, null], ['Torso', 'spine_03', null, null], ['Neck', 'neck_01', null, null], ['Head', 'Head', null, null],
  ['ShoulderL', 'clavicle_l', 'UpperArmL', 'upperarm_l'], ['UpperArmL', 'upperarm_l', 'LowerArmL', 'lowerarm_l'], ['LowerArmL', 'lowerarm_l', 'Middle1L', 'middle_01_l'],
  ['ShoulderR', 'clavicle_r', 'UpperArmR', 'upperarm_r'], ['UpperArmR', 'upperarm_r', 'LowerArmR', 'lowerarm_r'], ['LowerArmR', 'lowerarm_r', 'Middle1R', 'middle_01_r'],
  ['UpperLegL', 'thigh_l', null, null], ['LowerLegL', 'calf_l', null, null], ['FootL', 'foot_l', null, null],
  ['UpperLegR', 'thigh_r', null, null], ['LowerLegR', 'calf_r', null, null], ['FootR', 'foot_r', null, null]];

function retargetClips(src, clips, dst) {
  const sb = {}, db = {}, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  src.traverse(o => { if (o.isBone) sb[o.name] = o; }); dst.traverse(o => { if (o.isBone) db[o.name] = o; });
  src.updateMatrixWorld(true); dst.updateMatrixWorld(true);
  const M = RMAP.filter(m => sb[m[0]] && db[m[1]]), srcOf = {}, sInv = {}, tRest = {};
  for (const [s, d, sc, dc] of M) {
    const al = Q();
    if (sc && sb[sc] && db[dc]) { const a = sb[sc].getWorldPosition(V()).sub(sb[s].getWorldPosition(V())).normalize(), b = db[dc].getWorldPosition(V()).sub(db[d].getWorldPosition(V())).normalize(); al.setFromUnitVectors(b, a); }
    srcOf[d] = sb[s]; sInv[d] = sb[s].getWorldQuaternion(Q()).invert(); tRest[d] = al.multiply(db[d].getWorldQuaternion(Q()));
  }
  const bones = []; dst.traverse(o => { if (o.isBone) bones.push(o); });
  const restL = new Map(bones.map(b => [b, b.quaternion.clone()])), baseW = db.root.parent.getWorldQuaternion(Q());
  const hipR = sb.Hips.getWorldPosition(V()), pelR = db.pelvis.getWorldPosition(V()), k = pelR.y / Math.max(.05, hipR.y - sb.FootL.getWorldPosition(V()).y);
  const CORR = { upperarm_l:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.42), upperarm_r:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), .42) };
  const mix = new THREE.AnimationMixer(src), out = [], pInv = new THREE.Matrix4().copy(db.pelvis.parent.matrixWorld).invert();
  for (const clip of clips) {
    const act = mix.clipAction(clip); act.play();
    const n = Math.max(2, Math.ceil(clip.duration * 30) + 1), times = new Float32Array(n), qv = {}, pv = new Float32Array(n * 3);
    for (const m of M) qv[m[1]] = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const t = Math.min(clip.duration, i / 30); times[i] = t; mix.setTime(t); src.updateMatrixWorld(true);
      const W = new Map();
      for (const b of bones) {
        const pw = b.parent && b.parent.isBone ? W.get(b.parent) : baseW;
        if (tRest[b.name]) {
          const w = srcOf[b.name].getWorldQuaternion(Q()).multiply(sInv[b.name]).multiply(tRest[b.name]); if (CORR[b.name]) w.premultiply(CORR[b.name]); const l = pw.clone().invert().multiply(w), a = qv[b.name];
          if (i && a[i * 4 - 4] * l.x + a[i * 4 - 3] * l.y + a[i * 4 - 2] * l.z + a[i * 4 - 1] * l.w < 0) { l.x = -l.x; l.y = -l.y; l.z = -l.z; l.w = -l.w; }
          l.toArray(a, i * 4); W.set(b, w);
        } else W.set(b, pw.clone().multiply(restL.get(b)));
      }
      const hp = sb.Hips.getWorldPosition(V()).sub(hipR).multiplyScalar(k).add(pelR).applyMatrix4(pInv); hp.toArray(pv, i * 3);
    }
    act.stop(); mix.uncacheAction(clip);
    const tracks = M.map(m => new THREE.QuaternionKeyframeTrack(m[1] + '.quaternion', times, qv[m[1]]));
    tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', times, pv));
    out.push(new THREE.AnimationClip(clip.name, clip.duration, tracks));
  }
  return out;
}

/* vestiti dipinti: in base alla posizione del punto sul corpo a braccia aperte (in metri, alto 1,8 m) */
const DRESS_VS = 'varying vec3 vRest;\n', DRESS_FS = `varying vec3 vRest; uniform vec3 uShirt; uniform vec3 uPants; uniform vec3 uShoes; uniform vec3 uJack; uniform float uJk; uniform float uSleeve; uniform vec3 uSkin; uniform float uShort;
`;
const DRESS_APPLY = `
  { vec3 r = vRest; float ax = abs(r.x); float lum = dot(diffuseColor.rgb, vec3(.3, .59, .11));
    float shoe = 1.0 - step(0.12, r.y);
    float pants = step(0.12, r.y) * (1.0 - step(1.0, r.y)) * (1.0 - uShort * step(r.y, 0.58));
    float torso = step(1.0, r.y) * (1.0 - step(0.215, ax)) * (1.0 - step(1.6, r.y)) * (1.0 - (1.0 - step(0.085 + step(0.0, r.z) * 0.02, ax)) * step(1.455, r.y));
    float sleeve = step(1.18, r.y) * step(0.215, ax) * (1.0 - step(uSleeve, ax));
    float top = max(torso, sleeve);
    float vee = uJk * step(0.0, r.z) * (1.0 - step((1.475 - r.y) * 0.42, ax)) * torso;
    vec3 topc = mix(uShirt, uJack, uJk * (1.0 - vee));
    float cloth = max(max(shoe, pants), top);
    vec3 cc = shoe * uShoes + pants * uPants + top * topc;
    cc *= 0.62 + 0.55 * lum;
    float hand = step(1.1, r.y) * step(0.6, ax);
    vec3 sk = mix(diffuseColor.rgb, lum * vec3(1.16, 0.9, 0.76), hand * 0.85) * uSkin;
    diffuseColor.rgb = mix(sk, cc, clamp(cloth, 0.0, 1.0)); }
`;
const DMAT = {};
function dressMat(base, o) {
  const k = base.uuid + JSON.stringify(o); if (DMAT[k]) return DMAT[k];
  const m = new THREE.MeshPhongMaterial({ map:base.map, normalMap:base.normalMap, shininess:14, specular:0x1c1c1c, skinning:true }), u = { uShirt:{ value:new THREE.Color(o.shirt) }, uPants:{ value:new THREE.Color(o.pants) }, uShoes:{ value:new THREE.Color(o.shoes) }, uJack:{ value:new THREE.Color(o.jack || 0) },
    uJk:{ value:o.jack != null ? 1 : 0 }, uSleeve:{ value:o.sleeve }, uSkin:{ value:new THREE.Color(o.skin) }, uShort:{ value:o.short ? 1 : 0 } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u);
    sh.vertexShader = DRESS_VS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position;');
    sh.fragmentShader = DRESS_FS + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + DRESS_APPLY); };
  m.customProgramCacheKey = () => 'dress1';
  return DMAT[k] = m;
}
/* guardaroba: i colori dei vestiti per ogni personaggio, anni '80 */
const SKINS = [0xffffff, 0xf3dccb, 0xe0b897, 0xb98a68, 0x8a5e44];
const HAIRC = [0x2b1d14, 0x4a3020, 0x7a5232, 0xb08850, 0x1a1a1a, 0x8c8c8c];
function outfitFor(key, tint, seed) {
  let sd = (seed * 2654435761) >>> 0; const r = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }, P = a => a[Math.floor(r() * a.length)]; r();
  const o = { shirt:tint != null ? tint : P([0xffffff, 0xd9d2c0, 0x6a8fb5, 0xb5483a, 0x3d6b45, 0xe0b24a, 0x2b3550]), pants:P([0x2b3550, 0x3a3a3a, 0x5b4636, 0x1c2230, 0x7a6a50, 0x445066]),
    shoes:P([0x1a1a1a, 0x3b2a20, 0xeeeeee]), sleeve:P([.4, .4, .7, .7]), skin:P(SKINS), hair:P(HAIRC), short:false };
  if (r() < .3) o.jack = P([0x222222, 0x3b3f4a, 0x5a4030, 0x1c2a4a, 0x6b6b6b]), o.sleeve = .7;
  return o;
}
function loadPeople(cb) {
  if (!THREE.GLTFLoader || !MODELS.sam || /[?&]old/.test(location.search)) { cb(); return; }
  const L = new THREE.GLTFLoader(); let left = 2;
  for (const n of ['Male', 'Female']) L.load('assets/ubc_' + n + '.glb', g => {
    try {
      g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; const t = o.material.map; if (t) { t.encoding = THREE.LinearEncoding; t.needsUpdate = true; } } });
      const src = THREE.SkeletonUtils.clone(MODELS.sam.scene);
      g.animations = retargetClips(src, MODELS.sam.animations, g.scene);
      const b = new THREE.Box3().setFromObject(g.scene); g.h = b.max.y - b.min.y; UBC[n] = g;
    } catch (e) { console.warn('persone', e); }
    if (--left === 0) cb();
  }, undefined, () => { if (--left === 0) cb(); });
}
/* vestiti d'epoca e divise: sovrascrivono i colori casuali */
const FITS = {
  nonno:{ shirt:0xd8d2c4, jack:0x7a6650, pants:0x4a4a52, shoes:0x2a1a10, skin:0xf0d2c0, hair:0xdedede, sleeve:.7, hat:'cap', hatc:0x5a4a3a },
  frankieV:{ shirt:0xe8e2d2, jack:0x3c3f46, pants:0x2e3036, shoes:0x1a1a1a, skin:0xdcb08e, hair:0xcfcfcf, sleeve:.7, hat:'cap', hatc:0x3a3d44 },
  daniel:{ shirt:0xe9e9e9, jack:0x2a2a2e, pants:0x2b3550, shoes:0x1a1a1a, skin:0xf0d2c0, hair:0x2a1a10, sleeve:1 },
  gorilla:{ shirt:0x2a2a2a, jack:0x1b1b1d, pants:0x1b1b1d, shoes:0x111111, skin:0xdcb08e, hair:0x111111, sleeve:1 },
  warren:{ shirt:0xe6dfcf, jack:0x5a4632, pants:0x3a3026, shoes:0x2a1a10, skin:0xf3dccb, hair:0x3a2416, sleeve:.7, hat:'cap', hatc:0x4a3a2a },
  frankie:{ shirt:0xd9d2c0, jack:0x5c5f66, pants:0x3a3d44, shoes:0x1a1a1a, skin:0xe0b897, hair:0x1a1a1a, sleeve:.7, hat:'cap', hatc:0x3a3d44 },
  caruso:{ shirt:0xeeeeee, jack:0x1b1b1d, pants:0x1b1b1d, shoes:0x111111, skin:0xe0b897, hair:0x1a1a1a, sleeve:.7, hat:'fedora', hatc:0x1f1f22 },
  don:{ shirt:0xf2efe6, jack:0x2a2530, pants:0x2a2530, shoes:0x111111, skin:0xd9ae8a, hair:0x8c8c8c, sleeve:.7, hat:'fedora', hatc:0xd8d2c0 },
  bobby:{ shirt:0x1a2238, jack:0x1a2238, pants:0x1a2238, shoes:0x111111, skin:0xf3dccb, hair:0x4a3020, sleeve:.7, hat:'bobby', hatc:0x1a2238 },
  margaret:{ shirt:0x7a2e3a, pants:0x7a2e3a, shoes:0x2a1a10, skin:0xf3dccb, hair:0xb08850, sleeve:.7, hat:'cloche', hatc:0x3a2a2a },
  ospite:{ shirt:0xe6dfcf, jack:0x3b3f4a, pants:0x2b2b30, shoes:0x1a1a1a, skin:0xe0b897, hair:0x4a3020, sleeve:.7, hat:'fedora', hatc:0x5a4a3a },
  ospiteF:{ shirt:0x2b4a5a, pants:0x2b4a5a, shoes:0x1a1a1a, skin:0xf3dccb, hair:0x2b1d14, sleeve:.7, hat:'cloche', hatc:0x2b2b30 },
  cameriere:{ shirt:0xffffff, jack:0xffffff, pants:0x111111, shoes:0x111111, skin:0xe0b897, hair:0x1a1a1a, sleeve:.7 }
};
const FEMFIT = { margaret:1, ospiteF:1 };
/* cappelli: cerchiamo l'osso della testa e ci appendiamo sopra un cappello semplice */
function hatMesh(kind, col) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color:col }), band = new THREE.MeshLambertMaterial({ color:0x111111 });
  const C = (rt, rb, h, y, mm) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 18), mm || m); o.position.y = y; o.castShadow = true; g.add(o); return o; };
  if (kind === 'fedora') { C(.19, .19, .015, 0); C(.105, .118, .13, .07); C(.119, .119, .03, .025, band); }
  else if (kind === 'cap') { const top = C(.125, .118, .07, .03); top.scale.z = 1.08; const v = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .012, 14, 1, false, -Math.PI / 2, Math.PI), m); v.position.set(0, .005, .1); g.add(v); }
  else if (kind === 'bobby') { C(.13, .125, .02, 0); const d = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); d.scale.set(1, 1.9, 1.08); d.position.y = .01; g.add(d); const k = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), new THREE.MeshLambertMaterial({ color:0xc9c2b0 })); k.position.y = .24; g.add(k); }
  else if (kind === 'cloche') { const d = new THREE.Mesh(new THREE.SphereGeometry(.118, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), m); d.position.y = -.02; g.add(d); C(.14, .14, .012, -.03); }
  return g;
}
function gear(g, e) {
  const u = g.userData; if (!u.inner) return;
  if (u.gunK !== (e.gun || null)) { if (u.gunM) { u.gunM.parent && u.gunM.parent.remove(u.gunM); u.gunM = null; } u.gunK = e.gun || null;
    if (e.gun && u.hand) { const G = GUNS[e.gun], m = gunMesh(e.gun), w = new THREE.Vector3(); g.updateMatrixWorld(true); u.hand.getWorldScale(w); const s = G.s / w.x; m.scale.setScalar(s); m.position.set(GUNFIX.p[0] / w.x, GUNFIX.p[1] / w.x, GUNFIX.p[2] / w.x); m.rotation.set(GUNFIX.r[0], GUNFIX.r[1], GUNFIX.r[2]); u.hand.add(m); u.gunM = m; } }
  if (u.gunM) u.gunM.visible = !e.veh && !e.fall;
}
const GUNFIX = { p:[.029, .071, -.015], r:[.06, .6, 1.572] };
function mkPerson(key, tint, seed, fit) {
  const fem = fit ? !!FEMFIT[fit] : key === 'lis' || (key !== 'matt' && key !== 'sam' && key !== 'shaun' && (seed & 1)), m = UBC[fem ? 'Female' : 'Male'];
  const inner = THREE.SkeletonUtils.clone(m.scene), g = new THREE.Group(), o = fit && FITS[fit] ? Object.assign({ short:false }, FITS[fit]) : outfitFor(key, tint, seed);
  inner.scale.setScalar(1.78 / m.h * (fem ? .97 : 1)); g.add(inner);
  inner.traverse(q => { if (!q.isMesh) return;
    if (/Body/.test(q.name)) q.material = dressMat(q.material, o);
    else if (o.bald && /Hair/.test(q.name) && !/Eyebrow/.test(q.name)) q.visible = false;
    else if (/Hair|Eyebrow/.test(q.name)) { const k = q.material.uuid + o.hair; q.material = DMAT[k] || (DMAT[k] = new THREE.MeshPhongMaterial({ map:q.material.map, normalMap:q.material.normalMap, color:new THREE.Color(o.hair), shininess:30, specular:0x222222, skinning:true, side:q.material.side })); } });
  const mixer = new THREE.AnimationMixer(inner), acts = {}; for (const c of m.animations) acts[c.name] = mixer.clipAction(c);
  let head = null, hand = null; inner.traverse(q => { if (q.isBone && q.name === 'Head') head = q; if (q.isBone && q.name === 'hand_l') hand = q; });
  if (o.hat && head) { g.updateMatrixWorld(true); const w = new THREE.Vector3(); head.getWorldScale(w); const h = hatMesh(o.hat, o.hatc); h.scale.setScalar(.82 / w.x); h.position.set(HATFIX[0] / w.x, HATFIX[1] / w.x, HATFIX[2] / w.x); h.rotation.set(HATFIX[3], HATFIX[4], HATFIX[5]); head.add(h); }
  g.userData = { mixer, acts, cur:null, inner, hand }; return g;
}
const HATFIX = [0, .125, -.005, -.03, 0, 0];
