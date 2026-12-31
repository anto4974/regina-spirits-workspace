/* ================= SUONI generati al volo (niente file) ================= */
let AC = null;
function tone(f, d, type, vol, f2, delay) { if (!opt.sound) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02); } catch (e) {} }
function sfx(k) {
  if (k === 'cash') { tone(1320, .08, 'square', .05); tone(1760, .18, 'square', .05, 0, .07); }
  else if (k === 'ok') tone(880, .09, 'triangle', .07);
  else if (k === 'bad') { tone(300, .25, 'sawtooth', .06, 160); }
  else if (k === 'win') { tone(660, .12, 'triangle', .08); tone(880, .12, 'triangle', .08, 0, .12); tone(1320, .25, 'triangle', .08, 0, .24); }
  else if (k === 'horn') { tone(392, .3, 'square', .06); tone(494, .3, 'square', .05); }
  else if (k === 'siren') { tone((sirenHi = !sirenHi) ? 960 : 720, .5, 'triangle', .035); }
  else if (k === 'bump') tone(90, .2, 'square', .09, 50);
  else if (k === 'note') tone(1046, .1, 'sine', .05);
}
let sirenHi = false;
