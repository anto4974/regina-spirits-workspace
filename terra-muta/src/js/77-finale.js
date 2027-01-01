/* ================= IL FINALE =================
   Si apre quando la stima del nonno è a 100 (e te l'ha chiesto lui) e almeno una strada ha raggiunto il traguardo.
   Quattro versioni, una per strada, poi per tutte: i documenti del 1933, la verità su Frankie, l'ultima scena col nonno. */
let FIN = null;
FITS.tuta = { shirt:0x3d5a80, jack:0x2e4462, pants:0x2e4462, shoes:0x2a1a10, skin:0xe0b897, hair:0x3a2416, sleeve:1, hat:'cap', hatc:0x2e4462 };
FITS.tuta2 = { shirt:0x6b7f4a, jack:0x55663a, pants:0x3a3d44, shoes:0x1a1a1a, skin:0xc99a78, hair:0x1a1a1a, sleeve:1 };
FITS.tuta3 = { shirt:0xb8742e, pants:0x2e4462, shoes:0x2a1a10, skin:0xf0d2c0, hair:0xb08850, sleeve:1, hat:'cap', hatc:0x8a5a2a };
FITS.moretti = { shirt:0xe6dfcf, jack:0x4a3424, pants:0x3a2a1c, shoes:0x1a1a1a, skin:0xd9ae8a, hair:0x1a1a1a, sleeve:.7, hat:'fedora', hatc:0x5a4030 };

function finReady() { if (!S || S.fin && S.fin.done) return false; const N = nn(); return N.st >= 100 && !!N.told[100] && pathGoals().some(g => g.v.every(Boolean)); }
const FIN_K = ['op', 'imp', 'lad', 'maf'];
function finChoose() {
  const G = pathGoals(), B = [];
  G.forEach((g, i) => { if (g.v.every(Boolean)) B.push({ t:g.e + ' ' + g.fin, c:'g', fn:() => setTimeout(() => finStart(FIN_K[i]), 300) }); });
  B.push({ t:'Non ancora' });
  setTimeout(() => dlg('🏭 Riprendiamoci la Warren & Sons', '<p>Il nonno ti guarda negli occhi. "Sei pronto? Dopo stanotte non si torna indietro."</p><p class="mute">Scegli come farlo, tra le strade che hai completato. Prima di partire il gioco salva: se va male puoi riprovare.</p>', B), 50);
}

/* ---------- motore ---------- */
const CD = () => W.caruso.door;
function finNpc(x, z, a, key, fit, o) { const n = Object.assign({ x, z, a, spd:0, key, fit, tint:null }, o || {}); FIN.npcs.push(n); return n; }
function finStart(path) {
  save(); if (NC) nonnoHome(); if (DN) danDespawn(); quitJob(); if (P.inside) exitInt(); S.wanted = 0;
  for (const c of COPS) if (c._g) dropRig(c); COPS.length = 0;
  FIN = { path, step:'', t:0, obj:'', tgt:null, npcs:[], cones:[], tid:0, back:{ cash:S.cash, t:S.t } };
  if (!R.tgtRing) { R.tgtRing = new THREE.Mesh(GEO.ring, new THREE.MeshBasicMaterial({ color:0xff3a2a, transparent:true, opacity:.85, depthWrite:false })); R.tgtRing.visible = false; R.scene.add(R.tgtRing); }
  ({ op:finOp, imp:finImp, lad:finLad, maf:finMaf })[path]();
}
function finClearScene() {
  for (const n of FIN.npcs) if (n._g) dropRig(n); FIN.npcs = []; for (const c of FIN.cones) R.scene.remove(c); FIN.cones = [];
  clearFoes(); CMB.on = false; P.gun = null; P.duck = false; P.hp = 100; P.fall = 0; if (R.tgtRing) R.tgtRing.visible = false;
}
function finFail(msg) {
  if (!FIN || FIN.failing) return; FIN.failing = true; sfx('bad'); HOLD = null;
  setTimeout(() => dlg('❌ Non è andata', '<p>' + msg + '</p>', [
    { t:'🔁 Riprova', c:'g', fn:() => { const p = FIN.path; finClearScene(); S.wanted = 0; FIN.failing = false; ({ op:finOp, imp:finImp, lad:finLad, maf:finMaf })[p](); } },
    { t:'Per ora lascia perdere', fn:finAbort }]), 900);
}
function finAbort() { if (!FIN) return; finClearScene(); S.wanted = 0; FIN = null; toast('Il finale ti aspetta: parla col nonno quando sei pronto.'); }
function finDied() { P.fall = 1e9; finFail('Sei stato colpito troppe volte.'); }
function finTalk(lines, cb) { const id = FIN.tid = (FIN.tid || 0) + 1; let i = 0; const nx = () => { if (!FIN || FIN.tid !== id) return; if (i >= lines.length) return cb && cb(); const [who, t, ms] = lines[i++]; say('', who, t); setTimeout(nx, ms || 2600 + t.length * 38); }; nx(); }
const fNear = (x, z, r) => !P.veh && dist(P.x, P.z, x, z) < r;

function finUpdate(dt) {
  if (!FIN) return;
  FIN.t += dt;
  if (!(FIN.path === 'lad' && FIN.step === 'fuga')) S.wanted = 0;
  if (CMB.on || FOES.length) updGun(dt);
  if (FIN.tick) FIN.tick(dt);
}
function finSync(dt) {
  for (const n of FIN.npcs) { if (n.hidden || P.inside || dist(n.x, n.z, P.x, P.z) > 95) { if (n._g) dropRig(n); continue; } poseChar(n, dt); n._g.visible = true; }
  for (const f of FOES) poseChar(f, dt);
  const t = CMB.tgt; if (R.tgtRing) { if (t && CMB.on) { R.tgtRing.visible = true; R.tgtRing.position.set(t.x, .12, t.z); R.tgtRing.scale.setScalar(.9 + Math.sin(performance.now() / 150) * .08); } else R.tgtRing.visible = false; }
}
function finCtx() { return FIN && FIN.ctx ? FIN.ctx() : null; }

/* ================= 👷 OPERAIO: LO SCIOPERO ================= */
function finOp() {
  const D = CD(); S.t = 6 * 60 + 30; FIN.step = 'vai'; FIN.ctx = null;
  FIN.tgt = { x:D.x, z:D.z + 9 };
  FIN.obj = '✊ <b>Lo sciopero.</b> Sono le 6:30: vai ai cancelli della Caruso Spirits, i lavoratori ti aspettano.';
  banner('Il finale', 'Lo sciopero alla distilleria');
  FIN.tick = () => {
    if (FIN.step === 'vai' && fNear(FIN.tgt.x, FIN.tgt.z, 7)) {
      FIN.step = 'raduno'; const fits = ['tuta', 'tuta2', 'tuta3'];
      FIN.groups = [-9, 0, 9].map((ox, gi) => { const g = { x:D.x + ox, z:D.z + 5, mor:100, men:[] }; for (let k = 0; k < 4; k++) g.men.push(finNpc(g.x + (k % 2) * 1.3 - .6, g.z + Math.floor(k / 2) * 1.3, Math.PI, pick(['matt', 'sam', 'shaun']), fits[(gi + k) % 3])); return g; });
      FIN.obj = '✊ I lavoratori sono qui. Mettiti davanti al cancello e <b>chiama lo sciopero</b>.';
      finTalk([['Caposquadra', 'Ci siamo tutti, capo. Trenta anni che ci trattano come bestie. Dicci tu quando.']]);
      FIN.ctx = () => fNear(D.x, D.z + 3, 3) && FIN.step === 'raduno' ? { label:'Chiama lo sciopero', hold:1.5, fn:opStrike } : null;
    }
  };
}
function opStrike() {
  const D = CD(); FIN.step = 'picchetto'; FIN.t = 0; FIN.left = 75; sfx('win');
  for (const g of FIN.groups) for (const m of g.men) m.a = 0;
  FIN.goons = []; for (let i = 0; i < 6; i++) FIN.goons.push(finNpc(D.x + 40 + i * 1.5, D.z + 14, -Math.PI / 2, pick(['matt', 'sam']), 'gorilla', { tx:D.x - 12 + i * 4.8, tz:D.z + 13 }));
  finTalk([['Tu', 'Da oggi la Caruso Spirits si ferma! Finché non ci ridanno quello che è nostro!'], ['Caposquadra', 'Attenti: arrivano gli uomini di Don Vito. Tieni su il morale, o la gente torna dentro.']]);
  FIN.wav = 0; FIN.wavT = 3;
  FIN.ctx = () => { if (FIN.step !== 'picchetto') return null; const g = FIN.groups.find(g => fNear(g.x, g.z + .6, 3.6)); return g ? { label:'Incoraggia i compagni', hold:.9, fn:() => { g.mor = Math.min(100, g.mor + 45); sfx('ok'); toast(pick(['"Non ci muoviamo!"', '"Siamo con te!"', '"Fuori i Caruso!"'])); } } : null; };
  FIN.tick = dt => {
    if (FIN.step !== 'picchetto') return;
    for (const m of FIN.goons) { const dx = m.tx - m.x, dz = m.tz - m.z, l = Math.hypot(dx, dz); if (l > .3) { m.a = Math.atan2(dx, dz); m.x += dx / l * Math.min(l, 2 * dt); m.z += dz / l * Math.min(l, 2 * dt); m.spd = 2; } else { m.spd = 0; m.a = Math.PI; } }
    FIN.wavT -= dt; if (FIN.wavT <= 0) { FIN.wav = ri(0, 2); FIN.wavT = 9 + rnd() * 5; }
    FIN.groups.forEach((g, i) => { g.mor -= dt * (i === FIN.wav ? 5.2 : 1.1); });
    const bad = FIN.groups.find(g => g.mor <= 0); if (bad) return finFail('Un gruppo di lavoratori ha avuto paura ed è tornato dentro. Lo sciopero è fallito.');
    FIN.left -= dt; const names = ['sinistra', 'centro', 'destra'];
    FIN.obj = '✊ Tieni duro per <b>' + Math.ceil(FIN.left) + ' s</b>. Corri dal gruppo che vacilla e incoraggialo.<br>' + FIN.groups.map((g, i) => (i === FIN.wav ? '⚠️ ' : '') + names[i] + ' ' + '▮'.repeat(Math.max(0, Math.ceil(g.mor / 20))) + '▯'.repeat(5 - Math.max(0, Math.ceil(g.mor / 20)))).join(' · ');
    FIN.tgt = FIN.groups[FIN.wav];
    if (FIN.left <= 0) { FIN.step = 'don'; FIN.ctx = null; FIN.tgt = null;
      const D = CD(); FIN.don = finNpc(D.x + 2, D.z + 1.5, Math.PI, 'sam', 'don');
      FIN.obj = '✊ Don Vito in persona esce dal cancello.';
      finTalk([['Don Vito', 'Basta! Ogni ora ferma mi costa più di quanto valete tutti voi.'], ['Don Vito', 'Cosa vuoi, Blackwood?'], ['Tu', 'La ditta di mio nonno. E i documenti del 1933.']], () => { finTalk([['Don Vito', 'Prenditi questa maledetta cartella. E togliti dai piedi.']], () => finDocs('op')); });
    }
  };
}

/* ================= 💼 IMPRENDITORE: L'ASSEMBLEA DEI SOCI ================= */
function finImp() {
  const D = CD(); S.t = 9 * 60 + 40; FIN.step = 'vai'; FIN.tgt = { x:D.x, z:D.z };
  FIN.obj = '💼 <b>L\'assemblea dei soci.</b> Alle 10 alla Caruso Spirits si vota. Presentati al portone.';
  banner('Il finale', 'L\'assemblea dei soci');
  FIN.tick = null;
  FIN.ctx = () => FIN.step === 'vai' && fNear(D.x, D.z, 3) ? { label:'Entra all\'assemblea', fn:impMeeting } : null;
}
function impMeeting() {
  FIN.step = 'sala'; FIN.sup = 0; FIN.used = {};
  const N = nn(), Dn = S.dan || {};
  const round = () => {
    const B = [];
    if (!FIN.used.reg) B.push({ t:'📒 Mostra il registro del 1933', c:'g', fn:() => { FIN.used.reg = 1; FIN.sup++; step('<p>Fai passare il registro bruciacchiato. "La firma sull\'atto di vendita non è di Warren Blackwood. Confrontatela voi." I soci più anziani si guardano.</p>'); } });
    if (!FIN.used.dan && (Dn.res === 'pentito' || Dn.res === 'infiltrato')) B.push({ t:'👤 Chiama Daniel a testimoniare', c:'g', fn:() => { FIN.used.dan = 1; FIN.sup += 2; step('<p>Entra Daniel. Don Vito diventa bianco. "Ho lavorato sei anni per lui. So come ha preso la ditta e come la manda avanti. Chiedetemi quello che volete."</p>'); } });
    if (!FIN.used.div) B.push({ t:'💷 Prometti dividendi doppi (5.000 £)', dis:S.cash + S.bank < 5000, fn:() => { FIN.used.div = 1; FIN.sup++; payAny(5000); bumpMoney(); step('<p>"Con me i dividendi raddoppiano dal primo anno. Ve lo metto per iscritto." Qualcuno prende appunti.</p>'); } });
    if (!FIN.used.cuore) B.push({ t:'❤️ Racconta la storia di tuo nonno', fn:() => { FIN.used.cuore = 1; FIN.sup++; step('<p>Racconti del 1930, del porto, dell\'incendio. Di un uomo di 80 anni che guarda la sua ditta dalla finestra. Nella sala non vola una mosca.</p>'); } });
    if (FIN.sup >= 2) B.unshift({ t:'🗳️ Si vota', c:'g', fn:impVote });
    setTimeout(() => dlg('💼 L\'assemblea dei soci', '<p>Sala riunioni al primo piano. Don Vito Caruso a capotavola, dodici soci intorno, un notaio con gli occhiali.</p><p>"Il signor Blackwood possiede 51 quote," legge il notaio. Don Vito ride: "Quote comprate con soldi di chissà dove. E la vendita del \'33 è regolare. Questi signori voteranno con me."</p><div class="kr"><span>Soci convinti</span><b>' + Math.min(FIN.sup, 4) + ' argomenti</b></div><p class="mute">Servono almeno 2 argomenti per portare i soci dalla tua parte.</p>', B), 60);
  };
  const step = html => setTimeout(() => dlg('💼 L\'assemblea dei soci', html, [{ t:'Avanti', c:'g', fn:round }]), 60);
  round();
}
function impVote() {
  setTimeout(() => dlg('🗳️ Il voto', '<p>Il notaio conta le mani. "Con 51 quote più quelle dei soci che si sono uniti… la maggioranza approva. Il signor Blackwood è il nuovo presidente della società."</p><p>Don Vito si alza così di scatto che la sedia cade. "Non uscirai vivo da questo piazzale, Blackwood."</p><p class="mute">Sotto la giacca hai il vecchio revolver del nonno. Lui lo sapeva che sarebbe finita così.</p>', [{ t:'Esci nel piazzale', c:'r', fn:impFight }]), 60);
}
function impFight() {
  const D = CD(); P.x = D.x; P.z = D.z + 1.5; P.a = 0; CY = 0; camSnap = true; FIN.step = 'fuoco'; FIN.ctx = null; FIN.tgt = null;
  armPlayer('revolver'); CMB.on = true;
  addVeh('berlina', D.x - 6, D.z + 6, .4, 'park', { col:0x111111, fin:1 }); addVeh('berlina', D.x + 7, D.z + 7, -.5, 'park', { col:0x111111, fin:1 });
  [[-8, 20], [8, 21], [-2, 26], [13, 15]].forEach(([ox, oz], i) => { const o = { x:D.x + ox, z:D.z + oz }; pushOut(o, .5); addFoe(o.x, o.z + 8, { cx:o.x, cz:o.z, key:i % 2 ? 'sam' : 'matt', fit:'gorilla', gun:i === 2 ? 'smg' : 'revolver', shootT:1.5 + i }); });
  FIN.obj = '🔫 Gli uomini di Don Vito ti aspettano. <b>Riparati</b> dietro le auto e <b>rispondi al fuoco</b>.';
  finTalk([['Tu', 'Lo sapevo.']]);
  FIN.tick = () => { if (FIN.step === 'fuoco' && FOES.length && !foeAlive().length) { FIN.step = 'fine'; setTimeout(() => { finClearScene(); for (const v of [...VEHS]) if (v.fin) delVeh(v); finTalk([['Tu', 'Don Vito sta scappando dal retro… con una cartella sotto il braccio.'], ['Don Vito', 'Va bene! Va bene. Prendila. È quello che cercavi.']], () => finDocs('imp')); }, 1500); } };
}

/* ================= 🦹 LADRO: IL CAVEAU DEI CARUSO ================= */
function finLad() {
  const B = W.caruso, rear = { x:B.x + 6, z:B.z - B.d / 2 - 1.1 }; S.t = 21 * 60 + 40; FIN.step = 'vai'; FIN.rear = rear; FIN.tgt = rear; FIN.alert = 0;
  FIN.obj = '🦹 <b>Il caveau dei Caruso.</b> È sera tardi, la distilleria è chiusa. La cassaforte di Don Vito è nell\'ufficio sul retro, lato fiume. <b>Non farti vedere dalle guardie</b> (coni gialli).';
  banner('Il finale', 'Il caveau dei Caruso');
  const gA = finNpc(B.x - 18, rear.z - 3, Math.PI / 2, 'matt', 'gorilla', { pat:[B.x - 18, B.x + 18, rear.z - 3, 'x'], dir:1, r:8, half:.55 });
  const gB = finNpc(B.x + B.w / 2 + 3, B.z - 10, 0, 'sam', 'gorilla', { pat:[B.z - 12, B.z + 10, B.x + B.w / 2 + 3, 'z'], dir:1, r:8, half:.55 });
  const gC = finNpc(CD().x, CD().z + 1, 0, 'matt', 'gorilla', { r:9, half:.6 });
  FIN.guards = [gA, gB, gC]; for (const g of FIN.guards) { g.cone = coneMesh(g.r, g.half); R.scene.add(g.cone); FIN.cones.push(g.cone); }
  const gs = gsk('scasso'), au = gm('autista');
  if (gs) finTalk([['Tu', 'Con ' + gm('scasso').name + ' la cassaforte si apre in metà tempo.']]);
  FIN.ctx = () => {
    if (!fNear(rear.x, rear.z, 2.4)) return null;
    if (FIN.step === 'vai') return { label:'Forza la porta sul retro', hold:2.5 * holdK(), fn:() => { FIN.step = 'cassa'; sfx('ok'); toast('Sei dentro. La cassaforte è dietro il quadro della regina.'); } };
    if (FIN.step === 'cassa') return { label:'Apri la cassaforte di Don Vito', hold:6 * holdK(), fn:ladLoot };
    return null;
  };
  FIN.tick = dt => {
    if (FIN.step !== 'vai' && FIN.step !== 'cassa') return;
    for (const g of FIN.guards) {
      if (g.pat) { const [a, b, fix, ax] = g.pat; let v = ax === 'x' ? g.x : g.z; v += g.dir * dt * 1.4; if (v > b) { v = b; g.dir = -1; } if (v < a) { v = a; g.dir = 1; } if (ax === 'x') { g.x = v; g.z = fix; g.a += angDiff(g.a, g.dir > 0 ? Math.PI / 2 : -Math.PI / 2) * Math.min(1, dt * 3); } else { g.z = v; g.x = fix; g.a += angDiff(g.a, g.dir > 0 ? 0 : Math.PI) * Math.min(1, dt * 3); } g.spd = 1.4; }
      else { g.t = (g.t || 0) + dt; g.a = Math.sin(g.t * .35) * .9; }
      g.cone.position.set(g.x, 0, g.z); g.cone.rotation.y = g.a;
    }
    const seen = g => { const d = dist(g.x, g.z, P.x, P.z); if (d > g.r) return false; return Math.abs(angDiff(g.a, Math.atan2(P.x - g.x, P.z - g.z))) < g.half && clearLine(g.x, g.z, P.x, P.z); };
    FIN.alert = Math.max(0, FIN.alert - dt * .4); if (FIN.guards.some(seen)) FIN.alert += dt * (P.veh ? 3 : 1.5);
    if (FIN.alert > .2) toast('👀 Ti stanno notando… ' + '▮'.repeat(Math.ceil(FIN.alert * 5)));
    if (FIN.alert >= 1) finFail('"Chi va là?" Una guardia ti ha visto e ha dato l\'allarme.');
  };
  if (au) FIN.auto = au;
}
function ladLoot() {
  const g = heist(ri(9000, 16000)); earn(g); S.st.crimes++; S.st.stolen += g; ladXp(15);
  FIN.step = 'fuga'; FIN.ctx = null; for (const x of FIN.guards) if (x._g) dropRig(x); FIN.npcs = FIN.npcs.filter(n => !FIN.guards.includes(n)); for (const c of FIN.cones) R.scene.remove(c); FIN.cones = [];
  notify('📜 Nella cassaforte: ' + eur(g) + ' e una cartella con scritto <b>1933</b>.', 'y');
  addWanted(3, 'Allarme alla Caruso Spirits: Scotland Yard arriva!');
  if (FIN.auto) { const r = FIN.rear, o = { x:r.x - 5, z:r.z - 4 }; pushOut(o, 1.5); addVeh('berlina', o.x, o.z, -Math.PI / 2, 'park', { col:0x222a36, fin:1 }); toast('🚗 ' + FIN.auto.name + ' arriva col motore acceso: sali!'); }
  const h = W.pois.find(p => p.k === 'casa'); FIN.tgt = { x:h.x, z:h.z };
  FIN.obj = '🚨 <b>Semina la Polizia</b> e porta la cartella a casa, dal nonno.';
  FIN.tick = () => { if (FIN.step === 'fuga' && dist(P.veh ? P.veh.x : P.x, P.veh ? P.veh.z : P.z, h.x, h.z) < 7) { if (S.wanted) { if (!FIN.warn) { FIN.warn = 1; toast('Prima semina la Polizia: non portarla dal nonno!'); } } else { FIN.step = 'fine'; for (const v of [...VEHS]) if (v.fin && P.veh !== v) delVeh(v); finDocs('lad'); } } else FIN.warn = 0; };
}

/* ================= 🕶️ MAFIOSO: LA GUERRA ================= */
function finMaf() {
  const D = CD(); S.t = 20 * 60 + 10; FIN.step = 'vai'; FIN.meet = { x:D.x - 4, z:D.z + 34 }; pushOut(FIN.meet, 1); FIN.tgt = FIN.meet;
  FIN.obj = '🕶️ <b>La guerra.</b> I Moretti ti aspettano a 30 metri dai cancelli della Caruso Spirits. Raggiungili.';
  banner('Il finale', 'Guerra aperta alla distilleria');
  for (let i = 0; i < 4; i++) finNpc(FIN.meet.x - 3 + i * 2, FIN.meet.z + 1.5, Math.PI, i ? pick(['matt', 'shaun']) : 'sam', 'moretti');
  FIN.ctx = null;
  FIN.tick = () => { if (FIN.step === 'vai' && fNear(FIN.meet.x, FIN.meet.z, 6)) { FIN.step = 'briefing'; finTalk([['Zio Tano', 'Eccoti. I miei entrano dal fiume, tu dal cancello. Don Vito stanotte è dentro.'], ['Zio Tano', 'Prendi questo. E ricordati: Don Vito lo voglio vivo. Ha una cartella che ti interessa.']], mafWave1); } };
}
function mafWave1() {
  const D = CD(); FIN.step = 'ondata1'; FIN.tgt = null; armPlayer('smg'); CMB.on = true;
  banner('Guerra', dev === 'touch' ? '🛡️ per ripararti, 🔫 per sparare' : 'Riparati e spara: la mira va sul nemico davanti a te');
  [[-10, 4], [-4, 7], [3, 5], [9, 8], [14, 3]].forEach(([ox, oz], i) => { const o = { x:D.x + ox, z:D.z + oz }; pushOut(o, .5); addFoe(D.x + ox * .5, D.z + 1, { cx:o.x, cz:o.z, key:i % 2 ? 'sam' : 'matt', fit:'caruso', gun:i === 2 ? 'smg' : 'revolver', shootT:1.4 + i * .6 }); });
  addVeh('furgone', D.x - 7, D.z + 12, 1.2, 'park', { col:0x2a2a2a, fin:1 }); addVeh('berlina', D.x + 6, D.z + 14, -1.3, 'park', { col:0x111111, fin:1 });
  FIN.obj = '🔫 Gli uomini dei Caruso difendono il piazzale. <b>Fatti strada fino al cancello.</b>';
  FIN.tick = () => {
    if (FIN.step === 'ondata1' && !foeAlive().length) { FIN.step = 'ondata2'; clearFoes(); const D = CD();
      finTalk([['Zio Tano', 'Dal fiume siamo dentro! Attento, esce Don Vito con le sue guardie!']]);
      [[-5, 3, 'matt', 'gorilla', 'smg'], [5, 3, 'sam', 'gorilla', 'revolver'], [0, 2, 'sam', 'don', 'revolver']].forEach(([ox, oz, key, fit, gun], i) => { const o = { x:D.x + ox, z:D.z + oz }; pushOut(o, .5); const f = addFoe(D.x, D.z - .5, { cx:o.x, cz:o.z, key, fit, gun, shootT:2 + i, hp:i === 2 ? 170 : 100 }); if (i === 2) FIN.vito = f; });
      FIN.obj = '🔫 <b>Don Vito</b> è uscito con le sue guardie. Lo vogliono vivo: mettilo fuori combattimento.';
    }
    if (FIN.step === 'ondata2' && !foeAlive().length) { FIN.step = 'fine'; setTimeout(() => { finClearScene(); for (const v of [...VEHS]) if (v.fin) delVeh(v); finTalk([['Don Vito', 'Basta… basta. Sono ferito. Prendi la cartella, è nella mia giacca.'], ['Zio Tano', 'La distilleria è tua, ragazzo. I Moretti ti devono un favore. Non dimenticarlo.']], () => finDocs('maf')); }, 1500); }
  };
}

/* ================= PER TUTTE LE STRADE: DOCUMENTI, FRANKIE, IL NONNO ================= */
function finDocs(path) {
  FIN.step = 'docs'; FIN.ctx = null; FIN.tick = null; FIN.tgt = null; FIN.docs = path;
  const Dn = S.dan || {};
  setTimeout(() => dlg('📜 I documenti del 1933', '<p>Nella cartella c\'è l\'atto di vendita della Warren &amp; Sons, datato novembre 1933. La firma di Warren Blackwood è falsa: è quella del registro, ma tremolante, copiata.</p><p>Sotto, come testimone, una seconda firma. Una sigla che conosci: <b>«F. — Due Dita»</b>.</p><p>Con l\'atto c\'è una ricevuta: <b>500 sterline</b> pagate da Don Salvatore Caruso «a F. per la firma e per le chiavi del magazzino».</p>' + (Dn.res ? '<p class="mute">E ora capisci anche Daniel: «il figlio di un autista». Il figlio di Frankie.</p>' : ''), [{ t:'Frankie…', c:'g', fn:() => {
    const b = W.pois.find(p => p.k === 'bar'); FIN.step = 'frankie'; FIN.tgt = { x:b.x, z:b.z };
    FIN.obj = '🍺 Vai al pub The Old Anchor. Frankie ti deve una spiegazione.';
    FIN.ctx = () => FIN.step === 'frankie' && fNear(b.x, b.z, 3.2) ? { label:'Parla con Frankie', fn:finFrankie } : null;
  } }]), 80);
}
function finFrankie() {
  FIN.step = 'frankie2'; FIN.ctx = null; const Dn = S.dan || {};
  const fine = frk => { FIN.frk = frk; const h = W.pois.find(p => p.k === 'casa'); FIN.step = 'casa'; FIN.tgt = { x:h.x, z:h.z }; FIN.obj = '🏠 Torna a casa. Il nonno ti aspetta.';
    FIN.ctx = () => FIN.step === 'casa' && fNear(h.x, h.z, 3) ? { label:'Entra: il nonno ti aspetta', fn:finNonno } : null; };
  setTimeout(() => dlg('🍺 Frankie “Due Dita”', '<p>Frankie è al solito tavolo, con la pinta a metà. Metti la ricevuta davanti a lui. La guarda a lungo, senza toccarla.</p><p>"Avevo ventitré anni e debiti con la gente sbagliata. Caruso mi disse che era solo una firma. Che nessuno si sarebbe fatto male."</p><p>"Poi quella notte… le chiavi del magazzino le avevo date io. Non sapevo dell\'incendio. Giuro su mia madre che non lo sapevo."</p><p>"Cinquant\'anni che vengo qui ogni sera a guardare quella porta. Cinquant\'anni che non ho il coraggio di dirlo a Warren."</p>' + (Dn.res ? '<p>"E Daniel… sì. È mio nipote. Mio figlio è morto giovane. Non ho saputo proteggere nemmeno lui."</p>' : ''), [
    { t:'🤝 "Diglielo tu, al nonno. Vieni con me."', c:'g', fn:() => fine('perdono') },
    { t:'🚪 "Non farti più vedere."', fn:() => fine('via') },
    { t:'🚓 "Lo racconterai all\'ispettore Hale."', c:'r', fn:() => fine('hale') }]), 60);
}
function finNonno() {
  const p = FIN.docs, f = FIN.frk, nm = esc(S.name || 'ragazzo');
  const how = { op:'I lavoratori della distilleria si sono fermati per te. Tutti quanti. Come ai miei tempi al porto.', imp:'Presidente della società, eh? Io non sapevo nemmeno leggere un bilancio. Tu sì.', lad:'Non voglio sapere come l\'hai presa, questa cartella. Non voglio saperlo. Però è qui.', maf:'Mi hanno detto che stanotte alla distilleria c\'è stata la guerra. Spero che ne sia valsa la pena, ' + nm + '.' }[p];
  const frk = { perdono:'<p>Dietro di te entra Frankie, col cappello in mano. Il nonno lo guarda per un tempo lunghissimo.</p><p>"Cinquant\'anni, Frankie." Poi gli indica la sedia. "Siediti. Ci beviamo qualcosa. Poi mi racconti tutto."</p>', via:'<p>Gli racconti di Frankie. Il nonno chiude gli occhi. "Lo sapevo. Forse l\'ho sempre saputo." Resta zitto a lungo. "Lascialo stare. È un vecchio, come me."</p>', hale:'<p>Gli racconti di Frankie e di Hale. Il nonno annuisce piano. "Giusto così. Margaret avrebbe voluto così." Ma gli trema la voce.</p>' }[f];
  setTimeout(() => dlg('👴 Nonno Warren', '<p>Il nonno è alla finestra, come sempre. Gli metti la cartella in mano.</p><p>"' + how + '"</p>' + frk, [{ t:'Avanti', c:'g', fn:finEnd }]), 60);
}
function finEnd() {
  const p = FIN.docs, f = FIN.frk; finClearScene(); FIN = null;
  S.fin = { done:1, path:p, frk:f, day:S.day }; S.goals.warren = S.day; diary('Ti sei ripreso la Warren & Sons.');
  finSign();
  card('Warren & Sons', 'La mattina dopo, sopra il cancello della distilleria, c\'è di nuovo il vecchio nome.', '', () => {
    card('Da Zero a Impero', 'Grazie per aver giocato.', '', () => {
      dlg('🏭 La Warren & Sons è tua', '<p>La distilleria ora rende <b>900 £ al giorno</b>, in banca.</p><p>Puoi continuare a giocare: le altre strade, gli affari, la banda. Il nonno vorrà sicuramente un\'altra pinta.</p>', [{ t:'Continua a giocare', c:'g' }]);
      save();
    }, 4200);
  }, 5200);
  sfx('win');
}
function finSign() {
  if (R.finSign) { R.scene.remove(R.finSign); R.finSign = null; }
  if (S && S.fin && S.fin.done) R.finSign = signOver(W.caruso, 'WARREN & SONS', 0x1f3a2a);
}
