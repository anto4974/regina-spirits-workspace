/* ================= DATI: costruzioni, truppe, mostri, potenziamenti, salvataggio ================= */
const RES = { legno:'🪵', pietra:'🪨', ferro:'⚙️', oro:'🪙' }, RESN = { legno:'legno', pietra:'pietra', ferro:'ferro', oro:'oro' };
/* costruzioni: c = costo, hp = vita, w = ondata da cui si sblocca */
const BD = {
  muro:{ n:'Muro di legno', e:'🪵', c:{ legno:12 }, hp:260, d:'Blocca i mostri. Economico.' },
  pietra:{ n:'Muro di pietra', e:'🧱', c:{ pietra:16, legno:4 }, hp:720, d:'Molto più resistente.', w:2 },
  cancello:{ n:'Cancello', e:'🚪', c:{ legno:18, ferro:3 }, hp:420, gate:1, d:'Tu passi, i mostri no.' },
  punte:{ n:'Trappola a punte', e:'📌', c:{ legno:10, ferro:1 }, hp:160, trap:1, dmg:9, d:'Ferisce chi ci cammina sopra.' },
  balestra:{ n:'Torre balestra', e:'🏹', c:{ legno:26, pietra:8 }, hp:300, tur:{ dmg:15, rng:23, rate:1.1, k:'freccia' }, d:'Tira frecce a chi si avvicina.' },
  mitra:{ n:'Mitragliatrice', e:'🔫', c:{ pietra:20, ferro:16, oro:40 }, hp:380, tur:{ dmg:6, rng:21, rate:6.5, k:'colpo' }, d:'Raffiche velocissime.', w:3 },
  cannone:{ n:'Cannone', e:'💣', c:{ pietra:36, ferro:30, oro:80 }, hp:520, tur:{ dmg:46, rng:30, rate:.45, k:'palla', splash:3.6 }, d:'Esplode e colpisce i gruppi.', w:5 },
  caserma:{ n:'Caserma', e:'⛺', c:{ legno:50, pietra:25 }, hp:600, troops:4, d:'+4 posti per le truppe.' },
  falo:{ n:'Falò', hp:1, core:1 }
};
const BORDER = ['muro', 'pietra', 'cancello', 'punte', 'balestra', 'mitra', 'cannone', 'caserma'];
/* truppe: m = modello */
const TD = {
  raccoglitore:{ n:'Raccoglitore', e:'⛏️', c:{ oro:35 }, hp:60, spd:4.3, m:'shaun', job:1, d:'Porta legno e pietra al falò da solo.' },
  guardia:{ n:'Guardia', e:'🛡️', c:{ oro:55 }, hp:150, spd:4.6, dmg:13, rng:1.6, rate:1.05, m:'sam', d:'Combatte corpo a corpo, regge tanti colpi.' },
  tiratore:{ n:'Tiratore', e:'🎯', c:{ oro:80, ferro:6 }, hp:90, spd:4.4, dmg:10, rng:17, rate:1.5, gun:1, m:'alt', d:'Spara da lontano.', w:2 },
  cane:{ n:'Cane da guardia', e:'🐕', c:{ oro:60 }, hp:85, spd:7.2, dmg:10, rng:1.4, rate:1.3, m:'dog', h:.95, d:'Velocissimo, morde i corridori.', w:3 },
  compagno:{ n:'Compagno', e:'⭐', c:{}, hp:170, spd:5.2, dmg:12, rng:18, rate:1.9, gun:1, m:'alt', d:'' }
};
const TORDER = ['raccoglitore', 'guardia', 'tiratore', 'cane'];
/* mostri: bld = quanto fanno male alle costruzioni */
const MD = {
  base:{ n:'Errante', m:'zb', hp:42, dmg:8, spd:2.4, r:.42, h:1.8, oro:3 },
  corridore:{ n:'Corridore', m:'za', hp:28, dmg:6, spd:4.8, r:.4, h:1.72, oro:3 },
  bruto:{ n:'Bruto', m:'zc', hp:140, dmg:17, spd:1.8, r:.65, h:2.05, oro:8, bld:2 },
  sputo:{ n:'Sputatore', m:'zr', hp:46, dmg:9, spd:2.1, r:.42, h:1.8, oro:5, rng:13 },
  gigante:{ n:'Gigante', m:'zc', hp:1500, dmg:42, spd:1.55, r:1.4, h:4.8, oro:90, bld:3, boss:1 }
};
const GUNS = { mazza:{ n:'Mazza', melee:1, dmg:20, cd:.48, rng:2.6 }, pistola:{ n:'Pistola', dmg:15, cd:.24, mag:12, rl:1.1, spr:.012 }, fucile:{ n:'Fucile', dmg:10, cd:.095, mag:30, rl:1.7, spr:.028, auto:1 } };
const UPG = {
  vita:{ n:'Vita dell\'eroe', e:'❤️', d:'+25 vita massima', max:6, c:l => ({ oro:50 + 40 * l }) },
  mazza:{ n:'Braccia forti', e:'💪', d:'+25% danno in mischia, più materiale a colpo', max:5, c:l => ({ oro:45 + 35 * l, ferro:l * 3 }) },
  armi:{ n:'Proiettili migliori', e:'🔫', d:'+20% danno delle armi da fuoco', max:5, c:l => ({ oro:60 + 45 * l, ferro:4 + l * 5 }) },
  fucile:{ n:'Fucile automatico', e:'🔥', d:'Sblocca il fucile a raffica (tasto Arma)', max:1, c:() => ({ oro:160, ferro:24 }) },
  torri:{ n:'Torri affilate', e:'🏹', d:'+15% danno di tutte le torri', max:6, c:l => ({ oro:70 + 50 * l, ferro:5 + l * 6 }) },
  truppe:{ n:'Addestramento', e:'🪖', d:'+20% vita e danno delle truppe', max:5, c:l => ({ oro:70 + 50 * l }) },
  raccolta:{ n:'Attrezzi da lavoro', e:'⛏️', d:'Raccoglitori più veloci e carichi più grandi', max:4, c:l => ({ oro:50 + 40 * l, ferro:l * 4 }) },
  terra:{ n:'Territorio più ampio', e:'🗺️', d:'Puoi costruire più lontano dal falò', max:5, c:l => ({ oro:80 + 60 * l, pietra:30 + 20 * l }) },
  cuore:{ n:'Falò rinforzato', e:'🔥', d:'+400 vita al falò e lo ripara', max:6, c:l => ({ oro:90 + 60 * l, pietra:40 + 20 * l }) }
};
const DIFF = {
  facile:{ n:'Facile', d:'Mostri deboli, più tempo e più oro.', hp:.7, dm:.6, k:.75, prep:1.3, gold:1.3 },
  normale:{ n:'Normale', d:'L\'esperienza giusta.', hp:1, dm:1, k:1, prep:1, gold:1 },
  difficile:{ n:'Difficile', d:'Orde grosse, poco respiro.', hp:1.3, dm:1.25, k:1.2, prep:.85, gold:.9 },
  incubo:{ n:'Incubo', d:'Solo per chi non dorme.', hp:1.7, dm:1.5, k:1.45, prep:.7, gold:.8 }
};
const HEROES = { lisa:{ n:'Lisa', m:'lis', alt:'matt', pal:'Antonio' }, antonio:{ n:'Antonio', m:'matt', alt:'lis', pal:'Lisa' } };

const SAVE = 'terra-muta-orde1', BEST = 'terra-muta-orde-best';
let S = null;
function fresh(diff, hero) { return { v:1, seed:(Math.random() * 1e9) | 0, diff, hero, wave:1, phase:'prep', timer:Math.round(240 * DIFF[diff].prep), res:{ legno:50, pietra:20, ferro:0, oro:90 },
  core:{ hp:1500, max:1500 }, blds:[], troops:[], up:{}, out:{}, cut:{}, open:{}, order:'difendi', target:-1, kills:0, px:0, pz:9, time:0, guns:['mazza', 'pistola'], tips:0 }; }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
const best = () => { try { return JSON.parse(localStorage.getItem(BEST) || '{"wave":0}'); } catch (e) { return { wave:0 }; } };
function persist() { if (!S || S.phase === 'fine') return; S.blds = [...new Set(B.values())].filter(b => !b.d.core).map(b => ({ i:b.i, j:b.j, t:b.t, lvl:b.lvl, hp:Math.round(b.hp) }));
  S.troops = TRP.filter(u => !u.pal && !u.dead).map(u => ({ t:u.t, hp:Math.round(u.hp) })); S.px = P.x; S.pz = P.z;
  try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} }
const up = k => S.up[k] || 0;
const terr = () => 30 + 9 * up('terra');
const outSt = o => S.out[o.id] || (S.out[o.id] = { st:'inf', lvl:o.lvl0, back:0 });
const canPay = c => Object.keys(c).every(k => S.res[k] >= c[k]);
function pay(c) { if (!canPay(c)) return false; for (const k in c) S.res[k] -= c[k]; resDirty = true; return true; }
function give(k, n) { if (!n) return; S.res[k] = (S.res[k] || 0) + n; resDirty = true; bumpRes(k); }
const costHTML = c => Object.keys(c).filter(k => c[k]).map(k => '<span class="cost' + (S.res[k] < c[k] ? ' no' : '') + '">' + RES[k] + c[k] + '</span>').join(' ') || 'gratis';
const costTxt = c => Object.keys(c).filter(k => c[k]).map(k => RES[k] + c[k]).join(' ');
const troopCap = () => 3 + [...new Set(B.values())].filter(b => b.t === 'caserma').length * 4;
const scaleC = (c, k) => { const o = {}; for (const r in c) o[r] = Math.ceil(c[r] * k); return o; };
