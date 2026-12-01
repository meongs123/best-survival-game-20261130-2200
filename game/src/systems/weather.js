// weather.js — the Solar Flare Surge (concept-plan §2.6) and night rain.
// The Surge is the game's "storm": once a day, 20 seconds of aurora sky,
// solar charge x3 — but turrets go offline 5 s, the flashlight flickers and
// extra Surge Hounds arrive. It is scheduled, never random mid-raid chaos.
window.B2031 = window.B2031 || {};

B2031.Weather = {
  // Called every frame: maybe start today's Surge, tick an active one.
  update: function (st, dt, rng) {
    const C = B2031.Config;
    const f = st.flags;
    if (f.surge) {
      f.surgeT += dt;
      if (f.surgeT >= C.SURGE.duration) {
        f.surge = false;
        f.surgeT = 0;
        B2031.Callouts.show(st, 'SURGE PASSED — GRID STABLE', 'Solar charge back to normal. Turrets back online.');
      }
      return;
    }
    if (f.surgeDoneToday) return;
    // Start the Surge mid-day or mid-night, never in the first 20 s of a phase.
    if (st.phaseT > 20 && (st.phase === 'day' || st.phase === 'night')) {
      if (rng.chance(dt / 45)) this.startSurge(st, rng);
    }
  },

  startSurge: function (st, rng) {
    const C = B2031.Config;
    const f = st.flags;
    f.surge = true;
    f.surgeT = 0;
    f.surgeDoneToday = true;
    f.turretOfflineT = C.SURGE.turretOffline;
    B2031.Callouts.show(st,
      'SOLAR FLARE SURGE — CHARGE x3 · TURRETS OFFLINE 5s',
      'Aurora overhead. Solar panels overcharge — electronics glitch.');
    B2031.State.log(st, 'Solar Flare Surge hit — charge x3, turrets down 5 s');
    if (st.phase === 'night') {
      for (let i = 0; i < C.SURGE.extraHounds; i++) B2031.Enemies.spawn(st, 'hound', rng);
    }
  },

  // Aurora strength 0..1 for the sky tint (0 = none, 1 = full Surge).
  aurora: function (st) {
    if (!st.flags.surge) return 0;
    const t = st.flags.surgeT;
    if (t < 2) return t / 2;
    if (t > B2031.Config.SURGE.duration - 2) return (B2031.Config.SURGE.duration - t) / 2;
    return 1;
  },
};
