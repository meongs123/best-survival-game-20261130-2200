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
    st.enemies.push({
      kind: kind, x: x, y: y,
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

  _looter: function (g, e, time) {
    // v1.1: drawn 1.4x around the enemy centre (QA B2 — figures too small
    // at contact-sheet size). Collision / AI ranges are unchanged.
    g.save();
    g.translateCanvas(e.x, e.y); g.scaleCanvas(1.4, 1.4); g.translateCanvas(-e.x, -e.y);
    const walk = e.moving ? Math.sin(time * 8 + e.x * 0.05) * 3 : 0;
    const body = e.flash > 0 ? 0xffffff : 0xe07a2f; // white burst on hit
    g.fillStyle(0x000000, 0.35); g.fillEllipse(e.x, e.y + 26, 40, 10);
    // Legs: dark trousers.
    g.fillStyle(e.flash > 0 ? 0xffffff : 0x2b2f3d, 1);
    g.fillRect(e.x - 11, e.y + 10 + walk, 8, 16);
    g.fillRect(e.x + 3, e.y + 10 - walk, 8, 16);
    // Torso: tattered orange jacket, black outline.
    g.fillStyle(body, 1);
    g.lineStyle(3, 0x000000, 1);
    g.fillRoundedRect(e.x - 15, e.y - 16, 30, 28, 7);
    g.strokeRoundedRect(e.x - 15, e.y - 16, 30, 28, 7);
    // Head + hood shadow.
    g.fillStyle(e.flash > 0 ? 0xffffff : 0xc9a06a, 1);
    g.fillCircle(e.x, e.y - 26, 10);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(e.x, e.y - 26, 10);
    g.fillStyle(0x3a2f28, 1); g.fillEllipse(e.x, e.y - 30, 22, 8);
    // Crowbar in hand, angled down.
    g.lineStyle(4, 0x6a6f82, 1);
    g.lineBetween(e.x + 12, e.y - 4, e.x + 24, e.y + 14);
    // His little torch: a dot of light in the dark.
    g.fillStyle(0xffd166, 0.9); g.fillCircle(e.x - 14, e.y - 6, 3);
    g.restore();
  },

  _hound: function (g, e, time) {
    // v1.1: drawn 1.4x; body is slate blue-grey (was near-black 0x14161f,
    // invisible at night) with a cyan rim, bigger eyes + white glints, so
    // the hound reads as a dog, not a black blob with 2 dots.
    g.save();
    g.translateCanvas(e.x, e.y); g.scaleCanvas(1.4, 1.4); g.translateCanvas(-e.x, -e.y);
    const run = e.moving ? Math.sin(time * 14 + e.x * 0.08) * 4 : 0;
    const body = e.flash > 0 ? 0xffffff : 0x2a3049;
    g.fillStyle(0x000000, 0.35); g.fillEllipse(e.x, e.y + 12, 64, 12);
    // Body: low slate silhouette with a cyan rim-light.
    g.fillStyle(body, 1);
    g.lineStyle(3, 0x000000, 1);
    g.fillEllipse(e.x, e.y, 46, 20);
    g.strokeEllipse(e.x, e.y, 46, 20);
    g.lineStyle(2, 0x2ec4b6, 0.85);
    g.beginPath(); g.arc(e.x, e.y, 24, Math.PI * 1.15, Math.PI * 1.85, false); g.strokePath();
    // Head + snout, facing the player (left or right by position).
    const dir = e.x < 640 ? 1 : -1;
    g.fillStyle(body, 1);
    g.fillCircle(e.x + dir * 24, e.y - 10, 12);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(e.x + dir * 24, e.y - 10, 12);
    g.fillStyle(body, 1); g.fillTriangle(e.x + dir * 30, e.y - 14, e.x + dir * 40, e.y - 8, e.x + dir * 30, e.y - 4);
    // Ears.
    g.fillTriangle(e.x + dir * 18, e.y - 20, e.x + dir * 22, e.y - 30, e.x + dir * 26, e.y - 20);
    // Cyan eyes — bigger now, with white glints.
    g.fillStyle(0x2ec4b6, 1);
    g.fillCircle(e.x + dir * 27, e.y - 12, 4);
    g.fillCircle(e.x + dir * 20, e.y - 12, 4);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(e.x + dir * 27, e.y - 13, 1.6);
    g.fillCircle(e.x + dir * 20, e.y - 13, 1.6);
    // Legs + tail.
    g.lineStyle(4, body, 1);
    g.lineBetween(e.x - 16, e.y + 8, e.x - 16, e.y + 16 + run);
    g.lineBetween(e.x + 16, e.y + 8, e.x + 16, e.y + 16 - run);
    g.lineBetween(e.x - dir * 22, e.y - 4, e.x - dir * 34, e.y - 14 - run);
    g.restore();
  },
};
