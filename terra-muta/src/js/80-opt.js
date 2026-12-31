/* ================= OPZIONI: sensibilità, grafica, suono, tasti e pulsanti personalizzabili ================= */
function openOpt() { $('opt').hidden = false; $('title').hidden = true; optUI(); }
function optUI() {
  const c = $('optC'); if ($('opt').hidden) return;
  const seg = (k, vals) => '<div class="seg">' + vals.map(([v, n]) => '<button data-o="' + k + '" data-v="' + v + '" class="' + (String(opt[k]) === String(v) ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
  let h = '<h2>⚙️ Opzioni e comandi</h2><h3>Generale</h3>';
  h += '<div class="kr"><span>Sensibilità visuale</span><input type="range" min="0.3" max="2.5" step="0.1" value="' + opt.sens + '" data-r="sens"></div>';
  h += '<div class="kr"><span>Distanza telecamera</span><input type="range" min="0.6" max="1.6" step="0.05" value="' + opt.cam + '" data-r="cam"></div>';
  h += '<div class="kr"><span>Grafica (vale dal prossimo avvio)</span>' + seg('gfx', [['bassa', 'Bassa'], ['media', 'Media'], ['alta', 'Alta']]) + '</div>';
  h += '<p class="mute">Bassa: niente ombre, più FPS (consigliata sul telefono). Media: sole con ombre. Alta: ombre più nitide e immagine più definita, serve un PC potente.</p>';
  h += '<div class="kr"><span>Mostra FPS</span>' + seg('fps', [['true', 'Sì'], ['false', 'No']]) + '</div>';
  h += '<div class="kr"><span>Suoni</span>' + seg('sound', [['true', 'Sì'], ['false', 'No']]) + '</div>';
  h += '<h3>⌨️ Tastiera e mouse</h3><p class="mute">Tocca un comando e poi premi il tasto nuovo. Trascina col mouse per girare la visuale, rotellina per lo zoom. Le frecce funzionano sempre per muoversi.</p>';
  for (const a in KB0) h += '<div class="kr"><span>' + ACTN[a] + '</span><button data-kb="' + a + '" class="' + (capture && capture.t === 'kb' && capture.a === a ? 'cap' : '') + '">' + (capture && capture.t === 'kb' && capture.a === a ? 'Premi un tasto…' : keyName(opt.kb[a])) + '</button></div>';
  h += '<h3>🎮 Controller</h3><p class="mute">Levetta sinistra: muoviti e guida · levetta destra: visuale · RT/LT: acceleratore e freno · croce direzionale e A per i menu, B per chiudere.</p>';
  for (const a in PB0) h += '<div class="kr"><span>' + ACTN[a] + '</span><button data-pb="' + a + '" class="' + (capture && capture.t === 'pad' && capture.a === a ? 'cap' : '') + '">' + (capture && capture.t === 'pad' && capture.a === a ? 'Premi un pulsante…' : (PADN[opt.pb[a]] || '—')) + '</button></div>';
  h += '<h3>📱 Touch</h3><p class="mute">Metà sinistra dello schermo: joystick (spingi fino in fondo per correre). Metà destra: trascina per girare la visuale. In auto il joystick è volante e acceleratore.</p>';
  h += '<div class="btns"><button class="btn g" id="oX">Fatto</button><button class="btn w" id="oDef">Ripristina i tasti</button></div>';
  c.innerHTML = h;
  c.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const k = b.dataset.o, v = b.dataset.v; opt[k] = v === 'true' ? true : v === 'false' ? false : v; saveOpt(); optUI(); });
  c.querySelectorAll('[data-r]').forEach(r => r.oninput = () => { opt[r.dataset.r] = +r.value; saveOpt(); });
  c.querySelectorAll('[data-kb]').forEach(b => b.onclick = () => { capture = { t:'kb', a:b.dataset.kb }; optUI(); });
  c.querySelectorAll('[data-pb]').forEach(b => b.onclick = () => { capture = { t:'pad', a:b.dataset.pb }; optUI(); });
  $('oX').onclick = () => { capture = null; closeTop(); };
  $('oDef').onclick = () => { opt.kb = Object.assign({}, KB0); opt.pb = Object.assign({}, PB0); saveOpt(); refreshHints(); optUI(); };
}
