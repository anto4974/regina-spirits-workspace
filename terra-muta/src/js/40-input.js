/* ================= COMANDI: tocco, tastiera e mouse, controller (tutti personalizzabili) ================= */
const isTouchDev = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer:fine)').matches);
let dev = isTouchDev ? 'touch' : 'kb', CY = Math.PI, capture = null;
const OPT_KEY = 'da-zero-a-impero-opts';
const KB0 = { fwd:'w', back:'s', left:'a', right:'d', run:'shift', act:'e', veh:'f', horn:'h', fire:' ', cover:'c', phone:'tab', map:'m', camL:'q', camR:'r', pause:'escape' };
const PB0 = { act:0, back:1, veh:2, phone:3, run:4, horn:5, cover:6, fire:7, map:8, pause:9 };
const ACTN = { fwd:'Avanti / accelera', back:'Indietro / frena', left:'Sinistra', right:'Destra', run:'Corri (tieni premuto)', act:'Azione (parla, compra, lavora, ruba)', veh:'Sali e scendi dal mezzo', horn:'Clacson', fire:'Spara (quando hai un\'arma)', cover:'Riparati / alzati', phone:'Telefono', map:'Mappa', camL:'Ruota la visuale a sinistra', camR:'Ruota la visuale a destra', pause:'Pausa', back:'Indietro / chiudi' };
const PADN = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', 'Su', 'Giù', 'Sinistra', 'Destra'];
const opt = { kb:Object.assign({}, KB0), pb:Object.assign({}, PB0), sens:1, gfx:isTouchDev ? 'bassa' : 'media', cam:1, sound:true, gps:true, fps:false };
try { const o = JSON.parse(localStorage.getItem(OPT_KEY) || 'null'); if (o) { Object.assign(opt.kb, o.kb); Object.assign(opt.pb, o.pb); for (const k of ['sens', 'gfx', 'cam', 'sound', 'gps', 'fps']) if (o[k] != null) opt[k] = o[k]; } } catch (e) {}
const saveOpt = () => { try { localStorage.setItem(OPT_KEY, JSON.stringify(opt)); } catch (e) {} };
const keyName = k => !k ? '—' : k === ' ' ? 'Spazio' : k.length === 1 ? k.toUpperCase() : k.startsWith('arrow') ? 'Freccia ' + ({ up:'su', down:'giù', left:'sx', right:'dx' })[k.slice(5)] : k === 'shift' ? 'Maiusc' : k === 'escape' ? 'Esc' : k[0].toUpperCase() + k.slice(1);
const keys = {}, IN = { mx:0, my:0, run:false, act:false, gas:0, brake:0, fire:false }, joy = { id:null, ox:0, oy:0, x:0, y:0 }, look = { id:null, x:0, y:0 }, pad = { prev:[], fi:0 };
let touchRun = false, camZoom = 1;
function refreshHints() { document.body.className = dev; for (const k of document.querySelectorAll('kbd[data-h]')) { const a = k.dataset.h; k.textContent = dev === 'kb' ? keyName(opt.kb[a]) : dev === 'pad' ? (PADN[opt.pb[a]] || '') : ''; } }
function setDev(d) { if (dev === d) return; dev = d; refreshHints(); }

const cv = $('cv');
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') { setDev('kb'); if (S && playing && P.gun && CMB.on && !topScreen()) { if (e.button === 0) { IN.fire = true; playerFire(); } else if (e.button === 2) toggleDuck(); } look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; cv.setPointerCapture(e.pointerId); return; }
  setDev('touch');
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (x < r.width * .45 && joy.id == null) { joy.id = e.pointerId; joy.ox = x; joy.oy = y; joy.x = x; joy.y = y; }
  else if (look.id == null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) { const r = cv.getBoundingClientRect(); joy.x = e.clientX - r.left; joy.y = e.clientY - r.top; }
  else if (e.pointerId === look.id) { const dx = e.clientX - look.x; look.x = e.clientX; look.y = e.clientY; CY -= dx * .006 * opt.sens; }
});
const endPtr = e => { if (e.pointerType === 'mouse') IN.fire = false; if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.ox; joy.y = joy.oy; } if (e.pointerId === look.id) look.id = null; };
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => { camZoom = clamp(camZoom + Math.sign(e.deltaY) * .1, .6, 1.8); }, { passive:true });

function normKey(e) { let k = e.key.toLowerCase(); if (k === 'dead' || k === 'unidentified') k = e.code.toLowerCase(); return k; }
addEventListener('keydown', e => {
  const k = normKey(e);
  if (capture && capture.t === 'kb') { e.preventDefault(); if (k !== 'escape') { for (const a in opt.kb) if (opt.kb[a] === k) opt.kb[a] = ''; opt.kb[capture.a] = k; saveOpt(); } capture = null; refreshHints(); optUI(); return; }
  if (k === 'tab' || k === ' ' || k.startsWith('arrow')) e.preventDefault();
  setDev('kb');
  if (keys[k]) return;
  keys[k] = true;
  if (topScreen()) { if (k === 'escape' || k === opt.kb.phone && $('phone').hidden === false || k === opt.kb.map && !$('mapS').hidden) closeTop(); else if (k === 'enter') { const b = document.activeElement; if (b && b.click) b.click(); } return; }
  for (const a in opt.kb) if (opt.kb[a] === k) press(a, true);
});
addEventListener('keyup', e => { const k = normKey(e); keys[k] = false; for (const a in opt.kb) if (opt.kb[a] === k) press(a, false); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; IN.act = false; IN.fire = false; holdEnd(); });

/* un'azione premuta (da qualsiasi dispositivo) */
function press(a, down) {
  if (!S || !playing) return;
  if (a === 'act') { IN.act = down; if (down) actDown(); else holdEnd(); return; }
  if (a === 'fire') { IN.fire = down; if (down) playerFire(); return; }
  if (!down) return;
  if (a === 'veh') toggleVeh();
  else if (a === 'phone') openPhone();
  else if (a === 'map') openMap();
  else if (a === 'pause') openPause();
  else if (a === 'horn') horn();
  else if (a === 'cover') toggleDuck();
}

/* pulsanti a schermo */
function tbtn(id, a, toggle) { const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); setDev('touch'); b.classList.add('dn'); if (toggle) { touchRun = !touchRun; b.classList.toggle('on', touchRun); } else press(a, true); });
  const up = () => { b.classList.remove('dn'); if (!toggle) press(a, false); };
  b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up); }
tbtn('bAct', 'act'); tbtn('bVeh', 'veh'); tbtn('bHorn', 'horn'); tbtn('bRun', 'run', true); tbtn('bFire', 'fire'); tbtn('bCover', 'cover');
$('bPhone').onclick = () => openPhone(); $('bMap').onclick = () => openMap(); $('bPause').onclick = () => openPause();

/* lettura continua: movimento, corsa, visuale, controller */
function readInput(dt) {
  let mx = 0, my = 0, gas = 0, brake = 0, run = false;
  const K = opt.kb;
  if (keys[K.fwd] || keys.arrowup) my += 1;
  if (keys[K.back] || keys.arrowdown) my -= 1;
  if (keys[K.left] || keys.arrowleft) mx -= 1;
  if (keys[K.right] || keys.arrowright) mx += 1;
  if (keys[K.run]) run = true;
  if (keys[K.camL]) CY += 2 * dt;
  if (keys[K.camR]) CY -= 2 * dt;
  if (joy.id != null) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy), R = 55; if (l > 6) { mx = dx / Math.max(l, R); my = -dy / Math.max(l, R); if (l > R * .92) run = true; } }
  if (touchRun) run = true;
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null;
  if (gp) {
    const ax = gp.axes, dz = v => Math.abs(v) < .18 ? 0 : v, B = i => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > .5);
    const lx = dz(ax[0] || 0), ly = dz(ax[1] || 0), rx = dz(ax[2] || 0);
    if (lx || ly || rx || gp.buttons.some(b => b.pressed)) setDev('pad');
    if (lx || ly) { mx = lx; my = -ly; }
    if (rx) CY -= rx * 2.4 * dt * opt.sens;
    gas = gp.buttons[7] ? gp.buttons[7].value : 0; brake = gp.buttons[6] ? gp.buttons[6].value : 0;
    if (B(opt.pb.run)) run = true;
    for (let i = 0; i < gp.buttons.length; i++) { const now = B(i), was = !!pad.prev[i]; if (now !== was) padBtn(i, now); pad.prev[i] = now; }
  }
  IN.mx = mx; IN.my = my; IN.run = run; IN.gas = gas; IN.brake = brake;
}
function padBtn(i, down) {
  if (capture && capture.t === 'pad') { if (down) { for (const a in opt.pb) if (opt.pb[a] === i) opt.pb[a] = -1; opt.pb[capture.a] = i; saveOpt(); capture = null; refreshHints(); optUI(); } return; }
  const scr = topScreen();
  if (scr) { if (!down) return; if (i === opt.pb.back || i === 1) closeTop(); else if (i === 0) { const b = document.activeElement; if (b && b.click && scr.contains(b)) b.click(); else focusMove(0); } else if (i >= 12 && i <= 15) focusMove(i === 12 || i === 14 ? -1 : 1); return; }
  for (const a in opt.pb) if (opt.pb[a] === i) press(a, down);
}
/* navigazione con il controller tra i pulsanti della schermata aperta */
function focusMove(d) { const scr = topScreen(); if (!scr) return; const bs = [...scr.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent); if (!bs.length) return; let i = bs.indexOf(document.activeElement); i = i < 0 ? 0 : (i + d + bs.length) % bs.length; bs[i].focus(); bs[i].scrollIntoView({ block:'nearest' }); }

/* joystick disegnato sul livello sopra il gioco */
const ov = $('ov'), oc = ov.getContext('2d');
function drawOverlay() {
  const w = ov.clientWidth, h = ov.clientHeight; if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; }
  oc.clearRect(0, 0, w, h);
  if (joy.id == null || dev !== 'touch') return;
  oc.globalAlpha = .5; oc.fillStyle = '#0e1220'; oc.beginPath(); oc.arc(joy.ox, joy.oy, 56, 0, 7); oc.fill();
  const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy), k = l > 56 ? 56 / l : 1;
  oc.globalAlpha = .9; oc.fillStyle = '#fff8e7'; oc.beginPath(); oc.arc(joy.ox + dx * k, joy.oy + dy * k, 26, 0, 7); oc.fill(); oc.globalAlpha = 1;
}
