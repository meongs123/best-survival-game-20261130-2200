// save.js — best score + best days in localStorage (never network).
// A missing or corrupt store is treated as empty, never as an error.
window.B2031 = window.B2031 || {};

B2031.Save = {
  KEY: 'blackout2031-best-v1',
  load: function () {
    try {
      const raw = window.localStorage.getItem(this.KEY);
      if (!raw) return { score: 0, days: 0, gender: 'male' };
      const v = JSON.parse(raw);
      return { score: (v.score | 0) || 0, days: (v.days | 0) || 0, gender: v.gender === 'female' ? 'female' : 'male' };
    } catch (e) { return { score: 0, days: 0, gender: 'male' }; }
  },
  store: function (score, days) {
    try {
      const cur = this.load();
      const next = { score: Math.max(cur.score, score | 0), days: Math.max(cur.days, days | 0), gender: cur.gender || 'male' };
      window.localStorage.setItem(this.KEY, JSON.stringify(next));
      return next;
    } catch (e) { return { score: score, days: days, gender: 'male' }; }
  },
  // v1.2: the menu gender pick persists across runs (same save key).
  setGender: function (gender) {
    try {
      const cur = this.load();
      const next = { score: cur.score, days: cur.days, gender: gender === 'female' ? 'female' : 'male' };
      window.localStorage.setItem(this.KEY, JSON.stringify(next));
      return next;
    } catch (e) { return { score: 0, days: 0, gender: gender }; }
  },
};
