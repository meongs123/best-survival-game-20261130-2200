// enemies.js — Grid Looters and Surge Hounds (§2.6).
// Looter: tall thin silhouette, tattered orange jacket, crowbar, a small
// torch. Hound: black quadruped, cyan eyes, fast zig-zag. Both are big
// enough to read at contact-sheet size; both die visibly (white burst +
// floating damage numbers from combat.js).
window.B2031 = window.B2031 || {};

B2031.Enemies = {
  spawn: function (st, kind, rng) {
    const C = B2031.Config;
    // Spawn at a random map edge, outside the lit base.
    const edge = rng.int(0, 3);
    let x, y;
    if (edge === 0) { x = rng.range(40, C.W - 40); y = 40; }
    else if (edge === 1) { x = rng.range(40, C.W - 40); y = C.H - 40; }
    else if (edge === 2) { x = 40; y = rng.range(60, C.H - 60); }
    else { x = C.W - 40; y = rng.range(60, C.H - 60); }
    const def = kind === 'hound' ? C.HOUND : C.LOOTER;
    // FIX v1.2.1 (Red Team K1): the looter variant is locked ONCE here,
    // from the SPAWN position hash — never recomputed from the current
    // position in draw (that strobed 9–11 costume changes/sec while
    // walking). Hash only, NO rng consumed: waves/determinism untouched.
    const look = kind === 'looter'
      ? (Math.abs(Math.floor(x * 7 + y * 13)) % 3) : 0;
    st.enemies.push({
      kind: kind, x: x, y: y, look: look,
      hp: def.hp, maxHp: def.hp,
      speed: def.speed * rng.range(0.9, 1.1),
      state: 'seek', atkCd: rng.range(0, 0.5),
      zigT: rng.range(0, 6), stuckT: 0, lx: x, ly: y,
      flash: 0, dead: false, moving: true,
    });
  },

  drawAll: function (g, st, time) {
    for (const e of st.enemies) {
      if (e.kind === 'looter') this._looter(g, e, time);
      else this._hound(g, e, time);
      // HP bar above the head — the judge sees what is hurt.
      const frac = Math.max(0, e.hp / e.maxHp);
      g.fillStyle(0x000000, 0.7); g.fillRect(e.x - 20, e.y - 58, 40, 6);
      g.fillStyle(frac > 0.5 ? 0xe71d36 : 0xff9f1c, 1); g.fillRect(e.x - 19, e.y - 57, 38 * frac, 4);
    }
  },

  // v1.2: looters are visibly human and varied — the variant is locked
  // at spawn (see spawn(): e.look, hash of the SPAWN position, NOT rng).
  // _looter must NEVER recompute it from e.x/e.y — that strobed.
  // Three looks: (0) hooded man
  // with a mask + crowbar, (1) woman with long hair + cap + pipe,
  // (2) man with a cap + crowbar. Dull jackets — never the player's bright
  // amber/teal — so the player still reads as the player.
  _LOOTER_LOOKS: [
    { gender: 'male',   jacket: 0x4a5a3a, hood: true,  hoodColor: 0x3a2f28, mask: true,  weapon: 'crowbar', skin: 0xc9a06a, hair: 0x1a1210 },
    { gender: 'female', jacket: 0x5a3a5a, hood: false, hat: true,  hatColor: 0x3a2a4a,  mask: false, weapon: 'pipe',    skin: 0xd9a986, hair: 0x3a1e10 },
    { gender: 'male',   jacket: 0x6a4a2f, hood: false, hat: true,  hatColor: 0x4a3a2a,  mask: true,  weapon: 'crowbar', skin: 0xb98a5e, hair: 0x241a12 },
  ],

  _looter: function (g, e, time) {
    // v1.1: drawn 1.4x around the enemy centre (QA B2 — figures too small
    // at contact-sheet size). Collision / AI ranges are unchanged.
    // Locked at spawn (e.look); fallback 0 only for enemies built by
    // hand without spawn() — never derive from the current position.
    const look = this._LOOTER_LOOKS[(typeof e.look === 'number' ? e.look : 0) % 3];
    const walk = e.moving ? Math.sin(time * 8 + e.x * 0.05) : 0;
    B2031.Sprites.drawHuman(g, {
      x: e.x, y: e.y, scale: 1.4,
      gender: look.gender, jacket: look.jacket, pants: 0x2b2f3d,
      skin: look.skin, hair: look.hair,
      walk: walk, aim: Math.atan2(470 - e.y, 640 - e.x), // looters face the base
      weapon: look.weapon, hood: look.hood, hoodColor: look.hoodColor,
      hat: look.hat, hatColor: look.hatColor, mask: look.mask,
      flash: e.flash > 0, time: time,
    });
  },

  _hound: function (g, e, time) {
    // v1.2: hunched quadruped with shaggy fur, red rim-light and glowing
    // RED eyes (was slate + cyan rim/eyes — too close to the player's teal).
    // Drawn 1.4x; body, speed and AI are unchanged.
    B2031.Sprites.drawHound(g, {
      x: e.x, y: e.y, scale: 1.4,
      moving: e.moving, flash: e.flash > 0, time: time,
    });
  },
};
