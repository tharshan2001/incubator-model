/* Physics + controller simulation of the 60-egg incubator in docs/plan.md.
   Works in the browser (window.IncubatorSim) and in Node (require).
   Values marked EST are engineering estimates, not measurements. */
(function (g) {
'use strict';
const DAY = 86400, N = 5;                       // N = zones along the box, fan end -> motor end
const satVap = T => { const p = 610.94 * Math.exp(17.625 * T / (T + 243.04)); return p / (461.5 * (T + 273.15)) * 1000; }; // g/m3
const torr = T => 610.94 * Math.exp(17.625 * T / (T + 243.04)) / 133.322;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

// Oxygen used per live embryo, mL/day (EST from the usual published curve shape); heat = 20 J per mL
const O2D = [0, 5, 8, 10, 12, 14, 16, 18, 19, 20, 21, 22], O2V = [0, 5, 20, 50, 120, 250, 430, 540, 570, 750, 1000, 1000];
function o2(d) { for (let i = 1; i < O2D.length; i++) if (d < O2D[i]) return O2V[i-1] + (O2V[i]-O2V[i-1])*(d-O2D[i-1])/(O2D[i]-O2D[i-1]); return 1000; }

const DEFAULTS = {
  weather: null, roomOffset: 1.5,               // room is warmer than outside by this much (EST)
  eggs: 60, fertile: 0.85, eggMass: 0.058,
  // box, from the 3D model
  UA: 1.61 * 1.15,                              // W/K: 30 mm foam + 3 mm window, +15% for joints (EST)
  volume: 0.078, ventArea: 8 * Math.PI * 0.005 ** 2, ventHeight: 0.23, ventExtra: 0.15, // m3, m2 per level, m, m3/h
  heaterW: 40, fanFlow: 30, mixing: 1.0,        // W; m3/h through the heater (EST); extra mixing between zones as a multiple of flow (EST)
  fanW: 2.4, mistRate: 30,                      // W; mL/h (EST)
  bottle: 2000, refillAfterH: 4, trayWater: false,               // mL; owner answers the water alarm after this many hours; floor tray used as backup
  // controller
  setT: 37.5, bandT: 0.1, heatMode: 'onoff',    // 'onoff' in the old plan, 'pid' now
  rh1: [50, 55], rh2: [65, 75], turnEvery: 3600, turnTime: 10,
  setLate: null, hotGuard: false, guardT: 40,               // setLate = lower target from day 14; hotGuard = DS18B20 moved to the fan outlet, cuts heat above 40 C
  coolFan: 0,                                   // m3/h extra fresh air above 37.7 C (0 = not fitted)
  sensorBias: 0, cuts: [], battery: 0,          // cuts = [[startDay, hours], ...]; battery in Ah
  lid: [[7, 10], [18, 15]],                     // [day, minutes] lid open: candling, move to mesh
  faults: {}                                    // {mosfet: day, fan: day, motor: day, bottleEmpty: day}
};

class Sim {
  constructor(cfg) {
    const c = this.c = Object.assign({}, DEFAULTS, cfg);
    this.t = 0;
    this._room(); const T0 = this.roomT;
    this.Ta = new Float64Array(N).fill(T0); this.Te = new Float64Array(N).fill(T0);
    this.Th = T0; this.Tw = T0; this.w = this.roomW; this.co2 = 0.04;
    this.sT = T0; this.sH = T0; this.guard = false; this.sRH = 60; this.sW = T0;  // main sensor, humidity sensor, W1209 probe
    this.heat = 0; this.mist = false; this.w1209 = true; this.cut45 = true; this.cool = false;
    this.water = c.bottle; this.eggWater = 0; this.integ = 0;
    this.day = 0; this.saved = 0; this.nextTurn = c.turnEvery; this.tilt = -44; this.turning = 0; this.dir = 1;
    this.power = true; this.batt = c.battery * 12 * 0.6 * 3600; this.battMax = this.batt; this.mistOn = 0; this.mistFault = false;
    this.turnFault = false; this.alarms = {}; this.lidOpen = false; this.lidDone = 0;
    this.battH = 0; this.stat = { heaterJ: 0, mainsJ: 0, waterMl: 0, turns: 0, heatSwitch: 0, mistSwitch: 0, lossJ: 0, embryoJ: 0, w1209Trips: 0, refills: 0, falseWater: 0 };
  }
  _room() {                                     // indoor air: outdoor weather smoothed over ~5 h
    const W = this.c.weather;
    if (!W) { this.roomT = this.c.roomT ?? 28; this.roomW = satVap(this.roomT) * (this.c.roomRH ?? 70) / 100; return; }
    const h = this.t / 3600, n = W.t.length - 1; let a = 0, v = 0;
    for (let k = 0; k < 5; k++) { const x = clamp(h - k, 0, n - 1e-6), i = x | 0, f = x - i;
      const T = W.t[i]*(1-f) + W.t[i+1]*f, R = W.rh[i]*(1-f) + W.rh[i+1]*f; a += T; v += satVap(T)*R/100; }
    this.roomT = a/5 + this.c.roomOffset; this.roomW = Math.min(v/5, satVap(this.roomT)*0.98);
  }
  _alarm(k, on) { if (on && !this.alarms[k]) this.alarms[k] = { first: this.t, count: 0, secs: 0 };
    if (on) { const a = this.alarms[k]; if (!a.active) a.count++; a.active = true; a.secs += this.dt; } else if (this.alarms[k]) this.alarms[k].active = false; }
  step(dt) {
    const c = this.c, f = c.faults, realDay = this.t / DAY; this.dt = dt;
    if (this.t % 60 < dt) this._room();
    // ---- power
    let mains = true; for (const [d, h] of c.cuts) if (realDay >= d && realDay < d + h/24) mains = false;
    const load = this.heat * c.heaterW + c.fanW + 2 + (this.mist ? 1.5 : 0);
    let on = mains;
    if (!mains && this.batt > 0) { on = true; this.batt -= load * dt; this.battH += dt / 3600; }
    if (mains && this.batt < this.battMax) this.batt = Math.min(this.battMax, this.batt + 25 * dt);
    if (on && !this.power) { this.day = this.saved; this.integ = 0; this.mistOn = 0; }   // restart: read saved time
    this.power = on; this.mains = mains;
    // ---- lid
    this.lidOpen = false; for (const [d, m] of c.lid) if (realDay >= d && realDay < d + m/1440) this.lidOpen = true;
    // ---- controller (what the ESP32 will do)
    const hatch = this.day >= 18; let cmd = 0; const mistWas = this.mist;
    if (on) {
      this.day += dt / DAY; if (this.t % 600 < dt) this.saved = this.day;
      const T = this.sT + c.sensorBias, RH = this.sRH, setT = c.setLate !== null ? c.setT + (c.setLate - c.setT) * clamp((this.day - 12) / 4, 0, 1) : c.setT;
      if (c.heatMode === 'onoff') { cmd = this.cmd || 0; if (T < setT - c.bandT) cmd = 1; else if (T > setT + c.bandT) cmd = 0; }
      else { const e = setT - T; if (Math.abs(e) < 1) this.integ = clamp(this.integ + e * dt / 900, 0, 1); cmd = clamp(e * 0.8 + this.integ, 0, 1); }
      if (T > 38.3) cmd = 0;
      if (c.hotGuard) { if (this.sH > c.guardT) this.guard = true; else if (this.sH < c.guardT - 1.5) this.guard = false; if (this.guard) cmd = 0; this._alarm('Air not moving: check fan', this.guard); }
      this.cool = c.coolFan > 0 && (this.cool ? T > setT + 0.1 : T > setT + 0.25);
      const R = hatch ? c.rh2 : c.rh1, mid = (R[0]+R[1])/2;
      if (RH < R[0] + 0.5) this.mist = true; else if (RH > mid) this.mist = false;
      if (T < 36.5 || this.mistFault || this.lidOpen) this.mist = false;
      if (this.mist) { this.mistOn += dt; if (this.mistOn > 1800) { this.mistFault = true; this.faultT = this.t; } } else this.mistOn = 0;
      if (this.mistFault && f.bottleEmpty === undefined && this.t - this.faultT > c.refillAfterH * 3600) { this.mistFault = false; this.stat.refills++; if (this.water > 0.3 * c.bottle) this.stat.falseWater++; this.water = c.bottle; }
      // turning
      if (!hatch) {
        this.nextTurn -= dt;
        if (this.nextTurn <= 0 && !this.turning && !this.turnFault) { this.turning = 1e-9; this.nextTurn = c.turnEvery; }
        if (this.turning) { this.turning += dt;
          if (f.motor !== undefined && realDay >= f.motor) { if (this.turning > 30) { this.turnFault = true; this.turning = 0; } }
          else { this.tilt = clamp(this.tilt + this.dir * 88 * dt / c.turnTime, -44, 44);
            if (Math.abs(this.tilt) >= 44 && this.turning >= c.turnTime) { this.turning = 0; this.dir *= -1; this.stat.turns++; } } }
      } else { this.turning = 0; this.tilt *= Math.exp(-dt / 8); }
      const warm = this.t > 6 * 3600;
      this._alarm('Too cold (below 37.0)', warm && T < 37); this._alarm('Too hot (above 38.0)', T > 38);
      this._alarm('Humidity not rising: refill water', this.mistFault); this._alarm('Egg turn failed', this.turnFault);
    } else { this.mist = false; this.cool = false; this.turning = 0; }
    this.cmd = cmd;
    // ---- hardware safety chain: 45 C switch -> W1209 -> MOSFET
    const zMid = this.Ta[2];
    if (this.w1209 && this.sW > 38.5) { this.w1209 = false; this.stat.w1209Trips++; } else if (!this.w1209 && this.sW < 38.0) this.w1209 = true;
    if (zMid > 45) this.cut45 = false; else if (zMid < 38) this.cut45 = true;
    let duty = (f.mosfet !== undefined && realDay >= f.mosfet) ? 1 : cmd;
    if (!on || !this.w1209 || !this.cut45) duty = 0;
    if ((duty > 0) !== (this.heat > 0)) this.stat.heatSwitch += 0.5;
    this.heat = duty;
    // ---- air movement
    const fanOK = on && !(f.fan !== undefined && realDay >= f.fan);
    const Q = (fanOK ? c.fanFlow : 1.5) / 3600, mix = fanOK ? c.mixing * Q : 1.5/3600;       // m3/s; still air drifts a little
    let mean = 0; for (let i = 0; i < N; i++) mean += this.Ta[i] / N;
    const buoy = 0.6 * c.ventArea / Math.SQRT2 * Math.sqrt(2 * 9.81 * c.ventHeight * Math.abs(mean - this.roomT) / 300);
    let Qv = buoy + (fanOK ? c.ventExtra / 3600 : 0) + (this.cool ? c.coolFan / 3600 : 0) + (this.lidOpen ? 40 / 3600 : 0);
    this.vent = Qv * 3600;
    const rc = 1.13 * 1006;                      // J/m3K
    // ---- heater
    const ptc = clamp((130 - this.Th) / 30, 0, 1), Ph = duty * c.heaterW * ptc, hAh = fanOK ? 1.0 : 0.25;
    const Tret = this.Ta[N-1], qh = hAh * (this.Th - Tret);
    this.Th += (Ph - qh) * dt / 60;
    // ---- moisture sources
    const live = Math.round(c.eggs * c.fertile), O = o2(realDay);
    const eggEv = c.eggs * 0.0145 * Math.max(0, torr(37.5) - this.w * 461.5 * (mean + 273.15) / 1000 / 133.322) / DAY;  // g/s through shells
    if (f.bottleEmpty !== undefined && realDay >= f.bottleEmpty) this.water = 0;
    const satG = satVap(mean), mistG = (this.mist && this.water > 0) ? c.mistRate / 3600 : 0;
    const trayG = c.trayWater ? 0.138 * 6.0e-3 * Math.max(0, satVap(mean - 4) - this.w) / 1 : 0;   // EST: 6 mm/s transfer, water 4 C cooler
    this.water = Math.max(0, this.water - mistG * dt); this.stat.waterMl += mistG * dt; this.eggWater += eggEv * dt;
    this.w = Math.min(satG, Math.max(0, this.w + ((mistG + trayG + eggEv) + Qv * (this.roomW - this.w)) * dt / c.volume));
    this.co2 += (live * O * 0.72 / DAY * 1e-6 * 100 - Qv * (this.co2 - 0.04)) * dt / c.volume;
    // ---- zones
    const hEgg = fanOK ? 4.5 + 0.85 * Math.sqrt(c.fanFlow) : 5;                    // W/m2K, sphere in slow air: about 9 at 30 m3/h, 14 at 120 (EST)
    const eggN = c.eggs / N, hAe = 0.0068 * hEgg * eggN, Ce = c.eggMass * 3300 * eggN, Cz = 210, U = c.UA / N, V = Qv * rc / N;
    const embryo = live * O * 20 / DAY / N, lat = (mistG + trayG) * 2400 / N, fanHeat = fanOK ? c.fanW : 0;
    const A = this.Ta, E = this.Te, nA = this._n || (this._n = new Float64Array(N));
    const sub = Math.ceil(dt * (Q + 2 * mix) * rc / Cz / 0.4), h = dt / sub;       // smaller steps when air moves fast
    for (let k = 0; k < sub; k++) {
      const Tin = A[N-1] + (qh + fanHeat) / (Q * rc);
      for (let i = 0; i < N; i++) {
        const up = i ? A[i-1] : Tin; let q = Q * rc * (up - A[i]);
        if (i) q += mix * rc * (A[i-1] - A[i]); if (i < N-1) q += mix * rc * (A[i+1] - A[i]);
        const qe = hAe * (E[i] - A[i]);
        q += qe - (U + V) * (A[i] - this.roomT) - lat + 2.0 / N * (this.Tw - A[i]);
        nA[i] = A[i] + q * h / Cz; E[i] += (embryo - eggEv * 2400 / N - qe) * h / Ce;
      }
      A.set(nA);
    }
    const outT = fanOK ? A[N-1] + (qh + fanHeat) / (Q * rc) : A[0];    // DS18B20: air leaving the fan; with the fan stopped, only the slow warm air near it (cautious)
    this.Tw += 2.0 * (mean - this.Tw) * dt / 1500;                    // lining and fittings
    this.lossW = (c.UA + Qv * rc) * (mean - this.roomT); this.embryoW = embryo * N;
    // ---- sensors, mid-wall: AHT10 30 s, W1209 probe 25 s
    const RH = 100 * this.w / satVap(A[2]);
    this.sT += (A[2] - this.sT) * dt / 30; this.sH += (outT - this.sH) * dt / 30; this.sW += (A[2] - this.sW) * dt / 25; this.sRH += (RH - this.sRH) * dt / 20; this.RH = 100 * this.w / satVap(mean);
    if (this.mist && !mistWas) this.stat.mistSwitch++;
    this.stat.heaterJ += Ph * dt; if (mains) this.stat.mainsJ += (load + (c.battery && this.batt < this.battMax ? 25 : 0)) / 0.85 * dt;
    this.stat.lossJ += this.lossW * dt; this.stat.embryoJ += this.embryoW * dt;
    this.t += dt;
  }
}
// Run a full hatch; returns a log every `every` seconds and summary figures for days 1-21.
function run(cfg, opt) {
  opt = opt || {}; const s = new Sim(cfg), dt = opt.dt || 2, end = (opt.days || 21) * DAY, every = opt.every || 600, log = [];
  let n = 0, ok = 0, h38 = 0, h39 = 0, cold = 0, mx = -99, mn = 99, spread = 0, rhN = [0,0], rhOk = [0,0], co2 = 0, warm = null, rhS = [0,0];
  const zs = new Float64Array(N); let loss18 = null;
  while (s.t < end - 1e-6) {
    s.step(dt);
    if (warm === null && Math.min(...s.Te) > 37) warm = s.t / 3600;
    if (loss18 === null && s.t >= 18 * DAY) loss18 = 100 * s.eggWater / (s.c.eggs * s.c.eggMass * 1000);
    if (Math.round(s.t) % 60 === 0) {
      if (s.t > DAY) { let lo = 99, hi = -99, ah = -99, al = 99; for (let i = 0; i < N; i++) { const e = s.Te[i]; const a = s.Ta[i]; zs[i] += a; if (e < lo) lo = e; if (e > hi) hi = e; if (a >= 37.2 && a <= 37.8) ok++; if (a > ah) ah = a; if (a < al) al = a; }
        n++; spread += ah - al; if (hi > 38) h38++; if (hi > 39) h39++; if (lo < 36) cold++; if (hi > mx) mx = hi; if (lo < mn) mn = lo; co2 = Math.max(co2, s.co2);
        const k = s.day >= 18 ? 1 : 0, R = k ? s.c.rh2 : s.c.rh1; rhN[k]++; rhS[k] += s.RH; if (s.RH >= R[0]-2 && s.RH <= R[1]+2) rhOk[k]++; }
      if (Math.round(s.t) % every === 0) log.push({ d: s.t/DAY, room: s.roomT, air: s.Ta[2], airHot: Math.max(...s.Ta), airCold: Math.min(...s.Ta),  hot: Math.max(...s.Te), cold: Math.min(...s.Te), rh: s.RH, co2: s.co2, heat: s.heat, vent: s.vent, power: s.power });
    }
  }
  const r = x => Math.round(x * 100) / 100, days = end / DAY;
  // inBandPct, spread and zones are AIR figures (the 37.2-37.8 C guide is for air); max/min/hours are EGG figures
  return { sim: s, log, sum: { inBandPct: r(100*ok/(n*N)), maxEgg: r(mx), minEgg: r(mn), spread: r(spread/n), zones: [...zs].map(z => r(z/n)), hoursAbove38: r(h38/60), hoursAbove39: r(h39/60), hoursBelow36: r(cold/60),
    warmUpH: warm && r(warm), rhMean: [r(rhS[0]/rhN[0]), rhN[1] ? r(rhS[1]/rhN[1]) : null], rhOkPct: [r(100*rhOk[0]/rhN[0]), rhN[1] ? r(100*rhOk[1]/rhN[1]) : null], eggLossPct18: loss18 && r(loss18), maxCO2: r(co2), waterMl: Math.round(s.stat.waterMl), refills: s.stat.refills, falseWaterAlarms: s.stat.falseWater,
    kWh: r(s.stat.mainsJ/3.6e6), batteryHours: r(s.battH), turns: s.stat.turns, heaterSwitchPerH: r(s.stat.heatSwitch/days/24), mistOnPerDay: r(s.stat.mistSwitch/days), w1209Trips: s.stat.w1209Trips, alarms: s.alarms } };
}
// OLD = one fan, on/off heater (the plan before this simulation). PLAN = docs/plan.md now.
const OLD = {};
const PLAN = { fanFlow: 90, fanW: 4.8, heatMode: 'pid', setLate: 37.3, hotGuard: true };   // two 90 mm fans, smarter code, DS18B20 at the fan outlet
const IMPROVED = { ...PLAN, UA: 1.2, coolFan: 4 };                                         // plus 50 mm foam, double window and a small fresh-air fan
g.IncubatorSim = { OLD, PLAN, IMPROVED, Sim, run, DEFAULTS, satVap, N, DAY, o2 };
if (typeof module !== 'undefined') module.exports = g.IncubatorSim;
})(typeof globalThis !== 'undefined' ? globalThis : this);
