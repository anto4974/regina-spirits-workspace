/* ================= GRAFICA 3D: stile cartone, mondo caricato a pezzi intorno all'eroe ================= */
let R3 = null;
const CAM = { x:0, y:6, z:16, dx:0, dy:0, dz:-1 };
const MC = {}, mat = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return MC[k] || (MC[k] = new THREE.MeshLambertMaterial(Object.assign({ color:c }, o || {}))); };
const GEO = {};
function init3d() {
  if (!window.THREE) { $('tLoad').textContent = 'La grafica 3D non si è caricata: controlla la connessione e riapri.'; return; }
  let r; try { r = new THREE.WebGLRenderer({ canvas:cv, antialias:opt.gfx !== 'bassa', powerPreference:'high-performance' }); } catch (e) { $('tLoad').textContent = 'Questo dispositivo non supporta la grafica 3D.'; return; }
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(opt.fov, 1, .1, 600);
  const hemi = new THREE.HemisphereLight(0xeaf6ff, 0x6f9a3e, .72), sun = new THREE.DirectionalLight(0xfff1d2, .8);
  sun.shadow.mapSize.set(opt.gfx === 'alta' ? 2048 : 1024, opt.gfx === 'alta' ? 2048 : 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -40; sc.right = sc.top = 40; sc.near = 1; sc.far = 170; sun.shadow.bias = -.0008; sun.shadow.normalBias = .03;
  scene.add(hemi, sun, sun.target); scene.fog = new THREE.Fog(0xbfe6ff, 80, 200);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.ShaderMaterial({ uniforms:{ top:{ value:new THREE.Color(0x3d9bff) }, bot:{ value:new THREE.Color(0xbfe6ff) } }, side:THREE.BackSide, depthWrite:false, fog:false,
    vertexShader:'varying float vy; void main(){ vy = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:'uniform vec3 top; uniform vec3 bot; varying float vy; void main(){ gl_FragColor = vec4(mix(bot, top, clamp(vy * 1.7 + .05, 0.0, 1.0)), 1.0); }' }));
  sky.renderOrder = -1; scene.add(sky);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ color:0x3aa8f2, transparent:true, opacity:.8 })); water.rotation.x = -Math.PI / 2; water.position.y = WL; scene.add(water);
  const fire = new THREE.PointLight(0xff9a3c, 0, 30, 2); fire.position.set(0, 6, 0); scene.add(fire);
  const torch = new THREE.PointLight(0xffe2b0, 0, 16, 1.5); scene.add(torch);
  Object.assign(GEO, { trunk:new THREE.CylinderGeometry(.2, .3, 1.7, 6).translate(0, .85, 0), crown:new THREE.IcosahedronGeometry(1.35, 0).translate(0, 2.55, 0), cone:new THREE.ConeGeometry(1.2, 3.4, 7).translate(0, 2.7, 0),
    rock:new THREE.DodecahedronGeometry(1, 0).scale(1, .72, 1).translate(0, .45, 0), bush:new THREE.IcosahedronGeometry(.75, 0).translate(0, .45, 0), box:new THREE.BoxGeometry(1, 1, 1), part:new THREE.BoxGeometry(.18, .18, .18),
    cyl:new THREE.CylinderGeometry(.5, .5, 1, 10), sph:new THREE.SphereGeometry(.5, 12, 8), cone4:new THREE.ConeGeometry(.5, 1, 4), cone8:new THREE.ConeGeometry(.5, 1, 8), ico:new THREE.IcosahedronGeometry(1, 0) });
  const pm = new THREE.InstancedMesh(GEO.part, new THREE.MeshBasicMaterial({ color:0xffffff }), 360); pm.frustumCulled = false; for (let i = 0; i < 360; i++) pm.setColorAt(i, new THREE.Color(1, 1, 1)); pm.count = 0; scene.add(pm);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 6), 3)); tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(60 * 6), 3));
  const tl = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ vertexColors:true, transparent:true, opacity:.9 })); tl.frustumCulled = false; scene.add(tl);
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 3), new THREE.MeshBasicMaterial({ color:0x4cd27a, transparent:true, opacity:.38, depthWrite:false })); ghost.visible = false; scene.add(ghost);
  R3 = { r, scene, cam, sun, hemi, sky, water, fire, torch, pm, tl, ghost, tmat:new THREE.MeshLambertMaterial({ vertexColors:true }), chunks:new Map(), dirty:new Set(), bm:new Map(), live:new Set(), pool:{}, proj:new Map(), outp:{}, night:0, shake:0, pv:{ x:0, y:4, z:9 }, fov:opt.fov, terrR:0, ring:null, core:null, falls:[], seen:new Set() };
  applyGfx(); resize(); window.addEventListener('resize', resize); }
function applyGfx() { if (!R3) return; const d = window.devicePixelRatio || 1; DPR = opt.gfx === 'alta' ? Math.min(d, 2) : opt.gfx === 'media' ? Math.min(d, 1.5) : Math.min(d, 1); R3.r.setPixelRatio(DPR); R3.sun.castShadow = opt.gfx !== 'bassa'; resize(); }
function resize() { W = innerWidth; H = innerHeight; if (R3) { R3.r.setSize(W, H, false); R3.cam.aspect = W / H; R3.cam.updateProjectionMatrix(); } const d = Math.min(window.devicePixelRatio || 1, 2); ov.width = W * d; ov.height = H * d; ox.setTransform(d, 0, 0, d, 0, 0); }
function resetScene() { if (!R3) return; for (const [k] of R3.chunks) dropChunk(k); for (const [, g] of R3.bm) R3.scene.remove(g); R3.bm.clear(); for (const e of [...R3.live]) dropRig(e); for (const [, m] of R3.proj) R3.scene.remove(m); R3.proj.clear();
  for (const k in R3.outp) { R3.scene.remove(R3.outp[k]); delete R3.outp[k]; } if (R3.core) R3.scene.remove(R3.core); R3.core = mkCore(); R3.scene.add(R3.core); R3.terrR = 0; R3.pv = { x:P.x, y:P.y + 1.6, z:P.z }; }

/* ---------- terreno ---------- */
const CC = { sand:[.96, .87, .56], grass:[.46, .8, .3], grass2:[.36, .71, .23], dry:[.75, .81, .36], rock:[.64, .66, .69], snow:[.96, .97, 1], dirt:[.78, .6, .4], inf:[.47, .37, .52], lib:[.56, .78, .4] };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function gcol(x, z, h, dyn) { let c; const v = vnoise(x / 7, z / 7, SEED + 40);
  if (h < WL + .8) c = mix3(CC.sand, CC.grass, smooth((h - WL - .35) / .45));
  else { c = mix3(CC.grass, CC.grass2, v); const m = fbm(x / 120, z / 120, SEED + 60); c = mix3(c, CC.dry, smooth((m - .56) * 4)); if (h > 12) c = mix3(c, CC.rock, smooth((h - 12) / 5)); if (h > 23) c = mix3(c, CC.snow, smooth((h - 23) / 3)); }
  const d = Math.hypot(x, z); if (d < 14) c = mix3(c, CC.dirt, .55 * (1 - smooth((d - 6) / 8)));
  if (dyn) for (const o of OUT) { const q = Math.hypot(x - o.x, z - o.z); if (q < 28) c = mix3(c, outSt(o).st === 'inf' ? CC.inf : CC.lib, .75 * (1 - smooth((q - 12) / 16))); }
  return c; }
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0), COL = new THREE.Color();
function buildChunk(cx, cz) { const seg = opt.gfx === 'alta' ? 16 : opt.gfx === 'media' ? 12 : 8, g = new THREE.PlaneGeometry(CH, CH, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), ox0 = (cx + .5) * CH, oz0 = (cz + .5) * CH;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox0, z = p.getZ(i) + oz0, h = hgt(x, z); p.setY(i, h); const c = gcol(x, z, h, true); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const grp = new THREE.Group(), ground = new THREE.Mesh(g, R3.tmat); ground.position.set(ox0, 0, oz0); ground.receiveShadow = true; grp.add(ground);
  const items = chunkData(cx, cz), cnt = { trunk:0, crown:0, cone:0, rock:0, bush:0 };
  for (const n of items) { if (n.t === 'albero') { cnt.trunk++; cnt.crown++; } else if (n.t === 'pino') { cnt.trunk++; cnt.cone++; } else if (n.t === 'roccia') cnt.rock++; else if (n.t === 'cespo') cnt.bush++; }
  const sh = opt.gfx === 'alta', ims = {}, mk = (k, geo, m) => { if (!cnt[k]) return; const im = new THREE.InstancedMesh(geo, m, cnt[k]); im.frustumCulled = false; im.castShadow = sh; im.receiveShadow = false; im.userData.n = 0; ims[k] = im; grp.add(im); };
  mk('trunk', GEO.trunk, mat(0x9b6b3c)); mk('crown', GEO.crown, mat(0xffffff, { flatShading:true })); mk('cone', GEO.cone, mat(0xffffff, { flatShading:true })); mk('rock', GEO.rock, mat(0xb4bcc6, { flatShading:true })); mk('bush', GEO.bush, mat(0x5cc44a, { flatShading:true }));
  const put = (k, n, sy, c) => { const im = ims[k], i = im.userData.n++; Q.setFromAxisAngle(UPV, hash(n.x | 0, n.z | 0, 7) * TAU); V1.set(n.x, n.y - .1, n.z); V2.set(n.s, n.s * (sy || 1), n.s); M4.compose(V1, Q, V2); im.setMatrixAt(i, n.cut ? ZERO : M4); if (c != null) im.setColorAt(i, COL.setHex(c)); (n.ref || (n.ref = [])).push([im, i]); };
  for (const n of items) { n.ref = null; const hv = hash(n.x | 0, n.z | 0, 3);
    if (n.t === 'albero') { put('trunk', n); put('crown', n, 1, [0x46b94c, 0x5ccf4f, 0x3fae5a, 0x7ad65a][Math.floor(hv * 4)]); }
    else if (n.t === 'pino') { put('trunk', n, .9); put('cone', n, 1, [0x2e9a5b, 0x36a865, 0x2b8a50][Math.floor(hv * 3)]); }
    else if (n.t === 'roccia') put('rock', n); else if (n.t === 'cespo') put('bush', n, .8);
    else if (n.t === 'cassa' && !n.cut) { const c = mkCrate(n); grp.add(c); n.ref = [[null, 0, c]]; } }
  for (const k in ims) { ims[k].instanceMatrix.needsUpdate = true; if (ims[k].instanceColor) ims[k].instanceColor.needsUpdate = true; }
  R3.scene.add(grp); return grp; }
function mkCrate(n) { const g = new THREE.Group(); const m = modelsReady && MODELS.chest ? prop3('chest', 0, 0, 0, hash(n.x | 0, n.z | 0, 2) * TAU, 1.3) : null;
  if (m) { R3.scene.remove(m); g.add(m); } else { const b = new THREE.Mesh(GEO.box, mat(0xb7793f)); b.scale.set(1.1, .8, .8); b.position.y = .4; b.castShadow = true; g.add(b); const s = new THREE.Mesh(GEO.box, mat(0xffc53d)); s.scale.set(1.14, .16, .84); s.position.y = .55; g.add(s); }
  const gem = new THREE.Mesh(GEO.ico, new THREE.MeshBasicMaterial({ color:0xffd34d })); gem.scale.setScalar(.3); gem.position.y = 2; gem.userData.spin = 1; g.add(gem); g.position.set(n.x, n.y, n.z); return g; }
function dropChunk(k) { const g = R3.chunks.get(k); if (!g) return; R3.scene.remove(g); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh && o.geometry !== GEO.box && o.geometry !== GEO.ico && o.parent === g && o.material === R3.tmat) o.geometry.dispose(); }); R3.chunks.delete(k); }
function dirtyNear(x, z, r) { for (let cx = Math.floor((x - r) / CH); cx <= Math.floor((x + r) / CH); cx++) for (let cz = Math.floor((z - r) / CH); cz <= Math.floor((z + r) / CH); cz++) R3.dirty.add(cx + ',' + cz); }
function updChunks() { const vr = opt.view, pcx = Math.floor(P.x / CH), pcz = Math.floor(P.z / CH), need = [];
  for (const [k] of R3.chunks) { const [cx, cz] = k.split(',').map(Number); if ((cx - pcx) ** 2 + (cz - pcz) ** 2 > (vr + 1.6) ** 2) dropChunk(k); }
  for (let dx = -vr; dx <= vr; dx++) for (let dz = -vr; dz <= vr; dz++) { const d2 = dx * dx + dz * dz; if (d2 > (vr + .5) ** 2) continue; const k = (pcx + dx) + ',' + (pcz + dz); if (!R3.chunks.has(k) || R3.dirty.has(k)) need.push([d2, pcx + dx, pcz + dz, k]); }
  need.sort((a, b) => a[0] - b[0]); const lim = R3.chunks.size < 4 ? 9 : opt.gfx === 'bassa' ? 1 : 2;
  for (let i = 0; i < need.length && i < lim; i++) { const [, cx, cz, k] = need[i]; if (R3.chunks.has(k)) dropChunk(k); R3.dirty.delete(k); R3.chunks.set(k, buildChunk(cx, cz)); } }
function natEvents() { while (NATG.length) { const n = NATG.shift(); if (n.ref) for (const [im, i, obj] of n.ref) { if (obj) { obj.visible = false; continue; } im.setMatrixAt(i, ZERO); im.instanceMatrix.needsUpdate = true; }
    if (n.t === 'albero' || n.t === 'pino') { const g = new THREE.Group(), t = new THREE.Mesh(GEO.trunk, mat(0x9b6b3c)), c = new THREE.Mesh(n.t === 'pino' ? GEO.cone : GEO.crown, mat(n.t === 'pino' ? 0x2e9a5b : 0x4cbf4c, { flatShading:true })); g.add(t, c); g.scale.setScalar(n.s); g.position.set(n.x, n.y, n.z); g.rotation.y = Math.atan2(n.x - P.x, n.z - P.z); g.rotation.order = 'YXZ'; R3.scene.add(g); R3.falls.push({ g, t:0 }); }
    else if (n.t === 'roccia') burst(n.x, n.y + .8, n.z, 0xb4bcc6, 16, 4); } }

/* ---------- modelli 3D (Quaternius, CC0) ---------- */
const MODELS = {}, MDEF = { lis:'Characters_Lis_SingleWeapon', matt:'Characters_Matt_SingleWeapon', sam:'Characters_Sam', shaun:'Characters_Shaun', zb:'Zombie_Basic', zc:'Zombie_Chubby', za:'Zombie_Arm', zr:'Zombie_Ribcage', dog:'Characters_GermanShepherd', chest:'Chest', barrel:'Barrel', barrier:'TrafficBarrier_1', cont:'Container_Red', tower:'WaterTower', cone:'TrafficCone_1', trash:'TrashBag_1' };
let modelsReady = false, modelsLeft = Object.keys(MDEF).length;
function loadModels() { if (!R3 || !THREE.GLTFLoader || !THREE.SkeletonUtils) { $('tLoad').textContent = ''; return; } const L = new THREE.GLTFLoader(), tot = modelsLeft;
  const done = () => { modelsLeft--; $('tLoad').textContent = modelsLeft > 0 ? 'Carico i personaggi… ' + Math.round((1 - modelsLeft / tot) * 100) + '%' : ''; if (modelsLeft > 0 || !MODELS.lis) return; modelsReady = true; for (const e of [...R3.live]) dropRig(e); R3.pool = {}; for (const k of [...R3.chunks.keys()]) R3.dirty.add(k); for (const k in R3.outp) { R3.scene.remove(R3.outp[k]); delete R3.outp[k]; } };
  for (const k in MDEF) L.load('assets/' + MDEF[k] + '.json', g => { const b = new THREE.Box3().setFromObject(g.scene); g.h = b.max.y - b.min.y; g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } }); MODELS[k] = g; done(); }, undefined, done); }
function mkModel(key, h) { const m = modelsReady && MODELS[key]; if (!m) return null; const inner = THREE.SkeletonUtils.clone(m.scene), g = new THREE.Group(); inner.rotation.y = Math.PI / 2; inner.scale.setScalar(h / m.h); g.add(inner); g.rotation.order = 'YXZ';
  const mixer = new THREE.AnimationMixer(inner), acts = {}; for (const c of m.animations) acts[c.name] = mixer.clipAction(c); g.userData = { mixer, acts, cur:null, gltf:1, inner, n:-1 }; return g; }
function anim(g, name, once, speed, force) { const u = g.userData, a = u.acts[name]; if (!a) return; a.timeScale = speed || 1; if (u.cur === name && !force) return; if (u.cur && u.acts[u.cur] && u.cur !== name) u.acts[u.cur].fadeOut(.16); a.reset(); if (u.cur !== name) a.fadeIn(.16); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = !!once; a.play(); u.cur = name; }
const PH = { chest:.8, barrel:1.1, barrier:1, cont:2.6, tower:10, cone:.6, trash:.65 };
function prop3(key, x, y, z, rot, k) { const m = MODELS[key]; if (!m) return null; const g = m.scene.clone(); g.scale.setScalar(PH[key] / m.h * (k || 1)); g.position.set(x, y, z); g.rotation.y = rot || 0; return g; }
const BLOBC = { lis:0xff7aa8, matt:0x4fb3ff, sam:0xffc53d, shaun:0xa77bff, dog:0xc98a4b, zb:0x7fbf5a, zc:0x5f9f45, za:0x9fd35a, zr:0x6fb08a };
function mkBlob(key, h) { const g = new THREE.Group(), inner = new THREE.Group(), c = BLOBC[key] || 0x888888, body = new THREE.Mesh(GEO.cyl, mat(c)); body.scale.set(h * .34, h * .55, h * .3); body.position.y = h * .42; body.castShadow = true;
  const head = new THREE.Mesh(GEO.sph, mat(key[0] === 'z' ? 0x9fd38a : 0xffd9b0)); head.scale.setScalar(h * .3); head.position.y = h * .84; head.castShadow = true; const eye = new THREE.Mesh(GEO.box, mat(key[0] === 'z' ? 0xff3030 : 0x222222)); eye.scale.set(.06, h * .05, h * .2); eye.position.set(h * .14, h * .87, 0);
  inner.add(body, head, eye); g.add(inner); g.rotation.order = 'YXZ'; g.userData = { blob:1, inner, n:-1, ph:rnd() * 6 }; return g; }
function rigOf(e, key, h) { if (e._g) return e._g; const pk = key + '|' + h.toFixed(2); let g = (R3.pool[pk] || []).pop(); if (!g) { g = mkModel(key, h) || mkBlob(key, h); g.userData.pk = pk; } else if (g.userData.mixer) { g.userData.mixer.stopAllAction(); g.userData.cur = null; }
  g.userData.n = -1; g.visible = true; g.position.set(e.x, e.y, e.z); g.rotation.set(0, -e.a, 0); R3.scene.add(g); e._g = g; R3.live.add(e); return g; }
function dropRig(e) { const g = e._g; if (!g) return; R3.scene.remove(g); (R3.pool[g.userData.pk] || (R3.pool[g.userData.pk] = [])).push(g); e._g = null; R3.live.delete(e); }
/* posa e animazione di un personaggio: st = { dead, atk, atkN, gun, air, roll, spd, slash } */
function pose(e, g, st, dt) { const u = g.userData; g.position.set(e.x, e.y, e.z); const dr = angD(g.rotation.y, -(st.face != null ? st.face : e.a)); g.rotation.y += dr * Math.min(1, 16 * dt); g.rotation.z = 0; u.inner.position.y = 0;
  if (st.roll != null) { u.inner.position.y = -.8; g.position.y += .8; g.rotation.z = -TAU * st.roll; }
  if (u.blob) { u.ph += dt * (2 + st.spd * 2.2); const b = st.dead ? 0 : Math.abs(Math.sin(u.ph)) * Math.min(.2, st.spd * .05); u.inner.position.y += b; u.inner.rotation.z = st.dead ? Math.min(1.5, (u.inner.rotation.z || 0) + dt * 4) : st.atk > 0 ? -.4 : -Math.min(.25, st.spd * .03); if (!st.dead) u.inner.rotation.z = st.atk > 0 ? -.45 : -Math.min(.25, st.spd * .03); return; }
  const dog = !!u.acts.Attack, z = !!u.acts.Run_Arms;
  if (st.dead) anim(g, 'Death', true);
  else if (st.atk > 0 && st.atkN !== u.n) { u.n = st.atkN; anim(g, dog ? 'Attack' : z ? 'Punch' : st.gun ? (st.spd > .5 ? 'Run_Gun' : 'Idle_Gun') : st.slash || 'Slash', !st.gun, dog ? 1.4 : 1.5, true); }
  else if (st.atk > 0 && !st.gun && !z && !dog) {}
  else if (st.atk > 0 && (z || dog)) {}
  else if (st.roll != null) anim(g, 'Duck', false, 1.6);
  else if (st.air) anim(g, 'Jump_Idle');
  else if (st.spd > (dog ? 5 : 4.6)) anim(g, st.gun ? 'Run_Gun' : 'Run', false, clamp(st.spd / (dog ? 7 : 6.2), .7, 1.5));
  else if (st.spd > .35) anim(g, st.gun ? 'Walk_Gun' : 'Walk', false, clamp(st.spd / (z ? 1.7 : dog ? 3 : 2.3), .5, 1.9));
  else anim(g, st.gun ? 'Idle_Gun' : 'Idle');
  u.mixer.update(dt); }

/* ---------- costruzioni ---------- */
function part(g, geo, m, sx, sy, sz, x, y, z, ry) { const o = new THREE.Mesh(geo, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); if (ry) o.rotation.y = ry; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; }
function bMesh(b) { const g = new THREE.Group(), lv = b.lvl, trim = lv === 3 ? mat(0xffc53d) : lv === 2 ? mat(0xe3e8f0) : null, box = GEO.box, wood = mat(0xb7793f), wood2 = mat(0x8a5a2b), stone = mat(0xa4adb8), dark = mat(0x3b4150);
  if (b.t === 'muro') { part(g, box, wood, 2.9, 1.8, 2.9, 0, .9, 0); for (const [x, z] of [[-.75, -.75], [.75, -.75], [-.75, .75], [.75, .75]]) part(g, GEO.cone8, mat(0xd9a066), 1.1, 1, 1.1, x, 2.3, z); part(g, box, wood2, 2.95, .18, 2.95, 0, .5, 0); if (trim) part(g, box, trim, 3, .22, 3, 0, 1.4, 0); }
  else if (b.t === 'pietra') { part(g, box, stone, 2.95, 2.5, 2.95, 0, 1.25, 0); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(g, box, mat(0xc1c8d2), .85, .65, .85, x, 2.8, z); part(g, box, mat(0x8a939e), 3, .2, 3, 0, .9, 0); if (trim) part(g, box, trim, 3.02, .22, 3.02, 0, 2.05, 0); }
  else if (b.t === 'cancello') { const ry = Math.abs(b.x) > Math.abs(b.z) ? Math.PI / 2 : 0, h = new THREE.Group(); h.rotation.y = ry; g.add(h); part(h, box, wood2, .55, 3, .55, -1.2, 1.5, 0); part(h, box, wood2, .55, 3, .55, 1.2, 1.5, 0); for (const y of [.55, 1.45, 2.35]) part(h, box, wood, 1.9, .24, .2, 0, y, 0); for (const x of [-.6, 0, .6]) part(h, box, wood, .18, 2.4, .16, x, 1.45, 0); if (trim) part(h, box, trim, 2.9, .25, .3, 0, 2.95, 0); }
  else if (b.t === 'punte') { part(g, box, mat(0x6b4a2b), 2.8, .14, 2.8, 0, .07, 0); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) part(g, GEO.cone8, trim || mat(0xd5dbe3), .32, .75, .32, i * .9, .5, j * .9); }
  else if (b.t === 'balestra') { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(g, box, wood2, .28, 3.5, .28, x, 1.75, z); part(g, box, wood, 2.7, .3, 2.7, 0, 3.55, 0); part(g, box, wood2, 2.7, .5, .15, 0, 3.95, 1.3); part(g, box, wood2, 2.7, .5, .15, 0, 3.95, -1.3); if (trim) part(g, box, trim, 2.8, .14, 2.8, 0, 3.35, 0);
    const hd = new THREE.Group(); hd.position.y = 3.95; part(hd, box, wood2, .25, .25, 1.4, .3, 0, 0, Math.PI / 2); part(hd, box, wood, .15, .15, 1.9, .7, .05, 0); part(hd, box, mat(0xf3e2b6), .9, .08, .08, .75, .08, 0); g.add(hd); g.userData.head = hd; }
  else if (b.t === 'mitra') { part(g, GEO.cyl, stone, 2.5, 1.6, 2.5, 0, .8, 0); if (trim) part(g, GEO.cyl, trim, 2.6, .2, 2.6, 0, 1.5, 0); const hd = new THREE.Group(); hd.position.y = 1.9; part(hd, box, dark, .9, .55, .7, 0, 0, 0); for (const z of [-.15, .15]) { const br = part(hd, GEO.cyl, mat(0x22262f), .16, 1.3, .16, .95, .05, z); br.rotation.z = Math.PI / 2; } part(hd, box, mat(0x4cd27a), .3, .3, .9, -.35, .3, 0); g.add(hd); g.userData.head = hd; }
  else if (b.t === 'cannone') { part(g, GEO.cyl, stone, 2.7, 1.2, 2.7, 0, .6, 0); if (trim) part(g, GEO.cyl, trim, 2.8, .2, 2.8, 0, 1.15, 0); const hd = new THREE.Group(); hd.position.y = 1.5; part(hd, GEO.sph, dark, 1.1, 1.1, 1.1, 0, 0, 0); const br = part(hd, GEO.cyl, mat(0x2a2e38), .62, 2.3, .62, .9, .3, 0); br.rotation.z = Math.PI / 2 - .25; g.add(hd); g.userData.head = hd; }
  else if (b.t === 'caserma') { part(g, box, mat(0xf3e2b6), 2.8, 1.9, 2.8, 0, .95, 0); const rf = part(g, GEO.cone4, mat(0xe84d4d), 2.9, 1.5, 2.9, 0, 2.65, 0, Math.PI / 4); rf.castShadow = true; part(g, box, wood2, .8, 1.25, .1, 0, .62, 1.42); part(g, GEO.cyl, wood2, .08, 2, .08, 1.2, 3.3, 1.2); part(g, box, mat(0x4fb3ff), .7, .45, .05, 1.55, 4, 1.2); if (trim) part(g, box, trim, 2.9, .2, 2.9, 0, 1.9, 0); }
  g.position.set(b.x, b.y, b.z); return g; }
function mkCore() { const g = new THREE.Group(); part(g, GEO.cyl, mat(0xd6cdbb), 8.6, .45, 8.6, 0, .1, 0); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; part(g, GEO.ico, mat(0x9aa3ad, { flatShading:true }), .55, .45, .55, Math.cos(a) * 2.1, .55, Math.sin(a) * 2.1); }
  for (let i = 0; i < 4; i++) { const l = part(g, GEO.cyl, mat(0x8a5a2b), .32, 3, .32, 0, .9, 0); l.rotation.z = 1.1; l.rotation.y = i * Math.PI / 4; l.position.y = .8; }
  const fl = new THREE.Group(); for (const [s, c, y] of [[2.2, 0xff6a2b, 1.6], [1.5, 0xffa53d, 1.9], [.9, 0xffe066, 2.1]]) { const f = new THREE.Mesh(GEO.cone8, new THREE.MeshBasicMaterial({ color:c })); f.scale.set(s, s * 1.7, s); f.position.y = y; fl.add(f); } g.add(fl); g.userData.flame = fl;
  part(g, GEO.cyl, mat(0x6b4a2b), .16, 7, .16, 3.6, 3.5, -3.6); const flag = part(g, GEO.box, mat(0xffc53d), 1.8, 1.1, .06, 4.5, 6.3, -3.6); g.userData.flag = flag; g.position.set(0, 3, 0); return g; }
function outpostMesh(o) { const g = new THREE.Group(), st = outSt(o), R = mulberry(o.id * 31 + SEED), y = o.h; const pr = (k, x, z, rot, s, fb, fc) => { const m = modelsReady && prop3(k, x, y, z, rot, s); if (m) { g.add(m); return; } const b = new THREE.Mesh(GEO.box, mat(fc)); b.scale.set(fb[0], fb[1], fb[2]); b.position.set(x, y + fb[1] / 2, z); b.rotation.y = rot; b.castShadow = true; g.add(b); };
  for (let i = 0; i < 3; i++) { const a = R() * TAU, r = 9 + R() * 6; pr('cont', o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, a, 1, [5.5, 2.6, 2.4], 0xd84a3a); }
  for (let i = 0; i < 6; i++) { const a = R() * TAU, r = 4 + R() * 12; pr(R() < .5 ? 'barrel' : 'trash', o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, a, 1, [.8, 1.1, .8], 0x3c6e9e); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + R(), r = 17 + R() * 3; pr('barrier', o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, -a, 1, [2, 1, .4], 0xf2f2f2); }
  if (st.lvl >= 3) pr('tower', o.x + 11, o.z - 9, 0, 1, [3, 10, 3], 0x8a939e);
  part(g, GEO.cyl, mat(0x4a3a2a), .14, 6, .14, o.x - 3, y + 3, o.z + 3); part(g, GEO.box, mat(st.st === 'inf' ? 0x8b1e3f : 0x4cd27a), 1.7, 1, .06, o.x - 2.1, y + 5.4, o.z + 3);
  if (st.st === 'inf') { const n = new THREE.Group(); const blob = new THREE.Mesh(GEO.ico, new THREE.MeshLambertMaterial({ color:0x8a3bd1, emissive:0x3a0d5a, flatShading:true })); blob.scale.set(1.6, 1.3, 1.6); blob.position.y = 1.2; blob.castShadow = true; n.add(blob);
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(GEO.cone8, mat(0x4d1a6e)); const a = i / 7 * TAU; s.scale.set(.35, 1.3, .35); s.position.set(Math.cos(a) * 1.3, 1.4, Math.sin(a) * 1.3); s.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); n.add(s); }
    n.position.set(o.x, y, o.z); g.add(n); g.userData.nest = n; }
  g.userData.st = st.st + st.lvl; return g; }

/* ---------- disegno di ogni fotogramma ---------- */
function draw3(dt) { if (!R3) return; const r = R3, vr = opt.view, far = (vr + 1) * CH + 40;
  if (mode !== 'title' && S) { updChunks(); natEvents(); }
  const nt = !S ? 0 : S.phase === 'ondata' ? 1 : S.phase === 'fine' ? 1 : S.timer < 25 ? (25 - S.timer) / 25 * .75 : 0; r.night += (nt - r.night) * Math.min(1, dt * .8); const n = r.night;
  const top = new THREE.Color(0x3d9bff).lerp(new THREE.Color(0x101638), n), bot = new THREE.Color(0xbfe6ff).lerp(new THREE.Color(0x3a3f78), n); r.sky.material.uniforms.top.value.copy(top); r.sky.material.uniforms.bot.value.copy(bot);
  r.scene.fog.color.copy(bot); r.scene.fog.far = vr * CH * .97; r.scene.fog.near = r.scene.fog.far * .3; r.hemi.intensity = .72 - .36 * n; r.hemi.color.setHex(0xeaf6ff).lerp(new THREE.Color(0x8fa0ff), n); r.sun.intensity = .8 - .58 * n; r.sun.color.setHex(0xfff1d2).lerp(new THREE.Color(0x9fb0ff), n);
  r.fire.intensity = (n * 1.5) * (S ? clamp(S.core.hp / S.core.max, .2, 1) : 1) * (.9 + Math.sin(performance.now() / 90) * .08); r.torch.intensity = n * .9; r.torch.position.set(P.x, P.y + 2.4, P.z);
  /* telecamera in terza persona che segue morbida */
  const back = opt.cam * (aim ? .55 : 1), cp = Math.cos(P.p), sp = Math.sin(P.p), fx = Math.cos(P.a), fz = Math.sin(P.a), sh = aim ? .75 : .55;
  const tx = P.x - fz * sh, ty = P.y + 1.62, tz = P.z + fx * sh, k1 = 1 - Math.exp(-16 * dt), k2 = 1 - Math.exp(-9 * dt);
  r.pv.x += (tx - r.pv.x) * k1; r.pv.z += (tz - r.pv.z) * k1; r.pv.y += (ty - r.pv.y) * k2;
  const dx = fx * cp, dy = sp, dz = fz * cp; let cx = r.pv.x - dx * back, cy = r.pv.y - dy * back, cz = r.pv.z - dz * back; const gy = hgt(cx, cz) + .45; if (cy < gy) cy = gy;
  if (r.shake > 0) { r.shake -= dt; const s = r.shake * .5; cx += (rnd() - .5) * s; cy += (rnd() - .5) * s; cz += (rnd() - .5) * s; }
  r.cam.position.set(cx, cy, cz); r.cam.lookAt(r.pv.x + dx * 20, r.pv.y + dy * 20, r.pv.z + dz * 20); Object.assign(CAM, { x:cx, y:cy, z:cz, dx, dy, dz });
  const fov = opt.fov + (P.run ? 7 : 0) - (aim ? 16 : 0); r.fov += (fov - r.fov) * Math.min(1, dt * 7); if (Math.abs(r.cam.fov - r.fov) > .01 || r.cam.far !== far) { r.cam.fov = r.fov; r.cam.far = far; r.cam.updateProjectionMatrix(); }
  r.sky.position.copy(r.cam.position); r.sky.scale.setScalar(far * .92); r.water.position.set(P.x, WL, P.z); r.water.scale.set(far * 2.4, far * 2.4, 1);
  r.sun.position.set(P.x + 35, P.y + 70, P.z + 22); r.sun.target.position.set(P.x, P.y, P.z);
  if (S && mode !== 'title') drawWorld(dt);
  r.r.render(r.scene, r.cam); }
function drawWorld(dt) { const r = R3, seen = r.seen, lim2 = (opt.view * CH) ** 2; seen.clear(); const hero = HEROES[S.hero];
  /* falò */
  if (r.core) { const f = r.core.userData.flame, k = clamp(S.core.hp / S.core.max, .15, 1), t = performance.now() / 1000; f.scale.set(k * (1 + Math.sin(t * 9) * .06), k * (1 + Math.sin(t * 7.3) * .1), k * (1 + Math.cos(t * 8) * .06)); f.rotation.y += dt * 1.5; r.core.userData.flag.rotation.y = Math.sin(t * 2) * .25; r.core.position.y = 3 + (CORE.hitT > 0 ? (rnd() - .5) * .12 : 0); }
  /* costruzioni */
  for (const b of BGONE.splice(0)) { const g = r.bm.get(b); if (g) { r.scene.remove(g); r.bm.delete(b); } }
  for (const b of BLIST) { let g = r.bm.get(b); if (b.dirty || !g) { if (g) r.scene.remove(g); g = bMesh(b); r.scene.add(g); r.bm.set(b, g); b.dirty = false; } const hd = g.userData.head; if (hd) hd.rotation.y = -b.ha; g.position.y = b.y + (b.hitT > 0 ? (rnd() - .5) * .1 : 0); }
  if (r.terrR !== terr()) { r.terrR = terr(); if (r.ring) r.scene.remove(r.ring); const pts = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU, x = Math.cos(a) * r.terrR, z = Math.sin(a) * r.terrR; pts.push(new THREE.Vector3(x, hgt(x, z) + .2, z)); } r.ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color:0xffe066, transparent:true, opacity:.5 })); r.scene.add(r.ring); }
  r.ring.material.opacity = build.on ? .95 : .35;
  if (build.on && P.dead <= 0) { buildSpot(); const x = build.i * G, z = build.j * G, bh = build.sel === 'punte' ? .4 : build.sel === 'balestra' ? 4.2 : 2.6; r.ghost.visible = true; r.ghost.scale.y = bh; r.ghost.position.set(x, hgt(x, z) + bh / 2, z); r.ghost.material.color.setHex(build.sel === 'demolisci' ? (build.ok ? 0xff5d5d : 0x888888) : build.ok ? 0x4cd27a : 0xff5d5d); } else r.ghost.visible = false;
  /* avamposti */
  for (const o of OUT) { const d2 = (o.x - P.x) ** 2 + (o.z - P.z) ** 2, st = outSt(o); let g = r.outp[o.id];
    if (d2 > (lim2 + 3000)) { if (g) { r.scene.remove(g); delete r.outp[o.id]; } continue; }
    if (!g || g.userData.st !== st.st + st.lvl) { if (g) r.scene.remove(g); g = outpostMesh(o); r.scene.add(g); r.outp[o.id] = g; }
    const ne = g.userData.nest; if (ne) { const t = performance.now() / 1000, nn = nests[o.id], hk = nn && nn.hitT > 0 ? 1.15 : 1; ne.scale.setScalar((1 + Math.sin(t * 3 + o.id) * .06) * hk); ne.visible = !(nn && nn.dead); } }
  /* personaggi */
  const show = (e, key, h, st) => { const d2 = (e.x - P.x) ** 2 + (e.z - P.z) ** 2; if (d2 > lim2) return; const g = rigOf(e, key, h); seen.add(e); pose(e, g, st, dt); g.visible = true; };
  if (P.dead <= 0 || P.dead > 3) show(P, hero.m, 1.78, { dead:P.dead > 0, atk:P.atk, atkN:P.atkN, gun:P.gun !== 'mazza' && !build.on, air:!P.ground && P.air > .15, roll:P.dash > 0 ? 1 - P.dash / .32 : null, spd:P.spd, face:P.ma, slash:build.on ? 'Punch' : null });
  for (const u of TRP) show(u, u.d.m === 'alt' ? hero.alt : u.d.m, u.t === 'cane' ? .95 : 1.74, { dead:u.dead > 0, atk:u.atk, atkN:u.atkN, gun:!!u.d.gun, spd:u.spd, slash:u.d.job ? 'Slash' : null });
  for (const m of MON) show(m, m.d.m, m.h, { dead:m.dead > 0, atk:m.atk, atkN:m.atkN, spd:m.mv, gun:false });
  for (const e of [...r.live]) if (!seen.has(e)) dropRig(e);
  for (const m of MON) if (m._g && (m.elite || m.hitT > 0)) { const s = m.hitT > 0 ? 1.08 : 1; m._g.scale.setScalar(s); } else if (m._g) m._g.scale.setScalar(1);
  /* alberi che cadono */
  for (let i = r.falls.length - 1; i >= 0; i--) { const f = r.falls[i]; f.t += dt; f.g.rotation.x = Math.min(1.5, f.t * f.t * 2.4); if (f.t > 1.1) { f.g.position.y -= dt * 3; f.g.scale.multiplyScalar(1 - dt * 2); } if (f.t > 1.6) { r.scene.remove(f.g); r.falls.splice(i, 1); burst(f.g.position.x, f.g.position.y + .5, f.g.position.z, 0x5ccf4f, 8, 3); } }
  /* proiettili */
  const used = new Set(); for (const p of PROJ) { let m = r.proj.get(p); if (!m) { m = p.k === 'freccia' ? new THREE.Mesh(GEO.box, mat(0x6b4a2b)) : new THREE.Mesh(GEO.sph, p.k === 'palla' ? mat(0x22262f) : new THREE.MeshBasicMaterial({ color:0x8bdc3a })); if (p.k === 'freccia') m.scale.set(.07, .07, .9); else m.scale.setScalar(p.k === 'palla' ? .55 : .4); r.scene.add(m); r.proj.set(p, m); }
    m.position.set(p.x, p.y, p.z); if (p.k === 'freccia') m.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); used.add(p); }
  for (const [p, m] of r.proj) if (!used.has(p)) { r.scene.remove(m); r.proj.delete(p); }
  /* scintille e scie degli spari */
  const pm = r.pm; pm.count = PARTS.length; for (let i = 0; i < PARTS.length; i++) { const p = PARTS[i], s = Math.max(.2, p.life * 1.6); V1.set(p.x, p.y, p.z); V2.set(s, s, s); M4.compose(V1, Q.identity(), V2); pm.setMatrixAt(i, M4); pm.setColorAt(i, COL.setHex(p.c)); } pm.instanceMatrix.needsUpdate = true; if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
  const pa = r.tl.geometry.attributes.position, ca = r.tl.geometry.attributes.color; let n = 0; for (const t of TRACE) { pa.setXYZ(n, t.x1, t.y1, t.z1); pa.setXYZ(n + 1, t.x2, t.y2, t.z2); COL.setHex(t.c); ca.setXYZ(n, COL.r, COL.g, COL.b); ca.setXYZ(n + 1, COL.r, COL.g, COL.b); n += 2; } r.tl.geometry.setDrawRange(0, n); pa.needsUpdate = true; ca.needsUpdate = true;
  for (const [, g] of r.chunks) for (const c of g.children) if (c.isGroup) { const gem = c.children[c.children.length - 1]; if (gem && gem.userData.spin) { gem.rotation.y += dt * 2; gem.position.y = 2 + Math.sin(performance.now() / 300) * .15; } } }
