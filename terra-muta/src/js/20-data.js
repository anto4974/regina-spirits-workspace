/* ================= DATI: materiali, oggetti, armi, costruzioni, mercenari, palazzo, salvataggio ================= */
const RES = { legno:1, pietra:1, ferro:1, oro:1 }, RESN = { legno:'Legno', pietra:'Pietra', ferro:'Ferro', oro:'Oro' };
/* oggetti dello zaino: k = tipo; st = quanti per casella; v = valore in oro */
const IT = {
  chiodi:{ n:'Chiodi', k:'pezzo', st:99, v:2, d:'Servono per le costruzioni migliorate.' }, ingranaggi:{ n:'Ingranaggi', k:'pezzo', st:99, v:4, d:'Meccanismi per torrette e mortai.' },
  polvere:{ n:'Polvere da sparo', k:'pezzo', st:99, v:4, d:'Per cannoni, mortai e munizioni.' }, circuiti:{ n:'Circuiti', k:'pezzo', st:99, v:10, d:'Elettronica: torrette élite ed elicottero.' }, piastre:{ n:'Piastre d\'acciaio', k:'pezzo', st:99, v:8, d:'Corazze per muri, torri e soldati.' },
  am_leg:{ n:'Munizioni leggere', k:'ammo', st:300, v:.3, d:'Pistola, revolver, mitraglietta.' }, am_pal:{ n:'Cartucce', k:'ammo', st:100, v:.8, d:'Fucile a pompa.' }, am_fuc:{ n:'Munizioni da fucile', k:'ammo', st:300, v:.5, d:'Fucile d\'assalto e mitragliatrice.' }, am_cec:{ n:'Munizioni da cecchino', k:'ammo', st:60, v:2, d:'Fucile di precisione.' },
  frecce:{ n:'Frecce', k:'ammo', st:99, v:.4, d:'Per arco e balestra.' },
  benda:{ n:'Benda', k:'cura', st:10, hp:35, v:8, d:'Cura 35 vita.' }, medikit:{ n:'Medikit', k:'cura', st:5, hp:100, v:25, d:'Cura tutta la vita.' },
  mazza:{ n:'Mazza chiodata', k:'mischia', v:20, g:{ melee:1, dmg:20, cd:.48, rng:2.6, cone:.3, vis:'bat' } }, coltello:{ n:'Coltello', k:'mischia', v:40, g:{ melee:1, dmg:13, cd:.24, rng:2.1, cone:.4, vis:'knife' } },
  spada:{ n:'Spada', k:'mischia', v:120, g:{ melee:1, dmg:27, cd:.45, rng:2.9, cone:.2, vis:'sword' } }, ascia:{ n:'Ascia', k:'mischia', v:90, g:{ melee:1, dmg:30, cd:.62, rng:2.6, cone:.3, wood:2, vis:'axe' } },
  martello:{ n:'Martello da guerra', k:'mischia', v:200, g:{ melee:1, dmg:44, cd:.95, rng:2.9, cone:-.2, kb:3, stone:2, vis:'hammer' } }, lancia:{ n:'Lancia', k:'mischia', v:150, g:{ melee:1, dmg:24, cd:.55, rng:4.3, cone:.75, vis:'spear' } },
  katana:{ n:'Katana', k:'mischia', v:260, g:{ melee:1, dmg:24, cd:.28, rng:2.9, cone:.25, vis:'katana' } }, sega:{ n:'Mazza sega', k:'mischia', v:110, g:{ melee:1, dmg:28, cd:.55, rng:2.7, cone:.3, vis:'saw' } },
  arco:{ n:'Arco', k:'arma', v:50, g:{ dmg:20, cd:.5, mag:0, am:'frecce', arrow:1, spd:46, vis:'bow' } }, xbow:{ n:'Balestra', k:'arma', v:160, g:{ dmg:46, cd:1, mag:0, am:'frecce', arrow:1, spd:62, pierce:1, vis:'xbow' } },
  pistola:{ n:'Pistola', k:'arma', v:60, g:{ dmg:15, cd:.24, mag:12, rl:1.1, spr:.012, am:'am_leg', vis:'pistol' } }, revolver:{ n:'Revolver', k:'arma', v:140, g:{ dmg:40, cd:.55, mag:6, rl:1.7, spr:.006, am:'am_leg', vis:'pistol' } },
  smg:{ n:'Mitraglietta', k:'arma', v:190, g:{ dmg:9, cd:.075, mag:32, rl:1.4, spr:.034, am:'am_leg', auto:1, vis:'smg' } }, pompa:{ n:'Fucile a pompa', k:'arma', v:230, g:{ dmg:12, cd:.8, mag:6, rl:2.2, spr:.075, am:'am_pal', pel:8, vis:'shotgun' } },
  ak:{ n:'Fucile d\'assalto', k:'arma', v:330, g:{ dmg:16, cd:.11, mag:30, rl:1.8, spr:.02, am:'am_fuc', auto:1, vis:'rifle' } }, lmg:{ n:'Mitragliatrice', k:'arma', v:520, g:{ dmg:14, cd:.08, mag:80, rl:3.2, spr:.04, am:'am_fuc', auto:1, vis:'lmg' } },
  cecchino:{ n:'Fucile di precisione', k:'arma', v:460, g:{ dmg:125, cd:1.1, mag:5, rl:2.4, spr:.001, am:'am_cec', zoom:1, vis:'sniper' } }
};
const RAR = [{ n:'Comune', c:'#cfd6e2', k:1 }, { n:'Raro', c:'#4fb3ff', k:1.2 }, { n:'Epico', c:'#b26bff', k:1.45 }];
const isWeap = id => IT[id] && (IT[id].k === 'arma' || IT[id].k === 'mischia');
/* costruzioni: 3 gradi (semplice, corazzato, élite). c = costo per piazzare, up = costo per salire di grado, pl = livello del palazzo che serve */
const TIER = ['semplice', 'corazzato', 'élite'], TMUL = { hp:[1, 2.1, 3.6], dmg:[1, 1.6, 2.5], rate:[1, 1.15, 1.35], rng:[0, 2, 4] };
const BD = {
  staccionata:{ n:['Staccionata con spuntoni', 'Staccionata corazzata', 'Staccionata élite'], c:{ legno:8 }, up:[{ legno:12, chiodi:4 }, { ferro:8, chiodi:8, piastre:1 }], hp:170, thorn:7, low:1, d:'Bassa e con le punte: chi la colpisce si ferisce.' },
  muro:{ n:['Muro di legno', 'Muro di pietra', 'Muro d\'acciaio'], c:{ legno:12 }, up:[{ pietra:20, legno:5 }, { ferro:14, pietra:10, piastre:2 }], hp:280, d:'Blocca i mostri.' },
  cancello:{ n:['Cancello', 'Cancello rinforzato', 'Cancello blindato'], c:{ legno:18, ferro:3 }, up:[{ pietra:16, ferro:6, chiodi:4 }, { ferro:16, piastre:2 }], hp:420, gate:1, d:'Tu e le truppe passate, i mostri no.' },
  punte:{ n:['Trappola a punte', 'Trappola corazzata', 'Trappola élite'], c:{ legno:10, ferro:1 }, up:[{ ferro:6, chiodi:6 }, { ferro:12, piastre:1, ingranaggi:2 }], hp:160, trap:1, dmg:9, d:'Ferisce e rallenta chi ci passa sopra.' },
  balestra:{ n:['Torre arciere', 'Torre balestra', 'Torre balestra élite'], c:{ legno:26, pietra:8 }, up:[{ legno:30, ferro:8, chiodi:6 }, { ferro:20, ingranaggi:4, piastre:2 }], hp:300, tur:{ dmg:15, rng:23, rate:1.1, k:'freccia' }, d:'Tira frecce lontano.' },
  mitra:{ n:['Mitragliatrice semplice', 'Mitragliatrice corazzata', 'Mitragliatrice élite'], c:{ pietra:20, ferro:16, oro:40 }, up:[{ ferro:20, ingranaggi:4, piastre:2 }, { ferro:30, circuiti:3, piastre:3 }], hp:380, tur:{ dmg:6, rng:21, rate:6.5, k:'colpo' }, d:'Torretta automatica a raffica.', w:2 },
  fiamme:{ n:['Lanciafiamme semplice', 'Lanciafiamme corazzato', 'Lanciafiamme élite'], c:{ ferro:20, polvere:6, oro:60 }, up:[{ ferro:20, polvere:8, piastre:2 }, { ferro:30, circuiti:2, polvere:12 }], hp:420, tur:{ dmg:5, rng:9, rate:7, k:'fuoco' }, d:'Brucia i gruppi da vicino.', w:3 },
  mortaio:{ n:['Mortaio semplice', 'Mortaio corazzato', 'Mortaio élite'], c:{ pietra:30, ferro:24, polvere:6, oro:70 }, up:[{ ferro:24, polvere:10, ingranaggi:4 }, { ferro:36, circuiti:3, polvere:16 }], hp:400, tur:{ dmg:38, rng:48, min:9, rate:.33, k:'mortaio', splash:4.6 }, d:'Colpi a parabola da molto lontano.', w:4 },
  cannone:{ n:['Cannone semplice', 'Cannone corazzato', 'Cannone élite'], c:{ pietra:36, ferro:30, polvere:4, oro:80 }, up:[{ ferro:30, polvere:8, piastre:2 }, { ferro:40, circuiti:2, piastre:4 }], hp:520, tur:{ dmg:46, rng:30, rate:.45, k:'palla', splash:3.6 }, d:'Esplode e colpisce i gruppi.', w:5 },
  caserma:{ n:['Caserma', 'Caserma grande', 'Fortezza dei mercenari'], c:{ legno:50, pietra:25 }, up:[{ pietra:40, ferro:10 }, { pietra:60, ferro:30, piastre:2 }], hp:600, troops:4, d:'+4 posti per i mercenari (+2 a ogni grado).' },
  palazzo:{ n:['Palazzo'], hp:1, core:1 }, armeria:{ n:['Armeria'], hp:1, core:1 }
};
const BORDER = ['staccionata', 'muro', 'cancello', 'punte', 'balestra', 'mitra', 'fiamme', 'mortaio', 'cannone', 'caserma'];
const bName = b => BD[b.t].n[Math.min(b.lvl, BD[b.t].n.length) - 1];
/* mercenari: linee con promozioni (come in Stick War) */
const LINES = {
  spada:{ e:'spada', tiers:[{ n:'Spadaccino', hp:140, dmg:13, rng:1.6, rate:1.05, spd:4.6 }, { n:'Spadaccino corazzato', hp:270, dmg:19, rng:1.7, rate:1.1, spd:4.4, sh:0xc9d1dc }, { n:'Soldato romano', hp:440, dmg:29, rng:1.8, rate:1.2, spd:4.6, sh:0xd23a3a }], c:{ oro:45 }, up:[{ oro:220, ferro:20, piastre:2, pl:2 }, { oro:520, ferro:40, piastre:5, pl:3 }], m:'ba', d:'Corpo a corpo, regge tanti colpi.' },
  tiro:{ e:'arco', tiers:[{ n:'Arciere', hp:80, dmg:9, rng:16, rate:1.15, spd:4.4, proj:1 }, { n:'Balestriere', hp:105, dmg:17, rng:19, rate:1, spd:4.4, proj:1 }, { n:'Soldato con pistola', hp:130, dmg:14, rng:18, rate:1.9, spd:4.6, gun:1 }], c:{ oro:55 }, up:[{ oro:200, legno:30, chiodi:6, pl:2 }, { oro:450, ferro:30, polvere:8, pl:3 }],
    br:{ cecchino:{ n:'Cecchino', hp:130, dmg:75, rng:36, rate:.5, spd:4.3, gun:1 }, mitragliere:{ n:'Mitragliere', hp:180, dmg:8, rng:18, rate:7, spd:4, gun:1 }, assalto:{ n:'Soldato d\'assalto', hp:210, dmg:16, rng:16, rate:3.6, spd:4.8, gun:1 } }, brc:{ oro:800, ferro:50, circuiti:3, pl:4 }, m:'ra', d:'Colpisce da lontano.' },
  raccoglitore:{ e:'piccone', tiers:[{ n:'Raccoglitore', hp:60, spd:4.3, job:1 }], c:{ oro:35 }, up:[], m:'roh', d:'Porta legno e pietra al palazzo da solo.' },
  cane:{ e:'cane', tiers:[{ n:'Cane da guardia', hp:85, dmg:10, rng:1.4, rate:1.3, spd:7.2 }], c:{ oro:60 }, up:[], m:'dog', h:.95, d:'Velocissimo, morde i corridori.', w:3 }
};
const PALD = { n:'Compagno', hp:170, dmg:12, rng:18, rate:1.9, spd:5.2, gun:1 }, PALF = { n:'Compagno', hp:280, dmg:20, rng:1.9, rate:1.4, spd:5.6 };
const BRN = { cecchino:'Cecchino', mitragliere:'Mitragliere', assalto:'Soldato d\'assalto' };
/* mostri */
const MD = {
  base:{ n:'Errante', m:'zb', hp:42, dmg:8, spd:2.4, r:.42, h:1.8, oro:4 },
  corridore:{ n:'Corridore', m:'za', hp:28, dmg:6, spd:4.8, r:.4, h:1.72, oro:4 },
  bruto:{ n:'Bruto', m:'zc', hp:140, dmg:17, spd:1.8, r:.65, h:2.05, oro:10, bld:2 },
  sputo:{ n:'Sputatore', m:'zr', hp:46, dmg:9, spd:2.1, r:.42, h:1.8, oro:7, rng:13 },
  gigante:{ n:'Gigante', m:'zc', hp:1500, dmg:42, spd:1.55, r:1.4, h:4.8, oro:120, bld:3, boss:1 },
  regina:{ n:'Regina', m:'zr', hp:1900, dmg:16, spd:1.6, r:1.3, h:4.3, oro:160, boss:1, rng:16, queen:1 }
};
const UPG = {
  vita:{ n:'Vita dell\'eroe', e:'cuore', d:'+25 vita massima', max:6, c:l => ({ oro:50 + 40 * l }) },
  mazza:{ n:'Braccia forti', e:'mazza', d:'+25% danno in mischia, più materiale a colpo', max:5, c:l => ({ oro:45 + 35 * l, ferro:l * 3 }) },
  armi:{ n:'Mira da tiratore', e:'ak', d:'+15% danno di tutte le tue armi da fuoco', max:5, c:l => ({ oro:60 + 45 * l, polvere:2 + l * 2 }) },
  zaino:{ n:'Zaino più grande', e:'zaino', d:'+6 caselle nello zaino', max:3, c:l => ({ oro:80 + 70 * l, legno:20 }) },
  torri:{ n:'Torri affilate', e:'balestra', d:'+12% danno di tutte le torri', max:6, c:l => ({ oro:70 + 50 * l, ingranaggi:1 + l }) },
  truppe:{ n:'Addestramento', e:'spada', d:'+15% vita e danno dei mercenari', max:5, c:l => ({ oro:70 + 50 * l }) },
  raccolta:{ n:'Attrezzi da lavoro', e:'piccone', d:'Raccoglitori più veloci e carichi più grandi', max:4, c:l => ({ oro:50 + 40 * l, ferro:l * 4 }) }
};
/* palazzo: si migliora con materiali oppure superando ondate. hp = vita, terr = raggio del territorio, cap = posti mercenari in più */
const PAL = [null, { hp:1500, terr:32, cap:0 }, { hp:2600, terr:42, cap:2, c:{ legno:160, pietra:110, ferro:20, chiodi:10 }, w:3 }, { hp:4200, terr:53, cap:4, c:{ legno:280, pietra:240, ferro:60, piastre:4, ingranaggi:6 }, w:7 }, { hp:6400, terr:65, cap:6, c:{ pietra:420, ferro:120, piastre:10, circuiti:4 }, w:12 }, { hp:9500, terr:78, cap:8, c:{ pietra:600, ferro:220, piastre:18, circuiti:10 }, w:18 }];
const PALN = ['', 'Casa di guardia', 'Palazzo', 'Palazzo fortificato', 'Castello', 'Cittadella'];
const DIFF = {
  facile:{ n:'Facile', d:'Mostri deboli e più oro.', hp:.7, dm:.6, k:.75, gold:1.3 },
  normale:{ n:'Normale', d:'L\'esperienza giusta.', hp:1, dm:1, k:1, gold:1 },
  difficile:{ n:'Difficile', d:'Orde grosse e cattive.', hp:1.3, dm:1.25, k:1.2, gold:.9 },
  incubo:{ n:'Incubo', d:'Solo per chi non dorme.', hp:1.7, dm:1.5, k:1.45, gold:.8 }
};
const HEROES = { lisa:{ n:'Lisa', m:'ro', alt:'kn', pal:'Antonio' }, antonio:{ n:'Antonio', m:'kn', alt:'ro', pal:'Lisa' } };
/* armeria: cosa si compra */
const SHOP = [['coltello', 1, { oro:40 }], ['spada', 1, { oro:120, ferro:6 }], ['ascia', 1, { oro:90 }], ['lancia', 1, { oro:150, ferro:8 }], ['martello', 1, { oro:200, ferro:15 }], ['katana', 1, { oro:260, ferro:10, piastre:1 }], ['arco', 1, { oro:50 }], ['xbow', 1, { oro:160, ferro:6 }], ['frecce', 30, { oro:12 }], ['pistola', 1, { oro:60 }], ['revolver', 1, { oro:140 }], ['smg', 1, { oro:190, ferro:6 }], ['pompa', 1, { oro:230, ferro:8 }], ['ak', 1, { oro:330, ferro:14 }], ['cecchino', 1, { oro:460, ferro:12 }], ['lmg', 1, { oro:520, ferro:24 }],
  ['am_leg', 60, { oro:18 }], ['am_pal', 20, { oro:16 }], ['am_fuc', 60, { oro:28 }], ['am_cec', 10, { oro:22 }], ['benda', 3, { oro:24 }], ['medikit', 1, { oro:30 }],
  ['chiodi', 10, { oro:30, ferro:2 }], ['polvere', 5, { oro:30 }], ['ingranaggi', 3, { oro:28, ferro:3 }], ['piastre', 2, { oro:40, ferro:6 }], ['circuiti', 1, { oro:60 }]];

/* raid: eventi speciali sulla mappa, si sbloccano uno dopo l'altro */
const RAIDD = [
  { n:'Deposito militare', k:'difendi', t:60, req:s => s.wave >= 2, rq:'Supera la prima ondata', d:'Resisti 60 secondi dentro il cerchio mentre arrivano i mostri.' },
  { n:'Convoglio perduto', k:'elimina', req:s => !!(s.raid[0] && s.raid[0].done), rq:'Completa il Deposito militare', d:'Tre assalti uno dopo l\'altro: eliminali tutti.' },
  { n:'Nido della regina', k:'boss', boss:'regina', req:s => s.pal.lvl >= 2, rq:'Palazzo al livello 2', d:'Abbatti la regina, che sputa da lontano e chiama rinforzi.' },
  { n:'Laboratorio abbandonato', k:'difendi', t:90, req:s => !!(s.raid[2] && s.raid[2].done), rq:'Completa il Nido della regina', d:'Resisti 90 secondi: arrivano anche i bruti.' },
  { n:'Fortezza dei bruti', k:'boss', boss:'gigante', n2:2, req:s => s.pal.lvl >= 3 && !!(s.raid[3] && s.raid[3].done), rq:'Palazzo al livello 3 e Laboratorio completato', d:'Due giganti con i loro bruti.' }
];
const SAVE = 'terra-muta-orde3', BEST = 'terra-muta-orde-best';
let S = null;
function fresh(diff, hero, prep) { const inv = Array(24).fill(null); inv[0] = { id:'frecce', n:48 }; inv[1] = { id:'benda', n:2 }; inv[2] = { id:'pistola', r:0, m:12 }; inv[3] = { id:'am_leg', n:36 };
  return { v:3, seed:(Math.random() * 1e9) | 0, diff, hero, prep, wave:1, phase:'prep', timer:prep * 60, res:{ legno:60, pietra:30, ferro:5, oro:120 }, pal:{ lvl:1, hp:PAL[1].hp }, blds:[], troops:[], up:{}, out:{}, cut:{}, open:{}, order:'difendi', target:-1, kills:0, px:0, pz:10, time:0,
    inv, eq:{ m:{ id:'mazza', r:0 }, r:{ id:'arco', r:0, m:0 } }, pr:'retro', pm:'segui', pp:null, raid:{}, mis:{}, mt:{ spada:0, tiro:0, br:null }, veh:[{ k:'auto', x:12, z:-12, a:0 }], tips:0 }; }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); return s && s.v === 3 ? s : null; } catch (e) { return null; } }
const best = () => { try { return JSON.parse(localStorage.getItem(BEST) || '{"wave":0}'); } catch (e) { return { wave:0 }; } };
function persist() { if (!S || S.phase === 'fine') return; S.blds = BLIST.map(b => ({ i:b.i, j:b.j, t:b.t, lvl:b.lvl, hp:Math.round(b.hp) }));
  S.troops = TRP.filter(u => !u.pal && !u.dead).map(u => ({ t:u.t, hp:Math.round(u.hp) })); S.px = MIS ? MIS.m.dx : P.x; S.pz = MIS ? MIS.m.dz : P.z; S.veh = VEH.map(v => ({ k:v.k, x:v.x, z:v.z, a:v.a }));
  try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} }
const up = k => S.up[k] || 0;
const terr = () => PAL[S.pal.lvl].terr;
const palMax = () => PAL[S.pal.lvl].hp;
const outSt = o => S.out[o.id] || (S.out[o.id] = { st:'inf', lvl:o.lvl0, back:0 });
/* zaino */
const invSize = () => 24 + 6 * up('zaino');
function invFix() { while (S.inv.length < invSize()) S.inv.push(null); }
const countItem = id => S.inv.reduce((s, it) => s + (it && it.id === id && it.n ? it.n : 0), 0);
function addItem(id, n, r) { invFix(); const d = IT[id]; if (isWeap(id)) { for (let q = 0; q < (n || 1); q++) { const i = S.inv.indexOf(null); if (i < 0) { toast('Zaino pieno!'); return false; } S.inv[i] = { id, r:r || 0, m:d.g.mag || 0 }; } invDirty = true; return true; }
  let left = n; for (const it of S.inv) if (it && it.id === id && it.n < d.st) { const k = Math.min(left, d.st - it.n); it.n += k; left -= k; if (!left) break; }
  while (left > 0) { const i = S.inv.indexOf(null); if (i < 0) { toast('Zaino pieno: ' + left + ' ' + d.n + ' lasciati a terra'); invDirty = true; return false; } const k = Math.min(left, d.st); S.inv[i] = { id, n:k }; left -= k; } invDirty = true; return true; }
function takeItem(id, n) { if (countItem(id) < n) return false; for (let i = S.inv.length - 1; i >= 0 && n > 0; i--) { const it = S.inv[i]; if (it && it.id === id && it.n) { const k = Math.min(n, it.n); it.n -= k; n -= k; if (!it.n) S.inv[i] = null; } } invDirty = true; return true; }
/* costi misti: materiali e pezzi dello zaino */
const have = k => RES[k] ? S.res[k] : countItem(k);
const canPay = c => Object.keys(c).every(k => k === 'pl' || have(k) >= c[k]);
function pay(c) { if (!canPay(c)) return false; for (const k in c) { if (k === 'pl') continue; if (RES[k]) S.res[k] -= c[k]; else takeItem(k, c[k]); } resDirty = true; return true; }
function give(k, n) { if (!n) return; if (!RES[k]) { addItem(k, n); return; } S.res[k] = (S.res[k] || 0) + n; resDirty = true; bumpRes(k); }
const nameOf = k => RES[k] ? RESN[k] : IT[k] ? IT[k].n : k;
const costHTML = c => Object.keys(c).filter(k => c[k] && k !== 'pl').map(k => '<span class="cost' + (have(k) < c[k] ? ' no' : '') + '"><img class="ic" src="' + ICON(k) + '" alt="' + nameOf(k) + '">' + c[k] + '</span>').join(' ') + (c.pl ? ' <span class="cost' + (S.pal.lvl < c.pl ? ' no' : '') + '">🏰' + c.pl + '</span>' : '') || 'gratis';
const costTxt = c => Object.keys(c).filter(k => c[k] && k !== 'pl').map(k => c[k] + ' ' + nameOf(k).toLowerCase()).join(', ');
const scaleC = (c, k) => { const o = {}; for (const r in c) if (r !== 'pl') o[r] = Math.ceil(c[r] * k); return o; };
const troopCap = () => 3 + PAL[S.pal.lvl].cap + BLIST.filter(b => b.t === 'caserma').reduce((s, b) => s + 4 + 2 * (b.lvl - 1), 0);
