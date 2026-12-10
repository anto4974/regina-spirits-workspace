/* ================= PACCHETTI NUOVI (KayKit e Quaternius, CC0): personaggi animati, armi, castelli, basi, città ================= */
const KKK = new Set(['kn', 'ba', 'mg', 'ra', 'ro', 'roh', 'sm', 'sw', 'sr', 'sg']);
Object.assign(MDEF, { kn:'kk_Knight', ba:'kk_Barbarian', mg:'kk_Mage', ra:'kk_Ranger', ro:'kk_Rogue', roh:'kk_Rogue_Hooded', sm:'kk_Skeleton_Minion', sw:'kk_Skeleton_Warrior', sr:'kk_Skeleton_Rogue', sg:'kk_Skeleton_Mage',
  an_General:'an_General', an_MovementBasic:'an_MovementBasic', an_MovementAdvanced:'an_MovementAdvanced', an_CombatMelee:'an_CombatMelee', an_CombatRanged:'an_CombatRanged' });
const KW = ['w_sword_1handed', 'w_sword_2handed', 'w_axe_1handed', 'w_axe_2handed', 'w_dagger', 'w_bow_withString', 'w_crossbow_2handed', 'w_crossbow_1handed', 'w_staff', 'w_wand', 'w_shield_round', 'w_shield_square', 'w_shield_spikes', 'w_shield_badge_color', 'w_Skeleton_Blade', 'w_Skeleton_Axe', 'w_Skeleton_Staff', 'w_Skeleton_Crossbow', 'w_Skeleton_Shield_Small_A'];
for (const w of KW) MDEF[w] = w;
modelsLeft = Object.keys(MDEF).length;
const KCLIPS = {}, MAZZA_SPD = () => clamp(.48 / curM().g.cd, .7, 1.8);
function kkClips() { if (Object.keys(KCLIPS).length) return KCLIPS; for (const k in MODELS) if (k.startsWith('an_')) for (const c of MODELS[k].animations) KCLIPS[c.name] = c; return KCLIPS; }
/* armi KayKit per ogni tipo di arma del gioco (le altre restano a blocchi, girate per la mano KayKit) */
const KWV = { knife:'w_dagger', sword:'w_sword_1handed', katana:'w_sword_2handed', axe:'w_axe_1handed', hammer:'w_axe_2handed', bow:'w_bow_withString', xbow:'w_crossbow_2handed', staff:'w_staff',
  sk_blade:'w_Skeleton_Blade', sk_axe:'w_Skeleton_Axe', sk_staff:'w_Skeleton_Staff', sk_xbow:'w_Skeleton_Crossbow' };
const W2H = new Set(['katana', 'hammer', 'spear', 'saw']), WRANGED = { bow:'bow', xbow:'2h', pistol:'1h', smg:'1h', shotgun:'2h', rifle:'2h', lmg:'2h', sniper:'2h', staff:'magic', sk_xbow:'2h', sk_staff:'magic' };
function kkWeap(v) { if (!v) return null; const mn = v.startsWith('w_') ? v : KWV[v]; if (mn && MODELS[mn]) { const o = MODELS[mn].scene.clone(); o.traverse(q => { if (q.isMesh) q.castShadow = true; }); return o; }
  const w = weapMesh(v), g = new THREE.Group(); w.rotation.x = -Math.PI / 2; w.scale.setScalar(1.25); g.add(w); return g; }
function setWeapKK(g, v, sh) { const u = g.userData; if (u.wv !== v) { u.wv = v; const h = u.hand; while (h.children.length) h.remove(h.children[0]); const o = kkWeap(v); if (o) h.add(o); }
  if (u.sv !== sh && u.handL) { u.sv = sh; const h = u.handL; while (h.children.length) h.remove(h.children[0]); if (sh && MODELS[sh]) h.add(MODELS[sh].scene.clone()); } }
function mkModelKK(key, h) { const m = MODELS[key], inner = THREE.SkeletonUtils.clone(m.scene), g = new THREE.Group(); inner.rotation.y = Math.PI / 2; inner.scale.setScalar(h / m.h); g.add(inner); g.rotation.order = 'YXZ';
  inner.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(inner), acts = {}, cl = kkClips(); for (const n in cl) acts[n] = mixer.clipAction(cl[n]);
  g.userData = { mixer, acts, cur:null, gltf:1, kk:1, inner, n:-1, sn:-1, hand:inner.getObjectByName('handslotr'), handL:inner.getObjectByName('handslotl'), wv:'', sv:'' }; return g; }
/* animazioni KayKit: corsa, camminata furtiva, capriola vera, combo, arco, ricarica, lancio */
function poseKK(e, g, st, dt) { const u = g.userData, v = st.wv || '', rk = WRANGED[v];
  if (st.dead) anim(g, 'Death_A', true);
  else if (st.roll != null) { if (u.cur !== 'Dodge_Forward' || st.roll < .15 && u.rn !== st.rollN) { u.rn = st.rollN; anim(g, 'Dodge_Forward', true, 1.7, true); } }
  else if (st.atk > 0 && st.atkN !== u.n) { u.n = st.atkN; const nm = st.thr ? 'Throw' : st.stab || v === 'spear' || v === 'knife' ? 'Melee_1H_Attack_Stab' : W2H.has(v) ? ['Melee_2H_Attack_Chop', 'Melee_2H_Attack_Slice'][st.atkN % 2] : ['Melee_1H_Attack_Chop', 'Melee_1H_Attack_Slice_Diagonal', 'Melee_1H_Attack_Slice_Horizontal'][st.atkN % 3]; anim(g, nm, true, st.aspd || 1.7, true); }
  else if (st.atk > 0) {}
  else if (st.shN != null && st.shN !== u.sn && st.shoot) { u.sn = st.shN; anim(g, rk === 'bow' ? 'Ranged_Bow_Release' : rk === 'magic' ? 'Ranged_Magic_Shoot' : rk === '1h' ? 'Ranged_1H_Shoot' : 'Ranged_2H_Shoot', true, 1.6, true); u.shT = .35; }
  else if (u.shT > 0) { u.shT -= dt; }
  else if (st.rl) anim(g, rk === '1h' ? 'Ranged_1H_Reload' : 'Ranged_2H_Reload', false, 1.2);
  else if (st.work) anim(g, 'Interact', false, 1);
  else if (st.air) anim(g, 'Jump_Idle');
  else if (st.sneak) anim(g, st.spd > .3 ? 'Sneaking' : 'Crouching', false, clamp(st.spd / 2.2, .6, 1.4));
  else if (st.spd > 4.4) anim(g, st.gun ? (rk === 'bow' ? 'Running_HoldingBow' : 'Running_HoldingRifle') : 'Running_A', false, clamp(st.spd / 6, .7, 1.5));
  else if (st.spd > .35) anim(g, e.g ? 'Walking_C' : 'Walking_A', false, clamp(st.spd / 2.6, .5, 1.8));
  else anim(g, st.gun ? (rk === 'bow' ? 'Ranged_Bow_Idle' : rk === 'magic' ? 'Ranged_Magic_Spellcasting' : rk === '1h' ? 'Ranged_1H_Aiming' : 'Ranged_2H_Aiming') : 'Idle_A');
  u.mixer.update(dt); }

/* ---------- pacchetti caricati solo quando servono ---------- */
const KIT = {}, KITP = {};
const KITDG = ['dg_wall', 'dg_wall_doorway', 'dg_floor_tile_large', 'dg_torch_mounted', 'dg_barrel_large', 'dg_crates_stacked', 'dg_chest_gold', 'dg_trunk_large_A', 'dg_banner_red', 'dg_keyring_hanging', 'dg_pillar', 'dg_table_medium', 'dg_shelf_large', 'dg_rubble_large', 'dg_bed_floor'];
const KITSF = ['sf_ShortWall_DarkMetal2_Straight', 'sf_ShortWall_Simple1_Straight', 'sf_Platform_DarkPlates', 'sf_Platform_Metal', 'sf_Door_Frame_Square', 'sf_Prop_Computer', 'sf_Prop_Crate4', 'sf_Prop_Barrel_Large', 'sf_Prop_Chest', 'sf_Prop_AccessPoint', 'sf_Prop_Light_Floor', 'sf_Prop_Vent_Big', 'sf_Column_Simple', 'sf_Prop_Crate3'];
const KITMV = ['mv_Wall_UnevenBrick_Straight', 'mv_Wall_UnevenBrick_Door_Round', 'mv_Wall_UnevenBrick_Window_Thin_Round', 'mv_Corner_Exterior_Brick', 'mv_Roof_Tower_RoundTiles', 'mv_Prop_Crate', 'mv_Prop_Wagon'];
const KITCT = ['ct_Building_Small_1', 'ct_Building_Medium_2_001', 'ct_Building_Large_2'];
function loadKit(list) { if (!R3 || !THREE.GLTFLoader) return Promise.resolve(); const L = new THREE.GLTFLoader();
  return Promise.all(list.map(n => KITP[n] || (KITP[n] = new Promise(ok => L.load('assets/' + n + '.json', g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); const b = new THREE.Box3().setFromObject(g.scene); KIT[n] = { scene:g.scene, b }; ok(); }, undefined, () => ok()))))); }
const kitReady = list => list.every(n => KIT[n]);
/* un pezzo del pacchetto, adattato alle misure volute (lunghezza sempre lungo x, base a terra, centrato) */
function piece(n, sx, sy, sz) { const k = KIT[n]; if (!k) return null; const s = new THREE.Vector3(); k.b.getSize(s); const c = new THREE.Vector3(); k.b.getCenter(c); const o = k.scene.clone(), w = new THREE.Group(), inner = new THREE.Group(); inner.add(o); o.position.set(-c.x, -k.b.min.y, -c.z);
  let lx = s.x, lz = s.z; if (sx && sz == null && s.z > s.x * 1.5) { inner.rotation.y = Math.PI / 2; lx = s.z; lz = s.x; }
  const fx = sx && lx > .01 ? sx / lx : 1, fy = sy && s.y > .01 ? sy / s.y : sx && lx > .01 ? sx / lx : 1, fz = sz && lz > .01 ? sz / lz : sx && sz == null ? Math.min(fx, 1.5) : 1;
  w.add(inner); inner.scale.set(fx, fy, fz); if (inner.rotation.y) inner.scale.set(fz, fy, fx); return w; }

/* ---------- interno della missione ---------- */
function misMesh() { if (MIS.def.lv) return misMeshLv(); const g = new THREE.Group(), dg = MIS.def.th === 'dg', mil = MIS.def.th === 'mil', lab = MIS.def.th === 'lab', caps = [], WH = 2.6, cap = dg ? 0x2a2433 : mil ? 0x3a4430 : lab ? 0x1d2e2a : 0x1d2433, fl = dg ? 0x5b5266 : 0x3b4150;
  const add = (o, x, z, ry, y) => { if (!o) return null; o.position.set(x, y || 0, z); if (ry) o.rotation.y = ry; g.add(o); return o; };
  for (let r = 0; r < MIS.rows; r++) for (let c = 0; c < MIS.cols; c++) { const ch = MIS.grid[r][c], x = tx(c), z = tz(r);
    if (ch === '#') { caps.push({ x, y:WH / 2, z, sx:MT, sy:WH, sz:MT, c:cap }); continue; }
    const f = piece(dg ? 'dg_floor_tile_large' : mil ? 'sf_Platform_DarkPlates' : 'sf_Platform_Metal', MT, .2, MT); if (f) add(f, x, z, 0, -.2); else caps.push({ x, y:-.05, z, sx:MT, sy:.1, sz:MT, c:fl });
    for (const [dc, dr, ry] of [[1, 0, Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, 0], [0, -1, 0]]) if (tileAt(c + dc, r + dr) === '#') { const w = piece(dg ? 'dg_wall' : mil ? 'sf_ShortWall_Simple1_Straight' : 'sf_ShortWall_DarkMetal2_Straight', MT, WH, .5); if (w) add(w, x + dc * (MT / 2 - .25), z + dr * (MT / 2 - .25), ry); }
    if (ch === 'D') { const hz = tileAt(c - 1, r) === '#' && tileAt(c + 1, r) === '#'; const d = piece(dg ? 'dg_wall_doorway' : 'sf_Door_Frame_Square', MT, WH + .3, .6); if (d) add(d, x, z, hz ? 0 : Math.PI / 2); }
    else if (ch === 'C') add(piece(dg ? 'dg_crates_stacked' : mil ? 'sf_Prop_Crate3' : 'sf_Prop_Crate4', 2.4, 1.5, 2.4), x, z, rnd());
    else if (ch === 'B') add(piece(dg ? 'dg_barrel_large' : 'sf_Prop_Barrel_Large', 1.6, 1.6, 1.6), x, z);
    else if (ch === 'H') add(piece(dg ? 'dg_trunk_large_A' : 'sf_Prop_Chest', 1.8, 1.3, 1.4), x, z, Math.PI / 2);
    else if (ch === 'T') { const t = piece(dg ? 'dg_torch_mounted' : 'sf_Prop_Light_Floor', null, 2, null); add(t, x, z); }
    else if (ch === 'O') add(piece(dg ? 'dg_chest_gold' : 'sf_Prop_AccessPoint', 1.6, 1.3, 1.2), x, z);
    else if (ch === 'F') add(piece('sf_Prop_Computer', 2, 1.8, 1.2), x, z);
    else if (ch === 'P') { add(piece('dg_keyring_hanging', null, 1, null), x + 1.2, z); add(piece('dg_bed_floor', 2, .4, 1.2), x - .6, z + .8); }
    else if (ch === 'S') { const s = new THREE.Mesh(GEO.cyl, new THREE.MeshBasicMaterial({ color:0x4cd27a, transparent:true, opacity:.5 })); s.scale.set(2.4, .05, 2.4); s.position.set(x, .05, z); g.add(s); } }
  if (!dg) { const RR = mulberry(MIS.def.lv * 77 + 5);
    for (let r = 0; r < MIS.rows; r++) for (let c = 0; c < MIS.cols; c++) { const ch = MIS.grid[r][c]; if (ch === '#') continue; const x = tx(c), z = tz(r);
      for (const [dc, dr, ry] of [[1, 0, -Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, Math.PI], [0, -1, 0]]) if (tileAt(c + dc, r + dr) === '#' && RR() < .09) { const v = piece(RR() < .5 ? 'sf_Prop_Vent_Big' : 'sf_Prop_Computer', 1.6, 1.3, .6); if (v) add(v, x + dc * (MT / 2 - .6), z + dr * (MT / 2 - .6), ry); }
      if (ch === '.' && RR() < (mil ? .07 : .04)) { if (mil) { const k = Math.floor(RR() * 3), ox = (RR() - .5) * 2, oz = (RR() - .5) * 2; for (let i = 0; i < 3 + k; i++) caps.push({ x:x + ox + (i % 3 - 1) * .55, y:.2 + Math.floor(i / 3) * .36, z:z + oz, sx:.55, sy:.34, sz:.9, c:0xa8955c }); } else if (lab) { caps.push({ x, y:.6, z, sx:1, sy:1.2, sz:1, c:0x2a6b5a }); caps.push({ x, y:1.5, z, sx:.8, sy:.6, sz:.8, c:0x7dff9a }); } else add(piece('sf_Column_Simple', .9, 2.6, .9), x + (RR() - .5) * 2, z + (RR() - .5) * 2); }
      if (ch === 'S' || ch === 'D') for (let i = -2; i <= 2; i++) caps.push({ x:x + i * .7, y:.02, z:z + MT / 2 - .3, sx:.35, sy:.03, sz:.5, c:i % 2 ? 0x1d2433 : 0xffc53d }); }
    if (mil) for (let i = 0; i < 4; i++) { const r = 1 + Math.floor(RR() * (MIS.rows - 2)), c = 1 + Math.floor(RR() * (MIS.cols - 2)); if (MIS.grid[r][c] === '.') { caps.push({ x:tx(c), y:.02, z:tz(r), sx:2.6, sy:.03, sz:2.6, c:0x5b6b3a }); caps.push({ x:tx(c), y:.04, z:tz(r), sx:1.8, sy:.03, sz:.3, c:0xffffff }); } } }
  const cm = new THREE.Mesh(mergeBoxes(caps), R3.tmat); cm.receiveShadow = true; g.add(cm);
  if (dg) for (let i = 0; i < 8; i++) { const r = 1 + Math.floor(rnd() * (MIS.rows - 2)), c = 1 + Math.floor(rnd() * (MIS.cols - 2)); if (MIS.grid[r][c] === '.') add(piece(rnd() < .5 ? 'dg_rubble_large' : 'dg_banner_red', null, 1.2, null), tx(c) + (rnd() - .5) * 2, tz(r) + (rnd() - .5) * 2); }
  return g; }
function coneMesh(len, half) { const m = new THREE.Mesh(new THREE.CircleGeometry(len, 18, -half, half * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color:0xffe066, transparent:true, opacity:.22, depthWrite:false })); m.renderOrder = 2; return m; }
function drawMission(dt) { const r = R3; if (!r.smk) r.smk = new Map(); if (r.misDirty) { r.misDirty = false; r.gatesOpen = 0; if (r.mis) { r.scene.remove(r.mis); r.mis = null; } for (const c of r.cones.values()) r.scene.remove(c); r.cones.clear(); if (MIS) { r.mis = misMesh(); r.scene.add(r.mis); } }
  const vis = !MIS; for (const [, g] of r.chunks) g.visible = vis; r.water.visible = vis; for (const k in r.towns) r.towns[k].visible = vis; if (r.core) r.core.visible = vis; if (r.arm) r.arm.visible = vis;
  for (let i = 0; i < r.mlights.length; i++) r.mlights[i].intensity = 0; if (!MIS) { for (const c of r.cones.values()) c.visible = false; return; }
  const ls = MIS.lights.map(l => [l, (l.x - P.x) ** 2 + (l.z - P.z) ** 2]).sort((a, b) => a[1] - b[1]); for (let i = 0; i < r.mlights.length && i < ls.length; i++) { const L = r.mlights[i], l = ls[i][0]; L.position.set(l.x, 2.4, l.z); L.color.setHex(MIS.def.th === 'dg' ? 0xffa040 : MIS.def.th === 'mil' ? 0xfff0c8 : MIS.def.th === 'lab' ? 0x7dff9a : 0x8fd0ff); L.intensity = (MIS.alarm ? 1.4 + Math.sin(MIS.t * 8) * .5 : 1.6) * (.92 + Math.sin(MIS.t * 11 + i) * .08); }
  const used = new Set(); const cone = (k, x, z, a, len, half, sus) => { let c = r.cones.get(k); if (!c) { c = coneMesh(len, half); r.scene.add(c); r.cones.set(k, c); } c.visible = true; c.position.set(x, .06, z); c.rotation.y = -a; c.material.color.setHex(sus >= 1 ? 0xff3b3b : sus > .35 ? 0xff9a3c : 0xffe066); c.material.opacity = .16 + sus * .2; used.add(k); };
  for (const m of MON) if (m.g && !m.dead && (m.x - P.x) ** 2 + (m.z - P.z) ** 2 < 3600) cone(m, m.x, m.z, m.a, m.d.eye * (MIS.def.eyeK || 1) * (MIS.alarm ? 1.4 : 1), m.d.cone, m.g.sus);
  const t = performance.now() / 1000; for (const [k, q] of r.keys || []) { k.visible = !(q && q.got); k.rotation.y = t * 2; k.position.y = Math.sin(t * 3) * .15; }
  if (r.gatesOpen) { for (const gt of r.gates || []) { gt.position.y -= dt * 2; if (gt.position.y < -3) gt.visible = false; } }
  for (const [o, c] of r.chests || []) if (c && c.open && !o.userData.op) { o.userData.op = 1; o.scale.y *= .6; }
  const sm = new Set(); for (const s of MIS.smokes || []) { let o = r.smk.get(s); if (!o) { o = new THREE.Group(); for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(GEO.sph, new THREE.MeshLambertMaterial({ color:0xd5dbe3, transparent:true, opacity:.6, depthWrite:false })); b.scale.setScalar(2.4 + Math.random() * 2); b.position.set((Math.random() - .5) * s.r * 1.4, .8 + Math.random() * 1.4, (Math.random() - .5) * s.r * 1.4); o.add(b); } o.position.set(s.x, 0, s.z); r.scene.add(o); r.smk.set(s, o); } sm.add(s); const f = Math.min(1, s.t / 1.5); o.children.forEach(b => { b.material.opacity = .6 * f; }); }
  for (const [s, o] of r.smk) if (!sm.has(s)) { r.scene.remove(o); r.smk.delete(s); }
  if (P._g) P._g.visible = !(P.invis > 0) || Math.floor(t * 12) % 3 === 0;
  for (const k in nests) { const n = nests[k]; if (n.cam && !n.dead) cone(k, n.x, n.z, n.cam.a, 10, .45, n.cam.sus); }
  for (const [k, c] of r.cones) if (!used.has(k)) { r.scene.remove(c); r.cones.delete(k); } }

/* ---------- castello e base nel mondo aperto ---------- */
function misExtMesh(m) { const g = new THREE.Group(), y = m.h, st = misAvail(m), col = st === 'ok' ? 0xa77bff : st === 'cd' ? 0x4fb3ff : 0x9aa3ad;
  if (m.def.ext === 'castello') { const w = 13, seg = 6, L = 2 * w / seg;
    for (let i = 0; i < seg; i++) for (const [sx, sz, ry] of [[1, 0, 0], [0, 1, Math.PI / 2]]) for (const s of [-1, 1]) { const px = sx ? -w + L * (i + .5) : s * w, pz = sz ? -w + L * (i + .5) : s * w, door = !sz && s === 1 && (i === 2 || i === 3);
        if (door && i === 3) continue; const n = door ? 'mv_Wall_UnevenBrick_Door_Round' : i % 2 ? 'mv_Wall_UnevenBrick_Window_Thin_Round' : 'mv_Wall_UnevenBrick_Straight', p = piece(n, door ? L * 2 : L, 6.5, 1.2);
        if (p) { p.position.set(door ? 0 : px, y, pz); p.rotation.y = ry; g.add(p); } else part(g, GEO.box, mat(0x8a7f74), door ? 0.1 : sx ? L : 1.2, 6.5, door ? .1 : sz ? L : 1.2, px, y + 3.25, pz); }
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = piece('mv_Corner_Exterior_Brick', 5, 11, 5), t = piece('mv_Roof_Tower_RoundTiles', 6.5, 5, 6.5); if (p) { p.position.set(cx * w, y, cz * w); g.add(p); } else part(g, GEO.cyl, mat(0x8a7f74), 5, 11, 5, cx * w, y + 5.5, cz * w); if (t) { t.position.set(cx * w, y + 11, cz * w); g.add(t); } else part(g, GEO.cone8, mat(0x6b3a7a), 6.5, 5, 6.5, cx * w, y + 13.5, cz * w); }
    part(g, GEO.box, mat(0x3a2f45), 20, 9, 14, 0, y + 4.5, -2); part(g, GEO.cone4, mat(0x6b3a7a), 16, 6, 12, 0, y + 12, -2, Math.PI / 4); }
  else { const b = piece('ct_Building_Medium_2_001', 18, null, 14); if (b) { b.position.y = y; g.add(b); } else { part(g, GEO.box, mat(0x6b7686), 18, 24, 14, 0, y + 12, 0); }
    for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) { part(g, GEO.box, mat(0x3b4150), .2, 2.4, .2, i * 3, y + 1.2, s * 11); part(g, GEO.box, mat(0x3b4150), .2, 2.4, .2, s * 14, y + 1.2, i * 2.6); } part(g, GEO.box, mat(0x2a2e38), 1.4, .4, 1.4, 0, y + 7, 7.3); }
  const beam = new THREE.Mesh(GEO.cyl, new THREE.MeshBasicMaterial({ color:col, transparent:true, opacity:.25, depthWrite:false })); beam.scale.set(1.2, 50, 1.2); beam.position.set(m.dx - m.x, y + 25, m.dz - m.z + 1); g.add(beam);
  g.position.set(m.x, 0, m.z); g.userData.st = st + (kitReady(m.def.ext === 'castello' ? KITMV : ['ct_Building_Medium_2_001']) ? 'k' : ''); return g; }
function drawMisExt(dt) { const r = R3, lim2 = (opt.view * CH + 80) ** 2;
  for (const m of MISS) { const d2 = (m.x - P.x) ** 2 + (m.z - P.z) ** 2; let g = r.mext[m.id]; if (MIS || d2 > lim2) { if (g) { r.scene.remove(g); delete r.mext[m.id]; } continue; }
    const kit = m.def.ext === 'castello' ? KITMV : ['ct_Building_Medium_2_001']; if (!kitReady(kit)) loadKit(kit);
    const st = misAvail(m) + (kitReady(kit) ? 'k' : ''); if (!g || g.userData.st !== st) { if (g) r.scene.remove(g); g = misExtMesh(m); r.scene.add(g); r.mext[m.id] = g; } }
  if (!MIS && TOWNS.some(t => t.city && (t.x - P.x) ** 2 + (t.z - P.z) ** 2 < (opt.view * CH + 200) ** 2) && !kitReady(KITCT) && !r.ctLoading) { r.ctLoading = true; loadKit(KITCT).then(() => { for (const t of TOWNS) if (t.city) r.tdirty.add(t.id); }); } }
