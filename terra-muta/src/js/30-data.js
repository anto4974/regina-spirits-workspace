/* ================= DATI: attività, mezzi, carriere, obiettivi, salvataggio ================= */
/* attività in vendita: prezzo, incasso al giorno (min-max), dipendenti necessari */
const BIZ = {
  bancarella:   { n:'Bancarella di frutta e verdura', e:'🍅', p:300,    r:[45, 95],      st:0 },
  piadineria:   { n:'Chiosco fish & chips',         e:'🐟', p:1200,   r:[170, 260],    st:1, tav:1 },
  bar:          { n:'Pub',                            e:'🍺', p:4000,   r:[500, 680],    st:2, tav:1 },
  lavanderia:   { n:'Launderette',           e:'🧺', p:7000,   r:[700, 920],    st:1, ric:1 },
  pizzeria:     { n:'Pizzeria',                       e:'🍕', p:12000,  r:[1300, 1700],   st:3, tav:1 },
  ristorante:   { n:'Ristorante',                     e:'🍝', p:18000,  r:[1950, 2450],  st:4, tav:1 },
  officina:     { n:'Officina meccanica',             e:'🔧', p:22000,  r:[2250, 2800],  st:3 },
  agricola:     { n:'Orti e serre',               e:'🚜', p:35000,  r:[3600, 4500],  st:5 },
  supermercato: { n:'Supermercato',                   e:'🛒', p:80000,  r:[8000, 9800],  st:8 },
  palazzo:      { n:'Palazzo di uffici in affitto',   e:'🏢', p:160000, r:[20000, 22500],  st:1 },
  conserve:     { n:'Birrificio',                     e:'🍺', p:250000, r:[31000, 36500], st:20 },
  gelateria:    { n:'Gelateria',                      e:'🍦', p:2500,   r:[290, 400],    st:1, tav:1 },
  distributore: { n:'Distributore di benzina',        e:'⛽', p:9000,   r:[950, 1250],    st:2 },
  autolavaggio: { n:'Autolavaggio',                   e:'🧽', p:11000,  r:[1150, 1450],    st:2 },
  discoteca:    { n:'Club',                      e:'🪩', p:45000,  r:[4300, 6000],  st:6 },
  edile:        { n:'Impresa edile',                  e:'🏗️', p:60000,  r:[6300, 7800],  st:10 },
  hotel:        { n:'Hotel',                          e:'🏨', p:120000, r:[13000, 15500],  st:8 },
  villa:        { n:'Villa sul Tamigi (casa tua)',        e:'🏡', p:120000, r:[0, 0],        st:0, casa:true }
};
const PAY_REG = 90, PAY_NERO = 50, TAX = .35;
const DICH = [[1, 'Tutto in regola'], [.5, 'Metà in nero'], [0, 'Tutto in nero']];
const bizLv = l => 1 + (l - 1) * .45;
const upCost = (k, l) => Math.round(BIZ[k].p * .6 * l);

/* mezzi: velocità massima in m/s */
const VT = {
  bici:      { n:'Bicicletta',        e:'🚲', p:150,    v:9,  acc:5,  turn:2.6, kind:'bici', len:1.8, col:0x2a9df4, val:60 },
  scooter:   { n:'Scooter',           e:'🛵', p:1200,   v:16, acc:8,  turn:2.4, kind:'moto', len:1.9, col:0xff5d5d, val:300 },
  ape:       { n:'Furgoncino a tre ruote',   e:'🛺', p:2800,   v:13, acc:6,  turn:2.0, kind:'ape',  len:2.6, col:0x4cd27a, val:500 },
  utilitaria:{ n:'Utilitaria usata',  e:'🚗', p:6500,   v:22, acc:8,  turn:1.9, kind:'auto', len:3.7, col:0xffc53d, val:900 },
  berlina:   { n:'Berlina',           e:'🚙', p:15000,  v:27, acc:9,  turn:1.8, kind:'auto', len:4.4, col:0x3b4150, val:1800 },
  furgone:   { n:'Furgone',           e:'🚐', p:11000,  v:20, acc:6,  turn:1.6, kind:'van',  len:4.8, col:0xeef3f8, val:1200 },
  suv:       { n:'SUV',               e:'🚙', p:38000,  v:28, acc:10, turn:1.7, kind:'suv',  len:4.6, col:0x1f2a44, val:4000 },
  sportiva:  { n:'Sportiva rossa',    e:'🏎️', p:160000, v:42, acc:16, turn:2.0, kind:'sport',len:4.3, col:0xd8202a, val:15000 },
  taxi:      { n:'Black cab',         e:'🚕', p:0,      v:25, acc:9,  turn:1.9, kind:'auto', len:4.3, col:0x18191c, val:1500 },
  bus:       { n:'Autobus a due piani', e:'🚌', p:0,    v:17, acc:4,  turn:1.2, kind:'bus',  len:9.5, col:0xc41e24, val:2500 },
  auto30:    { n:'Auto d\'epoca',     e:'🚘', p:0,      v:19, acc:6,  turn:1.7, kind:'epoca', len:4.3, col:0x1d1f24, val:0 },
  camion30:  { n:'Camion del whisky', e:'🚚', p:0,      v:15, acc:4.6, turn:1.5, kind:'camion30', len:5.6, col:0x3b4a36, val:0 },
  pol30:     { n:'Polizia del porto', e:'🚓', p:0,      v:18, acc:6,  turn:1.7, kind:'epoca', len:4.3, col:0x141a2e, val:0, pol:3 },
  cc:        { n:'Volante della Polizia', e:'🚓', p:0, v:31, acc:13, turn:2.0, kind:'auto', len:4.4, col:0xeeeeee, val:0, pol:1 },
  gdf:       { n:'Auto del Fisco', e:'🚔', p:0, v:26, acc:9, turn:1.8, kind:'auto', len:4.4, col:0x6f7f3a, val:0, pol:2 }
};
const TRAFFIC = ['utilitaria', 'utilitaria', 'utilitaria', 'berlina', 'berlina', 'taxi', 'taxi', 'taxi', 'bus', 'furgone', 'suv', 'ape', 'scooter', 'sportiva'];
const SHOPV = ['bici', 'scooter', 'ape', 'utilitaria', 'furgone', 'berlina', 'suv', 'sportiva'];

/* carriere */
const R_OP = [['Scaricatore', 0, 8], ['Gruista', 3, 12], ['Caposquadra', 8, 18], ['Capo banchina', 16, 26], ['Direttore del porto', 28, 38]];
const R_MAF = [['Picciotto', 0], ['Soldato', 6], ['Capodecina', 16], ['Consigliere', 32], ['Boss', 60]];
const R_IMP = [['Squattrinato', 0], ['Ambulante', 1000], ['Commerciante', 10000], ['Imprenditore', 60000], ['Industriale', 300000], ['Magnate', 1000000]];
const rankOf = (T, v) => { let r = 0; for (let i = 0; i < T.length; i++) if (v >= T[i][1]) r = i; return r; };

const GOALS = [
  ['primi', '💶 Metti da parte i primi 200 £', s => s.cash + s.bank >= 200],
  ['lavoro', '👷 Finisci un lavoro (pub, orti, consegne o porto)', s => s.st.jobs >= 1],
  ['mezzo', '🚲 Compra il tuo primo mezzo', s => s.vehs.length >= 1],
  ['attivita', '🏪 Apri la tua prima attività', s => Object.values(s.biz).some(b => !BIZ[b.k].casa)],
  ['furto', '🕶️ Fai il primo colpo (borseggio, cassa o auto)', s => s.st.crimes >= 1],
  ['tano', '🤝 Fatti conoscere da Zio Tano', s => s.maf.met],
  ['finanza', '🔍 Supera un controllo del Fisco', s => s.st.auditsOk >= 1],
  ['diecimila', '💰 Arriva a 10.000 £ di patrimonio', s => worth(s) >= 10000],
  ['tre', '🏬 Possiedi 3 attività', s => Object.values(s.biz).filter(b => !BIZ[b.k].casa).length >= 3],
  ['grado', '⭐ Raggiungi il 3° grado in una carriera', s => s.op.rank >= 2 || s.maf.rank >= 2 || rankOf(R_IMP, worth(s)) >= 3],
  ['pesce', '🎣 Pesca un luccio gigante nel Tamigi', s => !!s.st.siluro],
  ['gratta', '🎟️ Vinci almeno 100 £ al gratta e vinci', s => (s.st.grattaMax || 0) >= 100],
  ['sei', '🏙️ Possiedi 6 attività', s => Object.values(s.biz).filter(b => !BIZ[b.k].casa).length >= 6],
  ['villa', '🏡 Compra la villa sul Tamigi', s => Object.values(s.biz).some(b => b.k === 'villa')],
  ['vertice', '👑 Arriva in cima: Direttore, Boss o Industriale', s => s.op.rank >= 4 || s.maf.rank >= 4 || rankOf(R_IMP, worth(s)) >= 4],
  ['milione', '🏆 Diventa milionario', s => worth(s) >= 1000000]
];

const SAVE_KEY = 'da-zero-a-impero-1';
let S = null;
function fresh(look, path) {
  return { v:1, look, path, day:1, t:7 * 60, cash:50, bank:0, energy:100, wanted:0, fedina:0,
    op:{ rank:0, shifts:0 }, maf:{ rank:0, resp:0, met:false }, biz:{}, vehs:[], goals:{}, robbed:{}, week:0, pizzoOk:0,
    st:{ jobs:0, crimes:0, stolen:0, earned:0, taxes:0, fines:0, auditsOk:0, arrests:0 }, audits:[], wp:null, fish:[], lad:{ xp:0, rank:0 }, quote:0, gang:{ m:[], cand:null, greedy:false, n:0 }, nonno:{ st:5, last:1, did:{}, shown:{}, bag:0, told:{}, diary:[] }, px:W.spawn.x, pz:W.spawn.z, pa:Math.PI, tut:0 };
}
function save() { if (!S || PRO || FIN) return; try { const q = P.inside ? P.back : P; S.px = q.x; S.pz = q.z; S.pa = P.a; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1) return s; } catch (e) {} return null; }
function bizValue(b) { return BIZ[b.k].p * (1 + .5 * (b.lvl - 1)); }
function worth(s) { let w = s.cash + s.bank; for (const id in s.biz) w += bizValue(s.biz[id]); for (const v of s.vehs) w += VT[v].p * .5; return w; }
