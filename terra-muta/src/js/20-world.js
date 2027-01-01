/* ================= IL MONDO: Londra, 1985. East End, i docks sul Tamigi, gli orti di Hackney e la City =================
   Coordinate in metri: x verso est, z verso sud. Il Tamigi scorre a nord (z < -172). */
const W = { nodes:[], edges:[], roads:[], blds:[], pois:[], trees:[], fields:[], lamps:[], lots:[], loops:[], corners:[], parks:[], tables:[], plants:[], stations:[], props:[] };
const WMIN = -320, WMAX = 320, ZMIN = -200, ZMAX = 320;
const NODE = {};
function N(x, z) { const k = x + ',' + z; if (NODE[k] == null) { NODE[k] = W.nodes.length; W.nodes.push({ x, z, e:[] }); } return NODE[k]; }
function road(a, b, w) { const A = W.nodes[a], B = W.nodes[b]; W.edges.push({ a, b, w }); A.e.push(b); B.e.push(a);
  W.roads.push({ x0:Math.min(A.x, B.x) - w / 2, x1:Math.max(A.x, B.x) + w / 2, z0:Math.min(A.z, B.z) - w / 2, z1:Math.max(A.z, B.z) + w / 2, w }); }
function chain(pts, w) { for (let i = 1; i < pts.length; i++) road(N(pts[i - 1][0], pts[i - 1][1]), N(pts[i][0], pts[i][1]), w); }

/* mattoni di Londra: rosso scuro, marrone, giallo "London stock", qualche facciata a stucco bianco */
const WALLC = [0x9a4a34, 0xa85a3e, 0x8c3f2e, 0xb5694a, 0x7e3b2c, 0xc9a27a, 0xb8956a, 0xa36b4f, 0xd9d2c3, 0x93503a];
const ROOFC = [0x4a4f58, 0x565c66, 0x3f444c, 0x5e5a58];

/* un edificio: rettangolo con altezza, colore, tetto, porta sul lato strada */
function addBld(x, z, w, d, h, o) {
  o = o || {};
  const b = { id:W.blds.length, x, z, w, d, h, col:o.col != null ? o.col : spick(WALLC), roof:o.roof || 'tile', rc:o.rc != null ? o.rc : spick(ROOFC), face:o.face || 's', kind:o.kind || 'casa', name:o.name || '', sign:o.sign || '', awn:o.awn != null ? o.awn : -1, win:o.win !== false, city:!!o.city };
  const f = b.face;
  b.door = f === 'n' ? { x, z:z - d / 2 - 1.2 } : f === 's' ? { x, z:z + d / 2 + 1.2 } : f === 'e' ? { x:x + w / 2 + 1.2, z } : { x:x - w / 2 - 1.2, z };
  W.blds.push(b); return b;
}
function bldAt(x, z, kinds) { let best = null, bd = 1e9; for (const b of W.blds) { if (kinds && !kinds.includes(b.kind)) continue; const d = dist(b.x, b.z, x, z); if (d < bd) { bd = d; best = b; } } return best; }
function poi(k, x, z, r, o) { const p = Object.assign({ k, x, z, r }, o || {}); W.pois.push(p); return p; }

/* file di case lungo i quattro lati di un isolato (tra le mezzerie delle strade) */
function fillBlock(x0, x1, z0, z1, opt) {
  opt = opt || {};
  const inset = 7, dep = () => 8 + srnd() * 3;
  const side = (ax, bx, zf, face) => { let x = ax; while (x < bx - 5) { const w = Math.min(7 + srnd() * 6, bx - x); if (w < 5) break; const d = dep(), h = opt.city ? 12 + sri(0, 5) * 3 : 5.5 + sri(0, 2) * 3;
      addBld(x + w / 2, face === 'n' ? zf + d / 2 : zf - d / 2, w - .3, d, h, { face, city:opt.city, roof:opt.city ? 'flat' : 'tile' }); x += w; } };
  const sideZ = (az, bz, xf, face) => { let z = az; while (z < bz - 5) { const w = Math.min(7 + srnd() * 6, bz - z); if (w < 5) break; const d = dep(), h = opt.city ? 12 + sri(0, 5) * 3 : 5.5 + sri(0, 2) * 3;
      addBld(face === 'w' ? xf + d / 2 : xf - d / 2, z + w / 2, d, w - .3, h, { face, city:opt.city, roof:opt.city ? 'flat' : 'tile' }); z += w; } };
  side(x0 + inset, x1 - inset, z0 + inset, 'n');
  side(x0 + inset, x1 - inset, z1 - inset, 's');
  sideZ(z0 + inset + 11.5, z1 - inset - 11.5, x0 + inset, 'w');
  sideZ(z0 + inset + 11.5, z1 - inset - 11.5, x1 - inset, 'e');
}
/* isolato di città: pochi palazzi alti */
function cityBlock(x0, x1, z0, z1) {
  const ix0 = x0 + 8, ix1 = x1 - 8, iz0 = z0 + 8, iz1 = z1 - 8, cw = (ix1 - ix0) / 2, cd = (iz1 - iz0) / 2;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const w = cw - 3, d = cd - 3, h = 14 + sri(0, 6) * 3;
    addBld(ix0 + cw * i + cw / 2, iz0 + cd * j + cd / 2, w, d, h, { face:j ? 's' : 'n', city:true, roof:'flat', col:spick([0xd8d2c4, 0xc9c1b0, 0xe2dccd, 0xa9b2b8, 0x9a5a44, 0xbfb6a4, 0x8e4a38]) }); }
}

function genWorld() {
  SEED = 20261231;
  const XS = [-120, -60, 0, 60, 120], ZS = [-80, -20, 40, 100];
  /* strade del paese */
  for (let i = 0; i < XS.length; i++) for (let j = 0; j < ZS.length; j++) {
    if (i + 1 < XS.length) road(N(XS[i], ZS[j]), N(XS[i + 1], ZS[j]), 9);
    if (j + 1 < ZS.length) road(N(XS[i], ZS[j]), N(XS[i], ZS[j + 1]), 9);
  }
  /* lungofiume del Tamigi (Embankment) */
  chain([[-300, -150], [-200, -150], [-120, -150], [0, -150], [120, -150], [200, -150], [300, -150]], 8);
  chain([[-120, -150], [-120, -80]], 8); chain([[120, -150], [120, -80]], 8); chain([[0, -150], [0, -80]], 8);
  /* a ovest: gli orti di Hackney e il parco */
  chain([[-120, 40], [-200, 40], [-300, 40]], 8); chain([[-200, 40], [-200, -150]], 7);
  /* a est: i docks */
  chain([[120, 40], [200, 40], [290, 40]], 10); chain([[200, 40], [200, -150]], 8); chain([[200, 40], [200, 140], [290, 140], [290, 40]], 10);
  /* a sud: la City */
  const CX = [-80, 0, 80], CZ = [180, 240, 300];
  chain([[0, 100], [0, 180]], 10); chain([[120, 100], [120, 180], [80, 180]], 9); chain([[-120, 100], [-120, 180], [-80, 180]], 9);
  for (let i = 0; i < CX.length; i++) for (let j = 0; j < CZ.length; j++) {
    if (i + 1 < CX.length) road(N(CX[i], CZ[j]), N(CX[i + 1], CZ[j]), 11);
    if (j + 1 < CZ.length) road(N(CX[i], CZ[j]), N(CX[i], CZ[j + 1]), 11);
  }

  /* --- PIAZZA DEL MERCATO (isolato 0..60 x -20..40): chiesa, pub, banca, bancarelle --- */
  const PZ = { x0:0, x1:60, z0:-20, z1:40 };
  const chiesa = addBld(30, -6, 18, 14, 13, { face:'s', kind:'chiesa', col:0xcfc6b2, rc:0x4a4f58, name:"St. Mary's Church" });
  addBld(43, -8, 5, 5, 24, { face:'s', kind:'campanile', col:0xc7bea9, rc:0x4a4f58, win:false });
  const bar = addBld(48.5, 22, 11, 14, 7, { face:'w', kind:'bar', col:0x8c3f2e, rc:0x3f444c, name:'The Old Anchor', sign:'THE OLD ANCHOR', awn:0x1f4a32 });
  const banca = addBld(11, 26, 12, 12, 9, { face:'e', kind:'banca', col:0xd9d2c3, name:'Banca di Whitechapel', sign:'BANK', roof:'flat' });
  W.props.push({ t:'cabina', x:6, z:-9 }, { t:'cabina', x:8, z:-9 }, { t:'buca', x:54, z:32 });
  W.props.push({ t:'fontana', x:28, z:14 });
  W.piazza = PZ;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; W.tables.push({ x:36 + Math.cos(a) * 4.5 + (i % 2) * 1.5, z:20 + Math.sin(a) * 5 }); }
  W.tables.forEach(t => W.blds.push({ x:t.x, z:t.z, w:.9, d:.9, h:.8, tree:1 }));
  poi('bar', bar.door.x, bar.door.z, 2.6, { b:bar });
  poi('banca', banca.door.x, banca.door.z, 2.6, { b:banca });
  /* bancarelle del mercato */
  const st1 = { x:20, z:4 }, st2 = { x:12, z:10 };

  /* --- isolati del paese --- */
  for (let i = 0; i + 1 < XS.length; i++) for (let j = 0; j + 1 < ZS.length; j++) {
    const x0 = XS[i], x1 = XS[i + 1], z0 = ZS[j], z1 = ZS[j + 1];
    if (x0 === 0 && z0 === -20) { W.loops.push({ x0, x1, z0, z1 }); continue; }
    fillBlock(x0, x1, z0, z1); W.loops.push({ x0, x1, z0, z1 });
    W.trees.push({ x:(x0 + x1) / 2 + (srnd() - .5) * 8, z:(z0 + z1) / 2 + (srnd() - .5) * 8, s:1 + srnd() * .4, t:'tondo' });
  }
  for (let i = 0; i + 1 < CX.length; i++) for (let j = 0; j + 1 < CZ.length; j++) { cityBlock(CX[i], CX[i + 1], CZ[j], CZ[j + 1]); W.loops.push({ x0:CX[i], x1:CX[i + 1], z0:CZ[j], z1:CZ[j + 1], city:true }); }

  /* edifici speciali scelti tra le case */
  const take = (x, z, kind, name, o) => { const b = bldAt(x, z, ['casa']); b.kind = kind; b.name = name; Object.assign(b, o || {}); return b; };
  const nonno = take(-95, -45, 'nonno', 'Casa di Warren', { col:0xf0c98a });
  poi('casa', nonno.door.x, nonno.door.z, 2.6, { b:nonno });
  const posta = take(-30, 35, 'posta', 'Ufficio postale', { sign:'POST OFFICE', col:0xffd84a, awn:0x2a5bd7 });
  poi('posta', posta.door.x, posta.door.z, 2.6, { b:posta });
  const vest = take(30, 50, 'vestiti', 'Boutique di Carnaby', { sign:'FASHION', awn:0xd94a8c });
  poi('vestiti', vest.door.x, vest.door.z, 2.6, { b:vest });
  const cas = take(-90, 92, 'caserma', 'Stazione di Polizia', { sign:'POLICE', col:0x3a4a66 });
  poi('caserma', cas.door.x, cas.door.z, 2.6, { b:cas });
  W.caserma = cas;
  /* negozi altrui: si può rapinare la cassa o, da mafioso, chiedere il pizzo */
  const SHOPS = [['Corner Shop', -30, -27, 0xd23a3a], ['Tobacconist', 30, -27, 0x1f6fd1], ['Butcher', -90, -13, 0xb03030], ['Bakery', 90, -13, 0xe0a030], ['Hardware', -30, 107, 0x4b7a3a], ['Newsagent', 90, 47, 0x2e8b57], ['Barber', -90, 47, 0xd94a8c], ['Jeweller', 30, 107, 0x5c6bc0]];
  for (const [n, x, z, c] of SHOPS) { const b = take(x, z, 'negozio', n, { sign:n.toUpperCase().slice(0, 12), awn:c }); poi('cassa', b.door.x, b.door.z, 2.2, { b }); }

  /* lotti in vendita: le attività che il giocatore può comprare */
  const lot = (biz, b) => { b.kind = 'lotto'; const l = { id:'L' + W.lots.length, biz, b, x:b.door.x, z:b.door.z }; W.lots.push(l); poi('lotto', l.x, l.z, 2.6, { lot:l }); return l; };
  lot('bancarella', addBld(st1.x, st1.z, 4, 2.6, 2.4, { face:'s', kind:'stand', roof:'tent', rc:0xff5d5d, col:0xc98a4b, win:false }));
  lot('piadineria', addBld(st2.x, st2.z, 4.5, 3.4, 3, { face:'s', kind:'stand', roof:'tent', rc:0x4fb3ff, col:0xfff3e0, win:false }));
  lot('bar', bldAt(-30, -73, ['casa']));
  lot('lavanderia', bldAt(-90, 53, ['casa']));
  lot('pizzeria', bldAt(90, 33, ['casa']));
  lot('pizzeria', bldAt(-40, 173 + 12, ['casa']) || bldAt(-40, 190));
  /* zona industriale */
  const fab = addBld(250, -20, 54, 30, 12, { face:'s', kind:'fabbrica', col:0x9fa8b3, roof:'shed', rc:0x6f7a86, name:'Porto di Londra', sign:'PORT OF LONDON', col:0x8c4a36, rc:0x4a4f58 });
  poi('fabbrica', 232, 4, 3, { b:fab });
  for (let i = 0; i < 8; i++) W.stations.push({ x:222 + (i % 4) * 12, z:10 + Math.floor(i / 4) * 9 });
  for (const s of W.stations) W.props.push({ t:'pallet', x:s.x, z:s.z });
  lot('officina', addBld(160, 62, 20, 14, 7, { face:'n', col:0xa7b0ba, roof:'shed', rc:0x5c6670 }));
  lot('conserve', addBld(245, 95, 50, 34, 11, { face:'n', col:0xb4bcc6, roof:'shed', rc:0x6f7a86 }));
  addBld(160, 20, 22, 18, 8, { face:'s', kind:'capannone', col:0xa9b3a0, roof:'shed', rc:0x667060 });
  const car = addBld(250, -112, 44, 28, 13, { face:'s', kind:'caruso', col:0x6e3326, roof:'shed', rc:0x3f444c, name:'Caruso Spirits (un tempo Warren & Sons)', sign:'CARUSO SPIRITS' });
  W.caruso = car; poi('carusoP', car.door.x, car.door.z, 2.6);
  /* gru e casse sulla banchina */
  for (let x = 150; x <= 300; x += 30) W.props.push({ t:'gru', x, z:-164 });
  for (let i = 0; i < 10; i++) W.props.push({ t:'cassa', x:160 + (i % 5) * 26, z:-140 + Math.floor(i / 5) * 8 });
  const cc = addBld(100 + 60, 115, 26, 14, 6, { face:'n', kind:'concessionario', col:0xeef3f8, roof:'flat', name:'Autosalone East End', sign:'MOTORS' });
  poi('conc', cc.door.x, cc.door.z, 3, { b:cc });
  /* sfasciacarrozze vicino all'argine */
  const sf = addBld(-250, -112, 14, 10, 5, { face:'e', kind:'sfascia', col:0x8a7b6a, roof:'shed', rc:0x5b5046, name:'Scrapyard di Tonino', sign:'SCRAPYARD' });
  poi('sfascia', sf.door.x + 2, sf.door.z, 5, { b:sf });
  for (let i = 0; i < 9; i++) W.props.push({ t:'rottame', x:-262 + (i % 3) * 5, z:-128 + Math.floor(i / 3) * 4.5 });
  /* orti comunali con la baracca del custode */
  const casc = addBld(-240, 15, 14, 8, 4.5, { face:'s', kind:'cascina', col:0x6b5a44, rc:0x3f444c, name:'Orti di Hackney', sign:'ALLOTMENTS' });
  addBld(-262, -5, 8, 6, 3.5, { face:'e', kind:'fienile', col:0x5a6b48, rc:0x3f444c });
  poi('caporale', -228, 25, 2.6, { b:casc });
  lot('agricola', addBld(-160, 75, 16, 12, 7, { face:'n', col:0xf0d0b0 }));
  for (let x = -285; x <= -215; x += 3) for (let z = 52; z <= 115; z += 4.5) W.plants.push({ x, z });
  W.fields.push({ x0:-288, x1:-212, z0:49, z1:118, c:0x6b4a2e, t:'pomodori' });
  /* città: supermercato e palazzo */
  lot('supermercato', addBld(40, 268, 34, 22, 7, { face:'n', col:0xf2f2ee, roof:'flat', city:true }));
  for (let i = W.blds.length - 2; i >= 0; i--) { const b = W.blds[i]; if (b.city && b.kind === 'casa' && Math.abs(b.x - 40) < 30 && Math.abs(b.z - 270) < 25) W.blds.splice(i, 1); }
  lot('palazzo', bldAt(-40, 200, ['casa']));
  lot('ristorante', bldAt(40, 200, ['casa']));
  /* nuove attività */
  lot('gelateria', addBld(48, 6, 4, 3, 2.6, { face:'s', kind:'stand', roof:'tent', rc:0xff9ad5, col:0xfff3e0, win:false }));
  lot('distributore', addBld(182, 25, 10, 8, 4.5, { face:'s', col:0xeef3f8, roof:'flat' }));
  lot('autolavaggio', addBld(235, 58, 14, 10, 5, { face:'n', col:0x9fd0ef, roof:'flat' }));
  lot('discoteca', addBld(265, -60, 22, 16, 8, { face:'w', col:0x3b2a55, roof:'flat' }));
  lot('edile', addBld(95, 140, 10, 8, 6, { face:'w', col:0xe6c27a }));
  lot('hotel', bldAt(-40, 262, ['casa']));
  /* cantiere: si porta la roba dal mucchio all'impalcatura */
  addBld(60, 140, 18, 12, 9, { face:'s', kind:'cantiere', col:0xb9b2a5, roof:'flat', win:false, name:'Cantiere' });
  W.fields.push({ x0:34, x1:86, z0:128, z1:160, c:0x9b8565, t:'terra' });
  W.cantiere = { pile:{ x:40, z:152 }, drops:[{ x:53, z:148 }, { x:60, z:148 }, { x:67, z:148 }] };
  W.props.push({ t:'mattoni', x:40, z:152 }, { t:'impalcatura', x:60, z:146.6 });
  poi('cantiere', 44, 150, 2.6);
  /* pesca sul Tamigi e banco del pesce al mercato */
  W.props.push({ t:'pontile', x:-30, z:-170 });
  poi('pesca', -30, -170, 2.4);
  const pesc = addBld(36, 4, 4, 2.6, 2.4, { face:'s', kind:'stand', roof:'tent', rc:0x4fb3ff, col:0xeef3f8, win:false, name:'Pescheria' });
  poi('pescheria', pesc.door.x, pesc.door.z, 2.2);
  /* posteggio dei black cab, cabine rosse, fermate dei bus */
  W.props.push({ t:'taxi', x:9, z:170 }, { t:'cabina', x:-9, z:170 }, { t:'bus', x:66, z:46 }, { t:'bus', x:-54, z:-26 }, { t:'buca', x:-66, z:46 });
  for (const [x, z] of [[-74, 174], [86, 174], [-74, 246], [86, 246], [6, 306]]) W.props.push({ t:'cabina', x, z });
  poi('taxi', 9, 172, 4);
  /* gratta e vinci in tabaccheria */
  W.blds.forEach((b, i) => b.id = i);
  const villa = addBld(-60, -128, 16, 12, 7, { face:'s', kind:'lotto', col:0xfff3e0, rc:0x8a3d22 });
  const vl = { id:'L' + W.lots.length, biz:'villa', b:villa, x:villa.door.x, z:villa.door.z }; W.lots.push(vl); poi('lotto', vl.x, vl.z, 2.6, { lot:vl });

  /* parchi, alberi e lampioni */
  /* prati dei parchi, terreni abbandonati dei docks */
  const F = [[-300, -125, -140, 30, 0x6f9e55, 'campo'], [-300, -125, 50, 170, 0x73a35a, 'campo'], [-110, 120, 115, 160, 0x8a8170, 'terra'], [130, 190, -140, 30, 0x8d8b82, 'terra'], [-300, -140, 190, 320, 0x6a9a52, 'campo'], [140, 320, 160, 320, 0x7d7a70, 'terra'], [-110, 140, -140, -95, 0x6f9e55, 'campo']];
  for (const [x0, x1, z0, z1, c, t] of F) W.fields.push({ x0, x1, z0, z1, c, t });
  /* platani lungo l'Embankment (non davanti alle gru) */
  for (let x = -300; x <= 140; x += 12) { if (Math.abs(x) % 120 < 10 || Math.abs(x + 30) < 8) continue; W.trees.push({ x, z:-158, s:1.1 + srnd() * .4, t:'tondo' }); }
  for (let z = -140; z <= 30; z += 12) W.trees.push({ x:-193, z, s:1.1 + srnd() * .4, t:'tondo' });
  for (let i = 0; i < 60; i++) { const x = -300 + srnd() * 600, z = -140 + srnd() * 460; if (onRoad(x, z, 6) || hitBld(x, z, 6) || (x > -130 && x < 130 && z > -90 && z < 110) || (x > -90 && x < 90 && z > 170)) continue; if (x > 130 && z < 160) continue; W.trees.push({ x, z, s:.9 + srnd() * .6, t:srnd() < .3 ? 'pioppo' : 'tondo' }); }
  for (const r of W.roads) { if (r.w < 9) continue; const hz = r.x1 - r.x0 > r.z1 - r.z0; const len = hz ? r.x1 - r.x0 : r.z1 - r.z0; for (let s = 10; s < len - 5; s += 26) W.lamps.push(hz ? { x:r.x0 + s, z:r.z1 + 1.2 } : { x:r.x1 + 1.2, z:r.z0 + s }); }

  /* angoli dei marciapiedi per i passanti */
  for (const L of W.loops) { const o = 5.6; L.c = [[L.x0 + o, L.z0 + o], [L.x1 - o, L.z0 + o], [L.x1 - o, L.z1 - o], [L.x0 + o, L.z1 - o]]; }
  /* posti auto lungo le strade del paese */
  for (const L of W.loops) { if (L.city) continue; for (let k = 0; k < 3; k++) { const s = 12 + srnd() * 36; W.parks.push({ x:L.x0 + s, z:L.z0 + 4, a:Math.PI / 2 }); } }
  for (let i = 0; i < 6; i++) W.parks.push({ x:150 + i * 4.5, z:104, a:0, conc:true });
  W.spawn = { x:nonno.door.x, z:nonno.door.z + 1.5 };
  genInteriors();
  buildGrid();
}

/* griglia per le collisioni con gli edifici */
const GRID = new Map(), GC = 16;
function buildGrid() { GRID.clear(); for (const b of W.blds) { const x0 = Math.floor((b.x - b.w / 2) / GC), x1 = Math.floor((b.x + b.w / 2) / GC), z0 = Math.floor((b.z - b.d / 2) / GC), z1 = Math.floor((b.z + b.d / 2) / GC);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 1000 + j; if (!GRID.has(k)) GRID.set(k, []); GRID.get(k).push(b); } } }
function near(x, z) { return GRID.get(Math.floor(x / GC) * 1000 + Math.floor(z / GC)) || []; }
function hitBld(x, z, r) { for (const b of (GRID.size ? near(x, z) : W.blds)) if (Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r) return b; return null; }
function onRoad(x, z, m) { m = m || 0; for (const r of W.roads) if (x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m) return r; return null; }
/* sposta un cerchio fuori dagli edifici; restituisce true se ha urtato */
function pushOut(o, r) { let hit = false; for (let it = 0; it < 2; it++) for (const b of near(o.x, o.z)) {
  const dx = o.x - b.x, dz = o.z - b.z, px = b.w / 2 + r - Math.abs(dx), pz = b.d / 2 + r - Math.abs(dz);
  if (px > 0 && pz > 0) { hit = true; if (px < pz) o.x += px * Math.sign(dx || 1); else o.z += pz * Math.sign(dz || 1); } }
  if (o.x < 1000) { o.x = clamp(o.x, WMIN, WMAX); o.z = clamp(o.z, ZMIN + 25, ZMAX); } return hit; }
/* il tratto è libero da edifici? (per vedere i testimoni) */
function clearLine(ax, az, bx, bz) { const d = dist(ax, az, bx, bz), n = Math.ceil(d / 2); for (let i = 1; i < n; i++) { const t = i / n; if (hitBld(lerp(ax, bx, t), lerp(az, bz, t), 0)) return false; } return true; }

/* ================= INTERNI: stanze vere dentro gli edifici (lontane dal mondo, ci si entra dalla porta) =================
   oggetti: [x, z, largh, prof, alt, colore, solido (0 = no), altezza da terra] */
const INT_T = {
  casa:{ n:'Casa di Warren', w:12, d:9, fl:0xb88a5a, wl:0xf0d9b5,
    it:[[-4.2, -2.6, 2.2, 3, .55, 0x4fb3ff], [-4.2, -3.7, 1.8, .6, .2, 0xffffff, 0, .55], [3, -4.1, 2, .5, .6, 0x6b4428], [3, -4.15, 1.6, .12, .9, 0x1d2433, 0, .6], [3, -1.5, 3, 1, .45, 0xc0563a], [3, -1.05, 3, .3, 1, 0xa84a2a, 0], [-3, 2, 1.8, 1.2, .78, 0x9b6b3c], [5.3, 3, 1, .8, 1.9, 0xeef3f8], [5.3, 1.3, 1, 2, .95, 0xd9d4c4], [0, 0, 3, 2, .03, 0xd94a8c, 0], [-5.4, 3.4, .7, .7, 1.2, 0x3f8f3a]],
    np:[[-1.9, 2, -1.57, 'sam', 0x9a9a9a, 'nonno']], po:[['i_letto', -2.6, -2.6, 1.4], ['i_nonno', -.7, 2, 1.4]] },
  villa:{ n:'La tua villa', w:18, d:12, fl:0xeee6d6, wl:0xfff3e0,
    it:[[-6, -3.6, 2.8, 3, .6, 0xd94a8c], [-6, -4.9, 2.4, .5, .25, 0xffffff, 0, .6], [3, -1, 4.5, 1.1, .45, 0x3b4150], [3, -.5, 4.5, .3, 1, 0x2b3550, 0], [3, -5.6, 3, .2, 1.4, 0x1d2433, 0, .5], [6.8, 3.2, 1.6, 1, 1.1, 0x111111], [-4, 2.5, 2.4, 1.4, .78, 0xffffff], [0, 0, 5, 3.5, .03, 0x4fb3ff, 0], [-8, 4.8, .8, .8, 1.6, 0x3f8f3a], [8, -5, .8, .8, 1.6, 0x3f8f3a], [-1, -5.6, 2.4, .5, 1.2, 0xb5532f]],
    np:[], po:[['i_letto', -4.2, -3.6, 1.5]] },
  bar:{ n:'The Old Anchor', w:16, d:11, fl:0xd9c7a5, wl:0xe8b86b,
    it:[[-2.5, -3.4, 8, 1, 1.1, 0x8a5a32], [-2.5, -5.2, 8, .4, 2.4, 0x6b4428], [-4.5, -5, 1, .2, .4, 0x4cd27a, 0, 1.4], [-2.5, -5, 1, .2, .4, 0xff5d5d, 0, 1.4], [-.5, -5, 1, .2, .4, 0xffc53d, 0, 1.4],
      [4, -3.5, .25, 4, 3, 0xc98f4a], [6.6, -1.5, 2.8, .25, 3, 0xc98f4a], [6.5, -3.4, 1.4, 1, .75, 0x3b2a20], [7.3, 4, .8, .6, 1.6, 0xff5d5d], [-7.3, -4.8, .8, .8, 1.4, 0x3f8f3a]],
    np:[[-2.5, -4.4, 0, 'matt', 0xffffff], [6.5, -4.4, 0, 'sam', 0x1a1a1a], [-6.4, 1.5, 1.57, 'shaun', null, 'frankieV'], [3.4, 1.2, -1.57, 'lis', 0x4cd27a]],
    po:[['i_bancone', -2.5, -2.2, 1.8], ['i_tano', 6.5, -2.3, 1.3], ['i_frankie', -5.1, 1.5, 1.3]], tb:[[-5.5, 1.5], [-2, 3.2], [2.5, 1.2], [1.5, 3.8]] },
  banca:{ n:'Banca', w:14, d:10, fl:0xe9e6df, wl:0xf4e3c1,
    it:[[0, -2.2, 9, .8, 1.2, 0xd9cdb5], [-5.4, -4.6, 2.4, .5, 2.6, 0x8d8f94], [-5.4, -4.3, .9, .2, .9, 0xffc53d, 0, .9], [6.2, 3.8, .6, .6, 1.2, 0x3f8f3a], [3.5, 2, 2.5, .6, .45, 0x6b4428], [-3.5, 2, 2.5, .6, .45, 0x6b4428]],
    np:[[0, -3.2, 0, 'lis', 0xffffff], [5.6, -1, -1.57, 'shaun', 0x1c2a5a]], po:[['i_sportello', 0, -1.2, 1.8], ['i_caveau', -5.4, -3.5, 1.3]] },
  posta:{ n:'Ufficio postale', w:12, d:9, fl:0xdcd3c0, wl:0xffe27a,
    it:[[0, -2, 7, .8, 1.1, 0x2a5bd7], [-4.6, -3.6, 1.2, 1, 1, 0xc9a26b], [-4.6, -3.6, .9, .8, .7, 0xb88a5a, 0, 1], [4.6, -3.5, 1, 1, 1.2, 0xc9a26b], [4.6, 2, 1.4, .8, 1.1, 0xffd84a]],
    np:[[0, -3, 0, 'matt', 0xffd84a]], po:[['i_posta', 0, -1, 1.8]] },
  negozio:{ n:'Negozio', w:11, d:8, fl:0xd9cdb5, wl:0xf2d8a7,
    it:[[2, -2, 4, .8, 1, 0x8a5a32], [-4.6, -.5, .6, 5, 2, 0xc9a26b], [-4.6, -.5, .7, 4.6, .3, 0xff5d5d, 0, 1.3], [-4.6, -.5, .7, 4.6, .3, 0x4fb3ff, 0, .6], [-1.5, -3.6, 4, .6, 2, 0xc9a26b], [-1.5, -3.6, 3.6, .7, .3, 0x4cd27a, 0, 1.3], [-1.5, -3.6, 3.6, .7, .3, 0xffc53d, 0, .6]],
    np:[[2, -3, 0, 'lis', 0xd94a8c]], po:[['i_cassa', 2.8, -1.1, 1.1], ['i_gratta', .9, -1.1, .9]] },
  vestiti:{ n:'Boutique Moda', w:12, d:9, fl:0xf0e6e0, wl:0xf7d6e6,
    it:[[-4, 0, .3, 4, 1.6, 0x888888], [-4, 0, .7, 3.8, 1, 0xd94a8c, 0, .5], [-1.5, 1, .3, 3, 1.6, 0x888888], [-1.5, 1, .7, 2.8, 1, 0x4fb3ff, 0, .5], [3, -2.5, 3, .8, 1, 0xffffff], [4.8, -4.2, 1.4, .15, 2.2, 0x9fd0ef, 0]],
    np:[[3, -3.4, 0, 'lis', 0xff9ad5]], po:[['i_vestiti', 3, -1.5, 1.6]] },
  caserma:{ n:'Stazione di Polizia', w:12, d:9, fl:0xc9c6bf, wl:0xe9e2d0,
    it:[[0, -2, 3, 1.2, .8, 0x6b4428], [-4.8, -1.5, .15, 4, 2.5, 0x30343c], [-5.4, -3.4, 1.2, .15, 2.5, 0x30343c], [-5.4, .4, 1.2, .15, 2.5, 0x30343c], [4.6, -3.8, 1.6, .6, 1.8, 0x4b5563]],
    np:[[0, -3.1, 0, 'shaun', 0x1c2a5a], [4, 1, -1.57, 'matt', 0x1c2a5a]], po:[['i_caserma', 0, -.8, 1.6]] },
  /* solo per il prologo del 1930 */
  rist30:{ n:'Ristorante da Salvatore', w:16, d:11, fl:0x6e2a2a, wl:0xe8d9b8,
    it:[[-3, -4.9, 8, .5, 2.2, 0x5a3a24], [-3, -4.6, 7.6, .3, .35, 0x3f6b46, 0, 1.2], [-3, -4.6, 7.6, .3, .35, 0x7a2e3a, 0, .6], [5.5, -4.6, 3, .8, 1.1, 0x4a2e1c], [-7.3, 4.4, .8, .8, 1.6, 0x3f8f3a], [7.3, 4.4, .8, .8, 1.6, 0x3f8f3a], [0, -1.2, 3.4, 1.6, .78, 0xf4efe4]],
    np:[[0, -2.5, 0, 'sam', null, 'don'], [-2.6, -2.9, .3, 'matt', null, 'caruso'], [2.6, -2.9, -.3, 'shaun', null, 'caruso'], [5.5, -3.8, 0, 'sam', null, 'cameriere']],
    po:[['i_salv', 0, .4, 1.6]], tb:[[-5, 1.6], [-5, -1.5], [5, 1.6], [4.5, -1.2]] },
  mag30:{ n:'Magazzino Warren & Sons', w:24, d:16, fl:0x5a4a3a, wl:0x7a3e2e,
    it:[[-8, -4, 5, 2, 1.8, 0xa9773f], [-8, 1, 5, 2, 2.6, 0x9a6a36], [-1, -4, 4, 2, 2.2, 0xa9773f], [-1, 2.5, 4, 1.6, 1.4, 0x9a6a36], [5.5, -1.5, .3, 9, 3, 0x6a4a34], [8.5, 3.1, 6.2, .3, 3, 0x6a4a34], [9.5, -5.5, 2.2, 1, .8, 0x4a2e1c], [-10.5, 5.5, 1.6, 1.6, 1.2, 0x6b4a2e]],
    np:[], po:[], tb:[] },
  biz:{ n:'La tua attività', w:14, d:10, fl:0xe3d6bd, wl:0xf0d0b0,
    it:[[0, -3, 6, .9, 1.1, 0x8a5a32], [0, -4.6, 8, .4, 2, 0x6b4428], [-6, 4, .7, .7, 1.3, 0x3f8f3a]],
    np:[[-1.5, -4, 0, 'matt', 0xffffff], [1.8, -4, 0, 'lis', 0xffffff]], po:[['i_biz', 0, -2, 1.8]], tb:[[-4.5, .5], [-1.5, 2.6], [1.5, .5], [4.5, 2.6]] }
};
function genInteriors() {
  W.ints = {}; W.inpc = []; let i = 0;
  for (const k in INT_T) {
    const T = INT_T[k], ox = 2000 + i * 50, oz = 2000, I = { k, n:T.n, ox, oz, w:T.w, d:T.d, T, tables:[] }; i++;
    W.ints[k] = I;
    const sol = (x, z, w, d, h) => W.blds.push({ x:ox + x, z:oz + z, w, d, h, int:1, tree:1 });
    sol(0, -T.d / 2, T.w + .6, .3, 3); sol(-T.w / 2, 0, .3, T.d, 3); sol(T.w / 2, 0, .3, T.d, 3);
    sol(-T.w / 4 - .5, T.d / 2, T.w / 2 - 1, .3, 1); sol(T.w / 4 + .5, T.d / 2, T.w / 2 - 1, .3, 1);
    for (const o of T.it) if (o[6] !== 0) sol(o[0], o[1], o[2], o[3], o[4]);
    for (const t of T.tb || []) { sol(t[0], t[1], 1, 1, .75); I.tables.push({ x:ox + t[0], z:oz + t[1] }); }
    for (const n of T.np) W.inpc.push({ x:ox + n[0], z:oz + n[1], a:n[2], key:n[3], tint:n[4], fit:n[5], spd:0, int:k });
    for (const p of T.po) poi(p[0], ox + p[1], oz + p[2], p[3], { int:k });
    poi('i_esci', ox, oz + T.d / 2 - .9, 1.3, { int:k });
    I.in = { x:ox, z:oz + T.d / 2 - 1.8 };
  }
}
