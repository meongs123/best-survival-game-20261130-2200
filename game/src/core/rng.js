// rng.js — seeded deterministic RNG (mulberry32) for BLACKOUT 2031.
// Every random choice in the game flows through one Rng instance created from
// ?seed=, so a screenshot run with the same seed always stages the same world.
window.B2031 = window.B2031 || {};

B2031.Rng = {
  // Create a new generator from any integer seed.
  create: function (seed) {
    let a = (seed >>> 0) || 1;
    return {
      next: function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      // Float in [min, max).
      range: function (min, max) { return min + this.next() * (max - min); },
      // Integer in [min, max] inclusive.
      int: function (min, max) { return Math.floor(this.range(min, max + 1)); },
      // Pick one element of an array.
      pick: function (arr) { return arr[Math.floor(this.next() * arr.length)]; },
      // True with probability p.
      chance: function (p) { return this.next() < p; },
    };
  },
  // Hash a short string into a stable integer seed (for ?seed=word support).
  hashSeed: function (str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  },
};
