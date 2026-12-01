// clock.js — the Day / Dusk / Night / Dawn cycle (concept-plan §2.2).
// Standard: Day 90 s -> Dusk 15 s -> Night 90 s -> Dawn 15 s. Blitz compresses
// the day. The story clock runs 07:00 -> 07:00 across one full cycle.
window.B2031 = window.B2031 || {};

B2031.Clock = {
  ORDER: ['day', 'dusk', 'night', 'dawn'],

  phaseLen: function (st) {
    const C = B2031.Config;
    const table = st.mode === 'blitz' ? C.BLITZ_LEN : C.PHASE_LEN;
    return table[st.phase];
  },

  isNight: function (st) { return st.phase === 'night'; },
  isDark: function (st) { return st.phase === 'night' || st.phase === 'dusk'; },

  // "DAY 2 — 23:41 — NIGHT" for the HUD, and the ledger timestamp.
  clockText: function (st) {
    const mins = Math.floor(st.clockMin) % (24 * 60);
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    return hh + ':' + mm;
  },
  phaseLabel: function (st) {
    return 'DAY ' + st.day + ' — ' + this.clockText(st) + ' — ' + st.phase.toUpperCase();
  },

  // Advance the clock by dt seconds. Returns the phase we just left, or null.
  update: function (st, dt) {
    const C = B2031.Config;
    st.time += dt;
    st.phaseT += dt;
    // Story clock: a full cycle (210 s standard) spans 24 story hours.
    const cycleLen = this._cycleLen(st);
    st.clockMin = C.CLOCK_START_MIN + ((st.time % cycleLen) / cycleLen) * 24 * 60;
    const len = this.phaseLen(st);
    if (st.phaseT < len) return null;
    st.phaseT -= len;
    const idx = this.ORDER.indexOf(st.phase);
    const left = this.ORDER[idx];
    st.phase = this.ORDER[(idx + 1) % this.ORDER.length];
    if (st.phase === 'day') {
      st.day += 1;
      st.flags.surgeDoneToday = false;
      st.flags.waveAnnounced = false;
    }
    if (st.phase === 'night') {
      st.stats.nights += 1;
      st.flags.waveSpawned = 0;
    }
    return left;
  },

  _cycleLen: function (st) {
    const t = st.mode === 'blitz' ? B2031.Config.BLITZ_LEN : B2031.Config.PHASE_LEN;
    return t.day + t.dusk + t.night + t.dawn;
  },

  // Seconds left in the current phase (for "NIGHTFALL IN 15s" warnings).
  remaining: function (st) {
    return Math.max(0, this.phaseLen(st) - st.phaseT);
  },
};
