/* ================= GIOCO: eroe, armi, veicoli, mostri, mercenari, torri, ondate, città e avamposti ================= */
let mode = 'title';
const P = { x:0, y:3, z:10, vx:0, vz:0, vy:0, a:-Math.PI / 2, p:-.3, ma:-Math.PI / 2, hp:100, max:100, cd:0, rl:0, dash:0, dd:0, dcd:0, inv:0, run:false, spd:0, ground:true, dead:0, hurtT:0, atk:0, atkN:0, shootT:0, r:.4, h:1.78, air:0, veh:null, tele:0 };
const MON = [], TRP = [], PROJ = [], FLOAT = [], PARTS = [], TRACE = [], NATG = [], BLIST = [], BGONE = [], VEH = [];
const WV = { q:[], t:0, gap:1, dirs:[], n:0 };
const nests = {};
let resDirty = true, invDirty = true, saveT = 0, CORE = null, ARM = null, tipT = 0;
const build = { on:false, sel:'muro', i:0, j:0, ok:false, why:'' };
const near = (x, z, r) => Math.hypot(x - P.x, z - P.z) < (r || 32);
const bDist = (b, x, z) => { const h = b.t === 'palazzo' ? 4.5 : 1.5; return Math.hypot(Math.max(Math.abs(x - b.x) - h, 0), Math.max(Math.abs(z - b.z) - h, 0)); };
const atBase = () => Math.hypot(P.x, P.z) < terr() + 6;
const isDead = t => t.dead > 0 || t.dead === true;
function floatTxt(x, y, z, t, c, big) { FLOAT.push({ x, y, z, t, c:c || '#fff', life:1.1, big }); if (FLOAT.length > 60) FLOAT.shift(); }
function burst(x, y, z, c, n, sp) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, v = (sp || 4) * (.4 + rnd()); PARTS.push({ x, y, z, vx:Math.cos(a) * v, vy:2 + rnd() * (sp || 4), vz:Math.sin(a) * v, life:.5 + rnd() * .5, c }); } if (PARTS.length > 350) PARTS.splice(0, PARTS.length - 350); }
function tracer(x1, y1, z1, x2, y2, z2, c) { TRACE.push({ x1, y1, z1, x2, y2, z2, t:.07, c:c || 0xfff2a0 }); if (TRACE.length > 60) TRACE.shift(); }

/* ---------- partita ---------- */
function startGame(s) { S = s; SEED = S.seed; genWorld(); NC.clear(); B.clear(); BLIST.length = 0; MON.length = 0; TRP.length = 0; PROJ.length = 0; FLOAT.length = 0; PARTS.length = 0; TRACE.length = 0; NATG.length = 0; VEH.length = 0;
  for (const k in nests) delete nests[k]; for (const o of OUT) o.act = false; for (const t of TOWNS) t.act = false; invFix(); RR = null; MIS = null; palPick = false; if (!S.raid) S.raid = {}; if (!S.mis) S.mis = {}; if (S.pm === 'vai' && !S.pp) S.pm = 'segui';
  CORE = { t:'palazzo', d:BD.palazzo, i:0, j:0, x:0, z:0, y:3, lvl:1, bld:1, dirty:true }; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) B.set(bk(i, j), CORE);
  ARM = { t:'armeria', d:BD.armeria, i:-3, j:0, x:-9, z:0, y:hgt(-9, 0), lvl:1, bld:1 }; B.set(bk(-3, 0), ARM);
  for (const b of S.blds) addBld(b.t, b.i, b.j, b.lvl, b.hp);
  if (S.phase !== 'prep') { S.phase = 'prep'; S.timer = 60; }
  P.max = 100 + 25 * up('vita'); P.hp = P.max; P.dead = 0; P.veh = null; P.tele = 0; P.x = S.px; P.z = S.pz; P.y = standY(P.x, P.z); P.vx = P.vz = P.vy = 0; P.a = Math.atan2(-P.z, -P.x); P.ma = P.a; P.p = -.3; CY = -Math.PI / 2;
  for (const t of S.troops) if (LINES[t.t]) addTroop(t.t, rnd() * 8 - 4, 7 + rnd() * 3, t.hp); addTroop('compagno', 2.5, 11);
  for (const v of S.veh) addVeh(v.k, v.x, v.z, v.a);
  build.on = false; resDirty = invDirty = true; resetScene(); }
function gameOver() { if (S.phase === 'fine') return; S.phase = 'fine'; const b = best(), rec = S.wave > (b.wave || 0); if (rec) try { localStorage.setItem(BEST, JSON.stringify({ wave:S.wave, kills:S.kills, diff:S.diff })); } catch (e) {}
  try { localStorage.removeItem(SAVE); } catch (e) {} sfx.horn(); setTimeout(() => showOver(rec), 1600); }

/* ---------- palazzo ---------- */
function palUp(viaWaves) { const n = S.pal.lvl + 1, L = PAL[n]; if (!L) return; if (!atBase()) return toast('Torna alla base per migliorare il palazzo');
  if (viaWaves) { if (S.wave - 1 < L.w) return toast('Servono ' + L.w + ' ondate superate (sei a ' + (S.wave - 1) + ')'); } else if (!pay(L.c)) return toast('Ti mancano materiali');
  S.pal.lvl = n; S.pal.hp = L.hp; CORE.dirty = true; banner(PALN[n] + '!', 'Palazzo livello ' + n + ' · il territorio si allarga'); burst(0, 8, 0, 0xffc53d, 40, 7); sfx.story(); persist(); }

/* ---------- costruzioni ---------- */
function bMax(b) { return b.d.hp * TMUL.hp[b.lvl - 1]; }
function addBld(t, i, j, lvl, hp) { const d = BD[t], b = { t, d, i, j, lvl:lvl || 1, x:i * G, z:j * G, y:0, hp:0, max:0, cd:rnd(), ha:Math.atan2(j, i), tgt:null, think:0, bld:1, hitT:0 };
  b.max = bMax(b); b.hp = hp != null ? Math.min(hp, b.max) : b.max; b.y = Math.min(hgt(b.x - 1.4, b.z - 1.4), hgt(b.x + 1.4, b.z - 1.4), hgt(b.x - 1.4, b.z + 1.4), hgt(b.x + 1.4, b.z + 1.4), hgt(b.x, b.z));
  B.set(bk(i, j), b); BLIST.push(b); b.dirty = true; return b; }
function damageB(b, dmg) { if (b.dead) return; if (b.d.core) { S.pal.hp -= dmg; CORE.hitT = .25; if (S.pal.hp <= 0) { S.pal.hp = 0; gameOver(); } return; } b.hp -= dmg; b.hitT = .2; if (b.hp <= 0) destroyB(b, true); }
function destroyB(b, broken) { if (b.dead) return; b.dead = true; B.delete(bk(b.i, b.j)); const k = BLIST.indexOf(b); if (k >= 0) BLIST.splice(k, 1); BGONE.push(b);
  burst(b.x, b.y + 1.2, b.z, b.t === 'muro' && b.lvl > 1 || b.d.tur && b.t !== 'balestra' ? 0x9aa3ad : 0xb7793f, 22, 5); if (broken) { if (near(b.x, b.z, 40)) sfx.hit(); if (b.d.tur || b.t === 'caserma') toast(bName(b) + ' distrutta!'); } }
function buildList() { return BORDER.filter(t => !BD[t].w || S.wave >= BD[t].w).concat(['demolisci']); }
function toggleBuild() { if (P.dead > 0 || P.veh) return; if (MIS) return throwStone(); build.on = !build.on; if (build.on && !buildList().includes(build.sel)) build.sel = 'muro'; buildUI(); sfx.pick(); }
function buildStep(k) { const l = buildList(); build.sel = l[(l.indexOf(build.sel) + k + l.length) % l.length]; buildUI(); }
function canBuild(i, j, t) { const x = i * G, z = j * G, ex = B.get(bk(i, j));
  if (t === 'demolisci') return ex && !ex.d.core ? '' : 'Niente da demolire qui';
  if (ex) return 'Casella occupata'; if (Math.hypot(x, z) > terr()) return 'Fuori dal territorio: migliora il palazzo';
  const hs = [hgt(x - 1.4, z - 1.4), hgt(x + 1.4, z - 1.4), hgt(x - 1.4, z + 1.4), hgt(x + 1.4, z + 1.4)]; if (Math.min(...hs) < WL + .2) return 'Qui c\'è acqua'; if (Math.max(...hs) - Math.min(...hs) > 2.4) return 'Terreno troppo ripido';
  let tree = false; natAround(x, z, 3, n => { if (Math.abs(n.x - x) < 1.5 + NT[n.t].r * n.s && Math.abs(n.z - z) < 1.5 + NT[n.t].r * n.s) { tree = true; return false; } }); if (tree) return 'C\'è un albero o una roccia: abbattili prima';
  const inCell = e => Math.abs(e.x - x) < 1.5 + (e.r || .4) && Math.abs(e.z - z) < 1.5 + (e.r || .4); if (inCell(P) && !BD[t].trap) return 'Ci sei tu in mezzo: spostati'; if (MON.some(m => !m.dead && inCell(m))) return 'Un mostro è in mezzo'; if (VEH.some(v => inCell(v))) return 'C\'è un veicolo';
  return canPay(BD[t].c) ? '' : 'Mancano: ' + costTxt(Object.fromEntries(Object.entries(BD[t].c).filter(([k, v]) => have(k) < v).map(([k, v]) => [k, v - have(k)]))); }
function buildSpot() { if (ALTO() && dev === 'kb' && mouse.on && R3) { const g = screenToGround(mouse.x, mouse.y); if (g && Math.hypot(g[0] - P.x, g[1] - P.z) < 16) { build.i = cellOf(g[0]); build.j = cellOf(g[1]); build.why = canBuild(build.i, build.j, build.sel); build.ok = !build.why; return; } } const d = ALTO() ? 4.6 : clamp(4.6 + (P.p + .3) * 11, 3.2, 11); build.i = cellOf(P.x + Math.cos(P.a) * d); build.j = cellOf(P.z + Math.sin(P.a) * d); build.why = canBuild(build.i, build.j, build.sel); build.ok = !build.why; }
function placeNow() { buildSpot(); if (!build.ok) { toast(build.why); sfx.hurt(); return; }
  if (build.sel === 'demolisci') { const b = B.get(bk(build.i, build.j)), back = scaleC(b.d.c, .5 * (b.hp / b.max)); for (const k in back) give(k, back[k]); destroyB(b, false); toast('Demolito: ti torna ' + (costTxt(back) || 'poco')); return; }
  pay(BD[build.sel].c); const b = addBld(build.sel, build.i, build.j); burst(b.x, b.y + .3, b.z, 0xe8d7b0, 14, 3); sfx.place(); buzz(15); P.atk = .35; P.atkN++; }
function repairCost(b) { const miss = b.max - b.hp, k = b.lvl > 1 || b.t === 'mitra' || b.t === 'cannone' || b.t === 'mortaio' ? 'pietra' : 'legno'; return { [k]:Math.max(1, Math.ceil(miss / 45)) }; }
const upCost = b => Object.assign({}, BD[b.t].up[b.lvl - 1], { pl:b.lvl + 1 });

/* ---------- natura, casse e saccheggio ---------- */
function hitNat(n, pow) { if (n.cut || !NT[n.t].res) return 0; n.hp -= pow; n.shake = .25; burst(n.x, n.y + 1.2, n.z, n.t === 'roccia' ? 0xb0b6bd : 0x9b6b3c, 6, 3); let g = 2;
  if (n.hp <= 0) { n.cut = true; S.cut[n.id] = S.wave; g += 6; NATG.push(n); if (near(n.x, n.z)) sfx.pop(); } else if (near(n.x, n.z)) sfx.dig(); return g; }
function weaponDrop(city, shop) { const r = rnd(), ws = [['pistola', .12], ['revolver', .08], ['smg', .1], ['pompa', .08], ['ak', .08], ['cecchino', .05], ['lmg', .04], ['arco', .07], ['xbow', .06], ['coltello', .07], ['spada', .07], ['ascia', .06], ['lancia', .05], ['martello', .04], ['katana', .03]]; let a = 0, id = 'pistola'; for (const [k, p] of ws) { a += p; if (r < a) { id = k; break; } }
  const q = rnd(), rr = q < (shop ? .15 : city ? .07 : .03) ? 2 : q < (shop ? .5 : city ? .32 : .2) ? 1 : 0; return [id, rr]; }
function lootGive(list, x, y, z) { const txt = []; for (const [k, n, r] of list) { if (isWeap(k)) { addItem(k, 1, r); txt.push(RAR[r].n + ' ' + IT[k].n); } else { give(k, n); txt.push('+' + n + ' ' + nameOf(k).toLowerCase()); } }
  floatTxt(x, y + 1.8, z, txt.slice(0, 3).join(' · '), '#ffe08a', 1); if (txt.length) toast('Trovato: ' + txt.join(', '), 3.5); burst(x, y + .8, z, 0xffd34d, 14, 4); sfx.story(); }
function rollLoot(k, city) { const L = [], q = (id, a, b, p) => { if (rnd() < p) L.push([id, a + Math.floor(rnd() * (b - a + 1))]); }, cm = city ? 1.4 : 1;
  if (k === 'armadio') { q('benda', 1, 2, .5); q('am_leg', 10, 30, .5); q('chiodi', 3, 8, .45); q('oro', 8, 25, .7); q('am_pal', 4, 10, .2); q('medikit', 1, 1, .07 * cm); q('ingranaggi', 1, 2, .15); }
  else if (k === 'cassa') { q('am_leg', 15, 40, .4); q('am_fuc', 15, 40, .35 * cm); q('am_pal', 6, 14, .3); q('am_cec', 3, 8, .12 * cm); q('polvere', 2, 6, .45); q('ingranaggi', 1, 3, .35); q('oro', 15, 40, .6); if (rnd() < .22 * cm) L.push([...weaponDrop(city)].reduce((a, v, i) => (i ? a.push(1, v) : a.push(v), a), [])); }
  else if (k === 'auto') { q('ferro', 4, 10, .9); q('ingranaggi', 1, 3, .5); q('circuiti', 1, 1, .18 * cm); q('polvere', 1, 4, .3); q('piastre', 1, 2, .25 * cm); }
  else if (k === 'negozio') { const [id, r] = weaponDrop(true, true); L.push([id, 1, r]); q('am_leg', 30, 60, .8); q('am_fuc', 30, 60, .6); q('am_cec', 5, 10, .4); q('medikit', 1, 2, .5); }
  if (!L.length) L.push(['oro', 5 + Math.floor(rnd() * 10)]); return L; }
function openLoot(l, t) { if (S.open[l.id] != null) return; S.open[l.id] = S.wave; if (R3 && t) R3.tdirty.add(t.id); P.atk = .35; P.atkN++; lootGive(rollLoot(l.k, t && t.city), l.x, l.y, l.z); }
function openCrate(n) { if (n.cut) return; n.cut = true; S.open[n.id] = 1; NATG.push(n); const d = Math.hypot(n.x, n.z); lootGive([['oro', Math.round((14 + rnd() * 22) * (1 + d / 500))], ['ferro', Math.round(2 + rnd() * 4 + d / 180)], ...(rnd() < .5 ? [['polvere', 2 + Math.floor(rnd() * 3)]] : []), ...(rnd() < .3 ? [weaponDrop(false).reduce((a, v, i) => (i ? a.push(1, v) : a.push(v), a), [])] : [])], n.x, n.y, n.z); }
function regrow() { for (const id in S.cut) if (S.wave - S.cut[id] >= 3) { delete S.cut[id]; const k = id.slice(0, id.indexOf(':')), d = NC.get(k); if (d) { const n = d.find(q => q.id === id); if (n) { n.cut = false; n.hp = NT[n.t].hp; } } if (R3) R3.dirty.add(k); }
  for (const id in S.open) if (id[0] === 't' && S.wave - S.open[id] >= 3) { delete S.open[id]; if (R3) R3.tdirty.add(+id.slice(1, id.indexOf(':'))); } }

/* ---------- armi dell'eroe: una corpo a corpo e una a distanza, come in Dungeons ---------- */
function curM() { const it = S.eq.m || { id:'mazza', r:0 }; return { g:IT[it.id].g, it, k:RAR[it.r || 0].k }; }
function curR() { const it = S.eq.r; return it ? { g:IT[it.id].g, it, k:RAR[it.r || 0].k } : { g:null, it:null, k:1 }; }
const gunOn = () => !!S.eq.r && (P.shootT > 0 || P.rl > 0 || aim);
function reload() { const w = curR(); if (!w.g || !w.g.mag || P.rl > 0 || w.it.m >= w.g.mag) return; if (!countItem(w.g.am)) { toast('Niente ' + IT[w.g.am].n.toLowerCase() + ': trovale in città o comprale all\'armeria'); return; } P.rl = w.g.rl; P.shootT = w.g.rl + .2; tone(300, .1, 'square', .04); tone(500, .1, 'square', .04, w.g.rl * .8); }
function jump() { if (P.veh || P.dead > 0 || !P.ground || P.dash > 0) return; P.vy = 7.6; P.ground = false; sfx.pop(); }
function dodge() { if (P.veh || P.dead > 0 || P.dcd > 0) return; const [mx, mz] = moveVec(); P.dd = Math.hypot(mx, mz) > .2 ? Math.atan2(mz, mx) : P.ma; P.dash = .32; P.inv = .45; P.dcd = 1.1; P.ma = P.dd; sfx.pick(); }
function useHeal(id) { if (P.dead > 0) return; if (P.hp >= P.max) { toast('Sei già in forma'); return; } id = id || (P.max - P.hp > 60 && countItem('medikit') ? 'medikit' : countItem('benda') ? 'benda' : countItem('medikit') ? 'medikit' : null); if (!id || !takeItem(id, 1)) { toast('Non hai bende né medikit'); return; } P.hp = Math.min(P.max, P.hp + IT[id].hp); floatTxt(P.x, P.y + 2.2, P.z, '+' + IT[id].hp + ' vita', '#7af0a3'); sfx.story(); }
/* dove mira l'eroe: col mouse verso il cursore, altrimenti verso dove è girato */
function aimAngle() { if (ALTO() && dev === 'kb' && mouse.on && R3) { const g = screenToGround(mouse.x, mouse.y); if (g && Math.hypot(g[0] - P.x, g[1] - P.z) > .8) return Math.atan2(g[1] - P.z, g[0] - P.x); } return ALTO() ? P.ma : P.a; }
function autoTarget(a, rng, cone) { let best = null, bs = 1e9; for (const m of MON) { if (m.dead) continue; const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz); if (d > rng) continue; const da = Math.abs(angD(a, Math.atan2(dz, dx))); if (da > cone && d > 2.2) continue; const sc = d * (1 + da * 2); if (sc < bs) { bs = sc; best = m; } }
  for (const k in nests) { const n = nests[k]; if (n.dead) continue; const d = Math.hypot(n.x - P.x, n.z - P.z); if (d < rng && Math.abs(angD(a, Math.atan2(n.z - P.z, n.x - P.x))) < cone && d * 1.5 < bs) { bs = d * 1.5; best = n; } } return best; }
function attack(press) { if (mode !== 'play' || P.dead > 0 || P.veh) return; if (build.on) { if (press) placeNow(); return; } if (P.cd > 0) return; melee(); }
function shoot(press) { if (mode !== 'play' || P.dead > 0 || P.veh || build.on) return; const w = curR(); if (!w.g) { if (press) toast('Nessuna arma a distanza: equipaggiala dallo zaino'); return; } if (P.cd2 > 0 || P.rl > 0) return; fire(w); }
function melee() { const w = curM(), g = w.g; const td = takedownTarget(); if (td) { P.cd = .6; P.atk = .5; P.atkN++; P.stab = .5; P.ma = Math.atan2(td.z - P.z, td.x - P.x); hurtM(td, 9999, 'p', 0, 0, true); floatTxt(td.x, td.y + 2.4, td.z, 'Silenzioso!', '#bff5cf'); tone(180, .1, 'triangle', .04); return; } if (MIS) makeNoise(P.x, P.z, 4); let a = ALTO() ? aimAngle() : P.a; if (ALTO()) { const t = autoTarget(a, g.rng + 2, dev === 'kb' ? .6 : 1.3); if (t) a = Math.atan2(t.z - P.z, t.x - P.x); }
  const fx = Math.cos(a), fz = Math.sin(a), dmg = g.dmg * w.k * (1 + .25 * up('mazza')); P.cd = g.cd; P.atk = Math.min(.42, g.cd); P.atkN++; P.ma = a; P.shootT = 0; tone(240, .08, 'triangle', .04, 0, 120); let hit = 0;
  for (const m of MON) { if (m.dead) continue; const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz); if (d > g.rng + m.r || Math.abs(m.y - P.y) > 2.5) continue; if ((dx * fx + dz * fz) / (d || 1) < g.cone && d > m.r + .7) continue; hurtM(m, dmg, 'p', fx * (g.kb || 1), fz * (g.kb || 1)); hit++; }
  for (const k in nests) { const n = nests[k]; if (!n.dead && Math.hypot(n.x - P.x, n.z - P.z) < g.rng + 1.5) { hurtNest(n, dmg); hit++; } }
  if (hit) { sfx.hit(); buzz(20); if (g.kb) R3 && (R3.shake = .12); return; }
  let bn = null, bd = 9; natAround(P.x + fx, P.z + fz, 3, n => { if (!NT[n.t].res) return; const d = Math.hypot(n.x - P.x - fx * 1.1, n.z - P.z - fz * 1.1) - NT[n.t].r * n.s; if (d < bd) { bd = d; bn = n; } });
  if (bn && bd < 1.5) { const k = NT[bn.t].res, mult = k === 'legno' ? g.wood || 1 : g.stone || 1, gg = hitNat(bn, (1 + up('mazza') * .25) * mult); if (gg) { const q = Math.round(gg * (mult > 1 ? 1.5 : 1)) + (up('mazza') >> 1); give(k, q); floatTxt(bn.x, bn.y + 2.4, bn.z, '+' + q + ' ' + nameOf(k).toLowerCase(), '#ffe08a'); } } }
function rayHit(dx, dy, dz, ox_, oy, oz) { let best = null, bt = 140, head = false, bn = null;
  const test = (cx, cy, cz, r) => { const vx = cx - ox_, vy = cy - oy, vz = cz - oz, t = vx * dx + vy * dy + vz * dz; if (t < 0 || t > bt) return false; const d2 = vx * vx + vy * vy + vz * vz - t * t; if (d2 < r * r) { bt = t; return true; } return false; };
  for (const m of MON) { if (m.dead || Math.abs(m.x - P.x) > 140 || Math.abs(m.z - P.z) > 140) continue; if (test(m.x, m.y + m.h * .45, m.z, m.r + .3)) { best = m; head = false; bn = null; } if (test(m.x, m.y + m.h * .86, m.z, m.r * .75 + .1)) { best = m; head = true; bn = null; } }
  for (const k in nests) { const n = nests[k]; if (!n.dead && test(n.x, n.y + 1.3, n.z, 1.6)) { bn = n; best = null; } }
  for (let s = 2; s < bt; s += 2) { const x = ox_ + dx * s, z = oz + dz * s, y = oy + dy * s; if (y < hgt(x, z) || staticAt(x, z, 0, y)) { if (s < bt) { bt = s; best = null; bn = null; } break; } }
  return { m:best, head, n:bn, t:bt }; }
function fire(w) { const g = w.g, it = w.it; if (g.mag) { if (it.m <= 0) return reload(); it.m--; } else if (!takeItem(g.am, 1)) { toast('Niente ' + IT[g.am].n.toLowerCase()); return; }
  P.cd2 = g.cd; P.shootT = .9; P.shN = (P.shN || 0) + 1; invDirty = true; if (MIS) makeNoise(P.x, P.z, g.arrow ? 4 : 22);
  /* direzione: dall'alto mira da sola al mostro più vicino nella direzione scelta; dietro le spalle segue il mirino */
  let a = aimAngle(), ox_ = P.x, oy = P.y + 1.35, oz = P.z, bdx, bdy, bdz;
  if (ALTO()) { const t = autoTarget(a, g.zoom ? 60 : 34, dev === 'kb' ? .3 : .8); if (t) { a = Math.atan2(t.z - P.z, t.x - P.x); const ty = (t.y || 0) + (t.o ? 1.3 : (t.h || 1.6) * .55), d = Math.hypot(t.x - P.x, ty - oy, t.z - P.z); bdx = (t.x - P.x) / d; bdy = (ty - oy) / d; bdz = (t.z - P.z) / d; } else { bdx = Math.cos(a); bdy = 0; bdz = Math.sin(a); } }
  else { ox_ = CAM.x; oy = CAM.y; oz = CAM.z; bdx = CAM.dx; bdy = CAM.dy; bdz = CAM.dz; a = P.a; }
  P.ma = a; const fa = a + .25, mx = P.x + Math.cos(fa) * .5, mz = P.z + Math.sin(fa) * .5, my = P.y + 1.35;
  const pel = g.pel || 1, sp = (g.spr || .01) * (aim ? .35 : 1) * (P.spd > 3 ? 1.6 : 1), dmg = g.dmg * w.k * (1 + .15 * up('armi')); let any = null;
  if (g.arrow) { const l = g.spd; PROJ.push({ k:'pfreccia', x:mx, y:my, z:mz, vx:bdx * l, vy:bdy * l + 1.2, vz:bdz * l, dmg, pierce:g.pierce, life:1.6, hit:new Set() }); tone(620, .12, 'triangle', .05, 0, 240); return; }
  for (let q = 0; q < pel; q++) { let dx = bdx + (rnd() - .5) * sp * 2, dy = bdy + (rnd() - .5) * sp * 2, dz = bdz + (rnd() - .5) * sp * 2; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    const h = rayHit(dx, dy, dz, ox_, oy, oz), tx = h.m ? h.m.x : ox_ + dx * h.t, ty = h.m ? h.m.y + h.m.h * (h.head ? .86 : .5) : oy + dy * h.t, tz = h.m ? h.m.z : oz + dz * h.t;
    if (q < 3) tracer(mx, my, mz, tx, ty, tz, g.zoom ? 0xffffff : 0xfff2a0);
    if (h.m) { hurtM(h.m, dmg * (h.head ? (g.zoom ? 2.5 : 1.6) : 1), 'p', dx * (pel > 1 ? .3 : 1), dz * (pel > 1 ? .3 : 1)); if (h.head) any = h.m; } else if (h.n) hurtNest(h.n, dmg); else if (q === 0) burst(tx, ty, tz, 0xd8cdb5, 3, 1.5); }
  if (any) floatTxt(any.x, any.y + any.h + .6, any.z, 'TESTA!', '#ff6464');
  tone(g.zoom ? 260 : g.pel ? 180 : g.auto ? 700 : 520, g.zoom ? .3 : .09, 'square', .05, 0, 60); tone(90, .15, 'sawtooth', g.pel || g.zoom ? .09 : .05); if (g.zoom || g.pel) R3 && (R3.shake = .12);
  if (g.mag && it.m <= 0) reload(); }
function hurtP(dmg) { if (P.inv > 0 || P.dead > 0) return; if (P.veh) dmg *= .5; P.hp -= dmg; P.hurtT = 5; if (P.tele > 0) { P.tele = 0; toast('Teletrasporto interrotto!'); } hurtFlash(); sfx.hurt(); buzz(40);
  if (P.hp <= 0) { P.hp = 0; if (P.veh) leaveVeh(true); P.dead = MIS ? 2.2 : 6; const lost = MIS ? 0 : Math.floor(S.res.oro * .1); S.res.oro -= lost; resDirty = true; build.on = false; buildUI(); banner('Sei a terra!', 'Torni al palazzo tra poco' + (lost ? ' · perdi ' + lost + ' oro' : '')); } }
function respawn() { if (MIS) { endMission(false, 'Sei caduto'); P.hp = P.max; P.inv = 2; return; } P.x = 0; P.z = 8; P.y = standY(0, 8); P.vx = P.vz = 0; P.hp = P.max; P.inv = 2; P.a = Math.PI / 2; }
function goHome() { if (P.dead > 0 || P.tele > 0 || mode !== 'play') return; if (MIS) return toast('Esci prima dalla missione'); if (P.veh) return toast('Scendi dal mezzo per teletrasportarti'); if (Math.hypot(P.x, P.z) < 12) return toast('Sei già alla base'); P.tele = 2.2; toast('Teletrasporto alla base… resta fermo'); tone(300, 2, 'sine', .04, 0, 900); }
function updPlayer(dt) {
  P.cd -= dt; P.dcd -= dt; P.inv -= dt; P.atk = Math.max(0, P.atk - dt); P.shootT -= dt; P.stab = Math.max(0, (P.stab || 0) - dt);
  if (P.dead > 0) { P.dead -= dt; P.vx = P.vz = 0; if (P.dead <= 0) respawn(); return; }
  const w = curR(); P.cd2 -= dt; if (P.rl > 0) { P.rl -= dt; if (P.rl <= 0 && w.it) { const k = Math.min(w.g.mag - w.it.m, countItem(w.g.am)); takeItem(w.g.am, k); w.it.m += k; invDirty = true; } }
  if (P.hurtT > 0) P.hurtT -= dt; else P.hp = Math.min(P.max, P.hp + 2 * dt);
  aim = !ALTO() && !!(hold.r || hold.ks || hold.pr || hold.sh) && !!S.eq.r;
  if (pad.ax || pad.ay) { if (ALTO()) CY += pad.ax * 2.2 * opt.sens * dt; else { P.a += pad.ax * 2.7 * opt.sens * dt * (aim ? .5 : 1); P.p = clamp(P.p - pad.ay * 1.9 * opt.sens * dt * (opt.inv ? -1 : 1), -1.2, .6); } }
  if (ALTO() && !P.veh) { if (keys[opt.kb.camL]) CY -= 1.8 * dt; if (keys[opt.kb.camR]) CY += 1.8 * dt; P.a = aimAngle(); }
  if (P.veh) return updVeh(dt);
  if (P.tele > 0) { P.tele -= dt; if (P.spd > 2.5) { P.tele = 0; toast('Teletrasporto annullato: ti sei mosso'); } else { if (rnd() < .5) burst(P.x, P.y + rnd() * 2, P.z, 0x9fd8ff, 1, 1); if (P.tele <= 0) { burst(P.x, P.y + 1, P.z, 0x9fd8ff, 20, 4); respawn(); P.hp = Math.max(P.hp, 1); burst(P.x, P.y + 1, P.z, 0x9fd8ff, 20, 4); sfx.story(); } } }
  const [mx, mz] = moveVec(), m = Math.hypot(mx, mz), wt = wet(P.x, P.z);
  P.run = !!(keys[opt.kb.sprint] || pad.sprint || (joy.on && m > .97)) && m > .3 && !aim; P.sneak = !!MIS && !P.run; P.thr = Math.max(0, (P.thr || 0) - dt);
  if (P.hidden) { if (m > .3) { P.hidden = null; toast('Sei uscito dal nascondiglio'); } else { P.vx = P.vz = 0; P.spd = 0; return; } }
  let top = (MIS ? (P.run ? 5.4 : 2.8) : P.run ? 6.7 : 4.2) * (wt ? .55 : 1) * (aim ? .6 : 1) * (build.on ? .85 : 1), tx = mx * top, tz = mz * top;
  if (P.dash > 0) { P.dash -= dt; tx = Math.cos(P.dd) * 11; tz = Math.sin(P.dd) * 11; }
  const acc = P.dash > 0 ? 30 : P.ground ? (m > .05 ? 11 : 14) : 3.5, k = 1 - Math.exp(-acc * dt);
  P.vx += (tx - P.vx) * k; P.vz += (tz - P.vz) * k; P.spd = Math.hypot(P.vx, P.vz);
  moveXZ(P, P.vx * dt, P.vz * dt, P.r, 'p');
  const gy = standY(P.x, P.z); P.vy -= 22 * dt; P.y += P.vy * dt;
  if (P.y <= gy || (P.vy <= 0 && P.y - gy < .35)) { if (!P.ground && P.air > .35) burst(P.x, gy + .1, P.z, 0xe8d7b0, 5, 2); P.y = gy; P.vy = 0; P.ground = true; P.air = 0; } else { P.ground = false; P.air += dt; }
  const want = ALTO() ? (P.shootT > 0 || P.atk > 0 || (build.on && dev === 'kb') ? P.ma : P.spd > .6 ? Math.atan2(P.vz, P.vx) : P.ma) : (P.shootT > 0 || aim || build.on ? P.a : P.spd > .6 ? Math.atan2(P.vz, P.vx) : P.ma); if (ALTO() && build.on && dev === 'kb') P.ma = P.a; P.ma += angD(P.ma, want) * Math.min(1, (P.dash > 0 ? 20 : 11) * dt);
  if ((hold.a || hold.p || hold.atk || hold.k) && !build.on) attack(false); if ((hold.r || hold.pr || hold.sh || hold.ks) && !build.on) shoot(false); }

/* ---------- veicoli: auto ed elicottero ---------- */
function addVeh(k, x, z, a) { const v = { k, x, z, a:a || 0, y:standY(x, z), spd:0, vx:0, vz:0, alt:0, rot:0, r:k === 'auto' ? 1.4 : 2.2 }; VEH.push(v); return v; }
function enterVeh(v) { if (P.veh || P.dead > 0) return; build.on = false; buildUI(); P.veh = v; v.spd = 0; P.inv = 0; toast(v.k === 'auto' ? 'In auto! ' + (dev === 'kb' ? 'WASD per guidare, ' + keyName(opt.kb.use) + ' per scendere' : 'Levetta per guidare') : 'In elicottero! ' + (dev === 'kb' ? keyName(opt.kb.jump) + ' sali, ' + keyName(opt.kb.dodge) + ' scendi' : 'Su e Giù per l\'altezza'), 4); sfx.pick(); }
function leaveVeh(force) { const v = P.veh; if (!v) return; if (v.k === 'elicottero' && v.alt > 1.2 && !force) { toast('Atterra prima di scendere'); return; } P.veh = null; const a = v.a + Math.PI / 2; let x = v.x + Math.cos(a) * 2.6, z = v.z + Math.sin(a) * 2.6; if (blocked(x, z, .4, 'p')) { x = v.x - Math.cos(a) * 2.6; z = v.z - Math.sin(a) * 2.6; } P.x = x; P.z = z; P.y = standY(x, z); P.vx = P.vz = 0; v.spd = 0; v.vx = v.vz = 0; sfx.pick(); }
function updVeh(dt) { const v = P.veh, [mx, mz] = moveVec(), m = Math.hypot(mx, mz);
  if (v.k === 'auto') { let target = 0; const da = Math.atan2(mz, mx), turn = 2.4 * clamp(Math.abs(v.spd) / 6, .2, 1) * dt;
    if (m > .15) { const diff = angD(v.a, da); if (Math.abs(diff) < 2.1 || v.spd > 3) { target = m * (P.run || keys[opt.kb.sprint] ? 30 : 22) * (Math.abs(diff) > 1.4 ? .35 : 1); v.a += clamp(diff, -turn, turn); } else { target = -7; v.a += clamp(angD(v.a, da + Math.PI), -turn, turn); } }
    v.spd += clamp(target - v.spd, -26 * dt, (target > v.spd && v.spd >= 0 ? 12 : 26) * dt);
    const nx = v.x + Math.cos(v.a) * v.spd * dt, nz = v.z + Math.sin(v.a) * v.spd * dt;
    if (wet(nx, nz) || blocked(nx, nz, v.r, 'p')) { if (Math.abs(v.spd) > 8) { burst(nx, v.y + 1, nz, 0xcccccc, 8, 3); tone(120, .2, 'square', .06); R3 && (R3.shake = .2); } v.spd *= -.25; } else { v.x = nx; v.z = nz; }
    if (Math.abs(v.spd) > 5) for (const q of MON) { if (q.dead || q.carT > 0) continue; if (Math.hypot(q.x - v.x, q.z - v.z) < q.r + 1.6) { q.carT = .4; hurtM(q, Math.abs(v.spd) * 3.2, 'p', Math.cos(v.a) * 2, Math.sin(v.a) * 2); v.spd *= .85; } }
    for (const q of MON) if (q.carT > 0) q.carT -= dt;
    v.y = standY(v.x, v.z); v.rot += v.spd * dt; P.spd = Math.abs(v.spd); }
  else { const upk = keys[opt.kb.jump] || hold.up || pad.jump, dn = keys[opt.kb.dodge] || hold.down || pad.dodge; v.alt = clamp(v.alt + ((upk ? 9 : 0) - (dn ? 9 : 0)) * dt, 0, 70);
    const air = v.alt > 1.2, sp = P.run || keys[opt.kb.sprint] ? 36 : 26, k = 1 - Math.exp(-2.2 * dt); v.vx += ((air ? mx * sp : 0) - v.vx) * k; v.vz += ((air ? mz * sp : 0) - v.vz) * k;
    v.x = clamp(v.x + v.vx * dt, -HALF + 30, HALF - 30); v.z = clamp(v.z + v.vz * dt, -HALF + 30, HALF - 30); const gy = Math.max(hgt(v.x, v.z), WL); if (!air && staticAt(v.x, v.z, 1.5)) v.alt = 1.3;
    v.y += (gy + v.alt - v.y) * Math.min(1, 6 * dt); if (v.y < gy) v.y = gy; v.a += angD(v.a, P.a) * Math.min(1, 2.5 * dt); v.rot += dt * (air ? 28 : v.alt > .05 ? 18 : 4); P.spd = Math.hypot(v.vx, v.vz); }
  P.x = v.x; P.z = v.z; P.y = v.y; P.ma = v.a; }

/* ---------- mostri ---------- */
function addMon(t, x, z, o) { o = o || {}; const d = MD[t], df = DIFF[S.diff], w = S.wave, lv = o.lvl || 1, home = o.out != null;
  const pw = home ? 1 + .3 * (lv - 1) : w === 1 ? .55 : w === 2 ? .8 : 1 + .2 * (w - 1), dw = home ? 1 + .12 * (lv - 1) : w === 1 ? .6 : 1 + .08 * (w - 1);
  const m = { t, d, x, z, y:standY(x, z), a:rnd() * TAU, hp:d.hp * pw * df.hp, max:d.hp * pw * df.hp, dmg:d.dmg * dw * df.dm, spd:d.spd * (.9 + rnd() * .2) * (1 + Math.min(.25, w * .01)), r:d.r, h:d.h, cd:rnd(), think:0, tgt:null, out:home ? o.out : -1, hx:x, hz:z, dead:0, atk:0, atkN:0, kx:0, kz:0, steer:0, sd:0, mv:0, aggro:0, trapT:0, wt:0, hitT:0, elite:!!o.elite, burn:0 };
  if (m.elite) { m.hp *= 1.8; m.max = m.hp; m.h *= 1.15; m.r *= 1.1; m.dmg *= 1.3; } MON.push(m); return m; }
function hurtM(m, dmg, src, kx, kz, quiet) { if (m.dead) return; m.hp -= dmg; m.hitT = .15; if (!m.d.boss) { m.kx += (kx || 0) * 3; m.kz += (kz || 0) * 3; } if (src === 'p') m.aggro = 5;
  if (!quiet && near(m.x, m.z, 60)) floatTxt(m.x + (rnd() - .5) * .6, m.y + m.h + .2, m.z, Math.round(dmg), src === 'p' ? '#fff' : '#cfe8ff'); if (m.hp <= 0) killM(m, src); }
function killM(m) { m.dead = .001; m.hp = 0; if (MIS && m.g && m.d.boss) { const o = MIS.objs.find(q => q.k === 'X'); if (o) o.done = true; banner(m.d.n + ' sconfitto!', 'Ora torna all\'uscita (cerchio verde)'); for (const q of MON) if (q.g && !q.dead && !q.d.boss) { q.g.st = 'patrol'; q.g.sus = .3; } MIS.alarm = false; buzz(150); } const df = DIFF[S.diff], g = Math.max(1, Math.round(m.d.oro * df.gold * (m.elite ? 2 : 1) * (m.out >= 100 ? .6 : 1))); give('oro', g); S.kills++;
  if (near(m.x, m.z, 70)) floatTxt(m.x, m.y + m.h + .7, m.z, '+' + g + ' oro', '#ffd34d'); if (m.out >= 0 && m.out < 100 && rnd() < .35) give('ferro', 1 + Math.floor(rnd() * 3)); if (rnd() < (m.out >= 0 ? .12 : .06)) addItem(rnd() < .7 ? 'am_leg' : 'am_fuc', 5 + Math.floor(rnd() * 8));
  burst(m.x, m.y + 1, m.z, 0x7fbf5a, 10, 3); if (m.d.boss) { banner('Gigante abbattuto!', '+' + g + ' oro'); buzz(120); } }
function monTarget(m) { const ag = m.raid ? 90 : m.out >= 0 ? 21 : m.d.rng ? 14 : m.t === 'corridore' ? 10 : 7.5; let best = null, bd = ag + (m.aggro > 0 ? 14 : 0);
  if (P.dead <= 0 && !(P.veh && P.veh.alt > 2.5)) { const d = Math.hypot(P.x - m.x, P.z - m.z); if (d < bd) { bd = d; best = P; } }
  for (const u of TRP) { if (u.dead) continue; const d = Math.hypot(u.x - m.x, u.z - m.z); if (d < bd) { bd = d; best = u; } }
  if (m.raid) return best; if (m.out >= 0) return best && Math.hypot(best.x - m.hx, best.z - m.hz) < 50 ? best : null;
  if (best) return best; if (m.blk && !m.blk.dead) return m.blk; m.blk = null; return CORE; }
function updMon(m, dt) {
  if (m.dead) { m.dead += dt; return; }
  if (m.g) return updGuard(m, dt);
  m.cd -= dt; m.think -= dt; m.atk = Math.max(0, m.atk - dt); m.aggro -= dt; m.hitT -= dt; if (m.burn > 0) { m.burn -= dt; m.hp -= 6 * dt; if (m.hp <= 0) return killM(m); if (rnd() < .2) burst(m.x, m.y + 1.2, m.z, 0xff8a3d, 1, 1.5); }
  if (m.think <= 0) { m.think = .28 + rnd() * .2; m.tgt = monTarget(m); }
  if (m.d.queen) { m.sumT = (m.sumT == null ? 6 : m.sumT) - dt; if (m.sumT <= 0 && RR) { m.sumT = 8; for (let i = 0; i < 2; i++) raidSpawn(rnd() < .5 ? 'corridore' : 'base', 6); } }
  const t = m.tgt; let tx, tz, d = 0, reach = 0, sp = m.spd;
  if (t && isDead(t)) { m.tgt = null; m.think = 0; return; }
  if (!t) { m.wt -= dt; if (m.wt <= 0 || Math.hypot(m.wx - m.x, m.wz - m.z) < 1) { const a = rnd() * TAU, r = 3 + rnd() * 12; m.wx = m.hx + Math.cos(a) * r; m.wz = m.hz + Math.sin(a) * r; m.wt = 3 + rnd() * 5; } tx = m.wx; tz = m.wz; d = Math.hypot(tx - m.x, tz - m.z); reach = .8; sp *= .3; }
  else if (t.bld) { tx = t.x; tz = t.z; d = bDist(t, m.x, m.z); reach = m.r + .5; }
  else { tx = t.x; tz = t.z; d = Math.hypot(tx - m.x, tz - m.z); reach = m.d.rng ? m.d.rng * .8 : m.r + (t.r || .4) + (t.veh ? 1.2 : .6); }
  if (t && d <= reach) { m.a += angD(m.a, Math.atan2(tz - m.z, tx - m.x)) * Math.min(1, 10 * dt); m.mv = 0;
    if (m.cd <= 0) { m.cd = m.d.boss ? 1.9 : m.t === 'bruto' ? 1.5 : m.d.rng ? 2.3 : 1.05; m.atk = .55; m.atkN++;
      if (m.d.rng && !t.bld) { const tt = Math.max(.5, d / 15), ty = (t.y || 0) + 1; for (let q = 0; q < (m.d.queen ? 3 : 1); q++) { const sx = q ? (rnd() - .5) * 4 : 0, sz = q ? (rnd() - .5) * 4 : 0; PROJ.push({ k:'sputo', x:m.x, y:m.y + m.h * .8, z:m.z, vx:(tx + sx - m.x) / tt, vz:(tz + sz - m.z) / tt, vy:(ty - m.y - m.h * .8) / tt + 6 * tt, dmg:m.dmg, life:4 }); } if (near(m.x, m.z, 30)) tone(160, .2, 'sine', .04, 0, 420); }
      else if (t.bld) { damageB(t, m.dmg * (m.d.bld || 1)); if (t.d.thorn) hurtM(m, t.d.thorn * TMUL.dmg[t.lvl - 1], 'b', 0, 0, true); } else if (t === P) hurtP(m.dmg); else hurtU(t, m.dmg);
      if (m.d.boss && near(m.x, m.z, 30)) { R3 && (R3.shake = .5); tone(60, .4, 'sawtooth', .08); } } }
  else { let a = Math.atan2(tz - m.z, tx - m.x); if (m.steer > 0) { m.steer -= dt; a += m.sd; }
    const s = sp * (wet(m.x, m.z) ? .5 : 1) * (m.atk > 0 ? .25 : 1) * (m.slow > 0 ? .5 : 1); m.slow -= dt;
    const hb = moveXZ(m, (Math.cos(a) * s + m.kx) * dt, (Math.sin(a) * s + m.kz) * dt, m.r, 'm');
    if (hb && m.out < 0 && !hb.d.trap) { m.blk = hb; m.tgt = hb; } else if (moveBlk && !hb && m.steer <= 0) { m.steer = .6 + rnd() * .4; m.sd = (rnd() < .5 ? 1 : -1) * 1.25; }
    m.a += angD(m.a, a) * Math.min(1, 7 * dt); m.mv = s; }
  const kd = Math.exp(-8 * dt); m.kx *= kd; m.kz *= kd; m.y = standY(m.x, m.z);
  const tb = B.get(bk(cellOf(m.x), cellOf(m.z))); if (tb && tb.d.trap) { m.trapT -= dt; if (m.trapT <= 0) { m.trapT = .55; m.slow = .6; hurtM(m, tb.d.dmg * TMUL.dmg[tb.lvl - 1], 'b'); damageB(tb, 7 / tb.lvl); } } }
function hurtNest(n, dmg) { if (n.dead) return; n.hp -= dmg; n.hitT = .2; if (n.cam) { if (n.hp <= 0) { n.dead = true; burst(n.x, 2.6, n.z, 0xffe066, 14, 3); toast('Telecamera distrutta'); makeNoise(n.x, n.z, 5); } return; } floatTxt(n.x, n.y + 3, n.z, Math.round(dmg), '#e0b3ff'); if (n.hp <= 0) clearOutpost(n.o); }

/* ---------- mercenari ---------- */
function tStats(t) { if (t === 'compagno') return S.pr === 'fronte' ? PALF : PALD; const L = LINES[t]; if (t === 'tiro' && S.mt.tiro >= 3) return L.br[S.mt.br]; return L.tiers[Math.min(S.mt[t] || 0, L.tiers.length - 1)]; }
function applyStats(u) { const d = tStats(u.t), k = 1 + .15 * up('truppe'), f = u.max ? u.hp / u.max : 1; u.d = d; u.max = d.hp * k; u.hp = u.max * f; u.dmg = (d.dmg || 0) * k; }
function addTroop(t, x, z, hp) { const u = { t, x, z, y:standY(x, z), a:rnd() * TAU, vx:0, vz:0, hp:0, max:0, cd:rnd(), r:t === 'cane' ? .45 : .4, h:t === 'cane' ? .95 : 1.75, think:0, foe:null, dead:0, atk:0, atkN:0, pal:t === 'compagno', job:'cerca', carry:0, ck:'legno', chop:0, roam:null, rt:0, spd:0 };
  applyStats(u); if (hp != null) u.hp = Math.min(hp, u.max); TRP.push(u); reindex(); return u; }
function reindex() { let i = 0; for (const u of TRP) if (!u.d.job && !u.pal) u.idx = i++; }
function promote(line) { const L = LINES[line], c = L.up[S.mt[line]]; if (!c) return; if (!atBase()) return toast('Torna alla base per addestrare'); if (S.pal.lvl < c.pl) return toast('Serve il palazzo al livello ' + c.pl); if (!pay(c)) return toast('Ti mancano materiali'); S.mt[line]++; for (const u of TRP) if (u.t === line) { applyStats(u); u.hp = u.max; } banner('Promossi!', 'Ora sono: ' + tStats(line).n); sfx.story(); persist(); }
function branch(br) { const L = LINES.tiro; if (S.mt.tiro !== 2 || !atBase()) return; if (S.pal.lvl < L.brc.pl) return toast('Serve il palazzo al livello ' + L.brc.pl); if (!pay(L.brc)) return toast('Ti mancano materiali'); S.mt.tiro = 3; S.mt.br = br; for (const u of TRP) if (u.t === 'tiro') { applyStats(u); u.hp = u.max; } banner(BRN[br] + '!', 'I tuoi tiratori hanno scelto la loro strada'); sfx.story(); persist(); }
function hire(line) { const L = LINES[line], n = TRP.filter(u => !u.pal && !u.dead).length; if (!atBase()) return toast('Torna alla base per ingaggiare'); if (n >= troopCap()) return toast('Posti finiti: costruisci una caserma o migliora il palazzo'); if (!pay(L.c)) return toast('Non hai abbastanza oro'); const a = rnd() * TAU; addTroop(line, Math.cos(a) * 6, Math.sin(a) * 6); sfx.pick(); toast(tStats(line).n + ' ingaggiato!'); }
function hurtU(u, dmg) { if (u.dead) return; u.hp -= dmg; u.hitT = .2; if (u.hp <= 0) { u.hp = 0; u.dead = .001; if (u.n) u.n.rsv = null; if (u.pal) toast(palName() + ' è a terra: torna al palazzo tra poco'); else if (near(u.x, u.z, 60)) toast(u.d.n + ' caduto'); } }
function troopFoe(u) { let ax = u.x, az = u.z, R = 16; const reach = u.d.rng > 20 ? u.d.rng : 0;
  if (u.pal) { if (S.pm !== 'segui' && S.pp) { ax = S.pp.x; az = S.pp.z; R = S.pr === 'fronte' ? 12 : 20; } else { ax = P.dead > 0 ? 0 : P.x; az = P.dead > 0 ? 0 : P.z; R = S.pr === 'fronte' ? 15 : 18; } } else if (S.order === 'difendi') { ax = u.post.x; az = u.post.z; R = 17 + reach * .6; } else if (S.order === 'seguimi') { ax = P.x; az = P.z; R = 14 + reach * .5; }
  let best = null, bd = 1e9; for (const m of MON) { if (m.dead) continue; if (MIS && m.g && m.g.st !== 'chase' && m.hp >= m.max) continue; const da = Math.hypot(m.x - ax, m.z - az); if (da > R) continue; const d = Math.hypot(m.x - u.x, m.z - u.z); if (d < bd && d < R + 14) { bd = d; best = m; } }
  if (!best && S.order === 'attacca' && !u.pal) { const o = OUT[S.target], n = o && nests[o.id]; if (n && !n.dead && Math.hypot(n.x - u.x, n.z - u.z) < 34) best = n; }
  return best; }
function troopPost(u) {
  if (u.pal) { if (MIS && !MIS.def.lv) return { x:MIS.m.dx + 2, z:MIS.m.dz + 3 }; if (MIS && S.pm === 'segui') { const f = P.ma + Math.PI + (u.roamA || 0); u.rt -= .4; if (u.rt <= 0) { u.roamA = (rnd() - .5) * 1.6; u.rt = 3 + rnd() * 3; } return { x:P.x + Math.cos(f) * 2.2, z:P.z + Math.sin(f) * 2.2 }; } if (S.pm !== 'segui' && S.pp) return { x:S.pp.x, z:S.pp.z }; const px = P.dead > 0 ? 0 : P.x, pz = P.dead > 0 ? 7 : P.z, fr = S.pr === 'fronte'; u.rt -= .4; if (!u.roam || u.rt <= 0 || (P.spd > 5 && Math.hypot(u.x - px, u.z - pz) > 5)) { const a = P.ma + (fr ? 0 : Math.PI) + (rnd() - .5) * (fr ? 1.6 : 2.6), r = fr ? 2 + rnd() * 2 : P.spd > 3 ? 3.5 + rnd() * 1.5 : 4 + rnd() * 4; u.roam = { x:Math.cos(a) * r, z:Math.sin(a) * r }; u.rt = 2.5 + rnd() * 4; } return { x:px + u.roam.x, z:pz + u.roam.z }; }
  if (S.order === 'seguimi') { const row = Math.floor(u.idx / 3), col = u.idx % 3 - 1, b = 2.6 + row * 1.7, f = P.ma; return { x:P.x - Math.cos(f) * b - Math.sin(f) * col * 1.7, z:P.z - Math.sin(f) * b + Math.cos(f) * col * 1.7 }; }
  if (S.order === 'attacca') { const o = OUT[S.target]; if (o && outSt(o).st === 'inf') { const a = u.idx * 2.399; return { x:o.x + Math.cos(a) * 7, z:o.z + Math.sin(a) * 7 }; } }
  const a = u.idx * 2.399 + .4, r = clamp(terr() * .6, 8, 40) - (u.idx % 2) * 3; return { x:Math.cos(a) * r, z:Math.sin(a) * r }; }
function steerTo(u, tx, tz, sp, dt) { if (MIS && u.x > 4000) { if ((u.pT = (u.pT || 0) - dt) <= 0) { u.pT = .35; [u.ptx, u.ptz] = bfsNext(u.x, u.z, tx, tz); } tx = u.ptx; tz = u.ptz; if (!MIS.alarm && !MON.some(m => m.g && m.g.st === 'chase')) sp *= .7; } const dx = tx - u.x, dz = tz - u.z, d = Math.hypot(dx, dz) || 1; let vx = dx / d * sp, vz = dz / d * sp; if (u.av > 0) { u.av -= dt; const c = Math.cos(u.avs), s = Math.sin(u.avs); [vx, vz] = [vx * c - vz * s, vx * s + vz * c]; }
  const k = 1 - Math.exp(-9 * dt); u.vx += (vx - u.vx) * k; u.vz += (vz - u.vz) * k; moveXZ(u, u.vx * dt, u.vz * dt, u.r, 't'); if (moveBlk && !(u.av > 0)) { u.av = .5; u.avs = (rnd() < .5 ? 1 : -1) * 1.2; } }
function brake(u, dt) { const k = Math.exp(-10 * dt); u.vx *= k; u.vz *= k; if (Math.abs(u.vx) + Math.abs(u.vz) > .05) moveXZ(u, u.vx * dt, u.vz * dt, u.r, 't'); }
function gatherAI(u, dt) { const danger = MON.some(m => !m.dead && Math.abs(m.x - u.x) < 10 && Math.abs(m.z - u.z) < 10 && Math.hypot(m.x - u.x, m.z - u.z) < 9);
  if (danger && u.job !== 'scappa') { if (u.n) u.n.rsv = null; u.n = null; u.job = 'scappa'; }
  const sp = u.d.spd * (1 + .1 * up('raccolta'));
  if (u.job === 'scappa') { if (Math.hypot(u.x, u.z) > 6.5) steerTo(u, 0, 0, sp * 1.2, dt); else { brake(u, dt); if (!danger) u.job = u.carry ? 'torna' : 'cerca'; } return; }
  if (u.job === 'cerca') { brake(u, dt); u.think -= dt; if (u.think > 0) return; u.think = 1; let bn = null, bd = 1e9; natAround(0, 0, 85, n => { if (!NT[n.t].res || n.rsv) return; if (Math.hypot(n.x, n.z) > 85) return; const d = Math.hypot(n.x - u.x, n.z - u.z); if (d < bd) { bd = d; bn = n; } }); if (bn) { bn.rsv = u; u.n = bn; u.job = 'va'; } return; }
  const n = u.n; if ((u.job === 'va' || u.job === 'taglia') && (!n || n.cut)) { if (n) n.rsv = null; u.n = null; u.job = u.carry ? 'torna' : 'cerca'; return; }
  if (u.job === 'va') { if (Math.hypot(n.x - u.x, n.z - u.z) < NT[n.t].r * n.s + u.r + .7) { u.job = 'taglia'; u.chop = 0; } else steerTo(u, n.x, n.z, sp, dt); return; }
  if (u.job === 'taglia') { brake(u, dt); u.face = Math.atan2(n.z - u.z, n.x - u.x); u.chop += dt; if (u.chop >= 1.25 / (1 + .3 * up('raccolta'))) { u.chop = 0; u.atk = .4; u.atkN++; u.carry += hitNat(n, 1); u.ck = NT[n.t].res; if (n.cut || u.carry >= 8 + 4 * up('raccolta')) { n.rsv = null; u.n = null; u.job = 'torna'; } } return; }
  if (u.job === 'torna') { if (Math.hypot(u.x, u.z) < 6.4) { give(u.ck, u.carry); if (near(u.x, u.z, 40)) floatTxt(u.x, u.y + 2.2, u.z, '+' + u.carry + ' ' + nameOf(u.ck).toLowerCase(), '#ffe08a'); u.carry = 0; u.job = 'cerca'; u.think = 0; } else steerTo(u, 0, 0, sp, dt); } }
function updTroop(u, dt) {
  if (u.dead) { u.dead += dt; if (u.pal && u.dead > 22) { u.dead = 0; u.hp = u.max; u.x = 2; u.z = 8; u.vx = u.vz = 0; toast(palName() + ' è di nuovo in piedi'); } return; }
  u.cd -= dt; u.atk = Math.max(0, u.atk - dt); u.face = null; u.hp = Math.min(u.max, u.hp + (Math.hypot(u.x, u.z) < terr() ? 2 : .5) * dt);
  if (u.d.job) gatherAI(u, dt);
  else { u.think -= dt; if (u.think <= 0) { u.think = .35 + rnd() * .2; u.post = troopPost(u); u.foe = troopFoe(u); }
    const f = u.foe && !isDead(u.foe) ? u.foe : null;
    if (f) { const d = Math.hypot(f.x - u.x, f.z - u.z), ranged = u.d.gun || u.d.proj, rr = ranged ? u.d.rng : u.d.rng + (f.r || 1.4) + u.r; u.face = Math.atan2(f.z - u.z, f.x - u.x);
      if (u.pal && S.pr === 'retro' && d < 5.5 && !f.o) steerTo(u, u.x - (f.x - u.x) * 2, u.z - (f.z - u.z) * 2, u.d.spd, dt); else if (d > rr) steerTo(u, f.x, f.z, u.d.spd * (d > 6 ? 1.15 : 1), dt); else brake(u, dt);
      if (d <= rr + .4 && u.cd <= 0) { u.cd = 1 / u.d.rate; u.atk = .45; u.atkN++; const nest = !!f.o, fy = (f.y || 0) + (nest ? 1.3 : (f.h || 1.6) * .55);
        if (u.d.proj) PROJ.push({ k:'freccia', x:u.x + Math.cos(u.face) * .4, y:u.y + 1.5, z:u.z + Math.sin(u.face) * .4, tgt:f, spd:30, dmg:u.dmg, life:2, vx:0, vy:0, vz:0 });
        else if (u.d.gun) { const hit = rnd() < .88; tracer(u.x + Math.cos(u.face) * .4, u.y + 1.35, u.z + Math.sin(u.face) * .4, f.x + (hit ? 0 : rnd() - .5), fy, f.z + (hit ? 0 : rnd() - .5), 0xbfe3ff); if (near(u.x, u.z, 30)) tone(u.d.rng > 30 ? 260 : 560, .07, 'square', .025, 0, 90); if (hit) nest ? hurtNest(f, u.dmg) : hurtM(f, u.dmg, 't', Math.cos(u.face) * .4, Math.sin(u.face) * .4); }
        else { nest ? hurtNest(f, u.dmg) : hurtM(f, u.dmg, 't', Math.cos(u.face), Math.sin(u.face)); if (near(u.x, u.z, 25)) tone(200, .06, 'square', .03, 0, 90); } } }
    else { const p = u.post, d = Math.hypot(p.x - u.x, p.z - u.z); if (d > 1.1) steerTo(u, p.x, p.z, u.d.spd * (d > 9 ? 1.25 : clamp(d / 3, .45, 1)) * (u.pal && P.veh ? 1.6 : 1), dt); else brake(u, dt); if (u.pal && d > 60 && S.pm === 'segui' && !(MIS && MIS.def.lv)) { u.x = p.x; u.z = p.z; } } }
  u.spd = Math.hypot(u.vx, u.vz); u.y = standY(u.x, u.z); const want = u.face != null ? u.face : u.spd > .5 ? Math.atan2(u.vz, u.vx) : u.a; u.a += angD(u.a, want) * Math.min(1, 9 * dt); }
const palName = () => HEROES[S.hero].pal;

/* ---------- torri e proiettili ---------- */
function updB(dt) { for (const b of BLIST) { b.hitT -= dt; const tu = b.d.tur; if (!tu) continue; b.cd -= dt; b.think -= dt; const L = b.lvl - 1, rng = tu.rng + TMUL.rng[L];
    if (b.think <= 0) { b.think = .25; b.tgt = null; let bd = rng; for (const m of MON) { if (m.dead) continue; const d = Math.hypot(m.x - b.x, m.z - b.z); if (d < bd && (!tu.min || d > tu.min)) { bd = d; b.tgt = m; } } for (const k in nests) { const n = nests[k]; if (!n.dead && !b.tgt && Math.hypot(n.x - b.x, n.z - b.z) < rng) b.tgt = n; } }
    const t = b.tgt; if (!t || isDead(t)) continue; const a = Math.atan2(t.z - b.z, t.x - b.x), da = angD(b.ha, a); b.ha += da * Math.min(1, 9 * dt);
    if (b.cd > 0 || Math.abs(da) > .35) continue; b.cd = 1 / (tu.rate * TMUL.rate[L]); const dmg = tu.dmg * TMUL.dmg[L] * (1 + .12 * up('torri')), hy = b.t === 'balestra' ? 4.1 : b.t === 'mitra' ? 1.9 : b.t === 'mortaio' ? 1.4 : 1.6, nest = !!t.o, ty = (t.y || 0) + (nest ? 1.3 : (t.h || 1.6) * .55);
    const mx = b.x + Math.cos(b.ha) * 1.2, mz = b.z + Math.sin(b.ha) * 1.2, snd = near(b.x, b.z, 30);
    if (tu.k === 'freccia') { PROJ.push({ k:'freccia', x:mx, y:b.y + hy, z:mz, tgt:t, spd:36, dmg, life:2, vx:0, vy:0, vz:0 }); if (snd) tone(700, .08, 'triangle', .03, 0, 300); }
    else if (tu.k === 'colpo') { const hit = rnd() < .9; tracer(mx, b.y + hy, mz, t.x, ty, t.z, 0xffe08a); if (hit) nest ? hurtNest(t, dmg) : hurtM(t, dmg, 'b', Math.cos(a) * .2, Math.sin(a) * .2); if (snd) tone(800, .05, 'square', .025, 0, 120); }
    else if (tu.k === 'fuoco') { for (const m of MON) { if (m.dead) continue; const d = Math.hypot(m.x - b.x, m.z - b.z); if (d < rng && Math.abs(angD(b.ha, Math.atan2(m.z - b.z, m.x - b.x))) < .45) { hurtM(m, dmg, 'b', 0, 0, rnd() > .25); m.burn = 2; } } if (nest) hurtNest(t, dmg);
      for (let i = 0; i < 4; i++) { const s = 8 + rnd() * 8, aa = b.ha + (rnd() - .5) * .5; PARTS.push({ x:mx, y:b.y + hy, z:mz, vx:Math.cos(aa) * s, vy:1 + rnd() * 2, vz:Math.sin(aa) * s, life:.35 + rnd() * .25, c:rnd() < .5 ? 0xff8a3d : 0xffe066 }); } if (snd && rnd() < .3) tone(90, .15, 'sawtooth', .03); }
    else { const d = Math.hypot(t.x - mx, t.z - mz), mort = tu.k === 'mortaio', tt = mort ? Math.max(1.4, d / 13) : Math.max(.4, d / 21), lx = t.x + (t.mv ? Math.cos(t.a) * t.mv * tt : 0), lz = t.z + (t.mv ? Math.sin(t.a) * t.mv * tt : 0), ly = hgt(lx, lz);
      PROJ.push({ k:'palla', x:mx, y:b.y + hy, z:mz, vx:(lx - mx) / tt, vz:(lz - mz) / tt, vy:(ly - b.y - hy) / tt + 7 * tt, dmg, splash:tu.splash + L * .5, life:tt + .6 }); burst(mx, b.y + hy, mz, 0xdddddd, 6, 2); if (near(b.x, b.z, 40)) { tone(mort ? 110 : 80, .35, 'sawtooth', .08); tone(140, .2, 'square', .05); } } } }
function boom(x, y, z, dmg, r) { burst(x, y + .3, z, 0xff8a3d, 22, 6); burst(x, y + .3, z, 0x555555, 12, 4); FLOAT.push({ x, y, z, boom:1, life:.45, r }); for (const m of MON) { if (m.dead) continue; const d = Math.hypot(m.x - x, m.z - z); if (d < r + m.r) hurtM(m, dmg * (1 - .5 * d / (r + m.r)), 'b', (m.x - x) / (d || 1), (m.z - z) / (d || 1)); }
  for (const k in nests) { const n = nests[k]; if (!n.dead && Math.hypot(n.x - x, n.z - z) < r + 1.5) hurtNest(n, dmg * .6); } if (near(x, z, 35)) { tone(55, .5, 'sawtooth', .1); if (R3) R3.shake = Math.max(R3.shake, .25); } }
function updProj(dt) { for (let i = PROJ.length - 1; i >= 0; i--) { const p = PROJ[i]; p.life -= dt; let done = p.life <= 0;
    if (p.k === 'pfreccia') { p.vy -= 9 * dt; const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, nz = p.z + p.vz * dt;
      for (const m of MON) { if (m.dead || p.hit.has(m)) continue; const dx = m.x - nx, dz = m.z - nz; if (dx * dx + dz * dz < (m.r + .4) ** 2 && ny > m.y && ny < m.y + m.h) { p.hit.add(m); hurtM(m, p.dmg, 'p', p.vx / 60, p.vz / 60); if (!p.pierce) { done = true; break; } } }
      for (const k in nests) { const n = nests[k]; if (!done && !n.dead && Math.hypot(n.x - nx, n.z - nz) < 1.7 && ny < n.y + 2.8) { hurtNest(n, p.dmg); done = true; } }
      p.x = nx; p.y = ny; p.z = nz; if (p.y < hgt(p.x, p.z) || staticAt(p.x, p.z, 0, p.y)) done = true; }
    else if (p.k === 'freccia') { const t = p.tgt, alive = t && !isDead(t); if (alive) { const tx = t.x, ty = (t.y || 0) + (t.o ? 1.3 : (t.h || 1.6) * .55), tz = t.z, dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, d = Math.hypot(dx, dy, dz);
        if (d < .7) { t.o ? hurtNest(t, p.dmg) : hurtM(t, p.dmg, 'b', dx / d * .3, dz / d * .3); done = true; } else { p.vx = dx / d * p.spd; p.vy = dy / d * p.spd; p.vz = dz / d * p.spd; } } else p.vy -= 12 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < hgt(p.x, p.z)) done = true; }
    else if (p.k === 'sasso') { p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y <= hgt(p.x, p.z) || staticAt(p.x, p.z, 0, p.y) || done) { burst(p.x, Math.max(p.y, 0) + .2, p.z, 0xb4bcc6, 8, 2.5); makeNoise(p.x, p.z, 9); tone(260, .08, 'square', .04); done = true; } }
    else { p.vy -= (p.k === 'palla' ? 14 : p.k === 'bolt' ? 0 : 12) * dt; if (p.k === 'bolt' && staticAt(p.x, p.z, 0, p.y)) done = true; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const gy = hgt(p.x, p.z);
      if (p.k === 'palla') { if (p.y <= gy || done) { boom(p.x, Math.max(gy, p.y), p.z, p.dmg, p.splash); done = true; } }
      else { let hit = null; if (P.dead <= 0 && Math.hypot(P.x - p.x, P.z - p.z) < .9 && p.y > P.y && p.y < P.y + 2) hit = P; for (const u of TRP) if (!hit && !u.dead && Math.hypot(u.x - p.x, u.z - p.z) < .9 && p.y > u.y && p.y < u.y + 2) hit = u;
        const b = B.get(bk(cellOf(p.x), cellOf(p.z))); if (hit) { hit === P ? hurtP(p.dmg) : hurtU(hit, p.dmg); done = true; } else if (b && !b.d.trap && p.y < b.y + 2.6) { damageB(b, p.dmg); done = true; } else if (p.y <= gy) done = true;
        if (done) burst(p.x, p.y, p.z, p.k === 'bolt' ? 0xcfd6e2 : 0x8bdc3a, 8, 2.5); } }
    if (done) PROJ.splice(i, 1); } }

/* ---------- ondate ---------- */
function waveList(w) { const df = DIFF[S.diff], inf = OUT.filter(o => outSt(o).st === 'inf').length, n = Math.round((3 + w * 2.6 + Math.min(10, inf) * .3) * df.k), q = [];
  for (let i = 0; i < n; i++) { const r = rnd(); let t = 'base'; if (w >= 2 && r < .28) t = 'corridore'; else if (w >= 3 && r > .8) t = 'bruto'; else if (w >= 5 && r > .64) t = 'sputo'; q.push({ t, elite:w >= 7 && rnd() < Math.min(.35, (w - 6) * .04) }); }
  for (let i = 0; i < Math.floor(w / 5); i++) q.splice(Math.floor(q.length * (.5 + i * .1)), 0, { t:'gigante' }); return q; }
function callWave() { if (S.phase !== 'prep') return; const bonus = Math.min(150, Math.floor(S.timer / 8 * DIFF[S.diff].gold)); if (bonus > 0) { give('oro', bonus); toast('Coraggio! +' + bonus + ' oro per averla chiamata prima'); } startWave(); }
function startWave() { S.phase = 'ondata'; WV.q = waveList(S.wave); WV.n = WV.q.length; WV.gap = clamp(26 / WV.n, .25, 2); WV.t = 1; const nd = Math.min(4, 1 + Math.floor(S.wave / 4)), a0 = rnd() * TAU; WV.dirs = [];
  for (let i = 0; i < nd; i++) { let a = a0 + i * TAU / nd + (rnd() - .5) * .6; for (let k = 0; k < 12 && hgt(Math.cos(a) * 120, Math.sin(a) * 120) < WL + .5; k++) a += .3; WV.dirs.push(a); }
  build.on = false; buildUI(); banner('Ondata ' + S.wave + '!', WV.n + ' mostri' + (S.wave % 5 === 0 ? ' · arriva un GIGANTE' : '') + ' · da ' + nd + (nd > 1 ? ' direzioni' : ' direzione') + (atBase() ? '' : ' · torna alla base!')); sfx.horn(); buzz(200); }
function spawnOne(e) { const a0 = WV.dirs[Math.floor(rnd() * WV.dirs.length)], R0 = terr() + 80; for (let k = 0; k < 10; k++) { const a = a0 + (rnd() - .5) * .5, r = R0 + rnd() * 20, x = Math.cos(a) * r, z = Math.sin(a) * r; if (hgt(x, z) > WL + .3 && !blocked(x, z, .8, 'm')) { addMon(e.t, x, z, { elite:e.elite }); return; } } }
function endWave() { const df = DIFF[S.diff], g = Math.round((30 + 15 * S.wave) * df.gold); give('oro', g); S.pal.hp = Math.min(palMax(), S.pal.hp + palMax() * .25);
  banner('Ondata ' + S.wave + ' respinta!', '+' + g + ' oro · prossima tra ' + S.prep + ' minuti'); sfx.story(); S.wave++; S.phase = 'prep'; S.timer = S.prep * 60;
  for (const o of OUT) { const st = outSt(o); if (st.st === 'lib' && S.wave >= st.back) { st.st = 'inf'; st.lvl++; toast('L\'avamposto ' + o.n + ' è stato rioccupato, più forte di prima'); if (R3) dirtyNear(o.x, o.z, 30); } }
  const nx = PAL[S.pal.lvl + 1]; if (nx && S.wave - 1 >= nx.w) setTimeout(() => toast('Il palazzo può salire al livello ' + (S.pal.lvl + 1) + ' grazie alle ondate superate: apri la Base', 5), 3500);
  const b = best(); if (S.wave - 1 > (b.wave || 0)) try { localStorage.setItem(BEST, JSON.stringify({ wave:S.wave - 1, kills:S.kills, diff:S.diff })); } catch (e) {}
  regrow(); persist(); for (const m of MON) if (m.out < 0 && m.dead) m.dead = 9; }
function waveTick(dt) { if (MIS) return; if (S.phase === 'prep') { S.timer -= dt; if (S.timer <= 60 && S.timer + dt > 60) { banner('Un minuto all\'ondata!', atBase() ? 'Preparati' : 'Torna alla base: usa il teletrasporto'); sfx.horn(); } if (S.timer <= 0) startWave(); }
  else if (S.phase === 'ondata') { WV.t -= dt; while (WV.q.length && WV.t <= 0) { spawnOne(WV.q.shift()); WV.t += WV.gap; } if (!WV.q.length && !MON.some(m => m.out < 0 && !m.dead)) endWave(); } }

/* ---------- avamposti e città ---------- */
function outpostTick() { for (const o of OUT) { const st = outSt(o), d = Math.hypot(o.x - P.x, o.z - P.z), dt2 = TRP.some(u => !u.dead && Math.hypot(o.x - u.x, o.z - u.z) < 120);
    if (st.st === 'inf' && !o.act && (d < 125 || dt2)) { o.act = true; const lvl = st.lvl, n = Math.min(16, 3 + lvl * 2); nests[o.id] = { o, x:o.x, y:o.h, z:o.z, hp:220 + 180 * lvl, max:220 + 180 * lvl, spawnT:8, dead:false, hitT:0 };
      for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = 5 + rnd() * 12, r2 = rnd(); const t = lvl >= 3 && r2 > .82 ? 'sputo' : lvl >= 2 && r2 > .66 ? 'bruto' : r2 > .45 ? 'corridore' : 'base'; addMon(t, o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, { out:o.id, lvl, elite:lvl >= 4 && rnd() < .25 }); } }
    else if (o.act && d > 175 && !dt2) { o.act = false; delete nests[o.id]; for (const m of MON) if (m.out === o.id) m.dead = 9; } }
  for (const t of TOWNS) { const d = Math.hypot(t.x - P.x, t.z - P.z), id = 100 + t.id;
    if (!t.act && d < t.r + 70) { t.act = true; const lvl = 1 + Math.floor(Math.hypot(t.x, t.z) / 350) + Math.floor(S.wave / 5), n = t.city ? 20 : 8;
      for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const a = rnd() * TAU, r = rnd() * t.r * .85, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; if (staticAt(x, z, .8)) continue; const r2 = rnd(); addMon(lvl >= 3 && r2 > .85 ? 'bruto' : r2 > .6 ? 'corridore' : 'base', x, z, { out:id, lvl }); break; } }
    else if (t.act && d > t.r + 150) { t.act = false; for (const m of MON) if (m.out === id) m.dead = 9; } } }
function nestTick(dt) { for (const k in nests) { const n = nests[k]; if (n.dead || !n.o) continue; n.hitT -= dt; n.spawnT -= dt; if (n.spawnT <= 0) { n.spawnT = 9; const st = outSt(n.o), alive = MON.filter(m => m.out === n.o.id && !m.dead).length; if (alive < 4 + st.lvl * 2 && (Math.hypot(P.x - n.x, P.z - n.z) < 60 || TRP.some(u => !u.dead && Math.hypot(u.x - n.x, u.z - n.z) < 40))) { const a = rnd() * TAU; addMon(rnd() < .5 ? 'base' : 'corridore', n.x + Math.cos(a) * 2.5, n.z + Math.sin(a) * 2.5, { out:n.o.id, lvl:st.lvl }); burst(n.x, n.y + 1.5, n.z, 0xb26bff, 10, 3); } } } }
function clearOutpost(o) { const st = outSt(o), n = nests[o.id]; if (n) n.dead = true; st.st = 'lib'; st.back = S.wave + 4; const L = st.lvl, df = DIFF[S.diff];
  const loot = [['ferro', Math.round(12 * L * df.gold)], ['oro', Math.round(45 * L * df.gold)], ['pietra', Math.round(18 * L)], ['legno', Math.round(12 * L)], ['piastre', L], ['ingranaggi', 1 + L], ['polvere', 2 * L]]; if (L >= 3) loot.push(['circuiti', L - 2]);
  lootGive(loot, o.x, o.h, o.z); burst(o.x, o.h + 1.5, o.z, 0xb26bff, 40, 7); banner('Avamposto ' + o.n + ' liberato!', 'Bottino nello zaino'); buzz(150); if (S.target === o.id && S.order === 'attacca') { S.order = 'difendi'; toast('I mercenari tornano a difendere la base'); } if (S.target === o.id) S.target = -1; if (R3) dirtyNear(o.x, o.z, 30); persist(); }

/* ---------- comandi vari ---------- */
function cycleOrder() { const l = ['difendi', 'seguimi', 'attacca']; setOrder(l[(l.indexOf(S.order) + 1) % 3]); }
function setOrder(o) { if (o === 'attacca') { let tg = OUT[S.target]; if (!tg || outSt(tg).st !== 'inf') { tg = OUT.filter(q => outSt(q).st === 'inf').sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; S.target = tg ? tg.id : -1; } if (!tg) { toast('Nessun avamposto da attaccare'); return; } toast('Mercenari all\'attacco: ' + tg.n + ' (' + Math.round(Math.hypot(tg.x - P.x, tg.z - P.z)) + ' m)'); }
  else toast(o === 'difendi' ? 'Mercenari: difendete la base!' : 'Mercenari: seguitemi!'); S.order = o; for (const u of TRP) u.think = 0; sfx.pick(); }
function townAt(x, z) { for (const t of TOWNS) if (Math.hypot(t.x - x, t.z - z) < t.r + 8) return t; return null; }
function context() { if (P.dead > 0 || build.on) return null; if (MIS) return misContext(); if (P.veh) return { k:'scendi', t:P.veh.k === 'auto' ? 'Scendi dall\'auto' : 'Scendi dall\'elicottero' };
  for (const m of MISS) if (Math.hypot(P.x - m.dx, P.z - m.dz) < 4) { const st = misAvail(m), d = m.def; return { k:'mis', m, t:st === 'ok' ? 'Entra: ' + d.n + ' (missione stealth)' : st === 'cd' ? d.n + ': di nuovo disponibile all\'ondata ' + misSt(m.id).back : d.n + ' · bloccata: ' + d.rq }; }
  for (const r of RAIDS) if (Math.hypot(P.x - r.x, P.z - r.z) < 4.5) { if (RR) return RR.r === r ? { k:'none', t:raidText() } : null; const st = raidAvail(r); return { k:'raid', r, t:st === 'ok' ? 'Inizia il raid: ' + RAIDD[r.id].n : st === 'cd' ? RAIDD[r.id].n + ': torna disponibile all\'ondata ' + raidSt(r.id).back : RAIDD[r.id].n + ' · bloccato: ' + RAIDD[r.id].rq }; }
  if (Math.hypot(P.x + 9, P.z) < 3.6) return { k:'armeria', t:'Armeria: compra armi e munizioni' };
  if (Math.hypot(P.x, P.z) < 7.8) return { k:'base', t:'Entra nel palazzo: mercenari, officina, livelli' };
  for (const v of VEH) if (Math.hypot(v.x - P.x, v.z - P.z) < (v.k === 'auto' ? 3 : 3.6)) return { k:'sali', v, t:v.k === 'auto' ? 'Sali in auto' : 'Sali sull\'elicottero' };
  const t = townAt(P.x, P.z); if (t) { let bl = null, bd = 2.4; for (const l of t.loot) { if (S.open[l.id] != null) continue; const d = Math.hypot(l.x - P.x, l.z - P.z) - (l.k === 'auto' ? 1.4 : 0); if (d < bd) { bd = d; bl = l; } } if (bl) return { k:'loot', l:bl, tw:t, t:({ armadio:'Fruga nell\'armadio', cassa:'Apri la cassa', auto:'Smonta l\'auto', negozio:'Fruga nell\'armeria abbandonata' })[bl.k] }; }
  let cr = null; natAround(P.x, P.z, 3, n => { if (n.t === 'cassa' && Math.hypot(n.x - P.x, n.z - P.z) < 2.6) { cr = n; return false; } }); if (cr) return { k:'cassa', n:cr, t:'Apri la cassa' };
  let bb = null, bd = 3.2; const ci = cellOf(P.x), cj = cellOf(P.z); for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) { const b = B.get(bk(i, j)); if (!b || b.d.core) continue; const d = bDist(b, P.x, P.z) + Math.abs(angD(P.a, Math.atan2(b.z - P.z, b.x - P.x))) * .4; if (d < bd) { bd = d; bb = b; } }
  if (bb) { if (bb.hp < bb.max - 1) return { k:'ripara', b:bb, c:repairCost(bb), t:'Ripara ' + bName(bb) }; if (bb.lvl < 3) return { k:'migliora', b:bb, c:upCost(bb), t:'Migliora in ' + BD[bb.t].n[bb.lvl] }; return { k:'max', b:bb, t:bName(bb) + ': grado massimo' }; }
  return null; }
function useAct() { if (mode !== 'play') return; const c = context(); if (!c) return; if (MIS) { if (c.k !== 'none') misUse(c); return; } if (c.k === 'mis') return enterMission(c.m);
  if (c.k === 'scendi') return leaveVeh(); if (c.k === 'sali') return enterVeh(c.v); if (c.k === 'base') return openPanel('palazzo'); if (c.k === 'armeria') return openPanel('armeria'); if (c.k === 'cassa') return openCrate(c.n); if (c.k === 'loot') return openLoot(c.l, c.tw); if (c.k === 'raid') return startRaid(c.r); if (c.k === 'none') return;
  if (c.k === 'ripara' || c.k === 'migliora') { if (c.k === 'migliora' && S.pal.lvl < c.c.pl) { toast('Serve il palazzo al livello ' + c.c.pl); sfx.hurt(); return; } if (!pay(c.c)) { toast('Ti servono ' + costTxt(c.c)); sfx.hurt(); return; } const b = c.b; if (c.k === 'migliora') { b.lvl++; b.max = bMax(b); b.dirty = true; toast(bName(b) + '!'); } b.hp = b.max; burst(b.x, b.y + 1.5, b.z, 0xffe08a, 14, 3); sfx.place(); P.atk = .35; P.atkN++; } }

/* ---------- compagno: ruolo e ordini ---------- */
const palU = () => TRP.find(u => u.pal);
function palRole(r) { S.pr = r; const u = palU(); if (u) { applyStats(u); u.think = 0; } toast(palName() + (r === 'retro' ? ' passa in retrovia: colpisce da lontano' : ' va in prima linea: corpo a corpo e più resistente')); sfx.pick(); closePalMenu(); }
function palMode(m) { const u = palU(); S.pm = m; if (m === 'fermo' && u) S.pp = { x:u.x, z:u.z }; if (u) u.think = 0; toast(m === 'segui' ? palName() + ' ti segue' : palName() + ' resta qui'); sfx.pick(); closePalMenu(); }
function palGo(x, z) { const u = palU(); S.pm = 'vai'; S.pp = { x, z }; if (u) { u.think = 0; u.decoy = false; } floatTxt(x, hgt(x, z) + 1.5, z, '📍', '#ffe066', 1); burst(x, hgt(x, z) + .3, z, 0xa77bff, 10, 2); toast(palName() + (MIS ? ' va lì e farà rumore per distrarre le guardie' : ' va lì e tiene la posizione')); sfx.pick(); }
function palPickStart() { closePalMenu(); if (dev === 'pad') { const a = P.ma; palGo(P.x + Math.cos(a) * 9, P.z + Math.sin(a) * 9); return; } palPick = true; toast(dev === 'kb' ? 'Clicca il punto dove mandarl' + (S.hero === 'lisa' ? 'o' : 'a') : 'Tocca il punto dove mandarl' + (S.hero === 'lisa' ? 'o' : 'a'), 4); }

/* ---------- raid: eventi speciali sulla mappa ---------- */
let RR = null;
const raidSt = id => S.raid[id] || (S.raid[id] = { done:0, back:0 });
function raidAvail(r) { if (!RAIDD[r.id].req(S)) return 'locked'; if (S.wave < raidSt(r.id).back) return 'cd'; return 'ok'; }
function raidSpawn(t, rad, o) { const r = RR.r; for (let k = 0; k < 10; k++) { const a = rnd() * TAU, d = rad * (.8 + rnd() * .4), x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d; if (hgt(x, z) < WL + .3 || blocked(x, z, 1, 'm')) continue; const m = addMon(t, x, z, Object.assign({ out:200 + r.id, lvl:RR.lvl }, o || {})); m.raid = true; burst(x, m.y + 1, z, 0xb26bff, 8, 3); return m; } return null; }
function startRaid(r) { if (RR) return; const st = raidAvail(r); if (st === 'locked') return toast('Bloccato: ' + RAIDD[r.id].rq); if (st === 'cd') return toast('Torna disponibile all\'ondata ' + raidSt(r.id).back);
  const d = RAIDD[r.id], lvl = 1 + raidSt(r.id).done + Math.floor(S.wave / 4); RR = { r, d, lvl, t:d.t || 0, step:0, gap:0, spawnT:1.5, out:0 }; banner('Raid: ' + d.n, d.d); sfx.horn(); buzz(150); build.on = false; buildUI();
  if (d.k === 'boss') { for (let i = 0; i < (d.n2 || 1); i++) raidSpawn(d.boss, 16); for (let i = 0; i < 4 + lvl * 2; i++) raidSpawn(d.boss === 'gigante' ? (rnd() < .5 ? 'bruto' : 'base') : rnd() < .5 ? 'sputo' : 'corridore', 20); } }
function raidEnd(ok, why) { const r = RR.r, st = raidSt(r.id), L = RR.lvl; RR = null; for (const m of MON) if (m.out === 200 + r.id && !m.dead) { m.dead = 9; burst(m.x, m.y + 1, m.z, 0xb26bff, 6, 2); }
  if (!ok) { st.back = S.wave + 1; banner('Raid fallito', why || ''); sfx.hurt(); return; }
  st.done++; st.back = S.wave + 2; const [wid, wr] = weaponDrop(true, true); const loot = [[wid, 1, Math.max(1, rnd() < .35 + L * .05 ? 2 : wr)], ['oro', 120 * L], ['ferro', 15 * L], ['piastre', 1 + L], ['ingranaggi', 2 + L], ['polvere', 3 * L]]; if (L >= 2 || r.id >= 2) loot.push(['circuiti', 1 + Math.floor(L / 2)]);
  lootGive(loot, r.x, r.h, r.z); banner('Raid completato!', 'Bottino nello zaino · torna disponibile all\'ondata ' + st.back); sfx.story(); persist(); }
function raidTick(dt) { if (!RR) return; const r = RR.r, d = RR.d, dist = Math.hypot(P.x - r.x, P.z - r.z), mine = MON.filter(m => m.out === 200 + r.id && !m.dead);
  if (P.dead > 0) return raidEnd(false, 'Sei caduto'); if (dist > 75 && !(P.veh && P.veh.k === 'elicottero')) return raidEnd(false, 'Ti sei allontanato troppo');
  if (d.k === 'difendi') { RR.t -= dt; RR.spawnT -= dt; if (dist > 14) { RR.out += dt; if (RR.out > 6) return raidEnd(false, 'Sei uscito dal cerchio'); } else RR.out = Math.max(0, RR.out - dt);
    if (RR.spawnT <= 0) { RR.spawnT = Math.max(.55, 1.7 - RR.lvl * .12); const q = rnd(); raidSpawn(r.id === 3 && q > .75 ? 'bruto' : q > .6 ? 'corridore' : q > .5 && RR.lvl > 1 ? 'sputo' : 'base', 34); }
    if (RR.t <= 0) return raidEnd(true); }
  else if (d.k === 'elimina') { if (!mine.length) { RR.gap -= dt; if (RR.gap <= 0) { if (RR.step >= 3) return raidEnd(true); RR.step++; const n = 6 + RR.lvl * 2 + RR.step * 3; for (let i = 0; i < n; i++) raidSpawn(RR.step === 3 && i % 4 === 0 ? 'bruto' : i % 3 ? 'base' : 'corridore', 26); banner('Assalto ' + RR.step + ' di 3', n + ' mostri'); RR.gap = 3; } } }
  else if (!mine.some(m => m.d.boss)) return raidEnd(true); }
function raidText() { if (!RR) return ''; const d = RR.d, mine = MON.filter(m => m.out === 200 + RR.r.id && !m.dead).length;
  if (d.k === 'difendi') return '⚔ ' + d.n + ': resisti ' + Math.ceil(RR.t) + ' s' + (RR.out > 0 ? ' · TORNA NEL CERCHIO! ' + Math.ceil(6 - RR.out) : '');
  if (d.k === 'elimina') return '⚔ ' + d.n + ': assalto ' + RR.step + '/3 · ' + mine + ' mostri';
  return '⚔ ' + d.n + ': abbatti ' + (d.boss === 'regina' ? 'la regina' : 'i giganti'); }

/* ---------- passo di simulazione ---------- */
function separate(list, wall) { for (let i = 0; i < list.length; i++) { const a = list[i]; if (a.dead) continue; for (let j = i + 1; j < list.length; j++) { const b = list[j]; if (b.dead) continue; const dx = b.x - a.x, dz = b.z - a.z, rr = a.r + b.r; if (dx > rr || dx < -rr || dz > rr || dz < -rr) continue; const d = Math.hypot(dx, dz); if (d >= rr || d < 1e-4) continue; const p = (rr - d) * .5, ux = dx / d * p, uz = dz / d * p;
    if (!wall || !blocked(a.x - ux, a.z - uz, a.r * .9, 'm')) { a.x -= ux; a.z -= uz; } if (!wall || !blocked(b.x + ux, b.z + uz, b.r * .9, 'm')) { b.x += ux; b.z += uz; } } } }
let sepT = 0, outT = 0;
function update(dt) { if (S.phase === 'fine') { for (const m of MON) if (!m.dead) { m.mv = 0; m.atk = Math.max(0, m.atk - dt); } return; }
  S.time += dt; updPlayer(dt); for (const m of MON) updMon(m, dt); for (const u of TRP) updTroop(u, dt); updB(dt); updProj(dt); waveTick(dt); nestTick(dt); raidTick(dt); misTick(dt); outT -= dt; if (outT <= 0) { outT = .5; outpostTick(); }
  for (const v of VEH) if (v !== P.veh && v.k === 'elicottero' && v.alt > 0) { v.alt = Math.max(0, v.alt - 6 * dt); v.y = Math.max(hgt(v.x, v.z), WL) + v.alt; v.rot += dt * 8; }
  sepT -= dt; if (sepT <= 0) { sepT = .05; separate(MON, true); separate(TRP, false); }
  for (let i = MON.length - 1; i >= 0; i--) if (MON[i].dead > 2.6) MON.splice(i, 1);
  for (let i = TRP.length - 1; i >= 0; i--) { const u = TRP[i]; if (u.dead > 3 && !u.pal) { TRP.splice(i, 1); reindex(); } }
  for (let i = FLOAT.length - 1; i >= 0; i--) { const f = FLOAT[i]; f.life -= dt; f.y += dt * (f.boom ? 0 : 1.3); if (f.life <= 0) FLOAT.splice(i, 1); }
  for (let i = PARTS.length - 1; i >= 0; i--) { const p = PARTS[i]; p.life -= dt; p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.life <= 0) PARTS.splice(i, 1); }
  for (let i = TRACE.length - 1; i >= 0; i--) if ((TRACE[i].t -= dt) <= 0) TRACE.splice(i, 1);
  if (CORE.hitT > 0) CORE.hitT -= dt;
  saveT += dt; if (saveT > 20 && S.phase === 'prep') { saveT = 0; persist(); }
  tipT -= dt; if (tipT <= 0) { tipT = 10; tips(); } }
const TIPS = [() => (dev === 'kb' ? 'Clic sinistro colpisce, clic destro tira con l\'arco. ' : 'Colpisci per la mischia, Tira per l\'arco. ') + 'Gli alberi e le rocce danno legno e pietra', () => 'Premi ' + (dev === 'touch' ? '🔨 Costruisci' : keyName(opt.kb.build)) + ' e piazza staccionate, muri e una torre arciere intorno al palazzo', () => 'Nel palazzo ingaggi mercenari con l\'oro; all\'armeria (a sinistra del palazzo) compri armi', () => 'L\'auto è parcheggiata accanto alla base: con quella raggiungi città e villaggi da saccheggiare', () => 'Tocca o clicca ' + palName() + ' per darle ordini: retrovie, prima linea, seguimi, resta qui, vai lì'.replace('darle', S.hero === 'lisa' ? 'dargli' : 'darle'), () => 'Sulla mappa ci sono i Raid ⚔: eventi speciali con boss e armi rare. Il primo si sblocca dopo la prima ondata'];
function tips() { if (S.lv && !S.base) return; if (S.wave > 1 || S.tips >= TIPS.length || S.phase !== 'prep') return; toast(TIPS[S.tips++](), 6); }
