/* ================= SIMULAZIONE: giocatore, mezzi, traffico, passanti, Polizia ================= */
const P = { x:0, z:0, a:0, spd:0, key:'lis', veh:null, doing:null };
const VEHS = [], PEDS = [], COPS = [];
let playing = false, JOB = null, HOLD = null, vid = 0, lostT = 0, sirenT = 0, goalT = 0, saveT = 0, simT = 0;
const MIN_PER_SEC = 2.5;
const nowAbs = () => S.day * 1440 + S.t;
const pedMax = () => PRO ? 0 : opt.gfx === 'bassa' ? 10 : opt.gfx === 'alta' ? 22 : 16;
const carMax = () => opt.gfx === 'bassa' ? 8 : opt.gfx === 'alta' ? 16 : 12;

/* ---------- mezzi ---------- */
function addVeh(type, x, z, a, mode, o) { const v = Object.assign({ id:++vid, type, x, z, a, spd:0, mode, own:false, stolen:false, stuck:0, wait:0, g:null }, o || {}); VEHS.push(v); return v; }
function delVeh(v) { const i = VEHS.indexOf(v); if (i >= 0) VEHS.splice(i, 1); if (v.g) R.scene.remove(v.g); if (P.veh === v) P.veh = null; }
const vR = v => VT[v.type].kind === 'bici' || VT[v.type].kind === 'moto' ? .5 : VT[v.type].len * .3;
function moveVeh(v, dt) {
  const d = VT[v.type];
  v.x += Math.sin(v.a) * v.spd * dt; v.z += Math.cos(v.a) * v.spd * dt;
  const r = vR(v), o = { x:v.x, z:v.z }; let hit = pushOut(o, r);
  if (d.len > 3) { const fx = Math.sin(v.a) * d.len * .3, fz = Math.cos(v.a) * d.len * .3; for (const s of [1, -1]) { const q = { x:o.x + fx * s, z:o.z + fz * s }; if (pushOut(q, r * .9)) { hit = true; o.x += q.x - (o.x + fx * s); o.z += q.z - (o.z + fz * s); } } }
  if (hit) { if (v === P.veh && Math.abs(v.spd) > 8) { sfx('bump'); shake = .25; } v.spd *= -.2; }
  v.x = o.x; v.z = o.z; return hit;
}
/* il giocatore guida */
function driveP(v, dt) {
  const d = VT[v.type]; let th0 = clamp(IN.my + IN.gas - IN.brake, -1, 1), st0 = IN.mx;
  if (S.energy <= 0) th0 *= .6;
  v.th = lerp(v.th || 0, th0, Math.min(1, dt * 7)); v.st = lerp(v.st || 0, st0, Math.min(1, dt * (Math.abs(st0) > Math.abs(v.st || 0) ? 5 : 9)));
  const th = Math.abs(th0) < .02 && Math.abs(v.th) < .08 ? 0 : v.th, st = v.st;
  if (th > 0) v.spd += (v.spd < 0 ? d.acc * 2 : d.acc) * th * dt;
  else if (th < 0) v.spd += (v.spd > 0 ? -d.acc * 2.2 : -d.acc * .6) * -th * dt;
  else v.spd *= Math.pow(.68, dt);
  v.spd = clamp(v.spd, -d.v * .35, d.v * (IN.run && d.kind === 'bici' ? 1.25 : 1));
  if (Math.abs(v.spd) < .05 && !th) v.spd = 0;
  const k = clamp(Math.abs(v.spd) / 5, 0, 1) * (1 - .4 * clamp(Math.abs(v.spd) / d.v, 0, 1)) * Math.sign(v.spd);
  v.a -= st * d.turn * k * dt;
  moveVeh(v, dt);
}
/* traffico: segue le strade da incrocio a incrocio, frena se c'è qualcuno davanti */
function lanePt(v) { const A = W.nodes[v.from], B = W.nodes[v.to], L = dist(A.x, A.z, B.x, B.z), dx = (B.x - A.x) / L, dz = (B.z - A.z) / L, t = Math.min(v.t, L); return [A.x + dx * t + dz * 2, A.z + dz * t - dx * 2, L]; }
function nextEdge(v) { const B = W.nodes[v.to], opts = B.e.filter(n => n !== v.from); const n = opts.length ? pick(opts) : v.from; v.from = v.to; v.to = n; v.t = 0; }
function aiCar(v, dt) {
  const d = VT[v.type];
  let [tx, tz, L] = lanePt(v);
  for (let i = 0; i < 4 && dist(v.x, v.z, tx, tz) < 7; i++) { v.t += 4; if (v.t >= L) { v.t = 0; nextEdge(v); } [tx, tz, L] = lanePt(v); }
  const want = Math.atan2(tx - v.x, tz - v.z), da = angDiff(v.a, want);
  v.a += clamp(da, -1, 1) * Math.min(1, dt * 3.2);
  let target = d.v * (v.mode === 'ai' ? .55 : .6) * (Math.abs(da) > .5 ? .5 : 1);
  const fx = Math.sin(v.a), fz = Math.cos(v.a), block = (x, z, ign) => { const dx = x - v.x, dz = z - v.z, f = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); return f > 0 && f < 9 + d.len / 2 && s < 2.1 && !ign; };
  let stop = false;
  const px = P.veh ? P.veh.x : P.x, pz = P.veh ? P.veh.z : P.z; if (block(px, pz)) stop = true;
  for (const p of PEDS) if (!stop && block(p.x, p.z)) stop = true;
  if (!stop && v.wait < 3) for (const o of VEHS) if (o !== v && block(o.x, o.z) && dist(o.x, o.z, v.x, v.z) > .5) { stop = true; break; }
  if (stop) { target = 0; v.wait += dt; } else v.wait = Math.max(0, v.wait - dt * 2);
  if (v.wait > 6) v.wait = 0;
  v.spd = lerp(v.spd, target, Math.min(1, dt * (target < v.spd ? 4 : 1.2)));
  moveVeh(v, dt);
}
/* gazzella all'inseguimento */
function copCar(v, dt) {
  const d = VT[v.type], tx = P.veh ? P.veh.x : P.x, tz = P.veh ? P.veh.z : P.z, D = dist(v.x, v.z, tx, tz);
  const want = Math.atan2(tx - v.x, tz - v.z), da = angDiff(v.a, want);
  if (v.rev > 0) { v.rev -= dt; v.spd = lerp(v.spd, -6, dt * 3); v.a -= clamp(da, -1, 1) * dt * 1.5; moveVeh(v, dt); return; }
  v.a += clamp(da, -1.2, 1.2) * Math.min(1, dt * 2.6);
  const tgt = !P.veh && D < 9 ? 0 : d.v * (D < 25 ? .65 : .95) * (Math.abs(da) > 1 ? .45 : 1);
  v.spd = lerp(v.spd, tgt, Math.min(1, dt * 1.8));
  const hit = moveVeh(v, dt);
  if (hit || (Math.abs(v.spd) < 1 && tgt > 3)) v.stuck += dt; else v.stuck = Math.max(0, v.stuck - dt);
  if (v.stuck > 1.2) { v.rev = 1.2; v.stuck = 0; }
  if (!P.veh && D < 12 && !v.out && Math.abs(v.spd) < 3) { v.out = true; COPS.push({ x:v.x - Math.cos(v.a) * 1.5, z:v.z + Math.sin(v.a) * 1.5, a:v.a, spd:0, key:'shaun', tint:0x1c2a5a, car:v, t:0 }); }
}
function updVehs(dt) {
  const px = P.veh ? P.veh.x : P.x, pz = P.veh ? P.veh.z : P.z;
  for (const v of [...VEHS]) {
    const D = dist(v.x, v.z, px, pz);
    if (v === P.veh) driveP(v, dt);
    else if (v.mode === 'ai') { if (D > 240 && !v.own) { delVeh(v); continue; } if (D < 200) aiCar(v, dt); }
    else if (v.mode === 'cop') { if (S.wanted <= 0) { v.mode = 'ai'; v.chase = false; snapToRoad(v); } else copCar(v, dt); }
    else if (v.mode === 'idle' || v.mode === 'park') { if (Math.abs(v.spd) > .1) { v.spd *= Math.pow(.3, dt); moveVeh(v, dt); } }
  }
  /* urti tra mezzi */
  for (let i = 0; i < VEHS.length; i++) for (let j = i + 1; j < VEHS.length; j++) { const a = VEHS[i], b = VEHS[j], r = vR(a) + vR(b) + .4, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d < r && d > .01) { const k = (r - d) / 2, nx = dx / d, nz = dz / d; const ma = a.mode === 'park' || a.mode === 'show' ? .2 : 1, mb = b.mode === 'park' || b.mode === 'show' ? .2 : 1;
      a.x -= nx * k * ma; a.z -= nz * k * ma; b.x += nx * k * mb; b.z += nz * k * mb;
      if (a === P.veh || b === P.veh) { const o = a === P.veh ? b : a; if (Math.abs(P.veh.spd) > 7) { sfx('bump'); shake = .3; if (o.mode !== 'cop' && o.mode !== 'show') o.spd = P.veh.spd * .5; } P.veh.spd *= .5; }
      else { a.spd *= .7; b.spd *= .7; } } }
  /* traffico intorno al giocatore */
  if (PRO) return;
  const ai = VEHS.filter(v => v.mode === 'ai' && !v.pol).length;
  if (ai < carMax()) spawnTraffic(px, pz, false);
  if (!VEHS.some(v => v.pol === 1 && v.mode === 'ai') && rnd() < .01) spawnTraffic(px, pz, true);
}
function spawnTraffic(px, pz, police) {
  for (let k = 0; k < 6; k++) { const e = pick(W.edges), A = W.nodes[e.a], B = W.nodes[e.b], mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, D = dist(mx, mz, px, pz);
    if (D < 70 || D > 170) continue; const fw = rnd() < .5, ty = police ? 'cc' : pick(TRAFFIC), v = addVeh(ty, mx, mz, 0, 'ai', { from:fw ? e.a : e.b, to:fw ? e.b : e.a, t:dist(A.x, A.z, B.x, B.z) / 2, pol:police ? 1 : 0, col:police || ty === 'taxi' || ty === 'bus' ? null : pick([0xffc53d, 0x4fb3ff, 0xff5d5d, 0xeef3f8, 0x3b4150, 0x4cd27a, 0xa77bff, 0xff8a3d]) });
    const [x, z] = lanePt(v); v.x = x; v.z = z; const N2 = W.nodes[v.to], N1 = W.nodes[v.from]; v.a = Math.atan2(N2.x - N1.x, N2.z - N1.z); v.spd = 6; if (VT[v.type].kind === 'auto' || VT[v.type].kind === 'van' || VT[v.type].kind === 'suv' || VT[v.type].kind === 'sport' || VT[v.type].kind === 'ape') v.driver = true; else v.driver = true; return v; }
}
function snapToRoad(v) { let best = null, bd = 1e9; for (const e of W.edges) { const A = W.nodes[e.a], B = W.nodes[e.b], L = dist(A.x, A.z, B.x, B.z), t = clamp(((v.x - A.x) * (B.x - A.x) + (v.z - A.z) * (B.z - A.z)) / (L * L), 0, 1), x = lerp(A.x, B.x, t), z = lerp(A.z, B.z, t), d = dist(x, z, v.x, v.z); if (d < bd) { bd = d; best = { e, t:t * L }; } }
  if (best) { v.from = best.e.a; v.to = best.e.b; v.t = best.t; } }

/* ---------- passanti ---------- */
const PEDK = ['lis', 'matt', 'sam', 'shaun'], PEDT = [null, 0xd94a8c, 0x4fb3ff, 0xffc53d, 0x4cd27a, 0xa77bff, 0xeeeeee, 0x8a5a32];
function spawnPed(px, pz) {
  for (let k = 0; k < 6; k++) { const L = pick(W.loops), ci = ri(0, 3), [x, z] = L.c[ci], D = dist(x, z, px, pz); if (D < 32 || D > 95) continue;
    PEDS.push({ x, z, a:0, spd:0, key:pick(PEDK), tint:pick(PEDT), L, ci, tci:(ci + (rnd() < .5 ? 1 : 3)) % 4, ws:1.2 + rnd() * .6, fall:0, flee:0, robbed:false, talk:0 }); return; }
}
function updPeds(dt) {
  const px = P.veh ? P.veh.x : P.x, pz = P.veh ? P.veh.z : P.z;
  if (PEDS.length < pedMax()) spawnPed(px, pz);
  for (const p of [...PEDS]) {
    const D = dist(p.x, p.z, px, pz);
    if (D > 120) { if (p._g) dropRig(p); PEDS.splice(PEDS.indexOf(p), 1); continue; }
    if (p.fall > 0) { p.fall -= dt; p.spd = 0; if (p.fall <= 0) { p.flee = 6; p._g && (p._g.userData.cur = null); } continue; }
    let tx, tz, sp;
    if (p.flee > 0) { p.flee -= dt; const ax = p.x - px, az = p.z - pz, l = Math.hypot(ax, az) || 1; tx = p.x + ax / l * 5; tz = p.z + az / l * 5; sp = 5; }
    else if (p.talk > 0) { p.talk -= dt; sp = 0; tx = p.x; tz = p.z; }
    else { [tx, tz] = p.L.c[p.tci]; sp = p.ws;
      if (dist(p.x, p.z, tx, tz) < .8) { const dir = (p.tci - p.ci + 4) % 4 === 1 ? 1 : 3; p.ci = p.tci;
        if (rnd() < .3) { const [cx, cz] = p.L.c[p.ci]; const cand = W.loops.filter(L2 => L2 !== p.L && L2.c.some(c => dist(c[0], c[1], cx, cz) < 14)); if (cand.length) { const L2 = pick(cand); let bi = 0, bd = 1e9; L2.c.forEach((c, i) => { const d = dist(c[0], c[1], cx, cz); if (d < bd) { bd = d; bi = i; } }); p.L = L2; p.ci = bi; p.tci = bi; } }
        else p.tci = (p.ci + dir) % 4;
        if (rnd() < .12) p.talk = 2 + rnd() * 4; } }
    const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz);
    if (l > .05 && sp > 0) { p.a += angDiff(p.a, Math.atan2(dx, dz)) * Math.min(1, dt * 8); const s = Math.min(sp, l / dt); p.x += Math.sin(p.a) * s * dt; p.z += Math.cos(p.a) * s * dt; p.spd = s; } else p.spd = 0;
    const o = { x:p.x, z:p.z }; pushOut(o, .35); p.x = o.x; p.z = o.z;
    /* investito? */
    for (const v of VEHS) { if (Math.abs(v.spd) < 3) continue; if (dist(v.x, v.z, p.x, p.z) < vR(v) + .7) { p.fall = 3; p.a = v.a + Math.PI; p.x += Math.sin(v.a) * 1.5; p.z += Math.cos(v.a) * 1.5; if (v === P.veh) { sfx('bump'); if (witness(p.x, p.z, 30, p)) addWanted(1, 'Hai investito un passante!'); } break; } }
    if (!P.veh && D < .8) { const ax = p.x - P.x, az = p.z - P.z, l2 = Math.hypot(ax, az) || 1; p.x = P.x + ax / l2 * .8; p.z = P.z + az / l2 * .8; }
  }
}

/* ---------- Polizia ---------- */
function witness(x, z, r, skip) {
  for (const p of PEDS) { if (p === skip || p.fall > 0) continue; const d = dist(p.x, p.z, x, z); if (d < r && d > .3) { const look = Math.sin(p.a) * (x - p.x) + Math.cos(p.a) * (z - p.z); if ((look > -.2 * d || d < 4) && clearLine(p.x, p.z, x, z)) return p; } }
  for (const v of VEHS) if (v.pol && dist(v.x, v.z, x, z) < r * 2 && clearLine(v.x, v.z, x, z)) return v;
  for (const c of COPS) if (dist(c.x, c.z, x, z) < r * 2) return c;
  return null;
}
function addWanted(n, why) { const was = S.wanted; S.wanted = clamp(S.wanted + n, 0, 5); lostT = 0; if (S.wanted > was) { notify('🚨 ' + (why || 'Ti hanno visto!') + ' Ricercato: ' + '★'.repeat(S.wanted), 'r'); sfx('bad'); } }
function updPolice(dt) {
  const px = P.veh ? P.veh.x : P.x, pz = P.veh ? P.veh.z : P.z;
  const want = Math.min(S.wanted, 4), chasing = VEHS.filter(v => v.mode === 'cop');
  if (S.wanted > 0) {
    for (const v of VEHS) if (v.pol === 1 && v.mode === 'ai' && dist(v.x, v.z, px, pz) < 120 && chasing.length < want) { v.mode = 'cop'; chasing.push(v); }
    if (chasing.length < want && rnd() < dt * 1.5) { const ns = W.nodes.filter(n => { const d = dist(n.x, n.z, px, pz); return d > 70 && d < 150; }); if (ns.length) { const n = pick(ns); const v = addVeh('cc', n.x, n.z, Math.atan2(px - n.x, pz - n.z), 'cop', { pol:1 }); v.spd = 10; } }
    let seen = false;
    for (const v of chasing) if (dist(v.x, v.z, px, pz) < 55 && clearLine(v.x, v.z, px, pz)) seen = true;
    for (const c of COPS) if (dist(c.x, c.z, px, pz) < 40) seen = true;
    if (seen) lostT = 0; else { lostT += dt; if (lostT > 16) { lostT = 0; S.wanted--; notify(S.wanted ? 'Ti stanno perdendo di vista: ' + '★'.repeat(S.wanted) : '😮‍💨 Li hai seminati! Non sei più ricercato.', S.wanted ? 'y' : 'g'); } }
    /* arresto in auto: fermo e circondato */
    if (P.veh) { const close = chasing.some(v => dist(v.x, v.z, px, pz) < vR(v) + vR(P.veh) + 1.6); if (close && Math.abs(P.veh.spd) < 2) { P.arrT = (P.arrT || 0) + dt; if (P.arrT > 2) arrest(); } else P.arrT = 0; }
    sirenT -= dt; if (chasing.some(v => dist(v.x, v.z, px, pz) < 70) && sirenT <= 0) { sirenT = .55; sfx('siren'); }
  }
  for (const c of [...COPS]) {
    c.t += dt;
    if (S.wanted <= 0 || c.t > 40) { const v = c.car; const D = v ? dist(c.x, c.z, v.x, v.z) : 0; if (!v || D < 1.5 || c.t > 50) { if (c._g) dropRig(c); COPS.splice(COPS.indexOf(c), 1); if (v) v.out = false; continue; } c.a += angDiff(c.a, Math.atan2(v.x - c.x, v.z - c.z)) * Math.min(1, dt * 8); c.x += Math.sin(c.a) * 3 * dt; c.z += Math.cos(c.a) * 3 * dt; c.spd = 3; continue; }
    const tx = P.veh ? P.veh.x : P.x, tz = P.veh ? P.veh.z : P.z, D = dist(c.x, c.z, tx, tz);
    c.a += angDiff(c.a, Math.atan2(tx - c.x, tz - c.z)) * Math.min(1, dt * 8);
    const sp = P.veh ? 4 : 5.5 + S.wanted * .2; c.spd = D > 1 ? sp : 0;
    c.x += Math.sin(c.a) * c.spd * dt; c.z += Math.cos(c.a) * c.spd * dt; const o = { x:c.x, z:c.z }; pushOut(o, .35); c.x = o.x; c.z = o.z;
    if (!P.veh && D < 1.15) { arrest(); return; }
  }
}

/* ---------- il giocatore a piedi ---------- */
function updPlayer(dt) {
  if (P.veh) { P.x = P.veh.x; P.z = P.veh.z; P.a = P.veh.a; P.spd = 0; P.vx = P.vz = 0; return; }
  let mx = IN.mx, my = IN.my; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
  const tired = S.energy <= 0, run = IN.run && !tired, base = tired ? 2.2 : run ? 6.4 : 3.4;
  const fx = Math.sin(CY), fz = Math.cos(CY), rx = -Math.cos(CY), rz = Math.sin(CY);
  const vx = (fx * my + rx * mx) * base, vz = (fz * my + rz * mx) * base;
  if (HOLD && HOLD.lock) { P.spd = 0; P.vx = P.vz = 0; return; }
  const want = Math.hypot(vx, vz), now = Math.hypot(P.vx || 0, P.vz || 0), k = Math.min(1, dt * (want > now ? 8 : 12));
  P.vx = lerp(P.vx || 0, vx, k); P.vz = lerp(P.vz || 0, vz, k);
  const sp = Math.hypot(P.vx, P.vz);
  if (want > .1) P.a += angDiff(P.a, Math.atan2(vx, vz)) * Math.min(1, dt * 10);
  if (sp > .12) { P.x += P.vx * dt; P.z += P.vz * dt; P.spd = sp; if (run && want > .1) S.energy -= dt * .05; } else { P.spd = 0; if (want < .1) P.vx = P.vz = 0; }
  const o = { x:P.x, z:P.z }; pushOut(o, .38); for (const v of VEHS) { const r = vR(v) + .45, d = dist(o.x, o.z, v.x, v.z); if (d < r && d > .01) { o.x = v.x + (o.x - v.x) / d * r; o.z = v.z + (o.z - v.z) / d * r; } }
  P.x = o.x; P.z = o.z;
}
function nearVeh() { let best = null, bd = 3.4; for (const v of VEHS) { if (v.mode === 'show') continue; const d = dist(v.x, v.z, P.x, P.z) - vR(v); if (d < bd) { bd = d; best = v; } } return best; }
function toggleVeh() {
  if (P.veh) { const v = P.veh; if (Math.abs(v.spd) > 4) { toast('Rallenta prima di scendere!'); return; } P.veh = null; v.spd = 0; v.mode = 'idle';
    const sx = -Math.cos(v.a), sz = Math.sin(v.a); P.x = v.x - sx * (vR(v) + 1); P.z = v.z - sz * (vR(v) + 1); const o = { x:P.x, z:P.z }; pushOut(o, .4); P.x = o.x; P.z = o.z; P.a = v.a; return; }
  const v = nearVeh(); if (!v) { toast('Nessun mezzo qui vicino.'); return; }
  if (PRO && !v.own) { toast('Non è il momento di rubare auto.'); return; }
  if (P.duck) P.duck = false;
  if (v.pol) { toast('Rubare una gazzella? Meglio di no…'); return; }
  if (!v.own) {
    if (v.mode === 'ai' && v.driver) { addWanted(1, 'Hai rubato un\'auto con il guidatore dentro!'); const p = { x:v.x + Math.cos(v.a) * 2, z:v.z - Math.sin(v.a) * 2, a:v.a, spd:0, key:pick(PEDK), tint:pick(PEDT), L:pick(W.loops), ci:0, tci:0, ws:1.4, fall:0, flee:8, robbed:true, talk:0 }; p.L = W.loops.reduce((b, L) => dist(L.c[0][0], L.c[0][1], v.x, v.z) < dist(b.c[0][0], b.c[0][1], v.x, v.z) ? L : b); PEDS.push(p); }
    else if (witness(v.x, v.z, 14)) addWanted(1, 'Qualcuno ti ha visto rubare l\'auto!');
    else notify('🔑 Auto rubata senza testimoni.', 'y');
    if (!v.stolen) { v.stolen = true; S.st.crimes++; S.maf.resp += .5; }
  }
  v.mode = 'player'; v.driver = false; P.veh = v; P.spd = 0; HOLD = null;
}
function horn() { sfx('horn'); const x = P.veh ? P.veh.x : P.x, z = P.veh ? P.veh.z : P.z; for (const p of PEDS) if (dist(p.x, p.z, x, z) < 12 && p.fall <= 0 && rnd() < .5) p.flee = 2; }

/* ---------- arresto ---------- */
function arrest() {
  if (!S.wanted && !COPS.length) return;
  if (coverSaves()) return;
  if (FIN) { S.wanted = 0; for (const c of COPS) if (c._g) dropRig(c); COPS.length = 0; finFail('Scotland Yard ti ha preso con la cartella in mano.'); return; }
  gangArrested();
  const lost = Math.round(S.cash * .3); S.cash -= lost; S.fedina++; S.st.arrests++; S.wanted = 0; JOB = null; HOLD = null;
  if (P.veh) { const v = P.veh; P.veh = null; if (!v.own) delVeh(v); else { v.mode = 'idle'; v.spd = 0; } }
  for (const c of COPS) if (c._g) dropRig(c); COPS.length = 0; for (const v of [...VEHS]) if (v.mode === 'cop') delVeh(v);
  leaveInt(); nonnoHome(); if (S.dan && S.dan.ph === 'porta') { S.dan.ph = 'cerca'; S.dan.next = S.day + 1; danDespawn(); } stima(-10, 'ti hanno arrestato'); setTimeout(() => say('A07', 'Nonno Warren', 'Ti hanno arrestato? Io in prigione non ti vengo a trovare.'), 900); const b = W.caserma; P.x = b.door.x; P.z = b.door.z + 1.5;
  const rep = skipToMorning(8 * 60);
  sfx('bad');
  dlg('🚔 Arrestato!', '<p>La Polizia ti ha preso. Notte in cella.</p><p>Hai perso <b class="red">' + eur(lost) + '</b> in contanti (multa e spese). Ora hai <b>' + S.fedina + '</b> ' + (S.fedina === 1 ? 'precedente' : 'precedenti') + ' sulla fedina penale.</p>' + (S.fedina >= 1 && S.op.rank >= 1 ? '<p class="mute">Con la fedina sporca al porto non ti promuovono oltre Gruista. Un avvocato (alla stazione di polizia) può sistemarla.</p>' : '') + rep, [{ t:'Ok', c:'g' }]);
}
