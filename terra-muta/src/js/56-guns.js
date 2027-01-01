/* ================= ARMI E SPARATORIE =================
   Mira automatica sul nemico più vicino davanti alla visuale, ripari (accovacciati dietro muri e auto),
   vita che si ricarica quando non ti colpiscono. Modelli delle armi: Ultimate Gun Pack di Quaternius (CC0). */
const GUNS = {
  revolver:{ n:'Revolver', m:'Revolver_1', s:.15, mag:6, rate:.42, rel:1.8, dmg:55, acc:1, snd:'shot' },
  smg:{ n:'Mitra Thompson', m:'SubmachineGun_2', s:.19, mag:30, rate:.11, rel:2.4, dmg:22, acc:.75, snd:'shotS' }
};
let GUND = null; const GUNG = {};
function loadGuns(cb) { fetch('assets/guns.json').then(r => r.json()).then(d => { GUND = d; cb && cb(); }).catch(() => cb && cb()); }
/* geometria di un'arma dal pacchetto (con colori per faccia) */
function gunGeo(k) {
  if (GUNG[k]) return GUNG[k];
  const G = GUNS[k], M = GUND && GUND[G.m]; let g;
  if (M) { const n = M.i.length, pos = new Float32Array(n * 3), cl = new Float32Array(n * 3), pal = M.pal.map(h => new THREE.Color(parseInt(h, 16)));
    for (let j = 0; j < n; j++) { const v = M.i[j] * 3, q = pal[M.t[j / 3 | 0]]; for (let a = 0; a < 3; a++) pos[j * 3 + a] = M.v[v + a] / 1000; cl[j * 3] = q.r; cl[j * 3 + 1] = q.g; cl[j * 3 + 2] = q.b; }
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.computeVertexNormals(); }
  else { g = new THREE.BoxGeometry(2, .4, .25); g.translate(.8, .1, 0); }
  return GUNG[k] = g;
}
let GUNMAT = null;
function gunMesh(k) { GUNMAT = GUNMAT || new THREE.MeshPhongMaterial({ vertexColors:true, shininess:60, specular:0x444444 }); const m = new THREE.Mesh(gunGeo(k), GUNMAT); m.castShadow = true; return m; }

/* ---------- stato del combattimento ---------- */
const FOES = [];
const CMB = { on:false, ammo:0, rel:0, cd:0, regenT:0, tgt:null, flash:0, hint:0 };
function armPlayer(k) { P.gun = k; CMB.ammo = k ? GUNS[k].mag : 0; CMB.rel = 0; P.hp = P.hp == null ? 100 : P.hp; }
function foeAlive() { return FOES.filter(f => f.hp > 0); }
function addFoe(x, z, o) { const f = Object.assign({ x, z, a:0, spd:0, hp:100, key:'matt', fit:'caruso', gun:'revolver', st:'move', t:0, shootT:1.5 + rnd() * 2, duck:false, fall:0, ammo:6, cx:x, cz:z }, o || {}); f.ammo = GUNS[f.gun].mag; FOES.push(f); return f; }
function clearFoes() { for (const f of FOES) if (f._g) dropRig(f); FOES.length = 0; for (const b of FX.pools) R.scene.remove(b); FX.pools.length = 0; }

/* c'è un riparo tra (x,z) e il tiratore? (muro, auto o oggetto entro 2 metri in quella direzione) */
function coverBetween(x, z, sx, sz) {
  const d = dist(x, z, sx, sz); if (d < 1) return false; const ux = (sx - x) / d, uz = (sz - z) / d;
  for (const s of [.9, 1.5, 2.1]) { const qx = x + ux * s, qz = z + uz * s; if (hitBld(qx, qz, .15)) return true; for (const v of VEHS) if (dist(v.x, v.z, qx, qz) < vR(v) + .2) return true; }
  return false;
}
/* bersaglio: il nemico vivo più vicino alla direzione in cui guardi, visibile */
function pickTarget() {
  const fx = Math.sin(CY), fz = Math.cos(CY); let best = null, bs = 1e9;
  for (const f of FOES) { if (f.hp <= 0) continue; const dx = f.x - P.x, dz = f.z - P.z, d = Math.hypot(dx, dz); if (d > 48 || !clearLine(P.x, P.z, f.x, f.z)) continue;
    const ang = Math.acos(clamp((dx * fx + dz * fz) / (d || 1), -1, 1)); if (ang > 1.35) continue; const s = ang * 14 + d * .35; if (s < bs) { bs = s; best = f; } }
  return best;
}
/* il giocatore spara */
function playerFire() {
  if (!P.gun || P.veh || P.inside && !CMB.on || P.hp <= 0) return;
  const G = GUNS[P.gun];
  if (CMB.rel > 0 || CMB.cd > 0) return;
  if (CMB.ammo <= 0) { CMB.rel = G.rel; toast('🔄 Ricarichi…'); return; }
  CMB.ammo--; CMB.cd = G.rate; P.duck = false; P.shootT = .5;
  const t = CMB.tgt; let ex, ez, ey = 1.3;
  if (t) { P.a = Math.atan2(t.x - P.x, t.z - P.z); const d = dist(P.x, P.z, t.x, t.z), p = clamp(.97 - d * .014, .4, .95) * G.acc * (t.duck ? .3 : 1) * (t.st === 'move' ? .8 : 1);
    if (rnd() < p) { hurtFoe(t, G.dmg * (.85 + rnd() * .3)); ex = t.x; ez = t.z; ey = t.duck ? .8 : 1.2 + rnd() * .3; } else { ex = t.x + (rnd() - .5) * 2.4; ez = t.z + (rnd() - .5) * 2.4; ey = .5 + rnd() * 1.6; } }
  else { ex = P.x + Math.sin(P.a) * 30; ez = P.z + Math.cos(P.a) * 30; }
  shotFx(P, ex, ey, ez, G); sfx(G.snd); shake = Math.max(shake, .08);
  if (CMB.ammo <= 0) CMB.rel = G.rel;
}
function hurtFoe(f, dmg) {
  f.hp -= dmg; bloodFx(f.x, f.duck ? .9 : 1.3, f.z, 10);
  if (f.hp <= 0) { f.hp = 0; f.fall = 1e9; f.spd = 0; f.duck = false; f.gunOut = false; FX.pool(f.x + Math.sin(f.a + Math.PI) * .6, f.z + Math.cos(f.a + Math.PI) * .6); sfx('hurt'); }
  else { f.hitT = .35; f.st = 'cover'; f.t = 0; }
}
function hurtPlayer(dmg) {
  if (P.hp <= 0) return; P.hp = Math.max(0, P.hp - dmg); CMB.regenT = 4; CMB.flash = .5; P.hitT = .3; shake = Math.max(shake, .25); sfx('hurt'); bloodFx(P.x, 1.3, P.z, 6);
  if (P.hp <= 0 && FIN) finDied();
  else if (P.hp <= 0 && window.proDied) proDied('Sei stato colpito troppe volte.');
}
/* un nemico spara al giocatore */
function foeFire(f) {
  const G = GUNS[f.gun], tx = P.veh ? P.veh.x : P.x, tz = P.veh ? P.veh.z : P.z, d = dist(f.x, f.z, tx, tz);
  f.a = Math.atan2(tx - f.x, tz - f.z); f.ammo--; f.duck = false;
  const cov = P.duck && coverBetween(P.x, P.z, f.x, f.z);
  let p = clamp(.5 - d * .011, .1, .45) * G.acc * (cov ? .12 : P.duck ? .55 : 1) * (P.spd > 4 ? .55 : 1);
  if (!clearLine(f.x, f.z, tx, tz)) p = 0;
  let ex = tx + (rnd() - .5) * 2.2, ez = tz + (rnd() - .5) * 2.2, ey = .4 + rnd() * 1.7;
  if (rnd() < p) { hurtPlayer(G.dmg * .42 * (.8 + rnd() * .4)); ex = tx; ez = tz; ey = 1.2; }
  shotFx(f, ex, ey, ez, G); sfx(G.snd);
}
/* IA dei nemici: corrono al riparo, si accovacciano, si alzano e sparano */
function updFoes(dt) {
  if (!CMB.on) return;
  for (const f of FOES) {
    if (f.hp <= 0) continue;
    f.t += dt; if (f.hitT > 0) f.hitT -= dt;
    const dx = f.cx - f.x, dz = f.cz - f.z, l = Math.hypot(dx, dz);
    if (f.st === 'move') { if (l > .5) { f.a = Math.atan2(dx, dz); const s = Math.min(5.2, l / dt); f.x += Math.sin(f.a) * s * dt; f.z += Math.cos(f.a) * s * dt; f.spd = s; const o = { x:f.x, z:f.z }; pushOut(o, .35); f.x = o.x; f.z = o.z; if (f.t > 9) { f.cx = f.x; f.cz = f.z; } } else { f.st = 'cover'; f.t = 0; f.spd = 0; } continue; }
    f.spd = 0;
    if (f.st === 'cover') { f.duck = true; f.a = Math.atan2(P.x - f.x, P.z - f.z); f.shootT -= dt; if (f.shootT <= 0 && f.hitT <= 0) { f.st = 'aim'; f.t = 0; f.burst = f.gun === 'smg' ? 5 + ri(0, 4) : 1 + ri(0, 2); } }
    else if (f.st === 'aim') { f.duck = false; f.a = Math.atan2(P.x - f.x, P.z - f.z); if (f.t > .55) { f.st = 'fire'; f.t = 0; } }
    else if (f.st === 'fire') { f.duck = false; if (f.t > GUNS[f.gun].rate * 1.6) { f.t = 0; if (f.ammo <= 0) { f.ammo = GUNS[f.gun].mag; f.st = 'cover'; f.shootT = GUNS[f.gun].rel + 1; continue; } foeFire(f); if (--f.burst <= 0) { f.st = 'cover'; f.shootT = 1.6 + rnd() * 2.4; } } }
  }
  /* vita che torna se non ti colpiscono */
  if (CMB.regenT > 0) CMB.regenT -= dt; else if (P.hp > 0 && P.hp < 100) P.hp = Math.min(100, P.hp + dt * 9);
}
function updGun(dt) {
  if (CMB.cd > 0) CMB.cd -= dt; if (CMB.flash > 0) CMB.flash -= dt; if (P.shootT > 0) P.shootT -= dt; if (P.hitT > 0) P.hitT -= dt;
  if (CMB.rel > 0) { CMB.rel -= dt; if (CMB.rel <= 0) CMB.ammo = GUNS[P.gun].mag; }
  CMB.tgt = P.gun && !P.veh ? pickTarget() : null;
  if (P.duck && P.spd > .5) P.duck = false;
  if (IN.fire && P.gun === 'smg') playerFire();
  updFoes(dt); FX.upd(dt);
}
function toggleDuck() { if (!P.gun || P.veh) return; P.duck = !P.duck; if (P.duck) { P.vx = P.vz = 0; const n = foeAlive().sort((a, b) => dist(a.x, a.z, P.x, P.z) - dist(b.x, b.z, P.x, P.z))[0]; if (n && !coverBetween(P.x, P.z, n.x, n.z)) toast('Qui sei allo scoperto: accovacciati dietro un muro o un\'auto.'); } }

/* ---------- effetti: scie dei proiettili, lampi, sangue ---------- */
const FX = { items:[], pools:[], tex:null,
  glow() { if (this.tex) return this.tex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return this.tex = new THREE.CanvasTexture(c); },
  sprite(col, sz, add) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:this.glow(), color:col, transparent:true, depthWrite:false, blending:add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.scale.setScalar(sz); R.scene.add(s); return s; },
  add(o, life, upd) { this.items.push({ o, life, t:0, upd }); },
  upd(dt) { for (let i = this.items.length - 1; i >= 0; i--) { const e = this.items[i]; e.t += dt; if (e.t >= e.life) { R.scene.remove(e.o); if (e.o.material) e.o.material.dispose(); if (e.o.geometry && e.o.geometry !== GEO.sph) e.o.geometry.dispose(); this.items.splice(i, 1); continue; } if (e.upd) e.upd(e, dt); } },
  pool(x, z) { const m = new THREE.Mesh(GEO.disc, new THREE.MeshBasicMaterial({ color:0x4a0606, transparent:true, opacity:.85, depthWrite:false })); m.position.set(x, .06, z); m.scale.set(.1, 1, .1); R.scene.add(m); this.pools.push(m);
    this.add(new THREE.Object3D(), 2.5, (e) => m.scale.set(.1 + Math.min(1, e.t / 2.5) * 1.5, 1, .1 + Math.min(1, e.t / 2.5) * 1.2)); }
};
function shotFx(from, ex, ey, ez, G) {
  const a = from.a, mx = from.x + Math.sin(a) * .55 - Math.cos(a) * .12, mz = from.z + Math.cos(a) * .55 + Math.sin(a) * .12, my = from.duck ? .95 : 1.35;
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(mx, my, mz), new THREE.Vector3(ex, ey, ez)]), ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color:0xffe7a0, transparent:true, opacity:.75 }));
  R.scene.add(ln); FX.add(ln, .07);
  const fl = FX.sprite(0xffc04a, .9, true); fl.position.set(mx, my, mz); FX.add(fl, .06);
  const im = FX.sprite(0xcfc6b0, .35); im.position.set(ex, ey, ez); FX.add(im, .25, (e) => { e.o.material.opacity = 1 - e.t / .25; e.o.scale.setScalar(.35 + e.t * 2); });
}
function bloodFx(x, y, z, n) {
  for (let i = 0; i < n; i++) { const s = FX.sprite(0x8a0a0a, .14 + rnd() * .12); s.position.set(x + (rnd() - .5) * .3, y, z + (rnd() - .5) * .3); const vx = (rnd() - .5) * 2.2, vy = 1 + rnd() * 1.8, vz = (rnd() - .5) * 2.2;
    FX.add(s, .5, (e, dt) => { e.o.position.x += vx * dt; e.o.position.z += vz * dt; e.o.position.y = Math.max(.05, e.o.position.y + (vy - 9.8 * e.t) * dt); e.o.material.opacity = 1 - e.t / .5; }); }
}
