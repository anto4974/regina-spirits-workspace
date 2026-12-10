/* ================= MISSIONI STEALTH: castello dei non morti e base dei servizi segreti ================= */
/* legenda mappe: # muro · . pavimento · S ingresso/uscita · D porta · C casse · B barili · H nascondiglio · T luce · O obiettivo · P prigioniero · F documenti · K telecamera */
const MT = 4;
const MISD = [
  { n:'Castello dei Non Morti', th:'dg', ext:'castello', d:'Entra senza farti vedere, ruba il tesoro del negromante e libera il prigioniero.', req:() => true, rq:'',
    map:['##################', '#S..#.....#....H.#', '#...D.....D......#', '#...#..T..#..CC..#', '##D#####D##......#', '#......#..#..B...#', '#.CC...#..###D####', '#......D....#....#', '#..T...#..T.#.P..#', '#H.....#....D....#', '#..B...#..O.#..T.#', '##################'],
    guards:[{ t:'sk1', p:[[12, 2], [15, 2], [15, 5], [12, 5]] }, { t:'sk3', p:[[5, 1], [9, 3]] }, { t:'sk2', p:[[2, 6], [5, 9], [2, 9]] }, { t:'sk1', p:[[8, 5], [9, 9]] }, { t:'sk2', p:[[14, 8], [16, 10]] }, { t:'skm', p:[[10, 9]] }],
    need:['O'], loot:{ oro:180, ferro:15, piastre:2, polvere:4 } },
  { n:'Base segreta ARGO', th:'sf', ext:'base', d:'Scarica i documenti segreti dal computer e scappa. Attento alle telecamere: si possono distruggere.', req:s => !!(s.mis[0] && s.mis[0].done) || s.pal.lvl >= 2, rq:'Completa il castello o porta il palazzo al livello 2',
    map:['####################', '#S...#......#.....F#', '#....D......D......#', '#....#..CC..#..K...#', '###D##......####D###', '#....#..K...#......#', '#.C..D......D...C..#', '#....#..B...#......#', '#....####D###..H...#', '#H.....#...#.......#', '#..K...D.O.D....T..#', '####################'],
    guards:[{ t:'ag1', p:[[7, 1], [11, 1], [11, 7], [7, 7]] }, { t:'ag1', p:[[13, 1], [18, 3]] }, { t:'ag2', p:[[13, 5], [18, 7], [13, 7]] }, { t:'ag1', p:[[1, 5], [4, 10]] }, { t:'ag2', p:[[9, 9]] }, { t:'ag1', p:[[12, 9], [18, 10]] }],
    need:['F'], loot:{ oro:240, ferro:25, circuiti:3, piastre:2 } }
];
/* guardie: vista (gittata e mezzo angolo), arma in mano */
Object.assign(MD, {
  sk1:{ n:'Scheletro', m:'sm', hp:60, dmg:10, spd:2.2, r:.45, h:1.9, oro:8, eye:8, cone:.62, wpn:'w_Skeleton_Blade' },
  sk2:{ n:'Scheletro guerriero', m:'sw', hp:130, dmg:16, spd:2, r:.5, h:2, oro:12, eye:8, cone:.6, wpn:'w_Skeleton_Axe', sh:'w_Skeleton_Shield_Small_A' },
  sk3:{ n:'Scheletro balestriere', m:'sr', hp:55, dmg:12, spd:2.2, r:.45, h:1.9, oro:10, rng:12, bolt:1, eye:10, cone:.5, wpn:'w_Skeleton_Crossbow' },
  skm:{ n:'Negromante', m:'sg', hp:320, dmg:18, spd:1.9, r:.55, h:2.1, oro:60, rng:12, bolt:1, eye:9, cone:.7, wpn:'w_Skeleton_Staff' },
  ag1:{ n:'Agente', m:'sam', hp:80, dmg:11, spd:2.4, r:.42, h:1.8, oro:12, rng:13, bolt:1, eye:11, cone:.55, gunv:'pistol', alarm:1 },
  ag2:{ n:'Agente scelto', m:'shaun', hp:150, dmg:15, spd:2.4, r:.45, h:1.8, oro:18, rng:15, bolt:1, eye:12, cone:.5, gunv:'rifle', alarm:1 }
});
const MISS = [];
function genMissions() { MISS.length = 0; const R = mulberry(SEED * 23 + 7); let n = 0;
  while (MISS.length < MISD.length && n++ < 6000) { const i = MISS.length, a = R() * TAU, d = 230 + i * 180 + R() * 160, x = Math.cos(a) * d, z = Math.sin(a) * d, h = baseH(x, z);
    if (h < WL + 1.5 || h > 12) continue; if (MISS.some(o => Math.hypot(o.x - x, o.z - z) < 200) || RAIDS.some(o => Math.hypot(o.x - x, o.z - z) < 110) || OUT.some(o => Math.hypot(o.x - x, o.z - z) < 110) || TOWNS.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 70)) continue;
    const m = { id:i, x, z, h, def:MISD[i] }; m.dx = x; m.dz = z + 15; MISS.push(m);
    if (MISD[i].ext === 'castello') { const w = 13, th = 1.2; addStatic(x - w, z - w, x + w, z - w + th, h + 7); addStatic(x - w, z - w, x - w + th, z + w, h + 7); addStatic(x + w - th, z - w, x + w, z + w, h + 7); addStatic(x - w, z + w - th, x - 1.8, z + w, h + 7); addStatic(x + 1.8, z + w - th, x + w, z + w, h + 7); for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) addStatic(x + cx * w - 2.5, z + cz * w - 2.5, x + cx * w + 2.5, z + cz * w + 2.5, h + 12); m.dz = z + w + 1.5; }
    else { addStatic(x - 9, z - 7, x + 9, z + 7, h + 28); m.dz = z + 8.5; } } }
const misSt = id => S.mis[id] || (S.mis[id] = { done:0, back:0 });
function misAvail(m) { if (!m.def.req(S)) return 'locked'; if (S.wave < misSt(m.id).back) return 'cd'; return 'ok'; }

/* ---------- missione in corso ---------- */
let MIS = null;
const inMis = (x) => x > 4000;
function tileAt(c, r) { if (!MIS || r < 0 || r >= MIS.rows || c < 0 || c >= MIS.cols) return '#'; return MIS.grid[r][c]; }
const tc = x => Math.floor((x - MIS.x0) / MT), tr = z => Math.floor((z - MIS.z0) / MT), tx = c => MIS.x0 + c * MT + MT / 2, tz = r => MIS.z0 + r * MT + MT / 2;
function losClear(x1, z1, x2, z2, low) { const d = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(d / .5); for (let i = 1; i < n; i++) { const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n, ch = tileAt(tc(x), tr(z)); if (ch === '#') return false; if (low && (ch === 'C' || ch === 'B' || ch === 'H') && Math.hypot(x - x2, z - z2) < 3) return false; } return true; }
function bfsNext(x1, z1, x2, z2) { const sc = tc(x1), sr = tr(z1), ec = tc(x2), er = tr(z2); if (sc === ec && sr === er) return [x2, z2]; const W = MIS.cols, prev = new Map(), q = [[sc, sr]], k = (c, r) => r * W + c; prev.set(k(sc, sr), -1);
  while (q.length) { const [c, r] = q.shift(); if (c === ec && r === er) break; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr, ch = tileAt(nc, nr); if (ch === '#' || (ch === 'L' && MIS.locked) || prev.has(k(nc, nr))) continue; prev.set(k(nc, nr), k(c, r)); q.push([nc, nr]); } }
  let cur = k(ec, er); if (!prev.has(cur)) return [x2, z2]; let nx = cur; while (prev.get(cur) !== -1 && prev.get(cur) !== undefined) { nx = cur; cur = prev.get(cur); if (cur === k(sc, sr)) break; } return [tx(nx % W), tz(Math.floor(nx / W))]; }
function enterMission(m) { if (MIS) return; if (S.phase !== 'prep') return toast('Non durante un\'ondata'); const st = misAvail(m); if (st === 'locked') return toast('Bloccata: ' + m.def.rq); if (st === 'cd') return toast('Di nuovo disponibile all\'ondata ' + misSt(m.id).back); if (P.veh) leaveVeh(true);
  toast('Entro…'); loadKit(m.def.th === 'dg' ? KITDG : KITSF).then(() => startMission(m)); }
function startMission(m) { const def = m.def, x0 = 6000 + m.id * 500, z0 = 6000, rows = def.map.length, cols = def.map[0].length, lvl = def.lvl || 1 + misSt(m.id).done + Math.floor(S.wave / 5);
  MIS = { m, def, id:m.id, x0, z0, rows, cols, grid:def.map.map(r => r.split('')), lvl, alarm:false, ghost:true, objs:[], spots:[], lights:[], sx:0, sz:0, ex:null, ez:null, keys:[], chests:[], lockBoxes:[], locked:false, smokes:[], acd:{}, reinT:0, t:0, thrCd:0, kills:0 };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const ch = MIS.grid[r][c], x = tx(c), z = tz(r);
    if (ch === '#') { if (!m.built) addStatic(x - MT / 2, z - MT / 2, x + MT / 2, z + MT / 2, 4); }
    else if (ch === 'C' || ch === 'B') { if (!m.built) addStatic(x - 1.3, z - 1.3, x + 1.3, z + 1.3, 1.6); }
    else if (ch === 'H') { if (!m.built) addStatic(x - .9, z - .9, x + .9, z + .9, 1.8); MIS.spots.push({ x, z }); }
    else if (ch === 'S') { MIS.sx = x; MIS.sz = z; }
    else if (ch === 'E') { MIS.ex = x; MIS.ez = z; }
    else if (ch === 'L') { MIS.lockBoxes.push(addStatic(x - MT / 2, z - MT / 2, x + MT / 2, z + MT / 2, 3)); MIS.locked = true; }
    else if (ch === 'Y') MIS.keys.push({ x, z, got:false });
    else if (ch === 'Q') { addStatic(x - .7, z - .5, x + .7, z + .5, 1.1); MIS.chests.push({ x, z, open:false }); }
    else if (ch === 'T') MIS.lights.push({ x, z });
    else if (ch === 'O' || ch === 'F' || ch === 'P' || ch === 'X') MIS.objs.push({ k:ch, x, z, done:false });
    else if (ch === 'K') { const id = 'cam' + c + '_' + r; nests[id] = { cam:{ a0:rnd() * TAU, span:.9, sus:0 }, x, y:0, z, hp:40, max:40, dead:false, hitT:0 }; } }
  m.built = true; MIS.lights.push({ x:MIS.sx, z:MIS.sz });
  for (const gd of def.guards) { const pts = gd.p.map(([c, r]) => [tx(c), tz(r)]), g = addMon(gd.t, pts[0][0], pts[0][1], { out:300 + m.id, lvl });
    g.g = { pts, wp:0, st:'patrol', sus:0, wait:1 + rnd() * 2, lx:0, lz:0, lost:0, look:0, nx:0, nz:0, pathT:0 }; g.a = pts.length > 1 ? Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]) : rnd() * TAU; }
  P.x = MIS.sx; P.z = MIS.sz + MT * .3; P.y = 0; P.vx = P.vz = 0; P.hidden = null; P.work = null; build.on = false; buildUI(); CY = -Math.PI / 2;
  banner(def.n, def.d); sfx.story(); if (R3) R3.misDirty = true; }
function endMission(ok, why) { if (!MIS) return; if (MIS.def.lv) return levelEnd(ok, why); const m = MIS.m, st = misSt(m.id), L = MIS.lvl, ghost = MIS.ghost;
  for (const g of MON) if (g.out === 300 + m.id) g.dead = 9; for (const k in nests) if (nests[k].cam) delete nests[k];
  for (let i = PROJ.length - 1; i >= 0; i--) if (inMis(PROJ[i].x)) PROJ.splice(i, 1);
  MIS = null; P.hidden = null; P.work = null; P.x = m.dx; P.z = m.dz; P.y = standY(P.x, P.z); P.vx = P.vz = 0; if (R3) R3.misDirty = true;
  if (!ok) { st.back = S.wave + 1; banner('Missione fallita', why || ''); sfx.hurt(); return; }
  st.done++; st.back = S.wave + 2; const k = (1 + .4 * (L - 1)) * (ghost ? 1.5 : 1), loot = Object.entries(m.def.loot).map(([r, n]) => [r, Math.round(n * k)]); const [wid, wr] = weaponDrop(true, true); loot.unshift([wid, 1, Math.max(1, wr)]);
  lootGive(loot, P.x, P.y, P.z); banner(ghost ? 'Missione perfetta: fantasma!' : 'Missione compiuta!', ghost ? 'Nessuno ti ha visto: bottino +50%' : 'Bottino nello zaino'); sfx.story(); persist(); }
function makeNoise(x, z, r) { if (!MIS) return; for (const g of MON) { if (!g.g || g.dead || g.g.st === 'chase') continue; if (Math.hypot(g.x - x, g.z - z) < r * (g.d.ear || 1)) { g.g.sus = Math.max(g.g.sus, .5); g.g.st = 'invest'; g.g.lx = x; g.g.lz = z; g.g.look = 0; } } }
function triggerAlarm() { if (!MIS || MIS.alarm) return; MIS.alarm = true; MIS.ghost = false; MIS.reinT = 6; for (const g of MON) if (g.g && !g.dead) { g.g.sus = 1; g.g.st = 'chase'; } banner('ALLARME!', 'Ti hanno scoperto: arrivano rinforzi'); sfx.horn(); buzz(200); }
function playerLit() { for (const l of MIS.lights) if (Math.hypot(l.x - P.x, l.z - P.z) < 7) return true; return false; }
function guardAdd(t, x, z) { const a = addMon(t, x, z, { out:300 + MIS.id, lvl:MIS.lvl }); a.g = { pts:[[x, z]], wp:0, st:'chase', sus:1, wait:0, lx:P.x, lz:P.z, lost:0, look:0, nx:x, nz:z, pathT:0 }; burst(x, 1, z, 0xb26bff, 10, 3); return a; }
function updGuard(m, dt) { const g = m.g, d = m.d, dx = P.x - m.x, dz = P.z - m.z, dist = Math.hypot(dx, dz); let see = false;
  if (dist > 55 && g.st !== 'chase') { m.acc = (m.acc || 0) + dt; if (m.acc < .15) return; dt = m.acc; } m.acc = 0;
  if (d.boss) { if (g.st !== 'chase' && (dist < 13 || MIS.alarm || m.hp < m.max)) { g.st = 'chase'; g.sus = 1; MIS.ghost = false; banner(d.n + '!', 'Il boss ti ha visto: preparati'); sfx.horn(); if (d.alarm) triggerAlarm(); }
    if (g.st === 'chase' && d.sum) { m.sumT = (m.sumT == null ? 5 : m.sumT) - dt; if (m.sumT <= 0 && MON.filter(q => q.g && !q.dead).length < 14) { m.sumT = 9; for (let i = 0; i < 2; i++) { const a = rnd() * TAU; let x = m.x + Math.cos(a) * 3, z = m.z + Math.sin(a) * 3; if (blocked(x, z, .5, 'm')) { x = m.x; z = m.z; } guardAdd(d.sum, x, z); } } } }
  const eK = MIS.def.eyeK || 1; if (d.nose && P.dead <= 0 && dist < (P.hidden ? 1.6 : d.nose)) see = true;
  else if (!P.hidden && P.dead <= 0 && dist < d.eye * eK * (MIS.alarm ? 1.4 : 1)) { const ang = Math.abs(angD(m.a, Math.atan2(dz, dx))); if ((ang < d.cone || dist < 1.7) && losClear(m.x, m.z, P.x, P.z, P.sneak)) see = true; }
  if (see && ((P.invis > 0 && dist > 1.4) || (P.sneak && tileAt(tc(P.x), tr(P.z)) === 'G' && dist > 2.4) || smokeBlocks(m.x, m.z, P.x, P.z))) see = false;
  if (see) { const rate = (1 + 2.4 * (1 - dist / d.eye)) * (P.sneak ? .5 : 1.5) * (playerLit() ? 1.4 : .75) * (MIS.alarm ? 3 : 1) * (MIS.def.detK || 1); g.sus = Math.min(1, g.sus + rate * dt); g.lx = P.x; g.lz = P.z; g.lost = 0; } else { g.lost += dt; if (g.st !== 'chase') g.sus = Math.max(0, g.sus - .12 * dt); }
  if (g.sus >= 1 && g.st !== 'chase') { g.st = 'chase'; if (d.alarm) triggerAlarm(); else { MIS.ghost = false; for (const o of MON) if (o.g && !o.dead && Math.hypot(o.x - m.x, o.z - m.z) < 12) { o.g.sus = 1; o.g.st = 'chase'; } toast('Ti hanno visto!'); } }
  else if (g.sus > .35 && g.st === 'patrol' && see) { g.st = 'invest'; g.look = 0; }
  let tx_ = m.x, tz_ = m.z, sp = 0;
  if (g.st === 'chase') { if (g.lost > 6 && !MIS.alarm && !d.boss) { g.st = 'invest'; g.sus = .6; } tx_ = see ? P.x : g.lx; tz_ = see ? P.z : g.lz; sp = d.spd * 1.9;
    const reach = d.rng ? d.rng : m.r + .9; if (see && dist < reach) { sp = d.rng && dist > 4 ? 0 : sp; m.a += angD(m.a, Math.atan2(dz, dx)) * Math.min(1, 10 * dt); if (m.cd <= 0 && (!d.rng || see)) { m.cd = d.rng ? d.fire || 1.4 : 1.1; m.atk = .55; m.atkN++; if (d.rng) { const t = .35, ty = P.y + 1.1; for (let q = 0; q < (d.multi || 1); q++) { const sa = (q - ((d.multi || 1) - 1) / 2) * .22, c = Math.cos(sa), s = Math.sin(sa), ex = dx * c - dz * s, ez = dx * s + dz * c, f = t * (dist / 12 + .5); PROJ.push({ k:'bolt', x:m.x, y:m.y + Math.min(2.2, m.h * .7), z:m.z, vx:ex / f, vz:ez / f, vy:(ty - m.y - Math.min(2.2, m.h * .7)) / f, dmg:m.dmg, life:2 }); } tone(d.alarm ? 520 : 300, .08, 'square', .04, 0, 90); } else if (dist < m.r + 1.2) hurtP(m.dmg); } if (!d.rng || dist < 4) sp = dist < m.r + .9 ? 0 : sp; } }
  else if (g.st === 'invest') { tx_ = g.lx; tz_ = g.lz; sp = d.spd * 1.2; if (Math.hypot(g.lx - m.x, g.lz - m.z) < 1.2) { sp = 0; g.look += dt; m.a += dt * 1.6; if (g.look > 3.5) { g.st = 'patrol'; g.sus = Math.min(g.sus, .3); } } }
  else { const p = g.pts[g.wp]; tx_ = p[0]; tz_ = p[1]; sp = d.spd * .75; if (Math.hypot(p[0] - m.x, p[1] - m.z) < .6) { sp = 0; g.wait -= dt; m.a += Math.sin(MIS.t * 1.3 + m.x) * dt * 1.2; if (g.wait <= 0) { g.wait = 1.5 + rnd() * 2; g.wp = (g.wp + 1) % g.pts.length; } } }
  m.vs = (m.vs || 0) + (sp - (m.vs || 0)) * Math.min(1, 6 * dt);
  if (m.vs > .05) { g.pathT -= dt; if (g.pathT <= 0) { g.pathT = .35; [g.nx, g.nz] = bfsNext(m.x, m.z, tx_, tz_); } const ax = g.nx - m.x, az = g.nz - m.z, al = Math.hypot(ax, az) || 1, a = Math.atan2(az, ax); moveXZ(m, ax / al * m.vs * dt, az / al * m.vs * dt, m.r, 'm'); m.a += angD(m.a, a) * Math.min(1, 7 * dt); m.mv = m.vs; } else m.mv = 0;
  m.y = 0; m.cd -= dt; m.atk = Math.max(0, m.atk - dt); m.hitT -= dt; }
function updCams(dt) { for (const k in nests) { const n = nests[k]; if (!n.cam || n.dead) continue; const c = n.cam; c.a = c.a0 + Math.sin(MIS.t * .7 + c.a0) * c.span; const dx = P.x - n.x, dz = P.z - n.z, d = Math.hypot(dx, dz); let see = false;
    if (!P.hidden && !(P.invis > 0) && d < 10 && Math.abs(angD(c.a, Math.atan2(dz, dx))) < .45 && losClear(n.x, n.z, P.x, P.z, P.sneak) && !smokeBlocks(n.x, n.z, P.x, P.z) && !(P.sneak && tileAt(tc(P.x), tr(P.z)) === 'G')) see = true; c.sus = clamp(c.sus + (see ? (P.sneak ? .5 : 1.1) * dt : -.2 * dt), 0, 1); if (c.sus >= 1) triggerAlarm(); } }
function takedownTarget() { if (!MIS) return null; let best = null; for (const g of MON) { if (!g.g || g.dead || g.g.st === 'chase') continue; const dx = P.x - g.x, dz = P.z - g.z, d = Math.hypot(dx, dz); if (d > 2.1) continue; const behind = Math.abs(angD(g.a, Math.atan2(dz, dx))) > 1.9; if (behind || g.g.sus < .2) best = g; } return best; }
function throwStone() { if (!MIS || P.dead > 0) return; if (MIS.thrCd > 0) return toast('Aspetta un attimo'); MIS.thrCd = 2; let gx = P.x + Math.cos(P.ma) * 8, gz = P.z + Math.sin(P.ma) * 8; if (dev === 'kb' && mouse.on) { const g = screenToGround(mouse.x, mouse.y); if (g) { gx = g[0]; gz = g[1]; } }
  const dx = gx - P.x, dz = gz - P.z, t = Math.max(.5, Math.hypot(dx, dz) / 14); PROJ.push({ k:'sasso', x:P.x, y:P.y + 1.6, z:P.z, vx:dx / t, vz:dz / t, vy:(0 - 1.6) / t + 7 * t, life:t + 1 }); P.ma = Math.atan2(dz, dx); P.thr = .6; P.atkN++; tone(500, .1, 'triangle', .04, 0, 300); }
function misTick(dt) { if (!MIS) return; MIS.t += dt; MIS.thrCd -= dt; updCams(dt); lvTick(dt);
  if (P.run && P.spd > 3 && !P.hidden) { P.noiseT = (P.noiseT || 0) - dt; if (P.noiseT <= 0) { P.noiseT = .4; makeNoise(P.x, P.z, 6.5); } }
  { const u = TRP.find(t => t.pal && !t.dead); if (u && S.pm === 'vai' && S.pp && !u.decoy && Math.hypot(u.x - S.pp.x, u.z - S.pp.z) < 1.6) { u.decoy = true; makeNoise(u.x, u.z, 10); floatTxt(u.x, 2.4, u.z, '♪ Ehi!', '#ffe066', 1); toast(palName() + ' fa rumore e attira le guardie'); } }
  if (MIS.alarm) { MIS.reinT -= dt; if (MIS.reinT <= 0 && MON.filter(g => g.g && !g.dead).length < MIS.def.guards.length + 5) { MIS.reinT = 9; const t = MIS.def.th === 'dg' ? (rnd() < .5 ? 'sk1' : 'sk2') : MIS.def.th === 'mil' ? (rnd() < .6 ? 'so1' : 'cn') : MIS.def.th === 'lab' ? (rnd() < .5 ? 'gu' : 'mu1') : 'ag1', g = addMon(t, MIS.sx, MIS.sz, { out:300 + MIS.id, lvl:MIS.lvl }); g.g = { pts:[[MIS.sx, MIS.sz]], wp:0, st:'chase', sus:1, wait:0, lx:P.x, lz:P.z, lost:0, look:0, nx:MIS.sx, nz:MIS.sz, pathT:0 }; } }
  if (P.work) { const w = P.work; if (P.spd > .8 || P.hidden) { P.work = null; toast('Interrotto'); } else { w.t += dt; if (w.t >= w.need) { P.work = null; doneObj(w.o); } } } }
function doneObj(o) { o.done = true; if (o.k === 'F') { toast('Preso! Ora torna all\'uscita (cerchio verde)', 4); sfx.story(); } else if (o.k === 'O') { toast(MIS.def.need.includes('O') ? 'Tesoro rubato! Torna all\'uscita (cerchio verde)' : 'Cassaforte svuotata!', 4); sfx.story(); give('oro', Math.round(60 * MIS.lvl)); }
  else if (o.k === 'P' && MIS.def.lv) { give('oro', 80 + 20 * MIS.def.lv); toast('Prigioniero liberato: per ringraziarti ti dà dell\'oro', 4); sfx.story(); }
  else if (o.k === 'P') { const n = TRP.filter(u => !u.pal && !u.dead).length; if (n < troopCap()) { addTroop('spada', 3, 8); toast('Prigioniero liberato: ora combatte per te alla base!', 4); } else { give('oro', 120); toast('Prigioniero liberato: per ringraziarti ti dà 120 oro', 4); } sfx.story(); } }
function misContext() { if (P.hidden) return { k:'esci_nasc', t:'Esci dal nascondiglio' }; const td = takedownTarget(); if (td) return { k:'none', t:'Colpo silenzioso: colpisci ora!' };
  const done = MIS.def.need.every(k => MIS.objs.some(o => o.k === k && o.done));
  if (MIS.ex != null && Math.hypot(P.x - MIS.ex, P.z - MIS.ez) < 2.6) return done ? { k:'mexit', ok:true, t:'Esci: livello completato' } : { k:'none', t:'Uscita: prima completa l\'obiettivo' };
  for (const c of MIS.chests) if (!c.open && Math.hypot(c.x - P.x, c.z - P.z) < 2.2) return { k:'chest', c, t:'Apri il forziere' };
  if (Math.hypot(P.x - MIS.sx, P.z - MIS.sz) < 2.6) { const ok = MIS.ex == null && MIS.def.need.every(k => MIS.objs.some(o => o.k === k && o.done)); return { k:'mexit', ok, t:ok ? 'Esci: missione compiuta' : 'Esci e abbandona la missione' }; }
  for (const o of MIS.objs) if (!o.done && o.k !== 'X' && Math.hypot(o.x - P.x, o.z - P.z) < 2.4) return { k:'mobj', o, t:o.k === 'F' ? 'Prendi ' + (MIS.def.fTxt || 'i documenti') + ' (resta fermo)' : o.k === 'O' ? (MIS.def.th === 'dg' ? 'Ruba il tesoro (resta fermo)' : 'Svuota la cassaforte (resta fermo)') : 'Libera il prigioniero (resta fermo)' };
  for (const s of MIS.spots) if (Math.hypot(s.x - P.x, s.z - P.z) < 2.2) return { k:'nasc', s, t:'Nasconditi' };
  return null; }
function misUse(c) { if (c.k === 'chest') return openChest(c.c); if (c.k === 'esci_nasc') { P.hidden = null; return; } if (c.k === 'nasc') { P.hidden = c.s; P.vx = P.vz = 0; toast('Sei nascosto: muoviti per uscire'); sfx.pick(); return; }
  if (c.k === 'mobj') { P.work = { o:c.o, t:0, need:c.o.k === 'F' ? 3.5 : 2.5 }; P.atkN++; return; } if (c.k === 'mexit') endMission(c.ok, 'Hai abbandonato la missione'); }
