/* ================= NONNO WARREN: STIMA, USCITE INSIEME, RICORDI =================
   La stima va da 0 a 100. Sale passando tempo con lui (pub, pesca, spesa, attività che vanno bene),
   scende se ti arrestano o se non lo vai a trovare per una settimana.
   A 20/40/60/80/100 il nonno racconta una parte della storia. */
let NC = null; // il nonno quando esce con te
const NONNO_UNL = [
  [20, '📖 Il primo ricordo', 'Ti racconta la sera in cui Don Salvatore Caruso gli chiese metà della ditta. Il ricordo lo giochi tu.'],
  [40, '🍺 Frankie “Due Dita”', 'Ti presenta il suo vecchio socio, che ti dà lavoretti e notizie. Lo trovi al pub The Old Anchor.'],
  [60, '👤 Il cugino', 'Ti parla di Daniel, l’altro nipote.'],
  [80, '📒 Il registro', 'Ti dà il vecchio registro della ditta.'],
  [100, '🏭 La Warren & Sons', 'Ti chiede di riprenderti la ditta.']];
const NONNO_WAYS = [['🍺', 'Portalo al pub e offrigli una pinta', '+5, una volta al giorno'], ['🎣', 'Portalo a pescare sul Tamigi', '+5, una volta al giorno'], ['🛒', 'Compragli la spesa (Corner Shop, Butcher, Bakery) e portagliela', '+3, una volta al giorno'],
  ['🏪', 'Portalo a vedere una tua attività aperta da almeno un giorno', '+8, una volta per attività'], ['💬', 'Fai due chiacchiere con lui a casa', '+1, una volta al giorno'], ['🚔', 'Farti arrestare', '−10'], ['📅', 'Non andarlo a trovare per una settimana', '−5']];
const PINTA = ['"Nel ’31 avevamo tre camion e una barca. La barca si chiamava Margaret, come tua nonna. Lei si arrabbiava, diceva che puzzava di pesce."',
  '"Il whisky buono arrivava da Glasgow in casse di aringhe. Sopra le aringhe, sotto le bottiglie. Alla dogana nessuno voleva toccare le aringhe."',
  '"Don Salvatore non alzava mai la voce. Era quello che mi faceva più paura."',
  '"Frankie guidava come un matto. Una volta ha seminato la polizia in retromarcia. In retromarcia, capisci?"',
  '"Tua nonna teneva i conti meglio di un banchiere. Senza di lei non avrei saputo nemmeno quanto avevo in tasca."'];
const PESCA_N = ['"Tira piano, piano… ecco! Visto? Il Tamigi è generoso con chi ha pazienza."', '"Io e Frankie venivamo qui a pescare quando aspettavamo le barche. Si pescava e si guardava il fiume."', '"Questo lo ributtiamo, è troppo piccolo. Come te quando sei arrivato."'];
function nn() { if (!S.nonno) S.nonno = { st:5, last:S.day, did:{}, shown:{}, bag:0, told:{}, diary:[] }; return S.nonno; }
function oggi(k) { const N = nn(); if (N.did[k] === S.day) return false; N.did[k] = S.day; return true; }
function nonnoMood(v) { return v >= 80 ? 'Ti vuole un gran bene' : v >= 60 ? 'Si fida di te' : v >= 40 ? 'Comincia a fidarsi' : v >= 20 ? 'Ti guarda con simpatia' : 'Non ti conosce ancora bene'; }
function stima(d, why) {
  const N = nn(), old = N.st; N.st = clamp(N.st + d, 0, 100); if (N.st === old) return;
  notify('👴 Stima del nonno ' + (d > 0 ? '+' : '−') + Math.abs(d) + ' → <b>' + N.st + '/100</b>' + (why ? ' · ' + why : ''), d > 0 ? 'g' : 'r');
  const u = NONNO_UNL.find(([v]) => old < v && N.st >= v && !N.told[v]);
  if (u) setTimeout(() => { if (!S || PRO) return; notify('👴 Il nonno ha qualcosa da raccontarti. <b>Passa a casa!</b>', 'y'); const h = W.pois.find(p => p.k === 'casa'); if (!JOB) S.wp = { x:h.x, z:h.z }; }, 1800);
}
function diary(t) { const N = nn(); if (!N.diary.includes(t)) N.diary.push(t); }

/* ---------- a casa ---------- */
function talkNonno(skipDue) {
  const N = nn(); N.last = S.day;
  const due = !skipDue && NONNO_UNL.find(([v]) => N.st >= v && !N.told[v]);
  if (due) return nonnoTell(due[0]);
  const B = [{ t:'🚶 Nonno, esci con me', c:'g', fn:nonnoOut }];
  if (finReady() && !FIN) B.unshift({ t:'🏭 Riprendiamoci la Warren & Sons', c:'r', fn:finChoose });
  if (N.bag) B.push({ t:'🛒 Dagli la spesa', c:'g', fn:() => { N.bag = 0; setTimeout(() => dlg('👴 Nonno Warren', '<p>"La spesa? E chi te l\'ha chiesta… Grazie, ' + esc(S.name || 'ragazzo') + '. Il tè l\'hai preso quello buono?"</p>', [{ t:'Figurati', c:'g' }]), 50); stima(3, 'gli hai portato la spesa'); } });
  B.push({ t:'💬 Chiacchiera', fn:() => setTimeout(() => { const first = oggi('chat'); dlg('👴 Nonno Warren', '<p>' + pick(NONNO) + '</p>', [{ t:'Ok', c:'g' }]); if (first) stima(1, 'due chiacchiere'); }, 50) });
  B.push({ t:'Niente' });
  dlg('👴 Nonno Warren', '<p>Il nonno guarda la BBC dalla sua poltrona. ' + (S.cash < 20 ? '"Sei al verde? Domattina ti lascio i soliti 50."' : '"Che c\'è?"') + '</p><div class="kr"><span>Stima del nonno</span><b>' + N.st + '/100 · ' + nonnoMood(N.st) + '</b></div><p class="mute">Portalo al pub, a pescare o a vedere le tue attività: passare tempo insieme fa salire la stima.</p>', B);
}
function nonnoTell(v) {
  const N = nn(), done = () => { N.told[v] = 1; };
  if (v === 20) {
    say('A05', 'Nonno Warren', 'Vuoi sapere della mia ditta? Siediti. Questa è una storia lunga.');
    return dlg('📖 Il primo ricordo', '<p>Il nonno spegne la televisione. "Vuoi sapere della mia ditta? Siediti. Questa è una storia lunga."</p><p>"Era il 1931. Avevo venticinque anni e il porto era mio. Una sera Don Salvatore Caruso mi mandò a chiamare nel suo ristorante, a Soho…"</p>',
      [{ t:'▶ Gioca il ricordo', c:'g', fn:() => setTimeout(startMemory, 300) }, { t:'Un\'altra volta', fn:() => setTimeout(() => talkNonno(true), 50) }]);
  }
  if (v === 40) { done(); diary('Frankie “Due Dita” era il socio e l\'autista del nonno. Oggi ha 78 anni e lo trovi al pub The Old Anchor.'); const b = W.pois.find(p => p.k === 'bar'); S.wp = { x:b.x, z:b.z };
    return dlg('🍺 Frankie “Due Dita”', '<p>"Sai chi ti può aiutare? <b>Frankie</b>. Il mio vecchio socio. Guidava i camion per me, era il migliore di Londra."</p><p>"Lo chiamano Due Dita per via di un incidente al porto. Adesso passa le giornate al pub <b>The Old Anchor</b>. Digli che ti mando io: ha sempre qualche lavoretto, e sa tutto di tutti."</p><p class="mute">Ti ho segnato il pub sulla mappa.</p>', [{ t:'Ci vado', c:'g' }]); }
  if (v === 60) { done(); diary('Il nonno ha un altro nipote: Daniel, 26 anni, figlio di sua figlia. Lavora per Don Vito Caruso.');
    return dlg('👤 Il cugino', '<p>Il nonno tira fuori una fotografia sbiadita: una ragazza con un vestito a fiori.</p><p>"Questa è mia figlia. La sorella di tuo padre. Abbiamo litigato tanti anni fa e se n\'è andata. Non l\'ho più vista."</p><p>"Ha un figlio, <b>Daniel</b>. Ha sei anni più di te. E sai per chi lavora? Per <b>Don Vito Caruso</b>. Il braccio destro, dicono. Il mio sangue che lavora per quelli che mi hanno rovinato."</p><p>"Non so se lui sa chi sono. Forse no. Forse è meglio così."</p><p>"Se lo vuoi trovare, chiedi a Frankie. Lui sa sempre dove trovare tutti."</p>', [{ t:'Lo troverò, nonno', c:'g' }]); }
  if (v === 80) { done(); N.reg = 1; diary('Il nonno ti ha dato il registro della Warren & Sons del 1933: la firma sui documenti di vendita non è la sua.');
    return dlg('📒 Il registro', '<p>Il nonno apre un cassetto chiuso a chiave e tira fuori un quaderno nero, con i bordi bruciati.</p><p>"Il registro della ditta. Margaret lo aveva in mano quella notte. È l\'unica cosa che abbiamo salvato dal fuoco."</p><p>"Guarda l\'ultima pagina. Il 5 dicembre 1933. La ditta venduta ai Caruso per una sterlina. E la firma… <b>quella non è la mia firma</b>. Non l\'ho mai firmato, quel foglio."</p><p>"Tienilo tu. Con questo, un avvocato bravo potrebbe riaprire tutto."</p>', [{ t:'📒 Prendi il registro', c:'g' }]); }
  if (v === 100) { done(); S.goals.finale = 1; diary('Il nonno ti ha chiesto di riprenderti la Warren & Sons.');
    return dlg('🏭 La Warren & Sons', '<p>Il nonno si alza dalla poltrona, va alla finestra e guarda verso il porto.</p><p>"Per cinquant\'anni mi sono detto che era finita. Che era meglio lasciar perdere."</p><p>"Poi sei arrivato tu. Con le tue mani, i tuoi soldi, la tua testa dura. Uguale a me alla tua età."</p><p>"<b>Riprenditi la Warren &amp; Sons</b>, ' + esc(S.name || 'ragazzo') + '. Non per me. Per te. E rimetti l\'insegna giusta sopra quella porta."</p><p class="mute">Il finale della storia arriverà in un prossimo aggiornamento del gioco.</p>', [{ t:'Te lo prometto', c:'g' }]); }
}
/* il ricordo a 20: si rigioca la sera da Don Salvatore (1931), poi si torna al 1985 */
function startMemory() { if (NC) nonnoHome(); if (DN) danDespawn(); save(); startPrologue(S, { mission:2, memory:true }); }
function afterMemory() {
  const N = nn(); N.told[20] = 1; diary('Nel 1931 Don Salvatore Caruso chiese a Warren metà della ditta. Warren rifiutò e i suoi uomini gli spararono addosso.');
  diary('Quella sera Frankie arrivò al ristorante con un\'ora di ritardo. Disse che aveva bucato una gomma.');
  dlg('👴 Nonno Warren', '<p>"Ecco com\'è andata. Da quella sera ho dormito con la pistola sotto il cuscino."</p><p>Il nonno resta zitto un momento. "Strano… Quella sera Frankie arrivò al ristorante con un\'ora di ritardo. Disse che aveva bucato una gomma. Non ci avevo mai ripensato."</p>', [{ t:'Grazie nonno', c:'g' }]);
  stima(2, 'hai ascoltato la sua storia');
}

/* ---------- uscire insieme ---------- */
function nonnoOut() {
  if (S.t > 22 * 60 || S.t < 6 * 60) { setTimeout(() => dlg('👴 Nonno Warren', '<p>"A quest\'ora? Alla mia età si va a letto. Domani, se vuoi."</p>', [{ t:'Ok' }]), 50); return; }
  NC = { x:P.x - Math.sin(P.a) * 1.3, z:P.z - Math.cos(P.a) * 1.3, a:P.a, spd:0, key:'sam', fit:'nonno', tint:null, in:P.inside ? P.inside.k : null };
  notify('👴 Il nonno esce con te. Portalo al <b>pub</b>, a <b>pescare</b> sul Tamigi o a vedere una tua <b>attività</b>. Rientrando a casa torna in poltrona.', 'b');
}
function nonnoHome(msg) { if (!NC) return; if (NC._g) dropRig(NC); NC = null; if (msg) notify(msg, 'b'); }
function updNonno(dt) {
  if (!NC) return;
  if (S.t > 23 * 60 || S.t < 5 * 60) return nonnoHome('👴 "È tardi, io torno a casa. Non fare tardi anche tu."');
  if (P.veh) { NC.car = true; NC.x = P.veh.x; NC.z = P.veh.z; NC.spd = 0; if (NC._g) NC._g.visible = false; return; }
  const inside = P.inside ? P.inside.k : null;
  if (inside === 'casa' && NC.in !== 'casa') return nonnoHome('👴 Il nonno si rimette in poltrona. "Bella giornata, ragazzo."');
  if (NC.in !== inside || NC.car || dist(NC.x, NC.z, P.x, P.z) > 30) { const o = { x:P.x - Math.sin(P.a) * 1.4 + Math.cos(P.a) * .8, z:P.z - Math.cos(P.a) * 1.4 - Math.sin(P.a) * .8 }; pushOut(o, .35); NC.x = o.x; NC.z = o.z; NC.a = P.a; NC.in = inside; NC.car = false; }
  const tx = P.x - Math.sin(P.a) * .6 + Math.cos(P.a) * 1.2, tz = P.z - Math.cos(P.a) * .6 - Math.sin(P.a) * 1.2, d = dist(NC.x, NC.z, tx, tz);
  if (d > .5) { NC.a = Math.atan2(tx - NC.x, tz - NC.z); const s = Math.min(d * 1.8, P.run ? 5 : 3.6); NC.x += Math.sin(NC.a) * s * dt; NC.z += Math.cos(NC.a) * s * dt; NC.spd = s; } else { NC.spd = 0; NC.a += angDiff(NC.a, P.a) * Math.min(1, dt * 3); }
  const o = { x:NC.x, z:NC.z }; pushOut(o, .3); NC.x = o.x; NC.z = o.z;
}
const ncNear = r => NC && !NC.car && dist(NC.x, NC.z, P.x, P.z) < (r || 6);
function pintaNonno() {
  if (S.cash < 6) return toast('Servono 6 £ in contanti.');
  if (!oggi('pub')) return setTimeout(() => dlg('👴 Nonno Warren', '<p>"Una basta. Alla mia età la seconda pinta la paghi il giorno dopo."</p>', [{ t:'Ok' }]), 50);
  S.cash -= 6; bumpMoney(); sfx('ok'); say('A06', 'Nonno Warren', 'Una pinta col nonno? Allora qualcosa di buono te l\'ho insegnato.');
  setTimeout(() => dlg('🍺 Una pinta col nonno', '<p>"Una pinta col nonno? Allora qualcosa di buono te l\'ho insegnato."</p><p>' + pick(PINTA) + '</p>', [{ t:'Racconta ancora', c:'g' }]), 400);
  stima(5, 'una pinta al pub');
}
function fishNonno() { if (ncNear(8) && oggi('pesca')) { stima(5, 'a pesca insieme'); setTimeout(() => say('', 'Nonno Warren', pick(PESCA_N).replace(/"/g, '')), 600); } }
function showBiz(lot) {
  const N = nn(), b = S.biz[lot.id], d = BIZ[b.k];
  if ((b.days || 0) < 1) return toast('Aspetta almeno una giornata di incassi, prima di fargliela vedere.');
  N.shown[lot.id] = 1;
  dlg('👴 Nonno Warren', '<p>Il nonno guarda ' + esc(d.n.toLowerCase()) + ', i clienti, la cassa. Si aggiusta il berretto.</p><p>"Questa è tua? Tutta tua?… Guarda te. Io alla tua età scaricavo casse di notte."</p>', [{ t:'😊', c:'g' }]);
  stima(8, 'gli hai fatto vedere ' + esc(d.n));
}
function buySpesa() {
  const N = nn();
  if (N.bag) return toast('Hai già la spesa per il nonno.');
  if (N.did.spesa === S.day) return toast('Oggi gliel\'hai già portata.');
  if (S.cash < 12) return toast('Servono 12 £ in contanti.');
  S.cash -= 12; N.bag = 1; N.did.spesa = S.day; bumpMoney(); sfx('ok'); notify('🛒 Spesa per il nonno: tè, pane, uova, pancetta. Portagliela a casa.', 'b');
}

/* ---------- Frankie “Due Dita”, al pub ---------- */
const FRK_INFO = ['"Don Vito Caruso? Non esce mai senza due uomini. La sua villa è sulla collina, con i cani. Nessuno ci entra senza invito."',
  '"Alla Caruso Spirits, al porto, le guardie cambiano turno a mezzanotte. Dieci minuti in cui non c\'è nessuno al cancello. Non che la cosa ti interessi, eh."',
  '"C\'è un ispettore di Scotland Yard, Hale. Fa domande su tutti quelli che hanno a che fare coi Caruso. Stai attento."',
  '"Il whisky della Caruso Spirits è ancora fatto con la ricetta di tuo nonno. Lo sapevi? Hanno cambiato solo l\'etichetta."',
  '"I Caruso chiedono il pizzo a mezzo East End. Chi non paga, una notte si ritrova la vetrina rotta."'];
function openFrankie() {
  const N = nn();
  if (!N.told[40]) return dlg('🍺 Un vecchio al tavolo', '<p>Un vecchio col berretto ti squadra da capo a piedi. Alla mano sinistra gli mancano tre dita.</p><p>"Ci conosciamo, ragazzo? No… Eppure hai una faccia che ho già visto."</p>', [{ t:'Ok' }]);
  if (!N.frk) { N.frk = 1; say('A10', 'Frankie', 'Tu hai gli occhi di Warren. Entra, ti offro da bere.'); }
  const info = N.st >= 60 ? FRK_INFO.concat(['"Daniel? Sì, lo conosco. Un bravo ragazzo finito con la gente sbagliata. Non gli hanno mai detto chi era suo nonno."']) : FRK_INFO;
  dlg('🍺 Frankie “Due Dita”', '<p>"Tu hai gli occhi di Warren. Entra, ti offro da bere."</p><p class="mute">Frankie ha 78 anni e conosce tutta Londra.</p>', [
    { t:'🗞️ Cosa si dice in giro?', fn:() => setTimeout(() => dlg('🍺 Frankie', '<p>' + pick(info) + '</p>', [{ t:'Grazie', c:'g' }]), 50) },
    ...((N.told[60] || S.maf.rank >= 2) && !dan().ph && !dan().res ? [{ t:'👤 Parlami di Daniel', c:'g', fn:frankieDaniel }] : []),
    { t:'📦 Hai un lavoretto per me?', c:'g', fn:frkJob },
    { t:'🔥 Com\'era la notte del 1933?', fn:() => setTimeout(() => dlg('🍺 Frankie', '<p>Frankie smette di sorridere. Guarda il bicchiere.</p><p>"Brutta notte. Una trave mi è caduta addosso, tuo nonno mi ha tirato fuori. Non… non mi va di parlarne, ragazzo."</p>', [{ t:'Ok' }]), 50) },
    { t:'Ciao Frankie' }]);
}
function frkJob() {
  if (JOB) return toast('Finisci prima quello che stai facendo.');
  if (!oggi('frk')) return setTimeout(() => dlg('🍺 Frankie', '<p>"Per oggi niente. Torna domani, qualcosa salta sempre fuori."</p>', [{ t:'Ok' }]), 50);
  const from = P.inside ? P.back : P, cands = W.blds.filter(b => (b.kind === 'casa' || b.kind === 'negozio') && b.door && dist(b.x, b.z, from.x, from.z) > 80 && dist(b.x, b.z, from.x, from.z) < 320), b = pick(cands), d = dist(b.x, b.z, from.x, from.z);
  JOB = { k:'posta', frk:true, b, d, ph:'go', dl:simT + d / 3 + 40, late:false };
  setTimeout(() => dlg('🍺 Frankie', '<p>"Questa busta va a ' + esc(b.name || 'una casa') + ', a ' + Math.round(d) + ' metri. Non aprirla, non chiedere. Ti pago quando torni… anzi no, ti pago adesso, a consegna fatta. Mi fido."</p>', [{ t:'📦 Vado', c:'g' }]), 50);
  S.wp = { x:b.door.x, z:b.door.z };
}

/* ---------- pagina del telefono ---------- */
function nonnoPhone() {
  const N = nn(); let h = '<h2>👴 Nonno Warren</h2><div class="kr"><span>Stima</span><b>' + N.st + '/100</b></div><div class="prog"><i style="width:' + N.st + '%"></i></div><p class="mute">' + nonnoMood(N.st) + '.' + (NC ? ' Adesso è fuori con te.' : '') + '</p>';
  h += '<h3>Cosa ti racconta</h3><div class="list">' + NONNO_UNL.map(([v, t, s]) => '<div class="it' + (N.told[v] ? ' done' : '') + '"><div class="h"><span>' + (N.st >= v ? t : '🔒 ' + v + ' di stima') + '</span><span>' + (N.told[v] ? '✅' : N.st >= v ? '👉 vai a casa' : '') + '</span></div>' + (N.st >= v ? '<div class="s">' + s + '</div>' : '') + '</div>').join('') + '</div>';
  h += '<h3>Come farla salire (o scendere)</h3><div class="list">' + NONNO_WAYS.map(([e, t, v]) => '<div class="it"><div class="h"><span>' + e + ' ' + t + '</span><span>' + v + '</span></div></div>').join('') + '</div>';
  const Dn = S.dan; if (Dn && (Dn.ph || Dn.res)) { const R_ = { pent:'si è pentito ed è dalla tua parte', inf:'è un infiltrato di Scotland Yard, alleato segreto', trad:'ha scelto i Caruso' }, F_ = { libero:' · lasciato andare', polizia:' · consegnato a Hale', via:' · su una nave per Buenos Aires' };
    h += '<h3>👤 Il cugino Daniel</h3><div class="list"><div class="it' + (Dn.res ? ' done' : '') + '"><div class="h"><span>' + (Dn.res ? 'Daniel ' + R_[Dn.res] + (F_[Dn.fate] || '') : Dn.ph === 'porta' ? 'Portalo al vecchio molo' : 'Trovalo la sera davanti alla Caruso Spirits') + '</span></div><div class="s">Indizi: ' + [['pent', 'Frankie'], ['inf', 'l\'ispettore Hale'], ['trad', 'Zio Tano']].map(([k, w]) => (Dn.clues[k] ? '✅ ' : '▫️ ') + w).join(' · ') + '</div></div></div>'; }
  if (N.diary.length) h += '<h3>📓 Quello che hai scoperto</h3><div class="list">' + N.diary.map(t => '<div class="it"><div class="s">' + esc(t) + '</div></div>').join('') + '</div>';
  return h;
}
