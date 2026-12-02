/* ================= BASE: utilità, rumore, mondo diviso in pezzi (chunk) ================= */
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, rnd = Math.random;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const angD = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const pick = a => a[Math.floor(rnd() * a.length)];
const cv = $('cv'), ov = $('ov'), ox = ov.getContext('2d');
let W = 1, H = 1, DPR = 1;
function hash(x, z, s) { let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul((s | 0) ^ 0x5bd1e995, 362437)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, z, s) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); return lerp(lerp(hash(xi, zi, s), hash(xi + 1, zi, s), u), lerp(hash(xi, zi + 1, s), hash(xi + 1, zi + 1, s), u), v); }
function fbm(x, z, s) { return vnoise(x, z, s) * .55 + vnoise(x * 2.07 + 17, z * 2.07, s + 7) * .28 + vnoise(x * 4.3, z * 4.3 + 31, s + 13) * .17; }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* Il mondo: 3 km per lato, il fortino al centro. CH = lato di un pezzo, G = lato di una casella da costruzione. */
const CH = 48, HALF = 1500, WL = -1.6, G = 3;
let SEED = 1;
function baseH(x, z) { const n = fbm(x / 170, z / 170, SEED) - .46, m = fbm(x / 46, z / 46, SEED + 5) - .5, r = Math.max(0, fbm(x / 320, z / 320, SEED + 9) - .56) * 80; let h = n * 30 + m * 5 + r; const e = Math.max(Math.abs(x), Math.abs(z)) - (HALF - 110); if (e > 0) h += e * .6; return h; }
const OUT = [], ONAMES = ['Golena', 'Cascina Rossa', 'Vecchio Mulino', 'Silos', 'Fornace', 'Argine Alto', 'Pioppeto', 'Chiusa', 'Stazione', 'Corte Bassa', 'Cava', 'Pontile', 'Torre Piezometrica', 'Zuccherificio'];
function genOutposts() { OUT.length = 0; const R = mulberry(SEED * 7 + 3); let n = 0;
  while (OUT.length < 14 && n++ < 4000) { const a = R() * TAU, d = 150 + Math.pow(R(), 1.3) * (HALF - 360), x = Math.cos(a) * d, z = Math.sin(a) * d, h = baseH(x, z);
    if (h < WL + 1.4 || h > 15) continue; if (OUT.some(o => Math.hypot(o.x - x, o.z - z) < 165)) continue; OUT.push({ x, z, h, d, lvl0: 1 + Math.floor((d - 150) / 190) }); }
  OUT.sort((a, b) => a.d - b.d); OUT.forEach((o, i) => { o.id = i; o.n = ONAMES[i % ONAMES.length]; }); }
function hgt(x, z) { let h = baseH(x, z); const d = Math.hypot(x, z); if (d < 100) h = lerp(3, h, smooth((d - 62) / 38));
  for (let i = 0; i < OUT.length; i++) { const o = OUT[i], dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < 1600) h = lerp(o.h, h, smooth((Math.sqrt(dx * dx + dz * dz) - 24) / 16)); } return h; }
const wet = (x, z) => hgt(x, z) < WL - .5;
/* altezza a cui sta un personaggio: sul terreno, o a galla se l'acqua è profonda */
const standY = (x, z) => Math.max(hgt(x, z), WL - 1.05);

/* Natura: alberi, pini, rocce, cespugli e casse; generata a caso ma sempre uguale per lo stesso mondo */
const NC = new Map();
const NT = { albero:{ hp:5, r:.5, res:'legno' }, pino:{ hp:5, r:.45, res:'legno' }, roccia:{ hp:7, r:1.05, res:'pietra' }, cespo:{ deco:1 }, cassa:{ r:.6, box:1 } };
function chunkData(cx, cz) { const k = cx + ',' + cz; let d = NC.get(k); if (d) return d; d = [];
  for (let n = 0; n < 34; n++) { const x = (cx + hash(cx, cz, n * 3 + SEED)) * CH, z = (cz + hash(cx, cz, n * 3 + 1 + SEED)) * CH, r = hash(cx, cz, n * 3 + 2 + SEED);
    if (Math.abs(x) > HALF - 50 || Math.abs(z) > HALF - 50) continue; const y = hgt(x, z); if (y < WL + .4) continue; const db = Math.hypot(x, z); if (db < 40) continue;
    if (OUT.some(o => Math.hypot(o.x - x, o.z - z) < 27)) continue; const dens = fbm(x / 110, z / 110, SEED + 21); let t = null;
    if (y > 19) t = r < .22 ? 'roccia' : null; else if (r < dens * 1.15 - .2) t = y > 8 || dens > .63 ? 'pino' : 'albero'; else if (r > (db < 140 ? .86 : .945)) t = 'roccia'; else if (r > .78) t = 'cespo';
    if (!t) continue; const id = k + ':' + n; d.push({ id, x, z, y, t, s:.8 + hash(cx, cz, n + 99) * .55, hp:NT[t].hp || 1, cut:!!(S && S.cut[id] != null) }); }
  if (hash(cx, cz, SEED + 555) < .17) { const x = (cx + .2 + hash(cx, cz, SEED + 556) * .6) * CH, z = (cz + .2 + hash(cx, cz, SEED + 557) * .6) * CH, y = hgt(x, z), id = k + ':c';
    if (y > WL + .5 && Math.hypot(x, z) > 70 && Math.abs(x) < HALF - 60 && Math.abs(z) < HALF - 60) d.push({ id, x, z, y, t:'cassa', s:1, hp:1, cut:!!(S && S.open[id]) }); }
  NC.set(k, d); if (NC.size > 1600) { for (const kk of NC.keys()) { NC.delete(kk); if (NC.size < 1200) break; } } return d; }
function natAround(x, z, r, f) { const cx0 = Math.floor((x - r) / CH), cx1 = Math.floor((x + r) / CH), cz0 = Math.floor((z - r) / CH), cz1 = Math.floor((z + r) / CH);
  for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) { const d = chunkData(cx, cz); for (let i = 0; i < d.length; i++) { const n = d[i]; if (!n.cut && !NT[n.t].deco && f(n) === false) return; } } }

/* Costruzioni: una per casella; il falò occupa le 9 caselle centrali */
const B = new Map(), bk = (i, j) => i + ',' + j, cellOf = v => Math.round(v / G);
let hitB = null, hitN = null;
/* kind: 'p' eroe (passa dai cancelli), 't' truppe (scavalcano le costruzioni), 'm' mostri (bloccati da tutto) */
function blocked(x, z, r, kind) { hitB = null; hitN = null;
  if (Math.abs(x) > HALF - 20 || Math.abs(z) > HALF - 20) return true;
  if (kind !== 't') { const i0 = cellOf(x - r), i1 = cellOf(x + r), j0 = cellOf(z - r), j1 = cellOf(z + r);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const b = B.get(bk(i, j)); if (!b || b.d.trap || (b.d.gate && kind === 'p')) continue; const h = G / 2;
      if (Math.abs(x - i * G) < h + r && Math.abs(z - j * G) < h + r) { hitB = b; return true; } } }
  natAround(x, z, r + 1.6, n => { if (Math.hypot(n.x - x, n.z - z) < NT[n.t].r * n.s + r) { hitN = n; return false; } });
  return !!hitN; }
let moveBlk = false;
function moveXZ(e, dx, dz, r, kind) { moveBlk = false; let hb = null;
  if (blocked(e.x, e.z, r * .6, kind)) { e.x += dx; e.z += dz; return null; }
  if (!blocked(e.x + dx, e.z, r, kind)) e.x += dx; else { moveBlk = true; hb = hitB; }
  if (!blocked(e.x, e.z + dz, r, kind)) e.z += dz; else { moveBlk = true; hb = hb || hitB; }
  return hb; }
