/* ================= MODALITÀ A LIVELLI: ogni livello una difficoltà in più (mostri → agenti segreti → militari) ================= */
const LVN = 12, WORLDS = [{ n:'Le Cripte', d:'Scheletri e non morti nei sotterranei.', th:'dg', obj:'O', objN:'il tesoro', optK:'P' }, { n:'Servizi Segreti', d:'Agenti armati e telecamere di sorveglianza.', th:'sf', obj:'F', objN:'i documenti segreti', optK:'O' }, { n:'Base Militare', d:'Soldati, cecchini, mitraglieri e cani che fiutano.', th:'mil', obj:'F', objN:'i codici di lancio', optK:'P' }];
Object.assign(MD, {
  zg:{ n:'Zombie', m:'zb', hp:55, dmg:9, spd:1.8, r:.42, h:1.8, oro:6, eye:5.5, cone:.9, ear:1.6 },
  so1:{ n:'Soldato', m:'matt', hp:120, dmg:13, spd:2.5, r:.42, h:1.8, oro:16, rng:15, bolt:1, eye:12, cone:.55, gunv:'rifle', alarm:1 },
  so2:{ n:'Mitragliere', m:'shaun', hp:260, dmg:7, spd:2, r:.5, h:1.85, oro:24, rng:13, bolt:1, fire:.35, eye:10, cone:.6, gunv:'lmg', alarm:1 },
  so3:{ n:'Cecchino', m:'sam', hp:90, dmg:32, spd:2.2, r:.42, h:1.8, oro:22, rng:26, bolt:1, fire:2.4, eye:22, cone:.22, gunv:'sniper', alarm:1 },
  cn:{ n:'Cane militare', m:'dog', hp:70, dmg:12, spd:3.4, r:.45, h:.95, oro:10, eye:6, cone:1.3, nose:3.5, alarm:1 }
});
const lvWorld = n => n <= 4 ? 0 : n <= 8 ? 1 : 2;
/* genera la mappa del livello: stanze collegate da corridoi, sempre uguale per lo stesso numero */
function genLevel(n) { const R = mulberry(9173 + n * 131), tier = lvWorld(n), W0 = WORLDS[tier], k = (n - 1) % 4, gx = 3 + (k >= 1 ? 1 : 0) + (k >= 3 ? 1 : 0), gy = 2 + (k >= 2 ? 1 : 0), cw = 7, chh = 6, cols = gx * cw + 1, rows = gy * chh + 1;
  const g = Array.from({ length:rows }, () => Array(cols).fill('#')), rooms = [];
  for (let cy = 0; cy < gy; cy++) for (let cx = 0; cx < gx; cx++) { const w = 3 + Math.floor(R() * (cw - 3)), h = 3 + Math.floor(R() * (chh - 3)), x0 = cx * cw + 1 + Math.floor(R() * (cw - 1 - w)), y0 = cy * chh + 1 + Math.floor(R() * (chh - 1 - h));
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) g[y][x] = '.'; rooms.push({ cx, cy, x0, y0, w, h, c:x0 + (w >> 1), r:y0 + (h >> 1), nb:[] }); }
  const id = (cx, cy) => cy * gx + cx, link = (a, b) => { a.nb.push(b); b.nb.push(a); let x = a.c, y = a.r; while (x !== b.c) { g[y][x] = g[y][x] === '#' ? ',' : g[y][x]; x += Math.sign(b.c - x); } while (y !== b.r) { g[y][x] = g[y][x] === '#' ? ',' : g[y][x]; y += Math.sign(b.r - y); } };
  const seen = new Set([0]), stack = [0]; while (stack.length) { const i = stack[stack.length - 1], r = rooms[i], opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [r.cx + dx, r.cy + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < gx && y < gy && !seen.has(id(x, y))); if (!opts.length) { stack.pop(); continue; } const [x, y] = opts[Math.floor(R() * opts.length)], j = id(x, y); seen.add(j); link(r, rooms[j]); stack.push(j); }
  for (let e = 0; e < 1 + Math.floor(n / 4); e++) { const a = rooms[Math.floor(R() * rooms.length)], cand = rooms.filter(b => Math.abs(b.cx - a.cx) + Math.abs(b.cy - a.cy) === 1 && !a.nb.includes(b)); if (cand.length) link(a, cand[0]); }
  const st = rooms[0], dist = new Map([[st, 0]]), q = [st]; while (q.length) { const a = q.shift(); for (const b of a.nb) if (!dist.has(b)) { dist.set(b, dist.get(a) + 1); q.push(b); } }
  const byD = [...rooms].sort((a, b) => dist.get(b) - dist.get(a)), objR = byD[0], optR = byD.find(r => r !== objR && r !== st) || byD[1];
  const free = r => { for (let t = 0; t < 30; t++) { const x = r.x0 + Math.floor(R() * r.w), y = r.y0 + Math.floor(R() * r.h); if (g[y][x] === '.' && !(x === r.c && y === r.r)) return [x, y]; } return null; };
  g[st.r][st.c] = 'S'; g[objR.r][objR.c] = W0.obj; g[optR.r][optR.c] = W0.optK;
  const reach = () => { const s = [st.c, st.r], vis = new Set([s.join()]), qq = [s]; while (qq.length) { const [x, y] = qq.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, ch = g[ny] && g[ny][nx]; if (!ch || ch === '#' || 'CBH'.includes(ch) || vis.has(nx + ',' + ny)) continue; vis.add(nx + ',' + ny); qq.push([nx, ny]); } } let tot = 0; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!'#CBH'.includes(g[y][x])) tot++; return vis.size === tot; };
  const put = (r, ch) => { const p = free(r); if (!p) return; const [x, y] = p, old = g[y][x]; g[y][x] = ch; if ('CBH'.includes(ch) && !reach()) g[y][x] = old; };
  for (const r of rooms) { if (r !== st) for (let i = 0; i < 1 + Math.floor(R() * 2.5); i++) put(r, R() < .5 ? 'C' : 'B'); if (R() < Math.max(.25, .8 - n * .05)) put(r, 'H'); put(r, 'T'); if (tier === 2 && R() < .5) put(r, 'T'); }
  if (tier >= 1) { const nc = Math.min(rooms.length - 1, n - 3); for (let i = 0; i < nc; i++) put(rooms[1 + Math.floor(R() * (rooms.length - 1))], 'K'); }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (g[y][x] === ',') g[y][x] = '.';
  const pool = tier === 0 ? (n <= 2 ? ['zg', 'sk1', 'zg'] : ['sk1', 'sk2', 'sk3', 'zg']) : tier === 1 ? (n <= 6 ? ['ag1', 'ag1', 'ag2'] : ['ag1', 'ag2', 'ag2']) : (n <= 10 ? ['so1', 'so1', 'cn', 'so3'] : ['so1', 'so2', 'cn', 'so3']);
  const guards = [], ng = Math.min(15, 2 + n + (n > 8 ? 2 : 0)), others = rooms.filter(r => r !== st);
  for (let i = 0; i < ng; i++) { const r = others[i % others.length], t = pool[Math.floor(R() * pool.length)], p1 = free(r); if (!p1) continue; const r2 = r.nb[Math.floor(R() * r.nb.length)], p2 = r2 && r2 !== st && R() < .7 ? free(r2) : free(r); guards.push({ t, p:p2 ? [p1, p2] : [p1] }); }
  if (n % 4 === 0) { const p = free(objR); if (p) guards.push({ t:tier === 0 ? 'skm' : tier === 1 ? 'ag2' : 'so2', p:[p] }); }
  return { n:'Livello ' + n, lv:n, tier, th:W0.th, d:W0.n + ': prendi ' + W0.objN + ' e torna all\'uscita senza farti vedere.', map:g.map(r => r.join('')), guards, need:[W0.obj], lvl:1 + (n - 1) * .3, eyeK:1 + (n - 1) * .025, detK:1 + (n - 1) * .06,
    fTxt:W0.objN, loot:{ oro:60 + 25 * n, ferro:4 + 2 * n, polvere:1 + (n >> 1) }, req:() => true, rq:'' }; }
function clearMisStatics() { for (const [k, a] of [...SCOL]) { const f = a.filter(b => b.x0 < 4000); if (f.length) SCOL.set(k, f); else SCOL.delete(k); } }
let LVcur = 0;
function startLevel(n) { if (!S) return; LVcur = n; closeAll(); clearMisStatics(); const def = genLevel(n), m = { id:0, def, dx:0, dz:10, x:0, z:0, built:false, lv:n };
  P.hp = P.max; P.dead = 0; P.inv = 1; P.veh = null; $('tLoad').textContent = ''; mode = 'play'; $('hud').hidden = false; document.body.classList.add('lv'); resDirty = invDirty = true;
  loadKit(def.th === 'dg' ? KITDG : KITSF).then(() => { startMission(m); if (n === 1) setTimeout(() => toast('Cammina piano per non farti sentire. Colpisci le guardie alle spalle per eliminarle in silenzio. Il sasso distrae.', 7), 3500); }); }
function levelEnd(ok, why) { const n = MIS.def.lv, ghost = MIS.ghost, opt = MIS.objs.some(o => !MIS.def.need.includes(o.k) && o.done), L = MIS.lvl;
  for (const g of MON) if (g.out === 300) g.dead = 9; for (const k in nests) if (nests[k].cam) delete nests[k]; for (let i = PROJ.length - 1; i >= 0; i--) if (inMis(PROJ[i].x)) PROJ.splice(i, 1);
  MIS = null; P.hidden = null; P.work = null; P.x = 0; P.z = 10; P.y = standY(0, 10); P.vx = P.vz = 0; P.dead = 0; P.hp = P.max; if (R3) R3.misDirty = true; if (locked()) document.exitPointerLock();
  const lvS = S.lv || (S.lv = { max:1, stars:{} }); let stars = 0, txt = why || '';
  if (ok) { stars = 1 + (ghost ? 1 : 0) + (opt ? 1 : 0); const first = !lvS.stars[n]; lvS.stars[n] = Math.max(lvS.stars[n] || 0, stars); lvS.max = Math.max(lvS.max, n + 1);
    const def = genLevel(n), k = (ghost ? 1.5 : 1) * (first ? 1 : .5), loot = Object.entries(def.loot).map(([r, q]) => [r, Math.round(q * k)]); if (first) { const [wid, wr] = weaponDrop(n > 4, n > 8); loot.unshift([wid, 1, Math.min(2, wr + (stars === 3 ? 1 : 0))]); }
    const before = JSON.stringify(S.res); lootGive(loot, 0, 0, 10); txt = loot.map(([r, q, rr]) => isWeap(r) ? RAR[rr || 0].n + ' ' + IT[r].n : '+' + q + ' ' + nameOf(r).toLowerCase()).join(' · '); sfx.story(); }
  else sfx.hurt(); persist(); showLvRes(ok, n, stars, txt, ghost, opt); }
