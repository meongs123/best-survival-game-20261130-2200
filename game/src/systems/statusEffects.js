// statusEffects.js — live status pills beside the 6 resource bars (§2.7).
// Every pill names a REAL, live effect: each number is computed from the
// same constants and the same formulas the survival / turret systems use,
// never a decorative label. The two effects this file introduces (LOW
// POWER turret -30%, PARANOIA hallucinations below 50%) are implemented
// here and honoured by combat.js / survival.js — the pill is the label
// of a real mechanic, not a sticker.
window.B2031 = window.B2031 || {};

B2031.StatusEffects = {
  // Turret fire-rate multiplier right now: 1, or 0.7 while LOW POWER.
  turretRateMult: function (st) {
    const C = B2031.Config;
    return st.res.battery < C.LOW_POWER_BELOW ? C.LOW_POWER_TURRET_MULT : 1;
  },
  // Hallucination spawn rate per second: 0 above 50, slow at 30-50
  // (PARANOIA — shadows stir), full below 30 (the old threshold).
  hallucRate: function (st) {
    const C = B2031.Config;
    if (st.res.sanity < C.SANITY_HALLUC_BELOW) return 1.6;
    if (st.res.sanity < C.PARANOIA_BELOW) return 0.6;
    return 0;
  },
  // Net warmth rate (deg/s) right now — the same formula Survival.update
  // uses: night cold, rain, fire, shelter, hardcore multiplier.
  warmthRate: function (st) {
    const C = B2031.Config, D = C.DRAIN;
    const night = B2031.Clock.isNight(st);
    let r = night ? -D.warmthNight : -D.warmthDay;
    if (st.flags.rain) r -= D.warmthRain;
    if (B2031.Survival.nearFire(st, 3 * C.PX_PER_M)) r += C.WARMTH_FIRE;
    if (B2031.Survival.insideShelter(st)) r += C.WARMTH_SHELTER;
    if (st.mode === 'hardcore') r *= C.HARDCORE_DRAIN_MULT;
    return r;
  },
  // Health regen active? Same gate as Survival.update: lit fire nearby
  // and every vital above 25 (and health not already full) — AND no
  // vital at zero: survival.js drains -0.8 HP/s at sanity 0, which
  // cancels regen, so a pill claiming +0.6 would lie (Red Team K1).
  healing: function (st) {
    const r = st.res;
    return r.health < 100
      && B2031.Survival.nearFire(st, 3 * B2031.Config.PX_PER_M)
      && r.hunger > 25 && r.thirst > 25 && r.warmth > 25 && r.sanity > 0;
  },
  // Solar charge rate right now (0 at night, or with no panel built).
  solarRate: function (st) {
    const C = B2031.Config;
    const n = st.buildings.filter(function (b) { return b.kind === 'solar'; }).length;
    if (n === 0 || B2031.Clock.isNight(st)) return 0;
    return n * C.SOLAR_CHARGE * (st.flags.surge ? C.SOLAR_SURGE_MULT : 1);
  },

  // Active pills: {row, txt, color} — row is the resource-bar index the
  // pill sits beside (0 health, 1 hunger, 2 thirst, 3 warmth, 4 battery,
  // 5 sanity). Multiple pills can share a row; draw() lays them out side
  // by side.
  activePills: function (st) {
    const C = B2031.Config, D = C.DRAIN, r = st.res, out = [];
    if (this.healing(st)) out.push({ row: 0, txt: 'HEALING +' + D.healthRegen.toFixed(1) + ' HP/s', color: '#2ec4b6' });
    if (r.hunger <= 0) out.push({ row: 1, txt: 'STARVING -' + D.healthPerZeroVital.toFixed(1) + ' HP/s', color: '#e71d36' });
    if (r.thirst <= 0) out.push({ row: 2, txt: 'DEHYDRATED -' + D.healthPerZeroVital.toFixed(1) + ' HP/s', color: '#e71d36' });
    const wr = this.warmthRate(st);
    if (wr > 0) out.push({ row: 3, txt: 'WARMING +' + wr.toFixed(1) + '/s', color: '#ff9f1c' });
    else if (r.warmth <= 0) out.push({ row: 3, txt: 'FREEZING -' + D.healthPerZeroVital.toFixed(1) + ' HP/s', color: '#e71d36' });
    // v1.3-fix (Red Team K1): the turret pills name a turret effect, so
    // they only show when a turret actually exists — before this fix they
    // claimed -30% / OFFLINE with no turret built at all.
    const hasTurret = st.buildings.some(function (b) { return b.kind === 'turret'; });
    if (hasTurret && r.battery < C.LOW_POWER_BELOW) out.push({ row: 4, txt: 'LOW POWER - TURRET -30%', color: '#ffd166' });
    else { const sr = this.solarRate(st); if (sr > 0) out.push({ row: 4, txt: 'SOLAR +' + sr.toFixed(0) + '/s', color: '#2ec4b6' }); }
    if (hasTurret && r.battery <= 10) out.push({ row: 4, txt: 'TURRET OFFLINE <=10%', color: '#e71d36' });
    if (r.sanity < C.PARANOIA_BELOW) {
      out.push({ row: 5, txt: r.sanity < C.SANITY_HALLUC_BELOW ? 'PARANOIA - PICKUP -25% - SHADOWS' : 'PARANOIA - SHADOWS STIR', color: '#b388ff' });
    }
    return out;
  },

  // Draw the pills on the HUD graphics layer (backings) + the pill text
  // objects (labels). Pills sit just right of the resource panel, one
  // row per resource, at the same height as its bar.
  draw: function (g, st, texts) {
    if (!texts.pills) return;
    const pills = this.activePills(st);
    const cursor = {};
    for (let i = 0; i < texts.pills.length; i++) {
      const o = texts.pills[i];
      const p = pills[i];
      if (!p) { o.setText(''); continue; }
      const x = 232 + (cursor[p.row] || 0);
      const y = 14 + p.row * 26;
      const w = p.txt.length * 7 + 12;
      g.fillStyle(0x05070f, 0.78);
      g.fillRect(x, y - 2, w, 18);
      g.lineStyle(1, Phaser.Display.Color.HexStringToColor(p.color).color, 0.9);
      g.strokeRect(x, y - 2, w, 18);
      o.setPosition(x + 6, y);
      o.setText(p.txt);
      o.setColor(p.color);
      cursor[p.row] = (cursor[p.row] || 0) + w + 6;
    }
  },
};
