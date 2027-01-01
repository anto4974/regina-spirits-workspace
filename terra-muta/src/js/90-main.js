/* ================= AVVIO E CICLO PRINCIPALE ================= */
let shake = 0, tutT = 0, camSnap = false;
function titleUI() { $('title').hidden = false; $('newg').hidden = true; $('tCont').hidden = !load(); }
$('tNew').onclick = () => { $('title').hidden = true; $('newg').hidden = false; avEditor($('ngAv'), ngAv); };
$('tCont').onclick = () => { const s = load(); if (s) startGame(s, false); };
$('tOpt').onclick = openOpt;
$('ngBack').onclick = titleUI;
let ngAv = avDefault('lis'), ngPath = 'op';
document.querySelectorAll('.who button').forEach(b => b.onclick = () => { ngLook = b.dataset.w; document.querySelectorAll('.who button').forEach(q => q.classList.toggle('on', q === b)); });
document.querySelectorAll('#ngPath button').forEach(b => b.onclick = () => { ngPath = b.dataset.p; document.querySelectorAll('#ngPath button').forEach(q => q.classList.toggle('on', q === b)); });
$('ngGo').onclick = () => { if (load() && !confirm('Cominciare da capo? La partita salvata verrà sovrascritta.')) return; const st = fresh(ngAv.fem ? 'lis' : 'matt', ngPath); st.av = JSON.parse(JSON.stringify(ngAv)); st.name = ($('ngName').value || '').trim().slice(0, 16); if ($('ngPro').checked) startPrologue(st); else startGame(st, true); };
$('tPro').onclick = () => startPrologue(null);

function startGame(s, isNew, fromPro) {
  S = s; for (const k of ['goals', 'robbed', 'st', 'audits']) if (!S[k]) S[k] = k === 'audits' ? [] : {}; nn(); if (NC) nonnoHome(); if (DN) danDespawn(); if (FIN) { finClearScene(); FIN = null; } finSign();
  for (const v of [...VEHS]) delVeh(v); for (const p of PEDS) if (p._g) dropRig(p); PEDS.length = 0; for (const c of COPS) if (c._g) dropRig(c); COPS.length = 0;
  P.x = S.px; P.z = S.pz; P.a = S.pa; P.key = S.look; applyAv(); P.veh = null; P.inside = null; camSnap = true; JOB = null; HOLD = null; CY = P.a;
  for (const p of W.parks) { if (p.conc) continue; if (srnd() < .6) addVeh(pick(TRAFFIC.filter(t => t !== 'sportiva')), p.x, p.z, p.a, 'park', { col:pick([0xffc53d, 0x4fb3ff, 0xff5d5d, 0xeef3f8, 0x3b4150, 0x4cd27a, 0xa77bff]) }); }
  W.parks.filter(p => p.conc).forEach((p, i) => addVeh(SHOPV[i], p.x, p.z, p.a, 'show'));
  if (S.vehs.length) { const t = S.vehs[S.curV || 0] || S.vehs[0], h = homeDoor(); const o = { x:h.x + 3, z:h.z + 3 }; pushOut(o, 1.5); addVeh(t, o.x, o.z, 0, 'idle', { own:true }); }
  for (let i = 0; i < 6; i++) spawnTraffic(P.x, P.z, i === 0);
  updLots();
  $('title').hidden = true; $('newg').hidden = true; $('hud').hidden = false; playing = true; refreshHints();
  if (isNew) {
    const p = S.path, tgt = p === 'op' ? W.pois.find(q => q.k === 'fabbrica') : p === 'imp' ? W.pois.find(q => q.k === 'lotto') : p === 'lad' ? W.pois.find(q => q.k === 'sfascia') : W.pois.find(q => q.k === 'bar');
    S.wp = { x:tgt.x, z:tgt.z };
    const nm = S.name ? esc(S.name) : 'nipote';
    const first = fromPro ? null : '<p>Cinquantacinque anni fa tuo nonno, <b>Warren Blackwood</b>, era il re del whisky nel porto di Londra. Poi la famiglia Caruso gli ha portato via tutto.</p><p>Oggi Warren ha 80 anni e vive in un appartamento nell\'East End. Tu hai vent\'anni, dormi sul suo divano e in tasca non hai niente.</p>';
    const nonnoDlg = () =>
    dlg('👴 Nonno Warren', '<p>"Sveglia, ' + nm + '. Io non ti posso mantenere per sempre, ma <b>50 sterline</b> te le lascio sul tavolo ogni mattina. Il resto lo devi trovare tu."</p><p>"Al pub The Old Anchor cercano camerieri, al porto prendono scaricatori, all\'ufficio postale servono corrieri e agli orti di Hackney si raccolgono verdure. Basta che sia onesto. Io onesto non lo sono stato abbastanza."</p><p class="mute">Ti ho segnato una destinazione sulla mappa (pallino blu). Muoviti con ' + (dev === 'touch' ? 'il joystick a sinistra' : dev === 'pad' ? 'la levetta sinistra' : 'WASD o le frecce') + ', interagisci con <b>Azione</b>. A Londra si guida a <b>sinistra</b>!</p>', [{ t:'Grazie nonno!', c:'g' }]);
    if (first) dlg('📅 Londra, 1985', first, [{ t:'Avanti', c:'g', fn:() => setTimeout(nonnoDlg, 250) }]); else nonnoDlg();
  } else notify('Bentornato! Giorno ' + S.day + ', ' + hhmm(S.t) + '.', 'g');
}

function update(dt) {
  simT += dt;
  if (PRO) { if (!cardOn()) { if (P.hp > 0) proUpdate(dt); else { updVehs(dt); updGun(dt); } } return; }
  if (FIN && cardOn()) return;
  updNonno(dt); updDaniel(dt);
  tickTime(dt);
  updPlayer(dt); updVehs(dt); updPeds(dt); updPolice(dt); jobTick(dt); holdTick(dt); finUpdate(dt);
  goalT -= dt; if (goalT <= 0) { goalT = 1; checkGoals(); }
  saveT += dt; if (saveT > 60) { saveT = 0; save(); }
  if (S.pizzoDue && S.t > 7 * 60 && S.t < 20 * 60 && !topScreen()) pizzoMorning();
  if (S.wp && !P.inside && dist(P.x, P.z, S.wp.x, S.wp.z) < 8) { S.wp = null; toast('Sei arrivato.'); }
  if (S.tut < 3) { tutT += dt; if (S.tut === 0 && (tutT > 75 || S.st.jobs + S.st.crimes > 0 || Object.keys(S.biz).length)) { S.tut = 1; tutT = 0; } else if (S.tut === 1 && tutT > 50) { S.tut = 2; tutT = 0; } else if (S.tut === 2 && tutT > 50) S.tut = 3; }
}

/* sincronizza la scena 3D con lo stato del gioco */
function syncScene(dt) {
  const px = P.veh ? P.veh.x : P.x, pz = P.veh ? P.veh.z : P.z, now = performance.now();
  const vk = P.veh && VT[P.veh.type].kind;
  if (P.veh && vk !== 'bici' && vk !== 'moto') { if (P._g) P._g.visible = false; }
  else { P.y = P.veh ? .35 : 0; P.doing = P.veh ? 'Idle' : HOLD ? 'Punch' : null; P.fall = P.hp <= 0 ? 1 : 0; poseChar(P, dt); P._g.visible = true; if (P.veh) { P._g.position.set(P.veh.x, .45, P.veh.z); P._g.rotation.y = P.veh.a; } }
  for (const p of PEDS) { if (dist(p.x, p.z, px, pz) < 85) poseChar(p, dt); else if (p._g) dropRig(p); }
  for (const c of COPS) poseChar(c, dt);
  for (const n of W.inpc) { if (P.inside && P.inside.k === n.int && !(NC && n.fit === 'nonno')) poseChar(n, dt); else if (n._g) dropRig(n); }
  if (!PRO) danSync(dt);
  if (NC && !NC.car && !PRO) { poseChar(NC, dt); NC._g.visible = true; } else if (NC && NC._g) NC._g.visible = false;
  for (const v of VEHS) {
    const D = dist(v.x, v.z, px, pz);
    if (D > 260 && v.g) { R.scene.remove(v.g); v.g = null; continue; }
    if (D > 230) continue;
    if (!v.g) { v.g = mkVeh(v.type, v.col); R.scene.add(v.g); }
    const da = angDiff(v.pa == null ? v.a : v.pa, v.a), dv = v.spd - (v.ps || 0); v.pa = v.a; v.ps = v.spd;
    if (dt > 0) { v.roll = lerp(v.roll || 0, clamp(da / dt * Math.abs(v.spd) * .006, -.09, .09), Math.min(1, dt * 6)); v.pitch = lerp(v.pitch || 0, clamp(-dv / dt * .006, -.05, .05), Math.min(1, dt * 5)); }
    const tl = v.g.userData.tilt; if (tl) { tl.rotation.z = v.roll; tl.rotation.x = v.pitch; }
    v.g.position.set(v.x, 0, v.z); v.g.rotation.y = v.a; v.spin = (v.spin || 0) + v.spd * dt * 2.6; for (const w of v.g.userData.wheels) w.rotation.x = v.spin;
    if (v.g.userData.bar) v.g.userData.bar.material = (v.mode === 'cop' || v.gdf) && (now / 180 | 0) % 2 ? mat(0xff2a2a, { emissive:0x801010 }) : mat(0x2a6bff, { emissive:v.mode === 'cop' || v.gdf ? 0x2050ff : 0x0a1a66 });
  }
  const t = jobTarget();
  if (t) { R.mk.visible = true; R.mk.position.set(t.x, 0, t.z); if (JOB && JOB.k === 'auto' && P.veh !== JOB.v) R.mk.position.y = 1.2; R.mkArr.position.y = 3.2 + Math.sin(now / 250) * .3; R.mkArr.rotation.y = now / 500; } else R.mk.visible = false;
  if (S.wp) { R.wp.visible = true; R.wp.position.set(S.wp.x, 0, S.wp.z); R.wp.children[1].position.y = 3.2 + Math.sin(now / 250) * .3; } else R.wp.visible = false;
  for (const s of R.icons) { const d = dist(s.position.x, s.position.z, px, pz); s.visible = !PRO && d < 110 && d > 4; }
  if (PRO) proSync(dt); else if (FIN) finSync(dt);
  dayLight(); if (camSnap) { camSnap = false; updCamera(1); } updCamera(dt);
  if (shake > 0) { shake -= dt; R.cam.position.x += (rnd() - .5) * shake; R.cam.position.y += (rnd() - .5) * shake; }
}

let last = performance.now(), booted = false, fpsN = 0, fpsT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!booted) return;
  readInput(dt);
  if (S && playing && !topScreen()) update(dt);
  if (S && playing) { syncScene(dt); hud(dt); drawMinimap(dt); }
  drawOverlay();
  fpsN++; fpsT += dt; if (fpsT >= 1) { const e = $('fps'); e.hidden = !opt.fps || !playing; e.textContent = fpsN + ' FPS'; fpsN = 0; fpsT = 0; }
  R.renderer.render(R.scene, R.cam);
}
function boot() {
  if (!window.THREE) { $('tLoad').textContent = 'Non riesco a caricare la grafica 3D. Controlla la connessione e ricarica.'; return; }
  genWorld(); initRender();
  R.cam.position.set(60, 60, 120); R.cam.lookAt(20, 0, 10);
  refreshHints(); titleUI(); booted = true;
  $('tLoad').textContent = 'Carico i personaggi…';
  loadGuns();
  loadCars(() => { for (const v of VEHS) if (v.g) { R.scene.remove(v.g); v.g = null; } });
  loadModels(() => { for (const e of [...R.live]) dropRig(e); R.pool = {}; loadPeople(() => { for (const e of [...R.live]) dropRig(e); R.pool = {}; }); });
  addEventListener('beforeunload', () => { if (playing) save(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) save(); });
}
requestAnimationFrame(frame);
boot();

/* gancio per i test automatici */
window.__dz = { get S() { return S; }, get FIN() { return FIN; }, finStart, finReady, finChoose, opStrike, impMeeting, impVote, ladLoot, mafWave1, finDocs, finFrankie, finNonno, finEnd, finFail, talkNonno, updFoes, foeAlive, hurtFoe, openRecruit, heist, gangNight, coverSaves, gangPhone, phoneUI, arrest, ladXp, openQuote, pathGoals, openCarusoMan, jobAct, finaleCard, get DN() { return DN; }, danStart, interrogate, frankieDaniel, haleClue, tanoClue, danGrab, get NC() { return NC; }, stima, nonnoOut, talkNonno, startMemory, openFrankie, get HOLD() { return HOLD; }, get PRO() { return PRO; }, startPrologue, endPrologue, proMission, FOES, CMB, playerFire, toggleDuck, GUNFIX, HATFIX, FX, addVeh, get cars() { return !!CARD; }, get CY() { return CY; }, P, W, VEHS, PEDS, COPS, get JOB() { return JOB; }, set JOB(j) { JOB = j; }, startGame, fresh, update, context, actDown, toggleVeh, endDay, skipToMorning, doAudit, addWanted, arrest, openLot, openPhone, enterInt, exitInt, gratta, openMap, openTano, openFab, jobAct, jobTarget, press, get R() { return R; }, get models() { return modelsReady; }, get people() { return !!UBC.Male; }, tp:(x, z) => { P.x = x; P.z = z; }, IN, keys };
