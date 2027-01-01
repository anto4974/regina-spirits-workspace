/* ================= INTERFACCIA: HUD, avvisi, finestre, telefono, mappe, opzioni ================= */
function notify(t, c) { const f = $('feed'), d = document.createElement('div'); d.className = 'nt ' + (c || ''); d.innerHTML = t; f.prepend(d); while (f.children.length > 5) f.lastChild.remove(); setTimeout(() => d.remove(), 7000); if (c !== 'r') sfx('note'); }
let toastT = 0; function toast(t) { const e = $('toast'); e.innerHTML = t; e.style.opacity = 1; toastT = 2.4; }
let bannerT = 0; function banner(t, s) { const e = $('banner'); e.innerHTML = esc(t) + (s ? '<small>' + esc(s) + '</small>' : ''); e.style.opacity = 1; bannerT = 3.2; }
function bumpMoney() { const m = $('money'); m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump'); }

/* ---------- finestre di dialogo (mettono in pausa il gioco) ---------- */
const DLGQ = [];
function dlg(title, html, btns) {
  if (!$('dlg').hidden) { DLGQ.push([title, html, btns]); return; }
  const c = $('dlgC'); c.innerHTML = '<h2>' + title + '</h2>' + html + '<div class="btns"></div>';
  const bx = c.querySelector('.btns');
  for (const b of btns || [{ t:'Ok' }]) { const e = document.createElement('button'); e.className = 'btn ' + (b.c || 'w'); e.innerHTML = b.t; if (b.dis) e.disabled = true; e.onclick = () => { if (!b.keep) closeDlg(); if (b.fn) b.fn(); }; bx.appendChild(e); }
  $('dlg').hidden = false; c.scrollTop = 0; setTimeout(() => { const f = bx.querySelector('button:not([disabled])'); if (f && dev !== 'touch') f.focus(); }, 30);
}
function closeDlg() { $('dlg').hidden = true; if (DLGQ.length) { const q = DLGQ.shift(); setTimeout(() => dlg(q[0], q[1], q[2]), 60); } }
function topScreen() { for (const id of ['opt', 'dlg', 'phone', 'mapS']) if (!$(id).hidden) return $(id); return null; }
function closeTop() { const s = topScreen(); if (!s) return; if (s.id === 'dlg') closeDlg(); else s.hidden = true; if (s.id === 'opt' && !playing) $('title').hidden = false; }
function openPause() { if (topScreen()) return;
  if (PRO) return dlg('⏸ Pausa', '<p>Prologo: ' + esc(PRO.when) + '.</p>', [{ t:'▶ Riprendi', c:'g' }, { t:'⚙️ Opzioni e comandi', fn:openOpt }, PRO.memory ? { t:'⏭️ Esci dal ricordo', fn:() => endPrologue(false) } : { t:'⏭️ Salta il prologo', fn:() => endPrologue(true) }, ...(PRO.memory ? [] : [{ t:'🏠 Menu principale', c:'r', fn:() => endPrologue(false) }])]);
  if (FIN) return dlg('⏸ Pausa', '<p>Sei nel finale.</p>', [{ t:'▶ Riprendi', c:'g' }, { t:'⚙️ Opzioni e comandi', fn:openOpt }, { t:'🏳️ Rinuncia per ora', c:'r', fn:finAbort }]);
  dlg('⏸ Pausa', '<p>Giorno ' + S.day + ', ore ' + hhmm(S.t) + '. Il gioco si salva da solo ogni giorno e quando esci.</p>', [{ t:'▶ Riprendi', c:'g' }, { t:'⚙️ Opzioni e comandi', fn:openOpt }, { t:'💾 Salva', fn:() => { save(); toast('Partita salvata.'); } }, { t:'🏠 Menu principale', c:'r', fn:() => { save(); playing = false; $('hud').hidden = true; titleUI(); } }]); }

/* ---------- HUD ---------- */
let hudT = 0;
function hud(dt) {
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').style.opacity = 0; }
  const hb = $('holdB'); hb.hidden = !HOLD; if (HOLD) hb.firstChild.style.width = Math.min(100, HOLD.t / HOLD.c.hold * 100) + '%';
  hudT -= dt; if (hudT > 0) return; hudT = .15;
  $('money').innerHTML = PRO ? '🎩 ' + esc(PRO.when) : eur(S.cash) + (S.bank ? ' <small>🏦 ' + eur(S.bank) + '</small>' : '');
  $('clock').textContent = PRO ? '🕰️ ' + PRO.clock : (S.t >= 20 * 60 || S.t < 6 * 60 ? '🌙' : '☀️') + ' Giorno ' + S.day + ' · ' + hhmm(S.t);
  $('enI').parentElement.hidden = !!PRO;
  const showHp = P.gun && CMB.on || PRO && PRO.step === 'inside'; $('hpB').hidden = !showHp; if (showHp) { $('hpI').style.width = Math.max(0, P.hp) + '%'; }
  $('hurt').style.opacity = CMB.flash > 0 ? Math.min(.55, CMB.flash) : P.hp < 35 && showHp ? .25 : 0;
  document.body.classList.toggle('armed', !!(P.gun && !P.veh));
  $('enI').style.width = S.energy + '%'; $('enT').textContent = S.energy < 15 ? 'Energia: sei stanco!' : 'Energia';
  const w = $('wanted'); w.textContent = S.wanted ? '★'.repeat(S.wanted) + '☆'.repeat(5 - S.wanted) : ''; w.classList.toggle('flash', S.wanted > 0);
  $('task').innerHTML = PRO ? PRO.obj : FIN ? FIN.obj : JOB ? jobText() : danOn() ? danTask() : S.tut < 3 ? tutText() : '';
  const c = context(), K = dev === 'kb' ? keyName(opt.kb.act) : dev === 'pad' ? PADN[opt.pb.act] : '';
  let ct = c ? (K ? '<kbd>' + K + '</kbd> ' : '') + (c.hold ? 'tieni premuto: ' : '') + '<b>' + c.label + '</b>' + (c.crime ? ' 🕶️' : '') : '';
  if (!P.veh) { const v = nearVeh(); if (v && !v.pol && (!PRO || v.own)) { const KV = dev === 'kb' ? keyName(opt.kb.veh) : dev === 'pad' ? PADN[opt.pb.veh] : ''; ct += (ct ? ' &nbsp; ' : '') + (KV ? '<kbd>' + KV + '</kbd> ' : '') + (v.own ? 'Sali sul tuo mezzo' : '<b>Ruba</b> ' + VT[v.type].n.toLowerCase() + ' 🕶️'); } }
  $('ctx').innerHTML = ct;
  $('vehI').textContent = P.gun && !P.veh ? '🔫 ' + GUNS[P.gun].n + ' · ' + (CMB.rel > 0 ? 'ricarica…' : CMB.ammo + '/' + GUNS[P.gun].mag) + (P.duck ? ' · 🛡️ al riparo' : '') : P.veh ? VT[P.veh.type].e + ' ' + Math.round(Math.abs(P.veh.spd) * 3.6) + ' km/h' + (P.veh.stolen ? ' · rubata' : '') : '';
  $('bVeh').style.opacity = P.veh || nearVeh() ? 1 : .45;
}
function tutText() { const p = S.path;
  if (S.tut === 0) return p === 'op' ? '👷 Per iniziare: <b>vai al porto (i docks a est, sul Tamigi) o al pub The Old Anchor in piazza</b> e lavora.' : p === 'imp' ? '💼 Per iniziare: <b>metti da parte 300 £ e compra la bancarella in piazza</b>. Intanto lavora al bar o in posta.' : p === 'lad' ? '🦹 Per iniziare: <b>borseggia i passanti da dietro</b>, svaligia le casse dei negozi, ruba un\'auto e vendila a <b>Tonino lo sfasciacarrozze</b>. Attento alla Polizia.' : '🕶️ Per iniziare: <b>borseggia qualche passante da dietro</b> o svaligia una cassa, poi cerca <b>Zio Tano</b> in fondo al pub The Old Anchor.';
  if (S.tut === 1) return '📱 Il <b>telefono</b> mostra soldi, attività, carriere e obiettivi. La <b>mappa</b> ti fa mettere una destinazione.';
  return '🔍 Ricorda: ogni attività ha <b>1 possibilità su 100 al giorno</b> di un controllo del Fisco. In nero si guadagna di più… finché non ti beccano.'; }

/* ---------- minimappa (gira con la visuale) ---------- */
const mmc = $('mm').getContext('2d');
let mmT = 0;
function poiCol(k) { return { casa:'#ffc53d', bar:'#8b5a2b', tano:'#222', banca:'#4fb3ff', posta:'#ffd84a', vestiti:'#d94a8c', caserma:'#1c2a5a', fabbrica:'#9fa8b3', conc:'#eef3f8', sfascia:'#8a7b6a', caporale:'#5aa03a', lotto:'#7af0a3', cassa:'#ff8a3d', cantiere:'#c0563a', pesca:'#3a6ea5', pescheria:'#4fb3ff', taxi:'#ffc53d', gratta:'#a77bff' }[k] || '#fff'; }
function drawMinimap(dt) {
  mmT -= dt; if (mmT > 0) return; mmT = .08;
  const c = mmc, cx = 70, k = .75, px = P.x, pz = P.z, co = Math.cos(CY), si = Math.sin(CY);
  const A = -co * k, B = -si * k, C = si * k, D = -co * k;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 140, 140);
  if (P.inside) { c.fillStyle = '#2b2233'; c.beginPath(); c.arc(cx, cx, 68, 0, 7); c.fill(); c.fillStyle = '#fff8e7'; c.font = '900 13px Nunito, Arial'; c.textAlign = 'center'; c.fillText('🚪 Dentro:', cx, cx - 6); c.font = '900 12px Nunito, Arial'; const n = P.inside.n; c.fillText(n.length > 18 ? n.slice(0, 17) + '…' : n, cx, cx + 12); return; }
  c.save(); c.beginPath(); c.arc(cx, cx, 68, 0, 7); c.clip();
  c.fillStyle = '#6fae55'; c.fillRect(0, 0, 140, 140);
  c.setTransform(A, B, C, D, cx - (A * px + C * pz), cx - (B * px + D * pz));
  const R2 = 110, vis = (x, z) => Math.abs(x - px) < R2 && Math.abs(z - pz) < R2;
  c.fillStyle = '#4a9bd6'; c.fillRect(px - 200, -500, 400, 328);
  c.fillStyle = '#d9d4c4'; for (const r of W.roads) { if (r.x1 < px - R2 || r.x0 > px + R2 || r.z1 < pz - R2 || r.z0 > pz + R2) continue; c.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0); }
  for (const b of W.blds) { if (b.tree || !vis(b.x, b.z)) continue; c.fillStyle = b.kind === 'lotto' ? (S.biz[(W.lots.find(l => l.b === b) || {}).id] ? '#4cd27a' : '#ffd27a') : b.kind === 'casa' ? '#b7a78d' : '#e6c27a'; c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d); }
  c.lineWidth = 2;
  for (const p of W.pois) { if (p.k === 'cassa' || !vis(p.x, p.z)) continue; c.fillStyle = poiCol(p.k); c.strokeStyle = '#0e1220'; c.beginPath(); c.arc(p.x, p.z, 6, 0, 7); c.fill(); c.stroke(); }
  const blink = (performance.now() / 250 | 0) % 2;
  for (const v of VEHS) { if (!v.pol && !v.own && !v.target) continue; c.fillStyle = v.pol ? (blink ? '#ff3030' : '#3060ff') : v.target ? '#ffc53d' : '#4cd27a'; c.fillRect(v.x - 3, v.z - 3, 6, 6); }
  for (const q of COPS) { c.fillStyle = blink ? '#ff3030' : '#3060ff'; c.beginPath(); c.arc(q.x, q.z, 3, 0, 7); c.fill(); }
  const t = jobTarget(); if (t) { c.fillStyle = '#ffc53d'; c.strokeStyle = '#0e1220'; c.beginPath(); c.arc(t.x, t.z, 8, 0, 7); c.fill(); c.stroke(); }
  if (S.wp) { c.fillStyle = '#4fb3ff'; c.strokeStyle = '#0e1220'; c.beginPath(); c.arc(S.wp.x, S.wp.z, 8, 0, 7); c.fill(); c.stroke(); }
  c.restore(); c.setTransform(1, 0, 0, 1, 0, 0);
  const edge = (x, z, col) => { const dx = x - px, dz = z - pz; if (Math.hypot(dx, dz) * k < 60) return; const sx = A * dx + C * dz, sy = B * dx + D * dz, l = Math.hypot(sx, sy); c.fillStyle = col; c.strokeStyle = '#0e1220'; c.lineWidth = 2; c.beginPath(); c.arc(cx + sx / l * 60, cx + sy / l * 60, 6, 0, 7); c.fill(); c.stroke(); };
  if (t) edge(t.x, t.z, '#ffc53d'); if (S.wp) edge(S.wp.x, S.wp.z, '#4fb3ff');
  c.fillStyle = '#fff'; c.strokeStyle = '#0e1220'; c.lineWidth = 2; c.save(); c.translate(cx, cx); c.rotate(CY - P.a); c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 6); c.lineTo(0, 3); c.lineTo(-6, 6); c.closePath(); c.fill(); c.stroke(); c.restore();
}

/* ---------- mappa grande ---------- */
const MV = { x:0, z:60, s:1.4, drag:null, moved:0 };
function openMap() { if (topScreen()) return; $('mapS').hidden = false; const q = P.inside ? P.back : P; MV.x = q.x; MV.z = q.z; drawMap(); }
function drawMap() {
  const cvm = $('mapC'), w = cvm.clientWidth, h = cvm.clientHeight; if (cvm.width !== w || cvm.height !== h) { cvm.width = w; cvm.height = h; }
  const c = cvm.getContext('2d'), s = MV.s; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#5d9a48'; c.fillRect(0, 0, w, h);
  c.setTransform(s, 0, 0, s, w / 2 - MV.x * s, h / 2 - MV.z * s);
  c.fillStyle = '#4a9bd6'; c.fillRect(-1000, -1000, 2000, 828);
  for (const f of W.fields) { c.fillStyle = '#' + f.c.toString(16).padStart(6, '0'); c.fillRect(f.x0, f.z0, f.x1 - f.x0, f.z1 - f.z0); }
  for (const r of W.roads) { c.fillStyle = '#e8e2d0'; c.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0); }
  for (const b of W.blds) { if (b.tree) continue; c.fillStyle = b.kind === 'casa' ? '#b7a78d' : b.kind === 'lotto' ? '#ffd27a' : '#e6c27a'; c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d); }
  c.font = 'bold ' + Math.round(13 / s) + 'px Nunito, Arial'; c.textAlign = 'center';
  const IC = { casa:'🏠', bar:'☕', tano:'🕶️', banca:'🏦', posta:'📦', vestiti:'👕', caserma:'🚓', fabbrica:'🏭', conc:'🚗', sfascia:'🔩', caporale:'🥬', cassa:'🏪', cantiere:'🧱', pesca:'🎣', pescheria:'🐟', taxi:'🚕', gratta:'🎟️', carusoP:'🥃' };
  for (const p of W.pois) { if (p.k === 'lotto') { const own = S.biz[p.lot.id]; c.fillText((own ? '✅' : '🏷️') + BIZ[own ? own.k : p.lot.biz].e, p.x, p.z); continue; } c.fillText(IC[p.k] || '•', p.x, p.z); }
  c.font = 'bold ' + Math.round(16 / s) + 'px Lilita One, Arial'; c.fillStyle = '#0e1220';
  for (const [t, x, z] of [['EAST END', 0, -95], ['TAMIGI', 0, -185], ['DOCKS', 245, 160], ['SOHO', 0, 165], ['HACKNEY', -240, 140]]) c.fillText(t, x, z);
  const t = jobTarget(); if (t) { c.fillStyle = '#ffc53d'; c.beginPath(); c.arc(t.x, t.z, 7 / s * 1.4, 0, 7); c.fill(); }
  if (S.wp) { c.fillStyle = '#4fb3ff'; c.beginPath(); c.arc(S.wp.x, S.wp.z, 8 / s * 1.4, 0, 7); c.fill(); }
  const pp = P.inside ? P.back : P; c.save(); c.translate(pp.x, pp.z); c.rotate(-P.a + Math.PI); c.fillStyle = '#fff'; c.strokeStyle = '#0e1220'; c.lineWidth = 2 / s; const k = 9 / s; c.beginPath(); c.moveTo(0, -k); c.lineTo(k * .7, k * .7); c.lineTo(0, k * .35); c.lineTo(-k * .7, k * .7); c.closePath(); c.fill(); c.stroke(); c.restore();
  $('mapLeg').innerHTML = '🏠 casa · ☕ bar (e Zio Tano sul retro) · 🏦 banca · 📦 posta · ⚓ porto · 🥬 orti · 🧱 cantiere · 🎣 pesca · 🐟 pescheria · 🚕 taxi · 🎟️ gratta e vinci · 🚗 autosalone · 🔩 sfasciacarrozze · 👕 vestiti · 🚓 caserma · 🏪 negozi · 🏷️ attività in vendita · ✅ le tue';
}
(() => { const m = $('mapC'), pts = new Map();
  m.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); MV.moved = 0; m.setPointerCapture(e.pointerId); });
  m.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const [ox, oy] = pts.get(e.pointerId);
    if (pts.size === 2) { const o = [...pts.entries()].find(q => q[0] !== e.pointerId)[1], d0 = Math.hypot(ox - o[0], oy - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (d0 > 10) MV.s = clamp(MV.s * d1 / d0, .5, 6); }
    else { MV.x -= (e.clientX - ox) / MV.s; MV.z -= (e.clientY - oy) / MV.s; }
    MV.moved += Math.abs(e.clientX - ox) + Math.abs(e.clientY - oy); pts.set(e.pointerId, [e.clientX, e.clientY]); drawMap(); });
  m.addEventListener('pointerup', e => { if (pts.size === 1 && MV.moved < 8) { const r = m.getBoundingClientRect(); S.wp = { x:MV.x + (e.clientX - r.left - r.width / 2) / MV.s, z:MV.z + (e.clientY - r.top - r.height / 2) / MV.s }; drawMap(); toast('Destinazione segnata.'); } pts.delete(e.pointerId); });
  m.addEventListener('pointercancel', e => pts.delete(e.pointerId));
  m.addEventListener('wheel', e => { MV.s = clamp(MV.s * (e.deltaY > 0 ? .9 : 1.1), .5, 6); drawMap(); }, { passive:true });
  $('mapX').onclick = () => $('mapS').hidden = true; $('mapClr').onclick = () => { S.wp = null; drawMap(); }; })();

/* ---------- telefono ---------- */
let phTab = 'home';
function openPhone(tab) { if (PRO) { toast('Nel 1930 il telefono era attaccato al muro 😉'); return; } if (topScreen() && $('phone').hidden) return; if (tab) phTab = tab; $('phone').hidden = false; phoneUI(); }
function phoneUI() {
  const tabs = [['home', '💶 Soldi'], ['biz', '🏪 Attività'], ['car', '⭐ Carriere'], ['jobs', '🛠️ Lavori'], ['goals', '🏆 Obiettivi'], ['garage', '🚗 Mezzi'], ['nonno', '👴 Nonno'], ['banda', '🦹 Banda']];
  let h = '<div class="tabs">' + tabs.map(([k, n]) => '<button data-t="' + k + '" class="' + (phTab === k ? 'on' : '') + '">' + n + '</button>').join('') + '<button data-t="x">✕</button></div>';
  if (phTab === 'home') {
    h += '<h2>📱 ' + esc(S.name || 'Il tuo telefono') + '</h2><div class="kr"><span>Contanti</span><b>' + eur(S.cash) + '</b></div><div class="kr"><span>In banca</span><b>' + eur(S.bank) + '</b></div><div class="kr"><span>Patrimonio totale</span><b>' + eur(worth(S)) + '</b></div>';
    h += '<div class="kr"><span>Giorno</span><b>' + S.day + ' · ' + hhmm(S.t) + '</b></div><div class="kr"><span>Fedina penale</span><b>' + (S.fedina ? S.fedina + ' precedenti' : 'pulita') + '</b></div><div class="kr"><span>Guadagnati in tutto</span><b>' + eur(S.st.earned) + '</b></div><div class="kr"><span>Rubati in tutto</span><b>' + eur(S.st.stolen) + '</b></div><div class="kr"><span>Tasse pagate / multe</span><b>' + eur(S.st.taxes) + ' / ' + eur(S.st.fines) + '</b></div>';
    h += '<p class="mute">I contanti li perdi in parte se ti arrestano o se crolli dal sonno per strada. I soldi in banca no. Il nonno ti lascia 50 £ ogni notte.</p>';
    if (JOB) h += '<div class="btns"><button class="btn r" id="phQuit">Abbandona il lavoro in corso</button></div>';
  } else if (phTab === 'biz') {
    const ids = Object.keys(S.biz);
    h += '<h2>🏪 Le tue attività</h2>' + (ids.length ? '' : '<p>Non hai ancora niente. Cerca i cartelli <b>VENDESI</b> (sulla mappa 🏷️): si parte da una bancarella in piazza a 300 £.</p>');
    h += '<div class="list">' + ids.map(id => bizCard(id)).join('') + '</div>';
  } else if (phTab === 'car') {
    const o = S.op.rank, m = S.maf.rank, iw = worth(S), ir = rankOf(R_IMP, iw);
    const card = (e, t, rank, T, v, next, extra) => '<div class="it"><div class="h"><span>' + e + ' ' + t + '</span><span>' + T[rank][0] + '</span></div><div class="s">' + extra + '</div>' + (rank + 1 < T.length ? '<div class="prog"><i style="width:' + clamp((v - T[rank][1]) / (T[rank + 1][1] - T[rank][1]) * 100, 0, 100) + '%"></i></div><div class="s">Prossimo grado: ' + T[rank + 1][0] + ' (' + next + ')</div>' : '<div class="s">🏆 Sei in cima!</div>') + '</div>';
    h += '<h2>⭐ Carriere</h2><p class="mute">Puoi seguirne una sola o tutte e quattro insieme.</p><div class="list">';
    h += card('👷', 'Operaio', o, R_OP, S.op.shifts, S.op.shifts + '/' + (R_OP[o + 1] || [0, 0])[1] + ' turni completi', 'Porto di Londra, Molo 4, turni dalle 6 alle 14. Paga ' + eur(R_OP[o][2]) + ' a bancale. ' + (S.fedina ? '⚠️ Con la fedina sporca non vai oltre Gruista.' : 'Il direttore prende anche 250 £ al giorno.'));
    h += card('💼', 'Imprenditore', ir, R_IMP, iw, eur(R_IMP[Math.min(ir + 1, R_IMP.length - 1)][1]) + ' di patrimonio', 'Compra attività, scegli se lavorare in regola o in nero. Patrimonio: ' + eur(iw) + '.');
    { const L = lad(); h += card('🦹', 'Ladro', L.rank, R_LAD, L.xp, Math.floor(L.xp) + '/' + (R_LAD[L.rank + 1] || [0, 0])[1] + ' colpi', 'Borseggi (+1), casse dei negozi (+3), auto rubate vendute a Tonino (+2), gioielleria (+6, da Scassinatore), caveau della banca (+10). Da Capobanda le rapine fanno meno rumore.'); }
    h += card('🕶️', 'Mafioso', m, R_MAF, S.maf.resp, Math.floor(S.maf.resp) + '/' + (R_MAF[m + 1] || [0, 0])[1] + ' rispetto', S.maf.met ? 'Zio Tano, della famiglia Moretti (nemica dei Caruso), ti dà lavoretti in fondo al pub The Old Anchor. Da Capodecina nessuno ti chiede il pizzo; da Boss lo incassi tu da tutto il paese.' : 'Fatti un nome in strada (almeno 2 colpi), poi bussa in fondo al pub The Old Anchor.');
    h += '</div>' + finaleCard();
  } else if (phTab === 'jobs') {
    const J = [['bar', '☕ Cameriere al pub The Old Anchor', '5 £ a tavolo + mance · in nero', '6–24'], ['caporale', '🥬 Raccolta verdure agli orti', '22–26 £ ogni 8 piante · in nero', '6–18'], ['cantiere', '🧱 Manovale in cantiere', '6 £ a viaggio + 10 £ a fine giornata · in nero', '7–17'], ['posta', '📦 Corriere per le Poste', '10 £ + distanza a pacco', '8–19'], ['fabbrica', '⚓ Scaricatore al porto', eur(opRate()) + ' a bancale · regolare, un turno al giorno, con promozioni', 'inizio 6–14'], ['taxi', '🚕 Tassista', '10 £ + distanza + mance · serve un\'auto', 'sempre'], ['pesca', '🎣 Pesca sul Tamigi', '3–60 £ a pesce, vendi in pescheria', '5–21'], ['gratta', '🎟️ Gratta e vinci', '5 £ a biglietto… e speri', 'sempre']];
    h += '<h2>🛠️ Lavori</h2><p class="mute">Tocca "Segna" per mettere la destinazione sulla mappa. Nelle tue attività con tavoli (bar, gelateria, piadineria, pizzeria, ristorante) puoi anche lavorare tu per far salire l\'incasso del giorno.</p><div class="list">' + J.map(([k, n, pay, hr]) => '<div class="it"><div class="h"><span>' + n + '</span><button class="btn w" data-wp="' + k + '">Segna</button></div><div class="s">' + pay + ' · ore ' + hr + '</div></div>').join('') + '</div>';
  } else if (phTab === 'goals') {
    h += '<h2>🏆 Obiettivi</h2><div class="list">' + GOALS.map(([id, t]) => '<div class="it' + (S.goals[id] ? ' done' : '') + '"><div class="h"><span>' + t + '</span><span>' + (S.goals[id] ? '✅' : '') + '</span></div></div>').join('') + '</div>';
  } else if (phTab === 'banda') {
    h += gangPhone();
  } else if (phTab === 'nonno') {
    h += nonnoPhone();
  } else if (phTab === 'garage') {
    h += '<h2>🚗 I tuoi mezzi</h2>' + (S.vehs.length ? '' : '<p>Non hai mezzi. L\'autosalone è a est del paese (🚗 sulla mappa). Oppure… ne "prendi in prestito" uno 🕶️.</p>');
    h += '<div class="list">' + S.vehs.map((t, i) => '<div class="it"><div class="h"><span>' + VT[t].e + ' ' + VT[t].n + '</span><button class="btn g" data-call="' + i + '">Chiamalo qui</button></div></div>').join('') + '</div>';
  }
  const c = $('phC'); c.innerHTML = h; if (phTab === 'banda') gangPhoneWire(c);
  c.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (b.dataset.t === 'x') { $('phone').hidden = true; return; } phTab = b.dataset.t; phoneUI(); });
  c.querySelectorAll('[data-wp]').forEach(b => b.onclick = () => { const p = W.pois.find(q => q.k === b.dataset.wp); S.wp = { x:p.x, z:p.z }; $('phone').hidden = true; toast('Destinazione segnata (pallino blu).'); });
  c.querySelectorAll('[data-call]').forEach(b => b.onclick = () => callVeh(+b.dataset.call));
  const q = $('phQuit'); if (q) q.onclick = () => { quitJob('Lavoro abbandonato.'); phoneUI(); };
  bindBiz(c, phoneUI);
  if (S.tut === 1) S.tut = 2;
}
function callVeh(i) { if (S.wanted) { toast('Con la Polizia addosso? Non ora.'); return; } if (P.veh) { toast('Scendi prima dal mezzo.'); return; } const t = S.vehs[i]; for (const v of [...VEHS]) if (v.own) delVeh(v);
  let x = P.x - Math.cos(P.a) * 3, z = P.z + Math.sin(P.a) * 3; const o = { x, z }; pushOut(o, 1.5); addVeh(t, o.x, o.z, P.a, 'idle', { own:true }); S.curV = i; $('phone').hidden = true; toast(VT[t].e + ' Il tuo mezzo è qui.'); }

/* scheda di un'attività (telefono e cartello) */
function bizCard(id) {
  const b = S.biz[id], d = BIZ[b.k];
  if (d.casa) return '<div class="it"><div class="h"><span>' + d.e + ' ' + d.n + '</span><span>' + eur(bizValue(b)) + '</span></div><div class="s">Ci puoi dormire. Vale come casa tua.</div></div>';
  const avg = b.hist.length ? Math.round(b.hist.reduce((a, c) => a + c, 0) / b.hist.length) : Math.round((d.r[0] + d.r[1]) / 2 * bizLv(b.lvl)), ev = b.ev.reduce((a, c) => a + c, 0);
  let h = '<div class="it"><div class="h"><span>' + d.e + ' ' + d.n + ' · liv. ' + b.lvl + '</span><span>' + (b.closed > 0 ? '<span class="red">chiuso ' + b.closed + ' g</span>' : '~' + eur(avg) + '/giorno') + '</span></div>';
  h += '<div class="s">Incassi dichiarati:</div><div class="seg">' + DICH.map(([v, n]) => '<button data-dich="' + id + '|' + v + '" class="' + (b.dich === v ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
  if (d.st) h += '<div class="s">' + d.st + ' dipendent' + (d.st > 1 ? 'i' : 'e') + ':</div><div class="seg"><button data-nero="' + id + '|0" class="' + (!b.nero ? 'on' : '') + '">In regola (' + PAY_REG + ' £/g)</button><button data-nero="' + id + '|1" class="' + (b.nero ? 'on' : '') + '">In nero (' + PAY_NERO + ' £/g)</button></div>';
  h += '<div class="s">Tasse evase negli ultimi 60 giorni: <b class="' + (ev ? 'red' : 'green') + '">' + eur(ev) + '</b>' + (ev || b.nero ? ' · se passa il Fisco: multa ' + eur(2 * ev + (b.nero ? d.st * 1000 : 0)) : '') + '</div>';
  h += '<div class="btns">' + (b.lvl < 3 ? '<button class="btn b" data-up="' + id + '"' + (S.cash + S.bank < upCost(b.k, b.lvl) ? ' disabled' : '') + '>Migliora (' + eur(upCost(b.k, b.lvl)) + ')</button>' : '') + '<button class="btn w" data-sell="' + id + '">Vendi (' + eur(bizValue(b) * .6) + ')</button></div></div>';
  return h;
}
function bindBiz(c, redraw) {
  c.querySelectorAll('[data-dich]').forEach(e => e.onclick = () => { const [id, v] = e.dataset.dich.split('|'); S.biz[id].dich = +v; redraw(); });
  c.querySelectorAll('[data-nero]').forEach(e => e.onclick = () => { const [id, v] = e.dataset.nero.split('|'); S.biz[id].nero = v === '1'; redraw(); });
  c.querySelectorAll('[data-up]').forEach(e => e.onclick = () => { const b = S.biz[e.dataset.up], cst = upCost(b.k, b.lvl); if (payAny(cst)) { b.lvl++; sfx('win'); toast('Attività migliorata: livello ' + b.lvl); } redraw(); });
  c.querySelectorAll('[data-sell]').forEach(e => e.onclick = () => { const id = e.dataset.sell, b = S.biz[id], g = bizValue(b) * .6; c.closest('.scr').hidden = true; dlg('Vendere?', '<p>Vendi ' + BIZ[b.k].n + ' per <b>' + eur(g) + '</b>?</p>', [{ t:'Sì, vendi', c:'r', fn:() => { delete S.biz[id]; S.bank += g; S.audits = S.audits.filter(a => a.lot !== id); updLots(); bumpMoney(); } }, { t:'No' }]); });
}

/* ---------- i posti del paese ---------- */
function openLot(l) {
  const own = S.biz[l.id];
  if (own) { if (BIZ[own.k].casa) { openHome(); return; } const od = BIZ[own.k], ex = [];
    if (od.tav) ex.push({ t:'🍽️ Lavora qui tu (più clienti, più incasso)', c:'b', fn:() => startOwn(l) });
    if (od.ric) { const max = 1500 * own.lvl - (own.ric || 0), amt = Math.min(max, Math.floor(S.cash / 50) * 50); ex.push({ t:'🧺 Ricicla ' + eur(amt) + ' in contanti → ' + eur(amt * .85) + ' in banca', c:'p', dis:amt < 50, fn:() => { S.cash -= amt; S.bank += Math.round(amt * .85); own.ric = (own.ric || 0) + amt; bumpMoney(); notify('🧺 Riciclati ' + eur(amt) + '. Occhio: se passa il Fisco, conta come evasione.', 'y'); } }); }
    dlg(od.e + ' ' + od.n, bizCard(l.id).replace('<div class="it">', '<div>') + (od.ric ? '<p class="mute">Riciclaggio: puoi far passare fino a ' + eur(1500 * own.lvl) + ' di contanti al giorno come incassi della lavanderia (ne perdi il 15%). Se arriva il Fisco, la metà conta come tasse evase.</p>' : ''), [...ex, { t:'Chiudi' }]); bindBiz($('dlgC'), () => { closeDlg(); openLot(l); }); return; }
  const d = BIZ[l.biz], can = S.cash + S.bank >= d.p, avg = (d.r[0] + d.r[1]) / 2, rl = Math.round(d.p / Math.max(1, (avg - d.st * PAY_REG) * (1 - TAX))), rn = Math.round(d.p / Math.max(1, avg - d.st * PAY_NERO));
  const info = d.casa ? '<p>Una villa con giardino sull\'argine del Tamigi. Diventa casa tua: ci dormi e ti svegli lì.</p>' : '<p>Incasso stimato: <b>' + eur(d.r[0]) + ' – ' + eur(d.r[1]) + '</b> al giorno. Si ripaga in circa <b>' + rl + ' giorni</b> in regola, ' + rn + ' in nero.' + (d.st ? ' Servono <b>' + d.st + ' dipendent' + (d.st > 1 ? 'i' : 'e') + '</b> (' + PAY_REG + ' £/g in regola, ' + PAY_NERO + ' £/g in nero).' : ' Ci stai tu, niente dipendenti.') + '</p><p class="mute">Dopo l\'acquisto scegli quanto dichiarare. In regola paghi il ' + Math.round(TAX * 100) + '% di tasse sull\'utile. In nero no, ma se passa il Fisco (1 possibilità su 100 al giorno) la multa è il doppio delle tasse evase.</p>';
  dlg('🏷️ Vendesi: ' + d.e + ' ' + d.n, '<p class="big">' + eur(d.p) + '</p>' + info + (can ? '' : '<p class="red">Ti mancano ' + eur(d.p - S.cash - S.bank) + ' (contanti + banca).</p>'),
    [{ t:'Compra', c:'g', dis:!can, fn:() => { payAny(d.p); S.biz[l.id] = { k:l.biz, lvl:1, dich:1, nero:false, closed:0, ev:[], hist:[], days:0 }; updLots(); sfx('win'); banner('È tuo!', d.e + ' ' + d.n); if (!d.casa) setTimeout(() => openLot(l), 300); } }, { t:'Chiudi' }]);
}
function openHome() {
  const h = homeDoor(), late = S.t >= 19 * 60 || S.t < 5 * 60 || S.energy < 35, bossy = Object.values(S.biz).some(b => b.k === 'villa');
  dlg(bossy ? '🏡 La tua villa' : '🏠 Casa di Warren', '<p>' + (bossy ? 'Divano, vista sul Tamigi, silenzio.' : 'Il nonno guarda il telegiornale della BBC. "Ti ho lasciato le 50 sterline sul tavolo, come sempre."') + '</p>' + (S.wanted ? '<p class="red">Sei ricercato: entrando in casa ti fai dimenticare.</p>' : '') + (late ? '' : '<p class="mute">Puoi dormire dalle 19 in poi (o prima se sei stanco).</p>'),
    [{ t:'😴 Dormi fino a domattina', c:'g', dis:!late, fn:() => { quitJob(); S.wanted = 0; const rep = skipToMorning(7 * 60); dlg('☀️ Buongiorno! Giorno ' + S.day, rep || '<p>Hai dormito come un sasso.</p>', [{ t:'Andiamo', c:'g' }]); } },
     { t:'Nasconditi un po\'', dis:!S.wanted || COPS.some(c => dist(c.x, c.z, P.x, P.z) < 30), fn:() => { S.wanted = 0; for (const v of [...VEHS]) if (v.mode === 'cop') { v.mode = 'ai'; snapToRoad(v); } S.t += 60; toast('Un\'ora dietro le tende. Si sono dimenticati di te.'); } },
     { t:'💾 Salva', fn:() => { save(); toast('Partita salvata.'); } }, { t:'Esci' }]);
}
const NONNO = ['"Ai miei tempi con 50 sterline ci compravi un camion di whisky. Vabbè, mezzo camion."', '"Il luccio gigante del Tamigi? L\'ho preso una volta, era lungo come un taxi."', '"Se apri un\'attività, tieni i conti in ordine. Il Fisco arriva quando meno te lo aspetti."', '"I Caruso… stai lontano da quella gente. O almeno non dirmelo."', '"Al porto si fa carriera piano piano, ma la busta paga arriva sempre."', '"La banca? Lì i soldi non te li porta via nessuno. Tranne la banca."', '"Se sei stanco vai a dormire, che di notte a Whitechapel ti fregano il portafoglio."', '"Il taxi! Bel lavoro: serve solo una macchina. La tua, eh."', '"Nel 1930 guidavo un camion di casse di notte, lungo il Tamigi, senza fari. Altri tempi."', '"La mia Margaret teneva i conti della ditta. Senza di lei non avrei combinato niente."']
function openBar() {
  const open = S.t >= 6 * 60 && S.t < 24 * 60;
  if (!open) return dlg('🍺 The Old Anchor', '<p>Chiuso. Apre alle 6.</p>', [{ t:'Ok' }]);
  dlg('🍺 The Old Anchor', '<p>Il barista asciuga i bicchieri. "Cosa ti servo?"</p>', [
    { t:'🥪 Panino e caffè (6 £, +35 energia)', c:'g', dis:S.cash < 6, fn:() => { S.cash -= 6; S.energy = Math.min(100, S.energy + 35); bumpMoney(); toast('Ora sì che si ragiona.'); } },
    ...(ncNear(8) ? [{ t:'🍺 Offri una pinta al nonno (6 £)', c:'g', fn:pintaNonno }] : []),
    { t:'🍽️ Lavora come cameriere (in nero)', c:'b', fn:() => { quitJob(); JOB = { k:'bar', ph:'order', tb:pick(W.ints.bar.tables), n:0, pay:0 }; notify('☕ Servi i tavoli del bar: 5 £ a tavolo + mance. Allontanati per smettere.', 'b'); } },
    { t:'Niente, grazie' }]);
}
function openTano() {
  if (!S.maf.met) { if (S.st.crimes < 2) return dlg('🕶️ Il tavolo in fondo', '<p>Ti avvicini al tavolo in fondo al bar. Un tizio in giacca scura ti squadra.</p><p>"Non ti conosco. Torna quando ti sei fatto un nome in strada."</p><p class="mute">Fai almeno 2 colpi (borseggi, casse, auto).</p>', [{ t:'Ok' }]); S.maf.met = true; S.maf.resp += 1; }
  const r = S.maf.rank, busy = S.maf.next && nowAbs() < S.maf.next;
  dlg('🕶️ Zio Tano', '<p>"' + (r ? 'Eccoti, ' + R_MAF[r][0].toLowerCase() + '.' : 'Ho sentito parlare di te. Qui si lavora per la famiglia.') + ' Ho delle cose da fare."</p>' + (busy ? '<p><b>"Per adesso niente. Torna verso le ' + hhmm(S.maf.next % 1440) + '."</b></p>' : '') + '<p class="mute">Rispetto: ' + Math.floor(S.maf.resp) + ' · Grado: ' + R_MAF[r][0] + (S.pizzoDue ? ' · Devi ancora ' + eur(S.pizzoDue) + ' di pizzo per le tue attività' : '') + '</p>', [
    ...((S.maf.rank >= 2 || dan().ph) && !dan().clues.trad && !dan().res ? [{ t:'👤 Conosci un certo Daniel?', c:'g', fn:tanoClue }] : []),
    ...(gangOk() ? [{ t:'🦹 Mi servono uomini', c:'b', fn:() => openRecruit('tano') }] : []),
    { t:'💰 Riscuoti il pizzo da 3 negozi', c:'b', dis:busy, fn:() => { quitJob(); const shops = W.pois.filter(p => p.k === 'cassa').map(p => p.b).sort(() => rnd() - .5).slice(0, 3); JOB = { k:'pizzo', left:shops, got:0 }; } },
    { t:'📦 Consegna un pacco (tempo limitato)', c:'b', dis:busy, fn:() => { quitJob(); const dests = [{ x:-232, z:30 }, { x:290, z:90 }, { x:-60, z:290 }, { x:80, z:300 }, { x:-280, z:-140 }, { x:200, z:-140 }]; const d = pick(dests), D = dist(P.x, P.z, d.x, d.z); JOB = { k:'pacco', dest:d, dl:simT + D / 9 + 30 }; notify('📦 Porta il pacco a destinazione prima che scada il tempo. Ti serve un mezzo.', 'b'); } },
    { t:'🚗 Ruba un\'auto su commissione', c:'b', dis:busy, fn:() => { quitJob(); const pk = W.parks.filter(p => !p.conc && dist(p.x, p.z, P.x, P.z) > 60 && !VEHS.some(v => dist(v.x, v.z, p.x, p.z) < 3)); const p = pick(pk); const v = addVeh(pick(['suv', 'berlina', 'sportiva']), p.x, p.z, p.a, 'park', { col:0x111111, target:true }); JOB = { k:'auto', v }; notify('🚗 Una ' + VT[v.type].n + ' nera è parcheggiata in paese. Portala allo sfasciacarrozze di Tonino.', 'b'); } },
    ...(S.pizzoDue ? [{ t:'Paga il pizzo (' + eur(S.pizzoDue) + ')', c:'r', dis:S.cash < S.pizzoDue, fn:() => { S.cash -= S.pizzoDue; S.pizzoDue = 0; bumpMoney(); toast('"Brav\'uomo."'); } }] : []),
    { t:'Me ne vado' }]);
}
function pizzoMorning() { if (!S.pizzoDue || S.pizzoAsk === S.day) return; S.pizzoAsk = S.day; const due = S.pizzoDue;
  dlg('🕶️ Visita di cortesia', '<p>Due tizi in giacca passano dalle tue attività. "Lo Zio Tano dice che il paese è tranquillo. Per tenerlo così servono <b>' + eur(due) + '</b>."</p><p class="mute">Se non paghi rischi che ti spacchino le vetrine (attività chiusa per qualche giorno). Da Capodecina in su nessuno ti chiede niente.</p>', [
    { t:'Paga ' + eur(due), c:'r', dis:S.cash < due, fn:() => { S.cash -= due; S.pizzoDue = 0; bumpMoney(); } },
    { t:'Non pago!', c:'w', fn:() => { S.pizzoDue = 0; if (rnd() < .5) { const ids = Object.keys(S.biz).filter(id => !BIZ[S.biz[id].k].casa); const id = pick(ids); S.biz[id].closed = 3; updLots(); notify('💥 Di notte qualcuno ha spaccato le vetrine di ' + BIZ[S.biz[id].k].n + '. Chiuso 3 giorni.', 'r'); } else notify('Per stavolta non è successo niente…', 'y'); } }]); }
function openBank() { dlg('🏦 Banca', '<p>Contanti: <b>' + eur(S.cash) + '</b> · Sul conto: <b>' + eur(S.bank) + '</b></p><p class="mute">I soldi in banca non li perdi se ti arrestano. Gli incassi dichiarati delle attività arrivano qui.</p>', [
  { t:'📈 Quote della Caruso Spirits', c:'b', fn:openQuote },
  { t:'Versa tutti i contanti', c:'g', dis:S.cash <= 0, fn:() => { S.bank += S.cash; S.cash = 0; bumpMoney(); openBank(); } },
  { t:'Preleva 100 £', dis:S.bank < 100, fn:() => { S.bank -= 100; S.cash += 100; bumpMoney(); openBank(); } },
  { t:'Preleva tutto', dis:S.bank <= 0, fn:() => { S.cash += S.bank; S.bank = 0; bumpMoney(); openBank(); } }, { t:'Esci' }]); }
function openClothes() {
  const av = JSON.parse(JSON.stringify(S.av || avDefault(S.look))), price = 40;
  dlg('👕 Boutique Fashion', '<p>Vestiti, capelli e cappello nuovi: <b>' + eur(price) + '</b>. Se sei ricercato, cambiare look ti aiuta a sparire (−1 stella).</p><div id="avShop"></div>', [
    { t:'🛍️ Compra il look (' + eur(price) + ')', c:'g', dis:S.cash < price, fn:() => { S.cash -= price; S.av = av; applyAv(); bumpMoney(); if (S.wanted && !COPS.some(c => dist(c.x, c.z, P.x, P.z) < 40)) { S.wanted--; toast('Nuovo look: non ti riconoscono!'); } else toast('Stai benissimo.'); } },
    { t:'Esci' }]);
  avEditor($('avShop'), av, { body:false });
}
function openCaserma() { const fee = 3000;
  dlg('🚓 Stazione di Polizia', '<p>L\'ispettore ti guarda storto.</p>' + (S.fedina ? '<p>Un avvocato qui fuori: "Per ' + eur(fee) + ' ti sistemo un precedente sulla fedina."</p>' : '<p>La tua fedina è pulita. Continua così.</p>'), [
    ...(S.fedina ? [{ t:'Paga l\'avvocato (' + eur(fee) + ')', c:'g', dis:S.cash + S.bank < fee, fn:() => { payAny(fee); S.fedina--; toast('Un precedente in meno.'); } }] : []),
    ...(dan().ph && !dan().clues.inf && !dan().res ? [{ t:'🕵️ Chiedi all\'ispettore Hale di Daniel', c:'b', fn:haleClue }] : []),
    ...(S.wanted ? [{ t:'Costituisciti', c:'r', fn:() => { S.wanted = Math.max(1, S.wanted); COPS.push({ x:P.x, z:P.z, a:0, spd:0, key:'shaun', tint:0x1c2a5a, t:0 }); arrest(); } }] : []), { t:'Esci' }]); }
function openFab() {
  if (S.op.last === S.day) return dlg('⚓ Porto di Londra', '<p>"Il tuo turno di oggi l\'hai già fatto. Torna domattina!"</p><p class="mute">Grado: ' + R_OP[S.op.rank][0] + ' · ' + S.op.shifts + ' turni completi.</p>', [{ t:'Ok' }]);
  if (S.t < 6 * 60 || S.t >= 14 * 60) return dlg('⚓ Porto di Londra', '<p>"I turni si iniziano dalle 6 alle 14. Torna domattina."</p><p class="mute">Grado: ' + R_OP[S.op.rank][0] + ' · ' + S.op.shifts + ' turni completi.</p>', [{ t:'Ok' }]);
  dlg('⚓ Porto di Londra', '<p>Contratto regolare: <b>' + eur(opRate()) + ' a bancale</b>, la busta paga arriva in banca. Un turno al giorno = 10 bancali (massimo 8 ore). Con 8 bancali o più il turno conta per la promozione.</p><p class="mute">Grado: ' + R_OP[S.op.rank][0] + ' · ' + S.op.shifts + ' turni completi.</p>', [
    { t:'Timbra e inizia', c:'g', fn:() => { quitJob(); JOB = { k:'fab', n:0, st:ri(0, W.stations.length - 1), end:Math.min(S.t + 8 * 60, 23 * 60) }; notify('🏭 Vai al bancale illuminato e tieni premuto Azione.', 'b'); } }, { t:'Non oggi' }]);
}
function openConc() {
  dlg('🚗 Autosalone East End', '<p>"Tutto garantito. Più o meno."</p><div class="list">' + SHOPV.map(t => '<div class="it"><div class="h"><span>' + VT[t].e + ' ' + VT[t].n + '</span><span>' + eur(VT[t].p) + '</span></div><div class="s">Velocità ' + Math.round(VT[t].v * 3.6) + ' km/h' + (S.vehs.includes(t) ? ' · ce l\'hai già' : '') + '</div><div class="btns"><button class="btn g" data-buy="' + t + '"' + (S.cash + S.bank < VT[t].p || S.vehs.includes(t) ? ' disabled' : '') + '>Compra</button></div></div>').join('') + '</div>', [{ t:'Esci' }]);
  $('dlgC').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const t = b.dataset.buy; if (!payAny(VT[t].p)) return; S.vehs.push(t); closeDlg(); callVeh(S.vehs.length - 1); sfx('win'); banner('Nuovo mezzo!', VT[t].e + ' ' + VT[t].n); });
}
function openSfascia() { dlg('🔩 Sfasciacarrozze Tonino', '<p>"Portami un\'auto e non ti faccio domande. Pago in contanti."</p><p class="mute">Arriva qui guidando un\'auto rubata e premi Azione.</p>', [{ t:'🦹 Cerchi complici?', c:'b', fn:() => openRecruit('tonino') }, { t:'Ok' }]); }
