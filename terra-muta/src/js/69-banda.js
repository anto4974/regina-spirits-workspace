/* ================= LA BANDA =================
   Da Rapinatore (strada del ladro) o da Soldato (strada mafiosa) puoi reclutare fino a 4 complici,
   uno per ruolo. Si pagano con una parte di ogni colpo. Se li paghi poco o finisci in galera
   perdono fedeltà, e sotto una certa soglia possono venderti alla Polizia. */
const GROLES = {
  autista:{ e:'🚗', n:'Autista', d:'Ti aspetta col motore acceso: dopo un colpo a volte la Polizia ti perde subito.' },
  tiratore:{ e:'🎯', n:'Tiratore', d:'Ti copre le spalle: a volte crea un diversivo e ti evita l\'arresto.' },
  scasso:{ e:'🔓', n:'Scassinatore', d:'Casse, vetrine e caveau si aprono più in fretta e rendono di più.' },
  faccia:{ e:'🎩', n:'Faccia pulita', d:'Parla con la gente: i testimoni ti denunciano meno spesso.' } };
const GNAMES = [['Eddie', 'il Muto'], ['Vinnie', 'Mani d\'oro'], ['Ray', 'Pistone'], ['Lenny', 'il Gatto'], ['Kev', 'Due Marce'], ['Stella', 'la Rossa'], ['Dot', 'Occhio fino'], ['Ronnie', 'il Prete'], ['Nico', 'Sorriso'], ['Sal', 'Chiavistello'], ['Jimmy', 'Fumo'], ['Maggie', 'la Contessa'], ['Archie', 'Silenzio'], ['Bev', 'Tacco dodici']];
function gang() { if (!S.gang) S.gang = { m:[], cand:null, greedy:false, n:0 }; return S.gang; }
const gangOk = () => lad().rank >= 3 || S.maf.rank >= 1;
const gm = r => gang().m.find(x => x.role === r);
const gsk = r => { const x = gm(r); return x ? x.sk : 0; };
function gangCut() { const G = gang(); return G.m.reduce((a, x) => a + x.cut, 0) * (G.greedy ? .5 : 1); }

/* bottino di un colpo: bonus dello scassinatore, poi la parte della banda */
function heist(g) {
  const G = gang(); if (!G.m.length) return g;
  g = Math.round(g * (1 + .12 * gsk('scasso'))); const cut = Math.round(g * gangCut() / 100);
  for (const x of G.m) x.loy = clamp(x.loy + (G.greedy ? -5 : 2), 0, 100);
  G.n++; notify('🦹 La banda prende ' + eur(cut) + (G.greedy ? ' (meno del pattuito: sono scontenti)' : '') + '.', G.greedy ? 'r' : 'b');
  return g - cut;
}
const holdK = () => 1 - .15 * gsk('scasso');
function afterHeist() {
  const a = gm('autista'); if (a && S.wanted && rnd() < .22 * a.sk) { S.wanted = Math.max(0, S.wanted - 1); notify('🚗 ' + a.name + ' ti carica al volo e sgomma via: ' + (S.wanted ? 'una stella in meno.' : 'la Polizia ti ha perso.'), 'g'); }
}
const faceSaves = () => { const f = gm('faccia'); if (f && rnd() < .2 * f.sk) { toast('🎩 ' + f.name + ' distrae il testimone con due chiacchiere.'); return true; } return false; };
function coverSaves() { const t = gm('tiratore'); if (!t || rnd() >= .12 * t.sk) return false;
  S.wanted = 1; for (const c of COPS) if (c._g) dropRig(c); COPS.length = 0; notify('🎯 ' + t.name + ' “' + t.nick + '” fa scattare un allarme dall\'altra parte della strada: gli agenti corrono lì e tu sparisci.', 'g'); return true; }
function gangArrested() { for (const x of gang().m) x.loy = clamp(x.loy - 6, 0, 100); }
/* a fine giornata: chi è scontento può tradire */
function gangNight() {
  const G = gang(); let out = '';
  for (const x of [...G.m]) { if (x.loy >= 30 || rnd() > .35) continue;
    G.m.splice(G.m.indexOf(x), 1); S.fedina++; const lost = Math.round(S.cash * .2); S.cash -= lost;
    out += '<div class="kr"><span>🐀 ' + esc(x.name) + ' “' + esc(x.nick) + '” ha parlato con la Polizia</span><b class="red">+1 precedente, −' + eur(lost) + '</b></div>'; }
  return out;
}

/* ---------- reclutare ---------- */
function gangCands() {
  const G = gang(); if (G.cand && G.cand.day === S.day) return G.cand.list;
  const used = new Set(G.m.map(x => x.name)), pool = GNAMES.filter(n => !used.has(n[0])).sort(() => rnd() - .5);
  const list = Object.keys(GROLES).map((role, i) => { const sk = 1 + Math.floor(rnd() * 3), nm = pool[i % pool.length]; return { role, name:nm[0], nick:nm[1], sk, cut:4 + sk * 3, fee:sk * 200, loy:60 }; });
  G.cand = { day:S.day, list }; return list;
}
function openRecruit(who) {
  if (!gangOk()) return setTimeout(() => dlg('🦹 Complici', '<p>"Nessuno lavora con uno che non conosce. Fatti un nome."</p><p class="mute">La banda si sblocca da <b>Rapinatore</b> (strada del ladro) o da <b>Soldato</b> (strada mafiosa).</p>', [{ t:'Ok' }]), 50);
  const G = gang(), C = gangCands().filter(c => !gm(c.role) && !G.m.some(x => x.name === c.name));
  const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const html = '<p>' + (who === 'tano' ? 'Zio Tano: "Ti servono uomini? Conosco gente fidata. Più o meno."' : 'Tonino abbassa la voce: "Cerchi gente per un lavoro? Ne conosco un paio."') + '</p><p class="mute">Una persona per ruolo, al massimo 4. Paghi subito l\'ingaggio, poi ognuno si prende la sua parte di ogni colpo. I candidati cambiano ogni giorno.</p>' +
    '<div class="list">' + C.map(c => '<div class="it"><div class="h"><span>' + GROLES[c.role].e + ' ' + esc(c.name) + ' “' + esc(c.nick) + '”</span><span>' + stars(c.sk) + '</span></div><div class="s">' + GROLES[c.role].n + ': ' + GROLES[c.role].d + '<br>Ingaggio ' + eur(c.fee) + ' · vuole il ' + c.cut + '% di ogni colpo</div></div>').join('') + '</div>' + (C.length ? '' : '<p>Per oggi non c\'è nessun altro. Torna domani.</p>');
  setTimeout(() => dlg('🦹 Complici', html, [...C.map(c => ({ t:'Prendi ' + c.name + ' (' + eur(c.fee) + ')', c:'g', dis:S.cash + S.bank < c.fee, fn:() => { payAny(c.fee); G.m.push(Object.assign({}, c)); bumpMoney(); sfx('ok'); notify('🦹 ' + c.name + ' “' + c.nick + '” entra nella banda come ' + GROLES[c.role].n.toLowerCase() + '.', 'g'); } })), { t:'Chiudi' }]), 50);
}

/* ---------- pagina del telefono ---------- */
function gangPhone() {
  const G = gang(); let h = '<h2>🦹 La banda</h2>';
  if (!gangOk() && !G.m.length) return h + '<p>Non hai ancora una banda. Si sblocca da <b>Rapinatore</b> (strada del ladro) o da <b>Soldato</b> (strada mafiosa).</p><p class="mute">Poi cerca complici da Tonino allo sfasciacarrozze o da Zio Tano.</p>';
  h += '<p class="mute">Cerca complici da Tonino (sfasciacarrozze) o da Zio Tano. La loro parte si paga a ogni colpo: casse dei negozi, gioielleria, caveau.</p>';
  h += '<div class="list">' + Object.keys(GROLES).map(r => { const x = gm(r), R_ = GROLES[r]; if (!x) return '<div class="it"><div class="h"><span>' + R_.e + ' ' + R_.n + '</span><span class="mute">posto libero</span></div><div class="s">' + R_.d + '</div></div>';
    const mood = x.loy >= 70 ? '😀 fedele' : x.loy >= 45 ? '🙂 tranquillo' : x.loy >= 30 ? '😒 scontento' : '😠 può tradirti';
    return '<div class="it"><div class="h"><span>' + R_.e + ' ' + esc(x.name) + ' “' + esc(x.nick) + '”</span><span>' + '★'.repeat(x.sk) + '</span></div><div class="s">' + R_.n + ' · ' + x.cut + '% a colpo · fedeltà ' + Math.round(x.loy) + ' ' + mood + '</div><div class="prog"><i style="width:' + x.loy + '%"></i></div><div class="btns"><button class="btn r small" data-fire="' + r + '">Mandalo via</button></div></div>'; }).join('') + '</div>';
  if (G.m.length) h += '<div class="kr"><span>Parte della banda</span><b>' + Math.round(gangCut()) + '% di ogni colpo</b></div><div class="seg small" id="gPay"><button data-g="0" class="' + (G.greedy ? '' : 'on') + '">🤝 Paga il giusto</button><button data-g="1" class="' + (G.greedy ? 'on' : '') + '">💰 Paga la metà</button></div><p class="mute">Pagando la metà tieni di più, ma la fedeltà scende a ogni colpo. Sotto 30 qualcuno può venderti alla Polizia. Anche farti arrestare li rende nervosi.</p>';
  return h;
}
function gangPhoneWire(c) {
  c.querySelectorAll('[data-fire]').forEach(b => b.onclick = () => { const G = gang(), x = gm(b.dataset.fire); G.m.splice(G.m.indexOf(x), 1); for (const y of G.m) y.loy = clamp(y.loy - 3, 0, 100); toast(x.name + ' se ne va sbattendo la porta.'); phoneUI(); });
  c.querySelectorAll('#gPay button').forEach(b => b.onclick = () => { gang().greedy = b.dataset.g === '1'; phoneUI(); });
}
