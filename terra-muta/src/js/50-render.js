/* ================= GRAFICA 3D: mondo, personaggi, mezzi, giorno e notte, telecamera ================= */
let R = null;
const GEO = {}, MATC = {};
function mat(c, o) { const k = c + JSON.stringify(o || {}); if (!MATC[k]) MATC[k] = new THREE.MeshLambertMaterial(Object.assign({ color:c }, o || {})); return MATC[k]; }

/* ---------- costruttore di geometria unita a colori per vertice (poche chiamate di disegno) ---------- */
function MB() { return { p:[], n:[], c:[] }; }
const _c = new THREE.Color(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
function tri(m, a, b, c, col) {
  _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); _n.crossVectors(_a, _b).normalize();
  _c.setHex(col);
  for (const v of [a, b, c]) { m.p.push(v[0], v[1], v[2]); m.n.push(_n.x, _n.y, _n.z); m.c.push(_c.r, _c.g, _c.b); }
}
function quad(m, a, b, c, d, col) { tri(m, a, b, c, col); tri(m, a, c, d, col); }
function box(m, x0, y0, z0, x1, y1, z1, col, noBottom) {
  quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col);
  quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);
  quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col);
  quad(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
  quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col);
  if (!noBottom) quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col);
}
function flat(m, x0, z0, x1, z1, y, col) { quad(m, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col); }
/* tetto a due falde: colmo lungo x (alongX) o lungo z */
function gable(m, x0, x1, z0, z1, y0, hh, col, alongX) {
  if (alongX) { const zm = (z0 + z1) / 2, yr = y0 + hh;
    quad(m, [x0, y0, z1], [x1, y0, z1], [x1, yr, zm], [x0, yr, zm], col);
    quad(m, [x1, y0, z0], [x0, y0, z0], [x0, yr, zm], [x1, yr, zm], col);
    tri(m, [x1, y0, z1], [x1, y0, z0], [x1, yr, zm], col); tri(m, [x0, y0, z0], [x0, y0, z1], [x0, yr, zm], col);
  } else { const xm = (x0 + x1) / 2, yr = y0 + hh;
    quad(m, [x1, y0, z0], [x1, y0, z1], [xm, yr, z1], [xm, yr, z0], col);
    quad(m, [x0, y0, z1], [x0, y0, z0], [xm, yr, z0], [xm, yr, z1], col);
    tri(m, [x0, y0, z1], [x1, y0, z1], [xm, yr, z1], col); tri(m, [x1, y0, z0], [x0, y0, z0], [xm, yr, z0], col);
  }
}
function meshOf(m, material) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(m.c, 3)); g.computeBoundingSphere(); return new THREE.Mesh(g, material); }
const shade = (c, k) => { _c.setHex(c); _c.multiplyScalar(k); return _c.getHex(); };

/* ---------- testi su tela: insegne e icone sospese ---------- */
function signTex(text, bg, fg, w, h) { const c = document.createElement('canvas'); c.width = w || 256; c.height = h || 64; const x = c.getContext('2d');
  x.fillStyle = '#' + bg.toString(16).padStart(6, '0'); x.fillRect(0, 0, c.width, c.height); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 6; x.strokeRect(3, 3, c.width - 6, c.height - 6);
  x.fillStyle = fg || '#fff'; x.font = '900 ' + Math.round(c.height * .55) + 'px Nunito, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let s = c.height * .55; while (x.measureText(text).width > c.width - 16 && s > 10) { s -= 2; x.font = '900 ' + s + 'px Nunito, Arial, sans-serif'; }
  x.fillText(text, c.width / 2, c.height / 2 + 2); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
function bubbleTex(emoji, sub, col) { const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = col || '#fff8e7'; x.strokeStyle = '#0e1220'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(48, 112); x.lineTo(64, 140); x.lineTo(80, 112); x.fill();
  x.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 64, 68);
  if (sub) { x.font = '900 22px Nunito, Arial'; x.fillStyle = '#0e1220'; x.fillText(sub, 64, 150); }
  return new THREE.CanvasTexture(c); }
function sprite(tex, s) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, depthTest:true, transparent:true })); sp.scale.set(s, s * 1.25, 1); return sp; }

/* ---------- avvio ---------- */
function initRender() {
  const renderer = new THREE.WebGLRenderer({ canvas:cv, antialias:opt.gfx !== 'bassa', powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, opt.gfx === 'alta' ? 2 : opt.gfx === 'media' ? 1.5 : 1));
  renderer.shadowMap.enabled = opt.gfx !== 'bassa'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x8fd3ff); scene.fog = new THREE.Fog(0xa9bfd0, 90, 340);
  const cam = new THREE.PerspectiveCamera(58, 1, .3, 900);
  const hemi = new THREE.HemisphereLight(0xdff2ff, 0x5d7a3a, .75); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 1); sun.castShadow = renderer.shadowMap.enabled;
  const ss = opt.gfx === 'alta' ? 2048 : 1024; sun.shadow.mapSize.set(ss, ss); const sc = sun.shadow.camera; sc.left = -55; sc.right = 55; sc.top = 55; sc.bottom = -55; sc.near = 1; sc.far = 260; sun.shadow.bias = -.0006;
  scene.add(sun, sun.target);
  const skyU = { top:{ value:new THREE.Color(0x4aa8ff) }, bot:{ value:new THREE.Color(0xd8f0ff) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 24, 12), new THREE.ShaderMaterial({ uniforms:skyU, side:THREE.BackSide, depthWrite:false, fog:false,
    vertexShader:'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:'uniform vec3 top; uniform vec3 bot; varying float h; void main(){ gl_FragColor = vec4(mix(bot, top, pow(clamp(h, 0.0, 1.0), 0.55)), 1.0); }' }));
  sky.renderOrder = -1; scene.add(sky);
  R = { renderer, scene, cam, hemi, sun, sky, skyU, live:new Set(), pool:{}, lotS:{}, icons:[], cars:new Set() };
  GEO.box = new THREE.BoxGeometry(1, 1, 1); GEO.cyl = new THREE.CylinderGeometry(.5, .5, 1, 12); GEO.wheel = new THREE.CylinderGeometry(.5, .5, 1, 14); GEO.wheel.rotateZ(Math.PI / 2);
  GEO.sph = new THREE.IcosahedronGeometry(.5, 1); GEO.ring = new THREE.RingGeometry(.8, 1.1, 32); GEO.ring.rotateX(-Math.PI / 2); GEO.disc = new THREE.CircleGeometry(1, 24); GEO.disc.rotateX(-Math.PI / 2);
  GEO.cone = new THREE.ConeGeometry(.5, 1, 4);
  buildWorld();
  addEventListener('resize', resize); resize();
}
function resize() { if (!R) return; const w = cv.clientWidth, h = cv.clientHeight; R.renderer.setSize(w, h, false); R.cam.aspect = w / h; R.cam.updateProjectionMatrix(); }

/* ---------- il mondo fisso ---------- */
function buildWorld() {
  const sc = R.scene, vc = new THREE.MeshLambertMaterial({ vertexColors:true });
  const G = MB(), B = MB(), WIN = MB();
  /* terreno, fiume, argine */
  flat(G, -900, -172, 900, 900, 0, 0x6f9e55);
  flat(G, -900, -176, 900, -172, -.05, 0x6d6a62);
  for (const f of W.fields) { if (f.t !== 'campo') { flat(G, f.x0, f.z0, f.x1, f.z1, f.t === 'terra' ? .03 : .02, f.c); continue; } let z = f.z0, k = 0; while (z < f.z1) { const z2 = Math.min(z + 6, f.z1); flat(G, f.x0, z, f.x1, z2, .02, shade(f.c, k++ % 2 ? .93 : 1)); z = z2; } }
  flat(G, 145, -160, 300, 150, .015, 0x85837b); flat(G, 214, -3, 286, 30, .025, 0xa5a39a);
  for (const L of W.loops) flat(G, L.x0 + 4.5, L.z0 + 4.5, L.x1 - 4.5, L.z1 - 4.5, .05, L.city ? 0xbdbab3 : 0xb9b5ab);
  const P = W.piazza; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) flat(G, P.x0 + 4.5 + i * 6.375, P.z0 + 4.5 + j * 6.375, P.x0 + 4.5 + (i + 1) * 6.375, P.z0 + 4.5 + (j + 1) * 6.375, .06, (i + j) % 2 ? 0xaaa59a : 0x9d978b);
  for (const r of W.roads) { flat(G, r.x0, r.z0, r.x1, r.z1, .08, r.w >= 11 ? 0x5b5f66 : 0x63666c);
    const hz = r.x1 - r.x0 > r.z1 - r.z0, len = hz ? r.x1 - r.x0 : r.z1 - r.z0;
    for (let s = 6; s < len - 6; s += 6) { if (hz) { const zc = (r.z0 + r.z1) / 2; flat(G, r.x0 + s, zc - .12, r.x0 + s + 3, zc + .12, .09, 0xf3f0e6); } else { const xc = (r.x0 + r.x1) / 2; flat(G, xc - .12, r.z0 + s, xc + .12, r.z0 + s + 3, .09, 0xf3f0e6); } }
    /* doppia linea gialla sul bordo: divieto di sosta all'inglese */
    if (r.w >= 9) { const m = r.w + 1; if (len > 2 * m + 4) { if (hz) { for (const e of [r.z0 + .5, r.z1 - .7]) { flat(G, r.x0 + m, e, r.x1 - m, e + .1, .09, 0xd9b530); flat(G, r.x0 + m, e + .2, r.x1 - m, e + .3, .09, 0xd9b530); } } else { for (const e of [r.x0 + .5, r.x1 - .7]) { flat(G, e, r.z0 + m, e + .1, r.z1 - m, .09, 0xd9b530); flat(G, e + .2, r.z0 + m, e + .3, r.z1 - m, .09, 0xd9b530); } } } } }
  const g = meshOf(G, vc); g.receiveShadow = true; sc.add(g);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1800, 700), new THREE.MeshLambertMaterial({ color:0x4f6f78 })); water.rotation.x = -Math.PI / 2; water.position.set(0, -.25, -176 - 350); sc.add(water); R.water = water;
  /* l'Embankment: muro di pietra lungo il fiume con la balaustra */
  flat(B, -900, -169, 900, -160, .5, 0x9a968c); box(B, -900, -1, -172.4, 900, .5, -169, 0x8a857a); box(B, -900, .5, -169.3, 900, 1.5, -168.9, 0x7a766c);
  buildSkyline(B);

  /* edifici */
  for (const b of W.blds) if (!b.tree) buildBld(B, WIN, b);
  for (const pr of W.props) buildProp(B, pr);
  for (const t of W.tables) { box(B, t.x - .05, 0, t.z - .05, t.x + .05, .75, t.z + .05, 0x777777); box(B, t.x - .45, .72, t.z - .45, t.x + .45, .78, t.z + .45, 0xffffff); box(B, t.x - .05, .75, t.z - .05, t.x + .05, 2.3, t.z + .05, 0xdddddd); gable(B, t.x - 1.2, t.x + 1.2, t.z - 1.2, t.z + 1.2, 2.1, .5, 0x2e8b57, true); }
  const bm = meshOf(B, vc); bm.castShadow = true; bm.receiveShadow = true; sc.add(bm);
  R.winMat = new THREE.MeshLambertMaterial({ vertexColors:true, emissive:0x000000 }); const wm = meshOf(WIN, R.winMat); sc.add(wm);

  /* alberi, lampioni, piante di pomodoro (istanze) */
  const trunks = W.trees.length, tm = new THREE.InstancedMesh(GEO.cyl, mat(0x8a5a32), trunks), crR = new THREE.InstancedMesh(GEO.sph, mat(0x4caf50, { flatShading:true }), trunks), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sx = new THREE.Vector3();
  W.trees.forEach((t, i) => { const tall = t.t === 'pioppo';
    M4.compose(V.set(t.x, 1.2 * t.s, t.z), Q.identity(), Sx.set(.35 * t.s, 2.4 * t.s, .35 * t.s)); tm.setMatrixAt(i, M4);
    M4.compose(V.set(t.x, (tall ? 5.5 : 3.6) * t.s, t.z), Q.identity(), Sx.set((tall ? 2.6 : 4.4) * t.s, (tall ? 8.5 : 3.8) * t.s, (tall ? 2.6 : 4.4) * t.s)); crR.setMatrixAt(i, M4);
    crR.setColorAt(i, _c.setHex(tall ? 0x3d7f45 : 0x4f9348)); });
  tm.castShadow = crR.castShadow = true; sc.add(tm, crR);
  W.trees.forEach(t => W.blds.push({ x:t.x, z:t.z, w:.8, d:.8, h:3, tree:1 }));
  const lp = new THREE.InstancedMesh(GEO.cyl, mat(0x30343c), W.lamps.length), lh = new THREE.InstancedMesh(GEO.sph, new THREE.MeshLambertMaterial({ color:0xfff3c4, emissive:0x000000 }), W.lamps.length), pools = new THREE.InstancedMesh(GEO.disc, new THREE.MeshBasicMaterial({ color:0xffc66a, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false }), W.lamps.length);
  W.lamps.forEach((l, i) => { M4.compose(V.set(l.x, 2.6, l.z), Q.identity(), Sx.set(.14, 5.2, .14)); lp.setMatrixAt(i, M4); M4.compose(V.set(l.x, 5.3, l.z), Q.identity(), Sx.set(.55, .4, .55)); lh.setMatrixAt(i, M4); M4.compose(V.set(l.x, .12, l.z), Q.identity(), Sx.set(4.5, 1, 4.5)); pools.setMatrixAt(i, M4); });
  sc.add(lp, lh, pools); R.lampHead = lh; R.pools = pools;
  const pl = new THREE.InstancedMesh(GEO.sph, mat(0x3f8f3a, { flatShading:true }), W.plants.length); W.plants.forEach((p, i) => { M4.compose(V.set(p.x, .45, p.z), Q.identity(), Sx.set(1.2, .9, 1.2)); pl.setMatrixAt(i, M4); }); sc.add(pl);
  const tomatoes = new THREE.InstancedMesh(GEO.sph, mat(0x7a4a8a), W.plants.length * 2); W.plants.forEach((p, i) => { for (let k = 0; k < 2; k++) { M4.compose(V.set(p.x + (k ? .35 : -.3), .6 + k * .15, p.z + (k ? -.2 : .3)), Q.identity(), Sx.set(.22, .22, .22)); tomatoes.setMatrixAt(i * 2 + k, M4); } }); sc.add(tomatoes);

  /* icone sospese sui posti importanti */
  const IC = { casa:['🏠', 'CASA'], bar:['🍺', 'PUB'], tano:['🕶️', ''], banca:['🏦', 'BANCA'], posta:['📦', 'POST'], vestiti:['👕', 'FASHION'], caserma:['🚓', ''], fabbrica:['🏭', 'LAVORO'], conc:['🚗', 'AUTO'], sfascia:['🔩', 'SCRAPYARD'], caporale:['🥬', 'ORTI'], cantiere:['🧱', 'CANTIERE'], pesca:['🎣', 'PESCA'], pescheria:['🐟', 'PESCE'], taxi:['🚕', 'TAXI'], gratta:['🎟️', ''] };
  for (const p of W.pois) { if (!IC[p.k]) continue; if (p.k === 'tano') continue; const s = sprite(bubbleTex(IC[p.k][0], IC[p.k][1]), 1.7); s.position.set(p.x, 4.6, p.z); sc.add(s); R.icons.push(s); }
  for (const l of W.lots) { const s = new THREE.Group(); s.position.set(l.x, 0, l.z); sc.add(s); R.lotS[l.id] = s; }
  updLots();
  /* segnaposto della destinazione */
  const mk = new THREE.Group(), ring = new THREE.Mesh(GEO.ring, new THREE.MeshBasicMaterial({ color:0xffc53d, transparent:true, opacity:.9, depthWrite:false })), arr = new THREE.Mesh(GEO.cone, new THREE.MeshBasicMaterial({ color:0xffc53d }));
  ring.scale.setScalar(1.3); ring.position.y = .15; arr.rotation.x = Math.PI; arr.scale.set(.9, 1.2, .9); arr.position.y = 3.2; mk.add(ring, arr); mk.visible = false; sc.add(mk); R.mk = mk; R.mkRing = ring; R.mkArr = arr;
  buildInteriors(vc);
  buildGrid();
  const mk2 = mk.clone(); mk2.children.forEach(c => { c.material = c.material.clone(); c.material.color.setHex(0x4fb3ff); }); mk2.visible = false; sc.add(mk2); R.wp = mk2;
}

/* le stanze interne: pavimento a piastrelle, pareti (quella verso la telecamera è bassa), mobili */
function buildInteriors(vc) {
  const M = MB();
  for (const k in W.ints) { const I = W.ints[k], T = I.T, ox = I.ox, oz = I.oz, hw = T.w / 2, hd = T.d / 2;
    for (let x = -hw; x < hw; x += 1.5) for (let z = -hd; z < hd; z += 1.5) flat(M, ox + x, oz + z, ox + Math.min(x + 1.5, hw), oz + Math.min(z + 1.5, hd), .02, ((x + z) / 1.5 & 1) ? T.fl : shade(T.fl, .9));
    flat(M, ox - hw - 6, oz - hd - 6, ox + hw + 6, oz + hd + 8, -.02, 0x1a1420);
    box(M, ox - hw - .15, 0, oz - hd - .15, ox + hw + .15, 3, oz - hd + .15, T.wl);
    box(M, ox - hw - .15, 0, oz - hd, ox - hw + .15, 3, oz + hd, shade(T.wl, .92));
    box(M, ox + hw - .15, 0, oz - hd, ox + hw + .15, 3, oz + hd, shade(T.wl, .92));
    box(M, ox - hw - .15, 0, oz + hd - .15, ox - 1, 1, oz + hd + .15, shade(T.wl, .85)); box(M, ox + 1, 0, oz + hd - .15, ox + hw + .15, 1, oz + hd + .15, shade(T.wl, .85));
    box(M, ox - hw - .15, 2.95, oz - hd - .15, ox + hw + .15, 3.1, oz - hd + .2, 0xffffff);
    for (let x = -hw + 2; x < hw - 1; x += 3.5) { box(M, ox + x - .7, 1.2, oz - hd + .14, ox + x + .7, 2.4, oz - hd + .2, 0x9fd0ef); }
    flat(M, ox - 1, oz + hd - 1.4, ox + 1, oz + hd + .4, .04, 0x8a3d22);
    for (const o of T.it) { const [x, z, w, d, h, c, , y0] = o, y = y0 || 0; box(M, ox + x - w / 2, y, oz + z - d / 2, ox + x + w / 2, y + h, oz + z + d / 2, c); }
    for (const t of T.tb || []) { const x = ox + t[0], z = oz + t[1]; box(M, x - .5, .7, z - .5, x + .5, .78, z + .5, 0xffffff); box(M, x - .07, 0, z - .07, x + .07, .72, z + .07, 0x777777); box(M, x - 1.05, 0, z - .25, x - .55, .45, z + .25, 0xc0563a); box(M, x + .55, 0, z - .25, x + 1.05, .45, z + .25, 0xc0563a); }
    const s = sprite(signTex(T.n.toUpperCase(), 0x2b3550, '#fff', 256, 48), 1); s.scale.set(5, .95, 1); s.position.set(ox, 3.6, oz - hd); R.scene.add(s);
  }
  const m = meshOf(M, vc); m.castShadow = true; m.receiveShadow = true; R.scene.add(m);
}
/* un edificio della Bassa: muri, tetto, finestre con persiane, porta, tenda e insegna */
function buildBld(B, WIN, b) {
  const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, h = b.h;
  box(B, x0, 0, z0, x1, h, z1, b.col, true);
  box(B, x0 - .05, 0, z0 - .05, x1 + .05, .5, z1 + .05, shade(b.col, .75), true);
  if (b.roof === 'tile') { const ax = b.w >= b.d, rh = Math.min(b.w, b.d) * .32; gable(B, x0 - .45, x1 + .45, z0 - .45, z1 + .45, h, rh, b.rc, ax);
    /* comignoli di mattoni con i vasi di terracotta */
    for (const sg of [-1, 1]) { const cx = ax ? b.x + sg * (b.w / 2 - .9) : b.x, cz = ax ? b.z : b.z + sg * (b.d / 2 - .9); box(B, cx - .45, h, cz - .35, cx + .45, h + rh + 1.1, cz + .35, 0x7e3b2c); box(B, cx - .5, h + rh + 1.1, cz - .4, cx + .5, h + rh + 1.25, cz + .4, 0x9a968c); box(B, cx - .2, h + rh + 1.25, cz - .12, cx + .05, h + rh + 1.6, cz + .12, 0xb5532f); } }
  else if (b.roof === 'tent') { gable(B, x0 - .3, x1 + .3, z0 - .3, z1 + .3, h, 1, b.rc, true); }
  else if (b.roof === 'shed') { box(B, x0 - .3, h, z0 - .3, x1 + .3, h + .5, z1 + .3, b.rc, true); for (let x = x0 + 4; x < x1 - 2; x += 8) box(B, x, h + .5, z0 + 2, x + 3, h + 1.6, z1 - 2, shade(b.rc, 1.15)); }
  else { box(B, x0 - .1, h, z0 - .1, x1 + .1, h + .7, z1 + .1, shade(b.col, .85), true); box(B, x0 + .4, h + .05, z0 + .4, x1 - .4, h + .3, z1 - .4, 0x8d8f94); if (b.city && b.w > 8) box(B, b.x - 1.5, h, b.z - 1.5, b.x + 1.5, h + 2, b.z + 1.5, 0x9da3ab); }
  if (b.kind === 'campanile') { box(B, x0 - .2, h - 3.2, z0 - .2, x1 + .2, h - 3, z1 + .2, 0xd9c7a5); for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) box(WIN, b.x + dx * (b.w / 2 + .02) - (dz ? .7 : .03), h - 2.6, b.z + dz * (b.d / 2 + .02) - (dx ? .7 : .03), b.x + dx * (b.w / 2 + .02) + (dz ? .7 : .03), h - .6, b.z + dz * (b.d / 2 + .02) + (dx ? .7 : .03), 0x2a2f3a); const yt = h; B.p.length; gable(B, x0 - .2, x1 + .2, z0 - .2, z1 + .2, yt, 3.5, b.rc, true); return; }
  if (!b.win || b.kind === 'stand') return;
  const fl = b.kind === 'chiesa' ? 1 : Math.max(1, Math.floor(h / 3)), ws = b.city ? 2.6 : 3.1, gr = b.kind !== 'casa' && b.kind !== 'nonno';
  const sides = [['n', x0, x1, z0], ['s', x0, x1, z1], ['w', z0, z1, x0], ['e', z0, z1, x1]];
  for (const [f, a0, a1, c] of sides) {
    const len = a1 - a0, n = Math.max(1, Math.floor(len / ws)), sp = len / n, out = f === 'n' || f === 'w' ? -1 : 1;
    for (let k = 0; k < fl; k++) for (let i = 0; i < n; i++) {
      if (k === 0 && f === b.face && (gr || Math.abs(a0 + sp * (i + .5) - (f === 'n' || f === 's' ? b.x : b.z)) < sp * .6)) continue;
      const u = a0 + sp * (i + .5), y0 = k * 3 + (b.kind === 'chiesa' ? 4 : 1.1), y1 = y0 + (b.kind === 'chiesa' ? 5 : 1.4), hw = b.kind === 'chiesa' ? .8 : b.city ? .75 : .5;
      if (f === 'n' || f === 's') { box(WIN, u - hw, y0, c + out * .02 - .03, u + hw, y1, c + out * .02 + .03, 0x2f3b52); if (!b.city && b.kind !== 'chiesa' && b.kind !== 'fabbrica') { box(B, u - hw - .12, y0 - .12, c + out * .01 - .02, u + hw + .12, y1 + .12, c + out * .01 + .02, 0xeeeae0); box(B, u - hw - .2, y1 + .12, c + out * .02 - .03, u + hw + .2, y1 + .32, c + out * .02 + .03, 0xd9d2c3); box(B, u - hw, (y0 + y1) / 2 - .04, c + out * .06 - .01, u + hw, (y0 + y1) / 2 + .04, c + out * .06 + .01, 0xeeeae0); } }
      else { box(WIN, c + out * .02 - .03, y0, u - hw, c + out * .02 + .03, y1, u + hw, 0x2f3b52); if (!b.city && b.kind !== 'chiesa' && b.kind !== 'fabbrica') { box(B, c + out * .01 - .02, y0 - .12, u - hw - .12, c + out * .01 + .02, y1 + .12, u + hw + .12, 0xeeeae0); box(B, c + out * .02 - .03, y1 + .12, u - hw - .2, c + out * .02 + .03, y1 + .32, u + hw + .2, 0xd9d2c3); box(B, c + out * .06 - .01, (y0 + y1) / 2 - .04, u - hw, c + out * .06 + .01, (y0 + y1) / 2 + .04, u + hw, 0xeeeae0); } }
    }
  }
  /* porta, vetrina, tenda, insegna sul lato strada */
  const f = b.face, out = f === 'n' || f === 'w' ? -1 : 1, along = f === 'n' || f === 's';
  const cx = along ? b.x : b.z, cf = f === 'n' ? z0 : f === 's' ? z1 : f === 'w' ? x0 : x1, dw = b.kind === 'fabbrica' ? 4 : 0.7;
  const pt = (u0, y0, u1, y1, d0, d1, col, M) => along ? box(M || B, u0, y0, cf + out * d0, u1, y1, cf + out * d1, col) : box(M || B, cf + out * d0, y0, u0, cf + out * d1, y1, u1, col);
  const sw = (a, b2) => out > 0 ? [a, b2] : [-b2, -a];
  const [d0, d1] = sw(.0, .08);
  pt(cx - dw, 0, cx + dw, b.kind === 'fabbrica' ? 5 : 2.3, d0, d1, b.kind === 'fabbrica' ? 0x6a737e : 0x6b4428);
  if (gr && b.kind !== 'fabbrica' && b.kind !== 'chiesa' && b.kind !== 'capannone' && b.kind !== 'caruso') {
    pt(cx - Math.min(along ? b.w : b.d, 10) / 2 + .4, .6, cx - dw - .3, 2.4, d0, d1, 0x9fd0e8, WIN); pt(cx + dw + .3, .6, cx + Math.min(along ? b.w : b.d, 10) / 2 - .4, 2.4, d0, d1, 0x9fd0e8, WIN);
    if (b.awn >= 0) { const [a0, a1] = sw(.1, 1.6); const ww = Math.min(along ? b.w : b.d, 10) / 2; if (along) gable(B, cx - ww, cx + ww, cf + out * a0 + (out < 0 ? -1.5 : 0), cf + out * a0 + (out < 0 ? 0 : 1.5), 2.7, .45, b.awn, true); else gable(B, cf + out * a0 + (out < 0 ? -1.5 : 0), cf + out * a0 + (out < 0 ? 0 : 1.5), cx - ww, cx + ww, 2.7, .45, b.awn, false); }
  }
  if (b.sign) { const t = signTex(b.sign, b.awn >= 0 ? b.awn : 0x2b3550, '#fff'), pl = new THREE.Mesh(new THREE.PlaneGeometry(Math.min((along ? b.w : b.d) * .8, 7), 1.1), new THREE.MeshBasicMaterial({ map:t }));
    const y = b.kind === 'fabbrica' ? 9 : 3.6; if (along) { pl.position.set(cx, y, cf + out * .12); if (out < 0) pl.rotation.y = Math.PI; } else { pl.position.set(cf + out * .12, y, cx); pl.rotation.y = out > 0 ? Math.PI / 2 : -Math.PI / 2; } R.scene.add(pl); }
}
/* l'altra riva del Tamigi: palazzi, campanili, una cupola e un ponte a torri (solo paesaggio, non ci si va) */
function buildSkyline(B) {
  const zN = -330, cols = [0x8a7f70, 0x9a8f7e, 0x7e6a5c, 0xa89e8c, 0x6e5a4c, 0xb0a892];
  flat(B, -900, zN - 60, 900, zN + 18, .2, 0x7a766c); box(B, -900, -1, zN + 16, 900, .6, zN + 18, 0x8a857a);
  for (let x = -640; x < 640; x += 14 + srnd() * 10) { const w = 10 + srnd() * 12, h = 8 + srnd() * 18 + (Math.abs(x) < 200 ? srnd() * 14 : 0), d = 14 + srnd() * 10, z = zN - 4 - srnd() * 30; box(B, x, 0, z - d, x + w, h, z, spick(cols)); }
  /* la cupola */
  const cx = -140, cz = zN - 30; box(B, cx - 14, 0, cz - 14, cx + 14, 20, cz + 14, 0xc9c1ac); box(B, cx - 8, 20, cz - 8, cx + 8, 28, cz + 8, 0xc1b9a3);
  for (let i = 0; i < 6; i++) { const r = 8 * Math.cos(i / 6 * Math.PI / 2), y = 28 + 9 * Math.sin(i / 6 * Math.PI / 2); box(B, cx - r, y, cz - r, cx + r, y + 1.6, cz + r, 0x8a9aa0); }
  box(B, cx - 1, 37, cz - 1, cx + 1, 42, cz + 1, 0xd8c070);
  /* torre dell'orologio */
  const tx = -420, tz = zN - 20; box(B, tx - 5, 0, tz - 5, tx + 5, 48, tz + 5, 0xc9b98c); box(B, tx - 5.6, 38, tz - 5.6, tx + 5.6, 45, tz + 5.6, 0xbfae80); gable(B, tx - 5, tx + 5, tz - 5, tz + 5, 48, 10, 0x4a5a4a, true);
  for (const dz of [-1, 1]) box(B, tx - 3, 39.5, tz + dz * 5.62 - .05, tx + 3, 43.5, tz + dz * 5.62 + .05, 0xf2ecd8);
  /* il ponte con due torri, in fondo alla strada dei docks */
  const bx = 120, z0 = -172, z1 = zN + 16, tA = -225, tB = -280, dc = 0x6f7a86;
  box(B, bx - 7, 6, z1, bx + 7, 7.2, z0, dc); box(B, bx - 7.2, 7.2, z1, bx - 6.8, 8.4, z0, 0x3e5a7a); box(B, bx + 6.8, 7.2, z1, bx + 7.2, 8.4, z0, 0x3e5a7a);
  for (const tz2 of [tA, tB]) { box(B, bx - 9, -1, tz2 - 6, bx + 9, 7, tz2 + 6, 0x9a968c); for (const sx of [-1, 1]) { box(B, bx + sx * 6 - 2.5, 7, tz2 - 4, bx + sx * 6 + 2.5, 40, tz2 + 4, 0xc2b8a0); gable(B, bx + sx * 6 - 2.8, bx + sx * 6 + 2.8, tz2 - 4.3, tz2 + 4.3, 40, 5, 0x4a5a6a, false); } box(B, bx - 4, 33, tz2 - 1.5, bx + 4, 36, tz2 + 1.5, 0x3e5a7a); }
  box(B, bx - 7, 33, tB + 1.5, bx - 5, 35, tA - 1.5, 0x3e5a7a); box(B, bx + 5, 33, tB + 1.5, bx + 7, 35, tA - 1.5, 0x3e5a7a);
}
function buildProp(B, p) {
  if (p.t === 'fontana') { const st = mat(0xe3d6bd), wa = new THREE.MeshLambertMaterial({ color:0x5fb4e8, emissive:0x0a2a40 });
    const add = (geo, m, sx, sy, sz, y) => { const o = new THREE.Mesh(geo, m); o.scale.set(sx, sy, sz); o.position.set(p.x, y, p.z); o.castShadow = o.receiveShadow = true; R.scene.add(o); };
    add(GEO.cyl, st, 5.6, .8, 5.6, .4); add(GEO.cyl, wa, 5, .1, 5, .78); add(GEO.cyl, st, .6, 2.4, .6, 1.2); add(GEO.cyl, st, 2, .25, 2, 2.4); add(GEO.cyl, wa, 1.7, .08, 1.7, 2.55); add(GEO.sph, st, .5, .7, .5, 2.9);
    W.blds.push({ x:p.x, z:p.z, w:5, d:5, h:1, tree:1 }); }
  else if (p.t === 'pallet') { box(B, p.x - .7, 0, p.z - .6, p.x + .7, .2, p.z + .6, 0xb88a5a); box(B, p.x - .6, .2, p.z - .5, p.x + .6, 1.1, p.z + .5, 0xc9a26b); box(B, p.x - .55, 1.1, p.z - .45, p.x + .1, 1.6, p.z + .1, 0xe0503a); }
  else if (p.t === 'mattoni') { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(B, p.x - 1.6 + i * 1.1, 0, p.z - 1 + j * 1.1, p.x - .6 + i * 1.1, .7 + (i + j) % 2 * .35, p.z - .1 + j * 1.1, 0xc0563a); box(B, p.x + 2, 0, p.z - .6, p.x + 3.2, .6, p.z + .6, 0xb9b2a5); W.blds.push({ x:p.x, z:p.z, w:3.4, d:2.2, h:1, tree:1 }); }
  else if (p.t === 'impalcatura') { for (let x = 51.5; x <= 68.5; x += 4.25) box(B, x - .06, 0, p.z - .06, x + .06, 9.5, p.z + .06, 0xd9d4c4); for (let y = 2.5; y < 10; y += 3) box(B, 51.4, y, p.z - .5, 68.6, y + .12, p.z + .5, 0xc9a26b); }
  else if (p.t === 'pontile') { box(B, p.x - 1.4, .25, p.z - 7, p.x + 1.4, .45, p.z + 2, 0x9b6b3c); for (const [dx, dz] of [[-1.3, -6.8], [1.3, -6.8], [-1.3, -3], [1.3, -3]]) box(B, p.x + dx - .12, -1, p.z + dz - .12, p.x + dx + .12, .9, p.z + dz + .12, 0x6b4428); box(B, p.x + .5, .45, p.z - 6.2, p.x + 1.1, .8, p.z - 5.6, 0x3a6ea5); }
  else if (p.t === 'cabina') { /* cabina telefonica rossa */
    box(B, p.x - .55, 0, p.z - .55, p.x + .55, .15, p.z + .55, 0xb01a1f); box(B, p.x - .5, .15, p.z - .5, p.x + .5, 2.35, p.z + .5, 0xc41e24); box(B, p.x - .55, 2.35, p.z - .55, p.x + .55, 2.6, p.z + .55, 0xb01a1f); gable(B, p.x - .5, p.x + .5, p.z - .5, p.z + .5, 2.6, .2, 0xc41e24, true);
    for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) box(B, p.x + dx * .51 - (dz ? .36 : .02), .9, p.z + dz * .51 - (dx ? .36 : .02), p.x + dx * .51 + (dz ? .36 : .02), 2.05, p.z + dz * .51 + (dx ? .36 : .02), 0x9fb8c4);
    box(B, p.x - .4, 2.2, p.z - .52, p.x + .4, 2.33, p.z + .52, 0xf2f2f2); W.blds.push({ x:p.x, z:p.z, w:1.1, d:1.1, h:2.6, tree:1 }); }
  else if (p.t === 'buca') { /* buca delle lettere a colonna */
    box(B, p.x - .28, 0, p.z - .28, p.x + .28, 1.3, p.z + .28, 0xc41e24); box(B, p.x - .32, 1.3, p.z - .32, p.x + .32, 1.45, p.z + .32, 0xb01a1f); box(B, p.x - .18, 1.05, p.z - .3, p.x + .18, 1.1, p.z + .3, 0x1a1a1a); W.blds.push({ x:p.x, z:p.z, w:.6, d:.6, h:1.4, tree:1 }); }
  else if (p.t === 'bus') { /* fermata del bus */
    box(B, p.x - .06, 0, p.z - .06, p.x + .06, 2.8, p.z + .06, 0x30343c); box(B, p.x - .4, 2.5, p.z - .05, p.x + .4, 3.1, p.z + .05, 0xc41e24); box(B, p.x - .3, 2.62, p.z - .07, p.x + .3, 2.98, p.z + .07, 0xf2f2f2); }
  else if (p.t === 'gru') { /* gru del porto */
    const y = 16, c = 0x9a5a2a;
    for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) box(B, p.x + dx - .25, 0, p.z + dz - .25, p.x + dx + .25, 8, p.z + dz + .25, c);
    box(B, p.x - 2.3, 8, p.z - 2.3, p.x + 2.3, 11, p.z + 2.3, 0x7a4420); box(B, p.x - 1, 11, p.z - 1, p.x + 1, y, p.z + 1, c);
    box(B, p.x - .4, y - .5, p.z - 16, p.x + .4, y + .3, p.z + 6, c); box(B, p.x - 1.4, 11.5, p.z + 1, p.x + 1.4, 14, p.z + 4, 0x3f444c);
    box(B, p.x - .04, 7, p.z - 14.5, p.x + .04, y - .5, p.z - 14.4, 0x222222); box(B, p.x - .3, 6.6, p.z - 14.8, p.x + .3, 7, p.z - 14.1, 0xf0c000);
    W.blds.push({ x:p.x, z:p.z, w:5, d:5, h:8, tree:1 }); }
  else if (p.t === 'cassa') { /* casse e container sulla banchina */
    const c = spick([0x3a5f8a, 0x8a3a2a, 0x4a7a3a, 0xb07a2a]); box(B, p.x - 3, 0, p.z - 1.2, p.x + 3, 2.5, p.z + 1.2, c); box(B, p.x - 2.9, 2.5, p.z - 1.1, p.x + 2.9, 2.6, p.z + 1.1, shade(c, .8)); W.blds.push({ x:p.x, z:p.z, w:6, d:2.4, h:2.6, tree:1 }); }
  else if (p.t === 'taxi') { box(B, p.x - .08, 0, p.z - .08, p.x + .08, 3, p.z + .08, 0x30343c); box(B, p.x - .9, 2.4, p.z - .1, p.x + .9, 3.1, p.z + .1, 0x18191c); box(B, p.x - .8, 2.5, p.z - .12, p.x + .8, 3, p.z + .12, 0xf0c000); }
  else if (p.t === 'rottame') { const c = spick([0x8a6a52, 0x6f7a86, 0x9a5a3a, 0x7a7a6a]); box(B, p.x - 1.9, 0, p.z - .9, p.x + 1.9, .9, p.z + .9, c); box(B, p.x - 1, .9, p.z - .8, p.x + .8, 1.5, p.z + .8, shade(c, .8)); W.blds.push({ x:p.x, z:p.z, w:3.8, d:1.8, h:1.5, tree:1 }); }
}
/* insegne dei lotti: VENDESI oppure il nome della tua attività */
function updLots() { if (!R) return; for (const l of W.lots) { const g = R.lotS[l.id]; while (g.children.length) g.remove(g.children[0]); const own = S && S.biz[l.id], d = BIZ[own ? own.k : l.biz];
  const s = sprite(bubbleTex(d.e, own ? (own.closed > 0 ? 'CHIUSO' : 'TUO') : eur(d.p).replace('£ ', '£'), own ? '#7af0a3' : '#ffd27a'), 1.8); s.position.y = 4.8; g.add(s);
  if (!own) { const t = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .8), new THREE.MeshBasicMaterial({ map:signTex('VENDESI', 0xd23a3a, '#fff', 192, 64), side:THREE.DoubleSide })); t.position.y = 2; const p = new THREE.Mesh(GEO.box, mat(0x8a5a32)); p.scale.set(.1, 2, .1); p.position.y = 1; g.add(t, p); } } }

/* ---------- personaggi (Quaternius, CC0) ---------- */
const MODELS = {}, MDEF = { lis:'Characters_Lis_SingleWeapon', matt:'Characters_Matt_SingleWeapon', sam:'Characters_Sam', shaun:'Characters_Shaun' };
const HIDE = ['Axe', 'Guitar', 'Knife', 'Pistol', 'Rifle', 'Shotgun', 'SMG', 'Spear', 'WoodenBat_Barbed', 'WoodenBat_Saw'];
let modelsReady = false;
function loadModels(cb) { if (!THREE.GLTFLoader || !THREE.SkeletonUtils) { cb(); return; } const L = new THREE.GLTFLoader(), keys = Object.keys(MDEF); let left = keys.length;
  const done = () => { left--; $('tLoad').textContent = left > 0 ? 'Carico i personaggi… ' + Math.round((1 - left / keys.length) * 100) + '%' : ''; if (left === 0) { modelsReady = !!MODELS.lis; cb(); } };
  for (const k of keys) L.load('assets/' + MDEF[k] + '.json', g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } }); const b = new THREE.Box3().setFromObject(g.scene); g.h = b.max.y - b.min.y; MODELS[k] = g; done(); }, undefined, done); }
function tintRig(inner, tint) { if (tint == null) return; const tc = new THREE.Color(tint); inner.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.lerp(tc, .55); } }); }
function mkChar(key, tint, fit) {
  if (UBC.Male && UBC.Female) { let h = 7; for (const c of key + '|' + tint) h = (h * 31 + c.charCodeAt(0)) >>> 0; return mkPerson(key, tint, h, fit); }
  const m = modelsReady && MODELS[key];
  if (!m) { const g = new THREE.Group(), body = new THREE.Mesh(GEO.cyl, mat(tint || 0x4fb3ff)); body.scale.set(.6, 1.1, .5); body.position.y = .8; const head = new THREE.Mesh(GEO.sph, mat(0xffd9b0)); head.scale.setScalar(.5); head.position.y = 1.6; g.add(body, head); g.userData = { blob:1 }; return g; }
  const inner = THREE.SkeletonUtils.clone(m.scene), g = new THREE.Group(); inner.scale.setScalar(1.75 / m.h); g.add(inner);
  inner.traverse(o => { if (o.isMesh && HIDE.includes(o.name)) o.visible = false; });
  tintRig(inner, tint);
  const mixer = new THREE.AnimationMixer(inner), acts = {}; for (const c of m.animations) acts[c.name] = mixer.clipAction(c);
  g.userData = { mixer, acts, cur:null }; return g;
}
function anim(g, name, once, speed) { const u = g.userData; if (!u.acts) return; const a = u.acts[name]; if (!a) return; a.timeScale = speed || 1; if (u.cur === name) return; if (u.cur && u.acts[u.cur]) u.acts[u.cur].fadeOut(.25); a.reset(); a.fadeIn(.25); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = !!once; a.play(); u.cur = name; }
function rigOf(e) { const pk = e.key + '|' + (e.tint == null ? '' : e.tint) + '|' + (e.fit || ''); if (e._g && e._g.userData.pk === pk) return e._g; if (e._g) dropRig(e);
  let g = (R.pool[pk] || []).pop(); if (!g) { g = mkChar(e.key, e.tint, e.fit); g.userData.pk = pk; } else if (g.userData.mixer) { g.userData.mixer.stopAllAction(); g.userData.cur = null; }
  g.visible = true; R.scene.add(g); e._g = g; R.live.add(e); return g; }
function dropRig(e) { const g = e._g; if (!g) return; R.scene.remove(g); (R.pool[g.userData.pk] || (R.pool[g.userData.pk] = [])).push(g); e._g = null; R.live.delete(e); }
/* animazione di un personaggio in base a quello che sta facendo */
function poseChar(e, dt) { const g = rigOf(e); g.position.set(e.x, e.y || 0, e.z); g.rotation.y = e.a;
  const u = g.userData; if (!u.acts) { g.position.y += Math.abs(Math.sin(performance.now() / 120)) * (e.spd > .5 ? .15 : 0); return; }
  gear(g, e); const G = e.gun && !e.veh ? '_Gun' : '';
  if (e.fall > 0) anim(g, 'Death', true, 1.4);
  else if (e.doing) anim(g, e.doing, e.once, 1.2);
  else if (e.hitT > 0) anim(g, 'HitReact', true, 1.3);
  else if (e.duck) anim(g, 'Duck', false, 1);
  else if (e.spd > 4.2) anim(g, 'Run' + G, false, clamp(e.spd / 6, .8, 1.5));
  else if (e.spd > .3) anim(g, 'Walk' + G, false, clamp(e.spd / 1.8, .6, 1.8));
  else anim(g, G ? 'Idle_Gun' : 'Idle');
  u.mixer.update(dt); }

/* ---------- auto vere (pacchetto CC0 di Quaternius): carrozzeria ricolorabile e lucida, ruote che girano ---------- */
const CARM = { utilitaria:'SimpleCarShort', berlina:'BasicCar', suv:'SimpleCarHigh', sportiva:'RaceCar', cc:'CopCar', gdf:'CopCar', taxi:'Taxi' };
const CPAINT = { CopCar:'251e2d' };
let CARD = null, CARMAT = null, WHMAT = null; const CARG = {};
function loadCars(cb) { fetch('assets/cars.json').then(r => r.json()).then(d => { CARD = d; CARMAT = new THREE.MeshPhongMaterial({ vertexColors:true, shininess:70, specular:0x555555 }); WHMAT = new THREE.MeshLambertMaterial({ vertexColors:true }); cb(); }).catch(() => cb()); }
function carGeo(name, col) {
  const k = name + '|' + col; if (CARG[k]) return CARG[k];
  const M = CARD[name], paint = CPAINT[name] || M.paint, out = { body:null, wheels:[] }, tc = new THREE.Color(col);
  let y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const p of M.parts) for (let i = 0; i < p.v.length; i += 3) { y0 = Math.min(y0, p.v[i + 1]); y1 = Math.max(y1, p.v[i + 1]); z0 = Math.min(z0, p.v[i + 2]); z1 = Math.max(z1, p.v[i + 2]); }
  out.minY = y0 / 1000; out.h = (y1 - y0) / 1000; out.len = (z1 - z0) / 1000; out.zc = (z0 + z1) / 2000;
  for (const p of M.parts) {
    const n = p.i.length, pos = new Float32Array(n * 3), cl = new Float32Array(n * 3), c = p.w ? p.ctr : [0, 0, 0];
    const pal = p.pal.map(h => h === paint ? tc : new THREE.Color(parseInt(h, 16)));
    for (let j = 0; j < n; j++) { const v = p.i[j] * 3, q = pal[p.t[j / 3 | 0]]; for (let a = 0; a < 3; a++) pos[j * 3 + a] = p.v[v + a] / 1000 - c[a]; cl[j * 3] = q.r; cl[j * 3 + 1] = q.g; cl[j * 3 + 2] = q.b; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.computeVertexNormals();
    if (p.w) out.wheels.push({ g, c }); else out.body = g;
  }
  return CARG[k] = out;
}

/* ---------- mezzi: auto, furgoni, Ape, scooter, bici, gazzelle ---------- */
function mkVeh(type, colOver) {
  const d = VT[type], g = new THREE.Group(), bd = new THREE.Group(), col = colOver != null ? colOver : d.col, L = d.len, body = mat(col), dark = mat(0x22252b), glass = mat(0x9fd0ef), chrome = mat(0xdfe5ee);
  g.add(bd); g.userData.tilt = bd;
  const P = (geo, m, sx, sy, sz, x, y, z) => { const o = new THREE.Mesh(geo, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; bd.add(o); return o; };
  const wheels = [];
  if (CARD && CARM[type]) {
    const G = carGeo(CARM[type], type === 'cc' ? 0xeeeeee : type === 'gdf' ? 0x5f6f36 : col), s = L / G.len, m = new THREE.Group();
    m.scale.setScalar(s); m.position.set(0, -G.minY * s, -G.zc * s); bd.add(m);
    const b = new THREE.Mesh(G.body, CARMAT); b.castShadow = true; m.add(b);
    for (const w of G.wheels) { const o = new THREE.Mesh(w.g, WHMAT); o.position.set(w.c[0], w.c[1], w.c[2]); o.castShadow = true; m.add(o); wheels.push(o); }
    if (d.pol) g.userData.bar = P(GEO.box, mat(0x2a6bff, { emissive:0x0a1a66 }), .95, .14, .32, 0, G.h * s - .02, -.05 * L);
  } else if (d.kind === 'bici' || d.kind === 'moto') {
    const r = d.kind === 'bici' ? .34 : .3;
    wheels.push(P(GEO.wheel, dark, .12, r * 2, r * 2, 0, r, L * .36), P(GEO.wheel, dark, .12, r * 2, r * 2, 0, r, -L * .36));
    if (d.kind === 'moto') { P(GEO.box, body, .5, .45, L * .75, 0, .65, -.05); P(GEO.box, dark, .4, .15, .7, 0, .95, -.25); P(GEO.box, body, .45, .6, .2, 0, .9, .62); }
    else { P(GEO.box, body, .08, .08, L * .7, 0, .7, 0); P(GEO.box, body, .08, .6, .08, 0, .55, -.2); P(GEO.box, dark, .25, .08, .35, 0, .92, -.25); P(GEO.box, chrome, .6, .05, .05, 0, 1.05, L * .3); }
  } else if (d.kind === 'epoca' || d.kind === 'camion30') {
    /* anni '30: parafanghi separati, predellino, fari tondi, ruote a raggi grandi */
    const tr = d.kind === 'camion30', Wd = tr ? 2 : 1.7, wr = tr ? .46 : .4, blk = mat(0x141414), crm = mat(0xc9c2b0);
    const cabZ = tr ? L * .2 : -L * .1, cabL = tr ? 1.5 : L * .42, hoodL = tr ? 1.5 : L * .34, hoodZ = tr ? L / 2 - .8 : L / 2 - hoodL / 2 - .25;
    P(GEO.box, body, Wd * .62, .75, hoodL, 0, wr + .55, hoodZ); P(GEO.box, crm, Wd * .58, .8, .08, 0, wr + .55, hoodZ + hoodL / 2 + .02);
    P(GEO.box, body, Wd, tr ? 1.5 : 1.25, cabL, 0, wr + (tr ? 1.05 : .9), cabZ); P(GEO.box, blk, Wd + .04, .1, cabL + .08, 0, wr + (tr ? 1.82 : 1.55), cabZ);
    P(GEO.box, glass, Wd + .02, .45, cabL * .7, 0, wr + (tr ? 1.35 : 1.15), cabZ); P(GEO.box, glass, Wd * .8, .45, .05, 0, wr + (tr ? 1.35 : 1.15), cabZ + cabL / 2 + .01);
    if (!tr) { P(GEO.box, body, Wd * .9, .6, L * .28, 0, wr + .6, -L / 2 + L * .14 + .1); wheels.push(P(GEO.wheel, blk, .22, .7, .7, 0, wr + .6, -L / 2 - .05)); }
    for (const sx of [-1, 1]) { P(GEO.box, blk, .34, .26, L * .84, sx * (Wd / 2 + .05), wr + .05, 0); P(GEO.box, blk, .4, .12, L * .62, sx * (Wd / 2 + .12), wr * .55, -.05);
      P(GEO.sph, crm, .32, .32, .22, sx * Wd * .3, wr + .95, hoodZ + hoodL / 2 + .1); }
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { wheels.push(P(GEO.wheel, blk, .2, wr * 2, wr * 2, sx * (Wd / 2 + .02), wr, sz * L * .33)); P(GEO.wheel, crm, .22, wr * .8, wr * .8, sx * (Wd / 2 + .04), wr, sz * L * .33); }
    if (tr) { P(GEO.box, mat(0x6b4a2e), Wd + .1, .16, L * .52, 0, wr + .55, -L * .22); for (const sx of [-1, 1]) P(GEO.box, mat(0x6b4a2e), .08, .5, L * .52, sx * (Wd / 2 + .05), wr + .85, -L * .22);
      g.userData.crates = [0, 1, 2].map(i => { const c = P(GEO.box, mat(0xa9773f), .85, .7, .85, (i % 2 ? .45 : -.45), wr + 1, -L * .06 - i * .8); c.visible = false; return c; }); }
    if (d.pol) { const lb = P(GEO.box, mat(0x2a6bff, { emissive:0x0a1a66 }), .3, .25, .3, 0, wr + 1.72, cabZ + .2); g.userData.bar = lb; P(GEO.box, crm, Wd * .9, .22, .05, 0, wr + 1.5, cabZ + cabL / 2 + .03); }
  } else if (d.kind === 'bus') {
    /* autobus rosso a due piani */
    const Wd = 2.5, cream = mat(0xf2e6c8);
    P(GEO.box, body, Wd, 1.9, L, 0, 1.45, 0); P(GEO.box, body, Wd, 1.75, L - .3, 0, 3.3, -.15);
    P(GEO.box, cream, Wd + .02, .18, L - .1, 0, 2.42, 0); P(GEO.box, mat(0xa8191e), Wd - .1, .12, L - .5, 0, 4.22, -.15);
    for (const y of [1.75, 3.45]) { P(GEO.box, glass, Wd + .02, .8, L - 1.6, 0, y, -.3); P(GEO.box, glass, Wd - .3, .8, .05, 0, y, L / 2 + .01 - (y > 2 ? .15 : 0)); }
    P(GEO.box, mat(0x18191c), 1.1, .35, .05, 0, 4.0, L / 2 - .12);
    P(GEO.box, mat(0xfff6c4, { emissive:0x6a5a20 }), .3, .2, .06, -.9, .9, L / 2); P(GEO.box, mat(0xfff6c4, { emissive:0x6a5a20 }), .3, .2, .06, .9, .9, L / 2);
    for (const [sx, sz] of [[-1, .34], [1, .34], [-1, -.3], [1, -.3]]) wheels.push(P(GEO.wheel, dark, .32, 1, 1, sx * (Wd / 2 - .08), .5, sz * L));
  } else if (d.kind === 'ape') {
    wheels.push(P(GEO.wheel, dark, .2, .6, .6, 0, .3, L * .38), P(GEO.wheel, dark, .2, .6, .6, -.65, .3, -L * .3), P(GEO.wheel, dark, .2, .6, .6, .65, .3, -L * .3));
    P(GEO.box, body, 1.3, 1.3, 1.1, 0, 1.1, L * .28); P(GEO.box, glass, 1.1, .5, .05, 0, 1.4, L * .28 + .56); P(GEO.box, mat(0xb88a5a), 1.5, .5, 1.4, 0, .8, -L * .22);
  } else {
    const H = d.kind === 'van' ? 1.9 : d.kind === 'suv' ? 1.3 : d.kind === 'sport' ? .65 : 1, Wd = d.kind === 'sport' ? 1.95 : 1.8, wr = d.kind === 'suv' ? .42 : .36;
    P(GEO.box, body, Wd, H * .62, L, 0, wr + H * .31, 0);
    if (d.kind === 'van') { P(GEO.box, body, Wd - .05, H * .7, L * .7, 0, wr + H * .62 + H * .35 - .05, -L * .12); P(GEO.box, glass, Wd - .2, .55, .05, 0, wr + H * .95, L * .23 + .02); }
    else { const ch = d.kind === 'sport' ? .45 : .58, cl = d.kind === 'sport' ? .42 : .5; P(GEO.box, glass, Wd - .25, ch, L * cl, 0, wr + H * .62 + ch / 2, -L * .05); P(GEO.box, body, Wd - .2, .08, L * cl - .1, 0, wr + H * .62 + ch + .04, -L * .05); }
    P(GEO.box, mat(0xfff6c4, { emissive:0x6a5a20 }), .35, .18, .06, -.55, wr + H * .45, L / 2); P(GEO.box, mat(0xfff6c4, { emissive:0x6a5a20 }), .35, .18, .06, .55, wr + H * .45, L / 2);
    P(GEO.box, mat(0xd8202a, { emissive:0x501010 }), .35, .15, .06, -.6, wr + H * .45, -L / 2); P(GEO.box, mat(0xd8202a, { emissive:0x501010 }), .35, .15, .06, .6, wr + H * .45, -L / 2);
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) wheels.push(P(GEO.wheel, dark, .28, wr * 2, wr * 2, sx * (Wd / 2 - .05), wr, sz * L * .32));
    if (d.pol) { P(GEO.box, mat(d.pol === 1 ? 0xf08a1c : 0xffc53d), Wd + .02, .14, L * .9, 0, wr + H * .45, 0); const lb = P(GEO.box, mat(0x2a6bff, { emissive:0x0a1a66 }), .9, .16, .3, 0, wr + H * .62 + .66, -L * .05); g.userData.bar = lb; }
    if (d.kind === 'sport') P(GEO.box, dark, Wd, .08, .4, 0, wr + H * .62 + .3, -L / 2 + .2);
  }
  g.userData.wheels = wheels; return g;
}

/* ---------- giorno e notte ---------- */
const SKY_W = new THREE.Color(0xe9eef2), SKY_D = new THREE.Color(0xa9bfd0), SKY_N = new THREE.Color(0x0e1424), SKY_S = new THREE.Color(0xe8a07a), _sky = new THREE.Color();
let nightK = 0;
function dayLight() {
  if (P.inside) { R.sky.visible = false; R.scene.background.setHex(0x1a1420); R.scene.fog.color.setHex(0x1a1420); R.hemi.intensity = .6; R.hemi.color.setHex(0xfff1d6); R.sun.intensity = .5; R.sun.color.setHex(0xfff1d6); R.sun.position.set(P.x + 6, 30, P.z + 10); R.sun.target.position.set(P.x, 0, P.z); $('night').style.opacity = 0; return; }
  const t = S ? S.t : 600, el = Math.sin(Math.PI * (t - 330) / 900), day = clamp(el * 2.2 + .15, 0, 1);
  nightK = 1 - day;
  const dusk = clamp(1 - Math.abs(el) * 4, 0, 1) * (el > -.1 ? 1 : 0);
  _sky.copy(SKY_N).lerp(SKY_D, day).lerp(SKY_S, dusk * .45);
  R.scene.background.copy(_sky); R.scene.fog.color.copy(_sky); R.sky.visible = true; R.sky.position.copy(R.cam.position);
  R.skyU.bot.value.copy(_sky).lerp(SKY_W, day * .45); R.skyU.top.value.copy(_sky).multiplyScalar(.72 + nightK * .2);
  R.hemi.intensity = .2 + day * .36; R.hemi.color.setHex(day > .5 ? 0xdff2ff : 0x8fa6ff);
  R.sun.intensity = .1 + day * .74; R.sun.color.setHex(dusk > .3 ? 0xffb27a : day > .2 ? 0xfff1d6 : 0x9fb4ff);
  const az = (t / 1440) * Math.PI * 2, X = P.x, Z = P.z;
  R.sun.position.set(X + Math.cos(az) * 60, 30 + Math.max(el, .25) * 80, Z + Math.sin(az) * 40 + 30); R.sun.target.position.set(X, 0, Z);
  const ng = nightK > .45 ? 1 : 0;
  R.winMat.emissive.setHex(ng ? 0xffc66a : 0x000000); R.winMat.emissiveIntensity = ng ? .65 : 0;
  R.lampHead.material.emissive.setHex(ng ? 0xffe08a : 0x000000); R.pools.material.opacity = ng ? .28 : 0;
  $('night').style.opacity = clamp(nightK * 1.2 - .2, 0, .8);
}

/* ---------- telecamera che segue il giocatore (o il mezzo) ---------- */
const camT = new THREE.Vector3(), camP = new THREE.Vector3();
let camDist = 8, lastLook = 0, camHL = 0;
let camLA = 0;
function updCamera(dt) {
  const v = P.veh, tx = v ? v.x : P.x, tz = v ? v.z : P.z;
  if (v && Math.abs(v.spd) > 2 && performance.now() - lastLook > 1200 && look.id == null) CY += angDiff(CY, v.spd > 0 ? v.a : v.a + Math.PI) * Math.min(1, dt * 2.2);
  if (look.id != null) lastLook = performance.now();
  if (P.inside) { CY = Math.PI; camDist = lerp(camDist, 8.5 * camZoom, Math.min(1, dt * 3)); camT.set(P.x, 1, P.z - 1); camP.set(P.x, 1 + camDist * .95, P.z + camDist * .62); R.cam.position.lerp(camP, Math.min(1, dt * 10)); R.cam.lookAt(camT); return; }
  const want = (v ? (VT[v.type].kind === 'bici' || VT[v.type].kind === 'moto' ? 9.5 : 12.5) : 8.6) * camZoom * opt.cam;
  camDist = lerp(camDist, want, Math.min(1, dt * 3));
  const h = camDist * .64, fx = Math.sin(CY), fz = Math.cos(CY);
  const vk = v ? clamp(Math.abs(v.spd) / VT[v.type].v, 0, 1) : 0, la = v ? clamp(v.spd * .3, -3, 7) : 0;
  camLA = lerp(camLA, la, Math.min(1, dt * 2)); camT.set(tx + Math.sin(v ? v.a : 0) * camLA, 1.4, tz + Math.cos(v ? v.a : 0) * camLA);
  const fov = 58 + vk * 9; if (Math.abs(R.cam.fov - fov) > .05) { R.cam.fov = lerp(R.cam.fov, fov, Math.min(1, dt * 2)); R.cam.updateProjectionMatrix(); }
  let lift = 0; for (let k = 1; k <= 8; k++) { const s = camDist * k / 8, b = hitBld(tx - fx * s, tz - fz * s, .5); if (b && !b.tree) { const need = (b.h + (b.roof === 'tile' ? Math.min(b.w, b.d) * .32 : 1) + 1.2 - 1.4) / (k / 8) - h; if (need > lift) lift = need; } }
  camHL = lerp(camHL, Math.min(lift, camDist * 2.2), Math.min(1, dt * 4));
  const d = camDist * (1 - Math.min(.45, camHL / camDist * .25));
  camP.set(tx - fx * d, 1.4 + h + camHL, tz - fz * d);
  R.cam.position.lerp(camP, Math.min(1, dt * 10)); R.cam.lookAt(camT);
}
