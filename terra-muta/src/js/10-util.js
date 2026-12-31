/* ================= DA ZERO A IMPERO — utilità di base ================= */
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = Math.random;
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
let SEED = 20261231;
const srnd = () => { SEED = (SEED * 1664525 + 1013904223) >>> 0; return SEED / 4294967296; };
const sri = (a, b) => a + Math.floor(srnd() * (b - a + 1));
const spick = a => a[Math.floor(srnd() * a.length)];
function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
function eur(n) { n = Math.round(n); return (n < 0 ? '-' : '') + '€ ' + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function hhmm(m) { m = ((Math.floor(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]); }
