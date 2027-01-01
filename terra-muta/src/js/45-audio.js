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
  else if (k === 'shot') { noise(.35, .5, 2600); tone(120, .18, 'square', .12, 45); }
  else if (k === 'shotS') { noise(.16, .32, 3000); tone(150, .09, 'square', .07, 60); }
  else if (k === 'hurt') tone(180, .16, 'sawtooth', .07, 90);
  else if (k === 'boom') { noise(1.8, .9, 500); tone(60, 1.2, 'sine', .3, 25); }
  else if (k === 'fire') noise(1.2, .07, 900);
  else if (k === 'pick') tone(520, .07, 'triangle', .07);
}
let sirenHi = false;
/* rumore filtrato: spari, esplosioni, fuoco */
let NOISE = null;
function noise(d, vol, freq, q, delay) { if (!opt.sound) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)();
  if (!NOISE) { NOISE = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const c = NOISE.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NOISE; f.type = 'lowpass'; f.frequency.value = freq || 2000; f.Q.value = q || .7;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t, Math.random()); s.stop(t + d + .05); } catch (e) {} }
