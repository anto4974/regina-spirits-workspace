/* ================= COMANDI: tocco, tastiera e mouse, controller (tutti personalizzabili) ================= */
let dev = 'touch', aim = false, CY = -Math.PI / 2, palPick = false; const joy = { on:false, id:null, ox:0, oy:0, x:0, y:0 }, keys = {}, pad = { prev:[], mx:0, my:0, ax:0, ay:0 }, look = { id:null, x:0, y:0 }, hold = {}, mouse = { x:0, y:0, on:false };
const OPT_KEY = 'terra-muta-orde-opts3';
const KB0 = { fwd:'w', back:'s', left:'a', right:'d', jump:' ', sprint:'shift', dodge:'x', use:'e', shoot:'', hit:'', pal:'f', throw:'q', build:'b', reload:'r', heal:'c', inv:'i', home:'h', order:'g', base:'t', wave:'n', map:'m', camL:'z', camR:'v' };
const PB0 = { jump:0, dodge:1, reload:2, pal:3, order:4, build:5, shoot:6, hit:7, inv:8, pause:9, sprint:10, heal:11, use:12, home:13, prev:14, next:15 };
const ACTN = { fwd:'Avanti', back:'Indietro', left:'A sinistra', right:'A destra', jump:'Salta', sprint:'Corri (tieni premuto)', dodge:'Schiva (capriola)', hit:'Colpisci corpo a corpo, piazza', shoot:'Tira con l\'arma a distanza', use:'Usa, apri, sali e scendi dai mezzi', pal:'Comandi al compagno', throw:'Lancia un sasso (missioni)', build:'Costruisci', reload:'Ricarica', heal:'Curati', inv:'Zaino', home:'Teletrasporto alla base', order:'Ordine ai mercenari', base:'Apri il palazzo', wave:'Chiama l\'ondata', map:'Mappa', camL:'Ruota la visuale a sinistra', camR:'Ruota la visuale a destra', pause:'Pausa', prev:'Costruzione precedente', next:'Costruzione successiva' };
const PADN = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', 'Su', 'Giù', 'Sinistra', 'Destra'];
const opt = { kb:Object.assign({}, KB0), pb:Object.assign({}, PB0), sens:1, inv:false, view:4, cam:6.5, fov:60, gfx:'media', camMode:'alto' };
try { const o = JSON.parse(localStorage.getItem(OPT_KEY) || 'null'); if (o) { Object.assign(opt.kb, o.kb); Object.assign(opt.pb, o.pb); for (const k of ['sens', 'inv', 'view', 'cam', 'fov', 'gfx', 'camMode']) if (o[k] != null) opt[k] = o[k]; } else if (/Android|iPhone|iPad/i.test(navigator.userAgent)) { opt.view = 3; opt.gfx = 'bassa'; } } catch (e) {}
const saveOpt = () => { try { localStorage.setItem(OPT_KEY, JSON.stringify(opt)); } catch (e) {} };
const ALTO = () => opt.camMode !== 'spalle';
const keyName = k => !k ? '—' : k === ' ' ? 'Spazio' : k.length === 1 ? k.toUpperCase() : k.startsWith('arrow') ? 'Freccia ' + ({ up:'su', down:'giù', left:'sx', right:'dx' })[k.slice(5)] : k === 'shift' ? 'Maiusc' : k[0].toUpperCase() + k.slice(1);
let capture = null;
function refreshHints() { document.body.className = dev + (S && S.lv && !S.base && mode !== 'levels' && mode !== 'title' ? ' lv' : ''); for (const k of document.querySelectorAll('kbd[data-h]')) { const a = k.dataset.h; k.textContent = dev === 'kb' ? (a === 'back' ? 'Esc' : a === 'hit' && !opt.kb.hit ? 'Clic sx' : a === 'shoot' && !opt.kb.shoot ? 'Clic dx' : keyName(opt.kb[a])) : dev === 'pad' ? (a === 'back' ? 'B' : PADN[opt.pb[a]] || '') : ''; } }
function setDev(d) { if (dev === d) return; dev = d; refreshHints(); }
const locked = () => document.pointerLockElement === cv;
const turn = (dx, dy, k) => { k *= opt.sens; if (ALTO()) { CY += dx * k * .8; return; } k *= aim ? (curR().g.zoom ? .25 : .55) : 1; P.a += dx * k; P.p = clamp(P.p - dy * k * (opt.inv ? -1 : 1), -1.2, .6); };
/* il dito o il mouse hanno toccato il compagno? apre il suo menu. Oppure sceglie dove mandarlo */
function palTap(cx, cy) { if (!S || !R3) return false; if (palPick) { const g = screenToGround(cx, cy); if (g) palGo(g[0], g[1]); palPick = false; return true; } const u = TRP.find(t => t.pal && !t.dead); if (!u) return false; const s = proj(u.x, u.y + 1, u.z); if (s && Math.hypot(s[0] - cx, s[1] - cy) < 46) { openPalMenu(); return true; } return false; }
cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
  if (e.pointerType === 'mouse') { setDev('kb'); mouse.x = cx; mouse.y = cy; mouse.on = true; if (mode !== 'play') return; if (!ALTO() && !locked()) { try { const q = cv.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch (_) {} }
    if (e.button === 0 && (ALTO() || !locked()) && palTap(cx, cy)) return;
    if (e.button === 2) { if (build.on) { build.on = false; buildUI(); } else { hold.r = true; shoot(true); } } else if (e.button === 0) { hold.a = true; attack(true); } else if (e.button === 1) { look.mid = true; } return; }
  setDev('touch'); if (mode !== 'play') return; if (palTap(cx, cy)) return;
  if (cx > W * .42 || joy.on) { if (look.id == null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; } } else { joy.on = true; joy.id = e.pointerId; joy.ox = joy.x = e.clientX; joy.oy = joy.y = e.clientY; }
  try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; if (mode !== 'play') return; if (ALTO()) { if (look.mid) CY += (e.movementX || 0) * .006 * opt.sens; } else if (locked() || e.buttons) turn(e.movementX || 0, e.movementY || 0, .0025); return; }
  if (e.pointerId === look.id) { turn(e.clientX - look.x, e.clientY - look.y, .0058); look.x = e.clientX; look.y = e.clientY; } else if (joy.on && e.pointerId === joy.id) { joy.x = e.clientX; joy.y = e.clientY; } });
const pEnd = e => { if (e.pointerType === 'mouse') { if (e.button === 0) hold.a = false; if (e.button === 2) hold.r = false; if (e.button === 1) look.mid = false; return; } if (e.pointerId === joy.id) joy.on = false; if (e.pointerId === look.id) look.id = null; };
cv.addEventListener('pointerup', pEnd); cv.addEventListener('pointercancel', pEnd); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') mouse.on = false; });
cv.addEventListener('wheel', e => { if (mode !== 'play') return; if (build.on) return buildStep(e.deltaY > 0 ? 1 : -1); opt.cam = clamp(opt.cam + (e.deltaY > 0 ? .8 : -.8), 3, 16); saveOpt(); }, { passive:true });
window.addEventListener('keydown', e => { const k = e.key.toLowerCase();
  if (capture && capture.t === 'kb') { e.preventDefault(); if (k !== 'escape') { for (const a in opt.kb) if (opt.kb[a] === k) opt.kb[a] = opt.kb[capture.a]; opt.kb[capture.a] = k; saveOpt(); } capture = null; refreshHints(); optKeys(); return; }
  if (k === 'tab' || (k === ' ' && mode === 'play')) e.preventDefault(); if (!keys[k]) keyPress(k); keys[k] = true; setDev('kb'); });
window.addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === opt.kb.hit) hold.k = false; if (k === opt.kb.shoot) hold.ks = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const k in hold) hold[k] = false; aim = false; });
const ACT = { use:() => useAct(), build:() => toggleBuild(), reload:() => reload(), dodge:() => dodge(), order:() => MIS ? throwStone() : cycleOrder(), throw:() => throwStone(), base:() => openPanel(), wave:() => callWave(), map:() => openMap(), heal:() => useHeal(), inv:() => openInv(), home:() => MIS && MIS.def.lv ? useArt(2) : goHome(), jump:() => jump(), pal:() => openPalMenu(),
  hit:() => { hold.k = true; attack(true); }, shoot:() => { hold.ks = true; shoot(true); }, pause:() => openPause(), prev:() => MIS && MIS.def.lv ? useArt(0) : build.on && buildStep(-1), next:() => MIS && MIS.def.lv ? useArt(1) : build.on && buildStep(1) };
function keyPress(k) {
  if (mode !== 'play') { if (k === 'escape') closeTop(); else if (mode === 'panel' && k === opt.kb.base) closeTop(); else if (mode === 'map' && k === opt.kb.map) closeTop(); else if (mode === 'inv' && (k === opt.kb.inv || k === 'tab')) closeTop(); return; }
  if (!$('palMenu').hidden) { if (k === 'escape' || k === opt.kb.pal) { closePalMenu(); return; } const n = +k; if (n >= 1 && n <= 5) { $('palMenu').querySelectorAll('button')[n - 1].click(); return; } }
  if (k === 'escape') { if (palPick) { palPick = false; toast('Annullato'); return; } if (build.on) { build.on = false; buildUI(); return; } return openPause(); }
  if (MIS && MIS.def.lv && k >= '1' && k <= '4') return useArt(+k - 1);
  if (build.on && k >= '1' && k <= '9') { const l = buildList(); if (l[+k - 1]) { build.sel = l[+k - 1]; buildUI(); } return; }
  if (k === 'tab') return openInv();
  for (const a in ACT) if (opt.kb[a] === k) return ACT[a](); }
function focusables() { const top = [...document.querySelectorAll('.screen')].find(s => !s.hidden) || (!$('palMenu').hidden && $('palMenu')); return top ? [...top.querySelectorAll('button:not([disabled]),input')].filter(b => b.offsetParent) : []; }
function padPoll() { let gp = null; try { gp = [...navigator.getGamepads()].find(g => g && g.connected); } catch (e) {} if (!gp) { pad.mx = pad.my = pad.ax = pad.ay = 0; pad.sprint = false; return; }
  const dz = v => Math.abs(v) < .2 ? 0 : v; pad.mx = dz(gp.axes[0] || 0); pad.my = dz(gp.axes[1] || 0); pad.ax = dz(gp.axes[2] || 0); pad.ay = dz(gp.axes[3] || 0);
  const b = gp.buttons.map(x => x.pressed || x.value > .5), hit = i => b[i] && !pad.prev[i], pb = opt.pb; if (b.some(x => x) || pad.mx || pad.my || pad.ax || pad.ay) setDev('pad');
  if (capture && capture.t === 'pad') { const i = b.findIndex((x, n) => x && !pad.prev[n]); if (i >= 0) { for (const a in pb) if (pb[a] === i) pb[a] = pb[capture.a]; pb[capture.a] = i; saveOpt(); capture = null; refreshHints(); optKeys(); } pad.prev = b; return; }
  pad.sprint = b[pb.sprint]; pad.jump = b[pb.jump]; pad.dodge = b[pb.dodge];
  if (mode === 'play' && $('palMenu').hidden) { hold.p = b[pb.hit]; hold.pr = b[pb.shoot] && !build.on; for (const a in ACT) if (a !== 'hit' && a !== 'shoot' && pb[a] != null && hit(pb[a])) ACT[a](); if (hit(pb.hit)) attack(true); if (hit(pb.shoot)) shoot(true); if (build.on && hit(1)) { build.on = false; buildUI(); } }
  else { const f = focusables(), cur = f.indexOf(document.activeElement), step = hit(13) || hit(15) ? 1 : hit(12) || hit(14) ? -1 : 0; if (step && f.length) f[(cur + step + f.length) % f.length].focus(); if (hit(0)) { if (cur >= 0) document.activeElement.click(); else if (f.length) f[0].focus(); } if (hit(1) || hit(9)) { if (!$('palMenu').hidden) closePalMenu(); else closeTop(); } }
  pad.prev = b; }
function rawMove() { let x = pad.mx, y = pad.my; if (joy.on) { x = (joy.x - joy.ox) / 48; y = (joy.y - joy.oy) / 48; } const kb = opt.kb; if (keys[kb.left]) x -= 1; if (keys[kb.right]) x += 1; if (keys[kb.fwd]) y -= 1; if (keys[kb.back]) y += 1; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } return [x, y]; }
/* direzione rispetto alla telecamera: avanti = in alto sullo schermo (visuale dall'alto) o dove guardi (dietro le spalle) */
function moveVec() { const [x, y] = rawMove(), yaw = ALTO() ? CY : P.a, ca = Math.cos(yaw), sa = Math.sin(yaw); return [-y * ca - x * sa, -y * sa + x * ca]; }
function tapBtn(id, f, holdKey) { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); setDev(e.pointerType === 'mouse' ? 'kb' : 'touch'); el.classList.add('dn'); if (holdKey) hold[holdKey] = true; f(); });
  const up = () => { el.classList.remove('dn'); if (holdKey) hold[holdKey] = false; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up); }
