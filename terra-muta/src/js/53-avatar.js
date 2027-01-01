/* ================= CREAZIONE DEL PERSONAGGIO =================
   L'aspetto del giocatore è un oggetto S.av (corpo, pelle, capelli, vestiti, cappello).
   avFit() lo trasforma in un "vestito" registrato in FITS, così lo usa lo stesso sistema dei personaggi.
   L'editor ha un'anteprima 3D che gira e si usa sia a inizio partita sia nella boutique. */
const AV_OPT = {
  skin:[0xffe8d8, 0xf3dccb, 0xe0b897, 0xc99a74, 0xa57452, 0x7a4e34, 0x5a3624],
  hair:[0x1a1a1a, 0x2b1d14, 0x4a3020, 0x7a5232, 0xb08850, 0xe3cf9a, 0xa8442a, 0x8c8c8c],
  shirt:[0xffffff, 0x1a1a1a, 0xd23a3a, 0x3a6fd2, 0x3d9b55, 0xf0c23a, 0xe07ab0, 0x7a4fd0, 0x8a8f99, 0x35c4c4],
  jack:[null, 0x1b1b1d, 0x2e4f86, 0x5a4030, 0x7a1f2b, 0xd9cdb0, 0x3d5a3a, 0xff6ba0],
  pants:[0x2b3550, 0x5a7bb0, 0x1a1a1a, 0x5b4636, 0x8a8f99, 0x7a6a50, 0xe8e2d2, 0x7a1f2b],
  shoes:[0xeeeeee, 0x1a1a1a, 0x3b2a20, 0xd23a3a, 0x3a6fd2],
  hat:[[null, 'Nessuno'], ['cap', 'Berretto'], ['fedora', 'Cappello']]
};
const AV_LOOKS = { lis:{ fem:true, skin:1, hair:2, shirt:6, jack:0, pants:1, shoes:0 }, matt:{ fem:false, skin:2, hair:1, shirt:0, jack:3, pants:0, shoes:1 }, sam:{ fem:false, skin:5, hair:0, shirt:3, jack:0, pants:2, shoes:0 }, shaun:{ fem:false, skin:1, hair:5, shirt:2, jack:1, pants:0, shoes:1 } };
function avDefault(look) { const b = AV_LOOKS[look] || AV_LOOKS.lis; return { fem:b.fem, skin:b.skin, hair:b.hair, bald:false, shirt:b.shirt, long:false, jack:b.jack, pants:b.pants, shoes:b.shoes, hat:0, hatc:1 }; }
function avRandom(fem) { const r = n => Math.floor(Math.random() * n), O = AV_OPT; return { fem:fem == null ? Math.random() < .5 : fem, skin:r(O.skin.length), hair:r(O.hair.length), bald:Math.random() < .08, shirt:r(O.shirt.length), long:Math.random() < .4, jack:Math.random() < .5 ? 0 : 1 + r(O.jack.length - 1), pants:r(O.pants.length), shoes:r(O.shoes.length), hat:Math.random() < .2 ? 1 + r(2) : 0, hatc:1 + r(O.jack.length - 1) }; }
function avFit(av) {
  const O = AV_OPT, jack = O.jack[av.jack] == null ? null : O.jack[av.jack], hat = O.hat[av.hat] ? O.hat[av.hat][0] : null;
  const o = { shirt:O.shirt[av.shirt], pants:O.pants[av.pants], shoes:O.shoes[av.shoes], skin:O.skin[av.skin], hair:O.hair[av.hair], sleeve:jack != null || av.long ? .7 : .4, bald:!!av.bald };
  if (jack != null) o.jack = jack; if (hat) { o.hat = hat; o.hatc = O.jack[av.hatc] || 0x1b1b1d; }
  let h = 7; const s = JSON.stringify(o) + (av.fem ? 'F' : 'M'); for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const key = 'av' + h.toString(36); FITS[key] = o; FEMFIT[key] = !!av.fem; return key;
}
function applyAv() { if (!S.av) S.av = avDefault(S.look); S.look = S.av.fem ? 'lis' : 'matt'; P.key = S.look; P.fit = avFit(S.av); }

/* ---------- anteprima 3D (un solo canvas, spostato dove serve) ---------- */
let AVP = null;
function avPreview(box) {
  if (!AVP) {
    const cv = document.createElement('canvas'); cv.className = 'avcv';
    const r = new THREE.WebGLRenderer({ canvas:cv, antialias:true, alpha:true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 190 / 260, .1, 30);
    cam.position.set(0, 1.05, 4.6); cam.lookAt(0, .92, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a6a, .75)); const d = new THREE.DirectionalLight(0xffffff, .75); d.position.set(2, 4, 3); scene.add(d);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(.75, 32), new THREE.MeshBasicMaterial({ color:0x000000, transparent:true, opacity:.25 })); fl.rotation.x = -Math.PI / 2; scene.add(fl);
    AVP = { cv, r, scene, cam, g:null, rot:.5, spin:true, run:false, last:0 };
    let dx = null; cv.addEventListener('pointerdown', e => { dx = e.clientX; AVP.spin = false; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (dx == null) return; AVP.rot += (e.clientX - dx) * .012; dx = e.clientX; });
    cv.addEventListener('pointerup', () => { dx = null; });
  }
  box.appendChild(AVP.cv);
  if (!AVP.run) { AVP.run = true; AVP.last = performance.now(); requestAnimationFrame(avTick); }
}
function avTick(t) {
  const A = AVP; if (!A.cv.isConnected || A.cv.offsetParent === null) { A.run = false; return; }
  const w = A.cv.clientWidth || 190, h = A.cv.clientHeight || 260; if (A.cv.width !== Math.round(w * A.r.getPixelRatio())) { A.r.setSize(w, h, false); A.cam.aspect = w / h; A.cam.updateProjectionMatrix(); }
  const dt = Math.min(.05, (t - A.last) / 1000); A.last = t;
  if (A.g) { if (A.spin) A.rot += dt * .5; A.g.rotation.y = A.rot; if (A.g.userData.mixer) A.g.userData.mixer.update(dt); }
  A.r.render(A.scene, A.cam); requestAnimationFrame(avTick);
}
function avShow(av) {
  if (!AVP) return; if (AVP.g) AVP.scene.remove(AVP.g);
  const g = mkPerson(av.fem ? 'lis' : 'matt', null, 1, avFit(av)); const u = g.userData; if (u.acts && u.acts.Idle) u.acts.Idle.play();
  AVP.g = g; AVP.scene.add(g);
}

/* ---------- l'editor ---------- */
function avEditor(box, av, opts) {
  opts = opts || {}; const O = AV_OPT, hex = c => '#' + c.toString(16).padStart(6, '0');
  const sw = (k, list, extra) => '<div class="avrow"><span>' + extra + '</span><div class="sws">' + list.map((c, i) => '<button class="sw' + (av[k] === i ? ' on' : '') + (c == null ? ' none' : '') + '" data-k="' + k + '" data-v="' + i + '" style="background:' + (c == null ? 'transparent' : hex(c)) + '" title="' + (c == null ? 'Nessuna' : '') + '">' + (c == null ? '✕' : '') + '</button>').join('') + '</div></div>';
  const seg = (k, list, lab) => '<div class="avrow"><span>' + lab + '</span><div class="seg small">' + list.map(([v, n]) => '<button data-k="' + k + '" data-v="' + v + '" class="' + (String(av[k]) === String(v) ? 'on' : '') + '">' + n + '</button>').join('') + '</div></div>';
  const draw = () => {
    box.innerHTML = '<div class="avw"><div class="avprev"><div class="avhint">trascina per girarlo</div></div><div class="avopts">' +
      (opts.body === false ? '' : seg('fem', [[true, '👩 Ragazza'], [false, '👨 Ragazzo']], 'Corpo')) +
      sw('skin', O.skin, 'Pelle') + sw('hair', O.hair, 'Capelli') + seg('bald', [[false, 'Con i capelli'], [true, 'Rasato']], '') +
      sw('shirt', O.shirt, 'Maglia') + seg('long', [[false, 'Maniche corte'], [true, 'Maniche lunghe']], '') +
      sw('jack', O.jack, 'Giacca') + sw('pants', O.pants, 'Pantaloni') + sw('shoes', O.shoes, 'Scarpe') +
      seg('hat', O.hat.map((h, i) => [i, h[1]]), 'Cappello') + (av.hat ? sw('hatc', O.jack.slice(1).map(x => x), 'Colore cappello').replace(/data-v="(\d+)"/g, (m, i) => 'data-v="' + (+i + 1) + '"').replace(/sw on/g, 'sw').replace('data-v="' + av.hatc + '"', 'data-v="' + av.hatc + '" data-on') : '') +
      '<div class="avrow"><span></span><button class="btn w small" data-rnd>🎲 A caso</button></div></div></div>';
    const on = box.querySelector('[data-on]'); if (on) on.classList.add('on');
    avPreview(box.querySelector('.avprev')); avShow(av);
  };
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b || !box.contains(b)) return;
    if (b.hasAttribute('data-rnd')) { Object.assign(av, avRandom(opts.body === false ? av.fem : null)); }
    else if (b.dataset.k) { const k = b.dataset.k, v = b.dataset.v; av[k] = v === 'true' ? true : v === 'false' ? false : +v; }
    else return;
    const y = box.querySelector('.avopts') ? box.querySelector('.avopts').scrollTop : 0; draw(); const o = box.querySelector('.avopts'); if (o) o.scrollTop = y;
    if (opts.onChange) opts.onChange(av);
  };
  draw();
}
