// gathering.js — loot spawns, pickup and the inventory (§2.3).
// Walk over a pickup to take it: the item tweens to the player, a floating
// "+1 SCRAP" pops, the ledger notes it. Sanity below 30% SHRINKS the pickup
// radius 25% (v1.1: the old code multiplied by 1.25 — the wrong sign, a buff).
window.B2031 = window.B2031 || {};

B2031.Gathering = {
  // Loot kinds: weight, world colour, and the inventory key they fill.
  KINDS: [
    { kind: 'scrap',  w: 26, color: '#c8ccd4' },
    { kind: 'wood',   w: 20, color: '#b07a3f' },
    { kind: 'wire',   w: 14, color: '#2ec4b6' },
    { kind: 'cloth',  w: 10, color: '#e8e0c8' },
    { kind: 'dirty',  w: 18, color: '#7a6a3f' }, // v1.1: 12 -> 18 — seed 22's balance run found only 3 dirty in a whole run (supply floor too low, win still RNG-gated)
    { kind: 'canned', w: 9,  color: '#ff9f1c' },
    { kind: 'cell',   w: 5,  color: '#7b2cbf' },
    { kind: 'meat',   w: 4,  color: '#e71d36' },
  ],
  // Fixed scavenging spots: dead cars, vending machine, crates, roof panels.
  SPOTS: [
    { x: 180, y: 180, kind: 'scrap' }, { x: 240, y: 150, kind: 'scrap' },
    { x: 1080, y: 160, kind: 'wire' }, { x: 1120, y: 210, kind: 'scrap' },
    { x: 170, y: 560, kind: 'wood' },  { x: 220, y: 600, kind: 'wood' },
    { x: 1090, y: 560, kind: 'cloth' },{ x: 1040, y: 600, kind: 'wire' },
    { x: 420, y: 130, kind: 'canned' },{ x: 860, y: 140, kind: 'dirty' },
    { x: 430, y: 620, kind: 'dirty' }, { x: 850, y: 620, kind: 'cell' },
    { x: 960, y: 620, kind: 'dirty' }, // v1.1: 3rd fixed dirty spot — the water supply floor (seed 22 found only 3 dirty/run)
    { x: 640, y: 120, kind: 'wire' },  { x: 640, y: 640, kind: 'scrap' },
    { x: 330, y: 340, kind: 'wood' },  { x: 950, y: 340, kind: 'scrap' },
  ],

  init: function (st, rng) {
    for (const s of this.SPOTS) {
      st.loot.push({ kind: s.kind, x: s.x + rng.range(-14, 14), y: s.y + rng.range(-10, 10), bob: rng.range(0, 6.28) });
    }
    // v1.1 (R8 onboarding): 2 scrap right on the player's walk-out path
    // from spawn (640,470) — the first pickup lands within seconds, with
    // no tutorial screen. The floater hint is added in main.js startRun.
    st.loot.push({ kind: 'scrap', x: 640, y: 545, bob: 0 });
    st.loot.push({ kind: 'scrap', x: 585, y: 520, bob: 2 });
    // A few extra random scatters so no two seeds play identically.
    for (let i = 0; i < 10; i++) this.spawnRandom(st, rng);
  },

  spawnRandom: function (st, rng) {
    const total = this.KINDS.reduce(function (a, k) { return a + k.w; }, 0);
    let roll = rng.range(0, total);
    let kind = 'scrap';
    for (const k of this.KINDS) { roll -= k.w; if (roll <= 0) { kind = k.kind; break; } }
    st.loot.push({
      kind: kind,
      x: rng.range(90, B2031.Config.W - 90),
      y: rng.range(100, B2031.Config.H - 70),
      bob: rng.range(0, 6.28),
    });
  },

  // Each dawn, fresh salvage appears at the edges of the block.
  dawnRestock: function (st, rng) {
    for (let i = 0; i < 6; i++) this.spawnRandom(st, rng);
    B2031.State.log(st, 'Dawn — fresh salvage appeared on the block');
  },

  update: function (st, dt) {
    const C = B2031.Config;
    const p = st.player;
    const slow = st.res.sanity < C.SANITY_HALLUC_BELOW ? 0.75 : 1; // low sanity SHRINKS the pickup radius 25%
    for (let i = st.loot.length - 1; i >= 0; i--) {
      const l = st.loot[i];
      l.bob += dt;
      const d = Math.hypot(l.x - p.x, l.y - p.y);
      if (d < C.PICKUP_RADIUS * slow) {
        st.loot.splice(i, 1);
        this.collect(st, l.kind);
      }
    }
  },

  collect: function (st, kind) {
    st.inv[kind] = (st.inv[kind] || 0) + 1;
    st.stats.gathered += 1;
    st.stats.gatheredBy[kind] = (st.stats.gatheredBy[kind] || 0) + 1;
    const def = B2031.State.INV_DEFS.find(function (d) { return d.id === kind; });
    const label = def ? def.label : kind.toUpperCase();
    st.floaters.push({ x: st.player.x, y: st.player.y - 48, txt: '+1 ' + label, color: '#ffffff', t: 0, ttl: 1.1 });
    B2031.Particles.burst(st, st.player.x, st.player.y - 20, 6, '#ffd166');
    if (st.stats.gathered % 5 === 0) {
      B2031.State.log(st, 'Gathered ' + st.stats.gathered + ' resources so far');
    }
  },
};
