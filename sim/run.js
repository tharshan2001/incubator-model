// Runs every scenario and writes sim/results.js. Run: node sim/run.js
const fs = require('fs'), path = require('path'), M = require('./model.js'), W = require('./weather.js');
const towns = { Colombo: 'colombo_apr', Jaffna: 'jaffna_may', Kandy: 'kandy_dec', 'Nuwara Eliya': 'nuwaraeliya_jan' }, D = { old: M.OLD, plan: M.PLAN, improved: M.IMPROVED }, out = [];
const go = (group, name, design, town, extra) => { const r = M.run({ ...D[design], ...extra, weather: W[towns[town]] }).sum;
  if (!Number.isFinite(r.zones[0]) || !Number.isFinite(r.maxEgg)) throw new Error('simulation failed: ' + name);
  const alarms = Object.fromEntries(Object.entries(r.alarms).map(([k, a]) => [k, { firstDay: +(a.first/86400).toFixed(1), hours: +(a.secs/3600).toFixed(1) }]));
  out.push({ group, name, design, town, ...r, alarms }); };
for (const d of ['old', 'plan', 'improved']) {
  for (const t in towns) go('town', t, d, t, {});
  const K = 'Kandy';
  go('power', '1 h cut every day', d, K, { cuts: Array.from({ length: 20 }, (_, i) => [i + 1.8, 1]) });
  go('power', '3 h cut, day 10', d, K, { cuts: [[10.8, 3]] }); go('power', '8 h cut, day 10', d, K, { cuts: [[10.8, 8]] });
  go('power', '8 h cut, 26 Ah battery', d, K, { cuts: [[10.8, 8]], battery: 26 }); go('power', '12 h cut, 26 Ah battery', d, K, { cuts: [[10.8, 12]], battery: 26 });
  go('fault', 'Heater switch stuck on', d, K, { faults: { mosfet: 10 } }); go('fault', 'Fan stops', d, K, { faults: { fan: 10 } });
  go('fault', 'Water never refilled', d, K, { faults: { bottleEmpty: 2 } }); go('fault', 'Sensor reads 0.5 C high', d, K, { sensorBias: 0.5 }); go('fault', 'Sensor reads 0.5 C low', d, K, { sensorBias: -0.5 });
  const q = D[d].fanFlow || 30; for (const t of ['Colombo', K]) for (const m of [0.5, 2]) go('uncertainty', `Real airflow ${m === 2 ? 'double' : 'half'} the estimate`, d, t, { fanFlow: q * m });
}
fs.writeFileSync(path.join(__dirname, 'results.js'), 'globalThis.IncubatorResults=' + JSON.stringify(out) + ';\n');
for (const r of out) console.log(`${r.design.padEnd(8)} ${r.town.padEnd(12)} ${r.name.padEnd(36)} air ok ${String(r.inBandPct).padStart(5)}%  ends ${r.zones[0]}/${r.zones[4]}  egg ${r.minEgg}-${r.maxEgg}  >39 ${r.hoursAbove39}h <36 ${r.hoursBelow36}h  RH ${r.rhMean} ok ${r.rhOkPct}  loss ${r.eggLossPct18}  refills ${r.refills} false ${r.falseWaterAlarms}  kWh ${r.kWh} batt ${r.batteryHours}h W1209 ${r.w1209Trips}  ${Object.entries(r.alarms).map(([k, a]) => k.split(/[ (:]/)[0]+' '+k.split(' ')[1] + ' d' + a.firstDay + ' ' + a.hours + 'h').join('; ')}`);
