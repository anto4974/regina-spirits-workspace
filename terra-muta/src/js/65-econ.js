/* ================= ECONOMIA: giornate, lavori, attività, Fisco, mafia ================= */
function earn(n, where, bank) { if (bank) S.bank += n; else S.cash += n; if (n > 0) S.st.earned += n; bumpMoney(); if (n > 0) sfx('cash'); }
function payAny(n) { if (S.cash + S.bank < n) return false; const c = Math.min(S.cash, n); S.cash -= c; S.bank -= n - c; bumpMoney(); return true; }
const opRate = () => R_OP[S.op.rank][2];

/* ---------- il tempo che passa ---------- */
function tickTime(dt) {
  S.t += dt * MIN_PER_SEC;
  S.energy = clamp(S.energy - dt * MIN_PER_SEC / 60 * 3.2, 0, 100);
  if (S.t >= 1440) { S.t -= 1440; const rep = endDay(); S.day++; notify('🌙 Mezzanotte: inizia il giorno ' + S.day + '. ' + rep.short, 'y'); if (rep.dlg) dlg(rep.title, rep.html, [{ t:'Ok', c:'g' }]); save(); }
  if (S.t >= 2 * 60 && S.t < 5 * 60) faint();
  for (const a of [...S.audits]) { const at = a.at; if (nowAbs() >= at - 60 && !a.car && S.biz[a.lot]) { const l = W.lots.find(q => q.id === a.lot); a.car = 1; const v = addVeh('gdf', l.x + 3, l.z + 2, 0, 'park', { pol:2, gdf:a.lot }); } if (nowAbs() >= at) { S.audits.splice(S.audits.indexOf(a), 1); doAudit(a.lot); } }
}
function faint() { const home = atHome(); leaveInt(); const lost = home ? 0 : Math.round(S.cash * .2); S.cash -= lost; JOB = null; if (P.veh) { P.veh.mode = 'idle'; P.veh.spd = 0; P.veh = null; } const h = homeDoor(); P.x = h.x; P.z = h.z + 1.5;
  const rep = skipToMorning(9 * 60); S.energy = 60;
  if (home && !P.inside) enterInt(Object.values(S.biz).some(b => b.k === 'villa') ? 'villa' : 'casa', null, homeDoor());
  dlg('😵 Sei crollato dal sonno', '<p>Erano le 2 di notte e non ce la facevi più. Ti sei svegliato a casa alle 9.</p>' + (lost ? '<p>Mentre dormivi per strada qualcuno ti ha alleggerito di <b class="red">' + eur(lost) + '</b>.</p>' : '') + rep, [{ t:'Ok', c:'g' }]); }
function homeDoor() { const own = Object.keys(S.biz).find(id => S.biz[id].k === 'villa'); if (own) { const l = W.lots.find(q => q.id === own); return { x:l.x, z:l.z }; } return W.pois.find(p => p.k === 'casa'); }
function atHome() { if (P.inside) return P.inside.k === 'casa' || P.inside.k === 'villa'; const h = homeDoor(); return dist(P.x, P.z, h.x, h.z) < 6; }
/* salta alla mattina dopo (dormire, arresto): chiude la giornata se serve */
function skipToMorning(t) { let html = ''; if (S.t >= 5 * 60) { const rep = endDay(); S.day++; html = rep.html; } S.t = t; S.energy = 100; for (const v of [...VEHS]) if (v.mode === 'cop') delVeh(v); save(); return html; }

/* ---------- fine giornata: incassi, tasse, nonno, Fisco, pizzo ---------- */
function endDay() {
  let bankIn = 0, cashIn = 0, lines = '', fin = 0;
  S.cash += 50; cashIn += 50; lines += '<div class="kr"><span>👴 I soldi del nonno</span><b class="green">+' + eur(50) + '</b></div>';
  if (S.fin && S.fin.done) { S.bank += 900; bankIn += 900; lines += '<div class="kr"><span>🏭 Warren &amp; Sons</span><b class="green">+' + eur(900) + '</b></div>'; }
  if (S.quote) { const dv = S.quote * 15; S.bank += dv; bankIn += dv; lines += '<div class="kr"><span>📈 Dividendi Caruso Spirits (' + S.quote + ' quote)</span><b class="green">+' + eur(dv) + '</b></div>'; }
  lines += gangNight();
  { const N = nn(); if (S.day - N.last >= 7) { N.last = S.day; stima(-5, 'non lo vai a trovare da una settimana'); lines += '<div class="kr"><span>👴 Il nonno si sente solo</span><b class="red">−5 stima</b></div>'; } }
  nonnoHome();
  for (const id in S.biz) {
    const b = S.biz[id], d = BIZ[b.k]; if (d.casa) continue;
    if (b.closed > 0) { b.closed--; b.ev.push(0); b.hist.push(0); lines += '<div class="kr"><span>' + d.e + ' ' + d.n + '</span><b class="red">chiuso</b></div>'; continue; }
    const boost = 1 + Math.min(.3, (b.served || 0) * .02); b.served = 0;
    const rev = Math.round(ri(d.r[0], d.r[1]) * bizLv(b.lvl) * boost), staff = d.st * (b.nero ? PAY_NERO : PAY_REG), dec = rev * b.dich, tax = Math.max(0, dec - (b.nero ? 0 : staff)) * TAX;
    const legal = dec - tax - (b.nero ? 0 : staff), black = rev - dec - (b.nero ? staff : 0);
    S.bank += legal; S.cash += black; bankIn += legal; cashIn += black; S.st.taxes += tax;
    b.ev.push(Math.round((rev - dec) * TAX + (b.ric || 0) * .5)); b.ric = 0; if (b.ev.length > 60) b.ev.shift(); b.hist.push(rev); if (b.hist.length > 7) b.hist.shift(); b.days++;
    lines += '<div class="kr"><span>' + d.e + ' ' + d.n + '</span><span>incasso ' + eur(rev) + ' → <b class="green">' + eur(legal + black) + '</b></span></div>';
    if (rnd() < .01) { S.audits.push({ lot:id, at:(S.day + 1) * 1440 + ri(9, 17) * 60 }); fin++; }
  }
  if (S.op.rank >= 4) { S.bank += 250; bankIn += 250; lines += '<div class="kr"><span>🏭 Stipendio da direttore</span><b class="green">+' + eur(250) + '</b></div>'; }
  if (S.maf.rank >= 4) { const n = 1500 + W.pois.filter(p => p.k === 'cassa').length * 150; S.cash += n; cashIn += n; lines += '<div class="kr"><span>🕶️ Il pizzo del paese</span><b class="green">+' + eur(n) + '</b></div>'; }
  if (S.maf.rank >= 2 && rnd() < .01) { const lost = Math.round(S.cash * .5); S.cash -= lost; S.fedina++; lines += '<div class="kr"><span>⚖️ Operazione antimafia: sequestrati</span><b class="red">-' + eur(lost) + '</b></div>'; }
  const mine = Object.values(S.biz).filter(b => !BIZ[b.k].casa);
  if (mine.length && S.maf.rank < 2 && (S.day % 7 === 0)) { const wk = mine.reduce((s, b) => s + b.hist.reduce((a, c) => a + c, 0), 0); S.pizzoDue = Math.max(100, Math.round(wk * .08 / 10) * 10); }
  S.week++;
  bumpMoney();
  const html = '<h3>Resoconto del giorno ' + S.day + '</h3>' + lines + '<div class="kr"><span>In banca (regolare)</span><b>' + eur(bankIn) + '</b></div><div class="kr"><span>In contanti (anche in nero)</span><b>' + eur(cashIn) + '</b></div>' + (fin ? '<p class="mute">Qualcuno in paese dice di aver visto un\'auto del Fisco…</p>' : '');
  return { html, short:'+' + eur(bankIn + cashIn), title:'Nuovo giorno', dlg:false };
}

/* ---------- Fisco ---------- */
function doAudit(id) {
  const b = S.biz[id]; for (const v of [...VEHS]) if (v.gdf === id) setTimeout(() => delVeh(v), 30000);
  if (!b) return; const d = BIZ[b.k], ev = b.ev.reduce((a, c) => a + c, 0), stf = b.nero ? d.st * 1000 : 0, fine = Math.round(2 * ev + stf);
  sfx('bad');
  if (fine <= 0) { S.st.auditsOk++; notify('🔍 Controllo del Fisco a ' + d.n + ': tutto in regola!', 'f'); dlg('🔍 Ispettori del Fisco', '<p>Due ispettori del Fisco hanno controllato i conti di <b>' + d.e + ' ' + d.n + '</b>: scontrini, fatture, contratti dei dipendenti.</p><p class="big green">Tutto in regola! ✅</p><p class="mute">Lavorare in regola costa di più ma ti fa dormire tranquillo.</p>', [{ t:'Ottimo', c:'g' }]); return; }
  const pay = () => { const tot = S.cash + S.bank; if (tot >= fine) { payAny(fine); S.st.fines += fine; b.ev = b.ev.map(() => 0); notify('Multa del Fisco pagata: ' + eur(fine), 'r'); }
    else { S.st.fines += tot; S.cash = 0; S.bank = 0; delete S.biz[id]; updLots(); notify('🔒 ' + d.n + ' sequestrata dal Fisco!', 'r'); dlg('🔒 Sequestro', '<p>Non avevi abbastanza soldi per la multa. Il Fisco ha preso tutto quello che avevi e ha <b>sequestrato</b> ' + d.e + ' ' + d.n + '.</p>', [{ t:'Che botta…', c:'r' }]); } bumpMoney(); };
  const btns = [{ t:'Paga la multa (' + eur(fine) + ')', c:'r', fn:pay }];
  const bribe = Math.round(Math.max(500, fine * .25) / 50) * 50;
  if (S.maf.rank >= 1) btns.push({ t:'Allunga una busta (' + eur(bribe) + ', rischioso)', c:'p', dis:S.cash < bribe, fn:() => { S.cash -= bribe; bumpMoney(); if (rnd() < .55) { b.ev = b.ev.map(() => 0); notify('🤫 La busta ha funzionato. Controllo "regolare".', 'y'); } else { S.fedina++; notify('❌ Il finanziere era onesto: denuncia per corruzione!', 'r'); setTimeout(() => dlg('❌ Corruzione respinta', '<p>Il finanziere ha rifiutato la busta e ti ha denunciato. Ora la multa sale del 50%.</p>', [{ t:'Paga ' + eur(Math.round(fine * 1.5)), c:'r', fn:() => { const f2 = Math.round(fine * 1.5); if (S.cash + S.bank >= f2) { payAny(f2); S.st.fines += f2; b.ev = b.ev.map(() => 0); } else { S.cash = 0; S.bank = 0; delete S.biz[id]; updLots(); notify('🔒 ' + d.n + ' sequestrata!', 'r'); } bumpMoney(); } }]), 50); } } });
  dlg('🔍 Ispettori del Fisco', '<p>Controllo a sorpresa a <b>' + d.e + ' ' + d.n + '</b>. I conti non tornano:</p>' + (ev ? '<div class="kr"><span>Tasse evase e soldi riciclati (ultimi 60 giorni) ×2</span><b class="red">' + eur(2 * ev) + '</b></div>' : '') + (stf ? '<div class="kr"><span>Dipendenti in nero (' + d.st + ' × 1.000 £)</span><b class="red">' + eur(stf) + '</b></div>' : '') + '<p class="big red">Multa: ' + eur(fine) + '</p><p class="mute">Se non hai abbastanza soldi (contanti + banca) ti sequestrano l\'attività.</p>', btns);
}

/* ---------- lavori ---------- */
function jobTarget() {
  if (PRO) return PRO.tgt || null;
  if (FIN) return FIN.tgt || null;
  if (!JOB && danOn()) return danTarget();
  if (!JOB) return null; const j = JOB;
  if (j.k === 'bar') return j.ph === 'pick' ? { x:ipoi('i_bancone').x, z:ipoi('i_bancone').z, r:2, label:'Prepara l\'ordinazione al bancone', hold:1.5 } : { x:j.tb.x, z:j.tb.z, r:1.8, label:j.ph === 'order' ? 'Prendi l\'ordinazione' : 'Servi il tavolo' };
  if (j.k === 'campo') { if (!j.left.length) { const c = W.pois.find(p => p.k === 'caporale'); return { x:c.x, z:c.z, r:2.6, label:'Consegna le cassette al custode' }; } const p = W.plants[j.left[0]]; return { x:p.x, z:p.z, r:1.6, label:'Raccogli le verdure', hold:.8 }; }
  if (j.k === 'posta') { if (j.ph === 'ret') { const c = W.pois.find(p => p.k === 'posta'); return { x:c.x, z:c.z, r:2.6, label:'Torna in posta per un altro pacco' }; } return { x:j.b.door.x, z:j.b.door.z, r:2.4, car:true, label:'Consegna il pacco' }; }
  if (j.k === 'fab') { const s = W.stations[j.st]; return { x:s.x, z:s.z, r:1.9, label:'Lavora al bancale', hold:2.2 }; }
  if (j.k === 'pizzo') { if (j.left.length) { const b = j.left[0]; return { x:b.door.x, z:b.door.z, r:2.4, label:'Chiedi il pizzo a ' + b.name, hold:1.5 }; } const t = ipoi('i_tano'); return { x:t.x, z:t.z, r:1.6, label:'Porta i soldi a Zio Tano (dentro il pub)' }; }
  if (j.k === 'cantiere') { if (j.ph === 'pick') return { x:W.cantiere.pile.x, z:W.cantiere.pile.z, r:2.6, label:'Carica i mattoni', hold:.7 }; const d = W.cantiere.drops[j.d]; return { x:d.x, z:d.z, r:2, label:'Scarica sull\'impalcatura', hold:.6 }; }
  if (j.k === 'taxi') { if (j.ph === 'pick') return { x:j.px, z:j.pz, r:3, car:true, onlyCar:true, label:'Fai salire il cliente' }; return { x:j.b.door.x, z:j.b.door.z, r:3, car:true, onlyCar:true, label:'Fai scendere il cliente' }; }
  if (j.k === 'own') { if (j.ph === 'pick') return { x:ipoi('i_biz').x, z:ipoi('i_biz').z, r:2, label:'Prepara l\'ordinazione' }; return { x:j.tb.x, z:j.tb.z, r:1.8, label:j.ph === 'order' ? 'Prendi l\'ordinazione' : 'Servi il cliente' }; }
  if (j.k === 'pacco') return { x:j.dest.x, z:j.dest.z, r:3, car:true, label:'Consegna il pacco a "un amico"' };
  if (j.k === 'auto') { if (P.veh === j.v) { const s = W.pois.find(p => p.k === 'sfascia'); return { x:s.x, z:s.z, r:7, car:true, label:'Porta l\'auto da Tonino' }; } return { x:j.v.x, z:j.v.z, r:0, label:'Ruba l\'auto segnata' }; }
  return null;
}
function jobText() {
  if (!JOB) return ''; const j = JOB, tl = j.dl ? ' · ⏱ ' + Math.max(0, Math.ceil(j.dl - simT)) + ' s' : '';
  const T = { bar:() => '☕ Cameriere al pub The Old Anchor: ' + j.n + ' tavoli serviti, ' + eur(j.pay) + ' guadagnati', campo:() => '🥬 Raccolta: ' + (8 - j.left.length) + '/8 piante', posta:() => '📦 Consegna a ' + (j.b ? j.b.name || 'una casa' : '') + tl, fab:() => '🏭 Turno al porto: ' + j.n + '/10 bancali · ' + eur(j.n * opRate()), pizzo:() => '🕶️ Pizzo: ' + (3 - j.left.length) + '/3 negozi · raccolti ' + eur(j.got), cantiere:() => '🧱 Manovale: ' + j.n + '/12 viaggi · ' + eur(j.n * 6), taxi:() => '🚕 Taxi: ' + j.n + ' corse, ' + eur(j.pay) + (j.ph === 'go' ? tl : ''), own:() => '' + BIZ[S.biz[j.l.id] ? S.biz[j.l.id].k : 'bar'].e + ' Lavori nella tua attività: ' + j.n + ' clienti (incasso di oggi +' + Math.min(30, j.n * 2) + '%)', pacco:() => '🕶️ Pacco "delicato"' + tl + ' · evita la Polizia', auto:() => '🕶️ Ruba la ' + VT[j.v.type].n + ' segnata e portala allo sfasciacarrozze' };
  const t = jobTarget(); return T[j.k]() + (t && t.label ? ' — <b>' + t.label + '</b>' : '');
}
function jobDone(j) { JOB = null; S.st.jobs++; }
function quitJob(msg) { if (!JOB) return; if (JOB.k === 'fab' && JOB.n > 0) { const pay = JOB.n * opRate(); earn(pay, '', true); notify('🏭 Turno interrotto: pagati ' + JOB.n + ' bancali, ' + eur(pay) + ' in busta paga.', 'y'); } JOB = null; if (msg) notify(msg, 'y'); }
function jobTick(dt) {
  if (!JOB) return; const j = JOB;
  if (j.dl && simT > j.dl) { if (j.k === 'posta') { j.late = true; j.dl = 0; notify('⏱ In ritardo! Il pacco vale la metà.', 'y'); } else if (j.k === 'pacco') { JOB = null; if (j.caruso) notify('❌ Troppo tardi: Don Vito non è contento.', 'r'); else { S.maf.resp = Math.max(0, S.maf.resp - 1); notify('❌ Troppo tardi: Zio Tano non è contento.', 'r'); } } }
  if (j.k === 'bar' && (!P.inside || P.inside.k !== 'bar')) quitJob('Hai lasciato il bar: turno finito.');
  if (j.k === 'fab' && (dist(P.x, P.z, 240, 10) > 90 || S.t > j.end)) { if (S.t > j.end) finishShift(); else quitJob('Sei uscito dal porto.'); }
  if (j.k === 'campo' && dist(P.x, P.z, -250, 80) > 120) quitJob('Hai lasciato gli orti.');
  if (j.k === 'cantiere' && dist(P.x, P.z, 60, 145) > 80) quitJob('Hai lasciato il cantiere.');
  if (j.k === 'own' && (!P.inside || P.inside.ref !== j.l || !S.biz[j.l.id])) quitJob('Hai lasciato la tua attività.');
  if (j.k === 'taxi' && !P.veh) { j.off = (j.off || 0) + dt; if (j.off > 8) quitJob(j.ph === 'go' ? 'Il cliente è sceso a piedi, arrabbiato. Turno da tassista finito.' : 'Turno da tassista finito.'); } else if (j.k === 'taxi') j.off = 0;
  if (j.k === 'pacco' && S.wanted === 0 && P.veh) { for (const v of VEHS) if (v.pol === 1 && dist(v.x, v.z, P.x, P.z) < 18 && rnd() < dt * .4) { addWanted(1, 'La Polizia vuole controllare il tuo pacco!'); break; } }
  if (j.k === 'auto' && !VEHS.includes(j.v)) { JOB = null; notify('L\'auto è sparita. Lavoro saltato.', 'r'); }
}
function finishShift() { const j = JOB; JOB = null; S.op.last = S.day; const pay = j.n * opRate(); earn(pay, '', true); if (j.n >= 8) { S.op.shifts++; S.st.jobs++; opUnion(); }
  const was = S.op.rank; let r = rankOf(R_OP, S.op.shifts); if (S.fedina > 0 && r > 1) r = Math.max(was, 1); if (r > S.op.rank) { S.op.rank = r; banner('Promosso!', R_OP[r][0] + ' · ' + eur(R_OP[r][2]) + ' a bancale'); sfx('win'); }
  notify('🏭 Fine turno: ' + j.n + ' bancali, ' + eur(pay) + ' in busta paga (in banca).', 'g'); }
function jobAct(t) {
  const j = JOB;
  if (j.k === 'bar') { if (j.ph === 'order') { j.ph = 'pick'; sfx('ok'); } else if (j.ph === 'pick') { j.ph = 'serve'; sfx('ok'); } else { const tip = ri(0, 4), pay = 5 + tip; j.pay += pay; j.n++; earn(pay); S.energy -= 1.5; toast('+' + eur(pay) + (tip ? ' (mancia ' + eur(tip) + ')' : '')); j.tb = pick(W.ints.bar.tables.filter(q => q !== j.tb)); j.ph = 'order'; if (j.n === 1) S.st.jobs++; } return; }
  if (j.k === 'campo') { if (!j.left.length) { const pay = 22 + ri(0, 4); earn(pay); jobDone(j); notify('🥬 Il custode ti paga ' + eur(pay) + ' in nero. Puoi ricominciare quando vuoi.', 'g'); return; } j.left.shift(); S.energy -= 1; sfx('ok'); return; }
  if (j.k === 'posta' && j.frk) { const pay = Math.round((25 + j.d * .1) * (j.late ? .5 : 1)); earn(pay); JOB = null; S.wp = null; S.st.jobs++; notify('📦 Busta consegnata. Frankie ti passa ' + eur(pay) + ' in nero.', 'g'); return; }
  if (j.k === 'posta') { if (j.ph === 'ret') { startPosta(); return; } const pay = Math.round((10 + j.d * .06) * (j.late ? .5 : 1)); earn(pay); j.ph = 'ret'; j.dl = 0; S.st.jobs++; notify('📦 Consegnato! +' + eur(pay), 'g'); return; }
  if (j.k === 'fab') { j.n++; S.energy -= 2; sfx('ok'); toast('Bancale fatto: +' + eur(opRate())); if (j.n >= 10) { finishShift(); return; } let n; do n = ri(0, W.stations.length - 1); while (n === j.st); j.st = n; return; }
  if (j.k === 'pizzo') { if (j.left.length) { const b = j.left.shift(), g = ri(150, 350); j.got += g; sfx('cash'); toast(b.name + ': "Ecco… per lo Zio." +' + eur(g)); if (rnd() < .25 && witness(P.x, P.z, 10)) addWanted(1, 'Qualcuno ha chiamato la Polizia!'); return; } const cut = Math.round(j.got * (.25 + S.maf.rank * .05)); S.maf.next = nowAbs() + 120; earn(cut); S.maf.resp += 2; mafRank(); jobDone(j); notify('🕶️ Zio Tano: "Bravo." Ti tieni ' + eur(cut) + '. Rispetto +2', 'g'); return; }
  if (j.k === 'cantiere') { if (j.ph === 'pick') { j.ph = 'drop'; j.d = ri(0, 2); sfx('ok'); return; } j.n++; earn(6); S.energy -= 2; toast('+' + eur(6)); j.ph = 'pick'; if (j.n >= 12) { earn(10); jobDone(j); notify('🧱 Il capocantiere: "Bravo, per oggi basta." +10 £ di extra, in nero.', 'g'); } return; }
  if (j.k === 'taxi') { if (j.ph === 'pick') { if (Math.abs(P.veh.spd) > 3) { toast('Fermati per far salire il cliente!'); return; } const c = W.blds.filter(b => (b.kind === 'casa' || b.kind === 'negozio' || b.kind === 'lotto') && dist(b.x, b.z, j.px, j.pz) > 110 && dist(b.x, b.z, j.px, j.pz) < 380), b = pick(c), d = dist(b.x, b.z, j.px, j.pz); j.b = b; j.d = d; j.ph = 'go'; j.dl = simT + d / 10 + 20; sfx('ok'); toast('🧑 "Mi porti lì, per favore. Ho fretta!"'); return; }
    if (Math.abs(P.veh.spd) > 3) { toast('Fermati per far scendere il cliente!'); return; } const tip = simT < j.dl ? ri(3, 10) : 0, pay = Math.round(10 + j.d * .06) + tip; earn(pay); j.pay += pay; j.n++; S.st.jobs++; j.dl = 0; notify('🚕 Corsa pagata: ' + eur(pay) + (tip ? ' (mancia ' + eur(tip) + ')' : ' (in ritardo, niente mancia)'), 'g'); taxiPick(j); return; }
  if (j.k === 'own') { if (j.ph === 'order') { j.ph = 'pick'; sfx('ok'); } else if (j.ph === 'pick') { j.ph = 'serve'; sfx('ok'); } else { const tip = ri(0, 5), pay = 4 + tip, b = S.biz[j.l.id]; earn(pay); j.n++; b.served = (b.served || 0) + 1; S.energy -= 1.5; toast('+' + eur(pay) + ' · i clienti tornano volentieri'); j.tb = pick(j.tbs.filter(q => q !== j.tb)); j.ph = 'order'; if (j.n === 1) S.st.jobs++; } return; }
  if (j.k === 'pacco' && j.caruso) { carusoDone(j); return; }
  if (j.k === 'pacco') { const pay = 160 + S.maf.rank * 120; earn(pay); S.maf.next = nowAbs() + 120; S.maf.resp += 2; mafRank(); jobDone(j); notify('🕶️ Pacco consegnato. +' + eur(pay) + ', rispetto +2', 'g'); return; }
  if (j.k === 'auto') { const pay = 500 + S.maf.rank * 250, v = P.veh; S.maf.next = nowAbs() + 120; P.veh = null; P.x = v.x + 3; P.z = v.z; delVeh(v); earn(pay); S.maf.resp += 3; mafRank(); jobDone(j); notify('🔩 Tonino smonta l\'auto in un\'ora. +' + eur(pay) + ', rispetto +3', 'g'); return; }
}
function taxiPick(j) { const c = W.loops.flatMap(L => L.c).filter(([x, z]) => { const d = dist(x, z, P.x, P.z); return d > 60 && d < 260; }), [x, z] = pick(c); j.px = x; j.pz = z; j.ph = 'pick'; }
function startTaxi() { quitJob(); const j = { k:'taxi', n:0, pay:0 }; taxiPick(j); JOB = j; notify('🚕 Sei un tassista (un po\' abusivo). Vai a prendere il cliente segnato.', 'b'); }
function startOwn(l) { quitJob(); const tbs = W.ints.biz.tables;
  JOB = { k:'own', l, tbs, tb:tbs[0], ph:'order', n:0 }; notify('Servi i clienti: più ne servi, più incassa oggi la tua attività (fino a +30%).', 'b'); }
function fishCatch() { const r = rnd(); let f; if (r < .55) f = ['🐟 Carpa piccola', 3]; else if (r < .83) f = ['🐟 Pesce gatto', 7]; else if (r < .96) f = ['🐠 Lucioperca', 16]; else { f = ['🐟 LUCCIO GIGANTE!', 60]; S.st.siluro = 1; banner('Luccio gigante!', 'Vale ' + eur(60) + ' in pescheria'); }
  S.fish.push(f[1]); S.energy -= 1; fishNonno(); toast(f[0] + ' (' + eur(f[1]) + ') · nel secchio: ' + S.fish.length + '/8'); sfx('ok'); }
function gratta() { if (S.cash < 5) { toast('Servono 5 £ in contanti.'); return; } S.cash -= 5; const r = rnd(); const w = r < .000005 ? 50000 : r < .001 ? 1000 : r < .011 ? 100 : r < .061 ? 20 : r < .261 ? 5 : 0; bumpMoney();
  if (w) { earn(w); S.st.grattaMax = Math.max(S.st.grattaMax || 0, w); if (w >= 1000) banner('HAI VINTO!', eur(w)); toast('🎟️ Hai vinto ' + eur(w) + '!'); } else toast('🎟️ Niente… ritenta, sarai più fortunato.'); }
function startPosta() { const c = W.pois.find(p => p.k === 'posta'), cands = W.blds.filter(b => (b.kind === 'casa' || b.kind === 'negozio') && dist(b.x, b.z, c.x, c.z) > 60 && dist(b.x, b.z, c.x, c.z) < 330); const b = pick(cands), d = dist(b.x, b.z, c.x, c.z);
  JOB = { k:'posta', b, d, ph:'go', dl:simT + d / 3.2 + 25, late:false }; notify('📦 Pacco per ' + (b.name || 'una casa') + ' a ' + Math.round(d) + ' m. Con un mezzo fai prima!', 'b'); }
function mafRank() { const r = rankOf(R_MAF, S.maf.resp); if (r > S.maf.rank) { S.maf.rank = r; banner('Rispetto!', 'Ora sei ' + R_MAF[r][0]); sfx('win'); } }

/* ---------- entrare e uscire dagli edifici ---------- */
const ipoi = k => W.pois.find(p => p.k === k);
function enterInt(k, ref, door) {
  if (S.wanted && k !== 'casa' && k !== 'villa') { toast('Con la Polizia alle calcagna non ti fanno entrare!'); return; }
  if (S.wanted) { if (COPS.some(c => dist(c.x, c.z, P.x, P.z) < 25)) { toast('Ti stanno addosso: seminali prima!'); return; } S.wanted = 0; for (const v of [...VEHS]) if (v.mode === 'cop') { v.mode = 'ai'; snapToRoad(v); } notify('🚪 Ti sei chiuso in casa: si sono dimenticati di te.', 'g'); }
  const I = W.ints[k]; P.back = { x:door.x, z:door.z }; P.inside = { k, ref, n:k === 'negozio' ? ref.name : k === 'biz' ? BIZ[S.biz[ref.id].k].n : I.n };
  P.x = I.in.x; P.z = I.in.z; P.a = Math.PI; CY = Math.PI; camSnap = true; HOLD = null; sfx('ok');
}
function exitInt() { if (!P.inside) return; if (JOB && (JOB.k === 'bar' || JOB.k === 'own')) quitJob('Sei uscito: turno finito.'); P.x = P.back.x; P.z = P.back.z; P.inside = null; camSnap = true; sfx('ok'); }
function leaveInt() { P.inside = null; }

/* ---------- posti del paese: cosa si può fare ---------- */
function poiActions(p) {
  const A = [], night = S.t < 6 * 60 || S.t > 22 * 60;
  if (p.k === 'lotto' && NC && S.biz[p.lot.id] && !nn().shown[p.lot.id] && !BIZ[S.biz[p.lot.id].k].casa) A.push({ label:'Fai vedere l\'attività al nonno', fn:() => showBiz(p.lot) });
  if (p.k === 'casa') A.push({ label:'Entra in casa', fn:() => enterInt('casa', null, p) });
  if (p.k === 'bar') A.push({ label:'Entra al pub', fn:() => enterInt('bar', null, p) });
  if (p.k === 'banca') A.push({ label:'Entra in banca', fn:() => enterInt('banca', null, p) });
  if (p.k === 'posta') A.push({ label:'Entra in posta', fn:() => enterInt('posta', null, p) });
  if (p.k === 'vestiti') A.push({ label:'Entra nella boutique', fn:() => enterInt('vestiti', null, p) });
  if (p.k === 'caserma') A.push({ label:'Entra alla stazione di polizia', fn:() => enterInt('caserma', null, p) });
  if (p.k === 'cassa') A.push({ label:'Entra: ' + p.b.name, fn:() => enterInt('negozio', p.b, p) });
  /* dentro gli edifici */
  const IN_ = P.inside;
  if (p.k === 'i_esci') A.push({ label:'Esci', fn:exitInt });
  if (p.k === 'carusoP') A.push({ label:'Parla con l\'uomo dei Caruso', fn:openCarusoMan });
  if (p.k === 'i_cassa' && IN_ && IN_.ref && IN_.ref.name === 'Jeweller') { jewelAct(A, IN_.ref); return A; }
  if (p.k === 'i_letto') A.push({ label:'Letto', fn:openHome });
  if (p.k === 'i_nonno') A.push({ label:'Parla col nonno', fn:talkNonno });
  if (p.k === 'i_bancone') A.push({ label:'Bancone del bar', fn:openBar });
  if (p.k === 'i_frankie') A.push({ label:nn().told[40] ? 'Parla con Frankie “Due Dita”' : 'Il vecchio al tavolo', fn:openFrankie });
  if (p.k === 'i_gratta' && IN_ && IN_.ref && ['Corner Shop', 'Butcher', 'Bakery'].includes(IN_.ref.name)) A.push({ label:'Compra la spesa per il nonno (12 £)', fn:buySpesa });
  if (p.k === 'i_tano') A.push({ label:'Siediti al tavolo di Zio Tano', fn:openTano });
  if (p.k === 'i_sportello') A.push({ label:'Sportello', fn:openBank });
  if (p.k === 'i_caveau') { if (S.robbed.banca && S.day - S.robbed.banca < 4) A.push({ label:'Caveau (sorvegliato, riprova tra qualche giorno)', fn:() => toast('Dopo l\'ultima rapina hanno raddoppiato le guardie.') }); else A.push({ label:'Scassina il caveau', hold:6 * holdK(), crime:true, fn:() => { setTimeout(afterHeist, 0); const g = heist(Math.round(ri(2500, 7000) * (lad().rank >= 4 ? 1.4 : 1))); earn(g); ladXp(10); S.robbed.banca = S.day; S.st.crimes++; S.st.stolen += g; S.maf.resp += 3; addWanted(4, 'RAPINA IN BANCA! Allarme in tutto il paese!'); banner('Rapina in banca!', '+' + eur(g) + ' · scappa!'); } }); }
  if (p.k === 'i_vestiti') A.push({ label:'Prova i vestiti', fn:openClothes });
  if (p.k === 'i_caserma') A.push({ label:'Parla con l\'ispettore', fn:openCaserma });
  if (p.k === 'i_biz' && IN_ && IN_.ref) A.push({ label:'Gestisci l\'attività', fn:() => openLot(IN_.ref, true) });
  if (p.k === 'i_gratta' && IN_ && IN_.ref && IN_.ref.name === 'Tobacconist') A.push({ label:'Gratta e vinci (5 £)', fn:gratta });
  if (p.k === 'i_posta') A.push({ label:'Sportello delle Poste', fn:() => { if (S.t < 8 * 60 || S.t > 19 * 60) return dlg('📦 Poste', '<p>Chiuso. Orario: 8:00 – 19:00.</p>', [{ t:'Ok' }]); dlg('📦 Poste: corriere a chiamata', '<p>Porta pacchi in giro per il paese e la città. <b>10 £ + qualcosa in più per la distanza</b>, la metà se arrivi in ritardo. Con un mezzo fai prima.</p>', [{ t:'Prendi un pacco', c:'g', fn:() => { quitJob(); startPosta(); } }, { t:'Chiudi' }]); } });
  if (p.k === 'fabbrica') A.push({ label:'Porto: timbra il cartellino', fn:openFab });
  if (p.k === 'conc') A.push({ label:'Autosalone', fn:openConc });
  if (p.k === 'sfascia') A.push({ label:'Sfasciacarrozze', fn:openSfascia });
  if (p.k === 'caporale') A.push({ label:'Parla col custode degli orti', fn:() => { if (S.t < 6 * 60 || S.t > 18 * 60) return dlg('🥬 Orti di Hackney', '<p>"Si raccoglie dalle 6 alle 18. Torna domani."</p>', [{ t:'Ok' }]); dlg('🥬 Il custode degli orti', '<p>"Raccogli 8 piante e porta le cassette qui. Pago <b>22-26 £ in contanti</b>, niente contratto, niente domande."</p>', [{ t:'Ci sto', c:'g', fn:() => { quitJob(); const all = W.plants.map((_, i) => i).sort(() => rnd() - .5).slice(0, 8);  JOB = { k:'campo', left:all }; } }, { t:'No grazie' }]); } });
  if (p.k === 'cantiere') A.push({ label:'Parla col capocantiere', fn:() => { if (S.t < 7 * 60 || S.t > 17 * 60) return dlg('🧱 Cantiere', '<p>"Si lavora dalle 7 alle 17."</p>', [{ t:'Ok' }]); dlg('🧱 Il capocantiere', '<p>"Mi serve un manovale. Porti i mattoni dal mucchio all\'impalcatura: <b>6 £ a viaggio</b>, 12 viaggi e a fine giornata 10 £ in più. Tutto in nero, eh."</p>', [{ t:'Ci sto', c:'g', fn:() => { quitJob(); JOB = { k:'cantiere', ph:'pick', n:0, d:0 }; } }, { t:'No grazie' }]); } });
  if (p.k === 'pesca') { if (S.t < 5 * 60 || S.t > 21 * 60) A.push({ label:'Pesca (solo dalle 5 alle 21)', fn:() => toast('Al buio non si vede il galleggiante.') }); else if (S.fish.length >= 8) A.push({ label:'Il secchio è pieno: vendi il pesce in piazza', fn:() => toast('Pescheria in piazza, vicino alla chiesa.') }); else A.push({ label:'Pesca nel Tamigi', hold:5, fn:fishCatch }); }
  if (p.k === 'pescheria') A.push({ label:S.fish.length ? 'Vendi il pesce (' + eur(S.fish.reduce((a, c) => a + c, 0)) + ')' : 'Pescheria (non hai pesce)', fn:() => { if (!S.fish.length) return toast('"Portami del pesce del Tamigi e te lo pago bene."'); const g = S.fish.reduce((a, c) => a + c, 0); S.fish = []; earn(g); S.st.jobs++; notify('🐟 Venduto il pesce: +' + eur(g), 'g'); } });
  if (p.k === 'taxi') A.push({ label:'Posteggio taxi', fn:() => dlg('🚕 Posteggio taxi', '<p>Qui la gente cerca un passaggio. Arriva con un\'auto (va bene anche un furgone, un SUV… o un\'auto "presa in prestito") e premi Azione restando al volante.</p><p class="mute">Paga: 12 £ + qualcosa per la distanza, più la mancia se arrivi in tempo.</p>', [{ t:'Ok' }]) });
  if (p.k === 'lotto' && S.biz[p.lot.id] && p.lot.b.kind !== 'stand') { const own = S.biz[p.lot.id]; A.push(BIZ[own.k].casa ? { label:'Entra nella tua villa', fn:() => enterInt('villa', p.lot, p) } : { label:'Entra: ' + BIZ[own.k].n, fn:() => enterInt('biz', p.lot, p) }); }
  else if (p.k === 'lotto') A.push({ label:S.biz[p.lot.id] ? 'Gestisci ' + BIZ[S.biz[p.lot.id].k].n : 'Vendesi: ' + BIZ[p.lot.biz].n, fn:() => openLot(p.lot) });
  if (p.k === 'i_cassa' && IN_ && IN_.ref) { p = { b:IN_.ref }; if (S.robbed[p.b.id] && S.day - S.robbed[p.b.id] < 2) A.push({ label:p.b.name + ' (cassa vuota, ripassa tra qualche giorno)', fn:() => toast('Hanno messo l\'allarme nuovo. Meglio aspettare.') });
    else A.push({ label:'Svaligia la cassa di ' + p.b.name, hold:3 * holdK(), crime:true, fn:() => { setTimeout(afterHeist, 0); const g = heist(Math.round(ri(90, 320) * (night ? 1.3 : 1))); earn(g); S.robbed[p.b.id] = S.day; S.st.crimes++; S.st.stolen += g; S.maf.resp += 1; ladXp(3); addWanted(Math.max(1, (night ? 1 : 2) - (lad().rank >= 4 ? 1 : 0)), 'L\'allarme è scattato!'); notify('💰 Rapina: ' + eur(g), 'y'); } }); }
  return A;
}
/* cosa succede premendo Azione qui? */
function context() {
  if (!S) return null;
  if (PRO) return proContext();
  if (FIN) { const fc = finCtx(); if (fc) return fc; }
  const jt = jobTarget();
  if (P.veh) {
    if (jt && jt.car && dist(P.x, P.z, jt.x, jt.z) < jt.r + 4) return { label:jt.label, fn:() => jobAct(jt) };
    const tx = W.pois.find(p => p.k === 'taxi'); if ((!JOB || JOB.k !== 'taxi') && dist(P.x, P.z, tx.x, tx.z) < 9 && ['auto', 'suv', 'sport', 'van'].includes(VT[P.veh.type].kind)) return { label:'Fai il tassista con quest\'auto', fn:startTaxi };
    const sf = W.pois.find(p => p.k === 'sfascia'); if (P.veh.stolen && !(JOB && JOB.k === 'auto' && JOB.v === P.veh) && dist(P.x, P.z, sf.x, sf.z) < 9) return { label:'Vendi l\'auto rubata a Tonino (' + eur(VT[P.veh.type].val) + ')', fn:sellStolen };
    return null;
  }
  if (jt && jt.r && !jt.onlyCar && dist(P.x, P.z, jt.x, jt.z) < jt.r) return { label:jt.label, hold:jt.hold, fn:() => jobAct(jt) };
  { const dc = danCtx(); if (dc) return dc; }
  let best = null, bd = 1e9; for (const p of W.pois) { const d = dist(P.x, P.z, p.x, p.z); if (d < p.r && d < bd) { bd = d; best = p; } }
  if (best) { const A = poiActions(best); if (A.length) return A[0]; }
  for (const p of PEDS) { if (p.fall > 0 || p.flee > 0 || p.robbed) continue; if (dist(p.x, p.z, P.x, P.z) < 1.7) return { label:'Borseggia il passante', crime:true, fn:() => pickpocket(p) }; }
  return null;
}
function pickpocket(p) {
  const tx = P.x - p.x, tz = P.z - p.z, l = Math.hypot(tx, tz) || 1, front = (Math.sin(p.a) * tx + Math.cos(p.a) * tz) / l, behind = front < -.2 || p.talk > 0 && front < .3;
  p.robbed = true; S.st.crimes++;
  if (rnd() < (behind ? .85 : .3) + (lad().rank >= 1 ? .08 : 0)) { const g = ri(5, 45) * (S.t > 20 * 60 ? 1.5 : 1) | 0; earn(g); ladXp(1); S.st.stolen += g; S.maf.resp += .5; toast('🤏 Portafoglio sfilato: +' + eur(g)); if (witness(P.x, P.z, 9, p) && !faceSaves()) addWanted(1, 'Un passante ti ha visto!'); }
  else { p.flee = 6; toast('😱 "AL LADRO!"'); addWanted(1, 'Il passante si è accorto di tutto!'); }
}
function sellStolen() { const v = P.veh, g = VT[v.type].val; P.veh = null; P.x = v.x + 3; P.z = v.z; delVeh(v); earn(g); ladXp(2); S.st.stolen += g; S.maf.resp += 1; notify('🔩 Tonino: "Non ho visto niente." +' + eur(g), 'y'); }

/* azione premuta: subito, oppure da tenere premuta */
function actDown() { if (topScreen()) return; const c = context(); if (!c) { if (P.veh) toast('Scendi dal mezzo per interagire.'); return; } if (c.hold) { HOLD = { c, t:0, lock:true }; } else c.fn(); }
function holdEnd() { HOLD = null; }
function holdTick(dt) { if (!HOLD) return; if (!IN.act) { HOLD = null; return; } const c = context(); if (!c || c.label !== HOLD.c.label) { HOLD = null; return; } HOLD.t += dt; if (HOLD.t >= HOLD.c.hold) { const f = HOLD.c.fn; HOLD = null; f(); } }

/* ---------- obiettivi ---------- */
function checkGoals() { for (const [id, t, f] of GOALS) if (!S.goals[id] && f(S)) { S.goals[id] = S.day; notify('🏆 Obiettivo: ' + t.replace(/^\S+\s/, ''), 'g'); sfx('win'); }
  const r = rankOf(R_IMP, worth(S)); if (r > (S.impR || 0)) { S.impR = r; if (r >= 2) banner('Carriera da imprenditore', 'Ora sei ' + R_IMP[r][0]); } }
