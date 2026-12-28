// Physics checks against hand calculations. Run: node sim/check.js
const { Sim, run, satVap, DAY } = require('./model.js');
let bad = 0; const ok = (n, got, want, tol) => { const p = Math.abs(got - want) <= tol; if (!p) bad++; console.log(p ? 'PASS' : 'FAIL', n, 'got', got.toFixed(3), 'expected', want.toFixed(3), '+/-', tol); };
ok('saturated vapour at 37.5 C, g/m3', satVap(37.5), 45.0, 0.5);
// 1. steady state: heat in = heat out
let s = new Sim({ roomT: 28, fertile: 0, lid: [] }); while (s.t < 2*DAY) s.step(2);
const a = { h: s.stat.heaterJ, l: s.stat.lossJ, e: s.eggWater, m: s.stat.waterMl }; while (s.t < 3*DAY) s.step(2);
const heatW = (s.stat.heaterJ - a.h)/DAY, lossW = (s.stat.lossJ - a.l)/DAY, latent = (s.eggWater - a.e + s.stat.waterMl - a.m)*2400/DAY;
ok('energy balance, W', heatW + 2.4, lossW + latent, 0.3);
ok('loss vs hand calc (UA + vent) x 9.5 K, W', lossW, (1.85 + 0.5/3600*1137)*9.5, 1.5);
// 2. cooling after a power cut: compare with exponential decay
s = new Sim({ roomT: 28, fertile: 0, lid: [], cuts: [[2, 24]] }); while (s.t < 2*DAY) s.step(2);
const T0 = s.Te[2]; while (s.t < 2*DAY + 3*3600) s.step(2);
// still air: egg film (5 W/m2K x 0.41 m2) in series with the box loss
const UAbox = 1.85 + 0.2/3600*1137, film = 5*.0068*60, UA = 1/(1/UAbox + 1/film), C = 60*.058*3300, Tair = 28 + (T0-28)*Math.exp(-3*3600*UA/C);
ok('egg temperature 3 h into a power cut, C', s.Te[2], Tair, 0.5);
// 3. time step
const r2 = run({ roomT: 28 }, { days: 6, dt: 2 }).sum, r1 = run({ roomT: 28 }, { days: 6, dt: 1 }).sum;
ok('same result with half the time step: mean mid egg, C', r2.zones[2], r1.zones[2], 0.03); ok('same: max egg, C', r2.maxEgg, r1.maxEgg, 0.05);
// 4. egg weight loss by day 18 should be about 10-13 % at 50-55 % RH
const f = run({ roomT: 26, roomRH: 60 }).sum; ok('egg weight loss by day 18, %', f.eggLossPct18, 11.5, 1.5); ok('turns in 18 days', f.turns, 18*24, 3);
const fast = [run({ roomT: 28, fanFlow: 180 }, { days: 5, dt: 2 }).sum, run({ roomT: 28, fanFlow: 180 }, { days: 5, dt: 0.5 }).sum]; ok('very fast air stays stable, C', fast[0].zones[0], fast[1].zones[0], 0.05);
console.log(bad ? bad + ' FAILED' : 'all checks passed'); process.exit(bad ? 1 : 0);
