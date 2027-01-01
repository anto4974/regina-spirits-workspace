/* ================= IL CUGINO DANIEL =================
   Si sblocca con la stima del nonno a 60 (Frankie ti dice dove trovarlo) o da mafioso (Zio Tano).
   Fasi: trovarlo la sera vicino alla Caruso Spirits, immobilizzarlo senza farsi vedere dalla guardia,
   portarlo al vecchio molo e interrogarlo. La verità (pentito, infiltrato, traditore) dipende dagli
   indizi raccolti prima e da come conduci l'interrogatorio. */
let DN = null; // scena viva: { d, g, car, cone, ... }
function dan() { if (!S.dan) S.dan = { ph:'', clues:{}, res:'', next:0 }; return S.dan; }
const danOn = () => S && S.dan && (S.dan.ph === 'cerca' || S.dan.ph === 'porta');
function danSpot() { const b = W.caruso, D = b.door, o = { x:D.x - 14, z:D.z + 9 }; pushOut(o, 1.5); return o; }
function danStart(from) {
  const Dn = dan(); if (Dn.res || Dn.ph) return;
  Dn.ph = 'cerca'; const s = danSpot(); S.wp = { x:s.x, z:s.z };
  notify('👤 <b>Il cugino</b>: trova Daniel davanti alla Caruso Spirits, la sera tra le 19 e mezzanotte. Avvicinati <b>alle spalle</b>, senza farti vedere dalla sua guardia.', 'y');
  if (from !== 'tano') Dn.clues.pent = 1;
}
function danTask() {
  const Dn = S.dan; if (!Dn) return '';
  if (Dn.ph === 'cerca') return DN ? (DN.got ? '' : '👤 Avvicinati a <b>Daniel</b> alle spalle e immobilizzalo. Resta fuori dalla luce della guardia!') : '👤 <b>Il cugino</b>: Daniel passa davanti alla Caruso Spirits la sera, dalle 19 a mezzanotte.';
  if (Dn.ph === 'porta') return '👤 Porta Daniel al <b>vecchio molo</b> sul Tamigi, senza attirare la polizia.';
  return '';
}
function danTarget() { const Dn = S.dan; if (!Dn) return null; if (Dn.ph === 'cerca') { const s = DN ? DN.d : danSpot(); return { x:s.x, z:s.z }; } if (Dn.ph === 'porta') { const m = W.pois.find(p => p.k === 'pesca'); return { x:m.x, z:m.z + 4 }; } return null; }

function danSpawn() {
  const s = danSpot(), a = Math.PI / 2;
  const car = addVeh('berlina', s.x + 3.2, s.z + .6, 0, 'park', { col:0x121212 });
  const d = { x:s.x, z:s.z, a, spd:0, key:'matt', fit:'daniel', tint:null };
  const g = { x:s.x + 12, z:s.z - .5, a:0, spd:0, key:'sam', fit:'gorilla', tint:null, s:0, dir:1 };
  DN = { d, g, car, cone:coneMesh(9, .5), dCone:coneMesh(6, .7), look:0, lookT:4, got:false };
}
function danDespawn() { if (!DN) return; for (const n of [DN.d, DN.g]) if (n && n._g) dropRig(n); if (DN.cone) R.scene.remove(DN.cone); if (DN.dCone) R.scene.remove(DN.dCone); if (DN.car && VEHS.includes(DN.car) && P.veh !== DN.car) delVeh(DN.car); DN = null; }
function danFail(msg) { const Dn = dan(); danDespawn(); Dn.ph = 'cerca'; Dn.next = S.day + 1; sfx('bad'); dlg('👤 Daniel è scappato', '<p>' + msg + '</p><p class="mute">Riprova domani sera.</p>', [{ t:'Ok' }]); }

function updDaniel(dt) {
  const Dn = S.dan; if (!Dn || !Dn.ph || Dn.res) { if (DN) danDespawn(); return; }
  if (Dn.ph === 'cerca') {
    const s = danSpot(), eve = S.t >= 19 * 60 || S.t < 30, near = dist(P.x, P.z, s.x, s.z) < 110 && !P.inside;
    if (!DN && eve && near && S.day >= Dn.next) danSpawn();
    if (DN && (!eve || dist(P.x, P.z, s.x, s.z) > 160)) danDespawn();
    if (!DN) return;
    const d = DN.d, g = DN.g;
    /* la guardia fa avanti e indietro lungo il marciapiede */
    if (!DN.freeze) g.s += g.dir * dt * 1.3 / 10; if (g.s > 1) { g.s = 1; g.dir = -1; } if (g.s < 0) { g.s = 0; g.dir = 1; }
    const want = g.dir > 0 ? Math.PI / 2 : -Math.PI / 2; g.a += angDiff(g.a, want) * Math.min(1, dt * 3);
    g.x = s.x + 8 + g.s * 10; g.z = s.z - .5; g.spd = DN.freeze ? 0 : 1.3;
    /* Daniel fuma appoggiato all'auto e ogni tanto si guarda intorno */
    DN.lookT -= dt; if (DN.lookT <= 0) { DN.look = DN.look ? 0 : 1; DN.lookT = DN.look ? 2.5 : 5 + rnd() * 3; }
    const da = DN.look ? Math.PI * 1.5 : Math.PI / 2; d.a += angDiff(d.a, da) * Math.min(1, dt * 2.5);
    DN.cone.position.set(g.x + Math.sin(g.a) * .3, 0, g.z + Math.cos(g.a) * .3); DN.cone.rotation.y = g.a;
    DN.dCone.position.set(d.x, 0, d.z); DN.dCone.rotation.y = d.a;
    if (P.veh) { if (dist(P.veh.x, P.veh.z, d.x, d.z) < 14) danFail('Hai fatto troppo rumore con la macchina. Daniel è salito sulla sua auto ed è sparito.'); return; }
    const seen = (n, r, half) => { const dd = dist(n.x, n.z, P.x, P.z); if (dd > r) return false; return Math.abs(angDiff(n.a, Math.atan2(P.x - n.x, P.z - n.z))) < half && clearLine(n.x, n.z, P.x, P.z); };
    DN.alert = Math.max(0, (DN.alert || 0) - dt * .4);
    if (seen(g, 9, .5) || seen(d, 6, .7)) DN.alert += dt * 1.6;
    if (DN.alert > .2) toast('👀 Ti stanno notando… ' + '▮'.repeat(Math.ceil(DN.alert * 5)));
    if (DN.alert >= 1) danFail('"Ehi, tu! Che vuoi?" La guardia ti ha visto e Daniel è scappato in macchina.');
    return;
  }
  if (Dn.ph === 'porta') {
    if (!DN) { const o = { x:P.x + 1.5, z:P.z }; pushOut(o, .4); DN = { d:{ x:o.x, z:o.z, a:P.a, spd:0, key:'matt', fit:'daniel', tint:null, tied:1 }, got:true }; }
    const d = DN.d;
    if (S.wanted && COPS.some(c => dist(c.x, c.z, P.x, P.z) < 18)) { if (d._g) dropRig(d); DN = null; Dn.ph = 'cerca'; Dn.next = S.day + 1; sfx('bad'); return dlg('👤 Daniel è scappato', '<p>Nella confusione con la polizia Daniel si è liberato ed è sparito tra i vicoli.</p><p class="mute">Riprova domani sera davanti alla Caruso Spirits.</p>', [{ t:'Ok' }]); }
    if (!P.veh && !d.car && dist(d.x, d.z, P.x, P.z) > 25) { const o = { x:P.x + 1.3, z:P.z }; pushOut(o, .4); d.x = o.x; d.z = o.z; }
    if (P.veh) { d.car = 1; d.x = P.veh.x; d.z = P.veh.z; }
    else { if (d.car) { d.car = 0; d.x = P.x + Math.cos(P.a) * 1.3; d.z = P.z - Math.sin(P.a) * 1.3; }
      const tx = P.x + Math.cos(P.a) * 1.1 - Math.sin(P.a) * .3, tz = P.z - Math.sin(P.a) * 1.1 - Math.cos(P.a) * .3, dd = dist(d.x, d.z, tx, tz);
      if (dd > .4) { d.a = Math.atan2(tx - d.x, tz - d.z); const sp = Math.min(dd * 2.2, 5); d.x += Math.sin(d.a) * sp * dt; d.z += Math.cos(d.a) * sp * dt; d.spd = sp; } else { d.spd = 0; d.a += angDiff(d.a, P.a) * Math.min(1, dt * 3); }
      const o = { x:d.x, z:d.z }; pushOut(o, .3); d.x = o.x; d.z = o.z; }
    const m = danTarget(), px = P.veh ? P.veh.x : P.x, pz = P.veh ? P.veh.z : P.z;
    if (dist(px, pz, m.x, m.z) < (P.veh ? 9 : 4) && !DN.talking) { DN.talking = 1; if (P.veh) { P.veh.spd = 0; } interrogate(); }
  }
}
function danSync(dt) {
  if (!DN) return;
  if (DN.g) poseChar(DN.g, dt);
  if (DN.d.car || P.inside) { if (DN.d._g) DN.d._g.visible = false; return; }
  poseChar(DN.d, dt); DN.d._g.visible = true;
}
function danCtx() {
  if (!DN || DN.got || P.veh || S.dan.ph !== 'cerca') return null;
  const d = DN.d; if (dist(P.x, P.z, d.x, d.z) > 1.8) return null;
  const behind = Math.abs(angDiff(d.a, Math.atan2(P.x - d.x, P.z - d.z))) > 1.9;
  if (!behind) return { label:'Daniel ti vede arrivare…', fn:() => danFail('Sei arrivato di fronte: Daniel ti ha visto, ha buttato la sigaretta ed è scappato in macchina.') };
  return { label:'Immobilizza Daniel', hold:1.6, fn:danGrab };
}
function danGrab() {
  const Dn = dan(); DN.got = true; if (DN.g._g) dropRig(DN.g); R.scene.remove(DN.cone); R.scene.remove(DN.dCone); DN.g = null;
  if (DN.car && VEHS.includes(DN.car)) delVeh(DN.car); DN.car = null;
  Dn.ph = 'porta'; DN.d.tied = 1; sfx('pick'); const m = danTarget(); S.wp = { x:m.x, z:m.z };
  say('', 'Daniel', 'Ma che fai?! Lo sai per chi lavoro? Sei un uomo morto!');
  notify('👤 Hai preso Daniel. La sua guardia non si è accorta di niente. Portalo al <b>vecchio molo</b> (segnato sulla mappa): a piedi o in macchina.', 'y');
}

/* ---------- l'interrogatorio ---------- */
function interrogate() {
  const Dn = dan(), N = nn(), Q = { T:0, U:0, n:0, inf:false, used:{} };
  const shown = x => { Q.used[x] = 1; Q.n++; };
  say('A09', 'Daniel', 'Non so chi sia questo Warren. Io lavoro per Don Vito, e basta.');
  const ask = (html) => setTimeout(() => {
    if (Q.n >= 6) return danVerdict(Q);
    const B = [];
    if (!Q.used.warren) B.push({ t:'❓ "Sai chi è Warren Blackwood?"', fn:() => { shown('warren'); ask('<p>"Il vecchio del porto? Uno che Don Vito nomina quando ha bevuto. Dice che era un ladro."</p>'); } });
    if (!Q.used.foto && (N.told[60] || N.reg)) B.push({ t:'📷 Mostragli la foto di sua madre' + (N.reg ? ' e il registro' : ''), c:'g', fn:() => { shown('foto'); Q.U += N.reg ? 3 : 2; ask('<p>Daniel guarda la foto a lungo. La voce gli si abbassa.</p><p>"Questa… mia madre aveva la stessa foto, sul comodino. Non mi ha mai detto chi fosse l\'uomo accanto a lei."</p>' + (N.reg ? '<p>Sfoglia il registro fino all\'ultima pagina. "Questa firma… la conosco. È sui contratti vecchi della Caruso."</p>' : '')); } });
    if (!Q.used.padre) B.push({ t:'👨 "E tuo padre chi era?"', fn:() => { shown('padre'); diary('Daniel non ha mai conosciuto suo padre. Sua madre diceva solo che era "il figlio di un autista".'); ask('<p>"Mio padre? Non l\'ho mai conosciuto. Mia madre diceva solo che era il figlio di un autista. Uno che guidava i camion al porto, prima della guerra."</p>'); } });
    if (!Q.used.hale && Dn.clues.inf) B.push({ t:'🕵️ "Chi ti protegge a Scotland Yard?"', fn:() => { shown('hale'); if (Q.T < 3) { Q.inf = true; ask('<p>Daniel diventa bianco. Guarda la porta, poi te.</p><p>"…Chi te l\'ha detto? Hale? Sei pazzo a dirlo ad alta voce. Se Don Vito lo scopre sono morto."</p>'); } else ask('<p>"Scotland Yard? Non so di cosa parli." Si chiude a riccio: l\'hai spaventato troppo.</p>'); } });
    if (!Q.used.jag && Dn.clues.trad) B.push({ t:'🚘 "La Jaguar nuova te l\'ha regalata Don Vito?"', fn:() => { shown('jag'); Q.T += 1; Q.U -= 1; ask('<p>Daniel sorride storto. "Ognuno si sceglie da che parte stare, cugino. Io ho scelto quella che paga."</p>'); } });
    B.push({ t:'📢 Alza la voce', c:'b', fn:() => { shown('v' + Q.n); Q.T += 1; ask('<p>Gli urli in faccia. Daniel stringe i denti. "Non mi fai paura."</p>'); } });
    B.push({ t:'😠 Minaccialo', c:'r', fn:() => { shown('m' + Q.n); Q.T += 2; Q.U -= 1; ask('<p>"Fai pure. Tanto non ti dico niente." Adesso ti odia.</p>'); } });
    B.push({ t:'✋ Basta domande', fn:() => danVerdict(Q) });
    dlg('👤 Interrogatorio al vecchio molo', (html || '') + '<p class="mute">Domande fatte: ' + Q.n + '/6 · Tensione: ' + '🔥'.repeat(Math.min(5, Q.T)) + (Q.T ? '' : 'calma') + '</p>', B);
  }, 80);
  dlg('👤 Il vecchio molo', '<p>Lo fai sedere su una cassa nel magazzino abbandonato. Fuori si sente solo il Tamigi.</p><p>"Non so chi sia questo Warren. Io lavoro per Don Vito, e basta."</p>', [{ t:'Cominciamo', c:'g', fn:() => ask('') }]);
}
function danVerdict(Q) {
  const Dn = dan(), res = Q.inf ? 'inf' : Q.U >= 2 && Q.T < 3 ? 'pent' : 'trad'; Dn.res = res; Dn.ph = 'fatto'; S.wp = null;
  const bye = () => { if (DN && DN.d._g) dropRig(DN.d); DN = null; };
  setTimeout(() => {
    if (res === 'pent') { bye(); Dn.ally = 1; diary('Daniel non sapeva niente del nonno. Adesso sta dalla tua parte: nel finale ti aprirà i cancelli della distilleria.'); stima(5, 'hai ritrovato Daniel');
      dlg('👤 Daniel si è pentito', '<p>Daniel si passa le mani sulla faccia. "Per tutta la vita mi hanno detto che i Caruso erano la mia famiglia. E la mia famiglia era qui, a due strade di distanza."</p><p>"Slegami. Non scappo. Quando vorrai riprenderti la ditta, <b>i cancelli della distilleria te li apro io</b>."</p><p class="mute">Daniel è tuo alleato.</p>', [{ t:'🤝 Stringigli la mano', c:'g' }]); }
    else if (res === 'inf') { bye(); Dn.ally = 2; diary('Daniel lavora sotto copertura per Scotland Yard: è l\'uomo dell\'ispettore Hale dentro la famiglia Caruso.'); stima(3, 'hai ritrovato Daniel');
      dlg('👤 Daniel è un infiltrato', '<p>"Lavoro per l\'ispettore Hale da quattro anni. Sto raccogliendo prove contro Don Vito: estorsioni, contrabbando, tutto."</p><p>"Se mi hai preso tu, possono prendermi anche loro. Lasciami andare e non parlarne con nessuno. <b>Quando sarà il momento ti passerò quello che so</b>."</p><p class="mute">Daniel è tuo alleato, ma se la sua copertura salta è in pericolo.</p>', [{ t:'🤫 Lascialo andare', c:'g' }]); }
    else { diary('Daniel sa tutto del nonno e ha scelto i Caruso per i soldi.');
      dlg('👤 Daniel ha scelto i Caruso', '<p>"Sì, lo so chi era Warren. Lo so da anni. E allora? Lui ha perso, i Caruso hanno vinto. Io sto con chi vince."</p><p>Cosa fai di lui?</p>', [
        { t:'🚶 Lascialo andare', fn:() => { bye(); Dn.fate = 'libero'; diary('Hai lasciato andare Daniel. Prima o poi tornerà.'); notify('👤 Daniel se ne va senza voltarsi. "Ci rivedremo, cugino."', 'y'); } },
        { t:'🚓 Consegnalo all\'ispettore Hale', c:'b', fn:() => { bye(); Dn.fate = 'polizia'; const had = S.fedina > 0; if (had) S.fedina--; diary('Hai consegnato Daniel all\'ispettore Hale.'); notify('🚓 Hale: "Con quello che sa, Don Vito ha le ore contate. Ti devo un favore."' + (had ? ' Un precedente in meno sulla fedina.' : ''), 'g'); } },
        { t:'🚢 Fallo sparire da Londra', c:'r', fn:() => { bye(); Dn.fate = 'via'; S.maf.resp += 5; diary('Hai messo Daniel su una nave da carico per Buenos Aires.'); stima(-5, 'era comunque il suo sangue'); notify('🚢 Una nave da carico per Buenos Aires parte all\'alba. Daniel è a bordo, chiuso in una cabina.', 'y'); } }]); }
  }, 80);
}

/* indizi dagli altri personaggi */
function haleClue() { const Dn = dan(); Dn.clues.inf = 1; diary('L\'ispettore Hale ti ha detto di lasciar stare Daniel. "È… complicato."'); setTimeout(() => dlg('🕵️ Ispettore Hale', '<p>L\'ispettore chiude la porta dell\'ufficio.</p><p>"Daniel? Lascia stare quel ragazzo. Non toccarlo. È… complicato. Te lo dico per il tuo bene, e per il suo."</p>', [{ t:'Ok' }]), 50); }
function tanoClue() { const Dn = dan(); Dn.clues.trad = 1; diary('Zio Tano dice che Daniel si è comprato una Jaguar nuova coi soldi dei Caruso.'); if (!Dn.ph && !Dn.res) danStart('tano'); setTimeout(() => dlg('🕶️ Zio Tano', '<p>"Daniel, quello dei Caruso? Il mese scorso si è comprato una Jaguar nuova, rossa. Coi soldi di Don Vito si vive bene."</p><p>"La sera lo trovi sempre davanti alla Caruso Spirits, a fumare vicino alla macchina. Con una guardia sola, perché si crede intoccabile."</p>', [{ t:'Grazie, zio', c:'g' }]), 50); }
function frankieDaniel() { const Dn = dan(); danStart('frk'); diary('Frankie dice che Daniel è un bravo ragazzo finito con la gente sbagliata, e che nessuno gli ha mai detto chi era suo nonno.');
  setTimeout(() => dlg('🍺 Frankie', '<p>Frankie abbassa la voce. "Daniel… Sì, lo conosco. Un bravo ragazzo finito con la gente sbagliata. Nessuno gli ha mai detto chi era suo nonno."</p><p>"La sera fuma davanti alla Caruso Spirits, vicino alla sua macchina. Ha una guardia sola. Se vuoi parlargli davvero, <b>prendilo alle spalle</b> e portalo dove nessuno vi sente. Il vecchio molo va bene."</p><p>Si guarda la mano con due dita sole. "E non fargli del male. Te lo chiedo io."</p>', [{ t:'Va bene', c:'g' }]), 50); }
