/* ================= GIOCO: eroe, mostri, truppe, torri, ondate, avamposti ================= */
let mode = 'title';
const P = { x:0, y:3, z:9, vx:0, vz:0, vy:0, a:-Math.PI / 2, p:-.3, ma:-Math.PI / 2, hp:100, max:100, gun:'mazza', mag:{ pistola:12, fucile:30 }, cd:0, rl:0, dash:0, dd:0, dcd:0, inv:0, run:false, spd:0, ground:true, dead:0, hurtT:0, atk:0, atkN:0, shootT:0, r:.4, h:1.78, air:0 };
const MON = [], TRP = [], PROJ = [], FLOAT = [], PARTS = [], TRACE = [], NATG = [], BLIST = [], BGONE = [];
const WV = { q:[], t:0, gap:1, dirs:[], n:0 };
const nests = {};
let resDirty = true, saveT = 0, CORE = null, tipT = 0;
const build = { on:false, sel:'muro', i:0, j:0, ok:false, why:'' };
const near = (x, z, r) => Math.hypot(x - P.x, z - P.z) < (r || 32);
const bDist = (b, x, z) => { const h = b.d.core ? 4.5 : 1.5; return Math.hypot(Math.max(Math.abs(x - b.x) - h, 0), Math.max(Math.abs(z - b.z) - h, 0)); };
function floatTxt(x, y, z, t, c, big) { FLOAT.push({ x, y, z, t, c:c || '#fff', life:1.1, big }); if (FLOAT.length > 60) FLOAT.shift(); }
function burst(x, y, z, c, n, sp) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, v = (sp || 4) * (.4 + rnd()); PARTS.push({ x, y, z, vx:Math.cos(a) * v, vy:2 + rnd() * (sp || 4), vz:Math.sin(a) * v, life:.5 + rnd() * .5, c }); } if (PARTS.length > 350) PARTS.splice(0, PARTS.length - 350); }
function tracer(x1, y1, z1, x2, y2, z2, c) { TRACE.push({ x1, y1, z1, x2, y2, z2, t:.07, c:c || 0xfff2a0 }); if (TRACE.length > 60) TRACE.shift(); }

/* ---------- partita ---------- */
function startGame(s) { S = s; SEED = S.seed; genOutposts(); NC.clear(); B.clear(); BLIST.length = 0; MON.length = 0; TRP.length = 0; PROJ.length = 0; FLOAT.length = 0; PARTS.length = 0; TRACE.length = 0; NATG.length = 0;
  for (const k in nests) delete nests[k]; for (const o of OUT) o.act = false;
  CORE = { t:'falo', d:BD.falo, i:0, j:0, x:0, z:0, y:3, lvl:1, bld:1 }; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) B.set(bk(i, j), CORE);
  for (const b of S.blds) addBld(b.t, b.i, b.j, b.lvl, b.hp);
  if (S.phase !== 'prep') { S.phase = 'prep'; S.timer = 30; }
  P.max = 100 + 25 * up('vita'); P.hp = P.max; P.dead = 0; P.x = S.px; P.z = S.pz; P.y = standY(P.x, P.z); P.vx = P.vz = P.vy = 0; P.gun = 'mazza'; P.a = Math.atan2(-P.z, -P.x); P.ma = P.a; P.p = -.3;
  for (const t of S.troops) addTroop(t.t, rnd() * 8 - 4, 6 + rnd() * 3, t.hp); addTroop('compagno', 2.5, 10);
  build.on = false; resDirty = true; resetScene(); }
function gameOver() { if (S.phase === 'fine') return; S.phase = 'fine'; const b = best(), rec = S.wave > (b.wave || 0); if (rec) try { localStorage.setItem(BEST, JSON.stringify({ wave:S.wave, kills:S.kills, diff:S.diff })); } catch (e) {}
  try { localStorage.removeItem(SAVE); } catch (e) {} sfx.horn(); setTimeout(() => showOver(rec), 1600); }

/* ---------- costruzioni ---------- */
function addBld(t, i, j, lvl, hp) { const d = BD[t], b = { t, d, i, j, lvl:lvl || 1, x:i * G, z:j * G, y:0, hp:0, max:0, cd:rnd(), ha:Math.atan2(j, i), tgt:null, think:0, bld:1, hitT:0 };
  b.max = d.hp * Math.pow(1.5, b.lvl - 1); b.hp = hp != null ? Math.min(hp, b.max) : b.max; b.y = Math.min(hgt(b.x - 1.4, b.z - 1.4), hgt(b.x + 1.4, b.z - 1.4), hgt(b.x - 1.4, b.z + 1.4), hgt(b.x + 1.4, b.z + 1.4), hgt(b.x, b.z));
  B.set(bk(i, j), b); BLIST.push(b); b.dirty = true; return b; }
function damageB(b, dmg) { if (b.dead) return; if (b.d.core) { S.core.hp -= dmg; CORE.hitT = .25; if (S.core.hp <= 0) { S.core.hp = 0; gameOver(); } return; } b.hp -= dmg; b.hitT = .2; if (b.hp <= 0) destroyB(b, true); }
function destroyB(b, broken) { if (b.dead) return; b.dead = true; B.delete(bk(b.i, b.j)); const k = BLIST.indexOf(b); if (k >= 0) BLIST.splice(k, 1); BGONE.push(b);
  burst(b.x, b.y + 1.2, b.z, b.t === 'pietra' || b.t === 'mitra' || b.t === 'cannone' ? 0x9aa3ad : 0xb7793f, 22, 5); if (broken) { if (near(b.x, b.z, 40)) sfx.hit(); if (b.d.tur || b.t === 'caserma') toast(BD[b.t].n + ' distrutta!'); } }
function buildList() { return BORDER.filter(t => !BD[t].w || S.wave >= BD[t].w).concat(['demolisci']); }
function toggleBuild() { if (P.dead > 0) return; build.on = !build.on; if (build.on && !buildList().includes(build.sel)) build.sel = 'muro'; buildUI(); sfx.pick(); }
function buildStep(k) { const l = buildList(); build.sel = l[(l.indexOf(build.sel) + k + l.length) % l.length]; buildUI(); }
function canBuild(i, j, t) { const x = i * G, z = j * G, ex = B.get(bk(i, j));
  if (t === 'demolisci') return ex && !ex.d.core ? '' : 'Niente da demolire qui';
  if (ex) return 'Casella occupata'; if (Math.hypot(x, z) > terr()) return 'Fuori dal territorio: allargalo in Officina';
  const hs = [hgt(x - 1.4, z - 1.4), hgt(x + 1.4, z - 1.4), hgt(x - 1.4, z + 1.4), hgt(x + 1.4, z + 1.4)]; if (Math.min(...hs) < WL + .2) return 'Qui c\'è acqua'; if (Math.max(...hs) - Math.min(...hs) > 2.4) return 'Terreno troppo ripido';
  let tree = false; natAround(x, z, 3, n => { if (Math.abs(n.x - x) < 1.5 + NT[n.t].r * n.s && Math.abs(n.z - z) < 1.5 + NT[n.t].r * n.s) { tree = true; return false; } }); if (tree) return 'C\'è un albero o una roccia: abbattili prima';
  const inCell = e => Math.abs(e.x - x) < 1.5 + (e.r || .4) && Math.abs(e.z - z) < 1.5 + (e.r || .4); if (inCell(P) && !BD[t].trap) return 'Ci sei tu in mezzo: spostati'; if (MON.some(m => !m.dead && inCell(m))) return 'Un mostro è in mezzo';
  return canPay(BD[t].c) ? '' : 'Mancano: ' + costTxt(Object.fromEntries(Object.entries(BD[t].c).filter(([k, v]) => S.res[k] < v).map(([k, v]) => [k, v - S.res[k]]))); }
function buildSpot() { const d = clamp(4.6 + (P.p + .3) * 11, 3.2, 11); build.i = cellOf(P.x + Math.cos(P.a) * d); build.j = cellOf(P.z + Math.sin(P.a) * d); build.why = canBuild(build.i, build.j, build.sel); build.ok = !build.why; }
function placeNow() { buildSpot(); if (!build.ok) { toast(build.why); sfx.hurt(); return; }
  if (build.sel === 'demolisci') { const b = B.get(bk(build.i, build.j)); const back = scaleC(b.d.c, .5 * b.lvl * (b.hp / b.max)); for (const k in back) give(k, back[k]); destroyB(b, false); toast('Demolito: ti tornano ' + (costTxt(back) || 'pochi spiccioli')); return; }
  pay(BD[build.sel].c); const b = addBld(build.sel, build.i, build.j); burst(b.x, b.y + .3, b.z, 0xe8d7b0, 14, 3); sfx.place(); buzz(15); P.atk = .35; P.atkN++; }
function repairCost(b) { const miss = b.max - b.hp, k = b.t === 'pietra' || b.t === 'mitra' || b.t === 'cannone' ? 'pietra' : 'legno'; return { [k]:Math.max(1, Math.ceil(miss / 45)) }; }
const upCost = b => scaleC(b.d.c, .8 * b.lvl);

/* ---------- natura e casse ---------- */
function hitNat(n, pow) { if (n.cut || !NT[n.t].res) return 0; n.hp -= pow; n.shake = .25; burst(n.x, n.y + 1.2, n.z, n.t === 'roccia' ? 0xb0b6bd : 0x9b6b3c, 6, 3); let g = 2;
  if (n.hp <= 0) { n.cut = true; S.cut[n.id] = S.wave; g += 6; NATG.push(n); if (near(n.x, n.z)) sfx.pop(); } else if (near(n.x, n.z)) sfx.dig(); return g; }
function openCrate(n) { if (n.cut) return; n.cut = true; S.open[n.id] = 1; NATG.push(n); const d = Math.hypot(n.x, n.z), o = Math.round((14 + rnd() * 22) * (1 + d / 500)), f = Math.round(2 + rnd() * 4 + d / 180), p = rnd() < .5 ? Math.round(6 + rnd() * 10) : 0;
  give('oro', o); give('ferro', f); give('pietra', p); floatTxt(n.x, n.y + 1.6, n.z, '+' + o + '🪙 +' + f + '⚙️' + (p ? ' +' + p + '🪨' : ''), '#ffe08a', 1); burst(n.x, n.y + .8, n.z, 0xffd34d, 16, 4); sfx.story(); }
function regrow() { for (const id in S.cut) if (S.wave - S.cut[id] >= 3) { delete S.cut[id]; const k = id.slice(0, id.indexOf(':')), d = NC.get(k); if (d) { const n = d.find(q => q.id === id); if (n) { n.cut = false; n.hp = NT[n.t].hp; } } if (R3) R3.dirty.add(k); } }

/* ---------- eroe ---------- */
function jump() { if (P.dead > 0 || !P.ground || P.dash > 0) return; P.vy = 7.6; P.ground = false; sfx.pop(); }
function dodge() { if (P.dead > 0 || P.dcd > 0) return; const [mx, mz] = moveVec(); P.dd = Math.hypot(mx, mz) > .2 ? Math.atan2(mz, mx) : P.ma; P.dash = .32; P.inv = .45; P.dcd = 1.1; P.ma = P.dd; sfx.pick(); }
function selGun(i) { const g = S.guns[i]; if (!g || g === P.gun) return; P.gun = g; P.rl = 0; P.cd = .2; toast(GUNS[g].n); sfx.pick(); }
function swapGun() { selGun((S.guns.indexOf(P.gun) + 1) % S.guns.length); }
function reload() { const g = GUNS[P.gun]; if (g.melee || P.rl > 0 || P.mag[P.gun] >= g.mag) return; P.rl = g.rl; tone(300, .1, 'square', .04); tone(500, .1, 'square', .04, g.rl * .8); }
function attack(press) { if (mode !== 'play' || P.dead > 0) return; if (build.on) { if (press) placeNow(); return; } const g = GUNS[P.gun]; if (P.cd > 0 || P.rl > 0) return; if (!press && !g.auto && !g.melee) return; if (g.melee) melee(); else fire(); }
function melee() { const g = GUNS.mazza, fx = Math.cos(P.a), fz = Math.sin(P.a), dmg = g.dmg * (1 + .25 * up('mazza')); P.cd = g.cd; P.atk = .4; P.atkN++; P.ma = P.a; P.shootT = .5; tone(240, .08, 'triangle', .04, 0, 120); let hit = 0;
  for (const m of MON) { if (m.dead) continue; const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz); if (d > g.rng + m.r || Math.abs(m.y - P.y) > 2.5) continue; if ((dx * fx + dz * fz) / (d || 1) < .3 && d > m.r + .7) continue; hurtM(m, dmg, 'p', fx, fz); hit++; }
  for (const k in nests) { const n = nests[k]; if (!n.dead && Math.hypot(n.x - P.x, n.z - P.z) < g.rng + 1.5) { hurtNest(n, dmg); hit++; } }
  if (hit) { sfx.hit(); buzz(20); return; }
  let bn = null, bd = 9; natAround(P.x + fx, P.z + fz, 3, n => { if (!NT[n.t].res) return; const d = Math.hypot(n.x - P.x - fx * 1.1, n.z - P.z - fz * 1.1) - NT[n.t].r * n.s; if (d < bd) { bd = d; bn = n; } });
  if (bn && bd < 1.5) { const gg = hitNat(bn, 1 + up('mazza') * .25); if (gg) { const k = NT[bn.t].res, q = gg + (up('mazza') >> 1); give(k, q); floatTxt(bn.x, bn.y + 2.4, bn.z, '+' + q + ' ' + RES[k], '#ffe08a'); } } }
function fire() { const g = GUNS[P.gun]; if (P.mag[P.gun] <= 0) return reload(); P.mag[P.gun]--; P.cd = g.cd; P.shootT = .7; P.ma = P.a; P.atkN++;
  const sp = g.spr * (aim ? .35 : 1) * (P.spd > 3 ? 1.6 : 1); let dx = CAM.dx + (rnd() - .5) * sp * 2, dy = CAM.dy + (rnd() - .5) * sp * 2, dz = CAM.dz + (rnd() - .5) * sp * 2; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
  const ox_ = CAM.x, oy = CAM.y, oz = CAM.z; let best = null, bt = 90, head = false;
  const test = (cx, cy, cz, r) => { const vx = cx - ox_, vy = cy - oy, vz = cz - oz, t = vx * dx + vy * dy + vz * dz; if (t < 0 || t > bt) return false; const d2 = vx * vx + vy * vy + vz * vz - t * t; if (d2 < r * r) { bt = t; return true; } return false; };
  for (const m of MON) { if (m.dead || Math.abs(m.x - P.x) > 90 || Math.abs(m.z - P.z) > 90) continue; if (test(m.x, m.y + m.h * .45, m.z, m.r + .22)) { best = m; head = false; } if (test(m.x, m.y + m.h * .86, m.z, m.r * .75 + .1)) { best = m; head = true; } }
  let bn = null; for (const k in nests) { const n = nests[k]; if (!n.dead && test(n.x, n.y + 1.3, n.z, 1.6)) { bn = n; best = null; } }
  if (!best && !bn && dev !== 'kb') { let ba = .1; for (const m of MON) { if (m.dead) continue; const vx = m.x - P.x, vz = m.z - P.z, d = Math.hypot(vx, vz); if (d > 38) continue; const a = Math.abs(angD(P.a, Math.atan2(vz, vx))); if (a < ba) { ba = a; best = m; bt = Math.hypot(m.x - ox_, m.y + 1 - oy, m.z - oz); } } }
  const hx = ox_ + dx * bt, hy = oy + dy * bt, hz = oz + dz * bt, fa = P.a + .25; tracer(P.x + Math.cos(fa) * .5, P.y + 1.35, P.z + Math.sin(fa) * .5, best ? best.x : hx, best ? best.y + best.h * (head ? .86 : .5) : hy, best ? best.z : hz);
  tone(P.gun === 'fucile' ? 700 : 520, .09, 'square', .05, 0, 80); tone(90, .15, 'sawtooth', .05);
  const dmg = g.dmg * (1 + .2 * up('armi')) * (head ? 1.6 : 1); if (best) { hurtM(best, dmg, 'p', dx, dz); if (head) floatTxt(best.x, best.y + best.h + .6, best.z, 'TESTA!', '#ff6464'); } if (bn) hurtNest(bn, dmg);
  if (P.mag[P.gun] <= 0) reload(); }
function hurtP(dmg) { if (P.inv > 0 || P.dead > 0) return; P.hp -= dmg; P.hurtT = 5; hurtFlash(); sfx.hurt(); buzz(40); if (P.hp <= 0) { P.hp = 0; P.dead = 6; const lost = Math.floor(S.res.oro * .1); S.res.oro -= lost; resDirty = true; build.on = false; buildUI(); banner('Sei a terra!', 'Torni al falò tra poco' + (lost ? ' · perdi ' + lost + '🪙' : '')); } }
function respawn() { P.x = 0; P.z = 7.5; P.y = standY(0, 7.5); P.vx = P.vz = 0; P.hp = P.max; P.inv = 2; P.a = Math.PI / 2; }
function updPlayer(dt) {
  P.cd -= dt; P.dcd -= dt; P.inv -= dt; P.atk = Math.max(0, P.atk - dt); P.shootT -= dt;
  if (P.dead > 0) { P.dead -= dt; P.vx = P.vz = 0; if (P.dead <= 0) respawn(); return; }
  if (P.rl > 0) { P.rl -= dt; if (P.rl <= 0) P.mag[P.gun] = GUNS[P.gun].mag; }
  if (P.hurtT > 0) P.hurtT -= dt; else P.hp = Math.min(P.max, P.hp + 3 * dt);
  if (pad.ax || pad.ay) { P.a += pad.ax * 2.7 * opt.sens * dt * (aim ? .5 : 1); P.p = clamp(P.p - pad.ay * 1.9 * opt.sens * dt * (opt.inv ? -1 : 1), -1.2, .6); }
  const [mx, mz] = moveVec(), m = Math.hypot(mx, mz), w = wet(P.x, P.z);
  P.run = !!(keys[opt.kb.sprint] || pad.sprint || (joy.on && m > .97)) && m > .3 && !aim;
  let top = (P.run ? 6.7 : 4.2) * (w ? .55 : 1) * (aim ? .6 : 1) * (build.on ? .85 : 1), tx = mx * top, tz = mz * top;
  if (P.dash > 0) { P.dash -= dt; tx = Math.cos(P.dd) * 11; tz = Math.sin(P.dd) * 11; }
  const acc = P.dash > 0 ? 30 : P.ground ? (m > .05 ? 11 : 14) : 3.5, k = 1 - Math.exp(-acc * dt);
  P.vx += (tx - P.vx) * k; P.vz += (tz - P.vz) * k; P.spd = Math.hypot(P.vx, P.vz);
  moveXZ(P, P.vx * dt, P.vz * dt, P.r, 'p');
  const gy = standY(P.x, P.z); P.vy -= 22 * dt; P.y += P.vy * dt;
  if (P.y <= gy || (P.vy <= 0 && P.y - gy < .35)) { if (!P.ground && P.air > .35) burst(P.x, gy + .1, P.z, 0xe8d7b0, 5, 2); P.y = gy; P.vy = 0; P.ground = true; P.air = 0; } else { P.ground = false; P.air += dt; }
  const want = P.shootT > 0 || aim || build.on ? P.a : P.spd > .6 ? Math.atan2(P.vz, P.vx) : P.ma; P.ma += angD(P.ma, want) * Math.min(1, (P.dash > 0 ? 20 : 11) * dt);
  if ((hold.a || hold.p || hold.atk) && !build.on) attack(false); }

/* ---------- mostri ---------- */
function addMon(t, x, z, o) { o = o || {}; const d = MD[t], df = DIFF[S.diff], pw = o.out != null ? 1 + .32 * (o.lvl - 1) : 1 + .2 * (S.wave - 1), dw = o.out != null ? 1 + .12 * (o.lvl - 1) : 1 + .08 * (S.wave - 1);
  const m = { t, d, x, z, y:standY(x, z), a:rnd() * TAU, hp:d.hp * pw * df.hp, max:d.hp * pw * df.hp, dmg:d.dmg * dw * df.dm, spd:d.spd * (.9 + rnd() * .2) * (1 + Math.min(.25, S.wave * .01)), r:d.r, h:d.h, cd:rnd(), think:0, tgt:null, out:o.out != null ? o.out : -1, hx:x, hz:z, dead:0, atk:0, atkN:0, kx:0, kz:0, steer:0, sd:0, mv:0, aggro:0, trapT:0, wt:0, hitT:0, elite:!!o.elite };
  if (m.elite) { m.hp *= 1.8; m.max = m.hp; m.h *= 1.15; m.r *= 1.1; m.dmg *= 1.3; } MON.push(m); return m; }
function hurtM(m, dmg, src, kx, kz) { if (m.dead) return; m.hp -= dmg; m.hitT = .15; if (!m.d.boss) { m.kx += (kx || 0) * 3; m.kz += (kz || 0) * 3; } if (src === 'p') m.aggro = 5;
  if (near(m.x, m.z, 60)) floatTxt(m.x + (rnd() - .5) * .6, m.y + m.h + .2, m.z, Math.round(dmg), src === 'p' ? '#fff' : '#cfe8ff');
  if (m.hp <= 0) killM(m, src); }
function killM(m, src) { m.dead = .001; m.hp = 0; const df = DIFF[S.diff], g = Math.round(m.d.oro * df.gold * (m.elite ? 2 : 1)); give('oro', g); S.kills++;
  if (near(m.x, m.z, 70)) floatTxt(m.x, m.y + m.h + .7, m.z, '+' + g + '🪙', '#ffd34d'); if (m.out >= 0 && rnd() < .35) { const f = 1 + Math.floor(rnd() * 3); give('ferro', f); }
  burst(m.x, m.y + 1, m.z, 0x7fbf5a, 10, 3); if (m.d.boss) { banner('Gigante abbattuto!', '+' + g + '🪙'); buzz(120); } }
function monTarget(m) { const ag = m.out >= 0 ? 21 : m.d.rng ? 14 : m.t === 'corridore' ? 10 : 7.5; let best = null, bd = ag + (m.aggro > 0 ? 14 : 0);
  if (P.dead <= 0) { const d = Math.hypot(P.x - m.x, P.z - m.z); if (d < bd) { bd = d; best = P; } }
  for (const u of TRP) { if (u.dead) continue; const d = Math.hypot(u.x - m.x, u.z - m.z); if (d < bd) { bd = d; best = u; } }
  if (m.out >= 0) return best && Math.hypot(best.x - m.hx, best.z - m.hz) < 48 ? best : null;
  if (best) return best; if (m.blk && !m.blk.dead) return m.blk; m.blk = null; return CORE; }
function updMon(m, dt) {
  if (m.dead) { m.dead += dt; return; }
  m.cd -= dt; m.think -= dt; m.atk = Math.max(0, m.atk - dt); m.aggro -= dt; m.hitT -= dt;
  if (m.think <= 0) { m.think = .28 + rnd() * .2; m.tgt = monTarget(m); }
  const t = m.tgt; let tx, tz, d = 0, reach = 0, sp = m.spd;
  if (t && (t.dead > 0 || t.dead === true)) { m.tgt = null; m.think = 0; return; }
  if (!t) { m.wt -= dt; if (m.wt <= 0 || Math.hypot(m.wx - m.x, m.wz - m.z) < 1) { const a = rnd() * TAU, r = 3 + rnd() * 12; m.wx = m.hx + Math.cos(a) * r; m.wz = m.hz + Math.sin(a) * r; m.wt = 3 + rnd() * 5; } tx = m.wx; tz = m.wz; d = Math.hypot(tx - m.x, tz - m.z); reach = .8; sp *= .3; }
  else if (t.bld) { tx = t.x; tz = t.z; d = bDist(t, m.x, m.z); reach = m.r + .5; }
  else { tx = t.x; tz = t.z; d = Math.hypot(tx - m.x, tz - m.z); reach = m.d.rng ? m.d.rng * .8 : m.r + (t.r || .4) + .6; }
  if (t && d <= reach) { m.a += angD(m.a, Math.atan2(tz - m.z, tx - m.x)) * Math.min(1, 10 * dt); m.mv = 0;
    if (m.cd <= 0) { m.cd = m.d.boss ? 1.9 : m.t === 'bruto' ? 1.5 : m.d.rng ? 2.3 : 1.05; m.atk = .55; m.atkN++;
      if (m.d.rng && !t.bld) { const tt = Math.max(.5, d / 15), ty = (t.y || 0) + 1; PROJ.push({ k:'sputo', x:m.x, y:m.y + 1.5, z:m.z, vx:(tx - m.x) / tt, vz:(tz - m.z) / tt, vy:(ty - m.y - 1.5) / tt + 6 * tt, dmg:m.dmg, life:4 }); if (near(m.x, m.z, 30)) tone(160, .2, 'sine', .04, 0, 420); }
      else if (t.bld) damageB(t, m.dmg * (m.d.bld || 1)); else if (t === P) hurtP(m.dmg); else hurtU(t, m.dmg);
      if (m.d.boss && near(m.x, m.z, 30)) { R3 && (R3.shake = .5); tone(60, .4, 'sawtooth', .08); } } }
  else { let a = Math.atan2(tz - m.z, tx - m.x); if (m.steer > 0) { m.steer -= dt; a += m.sd; }
    const s = sp * (wet(m.x, m.z) ? .5 : 1) * (m.atk > 0 ? .25 : 1) * (m.slow > 0 ? .5 : 1); m.slow -= dt;
    const hb = moveXZ(m, (Math.cos(a) * s + m.kx) * dt, (Math.sin(a) * s + m.kz) * dt, m.r, 'm');
    if (hb && m.out < 0 && !hb.d.trap) { m.blk = hb; m.tgt = hb; } else if (moveBlk && !hb && m.steer <= 0) { m.steer = .6 + rnd() * .4; m.sd = (rnd() < .5 ? 1 : -1) * 1.25; }
    m.a += angD(m.a, a) * Math.min(1, 7 * dt); m.mv = s; }
  const kd = Math.exp(-8 * dt); m.kx *= kd; m.kz *= kd; m.y = standY(m.x, m.z);
  const tb = B.get(bk(cellOf(m.x), cellOf(m.z))); if (tb && tb.d.trap) { m.trapT -= dt; if (m.trapT <= 0) { m.trapT = .55; m.slow = .6; hurtM(m, tb.d.dmg * (1 + .45 * (tb.lvl - 1)), 'b'); damageB(tb, 7); } } }
function hurtNest(n, dmg) { if (n.dead) return; n.hp -= dmg; n.hitT = .2; floatTxt(n.x, n.y + 3, n.z, Math.round(dmg), '#e0b3ff'); if (n.hp <= 0) clearOutpost(n.o); }

/* ---------- truppe ---------- */
function addTroop(t, x, z, hp) { const d = TD[t], k = 1 + .2 * up('truppe'); const u = { t, d, x, z, y:standY(x, z), a:rnd() * TAU, vx:0, vz:0, hp:hp != null ? hp : d.hp * k, max:d.hp * k, dmg:(d.dmg || 0) * k, cd:rnd(), r:t === 'cane' ? .45 : .4, h:d.h || 1.75, think:0, foe:null, dead:0, atk:0, atkN:0, pal:t === 'compagno', job:'cerca', carry:0, ck:'legno', chop:0, roam:null, rt:0, spd:0 };
  TRP.push(u); reindex(); return u; }
function reindex() { let i = 0; for (const u of TRP) if (!u.d.job && !u.pal) u.idx = i++; }
function hurtU(u, dmg) { if (u.dead) return; u.hp -= dmg; u.hitT = .2; if (u.hp <= 0) { u.hp = 0; u.dead = .001; if (u.n) u.n.rsv = null; if (u.pal) toast(palName() + ' è a terra: torna al falò tra poco'); else if (near(u.x, u.z, 60)) toast(TD[u.t].n + ' caduto'); } }
function troopFoe(u) { let ax = u.x, az = u.z, R = 16;
  if (u.pal) { ax = P.dead > 0 ? 0 : P.x; az = P.dead > 0 ? 0 : P.z; R = 17; } else if (S.order === 'difendi') { ax = u.post.x; az = u.post.z; R = 17; } else if (S.order === 'seguimi') { ax = P.x; az = P.z; R = 14; }
  let best = null, bd = 1e9; for (const m of MON) { if (m.dead) continue; const da = Math.hypot(m.x - ax, m.z - az); if (da > R) continue; const d = Math.hypot(m.x - u.x, m.z - u.z); if (d < bd && d < R + 14) { bd = d; best = m; } }
  if (!best && S.order === 'attacca' && !u.pal) { const o = OUT[S.target], n = o && nests[o.id]; if (n && !n.dead && Math.hypot(n.x - u.x, n.z - u.z) < 34) best = n; }
  return best; }
function troopPost(u) {
  if (u.pal) { const px = P.dead > 0 ? 0 : P.x, pz = P.dead > 0 ? 6 : P.z; u.rt -= .4; if (!u.roam || u.rt <= 0 || (P.spd > 5 && Math.hypot(u.x - px, u.z - pz) > 5)) { const a = P.ma + Math.PI + (rnd() - .5) * 2.6, r = P.spd > 3 ? 2.2 + rnd() * 1.5 : 3 + rnd() * 4.5; u.roam = { x:Math.cos(a) * r, z:Math.sin(a) * r }; u.rt = 2.5 + rnd() * 4; } return { x:px + u.roam.x, z:pz + u.roam.z }; }
  if (S.order === 'seguimi') { const row = Math.floor(u.idx / 3), col = u.idx % 3 - 1, b = 2.6 + row * 1.7, f = P.ma; return { x:P.x - Math.cos(f) * b - Math.sin(f) * col * 1.7, z:P.z - Math.sin(f) * b + Math.cos(f) * col * 1.7 }; }
  if (S.order === 'attacca') { const o = OUT[S.target]; if (o && outSt(o).st === 'inf') { const a = u.idx * 2.399; return { x:o.x + Math.cos(a) * 7, z:o.z + Math.sin(a) * 7 }; } }
  const a = u.idx * 2.399 + .4, r = clamp(terr() * .6, 8, 34) - (u.idx % 2) * 3; return { x:Math.cos(a) * r, z:Math.sin(a) * r }; }
function steerTo(u, tx, tz, sp, dt) { const dx = tx - u.x, dz = tz - u.z, d = Math.hypot(dx, dz) || 1; let vx = dx / d * sp, vz = dz / d * sp; if (u.av > 0) { u.av -= dt; const c = Math.cos(u.avs), s = Math.sin(u.avs); [vx, vz] = [vx * c - vz * s, vx * s + vz * c]; }
  const k = 1 - Math.exp(-9 * dt); u.vx += (vx - u.vx) * k; u.vz += (vz - u.vz) * k; moveXZ(u, u.vx * dt, u.vz * dt, u.r, 't'); if (moveBlk && u.av <= 0 || moveBlk && u.av == null) { u.av = .5; u.avs = (rnd() < .5 ? 1 : -1) * 1.2; } }
function brake(u, dt) { const k = Math.exp(-10 * dt); u.vx *= k; u.vz *= k; if (Math.abs(u.vx) + Math.abs(u.vz) > .05) moveXZ(u, u.vx * dt, u.vz * dt, u.r, 't'); }
function gatherAI(u, dt) { const danger = MON.some(m => !m.dead && Math.abs(m.x - u.x) < 10 && Math.abs(m.z - u.z) < 10 && Math.hypot(m.x - u.x, m.z - u.z) < 9);
  if (danger && u.job !== 'scappa') { if (u.n) u.n.rsv = null; u.n = null; u.job = 'scappa'; }
  const sp = u.d.spd * (1 + .1 * up('raccolta'));
  if (u.job === 'scappa') { if (Math.hypot(u.x, u.z) > 6.5) steerTo(u, 0, 0, sp * 1.2, dt); else { brake(u, dt); if (!danger) u.job = u.carry ? 'torna' : 'cerca'; } return; }
  if (u.job === 'cerca') { brake(u, dt); u.think -= dt; if (u.think > 0) return; u.think = 1; let bn = null, bd = 1e9; natAround(0, 0, 85, n => { if (!NT[n.t].res || n.rsv) return; if (Math.hypot(n.x, n.z) > 85) return; const d = Math.hypot(n.x - u.x, n.z - u.z); if (d < bd) { bd = d; bn = n; } }); if (bn) { bn.rsv = u; u.n = bn; u.job = 'va'; } return; }
  const n = u.n; if ((u.job === 'va' || u.job === 'taglia') && (!n || n.cut)) { if (n) n.rsv = null; u.n = null; u.job = u.carry ? 'torna' : 'cerca'; return; }
  if (u.job === 'va') { if (Math.hypot(n.x - u.x, n.z - u.z) < NT[n.t].r * n.s + u.r + .7) { u.job = 'taglia'; u.chop = 0; } else steerTo(u, n.x, n.z, sp, dt); return; }
  if (u.job === 'taglia') { brake(u, dt); u.face = Math.atan2(n.z - u.z, n.x - u.x); u.chop += dt; if (u.chop >= 1.25 / (1 + .3 * up('raccolta'))) { u.chop = 0; u.atk = .4; u.atkN++; u.carry += hitNat(n, 1); u.ck = NT[n.t].res; if (n.cut || u.carry >= 8 + 4 * up('raccolta')) { n.rsv = null; u.n = null; u.job = 'torna'; } } return; }
  if (u.job === 'torna') { if (Math.hypot(u.x, u.z) < 6.4) { give(u.ck, u.carry); if (near(u.x, u.z, 40)) floatTxt(u.x, u.y + 2.2, u.z, '+' + u.carry + ' ' + RES[u.ck], '#ffe08a'); u.carry = 0; u.job = 'cerca'; u.think = 0; } else steerTo(u, 0, 0, sp, dt); } }
function updTroop(u, dt) {
  if (u.dead) { u.dead += dt; if (u.pal && u.dead > 22) { u.dead = 0; u.hp = u.max; u.x = 2; u.z = 7; u.vx = u.vz = 0; toast(palName() + ' è di nuovo in piedi'); } return; }
  u.cd -= dt; u.atk = Math.max(0, u.atk - dt); u.face = null; u.hp = Math.min(u.max, u.hp + (Math.hypot(u.x, u.z) < terr() ? 2 : .5) * dt);
  if (u.d.job) gatherAI(u, dt);
  else { u.think -= dt; if (u.think <= 0) { u.think = .35 + rnd() * .2; u.post = troopPost(u); u.foe = troopFoe(u); }
    const f = u.foe && !(u.foe.dead > 0 || u.foe.dead === true) ? u.foe : null;
    if (f) { const d = Math.hypot(f.x - u.x, f.z - u.z), rr = u.d.gun ? u.d.rng : u.d.rng + (f.r || 1.4) + u.r; u.face = Math.atan2(f.z - u.z, f.x - u.x);
      if (d > rr) steerTo(u, f.x, f.z, u.d.spd * (d > 6 ? 1.15 : 1), dt); else brake(u, dt);
      if (d <= rr + .4 && u.cd <= 0) { u.cd = 1 / u.d.rate; u.atk = .45; u.atkN++; const nest = !!f.o;
        if (u.d.gun) { const hit = rnd() < .88; tracer(u.x + Math.cos(u.face) * .4, u.y + 1.35, u.z + Math.sin(u.face) * .4, f.x + (hit ? 0 : rnd() - .5), (f.y || 0) + (nest ? 1.3 : (f.h || 1.6) * .55), f.z + (hit ? 0 : rnd() - .5), 0xbfe3ff); if (near(u.x, u.z, 30)) tone(560, .07, 'square', .025, 0, 90); if (hit) nest ? hurtNest(f, u.dmg) : hurtM(f, u.dmg, 't', Math.cos(u.face) * .4, Math.sin(u.face) * .4); }
        else { nest ? hurtNest(f, u.dmg) : hurtM(f, u.dmg, 't', Math.cos(u.face), Math.sin(u.face)); if (near(u.x, u.z, 25)) tone(200, .06, 'square', .03, 0, 90); } } }
    else { const p = u.post, d = Math.hypot(p.x - u.x, p.z - u.z); if (d > 1.1) steerTo(u, p.x, p.z, u.d.spd * (d > 9 ? 1.25 : clamp(d / 3, .45, 1)), dt); else brake(u, dt); if (u.pal && d > 70) { u.x = p.x; u.z = p.z; } } }
  u.spd = Math.hypot(u.vx, u.vz); u.y = standY(u.x, u.z); const want = u.face != null ? u.face : u.spd > .5 ? Math.atan2(u.vz, u.vx) : u.a; u.a += angD(u.a, want) * Math.min(1, 9 * dt); }
const palName = () => HEROES[S.hero].pal;

/* ---------- torri e proiettili ---------- */
function updB(dt) { for (const b of BLIST) { b.hitT -= dt; const tu = b.d.tur; if (!tu) continue; b.cd -= dt; b.think -= dt; const rng = tu.rng * (1 + .1 * (b.lvl - 1));
    if (b.think <= 0) { b.think = .25; b.tgt = null; let bd = rng; for (const m of MON) { if (m.dead) continue; const d = Math.hypot(m.x - b.x, m.z - b.z); if (d < bd) { bd = d; b.tgt = m; } } for (const k in nests) { const n = nests[k]; if (!n.dead && !b.tgt && Math.hypot(n.x - b.x, n.z - b.z) < rng) b.tgt = n; } }
    const t = b.tgt; if (!t || t.dead > 0 || t.dead === true) continue; const a = Math.atan2(t.z - b.z, t.x - b.x), da = angD(b.ha, a); b.ha += da * Math.min(1, 9 * dt);
    if (b.cd > 0 || Math.abs(da) > .35) continue; b.cd = 1 / tu.rate; const dmg = tu.dmg * (1 + .4 * (b.lvl - 1)) * (1 + .15 * up('torri')), hy = b.t === 'balestra' ? 4.1 : b.t === 'mitra' ? 1.9 : 1.6, nest = !!t.o, ty = (t.y || 0) + (nest ? 1.3 : (t.h || 1.6) * .55);
    const mx = b.x + Math.cos(b.ha) * 1.2, mz = b.z + Math.sin(b.ha) * 1.2;
    if (tu.k === 'freccia') { PROJ.push({ k:'freccia', x:mx, y:b.y + hy, z:mz, tgt:t, spd:36, dmg, life:2, vx:0, vy:0, vz:0 }); if (near(b.x, b.z, 30)) tone(700, .08, 'triangle', .03, 0, 300); }
    else if (tu.k === 'colpo') { const hit = rnd() < .9; tracer(mx, b.y + hy, mz, t.x, ty, t.z, 0xffe08a); if (hit) nest ? hurtNest(t, dmg) : hurtM(t, dmg, 'b', Math.cos(a) * .2, Math.sin(a) * .2); if (near(b.x, b.z, 30)) tone(800, .05, 'square', .025, 0, 120); }
    else { const d = Math.hypot(t.x - mx, t.z - mz), tt = Math.max(.4, d / 21), lx = t.x + (t.mv ? Math.cos(t.a) * t.mv * tt : 0), lz = t.z + (t.mv ? Math.sin(t.a) * t.mv * tt : 0), ly = hgt(lx, lz);
      PROJ.push({ k:'palla', x:mx, y:b.y + hy, z:mz, vx:(lx - mx) / tt, vz:(lz - mz) / tt, vy:(ly - b.y - hy) / tt + 7 * tt, dmg, splash:tu.splash, life:tt + .6 }); burst(mx, b.y + hy, mz, 0xdddddd, 6, 2); if (near(b.x, b.z, 40)) { tone(80, .35, 'sawtooth', .08); tone(140, .2, 'square', .05); } } } }
function boom(x, y, z, dmg, r) { burst(x, y + .3, z, 0xff8a3d, 22, 6); burst(x, y + .3, z, 0x555555, 12, 4); FLOAT.push({ x, y, z, boom:1, life:.45, r }); for (const m of MON) { if (m.dead) continue; const d = Math.hypot(m.x - x, m.z - z); if (d < r + m.r) hurtM(m, dmg * (1 - .5 * d / (r + m.r)), 'b', (m.x - x) / (d || 1), (m.z - z) / (d || 1)); }
  for (const k in nests) { const n = nests[k]; if (!n.dead && Math.hypot(n.x - x, n.z - z) < r + 1.5) hurtNest(n, dmg * .6); } if (near(x, z, 35)) { tone(55, .5, 'sawtooth', .1); if (R3) R3.shake = Math.max(R3.shake, .25); } }
function updProj(dt) { for (let i = PROJ.length - 1; i >= 0; i--) { const p = PROJ[i]; p.life -= dt; let done = p.life <= 0;
    if (p.k === 'freccia') { const t = p.tgt, alive = t && !(t.dead > 0 || t.dead === true); if (alive) { const tx = t.x, ty = (t.y || 0) + (t.o ? 1.3 : (t.h || 1.6) * .55), tz = t.z, dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, d = Math.hypot(dx, dy, dz);
        if (d < .7) { t.o ? hurtNest(t, p.dmg) : hurtM(t, p.dmg, 'b', dx / d * .3, dz / d * .3); done = true; } else { p.vx = dx / d * p.spd; p.vy = dy / d * p.spd; p.vz = dz / d * p.spd; } } else p.vy -= 12 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < hgt(p.x, p.z)) done = true; }
    else { p.vy -= (p.k === 'palla' ? 14 : 12) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const gy = hgt(p.x, p.z);
      if (p.k === 'palla') { if (p.y <= gy || done) { boom(p.x, Math.max(gy, p.y), p.z, p.dmg, p.splash); done = true; } }
      else { let hit = null; if (P.dead <= 0 && Math.hypot(P.x - p.x, P.z - p.z) < .9 && p.y > P.y && p.y < P.y + 2) hit = P; for (const u of TRP) if (!hit && !u.dead && Math.hypot(u.x - p.x, u.z - p.z) < .9 && p.y > u.y && p.y < u.y + 2) hit = u;
        const b = B.get(bk(cellOf(p.x), cellOf(p.z))); if (hit) { hit === P ? hurtP(p.dmg) : hurtU(hit, p.dmg); done = true; } else if (b && !b.d.trap && p.y < b.y + 2.6) { damageB(b, p.dmg); done = true; } else if (p.y <= gy) done = true;
        if (done) burst(p.x, p.y, p.z, 0x8bdc3a, 8, 2.5); } }
    if (done) PROJ.splice(i, 1); } }

/* ---------- ondate ---------- */
const prepTime = () => Math.round((S.wave === 1 ? 240 : 120 + Math.min(60, S.wave * 3)) * DIFF[S.diff].prep);
function waveList(w) { const df = DIFF[S.diff], inf = OUT.filter(o => outSt(o).st === 'inf').length, n = Math.round((3 + w * 2.4 + Math.min(10, inf) * .3) * df.k), q = [];
  for (let i = 0; i < n; i++) { const r = rnd(); let t = 'base'; if (w >= 2 && r < .28) t = 'corridore'; else if (w >= 3 && r > .8) t = 'bruto'; else if (w >= 5 && r > .64) t = 'sputo'; q.push({ t, elite:w >= 7 && rnd() < Math.min(.35, (w - 6) * .04) }); }
  for (let i = 0; i < Math.floor(w / 5); i++) q.splice(Math.floor(q.length * (.5 + i * .1)), 0, { t:'gigante' }); return q; }
function callWave() { if (S.phase !== 'prep') return; const bonus = Math.floor(S.timer / 4 * DIFF[S.diff].gold); if (bonus > 0) { give('oro', bonus); toast('Coraggio! +' + bonus + '🪙 per averla chiamata prima'); } startWave(); }
function startWave() { S.phase = 'ondata'; WV.q = waveList(S.wave); WV.n = WV.q.length; WV.gap = clamp(26 / WV.n, .25, 2); WV.t = 1; const nd = Math.min(4, 1 + Math.floor(S.wave / 4)), a0 = rnd() * TAU; WV.dirs = [];
  for (let i = 0; i < nd; i++) { let a = a0 + i * TAU / nd + (rnd() - .5) * .6; for (let k = 0; k < 12 && hgt(Math.cos(a) * 110, Math.sin(a) * 110) < WL + .5; k++) a += .3; WV.dirs.push(a); }
  build.on = false; buildUI(); banner('Ondata ' + S.wave + '!', WV.n + ' mostri' + (S.wave % 5 === 0 ? ' · arriva un GIGANTE' : '') + ' · da ' + nd + (nd > 1 ? ' direzioni' : ' direzione')); sfx.horn(); buzz(200); }
function spawnOne(e) { const a0 = WV.dirs[Math.floor(rnd() * WV.dirs.length)]; for (let k = 0; k < 10; k++) { const a = a0 + (rnd() - .5) * .5, r = 104 + rnd() * 20, x = Math.cos(a) * r, z = Math.sin(a) * r; if (hgt(x, z) > WL + .3 && !blocked(x, z, .8, 'm')) { addMon(e.t, x, z, { elite:e.elite }); return; } } }
function endWave() { const df = DIFF[S.diff], g = Math.round((25 + 12 * S.wave) * df.gold); give('oro', g); S.core.hp = Math.min(S.core.max, S.core.hp + S.core.max * .25);
  banner('Ondata ' + S.wave + ' respinta!', '+' + g + '🪙 · il falò si riprende un po\''); sfx.story(); S.wave++; S.phase = 'prep'; S.timer = prepTime();
  for (const o of OUT) { const st = outSt(o); if (st.st === 'lib' && S.wave >= st.back) { st.st = 'inf'; st.lvl++; toast('L\'avamposto ' + o.n + ' è stato rioccupato, più forte di prima'); if (R3) dirtyNear(o.x, o.z, 30); } }
  const b = best(); if (S.wave - 1 > (b.wave || 0)) try { localStorage.setItem(BEST, JSON.stringify({ wave:S.wave - 1, kills:S.kills, diff:S.diff })); } catch (e) {}
  regrow(); persist(); for (const m of MON) if (m.out < 0 && m.dead) m.dead = 9; }
function waveTick(dt) { if (S.phase === 'prep') { S.timer -= dt; if (S.timer <= 0) startWave(); }
  else if (S.phase === 'ondata') { WV.t -= dt; while (WV.q.length && WV.t <= 0) { spawnOne(WV.q.shift()); WV.t += WV.gap; } if (!WV.q.length && !MON.some(m => m.out < 0 && !m.dead)) endWave(); } }

/* ---------- avamposti ---------- */
function outpostTick() { for (const o of OUT) { const st = outSt(o), d = Math.hypot(o.x - P.x, o.z - P.z), dt2 = TRP.some(u => !u.dead && Math.hypot(o.x - u.x, o.z - u.z) < 120);
    if (st.st === 'inf' && !o.act && (d < 125 || dt2)) { o.act = true; const lvl = st.lvl, n = Math.min(16, 3 + lvl * 2); nests[o.id] = { o, x:o.x, y:o.h, z:o.z, hp:220 + 180 * lvl, max:220 + 180 * lvl, spawnT:8, dead:false, hitT:0 };
      for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = 5 + rnd() * 12, r2 = rnd(); const t = lvl >= 3 && r2 > .82 ? 'sputo' : lvl >= 2 && r2 > .66 ? 'bruto' : r2 > .45 ? 'corridore' : 'base'; addMon(t, o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, { out:o.id, lvl, elite:lvl >= 4 && rnd() < .25 }); } }
    else if (o.act && d > 175 && !dt2) { o.act = false; delete nests[o.id]; for (const m of MON) if (m.out === o.id) m.dead = 9; } } }
function nestTick(dt) { for (const k in nests) { const n = nests[k]; if (n.dead) continue; n.hitT -= dt; n.spawnT -= dt; if (n.spawnT <= 0) { n.spawnT = 9; const st = outSt(n.o), alive = MON.filter(m => m.out === n.o.id && !m.dead).length; if (alive < 4 + st.lvl * 2 && (Math.hypot(P.x - n.x, P.z - n.z) < 60 || TRP.some(u => !u.dead && Math.hypot(u.x - n.x, u.z - n.z) < 40))) { const a = rnd() * TAU; addMon(rnd() < .5 ? 'base' : 'corridore', n.x + Math.cos(a) * 2.5, n.z + Math.sin(a) * 2.5, { out:n.o.id, lvl:st.lvl }); burst(n.x, n.y + 1.5, n.z, 0xb26bff, 10, 3); } } } }
function clearOutpost(o) { const st = outSt(o), n = nests[o.id]; if (n) n.dead = true; st.st = 'lib'; st.back = S.wave + 4; const L = st.lvl, df = DIFF[S.diff];
  const loot = { ferro:Math.round(12 * L * df.gold), oro:Math.round(45 * L * df.gold), pietra:Math.round(18 * L), legno:Math.round(12 * L) }; for (const k in loot) give(k, loot[k]);
  burst(o.x, o.h + 1.5, o.z, 0xb26bff, 40, 7); banner('Avamposto ' + o.n + ' liberato!', costTxt(loot)); sfx.story(); buzz(150); if (S.target === o.id && S.order === 'attacca') { S.order = 'difendi'; toast('Le truppe tornano a difendere il fortino'); } if (S.target === o.id) S.target = -1; if (R3) dirtyNear(o.x, o.z, 30); persist(); }

/* ---------- comandi vari ---------- */
function cycleOrder() { const l = ['difendi', 'seguimi', 'attacca']; setOrder(l[(l.indexOf(S.order) + 1) % 3]); }
function setOrder(o) { if (o === 'attacca') { let tg = OUT[S.target]; if (!tg || outSt(tg).st !== 'inf') { tg = OUT.filter(q => outSt(q).st === 'inf').sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; S.target = tg ? tg.id : -1; } if (!tg) { toast('Nessun avamposto da attaccare'); return; } toast('Truppe all\'attacco: ' + tg.n + ' (' + Math.round(Math.hypot(tg.x - P.x, tg.z - P.z)) + ' m)'); }
  else toast(o === 'difendi' ? 'Truppe: difendete il fortino!' : 'Truppe: seguitemi!'); S.order = o; for (const u of TRP) u.think = 0; sfx.pick(); }
function context() { if (P.dead > 0 || build.on) return null; if (Math.hypot(P.x, P.z) < 7.8) return { k:'base', t:'Apri la base: truppe e Officina' };
  let cr = null; natAround(P.x, P.z, 3, n => { if (n.t === 'cassa' && Math.hypot(n.x - P.x, n.z - P.z) < 2.6) { cr = n; return false; } }); if (cr) return { k:'cassa', n:cr, t:'Apri la cassa' };
  let bb = null, bd = 3.2; const ci = cellOf(P.x), cj = cellOf(P.z); for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) { const b = B.get(bk(i, j)); if (!b || b.d.core) continue; const d = bDist(b, P.x, P.z) + Math.abs(angD(P.a, Math.atan2(b.z - P.z, b.x - P.x))) * .4; if (d < bd) { bd = d; bb = b; } }
  if (bb) { if (bb.hp < bb.max - 1) return { k:'ripara', b:bb, c:repairCost(bb), t:'Ripara ' + bb.d.n }; if (bb.lvl < 3) return { k:'migliora', b:bb, c:upCost(bb), t:'Migliora ' + bb.d.n + ' al livello ' + (bb.lvl + 1) }; return { k:'max', b:bb, t:bb.d.n + ' al massimo livello' }; }
  return null; }
function useAct() { if (mode !== 'play') return; const c = context(); if (!c) return;
  if (c.k === 'base') return openPanel(); if (c.k === 'cassa') return openCrate(c.n);
  if (c.k === 'ripara' || c.k === 'migliora') { if (!pay(c.c)) { toast('Ti servono ' + costTxt(c.c)); sfx.hurt(); return; } const b = c.b; if (c.k === 'migliora') { b.lvl++; b.max = b.d.hp * Math.pow(1.5, b.lvl - 1); b.dirty = true; toast(b.d.n + ' livello ' + b.lvl + '!'); } b.hp = b.max; burst(b.x, b.y + 1.5, b.z, 0xffe08a, 14, 3); sfx.place(); P.atk = .35; P.atkN++; } }

/* ---------- passo di simulazione ---------- */
function separate(list, wall) { for (let i = 0; i < list.length; i++) { const a = list[i]; if (a.dead) continue; for (let j = i + 1; j < list.length; j++) { const b = list[j]; if (b.dead) continue; const dx = b.x - a.x, dz = b.z - a.z, rr = a.r + b.r; if (dx > rr || dx < -rr || dz > rr || dz < -rr) continue; const d = Math.hypot(dx, dz); if (d >= rr || d < 1e-4) continue; const p = (rr - d) * .5, ux = dx / d * p, uz = dz / d * p;
    if (!wall || !blocked(a.x - ux, a.z - uz, a.r * .9, 'm')) { a.x -= ux; a.z -= uz; } if (!wall || !blocked(b.x + ux, b.z + uz, b.r * .9, 'm')) { b.x += ux; b.z += uz; } } } }
let sepT = 0, outT = 0;
function update(dt) { if (S.phase === 'fine') { for (const m of MON) if (!m.dead) { m.mv = 0; m.atk = Math.max(0, m.atk - dt); } return; }
  S.time += dt; updPlayer(dt); for (const m of MON) updMon(m, dt); for (const u of TRP) updTroop(u, dt); updB(dt); updProj(dt); waveTick(dt); nestTick(dt); outT -= dt; if (outT <= 0) { outT = .5; outpostTick(); }
  sepT -= dt; if (sepT <= 0) { sepT = .05; separate(MON, true); separate(TRP, false); }
  for (let i = MON.length - 1; i >= 0; i--) if (MON[i].dead > 2.6) MON.splice(i, 1);
  for (let i = TRP.length - 1; i >= 0; i--) { const u = TRP[i]; if (u.dead > 3 && !u.pal) { TRP.splice(i, 1); reindex(); } }
  for (let i = FLOAT.length - 1; i >= 0; i--) { const f = FLOAT[i]; f.life -= dt; f.y += dt * (f.boom ? 0 : 1.3); if (f.life <= 0) FLOAT.splice(i, 1); }
  for (let i = PARTS.length - 1; i >= 0; i--) { const p = PARTS[i]; p.life -= dt; p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.life <= 0) PARTS.splice(i, 1); }
  for (let i = TRACE.length - 1; i >= 0; i--) if ((TRACE[i].t -= dt) <= 0) TRACE.splice(i, 1);
  if (CORE.hitT > 0) CORE.hitT -= dt;
  saveT += dt; if (saveT > 20 && S.phase === 'prep') { saveT = 0; persist(); }
  tipT -= dt; if (tipT <= 0) { tipT = 9; tips(); } }
const TIPS = [() => 'Colpisci gli alberi con la mazza per avere 🪵 legno, le rocce per 🪨 pietra', () => 'Premi ' + (dev === 'touch' ? '🔨 Costruisci' : keyName(opt.kb.build)) + ' e piazza muri e una torre balestra vicino al falò', () => 'Nella 🏰 Base arruola un ⛏️ Raccoglitore: porta materiali da solo', () => 'Gli avamposti 🔴 sulla mappa sono pieni di ⚙️ ferro e oro. Ci vai tu o mandi le truppe con Attacca', () => 'Quando sei pronto chiama l\'ondata: più tempo avanza, più oro ricevi'];
function tips() { if (S.wave > 1 || S.tips >= TIPS.length || S.phase !== 'prep') return; toast(TIPS[S.tips++](), 6); }
