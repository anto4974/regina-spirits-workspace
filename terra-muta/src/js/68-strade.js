/* ================= LE QUATTRO STRADE =================
   Operaio, imprenditore, ladro, mafioso. Ogni strada ha i suoi gradi e un traguardo che porta al finale:
   - operaio: diventare direttore del porto e avere dalla propria parte i lavoratori della Caruso Spirits
   - imprenditore: comprare la maggioranza delle quote della Caruso Spirits (51 su 100)
   - ladro: diventare capobanda e scoprire dov'è il caveau dei Caruso
   - mafioso: diventare consigliere della famiglia Moretti, nemica dei Caruso
   Il finale si apre con la stima del nonno a 100 e il traguardo di almeno una strada. */
const R_LAD = [['Teppista', 0], ['Scippatore', 8], ['Scassinatore', 25], ['Rapinatore', 55], ['Capobanda', 100]];
function lad() { if (!S.lad) S.lad = { xp:0, rank:0 }; return S.lad; }
function ladXp(n) { const L = lad(); L.xp += n; const r = rankOf(R_LAD, L.xp); if (r > L.rank) { L.rank = r; banner('Ladro', 'Ora sei ' + R_LAD[r][0]); sfx('win');
  if (r === 2) notify('💎 Da Scassinatore puoi svaligiare la <b>gioielleria</b> (Jeweller).', 'y');
  if (r === 4) notify('🦹 Da Capobanda le rapine fanno meno rumore e in giro si parla del <b>caveau dei Caruso</b>.', 'y'); } }
function jewelAct(A, b) {
  if (lad().rank < 2) return A.push({ label:'Vetrine blindate: serve uno Scassinatore', fn:() => toast('Fai esperienza con colpi più piccoli: diventa Scassinatore (strada del ladro).') });
  if (S.robbed[b.id] && S.day - S.robbed[b.id] < 4) return A.push({ label:'Gioielleria (allarme nuovo, ripassa tra qualche giorno)', fn:() => toast('Dopo l\'ultimo colpo hanno messo le telecamere.') });
  A.push({ label:'Svuota le vetrine della gioielleria', hold:5 * holdK(), crime:true, fn:() => { setTimeout(afterHeist, 0); const g = heist(ri(700, 1700)); earn(g); S.robbed[b.id] = S.day; S.st.crimes++; S.st.stolen += g; ladXp(6); addWanted(lad().rank >= 4 ? 2 : 3, 'Scotland Yard: rapina in gioielleria!'); notify('💎 Gioielli per ' + eur(g), 'y'); } });
}

/* ---------- imprenditore: le quote della Caruso Spirits ---------- */
const quotaPrice = () => 1500 + (S.quote || 0) * 60;
function openQuote() {
  const q = S.quote || 0, p = quotaPrice(), tot5 = [0, 1, 2, 3, 4].reduce((a, i) => a + 1500 + (q + i) * 60, 0);
  setTimeout(() => dlg('📈 Quote della Caruso Spirits', '<p>La Caruso Spirits ha <b>100 quote</b>. Alcune sono in mano a piccoli soci che venderebbero volentieri.</p><div class="kr"><span>Le tue quote</span><b>' + q + '/100</b></div><div class="prog"><i style="width:' + q + '%"></i></div><div class="kr"><span>Prezzo di una quota</span><b>' + eur(p) + '</b></div><div class="kr"><span>Dividendo</span><b>' + eur(15) + ' al giorno per quota, in banca</b></div><p class="mute">Con <b>51 quote</b> hai la maggioranza: è la strada dell\'imprenditore per riprenderti la ditta. Più ne compri, più costano.</p>', [
    { t:'Compra 1 quota (' + eur(p) + ')', c:'g', dis:q >= 100 || S.bank + S.cash < p, fn:() => { payAny(p); buyQuote(1); openQuote(); } },
    { t:'Compra 5 quote (' + eur(tot5) + ')', c:'g', dis:q > 95 || S.bank + S.cash < tot5, fn:() => { payAny(tot5); buyQuote(5); openQuote(); } },
    { t:'Chiudi' }]), 50);
}
function buyQuote(n) { const was = S.quote || 0; S.quote = was + n; bumpMoney(); sfx('ok');
  if (was < 20 && S.quote >= 20) notify('🥃 Alla Caruso Spirits si chiedono chi stia comprando le quote…', 'y');
  if (was < 35 && S.quote >= 35) setTimeout(() => dlg('📞 Una telefonata', '<p>"Signor Blackwood? Sono Don Vito Caruso. Ho saputo che le piacciono le mie quote. Le do un consiglio da amico: smetta di comprarle."</p><p>Clic.</p>', [{ t:'…' }]), 600);
  if (was < 51 && S.quote >= 51) { banner('Maggioranza!', '51 quote della Caruso Spirits'); diary('Hai la maggioranza delle quote della Caruso Spirits.'); } }

/* ---------- operaio: i lavoratori della Caruso Spirits ---------- */
function opUnion() { if ((S.op.rank || 0) >= 2) { S.op.sind = Math.min(30, (S.op.sind || 0) + 1); if (S.op.sind === 30) { notify('✊ I lavoratori della Caruso Spirits sono con te: se li chiami, scioperano.', 'g'); diary('I lavoratori della Caruso Spirits sono pronti a scioperare con te.'); } } }

/* ---------- i lavoretti per i Caruso (il nonno non deve saperlo) ---------- */
function openCarusoMan() {
  if (S.t < 8 * 60 || S.t > 22 * 60) return dlg('🥃 Caruso Spirits', '<p>Il cancello è chiuso. Un cane abbaia dietro la rete.</p>', [{ t:'Ok' }]);
  dlg('🥃 Un uomo dei Caruso', '<p>Un uomo in completo scuro fuma davanti al cancello. "Blackwood, eh? Don Vito paga bene chi è svelto e non fa domande."</p><p class="mute">Lavorare per i Caruso rende, ma se il nonno lo viene a sapere la sua stima scende di 15.</p>', [
    { t:'📦 Consegna per Don Vito (250 £)', c:'r', dis:!!JOB || nn().did.caruso === S.day, fn:() => { nn().did.caruso = S.day; quitJob(); const dests = [{ x:-232, z:30 }, { x:290, z:90 }, { x:-60, z:290 }, { x:80, z:300 }, { x:-280, z:-140 }], d = pick(dests), D = dist(P.x, P.z, d.x, d.z); JOB = { k:'pacco', caruso:true, dest:d, dl:simT + D / 9 + 35 }; notify('🥃 Porta il pacco di Don Vito a destinazione (pallino giallo). Non aprirlo.', 'r'); } },
    { t:'No, grazie' }]);
}
function carusoDone(j) { const pay = 250; earn(pay); JOB = null; S.st.jobs++; notify('🥃 Don Vito paga ' + eur(pay) + '. "Torna quando vuoi."', 'y');
  if (rnd() < .5) setTimeout(() => { stima(-15, 'ha saputo che lavori per i Caruso'); say('', 'Nonno Warren', 'Per i Caruso? Tu lavori per i Caruso? Non ti riconosco più.'); }, 2500); }

/* ---------- il traguardo di ogni strada ---------- */
function pathGoals() {
  const iw = worth(S), q = S.quote || 0, L = lad();
  return [
    { e:'👷', n:'Operaio', t:'Diventa Direttore del porto e porta dalla tua parte i lavoratori della Caruso Spirits', v:[S.op.rank >= 4, (S.op.sind || 0) >= 30], p:'Grado ' + R_OP[S.op.rank][0] + ' · lavoratori ' + (S.op.sind || 0) + '/30 (uno per turno completo, da Caposquadra)', fin:'Sciopero alla distilleria' },
    { e:'💼', n:'Imprenditore', t:'Compra la maggioranza della Caruso Spirits (51 quote, in banca)', v:[q >= 51], p:'Quote ' + q + '/51 · patrimonio ' + eur(iw), fin:'Assemblea dei soci' },
    { e:'🦹', n:'Ladro', t:'Diventa Capobanda: solo allora scopri dov\'è il caveau della villa Caruso', v:[L.rank >= 4], p:'Grado ' + R_LAD[L.rank][0] + ' · colpi ' + Math.floor(L.xp) + '/' + R_LAD[4][1], fin:'Rapina al caveau dei Caruso' },
    { e:'🕶️', n:'Mafioso', t:'Diventa Consigliere della famiglia Moretti, nemica dei Caruso', v:[S.maf.rank >= 3], p:'Grado ' + R_MAF[S.maf.rank][0] + ' · rispetto ' + Math.floor(S.maf.resp) + '/' + R_MAF[3][1], fin:'Guerra aperta alla distilleria' }];
}
function finaleCard() {
  const G = pathGoals(), st = nn().st, any = G.some(g => g.v.every(Boolean));
  let h = '<h3>🏁 Verso il finale</h3><p class="mute">Per riprenderti la Warren &amp; Sons servono la <b>stima del nonno a 100</b> (ora ' + st + ') e il traguardo di <b>almeno una strada</b>. Puoi seguirle tutte insieme.</p><div class="list">';
  h += G.map(g => { const ok = g.v.every(Boolean); return '<div class="it' + (ok ? ' done' : '') + '"><div class="h"><span>' + g.e + ' ' + g.n + '</span><span>' + (ok ? '✅ ' + g.fin : '') + '</span></div><div class="s">' + g.t + '.<br>' + g.p + '</div></div>'; }).join('') + '</div>';
  if (S.fin && S.fin.done) h += '<p><b>✅ Ti sei ripreso la Warren &amp; Sons.</b></p>';
  else if (any && st >= 100) h += '<p><b>Sei pronto.</b> Torna a casa e parla col nonno: « Riprendiamoci la Warren &amp; Sons ».</p>';
  return h;
}
