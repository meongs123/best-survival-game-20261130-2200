// save.js — best score + best days in localStorage (never network).
// A missing or corrupt store is treated as empty, never as an error.
window.B2031 = window.B2031 || {};

B2031.Save = {
  KEY: 'blackout2031-best-v1',
  load: function () {
    try {
      const raw = window.localStorage.getItem(this.KEY);
      if (!raw) return { score: 0, days: 0 };
      const v = JSON.parse(raw);
      return { score: (v.score | 0) || 0, days: (v.days | 0) || 0 };
    } catch (e) { return { score: 0, days: 0 }; }
  },
  store: function (score, days) {
    try {
      const cur = this.load();
      const next = { score: Math.max(cur.score, score | 0), days: Math.max(cur.days, days | 0) };
      window.localStorage.setItem(this.KEY, JSON.stringify(next));
      return next;
    } catch (e) { return { score: score, days: days }; }
  },
};
