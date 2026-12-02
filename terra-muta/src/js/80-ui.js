/* ================= INTERFACCIA: HUD, zaino, palazzo, armeria, mappa, opzioni, ciclo principale ================= */
let toastT = 0, bannerT = 0;
function toast(t, s) { const el = $('toast'); el.textContent = t; el.style.opacity = 1; toastT = s || 2.6; }
function banner(t, sub) { const el = $('banner'); el.innerHTML = ''; el.append(t); if (sub) { const s = document.createElement('small'); s.textContent = sub; el.append(s); } el.style.opacity = 1; bannerT = 3.4; }
function hurtFlash() { const el = $('hurt'); el.style.opacity = 1; setTimeout(() => el.style.opacity = 0, 160); }
function bumpRes(k) { const el = document.querySelector('.chip[data-r="' + k + '"]'); if (el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function show(id, on) { $(id).hidden = !on; }
function closeAll() { for (const s of document.querySelectorAll('.screen')) s.hidden = true; }
$('homeIc').src = ICON('base'); $('invIc').src = ICON('zaino'); $('baseIc').src = ICON('palazzo');

/* ---------- HUD ---------- */
let hudT = 0;
function hud(dt) { if (!S || mode === 'title') return; hudT -= dt; toastT -= dt; bannerT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; if (bannerT <= 0) $('banner').style.opacity = 0;
  if (resDirty) { resDirty = false; $('res').innerHTML = Object.keys(RES).map(k => '<span class="chip" data-r="' + k + '" title="' + RESN[k] + '"><img class="ic" src="' + ICON(k) + '" alt="' + RESN[k] + '">' + Math.floor(S.res[k]) + '</span>').join(''); }
  if (invDirty) { invDirty = false; hotUI(); if (mode === 'inv') renderInv(); }
  $('hpI').style.width = (P.hp / P.max * 100) + '%'; $('coreI').style.width = (S.pal.hp / palMax() * 100) + '%';
  if (hudT > 0) return; hudT = .12;
  const alive = MON.filter(m => m.out < 0 && !m.dead).length;
  $('waveT').textContent = S.phase === 'ondata' ? 'Ondata ' + S.wave : S.phase === 'fine' ? 'Fine' : 'Ondata ' + S.wave + ' tra ' + fmt(Math.max(0, S.timer));
  $('waveS').textContent = S.phase === 'ondata' ? (alive + WV.q.length) + ' mostri rimasti' : S.phase === 'prep' ? (S.wave % 5 === 0 ? '⚠️ Arriva un gigante' : 'Esplora, saccheggia, costruisci') : '';
  $('callBtn').hidden = S.phase !== 'prep';
  const w = curW(), g = w.g; $('weap').innerHTML = P.veh ? (P.veh.k === 'auto' ? 'Auto' : 'Elicottero <small>' + Math.round(P.veh.alt) + ' m</small>') : build.on ? 'Costruisci' : (w.it ? IT[w.it.id].n : 'Mazza') + (g.melee ? '' : ' <small>' + (P.rl > 0 ? 'ricarico…' : w.it.m + '/' + g.mag + ' · ' + countItem(g.am)) + '</small>');
  for (const b of document.querySelectorAll('#ord button')) b.classList.toggle('on', b.dataset.o === S.order);
  const fighters = TRP.filter(u => !u.pal && !u.dead).length; $('troopN').textContent = '🪖 ' + fighters + '/' + troopCap() + (S.order === 'attacca' && OUT[S.target] ? ' → ' + OUT[S.target].n : '');
  const c = context(); $('ctx').innerHTML = P.dead > 0 ? 'Torni in piedi tra ' + Math.ceil(P.dead) + '…' : P.tele > 0 ? 'Teletrasporto tra ' + P.tele.toFixed(1) + '…' : c ? (dev === 'kb' ? '<b>[' + keyName(opt.kb.use) + ']</b> ' : dev === 'pad' ? '<b>[' + PADN[opt.pb.use] + ']</b> ' : '<b>✋</b> ') + c.t + (c.c ? ' · ' + costHTML(c.c) : '') : '';
  const heli = P.veh && P.veh.k === 'elicottero';
  $('bUse').style.visibility = c ? 'visible' : 'hidden'; $('bRel').style.visibility = g.melee || build.on || P.veh ? 'hidden' : 'visible'; $('bBuild').classList.toggle('on', build.on); $('bHeal').style.visibility = P.hp < P.max && (countItem('benda') || countItem('medikit')) && !P.veh ? 'visible' : 'hidden';
  $('bJump').innerHTML = heli ? '<span class="e">⬆️</span>Su' : '<span class="e">⤴️</span>Salta'; $('bDodge').innerHTML = heli ? '<span class="e">⬇️</span>Giù' : '<span class="e">💨</span>Schiva'; $('bJump').style.visibility = P.veh && !heli ? 'hidden' : 'visible'; $('bDodge').style.visibility = P.veh && !heli ? 'hidden' : 'visible';
  $('bAtk').style.visibility = P.veh ? 'hidden' : 'visible'; $('bGun').style.visibility = P.veh ? 'hidden' : 'visible'; $('bBuild').style.visibility = P.veh ? 'hidden' : 'visible'; $('hot').style.display = build.on || P.veh ? 'none' : 'flex';
  $('bAtk').innerHTML = build.on ? '<span class="e">🔨</span>Piazza' : g.melee ? '<span class="e">⚔️</span>Colpisci' : '<span class="e">🎯</span>Spara';
  if (build.on) buildCosts(); }
function hotUI() { const el = $('hot'); if (!S) return; el.innerHTML = ''; for (let i = 0; i < 4; i++) { const it = i ? S.hot[i - 1] : null; if (i && !it) continue; const b = document.createElement('button'); b.className = 'hs' + (S.cur === i ? ' on' : ''); b.innerHTML = '<i>' + (i + 1) + '</i><img src="' + ICON(it ? it.id : 'mazza') + '" alt="">' + (it ? '<b>' + it.m + '</b>' : ''); if (it) b.style.borderColor = S.cur === i ? '' : RAR[it.r].c; b.addEventListener('pointerdown', e => { e.stopPropagation(); selGun(i); }); el.append(b); } }
function buildUI() { const el = $('build'); el.hidden = !build.on; if (!build.on || !S) return; el.innerHTML = '';
  buildList().forEach(t => { const d = BD[t], b = document.createElement('button'); b.className = 'card' + (t === build.sel ? ' on' : '') + (t === 'demolisci' ? ' x' : ''); b.dataset.t = t;
    b.innerHTML = t === 'demolisci' ? '<img class="ic2" src="' + ICON('demolisci') + '" alt=""><span class="n">Demolisci</span><span class="c">ridà metà</span>' : '<img class="ic2" src="' + ICON(t) + '" alt=""><span class="n">' + d.n[0] + '</span><span class="c">' + costHTML(d.c) + '</span>';
    b.title = d ? d.d : 'Togli una costruzione'; b.addEventListener('pointerdown', e => { e.stopPropagation(); build.sel = t; buildUI(); toast(d ? d.n[0] + ': ' + d.d : 'Demolisci: guarda una costruzione e piazza'); }); el.append(b); }); }
function buildCosts() { for (const c of document.querySelectorAll('#build .card')) { const d = BD[c.dataset.t]; if (d) c.classList.toggle('no', !canPay(d.c)); } }

/* ---------- zaino ---------- */
let isel = null;
function openInv() { if (mode !== 'play') return; mode = 'inv'; aim = false; hold.a = false; if (locked()) document.exitPointerLock(); isel = null; show('sInv', true); renderInv(); }
function renderInv() { invFix(); const slot = (it, key) => { const b = document.createElement('button'); b.className = 'isl' + (isel === key ? ' sel' : ''); if (it) { b.innerHTML = '<img src="' + ICON(it.id) + '" alt="' + IT[it.id].n + '">' + (it.n ? '<b>' + it.n + '</b>' : '<b>' + it.m + '</b>'); b.title = IT[it.id].n; if (it.r != null) b.style.borderColor = RAR[it.r].c; } b.onclick = () => { isel = isel === key ? null : key; renderInv(); }; return b; };
  const hg = $('iHot'); hg.innerHTML = ''; S.hot.forEach((it, i) => hg.append(slot(it, 'h' + i)));
  $('iRes').innerHTML = Object.keys(RES).map(k => '<span><img class="ic" src="' + ICON(k) + '" alt="">' + RESN[k] + ' ' + Math.floor(S.res[k]) + '</span>').join('');
  const gr = $('iGrid'); gr.innerHTML = ''; S.inv.forEach((it, i) => gr.append(slot(it, 'i' + i)));
  const info = $('iInfo'); info.innerHTML = ''; if (!isel) return; const hot = isel[0] === 'h', idx = +isel.slice(1), it = hot ? S.hot[idx] : S.inv[idx]; if (!it) return;
  const d = IT[it.id], box = document.createElement('div'); box.className = 'li'; const g = d.g;
  box.innerHTML = '<img class="ic2" src="' + ICON(it.id) + '" alt=""><div class="t"><b>' + (it.r != null ? '<span style="color:' + RAR[it.r].c + ';text-shadow:0 1px 0 #1d2433">' + RAR[it.r].n + '</span> ' : '') + d.n + (it.n ? ' ×' + it.n : '') + '</b><span>' + (g ? 'Danno ' + Math.round(g.dmg * RAR[it.r].k) + (g.pel ? '×' + g.pel : '') + ' · caricatore ' + g.mag + ' · ' + IT[g.am].n.toLowerCase() + (g.auto ? ' · automatica' : '') : d.d) + '</span></div>';
  const acts = document.createElement('div'); acts.className = 'bt2'; const btn = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { f(); invDirty = true; renderInv(); }; acts.append(b); };
  if (hot) btn('Togli', () => { invFix(); const k = S.inv.indexOf(null); if (k < 0) return toast('Zaino pieno'); S.inv[k] = it; S.hot[idx] = null; if (S.cur === idx + 1) S.cur = 0; isel = null; });
  else if (d.k === 'arma') btn('Equipaggia', () => { let k = S.hot.indexOf(null); if (k < 0) k = S.cur > 0 ? S.cur - 1 : 0; const old = S.hot[k]; S.hot[k] = it; S.inv[idx] = old; S.cur = k + 1; isel = 'h' + k; toast(d.n + ' pronta al tasto ' + (k + 2)); });
  if (d.k === 'cura') btn('Usa', () => useHeal(it.id));
  if (atBase() && !hot) btn('Vendi ' + Math.max(1, Math.round(d.v * .4 * (it.n || 1) * (it.r != null ? RAR[it.r].k : 1))), () => { give('oro', Math.max(1, Math.round(d.v * .4 * (it.n || 1) * (it.r != null ? RAR[it.r].k : 1)))); S.inv[idx] = null; isel = null; sfx.pick(); });
  if (!hot) btn('Butta', () => { S.inv[idx] = null; isel = null; });
  box.append(acts); info.append(box); }
$('iClose').onclick = () => closeTop();

/* ---------- palazzo, armeria, mercenari, officina, mondo ---------- */
let ptab = 'palazzo';
function openPanel(tab) { if (mode !== 'play') return; if (tab) ptab = tab; mode = 'panel'; aim = false; hold.a = false; if (locked()) document.exitPointerLock(); show('sPanel', true); renderPanel(); }
function renderPanel() { $('pTabs').innerHTML = ''; for (const [k, n] of [['palazzo', 'Palazzo'], ['armeria', 'Armeria'], ['esercito', 'Mercenari'], ['officina', 'Officina'], ['mondo', 'Mondo']]) { const b = document.createElement('button'); b.textContent = n; b.className = ptab === k ? 'on' : ''; b.onclick = () => { ptab = k; renderPanel(); }; $('pTabs').append(b); }
  const body = $('pBody'); body.innerHTML = ''; const res = document.createElement('p'); res.className = 'small'; res.innerHTML = Object.keys(RES).map(k => '<img class="ic" src="' + ICON(k) + '" alt="">' + Math.floor(S.res[k])).join('  ') + '  ' + ['chiodi', 'ingranaggi', 'polvere', 'piastre', 'circuiti'].map(k => '<img class="ic" src="' + ICON(k) + '" alt="' + IT[k].n + '">' + countItem(k)).join(' '); body.append(res);
  const far = !atBase() && ptab !== 'mondo' && ptab !== 'officina'; if (far) { const p = document.createElement('div'); p.className = 'li'; p.innerHTML = '<img class="ic2" src="' + ICON('base') + '" alt=""><div class="t"><b>Sei lontano dalla base</b><span>Per comprare, ingaggiare e migliorare devi essere nel territorio.</span></div>'; const b = document.createElement('button'); b.textContent = 'Teletrasporto'; b.onclick = () => { closeTop(); goHome(); }; p.append(b); body.append(p); }
  const row = (ic, t, sub, btn, ok, fn) => { const d = document.createElement('div'); d.className = 'li'; d.innerHTML = '<img class="ic2" src="' + ICON(ic) + '" alt=""><div class="t"><b>' + t + '</b><span>' + sub + '</span></div>'; if (btn) { const b = document.createElement('button'); b.innerHTML = btn; b.disabled = !ok || far; b.onclick = () => { fn(); renderPanel(); }; d.append(b); } body.append(d); return d; };
  if (ptab === 'palazzo') { const L = S.pal.lvl, nx = PAL[L + 1]; row('palazzo', PALN[L] + ' · livello ' + L, 'Vita ' + Math.round(S.pal.hp) + '/' + palMax() + ' · territorio ' + terr() + ' m · posti mercenari ' + troopCap());
    if (nx) { const d = row('palazzo', 'Livello ' + (L + 1) + ': ' + PALN[L + 1], 'Vita ' + nx.hp + ' · territorio ' + nx.terr + ' m · +' + (nx.cap - PAL[L].cap) + ' posti' + (L + 1 === 2 ? ' · sblocca il grado corazzato' : L + 1 === 3 ? ' · sblocca il grado élite e l\'elicottero' : L + 1 === 4 ? ' · sblocca cecchino, mitragliere, assalto' : '')); d.lastChild.remove();
      const bt = document.createElement('div'); bt.className = 'bt2'; const b1 = document.createElement('button'); b1.innerHTML = 'Con materiali<br>' + costHTML(nx.c); b1.disabled = !canPay(nx.c) || far; b1.onclick = () => { palUp(false); renderPanel(); }; const b2 = document.createElement('button'); b2.innerHTML = 'Con le ondate<br>' + Math.min(S.wave - 1, nx.w) + '/' + nx.w; b2.disabled = S.wave - 1 < nx.w || far; b2.onclick = () => { palUp(true); renderPanel(); }; bt.append(b1, b2); d.append(bt); }
    if (S.pal.hp < palMax()) row('muro', 'Ripara il palazzo', 'Rimette in piedi le mura', 'Ripara ' + costHTML({ pietra:20, legno:20 }), canPay({ pietra:20, legno:20 }), () => { if (pay({ pietra:20, legno:20 })) { S.pal.hp = Math.min(palMax(), S.pal.hp + palMax() * .3); sfx.place(); } }); }
  else if (ptab === 'armeria') { for (const [id, n, c] of SHOP) { const d = IT[id]; row(id, d.n + (n > 1 ? ' ×' + n : ''), d.g ? 'Danno ' + d.g.dmg + (d.g.pel ? '×' + d.g.pel : '') + ' · caricatore ' + d.g.mag + (d.g.auto ? ' · automatica' : '') + ' · usa ' + IT[d.g.am].n.toLowerCase() : d.d, costHTML(c), canPay(c), () => { if (pay(c)) { addItem(id, n, 0); sfx.pick(); toast(d.n + ' nello zaino' + (d.k === 'arma' ? ': equipaggiala dallo zaino' : '')); } }); }
    const hc = { oro:900, ferro:40, circuiti:5, pl:3 }; if (!VEH.some(v => v.k === 'elicottero')) row('elicottero', 'Elicottero', 'Vola sopra mostri e mura. Atterra vicino al palazzo.', costHTML(hc), canPay(hc) && S.pal.lvl >= 3, () => { if (pay(hc)) { addVeh('elicottero', -12, 12, 0); banner('Elicottero pronto!', 'Ti aspetta accanto al palazzo'); persist(); } });
    if (!VEH.some(v => v.k === 'auto')) row('auto', 'Auto nuova', 'Se hai perso la tua', costHTML({ oro:150 }), canPay({ oro:150 }), () => { if (pay({ oro:150 })) addVeh('auto', 12, -12, 0); }); }
  else if (ptab === 'esercito') { const n = TRP.filter(u => !u.pal && !u.dead).length, cap = troopCap(); const p = document.createElement('p'); p.innerHTML = 'Mercenari: <b>' + n + '/' + cap + '</b>. Più posti con le ⛺ caserme e i livelli del palazzo. ' + palName() + ' ti segue sempre e non conta.'; body.append(p);
    for (const k in LINES) { const L = LINES[k], lock = L.w && S.wave < L.w, st = tStats(k), have = TRP.filter(u => u.t === k && !u.dead).length;
      row(L.e, st.n + ' <small>(' + have + ')</small>', lock ? 'Si sblocca all\'ondata ' + L.w : L.d + ' · Vita ' + st.hp + (st.dmg ? ' · Danno ' + st.dmg : '') + (st.rng > 3 ? ' · Gittata ' + st.rng : ''), lock ? '🔒' : 'Ingaggia ' + costHTML(L.c), !lock && n < cap && canPay(L.c), () => hire(k));
      const t = S.mt[k] || 0, c = L.up[t]; if (c) row(L.e, '↑ Promuovi in ' + L.tiers[t + 1].n, 'Tutti i ' + L.tiers[t].n.toLowerCase() + ' diventano ' + L.tiers[t + 1].n.toLowerCase() + ': vita ' + L.tiers[t + 1].hp + ', danno ' + L.tiers[t + 1].dmg, costHTML(c), canPay(c) && S.pal.lvl >= c.pl, () => promote(k));
      if (k === 'tiro' && t === 2) for (const br in L.br) { const b = L.br[br]; row(L.e, '⇢ ' + b.n, 'Vita ' + b.hp + ' · danno ' + b.dmg + ' · gittata ' + b.rng + ' · colpi/s ' + b.rate + '. Scelta definitiva.', costHTML(L.brc), canPay(L.brc) && S.pal.lvl >= L.brc.pl, () => branch(br)); } }
    const h = document.createElement('p'); h.className = 'small'; h.textContent = 'Ordini (in alto a destra): Difendi = stanno intorno al palazzo · Seguimi = vengono con te · Attacca = assaltano l\'avamposto scelto in Mondo o sulla mappa.'; body.append(h); }
  else if (ptab === 'officina') { for (const k in UPG) { const u = UPG[k], l = up(k), mx = l >= u.max, c = u.c(l); row(u.e, u.n + ' <span class="pips">' + Array.from({ length:u.max }, (_, i) => '<i class="' + (i < l ? 'f' : '') + '"></i>').join('') + '</span>', u.d, mx ? 'Massimo' : costHTML(c), !mx && canPay(c), () => buyUp(k)); } }
  else { for (const t of TOWNS) { const tot = t.loot.length, op = t.loot.filter(l => S.open[l.id] != null).length; row(t.city ? 'palazzo' : 'casa', (t.city ? 'Città di ' : 'Villaggio di ') + t.n, op + '/' + tot + ' posti già saccheggiati · ' + Math.round(Math.hypot(t.x - P.x, t.z - P.z)) + ' m'); }
    for (const o of OUT) { const st = outSt(o), d = Math.round(Math.hypot(o.x - P.x, o.z - P.z)); row(st.st === 'inf' ? 'demolisci' : 'staccionata', 'Avamposto ' + o.n + (S.target === o.id ? ' ⭐' : ''), (st.st === 'inf' ? 'Occupato · livello ' + st.lvl : 'Liberato · torna occupato all\'ondata ' + st.back) + ' · ' + d + ' m', st.st === 'inf' ? (S.target === o.id ? 'Bersaglio ✓' : 'Bersaglio') : '', st.st === 'inf', () => { S.target = o.id; setOrder('attacca'); }); } } }
function buyUp(k) { const u = UPG[k], l = up(k); if (l >= u.max || !pay(u.c(l))) return; S.up[k] = l + 1; sfx.story();
  if (k === 'vita') { P.max = 100 + 25 * up('vita'); P.hp = P.max; } if (k === 'zaino') invFix(); if (k === 'truppe') for (const t of TRP) { applyStats(t); t.hp = t.max; } toast(u.n + ' migliorato!'); persist(); }

/* ---------- mappa ---------- */
let mapZ = 1, BASEIMG = null, WORLDIMG = null, worldRow = 0;
const WIMG = 500;
function genBaseImg() { const c = document.createElement('canvas'); c.width = c.height = 320; const g = c.getContext('2d'), im = g.createImageData(320, 320);
  for (let y = 0; y < 320; y++) for (let x = 0; x < 320; x++) { const wx = x - 160, wz = y - 160, h = hgt(wx, wz), col = h < WL ? [.23, .62, .94] : gcol(wx, wz, h), i = (y * 320 + x) * 4; im.data[i] = col[0] * 255; im.data[i + 1] = col[1] * 255; im.data[i + 2] = col[2] * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); BASEIMG = c; WORLDIMG = document.createElement('canvas'); WORLDIMG.width = WORLDIMG.height = WIMG; worldRow = 0; }
function growWorldImg() { if (!WORLDIMG || worldRow >= WIMG) return; const g = WORLDIMG.getContext('2d'), rows = 6, im = g.createImageData(WIMG, rows), k = HALF * 2 / WIMG;
  for (let y = 0; y < rows; y++) for (let x = 0; x < WIMG; x++) { const wx = -HALF + (x + .5) * k, wz = -HALF + (worldRow + y + .5) * k, h = baseH(wx, wz), col = h < WL ? [.23, .62, .94] : gcol(wx, wz, h), i = (y * WIMG + x) * 4; im.data[i] = col[0] * 255; im.data[i + 1] = col[1] * 255; im.data[i + 2] = col[2] * 255; im.data[i + 3] = 255; }
  g.putImageData(im, 0, worldRow); worldRow += rows; }
function drawIcons(g, toS, sc, big) {
  for (const t of TOWNS) { const [x, y] = toS(t.x, t.z); if (sc * t.r > 6) { g.fillStyle = t.city ? '#c9cfd9' : '#e8dcc4'; g.beginPath(); g.arc(x, y, t.r * sc, 0, TAU); g.fill(); g.fillStyle = '#8a939e'; for (const h of t.houses) { const [hx, hy] = toS(h.x - h.w / 2, h.z - h.d / 2); g.fillRect(hx, hy, Math.max(1, h.w * sc), Math.max(1, h.d * sc)); } } else { g.fillStyle = t.city ? '#8a939e' : '#c9a46a'; g.strokeStyle = '#1d2433'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, t.city ? 6 : 4, 0, TAU); g.fill(); g.stroke(); }
    if (big) { g.font = '400 ' + (t.city ? 15 : 12) + 'px "Lilita One",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#1d2433'; g.fillStyle = '#fff'; g.strokeText(t.n, x, y - (t.city ? 10 : 7)); g.fillText(t.n, x, y - (t.city ? 10 : 7)); } }
  for (const b of BLIST) { const [x, y] = toS(b.x, b.z); g.fillStyle = b.d.tur ? '#ffc53d' : b.t === 'caserma' ? '#ff5d5d' : '#f3e2b6'; const s = Math.max(2, G * sc); g.fillRect(x - s / 2, y - s / 2, s, s); }
  { const [x, y] = toS(0, 0); g.fillStyle = '#ffc53d'; g.beginPath(); g.arc(x, y, Math.max(5, 4.5 * sc), 0, TAU); g.fill(); g.strokeStyle = '#1d2433'; g.lineWidth = 2; g.stroke(); }
  for (const o of OUT) { const [x, y] = toS(o.x, o.z), st = outSt(o); g.fillStyle = st.st === 'inf' ? '#ff4d6d' : '#4cd27a'; g.strokeStyle = '#1d2433'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, big ? 8 : 5, 0, TAU); g.fill(); g.stroke(); if (S.target === o.id) { g.fillStyle = '#ffe066'; g.font = (big ? 18 : 12) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('★', x, y - (big ? 11 : 7)); } }
  for (const v of VEH) { const [x, y] = toS(v.x, v.z); g.fillStyle = v.k === 'auto' ? '#ff5d5d' : '#ffc53d'; g.fillRect(x - 3, y - 3, 6, 6); }
  for (const u of TRP) if (!u.dead) { const [x, y] = toS(u.x, u.z); g.fillStyle = u.pal ? '#ffe066' : '#4fb3ff'; g.fillRect(x - 2, y - 2, 4, 4); }
  for (const m of MON) if (!m.dead) { const [x, y] = toS(m.x, m.z); g.fillStyle = m.d.boss ? '#ff00aa' : '#ff3b3b'; const s = m.d.boss ? 7 : 3; g.fillRect(x - s / 2, y - s / 2, s, s); }
  const [px, py] = toS(P.x, P.z); g.save(); g.translate(px, py); g.rotate(P.a + Math.PI / 2); g.fillStyle = '#fff'; g.strokeStyle = '#1d2433'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke(); g.restore(); }
function drawMini() { const c = $('mm'), d = Math.min(window.devicePixelRatio || 1, 2), s = c.clientWidth || 132; if (c.width !== Math.round(s * d)) { c.width = c.height = Math.round(s * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const sc = (P.veh ? .55 : 1.1) * s / 132, toS = (x, z) => [s / 2 + (x - P.x) * sc, s / 2 + (z - P.z) * sc];
  g.fillStyle = '#20304a'; g.fillRect(0, 0, s, s); g.save(); g.beginPath(); g.arc(s / 2, s / 2, s / 2, 0, TAU); g.clip();
  if (Math.abs(P.x) < 100 && Math.abs(P.z) < 100 && BASEIMG && !P.veh) g.drawImage(BASEIMG, P.x + 160 - s / 2 / sc, P.z + 160 - s / 2 / sc, s / sc, s / sc, 0, 0, s, s);
  else if (WORLDIMG) { const k = WIMG / (HALF * 2); g.imageSmoothingEnabled = true; g.drawImage(WORLDIMG, (P.x - s / 2 / sc + HALF) * k, (P.z - s / 2 / sc + HALF) * k, s / sc * k, s / sc * k, 0, 0, s, s); }
  g.strokeStyle = 'rgba(255,224,102,.7)'; g.lineWidth = 1.5; g.beginPath(); const [cx, cy] = toS(0, 0); g.arc(cx, cy, terr() * sc, 0, TAU); g.stroke(); drawIcons(g, toS, sc, false); g.restore(); }
function openMap() { if (mode !== 'play') return; mode = 'map'; if (locked()) document.exitPointerLock(); show('sMap', true); drawMap(); }
function drawMap() { const c = $('mapc'), d = Math.min(window.devicePixelRatio || 1, 2), s = c.clientWidth || 400; c.width = c.height = s * d; const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const span = mapZ ? 900 : HALF * 2, sc = s / span, ox0 = mapZ ? -span / 2 : -HALF, toS = (x, z) => [(x - ox0) * sc, (z - ox0) * sc];
  g.fillStyle = '#20304a'; g.fillRect(0, 0, s, s); const k = WIMG / (HALF * 2); g.drawImage(WORLDIMG, (ox0 + HALF) * k, (ox0 + HALF) * k, span * k, span * k, 0, 0, s, s);
  if (worldRow < WIMG) { g.fillStyle = 'rgba(32,48,74,.7)'; g.fillRect(0, (-HALF + worldRow * HALF * 2 / WIMG - ox0) * sc, s, s); g.fillStyle = '#fff'; g.font = '800 14px Nunito,sans-serif'; g.textAlign = 'center'; g.fillText('Sto disegnando la mappa…', s / 2, s - 14); }
  g.strokeStyle = 'rgba(255,224,102,.8)'; g.lineWidth = 2; g.beginPath(); const [cx, cy] = toS(0, 0); g.arc(cx, cy, terr() * sc, 0, TAU); g.stroke(); drawIcons(g, toS, sc, true); c._toW = (sx, sy) => [sx / sc + ox0, sy / sc + ox0]; }
$('mapc').addEventListener('pointerdown', e => { const c = $('mapc'), r = c.getBoundingClientRect(); if (!c._toW) return; const [x, z] = c._toW(e.clientX - r.left, e.clientY - r.top); let bo = null, bd = mapZ ? 30 : 70; for (const o of OUT) { const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; bo = o; } }
  if (bo) { if (outSt(bo).st !== 'inf') { toast(bo.n + ' è già liberato'); return; } S.target = bo.id; setOrder('attacca'); drawMap(); } });
for (const b of document.querySelectorAll('#mTabs button')) b.onclick = () => { mapZ = +b.dataset.z; for (const x of document.querySelectorAll('#mTabs button')) x.classList.toggle('on', x === b); drawMap(); };

/* ---------- opzioni e tasti ---------- */
let optFrom = 'title';
function openOpt(from) { optFrom = from; closeAll(); show('sOpt', true); mode = from === 'title' ? 'title' : 'opt'; syncOpt(); optKeys(); }
function syncOpt() { $('oView').value = opt.view; $('oViewV').textContent = opt.view * CH + ' m'; $('oCam').value = opt.cam; $('oCamV').textContent = opt.cam.toFixed(1); $('oFov').value = opt.fov; $('oFovV').textContent = opt.fov + '°'; $('oSens').value = opt.sens; $('oSensV').textContent = opt.sens.toFixed(1); $('oInv').checked = opt.inv;
  $('oGfx').innerHTML = ''; for (const [k, n] of [['bassa', 'Leggera'], ['media', 'Media'], ['alta', 'Alta']]) { const b = document.createElement('button'); b.textContent = n; b.className = opt.gfx === k ? 'on' : ''; b.onclick = () => { opt.gfx = k; saveOpt(); applyGfx(); if (R3) for (const kk of R3.chunks.keys()) R3.dirty.add(kk); syncOpt(); }; $('oGfx').append(b); } }
for (const [id, k, f] of [['oView', 'view', v => Math.round(v)], ['oCam', 'cam', Number], ['oFov', 'fov', Math.round], ['oSens', 'sens', Number]]) $(id).addEventListener('input', e => { opt[k] = f(+e.target.value); saveOpt(); syncOpt(); });
$('oInv').addEventListener('change', e => { opt.inv = e.target.checked; saveOpt(); });
function optKeys() { const el = $('oKeys'); if (!el || $('sOpt').hidden) return; el.innerHTML = '<b>Azione</b><b>Tastiera</b><b>Controller</b>';
  for (const a of Object.keys(ACTN)) { const l = document.createElement('span'); l.textContent = ACTN[a]; el.append(l);
    const kb = document.createElement('button'); if (a in opt.kb) { kb.textContent = capture && capture.t === 'kb' && capture.a === a ? '…premi' : keyName(opt.kb[a]); kb.className = capture && capture.a === a && capture.t === 'kb' ? 'w' : ''; kb.onclick = () => { capture = { t:'kb', a }; optKeys(); }; } else { kb.textContent = a === 'hit' ? 'Clic sx' : a === 'aim' ? 'Clic dx' : a === 'zoom' ? 'Rotella' : '—'; kb.disabled = true; } el.append(kb);
    const pb = document.createElement('button'); if (a in opt.pb) { pb.textContent = capture && capture.t === 'pad' && capture.a === a ? '…premi' : PADN[opt.pb[a]] || '—'; pb.className = capture && capture.a === a && capture.t === 'pad' ? 'w' : ''; pb.onclick = () => { capture = { t:'pad', a }; optKeys(); }; } else { pb.textContent = a === 'fwd' || a === 'back' || a === 'left' || a === 'right' ? 'Levetta sx' : '—'; pb.disabled = true; } el.append(pb); } }
$('oReset').onclick = () => { opt.kb = Object.assign({}, KB0); opt.pb = Object.assign({}, PB0); saveOpt(); refreshHints(); optKeys(); };
$('oClose').onclick = () => { capture = null; show('sOpt', false); if (optFrom === 'title') titleUI(); else { show('sPause', true); mode = 'pause'; } };

/* ---------- schermate ---------- */
function closeTop() { if (!$('sOpt').hidden) return $('oClose').onclick(); if (!$('sHelp').hidden) return $('hClose').onclick(); if (mode === 'panel' || mode === 'map' || mode === 'pause' || mode === 'inv') { closeAll(); mode = 'play'; resDirty = invDirty = true; } else if (!$('sSetup').hidden) titleUI(); }
function openPause() { if (mode !== 'play') return; mode = 'pause'; aim = false; hold.a = false; if (locked()) document.exitPointerLock(); persist(); show('sPause', true); }
$('zRes').onclick = () => closeTop(); $('zOpt').onclick = () => { show('sPause', false); openOpt('pause'); }; $('zHelp').onclick = () => { show('sPause', false); show('sHelp', true); mode = 'help'; };
$('zInv').onclick = () => { closeTop(); openInv(); }; $('zMap').onclick = () => { closeTop(); openMap(); }; $('zHome').onclick = () => { closeTop(); goHome(); }; $('zWave').onclick = () => { closeTop(); callWave(); };
$('hClose').onclick = () => { show('sHelp', false); if (S && S.phase !== 'fine') { mode = 'play'; } };
$('zQuit').onclick = () => { persist(); closeAll(); titleUI(); };
$('pClose').onclick = () => closeTop(); $('mClose').onclick = () => closeTop();
$('callBtn').addEventListener('pointerdown', e => { e.stopPropagation(); callWave(); });
const hb = (id, f) => $(id).addEventListener('pointerdown', e => { e.stopPropagation(); f(); });
hb('mapBtn', openMap); hb('mm', openMap); hb('baseBtn', () => openPanel()); hb('pauseBtn', openPause); hb('homeBtn', goHome); hb('invBtn', openInv);
for (const b of document.querySelectorAll('#ord button')) b.addEventListener('pointerdown', e => { e.stopPropagation(); if (S.order !== b.dataset.o) setOrder(b.dataset.o); });
tapBtn('bAtk', () => attack(true), 'atk'); tapBtn('bJump', jump, 'up'); tapBtn('bDodge', dodge, 'down'); tapBtn('bUse', useAct); tapBtn('bBuild', toggleBuild); tapBtn('bGun', swapGun); tapBtn('bRel', reload); tapBtn('bHeal', () => useHeal());
let setup = { hero:'lisa', diff:'normale', prep:15 };
function titleUI() { mode = 'title'; closeAll(); $('hud').hidden = true; show('sTitle', true); const s = loadSave(); $('tCont').hidden = !s; if (s) $('tCont').textContent = 'Continua · ondata ' + s.wave + ' (' + DIFF[s.diff].n + ')'; const b = best(); $('tBest').textContent = b.wave ? 'Record: ondata ' + b.wave + ' · ' + b.kills + ' mostri' : ''; }
function setupUI() { closeAll(); show('sSetup', true); const h = $('heroes'), d = $('diffs'), p = $('preps'); h.innerHTML = ''; d.innerHTML = ''; p.innerHTML = '';
  for (const k in HEROES) { const b = document.createElement('button'); b.className = 'opt' + (setup.hero === k ? ' on' : ''); b.innerHTML = '<b>' + HEROES[k].n + '</b><span>Con te ci sarà ' + HEROES[k].pal + ', che ti segue a modo suo</span>'; b.onclick = () => { setup.hero = k; setupUI(); }; h.append(b); }
  for (const [m, t] of [[15, 'Ritmo serrato'], [20, 'Più tempo per esplorare']]) { const b = document.createElement('button'); b.className = 'opt' + (setup.prep === m ? ' on' : ''); b.innerHTML = '<b>Ogni ' + m + ' minuti</b><span>' + t + '</span>'; b.onclick = () => { setup.prep = m; setupUI(); }; p.append(b); }
  for (const k in DIFF) { const b = document.createElement('button'); b.className = 'opt' + (setup.diff === k ? ' on' : ''); b.innerHTML = '<b>' + DIFF[k].n + '</b><span>' + DIFF[k].d + '</span>'; b.onclick = () => { setup.diff = k; setupUI(); }; d.append(b); } }
$('tNew').onclick = () => { if (loadSave() && !confirm('Iniziare da capo? La partita salvata verrà sostituita.')) return; setupUI(); };
$('tCont').onclick = () => { const s = loadSave(); if (s) begin(s); };
$('tOpt').onclick = () => openOpt('title'); $('sBack').onclick = () => titleUI();
$('sGo').onclick = () => begin(fresh(setup.diff, setup.hero, setup.prep));
$('gNew').onclick = () => { closeAll(); setupUI(); }; $('gMenu').onclick = () => titleUI();
function begin(s) { closeAll(); $('tLoad').textContent = ''; startGame(s); genBaseImg(); mode = 'play'; $('hud').hidden = false; resDirty = invDirty = true; buildUI(); refreshHints(); tipT = 2; if (S.wave === 1 && S.time < 1) banner('Difendi il palazzo!', 'La prima orda arriva tra ' + S.prep + ' minuti'); else banner('Ondata ' + S.wave, 'Bentornato, ' + HEROES[S.hero].n); persist(); }
function showOver(rec) { mode = 'over'; if (locked()) document.exitPointerLock(); closeAll(); show('sOver', true); $('gText').textContent = 'Hai resistito fino all\'ondata ' + S.wave + ' e abbattuto ' + S.kills + ' mostri.' + (rec ? ' Nuovo record!' : ''); }
document.addEventListener('visibilitychange', () => { if (document.hidden && S && mode !== 'title') { persist(); if (mode === 'play') openPause(); } });
window.addEventListener('pagehide', () => { if (S && mode !== 'title') persist(); });

/* ---------- livello 2D: barre, numeri, mirino ---------- */
const PV = new THREE.Vector3();
function proj(x, y, z) { PV.set(x, y, z).project(R3.cam); if (PV.z > 1 || PV.z < -1) return null; return [(PV.x + 1) / 2 * W, (1 - PV.y) / 2 * H]; }
function barAt(x, y, w, k, c) { ox.fillStyle = 'rgba(14,18,32,.8)'; ox.fillRect(x - w / 2 - 2, y - 2, w + 4, 8); ox.fillStyle = c; ox.fillRect(x - w / 2, y, w * clamp(k, 0, 1), 4); }
const label = (t, x, y, c, sz) => { ox.font = '400 ' + (sz || 15) + 'px "Lilita One",sans-serif'; ox.lineWidth = 3; ox.strokeStyle = '#1d2433'; ox.fillStyle = c || '#fff'; ox.strokeText(t, x, y); ox.fillText(t, x, y); };
function drawOverlay() { ox.clearRect(0, 0, W, H); if (!S || mode === 'title' || !R3) return; ox.textAlign = 'center';
  for (const m of MON) { if (m.dead || (m.hp >= m.max && !m.elite && !m.d.boss)) continue; if ((m.x - P.x) ** 2 + (m.z - P.z) ** 2 > 2500) continue; const s = proj(m.x, m.y + m.h + .35, m.z); if (s) barAt(s[0], s[1], m.d.boss ? 60 : 34, m.hp / m.max, m.elite ? '#ffc53d' : '#ff5d5d'); }
  for (const b of BLIST) { if (b.hp >= b.max || (b.x - P.x) ** 2 + (b.z - P.z) ** 2 > 3600) continue; const s = proj(b.x, b.y + 3.2, b.z); if (s) barAt(s[0], s[1], 30, b.hp / b.max, '#ffc53d'); }
  for (const u of TRP) { if (u.dead || (u.x - P.x) ** 2 + (u.z - P.z) ** 2 > 3600) continue; const s = proj(u.x, u.y + 2.2, u.z); if (!s) continue; if (u.pal) label('⭐ ' + palName(), s[0], s[1] - 6, '#ffe066', 13); else if ((u.x - P.x) ** 2 + (u.z - P.z) ** 2 < 150) label(u.d.n, s[0], s[1] - 6, '#cfe8ff', 11); if (u.hp < u.max) barAt(s[0], s[1], 26, u.hp / u.max, '#4cd27a'); }
  for (const k in nests) { const n = nests[k]; if (n.dead || n.hp >= n.max) continue; const s = proj(n.x, n.y + 3.4, n.z); if (s) barAt(s[0], s[1], 60, n.hp / n.max, '#b26bff'); }
  if (CORE.hitT > 0 || S.pal.hp < palMax() * .5) { const s = proj(0, 12, 0); if (s) barAt(s[0], s[1], 70, S.pal.hp / palMax(), '#ff8a3d'); }
  for (const t of TOWNS) { const d = Math.hypot(t.x - P.x, t.z - P.z); if (d > t.r + 40 && d < opt.view * CH + 200) { const s = proj(t.x, t.h + 25, t.z); if (s && s[0] > 0 && s[0] < W) label((t.city ? '🏙 ' : '🏘 ') + t.n + ' ' + Math.round(d) + ' m', s[0], s[1], '#fff', 13); } }
  for (const f of FLOAT) { if (f.boom) { const s = proj(f.x, f.y + 1, f.z); if (!s) continue; const k = 1 - f.life / .45; ox.fillStyle = 'rgba(255,170,60,' + (1 - k) * .6 + ')'; ox.beginPath(); ox.arc(s[0], s[1], 20 + k * 90 * f.r / 4, 0, TAU); ox.fill(); continue; }
    const s = proj(f.x, f.y, f.z); if (!s) continue; ox.globalAlpha = clamp(f.life * 1.6, 0, 1); label(f.t, s[0], s[1], f.c, f.big ? 18 : 15); ox.globalAlpha = 1; }
  const boss = MON.find(m => m.d.boss && !m.dead && m.out < 0); if (boss) { const w = Math.min(360, W * .6); label('GIGANTE', W / 2, 96, '#fff', 14); ox.fillStyle = 'rgba(14,18,32,.85)'; ox.fillRect(W / 2 - w / 2 - 3, 101, w + 6, 14); ox.fillStyle = '#ff3bb0'; ox.fillRect(W / 2 - w / 2, 104, w * boss.hp / boss.max, 8); }
  if (S.phase === 'ondata') { const rr = Math.min(W, H) * .4; for (const a of WV.dirs) { const any = MON.some(m => !m.dead && m.out < 0 && Math.abs(angD(a, Math.atan2(m.z, m.x))) < .5 && Math.hypot(m.x - P.x, m.z - P.z) > 30) || WV.q.length; if (!any) continue; const mx = Math.cos(a) * 80, mz = Math.sin(a) * 80, rel = angD(P.a, Math.atan2(mz - P.z, mx - P.x)); if (Math.abs(rel) < .5) continue;
      const sx = W / 2 + Math.sin(rel) * rr, sy = H / 2 - Math.cos(rel) * rr; ox.save(); ox.translate(sx, sy); ox.rotate(rel); ox.fillStyle = '#ff4d4d'; ox.strokeStyle = '#1d2433'; ox.lineWidth = 3; ox.beginPath(); ox.moveTo(0, -16); ox.lineTo(12, 8); ox.lineTo(-12, 8); ox.closePath(); ox.stroke(); ox.fill(); ox.restore(); } }
  if (!atBase() && (S.phase === 'ondata' || S.timer < 90)) { const s = proj(0, 14, 0); const rel = angD(P.a, Math.atan2(-P.z, -P.x)); if (s && Math.abs(rel) < .7) label('🏰 Base ' + Math.round(Math.hypot(P.x, P.z)) + ' m', s[0], s[1], '#ffe066', 15); }
  if (S.order === 'attacca' && OUT[S.target]) { const o = OUT[S.target], s = proj(o.x, o.h + 8, o.z); if (s && s[0] > 0 && s[0] < W && s[1] > 0 && s[1] < H) label('★ ' + o.n + ' ' + Math.round(Math.hypot(o.x - P.x, o.z - P.z)) + ' m', s[0], s[1], '#ffe066'); }
  if (build.on) { const x = build.i * G, z = build.j * G, s = proj(x, hgt(x, z) + 4.6, z); if (s) { const d = BD[build.sel], t2 = build.ok ? (d ? costTxt(d.c) : 'ti torna metà') : build.why; label(build.sel === 'demolisci' ? 'Demolisci' : d.n[0], s[0], s[1]); ox.font = '800 12px Nunito,sans-serif'; ox.fillStyle = build.ok ? '#bff5cf' : '#ffb3b3'; ox.strokeText(t2, s[0], s[1] + 16); ox.fillText(t2, s[0], s[1] + 16); } }
  else if (P.veh) {}
  else if (gunOn() && P.dead <= 0) { const zoom = aim && curW().g.zoom; if (zoom) { ox.fillStyle = 'rgba(0,0,0,.55)'; ox.beginPath(); ox.rect(0, 0, W, H); ox.arc(W / 2, H / 2, Math.min(W, H) * .38, 0, TAU, true); ox.fill('evenodd'); ox.strokeStyle = 'rgba(0,0,0,.9)'; ox.lineWidth = 2; ox.beginPath(); ox.moveTo(W / 2 - 200, H / 2); ox.lineTo(W / 2 + 200, H / 2); ox.moveTo(W / 2, H / 2 - 200); ox.lineTo(W / 2, H / 2 + 200); ox.stroke(); }
    else { const c = aim ? 4 : 9 + (curW().g.pel ? 10 : 0); ox.strokeStyle = 'rgba(255,255,255,.95)'; ox.lineWidth = 2; ox.beginPath(); ox.moveTo(W / 2 - c - 6, H / 2); ox.lineTo(W / 2 - c, H / 2); ox.moveTo(W / 2 + c, H / 2); ox.lineTo(W / 2 + c + 6, H / 2); ox.moveTo(W / 2, H / 2 - c - 6); ox.lineTo(W / 2, H / 2 - c); ox.moveTo(W / 2, H / 2 + c); ox.lineTo(W / 2, H / 2 + c + 6); ox.stroke(); } }
  else if (P.dead <= 0) { ox.fillStyle = 'rgba(255,255,255,.8)'; ox.beginPath(); ox.arc(W / 2, H / 2, 2.5, 0, TAU); ox.fill(); }
  if (P.tele > 0) { ox.strokeStyle = '#9fd8ff'; ox.lineWidth = 6; ox.beginPath(); ox.arc(W / 2, H / 2, 40, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - P.tele / 2.2)); ox.stroke(); }
  if (joy.on) { ox.strokeStyle = 'rgba(255,255,255,.5)'; ox.lineWidth = 3; ox.beginPath(); ox.arc(joy.ox, joy.oy, 48, 0, TAU); ox.stroke(); const dx = clamp(joy.x - joy.ox, -48, 48), dy = clamp(joy.y - joy.oy, -48, 48); ox.fillStyle = 'rgba(255,255,255,.7)'; ox.beginPath(); ox.arc(joy.ox + dx, joy.oy + dy, 20, 0, TAU); ox.fill(); } }

/* ---------- ciclo principale ---------- */
let last = performance.now(), miniT = 0;
function frame(t) { requestAnimationFrame(frame); let dt = Math.min(.12, (t - last) / 1000); last = t; padPoll();
  if (mode === 'play' && S) { let s = dt; while (s > 1e-4) { const st = Math.min(s, .034); update(st); s -= st; } }
  try { draw3(mode === 'play' ? dt : Math.min(dt, .05)); } catch (e) { console.error(e); }
  hud(dt); drawOverlay(); if (S && mode !== 'title') { growWorldImg(); miniT -= dt; if (miniT <= 0) { miniT = .1; drawMini(); } } }
init3d(); loadModels(); refreshHints(); titleUI(); requestAnimationFrame(frame);
