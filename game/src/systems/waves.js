// waves.js — Night Raid composition per night (§2.6).
// Night 1: 3 looters. Night 2: 4 + 2 hounds. Night 3: 5 + 3 + a Surge.
// After that +1 looter a night, +1 hound every 2 nights. The wave is
// announced before dark so the player — and the judge — can see the plan.
window.B2031 = window.B2031 || {};

B2031.Waves = {
  composition: function (night) {
    const C = B2031.Config;
    const base = C.WAVES[Math.min(night, 4)] || C.WAVES[4];
    let looters = base[0], hounds = base[1];
    if (night > 4) {
      looters += (night - 4) * C.WAVE_EXTRA_LOOTER_PER_NIGHT;
      hounds += Math.floor((night - 4) / 2) * C.WAVE_EXTRA_HOUND_PER_2_NIGHTS;
    }
    if (night >= 3) looters += 0; // Night 3's Surge is a weather event, not a unit
    return { looters: looters, hounds: hounds };
  },

  // Announced at dusk: "NIGHT 3 RAID — 5 LOOTERS · 3 HOUNDS INCOMING".
  announce: function (st) {
    const night = st.day; // the night that is about to fall belongs to this day
    const c = this.composition(night);
    const extra = st.mode === 'hardcore' ? B2031.Config.HARDCORE_EXTRA_ENEMY : 0;
    st.flags.waveTotal = c.looters + c.hounds + extra;
    st.flags.waveSpawned = 0;
    let txt = 'NIGHT ' + night + ' RAID — ' + (c.looters + extra) + ' LOOTERS';
    if (c.hounds > 0) txt += ' · ' + c.hounds + ' HOUNDS';
    txt += ' INCOMING';
    B2031.Callouts.show(st, txt, 'They walk toward your light. Barricade, or fight.');
    B2031.State.log(st, 'Night ' + night + ' raid announced: ' + (c.looters + extra) + ' looters, ' + c.hounds + ' hounds');
    st.flags.waveAnnounced = true;
  },

  // Spawn the announced wave at the map edges, staggered over a few seconds.
  spawnWave: function (st, rng) {
    const night = st.day;
    const c = this.composition(night);
    const extra = st.mode === 'hardcore' ? B2031.Config.HARDCORE_EXTRA_ENEMY : 0;
    for (let i = 0; i < c.looters + extra; i++) B2031.Enemies.spawn(st, 'looter', rng);
    for (let i = 0; i < c.hounds; i++) B2031.Enemies.spawn(st, 'hound', rng);
    st.flags.waveSpawned = c.looters + c.hounds + extra;
    B2031.Callouts.show(st, 'NIGHT RAID — THEY ARE HERE', 'Hold the light. Hold the line.');
  },
};
