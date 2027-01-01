/* ================= PROLOGO: LONDRA, 1930 =================
   Si gioca con Warren Blackwood da giovane. Tre missioni:
   1) Il carico del Tamigi  2) L'offerta di Don Salvatore  3) La notte dell'incendio (1933).
   Le voci sono facoltative: se esiste assets/voci/P01.m4a (ecc.) viene suonata, altrimenti restano i sottotitoli. */
let PRO = null;
const VOICE_EXT = ['m4a', 'mp3'];

/* ---------- sottotitoli, voci e cartelli a tutto schermo ---------- */
function voice(code, cb) {
  if (!code || !opt.sound) { cb(false); return; }
  let i = 0; const tryNext = () => { if (i >= VOICE_EXT.length) { cb(false); return; } const a = new Audio('assets/voci/' + code + '.' + VOICE_EXT[i++]); let ok = false;
    a.onerror = () => { if (!ok) tryNext(); }; a.oncanplay = () => { if (ok) return; ok = true; a.play().then(() => cb(a)).catch(() => cb(false)); }; a.load(); };
  tryNext();
}
function say(code, who, text, cb) {
  const el = $('subs'); el.innerHTML = (who ? '<b>' + esc(who) + ':</b> ' : '') + esc(text); el.style.opacity = 1;
  const td = 1600 + text.length * 55; let done = false, tm = null;
  const fin = () => { if (done) return; done = true; clearTimeout(tm); el.style.opacity = 0; cb && setTimeout(cb, 250); };
  voice(code, a => { if (a) { a.onended = () => setTimeout(fin, 250); tm = setTimeout(fin, Math.max(td, 20000)); } else tm = setTimeout(fin, td); });
}
function talk(lines, cb) { let i = 0; const id = PRO && PRO.tid; const nx = () => { if (!PRO || PRO.tid !== id) return; if (i >= lines.length) { cb && cb(); return; } const [c, w, t] = lines[i++]; say(c, w, t, nx); }; nx(); }
function card(big, small, code, cb, ms) {
  const c = $('card'); c.innerHTML = '<div><h2>' + esc(big) + '</h2>' + (small ? '<p>' + esc(small) + '</p>' : '') + '</div>'; c.hidden = false; c.style.opacity = 0; requestAnimationFrame(() => c.style.opacity = 1);
  let done = false; const fin = () => { if (done) return; done = true; c.onclick = null; c.style.opacity = 0; setTimeout(() => { c.hidden = true; cb && cb(); }, 600); };
  c.onclick = fin;
  const td = ms || 2600 + ((small || '').length + big.length) * 45;
  voice(code, a => { if (a) a.onended = () => setTimeout(fin, 500); setTimeout(fin, a ? Math.max(td, 25000) : td); });
}
function cardOn() { return !$('card').hidden; }

/* ---------- avvio e fine ---------- */
function startPrologue(next, o) {
  o = o || {};
  S = fresh('matt', 'op'); S.t = 19 * 60 + 40; S.name = next && next.name;
  for (const v of [...VEHS]) delVeh(v); for (const p of PEDS) if (p._g) dropRig(p); PEDS.length = 0; for (const c of COPS) if (c._g) dropRig(c); COPS.length = 0;
  PRO = { m:0, next, memory:!!o.memory, step:'', t:0, obj:'', clock:'', when:'Londra, 1930', tgt:null, npcs:[], objs:[], pats:[], fires:[], alert:0, seen:{}, busy:false };
  P.key = 'matt'; P.fit = 'warren'; P.veh = null; P.inside = null; P.gun = null; P.hp = 100; P.duck = false; JOB = null; HOLD = null; S.wp = null; S.wanted = 0;
  for (const p of W.parks) { if (p.conc) continue; if (srnd() < .45) addVeh('auto30', p.x, p.z, p.a, 'park', { col:pick([0x1d1f24, 0x2b2420, 0x1c2a22, 0x3a2a24, 0x22252e]) }); }
  for (const id in R.lotS) R.lotS[id].visible = false;
  $('cv').style.filter = 'sepia(.38) saturate(.85) brightness(1.12) contrast(1.04)';
  R.fireL = new THREE.PointLight(0xff7a2a, 0, 45, 1.6); R.scene.add(R.fireL);
  R.tgtRing = new THREE.Mesh(GEO.ring, new THREE.MeshBasicMaterial({ color:0xff3a2a, transparent:true, opacity:.85, depthWrite:false })); R.tgtRing.visible = false; R.scene.add(R.tgtRing);
  PRO.signs = [signOver(W.caruso, 'WARREN & SONS', 0x1f3a2a)];
  $('title').hidden = true; $('newg').hidden = true; $('hud').hidden = false; playing = true; camSnap = true; refreshHints();
  proMission(o.mission || 1);
}
function endPrologue(toGame) {
  if (!PRO) return; const next = PRO.next, mem = PRO.memory;
  proClear(); for (const s of PRO.signs) R.scene.remove(s); clearFoes(); CMB.on = false;
  R.scene.remove(R.fireL); R.scene.remove(R.tgtRing); R.fireL = null;
  for (const v of [...VEHS]) delVeh(v);
  for (const id in R.lotS) R.lotS[id].visible = true;
  $('cv').style.filter = ''; $('subs').style.opacity = 0; $('card').hidden = true;
  P.gun = null; P.fit = null; P.duck = false; P.hp = 100; P.inside = null; PRO = null;
  if (toGame && next && mem) { startGame(next, false); afterMemory(); }
  else if (!toGame && next && mem) { startGame(next, false); }
  else if (toGame && next) startGame(next, true, true);
  else { playing = false; $('hud').hidden = true; titleUI(); }
}
/* pulisce quello che ha creato la missione corrente */
function proClear() {
  for (const o of PRO.objs) R.scene.remove(o); PRO.objs = [];
  for (const n of PRO.npcs) if (n._g) dropRig(n); PRO.npcs = [];
  for (const p of PRO.pats) { if (p.v) delVeh(p.v); if (p.cone) R.scene.remove(p.cone); if (p.n && p.n._g) dropRig(p.n); } PRO.pats = [];
  PRO.fires = []; clearFoes(); CMB.on = false; P.duck = false; PRO.tgt = null; PRO.alert = 0; if (R.fireL) R.fireL.intensity = 0;
  if (P.veh) { P.veh = null; } for (const v of [...VEHS]) if (v.pro) delVeh(v);
  if (P.inside) { P.inside = null; }
}
function proFail(msg, retry) {
  if (!PRO || PRO.failing) return; PRO.failing = true; sfx('bad');
  dlg('❌ Missione fallita', '<p>' + msg + '</p>', [{ t:'🔁 Riprova', c:'g', fn:() => { PRO.failing = false; retry(); } }]);
}
function proDied(msg) { if (!PRO) return; P.fall = 1e9; setTimeout(() => proFail(msg + ' Warren è a terra.', () => { P.fall = 0; P.hp = 100; PRO.retry && PRO.retry(); }), 1400); }

/* un'insegna d'epoca appoggiata sopra quella del 1985 */
function signOver(b, text, bg) {
  const f = b.face, out = f === 'n' || f === 'w' ? -1 : 1, along = f === 'n' || f === 's', cx = along ? b.x : b.z, cf = f === 'n' ? b.z - b.d / 2 : f === 's' ? b.z + b.d / 2 : f === 'w' ? b.x - b.w / 2 : b.x + b.w / 2;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(Math.min((along ? b.w : b.d) * .8, 7.5), 1.2), new THREE.MeshBasicMaterial({ map:signTex(text, bg, '#f2e6c8') }));
  const y = b.kind === 'fabbrica' ? 9 : 3.6; if (along) { pl.position.set(cx, y, cf + out * .2); if (out < 0) pl.rotation.y = Math.PI; } else { pl.position.set(cf + out * .2, y, cx); pl.rotation.y = out > 0 ? Math.PI / 2 : -Math.PI / 2; }
  R.scene.add(pl); return pl;
}
const faceN = b => ({ n:[0, -1], s:[0, 1], e:[1, 0], w:[-1, 0] })[b.face];
function npc(x, z, a, key, fit, o) { const n = Object.assign({ x, z, a, spd:0, key, fit, tint:null }, o || {}); PRO.npcs.push(n); return n; }
function proObj(o) { R.scene.add(o); PRO.objs.push(o); return o; }
function crateMesh(x, y, z) { const m = new THREE.Mesh(GEO.box, mat(0xa9773f)); m.scale.set(.85, .7, .85); m.position.set(x, y + .35, z); m.castShadow = true; return proObj(m); }
function coneMesh(r, half) { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CircleGeometry(r, 20, -Math.PI / 2 - half, half * 2), new THREE.MeshBasicMaterial({ color:0xfff0a0, transparent:true, opacity:.2, depthWrite:false, blending:THREE.AdditiveBlending })); c.rotation.x = -Math.PI / 2; c.position.y = .12; g.add(c); R.scene.add(g); return g; }

function proMission(n) {
  proClear(); PRO.tid = (PRO.tid || 0) + 1; $('subs').style.opacity = 0; PRO.m = n; PRO.step = ''; PRO.t = 0; PRO.failing = false; P.hp = 100; P.fall = 0;
  if (n === 1) m1(); else if (n === 2) m2(); else m3();
}

/* ================= MISSIONE 1: IL CARICO DEL TAMIGI ================= */
function m1(retry) {
  PRO.when = 'Londra, 1930'; S.t = 19 * 60 + 40; P.gun = null;
  const tr = addVeh('camion30', -30, -152.5, Math.PI / 2, 'idle', { own:true, pro:true, col:0x3b4a36, load:retry ? 3 : 0 }); PRO.truck = tr;
  const boat = new THREE.Group(), hull = new THREE.Mesh(GEO.box, mat(0x4a3424)); hull.scale.set(3.2, 1.1, 9); hull.position.y = .1; const cab = new THREE.Mesh(GEO.box, mat(0xd9d2c0)); cab.scale.set(2.2, 1.6, 2.6); cab.position.set(0, 1.3, -1.8); const ch = new THREE.Mesh(GEO.cyl, mat(0x222222)); ch.scale.set(.5, 1.6, .5); ch.position.set(0, 2.6, -1.4);
  boat.add(hull, cab, ch); boat.position.set(-25.6, 0, -180); proObj(boat);
  PRO.crates = retry ? [] : [0, 1, 2].map(i => crateMesh(-29.3 + (i % 2) * .9, 0.45 + (i === 2 ? .7 : 0), -174 + (i === 2 ? .4 : 0)));
  PRO.carry = null;
  npc(-26.5, -155.5, -Math.PI / 2, 'shaun', 'frankie');
  /* pattuglie: due auto e due agenti a piedi con la lanterna; il cono giallo è quello che vedono */
  const pat = (type, ax, az, bx, bz, spd, r, lane) => { const p = { ax, az, bx, bz, spd, r, s:rnd(), dir:1, lane, a:0, x:ax, z:az };
    if (type === 'car') p.v = addVeh('pol30', ax, az, 0, 'pat', { pro:true, col:0x141a2e }); else p.n = npc(ax, az, 0, 'sam', 'bobby');
    p.cone = coneMesh(r, .45); PRO.pats.push(p); return p; };
  pat('car', -10, -150, 205, -150, 6, 22, 2).s = .6;
  pat('car', -118, -80, 118, -80, 5, 22, 2).s = .2;
  pat('foot', 200, -10, 200, -125, 1.5, 12, 0).s = .5;
  pat('foot', 212, -88, 288, -88, 1.4, 12, 0).s = .3;
  PRO.clockS = 110 * 60; PRO.left = 300;
  P.x = -30; P.z = -166; P.a = Math.PI; CY = Math.PI; P.veh = null; camSnap = true;
  PRO.step = 'intro';
  const go = () => { PRO.step = 'load'; PRO.obj = '📦 Carica sul camion le <b>3 casse di whisky</b> dal molo (0/3)'; };
  if (retry) { PRO.step = 'drive'; P.x = -30; P.z = -156; PRO.obj = '🚚 Sali sul camion e porta il carico al <b>magazzino Warren &amp; Sons</b> (a est, sui docks). Evita i coni di luce della polizia!'; return; }
  card('Londra, 1930', 'In America bere è un reato. A Londra, per chi ha coraggio, è un affare.', 'P01', () =>
    talk([['P02', 'Warren', 'Stanotte il Tamigi è nostro, Frankie. Accendi il motore.'], ['P03', 'Frankie', 'Warren, la polizia del porto fa il giro alle due. Abbiamo dieci minuti.'], ['P04', 'Warren', 'Dieci minuti bastano. Ne bastano cinque, se guido io.']], null));
  setTimeout(go, 400);
}
function m1Tick(dt) {
  const tr = PRO.truck;
  if (PRO.step === 'load' || PRO.step === 'drive') { PRO.left -= dt; PRO.clockS = 110 * 60 + (300 - PRO.left) * 2; if (PRO.left <= 0) return proFail('Sono le due: la ronda del porto ti ha trovato con il carico.', () => proMission(1)); }
  const m = Math.floor(PRO.clockS / 60); PRO.clock = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  if (PRO.carry) { const c = PRO.carry; c.position.set(P.x + Math.sin(P.a) * .45, 1.05, P.z + Math.cos(P.a) * .45); c.rotation.y = P.a; }
  if (PRO.step === 'load') {
    const n = tr.load; PRO.obj = '📦 Carica sul camion le <b>3 casse di whisky</b> dal molo (' + n + '/3)';
    PRO.tgt = PRO.carry ? { x:tr.x - Math.sin(tr.a) * 3.1, z:tr.z - Math.cos(tr.a) * 3.1 } : { x:-29.6, z:-173.5 };
    if (n >= 3) { PRO.step = 'drive'; PRO.obj = '🚚 Sali sul camion e porta il carico al <b>magazzino Warren &amp; Sons</b> (a est, sui docks). Evita i coni di luce della polizia!'; notify('🚚 Carico pronto. Sali sul camion.', 'g'); }
  }
  if (PRO.step === 'drive') {
    const D = W.caruso.door; PRO.tgt = P.veh === tr ? { x:D.x, z:D.z, r:7 } : { x:tr.x, z:tr.z };
    if (P.veh === tr && dist(tr.x, tr.z, D.x, D.z) < 8) { PRO.step = 'done'; PRO.tgt = null; PRO.obj = ''; tr.spd = 0; P.veh = null; P.x = tr.x + 2; P.z = tr.z + 2; sfx('win');
      talk([['', 'Frankie', 'Sei minuti. Ti sei fatto vecchio, Warren.'], ['', 'Warren', 'Sei, cinque… Chi li conta. Scarichiamo, prima che passi qualcuno.']], () => proMission(2)); }
  }
  /* pattuglie */
  for (const p of PRO.pats) {
    const L = dist(p.ax, p.az, p.bx, p.bz); p.s += p.dir * p.spd * dt / L; if (p.s > 1) { p.s = 1; p.dir = -1; } if (p.s < 0) { p.s = 0; p.dir = 1; }
    const dx = (p.bx - p.ax) / L * p.dir, dz = (p.bz - p.az) / L * p.dir, want = Math.atan2(dx, dz);
    p.a += angDiff(p.a, want) * Math.min(1, dt * 2.5);
    p.x = lerp(p.ax, p.bx, p.s) + dz * p.lane; p.z = lerp(p.az, p.bz, p.s) - dx * p.lane;
    const e = p.v || p.n; e.x = p.x; e.z = p.z; e.a = p.a; e.spd = p.spd;
    p.cone.position.set(p.x + Math.sin(p.a) * (p.v ? 1.8 : .3), 0, p.z + Math.cos(p.a) * (p.v ? 1.8 : .3)); p.cone.rotation.y = p.a;
    if (PRO.step !== 'load' && PRO.step !== 'drive') continue;
    const tx = P.veh ? P.veh.x : P.x, tz = P.veh ? P.veh.z : P.z, d = dist(p.x, p.z, tx, tz);
    if (d < p.r + (P.veh ? 2 : 0)) { const ang = Math.abs(angDiff(p.a, Math.atan2(tx - p.x, tz - p.z))); if ((ang < .5 || d < 3) && clearLine(p.x, p.z, tx, tz)) PRO.alert += dt * (d < p.r * .5 ? 2.2 : 1.2); }
  }
  PRO.alert = Math.max(0, PRO.alert - dt * .35);
  if (PRO.alert > .15 && (PRO.step === 'load' || PRO.step === 'drive')) toast('👀 La polizia ti sta notando… ' + '▮'.repeat(Math.ceil(PRO.alert * 5)));
  if (PRO.alert >= 1) proFail('La polizia del porto ti ha visto. Con tutto quel whisky non c\'è scusa che tenga.', () => { proClear(); PRO.m = 1; m1(tr.load >= 3); });
}
function m1Ctx() {
  const tr = PRO.truck;
  if (P.veh) return null;
  if (PRO.step === 'load') {
    if (!PRO.carry && PRO.crates.length && dist(P.x, P.z, -29.6, -173.5) < 2.6) return { label:'Prendi una cassa', hold:.6, fn:() => { PRO.carry = PRO.crates.pop(); sfx('pick'); } };
    const rx = tr.x - Math.sin(tr.a) * 3.1, rz = tr.z - Math.cos(tr.a) * 3.1;
    if (PRO.carry && dist(P.x, P.z, rx, rz) < 2.6) return { label:'Carica la cassa sul camion', fn:() => { R.scene.remove(PRO.carry); PRO.carry = null; tr.load++; sfx('ok'); } };
  }
  return null;
}

/* ================= MISSIONE 2: L'OFFERTA DI DON SALVATORE ================= */
function m2() {
  PRO.when = 'Soho, 1931'; S.t = 19 * 60 + 35; PRO.clock = '21:40'; P.gun = null; CMB.on = false;
  const l = W.lots.find(q => q.biz === 'ristorante'), b = l.b, [nx, nz] = faceN(b), tx = -nz, tz = nx, D = { x:l.x, z:l.z };
  PRO.rist = { b, D, nx, nz, tx, tz };
  PRO.objs.push(signOver(b, 'DA SALVATORE', 0x6e2a2a));
  /* fin dove arriva la strada davanti al ristorante */
  let far = 8; while (far < 30 && !hitBld(D.x + nx * far, D.z + nz * far, .5)) far += .5;
  PRO.rist.far = far;
  const at = (f, t) => ({ x:D.x + nx * f + tx * t, z:D.z + nz * f + tz * t });
  const c1 = at(4.2, -6.5), c2 = at(4.2, 6.5), fr = at(4.2, -12);
  addVeh('auto30', c1.x, c1.z, Math.atan2(tx, tz), 'park', { pro:true, col:0x2b2420 });
  addVeh('auto30', c2.x, c2.z, Math.atan2(tx, tz), 'park', { pro:true, col:0x1c2a22 });
  PRO.car = addVeh('auto30', fr.x, fr.z, Math.atan2(tx, tz), 'idle', { pro:true, own:true, col:0x1d1f24 });
  const st = at(8, 18); P.x = st.x; P.z = st.z; P.a = Math.atan2(-tx, -tz); CY = P.a; P.veh = null; P.inside = null; camSnap = true;
  npc(fr.x + nx * 1.6, fr.z + nz * 1.6, Math.atan2(tx, tz), 'shaun', 'frankie');
  PRO.step = 'go'; PRO.obj = '🍝 Entra nel ristorante <b>Da Salvatore</b>: Don Salvatore Caruso vuole parlarti.'; PRO.tgt = { x:D.x, z:D.z };
  if (PRO.memory) card('Il ricordo del nonno', '"Soho, 1931. La Warren & Sons era la ditta più grande del porto. Una sera Don Salvatore Caruso mi mandò a chiamare…"', '', null);
  else card('Soho, 1931', 'Un anno dopo. La Warren & Sons è la ditta più grande del porto. Don Salvatore Caruso chiede di vedere Warren.', '', null);
}
function m2Fight() {
  const R2 = PRO.rist, { D, nx, nz, tx, tz, far } = R2, at = (f, t) => ({ x:D.x + nx * f + tx * t, z:D.z + nz * f + tz * t });
  P.gun = 'revolver'; armPlayer('revolver'); CMB.on = true; PRO.step = 'fight';
  /* arrivano dal fondo della strada: due auto nere messe di traverso */
  const fa = far * .42, fb = far - 3.2, e1 = at(fa, 22), e2 = at(fb, 24.5);
  addVeh('auto30', e1.x, e1.z, Math.atan2(nx, nz) + .5, 'park', { pro:true, col:0x111111 });
  addVeh('auto30', e2.x, e2.z, Math.atan2(nx, nz) - .4, 'park', { pro:true, col:0x111111 });
  const spots = [[fa - .8, 24.6], [fa + 1.2, 24.8], [fb, 27.2], [2.2, 29]];
  spots.forEach(([f, t], i) => { const p = at(f, t), s = at(f, t + 8), o = { x:p.x, z:p.z }; pushOut(o, .5); addFoe(s.x, s.z, { cx:o.x, cz:o.z, key:i === 3 ? 'sam' : 'matt', gun:i === 2 ? 'smg' : 'revolver', shootT:1.2 + i * .8 }); });
  const me = at(2.4, 2); P.x = me.x; P.z = me.z; P.a = Math.atan2(tx, tz); CY = P.a; camSnap = true;
  PRO.retry = () => { clearFoes(); for (const v of [...VEHS]) if (v.pro && v.col === 0x111111) delVeh(v); P.hp = 100; P.duck = false; m2Fight(); };
  PRO.obj = '🔫 Gli uomini di Caruso ti aspettano fuori. <b>Riparati</b> dietro le auto e <b>rispondi al fuoco</b>.';
  const K = a => dev === 'kb' ? keyName(opt.kb[a]) : dev === 'pad' ? PADN[opt.pb[a]] : '';
  banner('Prima sparatoria', dev === 'touch' ? 'Tasto 🛡️ per ripararti, 🔫 per sparare: la mira è automatica' : K('cover') + ' (o clic destro) per ripararti, ' + K('fire') + ' o clic per sparare: la mira va sul nemico davanti a te');
  say('', 'Frankie', 'Warren! Giù! Sono gli uomini di Caruso!');
}
function m2Tick(dt) {
  if (PRO.step === 'fight' && !foeAlive().length) { PRO.step = 'escape'; CMB.on = false; P.duck = false; sfx('win'); PRO.obj = '🚘 Sali in macchina con Frankie e andiamo via.'; say('', 'Frankie', 'Sei tutto intero? Andiamo, prima che arrivi la polizia!'); }
  if (PRO.step === 'escape') { PRO.tgt = { x:PRO.car.x, z:PRO.car.z }; const fr = PRO.npcs[0]; if (fr) { const d = dist(fr.x, fr.z, PRO.car.x, PRO.car.z); if (d > 1.5) { fr.a = Math.atan2(PRO.car.x - fr.x, PRO.car.z - fr.z); fr.x += Math.sin(fr.a) * 4 * dt; fr.z += Math.cos(fr.a) * 4 * dt; fr.spd = 4; } else { fr.spd = 0; if (fr._g) dropRig(fr); PRO.npcs.length = 0; } }
    if (P.veh === PRO.car) { PRO.step = 'bye'; PRO.tgt = null; if (PRO.memory) { setTimeout(() => PRO && card('Londra, 1985', '"…Ecco com\'è andata, ragazzo."', '', () => endPrologue(true), 2600), 1000); return; } setTimeout(() => PRO && card('Quella notte', 'Warren capì che i Caruso non si sarebbero fermati. Ma la Warren & Sons continuò a crescere.', '', () => proMission(3)), 1200); } }
  if (PRO.step === 'fight') { const fr = PRO.npcs[0]; if (fr) { fr.duck = true; fr.gun = 'revolver'; } }
}
function m2Ctx() {
  const R2 = PRO.rist;
  if (PRO.step === 'go' && !P.inside && dist(P.x, P.z, R2.D.x, R2.D.z) < 2.8) return { label:'Entra da Salvatore', fn:() => { enterInt('rist30', null, { x:R2.D.x, z:R2.D.z }); PRO.step = 'in'; PRO.tgt = null; PRO.obj = '🍷 Siediti al tavolo di <b>Don Salvatore</b>.'; } };
  if (P.inside && P.inside.k === 'rist30') {
    const sp = W.pois.find(p => p.k === 'i_salv');
    if (PRO.step === 'in' && dist(P.x, P.z, sp.x, sp.z) < sp.r) return { label:'Siediti con Don Salvatore', fn:m2Talk };
    const ex = W.pois.find(p => p.k === 'i_esci' && p.int === 'rist30');
    if (PRO.step === 'out' && dist(P.x, P.z, ex.x, ex.z) < ex.r + .4) return { label:'Esci dal ristorante', fn:() => { exitInt(); m2Fight(); } };
  }
  return null;
}
function m2Talk() {
  PRO.step = 'talking'; P.a = Math.PI;
  talk([['P05', 'Don Salvatore', 'Signor Blackwood, lei ha un bel commercio. Io vorrei solo la metà. In amicizia.']], () =>
    dlg('🍷 Don Salvatore Caruso', '<p>Don Salvatore ti versa del vino. I suoi due uomini non ti tolgono gli occhi di dosso.</p><p><b>Metà delle rotte della Warren &amp; Sons</b>, in cambio della sua "amicizia".</p>', [
      { t:'✋ Rifiuta', c:'r', fn:m2Refuse },
      { t:'🤝 Accetta', fn:() => setTimeout(() => dlg('🍷 Don Salvatore Caruso', '<p>Warren ci pensa un attimo. Pensa a Margaret, al magazzino, agli uomini che lavorano per lui.</p><p>No. Non può.</p>', [{ t:'Rifiuta', c:'r', fn:m2Refuse }]), 50) }]));
}
function m2Refuse() {
  talk([['P06', 'Warren', 'La mia ditta non è in vendita. Nemmeno a metà.'], ['P07', 'Don Salvatore', 'Allora si guardi le spalle, quando esce.']], () => {
    say('', 'Frankie', '(a bassa voce) Tieni, Warren. Carico. Speriamo di non doverlo usare.'); P.gun = 'revolver';
    PRO.step = 'out'; PRO.obj = '🚪 Esci dal ristorante. <b>Hai un revolver</b>.'; notify('🔫 Frankie ti ha passato un revolver.', 'y'); });
}

/* ================= MISSIONE 3: LA NOTTE DELL'INCENDIO (1933) ================= */
function m3() {
  PRO.when = 'Londra, 1933'; S.t = 19 * 60 + 45; PRO.clock = '23:10'; P.gun = null; CMB.on = false;
  const b = W.caruso, D = b.door; PRO.wb = b;
  /* festa davanti al magazzino: lampadine e ospiti */
  for (let i = 0; i < 14; i++) { const s = FX.sprite([0xffe08a, 0xff9a6a, 0x9ad0ff, 0xfff3c4][i % 4], .55, true); s.position.set(b.x - 20 + i * 3.1, 4.2 + Math.sin(i * .9) * .3, D.z + 1.5); proObj(s); }
  const mg = npc(D.x - 3, D.z + 3.5, 0, 'lis', 'margaret'), fr = npc(D.x + 4, D.z + 5, -2.4, 'shaun', 'frankie');
  [[-9, 6, .6, 'ospite'], [-7.5, 7.4, 2.6, 'ospiteF'], [8, 3.5, -1.2, 'ospite'], [9.2, 4.6, -2.2, 'ospiteF'], [1.5, 8, 3.1, 'ospite']].forEach(([x, z, a, f]) => npc(D.x + x, D.z + z, a, f === 'ospiteF' ? 'lis' : 'matt', f, { guest:1 }));
  PRO.mg = mg; PRO.fr = fr;
  P.x = D.x + 1; P.z = D.z + 14; P.a = Math.PI; CY = Math.PI; P.veh = null; P.inside = null; camSnap = true;
  PRO.step = 'party'; PRO.obj = '🥂 È la festa per la fine del proibizionismo. <b>Parla con Margaret</b>.'; PRO.tgt = { x:mg.x, z:mg.z };
  card('5 dicembre 1933', 'In America l\'alcol torna legale. La Warren & Sons adesso vale una fortuna.', '', null);
}
function m3Boom() {
  const b = PRO.wb, D = b.door; sfx('boom'); shake = 1.2; PRO.step = 'fire'; PRO.burn = 0;
  for (let i = 0; i < 9; i++) PRO.fires.push({ x:b.x - b.w / 2 + 3 + i * (b.w - 6) / 8, y:b.h * .55 + (i % 3) * 2, z:b.z + (i % 2 ? b.d / 2 - 1 : -2), s:1.6 + (i % 3) * .5 });
  PRO.fires.push({ x:D.x, y:1.5, z:D.z - 1.5, s:1.2 });
  R.fireL.position.set(b.x, 8, D.z + 4); R.fireL.intensity = 2.2;
  for (const n of PRO.npcs) if (n.guest) n.flee = 1;
  talk([['P09', 'Frankie', 'Fuoco! Il magazzino brucia! Sono stati i Caruso!'], ['', 'Frankie', 'Margaret è ancora dentro! Vado a prenderla!']], () => {
    const fr = PRO.fr; fr.run = { x:D.x, z:D.z - .5 }; PRO.obj = '🔥 Il magazzino brucia e dentro ci sono <b>Margaret e Frankie</b>. Entra!'; PRO.tgt = { x:D.x, z:D.z }; PRO.step = 'enter'; });
}
function m3Inside() {
  const I = W.ints.mag30, ox = I.ox, oz = I.oz; enterInt('mag30', null, { x:PRO.wb.door.x, z:PRO.wb.door.z + 1 });
  for (const n of PRO.npcs) if (n._g) dropRig(n); PRO.npcs = PRO.npcs.filter(n => !n.guest);
  const mg = PRO.mg, fr = PRO.fr; mg.hidden = fr.hidden = false; mg.follow = fr.follow = 0; mg.x = ox + 9; mg.z = oz - 3.5; mg.a = 0; mg.duck = true; mg.saved = false; mg.run = null; fr.x = ox - 6.5; fr.z = oz - 1.5; fr.a = 1.2; fr.fall = 1e9; fr.saved = false; fr.run = null;
  PRO.inFires = [[2.5, -1], [-3.5, .2], [7.5, -7], [-6, 4.5], [3, 5.2], [-9.5, -6.5], [-1, -6.6], [9.5, 5.5], [-3, -2.2]].map(([x, z]) => ({ x:ox + x, y:.6, z:oz + z, s:1.1 }));
  PRO.fires = PRO.fires.concat(PRO.inFires);
  R.fireL.position.set(ox, 5, oz); R.fireL.intensity = 2.4;
  P.hp = 100; PRO.step = 'inside'; PRO.obj = '🔥 Trova <b>Margaret</b> (nell\'ufficio in fondo a destra) e <b>Frankie</b>. Stai lontano dalle fiamme!'; PRO.tgt = null;
  PRO.retry = () => { PRO.fires = PRO.fires.filter(f => !PRO.inFires.includes(f)); P.inside = null; m3Inside(); };
  say('P10', 'Warren', 'Margaret! Margaret, dove sei?');
}
function m3Tick(dt) {
  const D = PRO.wb.door;
  if (PRO.step === 'party') { PRO.tgt = { x:PRO.mg.x, z:PRO.mg.z }; }
  if (PRO.step === 'gone') { PRO.t += dt; const mg = PRO.mg; if (mg.run && dist(mg.x, mg.z, mg.run.x, mg.run.z) < .6) { mg.hidden = true; mg.run = null; if (mg._g) dropRig(mg); } if (PRO.t > 7) m3Boom(); }
  for (const n of PRO.npcs) {
    if (n.hidden) { if (n._g) dropRig(n); continue; }
    if (n.run) { const d = dist(n.x, n.z, n.run.x, n.run.z); if (d > .5) { n.a = Math.atan2(n.run.x - n.x, n.run.z - n.z); n.x += Math.sin(n.a) * 4.5 * dt; n.z += Math.cos(n.a) * 4.5 * dt; n.spd = 4.5; } else { n.spd = 0; if (n === PRO.fr && PRO.step !== 'out') { n.hidden = true; n.run = null; } } }
    else if (n.flee) { n.a = Math.atan2(n.x - D.x, n.z - D.z); n.x += Math.sin(n.a) * 5 * dt; n.z += Math.cos(n.a) * 5 * dt; n.spd = 5; if (dist(n.x, n.z, D.x, D.z) > 40) n.hidden = true; }
    else if (n.follow) { const k = n.follow, tx = P.x - Math.sin(P.a) * k, tz = P.z - Math.cos(P.a) * k, d = dist(n.x, n.z, tx, tz); if (d > .6) { n.a = Math.atan2(tx - n.x, tz - n.z); const s = Math.min(d * 2.2, 5); n.x += Math.sin(n.a) * s * dt; n.z += Math.cos(n.a) * s * dt; n.spd = s; } else n.spd = 0; const o = { x:n.x, z:n.z }; pushOut(o, .3); n.x = o.x; n.z = o.z; }
  }
  if (PRO.step === 'inside') {
    P.hp -= dt * 1.3; for (const f of PRO.inFires) { const d = dist(P.x, P.z, f.x, f.z); if (d < 1.7) { P.hp -= dt * 26; CMB.flash = .3; } }
    if (P.hp <= 0) { P.hp = 0; PRO.step = 'dead'; proDied('Il fumo e le fiamme sono troppo forti.'); }
    const ex = W.pois.find(p => p.k === 'i_esci' && p.int === 'mag30'); PRO.tgt = PRO.mg.saved && PRO.fr.saved ? { x:ex.x, z:ex.z } : null;
    PRO.obj = '🔥 ' + (PRO.mg.saved ? '✅ Margaret' : 'Trova <b>Margaret</b> (ufficio in fondo a destra)') + ' · ' + (PRO.fr.saved ? '✅ Frankie' : 'trova <b>Frankie</b>') + (PRO.mg.saved && PRO.fr.saved ? ' · <b>Esci!</b>' : '');
    if (rnd() < dt * .6) sfx('fire');
  }
  if (PRO.step === 'fire' || PRO.step === 'enter') { if (rnd() < dt * .8) sfx('fire'); }
}
function m3Ctx() {
  const D = PRO.wb.door;
  if (PRO.step === 'party' && dist(P.x, P.z, PRO.mg.x, PRO.mg.z) < 2.2) return { label:'Parla con Margaret', fn:() => { PRO.step = 'talk'; PRO.tgt = null; PRO.mg.a = Math.atan2(P.x - PRO.mg.x, P.z - PRO.mg.z);
    talk([['P08', 'Margaret', 'Warren, l\'America ha riaperto i bar! Siamo ricchi, amore.'], ['', 'Margaret', 'Vado a prendere il registro dei conti in ufficio. Stasera lo voglio far vedere a tutti!']], () => { PRO.mg.run = { x:D.x, z:D.z - .5 }; PRO.step = 'gone'; PRO.t = 0; PRO.obj = '🥂 Goditi la festa…'; }); } };
  if (PRO.step === 'enter' && !P.inside && dist(P.x, P.z, D.x, D.z) < 3) return { label:'Entra nel magazzino in fiamme', fn:m3Inside };
  if (PRO.step === 'inside') {
    const mg = PRO.mg, fr = PRO.fr;
    if (!mg.saved && dist(P.x, P.z, mg.x, mg.z) < 1.9) return { label:'Prendi Margaret per mano', fn:() => { mg.saved = true; mg.duck = false; mg.follow = 1.2; say('', 'Margaret', 'Warren! La porta era bloccata… Il registro, Warren, il registro!'); } };
    if (!fr.saved && dist(P.x, P.z, fr.x, fr.z) < 2) return { label:'Tira su Frankie', hold:1.4, fn:() => { fr.saved = true; fr.fall = 0; fr.follow = 2.3; say('', 'Frankie', 'Mi… mi è caduta addosso una trave. Portami fuori, Warren.'); } };
    const ex = W.pois.find(p => p.k === 'i_esci' && p.int === 'mag30');
    if (dist(P.x, P.z, ex.x, ex.z) < ex.r + .5) return mg.saved && fr.saved ? { label:'Esci dal magazzino', fn:m3Out } : { label:'Non puoi lasciarli qui dentro', fn:() => toast('Prima trova Margaret e Frankie!') };
  }
  return null;
}
function m3Out() {
  const b = PRO.wb, D = b.door; PRO.fires = PRO.fires.filter(f => !PRO.inFires.includes(f)); exitInt(); PRO.step = 'out'; PRO.tgt = null; PRO.obj = '';
  R.fireL.position.set(b.x, 8, D.z + 4);
  P.x = D.x; P.z = D.z + 9; P.a = Math.PI; CY = 0; camSnap = true;
  const mg = PRO.mg, fr = PRO.fr; mg.hidden = fr.hidden = false; mg.follow = fr.follow = 0; mg.x = D.x - 2; mg.z = D.z + 10; mg.a = Math.PI; fr.x = D.x + 2.4; fr.z = D.z + 10.5; fr.a = Math.PI; fr.duck = true; fr.spd = mg.spd = 0;
  for (let i = 0; i < 6; i++) PRO.fires.push({ x:b.x - b.w / 2 + 4 + i * (b.w - 8) / 5, y:b.h + 1, z:b.z, s:2.6 });
  const ch = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color:0x000000, transparent:true, opacity:.45, depthWrite:false })); ch.scale.set(b.w + .3, b.h + .3, b.d + .3); ch.position.set(b.x, b.h / 2, b.z); proObj(ch);
  setTimeout(() => PRO && card('Quella notte', 'Warren salvò Margaret e Frankie. Ma nel caos qualcuno firmò i documenti che passavano la Warren & Sons ai Caruso.', '', () =>
    setTimeout(() => PRO && card('', 'Quella notte Warren perse la sua ditta. Non seppe mai chi lo aveva tradito.', 'P11', () =>
      card('Londra, 1985', 'Cinquantacinque anni dopo.', 'A01', () => endPrologue(true), 3200), 5200), 4500)), 3500);
}

/* ---------- ciclo del prologo ---------- */
function proUpdate(dt) {
  updPlayer(dt); updVehs(dt); updGun(dt); holdTick(dt);
  if (PRO.m === 1) m1Tick(dt); else if (PRO.m === 2) m2Tick(dt); else if (PRO.m === 3) m3Tick(dt);
}
function proContext() {
  if (!PRO || cardOn()) return null;
  return PRO.m === 1 ? m1Ctx() : PRO.m === 2 ? m2Ctx() : m3Ctx();
}
function proSync(dt) {
  for (const n of PRO.npcs) { if (n.hidden) continue; if (P.inside && !n.in && !(PRO.m === 3 && PRO.step === 'inside' && (n === PRO.mg || n === PRO.fr))) { if (n._g) dropRig(n); continue; } poseChar(n, dt); }
  for (const f of FOES) poseChar(f, dt);
  for (const v of VEHS) if (v.g && v.g.userData.crates) v.g.userData.crates.forEach((c, i) => c.visible = i < (v.load || 0));
  const t = CMB.tgt; if (t && CMB.on) { R.tgtRing.visible = true; R.tgtRing.position.set(t.x, .12, t.z); R.tgtRing.scale.setScalar(.9 + Math.sin(performance.now() / 150) * .08); } else R.tgtRing.visible = false;
  /* fuoco e fumo */
  for (const f of PRO.fires) {
    const inside = f.x > 1000; if (!!P.inside !== inside) continue;
    if (rnd() < dt * 14) { const s = FX.sprite(rnd() < .5 ? 0xff7a1a : 0xffb03a, f.s * (.6 + rnd() * .5), true); s.position.set(f.x + (rnd() - .5) * f.s, f.y, f.z + (rnd() - .5) * f.s); const vy = 1.5 + rnd() * 1.5;
      FX.add(s, .8, (e, d2) => { e.o.position.y += vy * d2; e.o.material.opacity = 1 - e.t / .8; e.o.scale.setScalar(f.s * (.9 - e.t * .6)); }); }
    if (rnd() < dt * 4) { const s = FX.sprite(0x2a2622, f.s * 1.3); s.material.opacity = .5; s.position.set(f.x + (rnd() - .5) * f.s, f.y + f.s, f.z); const vy = 1.8 + rnd();
      FX.add(s, 3, (e, d2) => { e.o.position.y += vy * d2; e.o.position.x += d2 * .6; e.o.material.opacity = .5 * (1 - e.t / 3); e.o.scale.setScalar(f.s * (1.3 + e.t * 1.2)); }); }
  }
  if (R.fireL && R.fireL.intensity > 0) R.fireL.intensity = 2 + Math.sin(performance.now() / 70) * .3 + rnd() * .3;
}
