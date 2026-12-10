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
  while (OUT.length < 14 && n++ < 6000) { const a = R() * TAU, d = 150 + Math.pow(R(), 1.3) * (HALF - 360), x = Math.cos(a) * d, z = Math.sin(a) * d, h = baseH(x, z);
    if (h < WL + 1.4 || h > 15) continue; if (OUT.some(o => Math.hypot(o.x - x, o.z - z) < 165)) continue; if (TOWNS.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 70)) continue; OUT.push({ x, z, h, d, lvl0:1 + Math.floor((d - 150) / 190) }); }
  OUT.sort((a, b) => a.d - b.d); OUT.forEach((o, i) => { o.id = i; o.n = ONAMES[i % ONAMES.length]; }); }
/* Città e villaggi: case vere in cui entrare, auto abbandonate, armadi e casse da saccheggiare */
const TOWNS = [], SCOL = new Map(), SCS = 16, TNC = ['Viadana', 'Casalmaggiore'], TNV = ['Pomponesco', 'Dosolo', 'Cizzolo', 'Correggioverde', 'Salina', 'Banzuolo', 'Bellaguarda', 'Villastrada', 'Commessaggio'];
const WALLC = [0xf6e3c2, 0xf2c6a0, 0xcfe3f2, 0xf5d0d8, 0xe6f0c8, 0xfff1b8, 0xd9d2f0], ROOFC = [0xe2553f, 0x3f7fd9, 0xd98b3f, 0x5aa86a, 0x9a5ad9];
function addStatic(x0, z0, x1, z1, y1, tag) { const b = { x0, z0, x1, z1, y1, tag }; for (let i = Math.floor(x0 / SCS); i <= Math.floor(x1 / SCS); i++) for (let j = Math.floor(z0 / SCS); j <= Math.floor(z1 / SCS); j++) { const k = i + ',' + j; let a = SCOL.get(k); if (!a) SCOL.set(k, a = []); a.push(b); } return b; }
function staticAt(x, z, r, y) { for (let i = Math.floor((x - r) / SCS); i <= Math.floor((x + r) / SCS); i++) for (let j = Math.floor((z - r) / SCS); j <= Math.floor((z + r) / SCS); j++) { const a = SCOL.get(i + ',' + j); if (a) for (const b of a) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && (y == null || y < b.y1)) return b; } return null; }
function house(t, x, z, w, d, fl, door, R, solid, kind) { const H = fl * 3.2, y = t.h, th = .35, g = 1, hs = { x, z, w, d, fl, door, solid, c:WALLC[Math.floor(R() * WALLC.length)], rc:ROOFC[Math.floor(R() * ROOFC.length)], H };
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2; t.houses.push(hs);
  if (solid) { addStatic(x0, z0, x1, z1, y + H); return hs; }
  const wall = (a, b, c, e) => addStatic(a, b, c, e, y + H);
  if (door === '-z') { wall(x0, z0, x - g, z0 + th); wall(x + g, z0, x1, z0 + th); } else wall(x0, z0, x1, z0 + th);
  if (door === '+z') { wall(x0, z1 - th, x - g, z1); wall(x + g, z1 - th, x1, z1); } else wall(x0, z1 - th, x1, z1);
  if (door === '-x') { wall(x0, z0, x0 + th, z - g); wall(x0, z + g, x0 + th, z1); } else wall(x0, z0, x0 + th, z1);
  if (door === '+x') { wall(x1 - th, z0, x1, z - g); wall(x1 - th, z + g, x1, z1); } else wall(x1 - th, z0, x1, z1);
  const nx = door === '+x' ? 1 : door === '-x' ? -1 : 0, nz = door === '+z' ? 1 : door === '-z' ? -1 : 0, half = nx ? w / 2 : d / 2, span = nx ? d : w;
  const spot = (k, back, off) => { const lx = x - nx * (half - back) + (nz ? off : 0), lz = z - nz * (half - back) + (nx ? off : 0); const id = 't' + t.id + ':' + t.loot.length; t.loot.push({ id, x:lx, z:lz, y, k }); addStatic(lx - .45, lz - .45, lx + .45, lz + .45, y + 1.8, 'loot'); };
  spot(kind || 'armadio', 1, (R() - .5) * (span - 3)); if (R() < .5) spot('cassa', half * .9, (R() < .5 ? -1 : 1) * (span / 2 - 1.3)); return hs; }
function townCar(t, x, z, a) { const id = 't' + t.id + ':' + t.loot.length; t.loot.push({ id, x, z, y:t.h, k:'auto', a }); t.cars.push({ x, z, a }); const ca = Math.abs(Math.cos(a)) > .5; addStatic(x - (ca ? 2.1 : 1), z - (ca ? 1 : 2.1), x + (ca ? 2.1 : 1), z + (ca ? 1 : 2.1), t.h + 1.6, 'car'); }
function layoutCity(t, R) { const C = [-65, -39, -13, 13, 39, 65]; let shop = 0; t.streets = [];
  for (const s of [-78, -52, -26, 0, 26, 52, 78]) { t.streets.push([s, 'x']); t.streets.push([s, 'z']); }
  for (const bx of C) for (const bz of C) { if (Math.hypot(bx, bz) > 76) continue; if (bx === -13 && bz === -13) continue; const X = t.x + bx, Z = t.z + bz;
    if (R() < .42) { const w = 13 + R() * 4, d = 13 + R() * 4; house(t, X, Z, w, d, 3 + Math.floor(R() * 4), '-z', R, true); continue; }
    for (const [ox, oz] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]]) { if (R() < .15) continue; const door = R() < .5 ? (ox < 0 ? '-x' : '+x') : (oz < 0 ? '-z' : '+z'); house(t, X + ox, Z + oz, 7.6, 7.6, 1 + Math.floor(R() * 2), door, R, false, !shop && R() < .2 ? (shop = 1, 'negozio') : null); } }
  for (let i = 0; i < 16; i++) { const s = [-52, -26, 0, 26, 52][Math.floor(R() * 5)], along = (R() - .5) * 140, ax = R() < .5; const x = t.x + (ax ? along : s + (R() < .5 ? -2 : 2)), z = t.z + (ax ? s + (R() < .5 ? -2 : 2) : along); if (Math.hypot(x - t.x, z - t.z) > 74 || staticAt(x, z, 2.6)) continue; townCar(t, x, z, ax ? 0 : Math.PI / 2); } }
function layoutVillage(t, R) { t.streets = [[0, 'x'], [0, 'z']];
  for (let k = -t.r + 9; k <= t.r - 9; k += 13) { if (Math.abs(k) < 9) continue; for (const sd of [-1, 1]) { if (R() < .28) continue; const w = 7 + R() * 3, d = 7 + R() * 2;
      house(t, t.x + k, t.z + sd * (d / 2 + 5), w, d, 1 + (R() < .3 ? 1 : 0), sd > 0 ? '-z' : '+z', R, false); if (R() < .5) continue; house(t, t.x + sd * (d / 2 + 5), t.z + k, d, w, 1 + (R() < .3 ? 1 : 0), sd > 0 ? '-x' : '+x', R, false); } }
  for (let i = 0; i < 4; i++) { const ax = R() < .5, along = (R() - .5) * t.r * 1.6, x = t.x + (ax ? along : (R() < .5 ? -2 : 2)), z = t.z + (ax ? (R() < .5 ? -2 : 2) : along); if (staticAt(x, z, 2.6)) continue; townCar(t, x, z, ax ? 0 : Math.PI / 2); } }
function genTowns() { TOWNS.length = 0; SCOL.clear(); const R = mulberry(SEED * 13 + 5); let ci = 0, vi = 0;
  for (const city of [true, true, false, false, false, false, false, false, false, false, false]) for (let k = 0; k < 500; k++) { const a = R() * TAU, d = city ? 330 + R() * 450 : 170 + R() * 1050, x = Math.cos(a) * d, z = Math.sin(a) * d, h = baseH(x, z), r = city ? 84 : 44;
    if (h < WL + 1.5 || h > 11 || Math.abs(x) > HALF - 200 || Math.abs(z) > HALF - 200) continue; if (TOWNS.some(t => Math.hypot(t.x - x, t.z - z) < t.r + r + 120)) continue;
    const t = { id:TOWNS.length, x, z, h:Math.max(h, WL + 1.8), r, city, n:city ? TNC[ci++] : TNV[vi++], houses:[], loot:[], cars:[] }; TOWNS.push(t); city ? layoutCity(t, R) : layoutVillage(t, R); break; } }
const RAIDS = [];
function genRaids() { RAIDS.length = 0; const R = mulberry(SEED * 17 + 11); let n = 0;
  while (RAIDS.length < 5 && n++ < 6000) { const i = RAIDS.length, a = R() * TAU, d = 220 + i * 150 + R() * 140, x = Math.cos(a) * d, z = Math.sin(a) * d, h = baseH(x, z);
    if (h < WL + 1.4 || h > 14) continue; if (RAIDS.some(o => Math.hypot(o.x - x, o.z - z) < 150) || OUT.some(o => Math.hypot(o.x - x, o.z - z) < 90) || TOWNS.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 60)) continue; RAIDS.push({ id:i, x, z, h }); } }
function genWorld() { genTowns(); genOutposts(); genRaids(); genMissions(); }
function hgt(x, z) { if (x > 4000) return 0; let h = baseH(x, z); const d = Math.hypot(x, z); if (d < 100) h = lerp(3, h, smooth((d - 62) / 38));
  for (let i = 0; i < OUT.length; i++) { const o = OUT[i], dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < 1600) h = lerp(o.h, h, smooth((Math.sqrt(dx * dx + dz * dz) - 24) / 16)); }
  for (let i = 0; i < MISS.length; i++) { const o = MISS[i], dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < 2500) h = lerp(o.h, h, smooth((Math.sqrt(dx * dx + dz * dz) - 30) / 20)); }
  for (let i = 0; i < RAIDS.length; i++) { const o = RAIDS[i], dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < 1156) h = lerp(o.h, h, smooth((Math.sqrt(dx * dx + dz * dz) - 20) / 14)); }
  for (let i = 0; i < TOWNS.length; i++) { const t = TOWNS[i], dx = x - t.x, dz = z - t.z, q = t.r + 24; if (dx * dx + dz * dz < q * q) h = lerp(t.h, h, smooth((Math.sqrt(dx * dx + dz * dz) - t.r) / 24)); } return h; }
const wet = (x, z) => hgt(x, z) < WL - .5;
/* altezza a cui sta un personaggio: sul terreno, o a galla se l'acqua è profonda */
const standY = (x, z) => Math.max(hgt(x, z), WL - 1.05);

/* Natura: alberi, pini, rocce, cespugli e casse; generata a caso ma sempre uguale per lo stesso mondo */
const NC = new Map();
const NT = { albero:{ hp:5, r:.5, res:'legno' }, pino:{ hp:5, r:.45, res:'legno' }, roccia:{ hp:7, r:1.05, res:'pietra' }, cespo:{ deco:1 }, cassa:{ r:.6, box:1 } };
function chunkData(cx, cz) { const k = cx + ',' + cz; let d = NC.get(k); if (d) return d; d = [];
  for (let n = 0; n < 34; n++) { const x = (cx + hash(cx, cz, n * 3 + SEED)) * CH, z = (cz + hash(cx, cz, n * 3 + 1 + SEED)) * CH, r = hash(cx, cz, n * 3 + 2 + SEED);
    if (Math.abs(x) > HALF - 50 || Math.abs(z) > HALF - 50) continue; const y = hgt(x, z); if (y < WL + .4) continue; const db = Math.hypot(x, z); if (db < 40) continue;
    if (OUT.some(o => Math.hypot(o.x - x, o.z - z) < 27) || RAIDS.some(o => Math.hypot(o.x - x, o.z - z) < 24) || MISS.some(o => Math.hypot(o.x - x, o.z - z) < 34) || TOWNS.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 6)) continue; const dens = fbm(x / 110, z / 110, SEED + 21); let t = null;
    if (y > 19) t = r < .22 ? 'roccia' : null; else if (r < dens * 1.15 - .2) t = y > 8 || dens > .63 ? 'pino' : 'albero'; else if (r > (db < 140 ? .86 : .945)) t = 'roccia'; else if (r > .78) t = 'cespo';
    if (!t) continue; const id = k + ':' + n; d.push({ id, x, z, y, t, s:.8 + hash(cx, cz, n + 99) * .55, hp:NT[t].hp || 1, cut:!!(S && S.cut[id] != null) }); }
  if (hash(cx, cz, SEED + 555) < .17) { const x = (cx + .2 + hash(cx, cz, SEED + 556) * .6) * CH, z = (cz + .2 + hash(cx, cz, SEED + 557) * .6) * CH, y = hgt(x, z), id = k + ':c';
    if (y > WL + .5 && Math.hypot(x, z) > 70 && !TOWNS.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 8) && Math.abs(x) < HALF - 60 && Math.abs(z) < HALF - 60) d.push({ id, x, z, y, t:'cassa', s:1, hp:1, cut:!!(S && S.open[id]) }); }
  NC.set(k, d); if (NC.size > 1600) { for (const kk of NC.keys()) { NC.delete(kk); if (NC.size < 1200) break; } } return d; }
function natAround(x, z, r, f) { const cx0 = Math.floor((x - r) / CH), cx1 = Math.floor((x + r) / CH), cz0 = Math.floor((z - r) / CH), cz1 = Math.floor((z + r) / CH);
  for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) { const d = chunkData(cx, cz); for (let i = 0; i < d.length; i++) { const n = d[i]; if (!n.cut && !NT[n.t].deco && f(n) === false) return; } } }

/* Costruzioni: una per casella; il falò occupa le 9 caselle centrali */
const B = new Map(), bk = (i, j) => i + ',' + j, cellOf = v => Math.round(v / G);
let hitB = null, hitN = null;
/* kind: 'p' eroe (passa dai cancelli), 't' truppe (scavalcano le costruzioni), 'm' mostri (bloccati da tutto) */
function blocked(x, z, r, kind) { hitB = null; hitN = null;
  if (x < 4000 && (Math.abs(x) > HALF - 20 || Math.abs(z) > HALF - 20)) return true;
  if (kind !== 't') { const i0 = cellOf(x - r), i1 = cellOf(x + r), j0 = cellOf(z - r), j1 = cellOf(z + r);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const b = B.get(bk(i, j)); if (!b || b.d.trap || (b.d.gate && kind === 'p')) continue; const h = G / 2;
      if (Math.abs(x - i * G) < h + r && Math.abs(z - j * G) < h + r) { hitB = b; return true; } } }
  if (kind !== 'h') { const sb = staticAt(x, z, r); if (sb) { hitN = sb; return true; } }
  natAround(x, z, r + 1.6, n => { if (Math.hypot(n.x - x, n.z - z) < NT[n.t].r * n.s + r) { hitN = n; return false; } });
  return !!hitN; }
let moveBlk = false;
function moveXZ(e, dx, dz, r, kind) { moveBlk = false; let hb = null;
  if (blocked(e.x, e.z, r * .6, kind)) { e.x += dx; e.z += dz; return null; }
  if (!blocked(e.x + dx, e.z, r, kind)) e.x += dx; else { moveBlk = true; hb = hitB; }
  if (!blocked(e.x, e.z + dz, r, kind)) e.z += dz; else { moveBlk = true; hb = hb || hitB; }
  return hb; }
