/* ================= Gancio per i test automatici ================= */
window.__tm = { get S() { return S; }, P, MON, TRP, B, BLIST, OUT, nests, opt, keys, hold, build, get mode() { return mode; },
  tp:(x, z) => { P.x = x; P.z = z; P.y = standY(x, z); }, look:(a, p) => { P.a = a; if (p != null) P.p = p; }, attack, useAct, dodge, jump, toggleBuild, placeNow, callWave, startWave, setOrder, addMon, addTroop, buyUp, openPanel, closeTop, give, selGun,
  sel:t => { build.sel = t; buildUI(); }, killAll:() => { for (const m of MON) if (!m.dead) killM(m, 'p'); }, context, update, get R3() { return R3; }, get models() { return modelsReady; } };
