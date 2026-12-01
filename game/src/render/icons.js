// icons.js — vector item icons for BLACKOUT 2031 (v1.2 visual polish).
// One draw call renders any of the 10 inventory items, at any size, in the
// same bold-outline vector style as the rest of the game: 2px black outline,
// flat fills, no image assets (0-network). Ground loot (world.js) and the
// HUD inventory slots (hud.js) share this code, so an item reads the same
// on the ground and in a slot. Drawn in a -18..+18 box centred on (x, y);
// `size` is the half-extent in px (ground ~15, inventory slot ~12).
// `time` only wobbles steam — frozen at 2.5s for ?shot= staging, so
// screenshots stay deterministic. No gameplay state is read or written.
window.B2031 = window.B2031 || {};

B2031.Icons = {
  // kind: 'scrap' | 'wood' | 'wire' | 'cloth' | 'dirty' | 'canned' |
  //       'meat' | 'cell' | 'cooked' | 'boiled'
  draw: function (g, kind, x, y, size, time) {
    const s = size / 18;
    g.save();
    g.translateCanvas(x, y);
    g.scaleCanvas(s, s);
    const fn = this['_' + kind] || this._scrap;
    fn.call(this, g, time || 0);
    g.restore();
  },

  // Jagged steel plate + bolts: grey, sharp corners, 3 rivets.
  _scrap: function (g) {
    g.fillStyle(0xc8ccd4, 1);
    g.lineStyle(2.5, 0x000000, 1);
    g.beginPath();
    g.moveTo(-14, -6); g.lineTo(-6, -13); g.lineTo(2, -8); g.lineTo(10, -13);
    g.lineTo(15, -4); g.lineTo(10, 2); g.lineTo(14, 10); g.lineTo(4, 12);
    g.lineTo(-4, 8); g.lineTo(-12, 12); g.lineTo(-15, 2); g.closePath();
    g.fillPath(); g.strokePath();
    // Scratch + rivets.
    g.lineStyle(1.5, 0x6a6f82, 1);
    g.lineBetween(-10, -6, 8, 6);
    g.fillStyle(0x3a3f52, 1);
    g.fillCircle(-6, -2, 2.2); g.fillCircle(5, 4, 2.2); g.fillCircle(8, -6, 2.2);
    g.lineStyle(1, 0x000000, 1);
    g.strokeCircle(-6, -2, 2.2); g.strokeCircle(5, 4, 2.2); g.strokeCircle(8, -6, 2.2);
  },

  // Log end: brown plank + pale end-grain with growth rings.
  _wood: function (g) {
    g.fillStyle(0x8a5a2b, 1);
    g.lineStyle(2.5, 0x000000, 1);
    g.fillRoundedRect(-16, -7, 30, 14, 5);
    g.strokeRoundedRect(-16, -7, 30, 14, 5);
    // Grain lines along the plank.
    g.lineStyle(1.5, 0x5e3a1a, 1);
    g.lineBetween(-13, -3, 10, -3);
    g.lineBetween(-13, 3, 10, 3);
    // End grain: pale disc with two growth rings.
    g.fillStyle(0xd9a066, 1);
    g.fillCircle(12, 0, 7.5);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(12, 0, 7.5);
    g.lineStyle(1.5, 0x8a5a2b, 1);
    g.strokeCircle(12, 0, 4.5); g.strokeCircle(12, 0, 2);
  },

  // Copper coil: concentric copper rings + a loose wire tail.
  _wire: function (g) {
    g.fillStyle(0xb45a1e, 1);
    g.fillCircle(0, 0, 13);
    g.lineStyle(2.5, 0x000000, 1); g.strokeCircle(0, 0, 13);
    g.fillStyle(0x1c1f2b, 1);
    g.fillCircle(0, 0, 8);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(0, 0, 8);
    g.fillStyle(0xd97b29, 1);
    g.fillCircle(0, 0, 3.5);
    g.lineStyle(1.5, 0x000000, 1); g.strokeCircle(0, 0, 3.5);
    // Copper highlight + loose tail with a hooked end.
    g.lineStyle(2, 0xff9f5a, 1);
    g.beginPath(); g.arc(0, 0, 10.5, Math.PI * 1.1, Math.PI * 1.5, false); g.strokePath();
    g.lineStyle(3, 0xb45a1e, 1);
    g.lineBetween(11, 5, 18, 11);
    g.lineStyle(2, 0x000000, 1);
    g.lineBetween(11, 5, 18, 11);
  },

  // Folded cloth / rolled bandage: pale blue-white folds + bandage roll.
  _cloth: function (g) {
    g.fillStyle(0xe8e0c8, 1);
    g.lineStyle(2.5, 0x000000, 1);
    g.fillRoundedRect(-15, -9, 30, 18, 4);
    g.strokeRoundedRect(-15, -9, 30, 18, 4);
    // Fold seams + a pale-blue hem stripe.
    g.lineStyle(1.5, 0x9a8f6a, 1);
    g.lineBetween(-5, -9, -5, 9);
    g.lineBetween(5, -9, 5, 9);
    g.fillStyle(0x7fb3d5, 1);
    g.fillRect(-15, 4, 30, 5);
    // Bandage roll on top: white disc with a spiral.
    g.fillStyle(0xffffff, 1);
    g.fillCircle(9, -5, 6.5);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(9, -5, 6.5);
    g.lineStyle(1.5, 0x7fb3d5, 1);
    g.beginPath(); g.arc(9, -5, 3.5, 0, Math.PI * 1.5, false); g.strokePath();
  },

  // Murky-water jerrycan: olive body, handle, cap, wavy waterline.
  _dirty: function (g) {
    g.fillStyle(0x7a6a3f, 1);
    g.lineStyle(2.5, 0x000000, 1);
    g.fillRoundedRect(-13, -12, 26, 26, 4);
    g.strokeRoundedRect(-13, -12, 26, 26, 4);
    // Handle + cap.
    g.fillStyle(0x5e522f, 1);
    g.fillRect(-6, -17, 12, 6);
    g.lineStyle(2, 0x000000, 1); g.strokeRect(-6, -17, 12, 6);
    g.fillStyle(0x3a3f52, 1);
    g.fillRect(8, -17, 6, 5);
    g.lineStyle(1.5, 0x000000, 1); g.strokeRect(8, -17, 6, 5);
    // Murky waterline + bubbles.
    g.lineStyle(2, 0x4a3d1e, 1);
    g.beginPath();
    g.moveTo(-10, 2); g.lineTo(-5, -1); g.lineTo(0, 2); g.lineTo(5, -1); g.lineTo(10, 2);
    g.strokePath();
    g.fillStyle(0x4a3d1e, 1);
    g.fillCircle(-6, 8, 1.8); g.fillCircle(3, 9, 1.5);
  },

  // Ration can: orange tin, yellow label band, silver lid.
  _canned: function (g) {
    g.fillStyle(0xd97b29, 1);
    g.lineStyle(2.5, 0x000000, 1);
    g.fillRoundedRect(-11, -13, 22, 26, 4);
    g.strokeRoundedRect(-11, -13, 22, 26, 4);
    // Label band + lid.
    g.fillStyle(0xffd166, 1);
    g.fillRect(-11, -4, 22, 9);
    g.lineStyle(1.5, 0x000000, 1);
    g.lineBetween(-11, -4, 11, -4); g.lineBetween(-11, 5, 11, 5);
    g.fillStyle(0xc8ccd4, 1);
    g.fillEllipse(0, -13, 22, 7);
    g.lineStyle(2, 0x000000, 1); g.strokeEllipse(0, -13, 22, 7);
    g.fillStyle(0x8a8f9e, 1);
    g.fillCircle(0, -13, 2.5);
    // Pull tab.
    g.lineStyle(2, 0x3a3f52, 1);
    g.lineBetween(0, -13, 6, -9);
  },

  // Drumstick: pink meat + white bone with two knobs.
  _meat: function (g) {
    // Bone first (behind the meat).
    g.lineStyle(5, 0xffffff, 1);
    g.lineBetween(6, 4, 15, 11);
    g.lineStyle(1.5, 0x000000, 1);
    g.lineBetween(6, 4, 15, 11);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(16, 12, 3.6); g.fillCircle(12, 15, 3.2);
    g.lineStyle(1.5, 0x000000, 1);
    g.strokeCircle(16, 12, 3.6); g.strokeCircle(12, 15, 3.2);
    // Meat: pink ellipse + fat stripe.
    g.fillStyle(0xe88a7a, 1);
    g.fillEllipse(-2, 0, 24, 18);
    g.lineStyle(2.5, 0x000000, 1); g.strokeEllipse(-2, 0, 24, 18);
    g.lineStyle(2, 0xf5c6bd, 1);
    g.beginPath(); g.arc(-2, 0, 8, Math.PI * 1.2, Math.PI * 1.8, false); g.strokePath();
  },

  // Battery cell: dark-green cylinder, gold terminal, yellow + pole.
  _cell: function (g) {
    g.fillStyle(0x1e5c2e, 1);
    g.lineStyle(2.5, 0x000000, 1);
    g.fillRoundedRect(-9, -14, 18, 28, 4);
    g.strokeRoundedRect(-9, -14, 18, 28, 4);
    // Gold terminal nub + black base band.
    g.fillStyle(0xc9a227, 1);
    g.fillRect(-4, -19, 8, 6);
    g.lineStyle(2, 0x000000, 1); g.strokeRect(-4, -19, 8, 6);
    g.fillStyle(0x11131a, 1);
    g.fillRect(-9, 8, 18, 6);
    // Yellow + pole mark.
    g.fillStyle(0xffd166, 1);
    g.fillRect(-2, -7, 4, 12);
    g.fillRect(-6, -3, 12, 4);
    g.lineStyle(1, 0x000000, 1);
    g.strokeRect(-2, -7, 4, 12); g.strokeRect(-6, -3, 12, 4);
  },

  // Cooked meal: plate + steaming orange mound.
  _cooked: function (g, time) {
    // Steam curls (wobble with time; frozen for screenshots).
    const w = Math.sin(time * 3) * 1.5;
    g.lineStyle(2, 0xffffff, 0.85);
    g.beginPath(); g.moveTo(-6 + w, -12); g.lineTo(-8 + w, -17); g.lineTo(-5 + w, -21); g.strokePath();
    g.beginPath(); g.moveTo(5 - w, -12); g.lineTo(7 - w, -17); g.lineTo(4 - w, -21); g.strokePath();
    // Plate + food mound + chunks.
    g.fillStyle(0xe8e0c8, 1);
    g.fillEllipse(0, 7, 32, 13);
    g.lineStyle(2.5, 0x000000, 1); g.strokeEllipse(0, 7, 32, 13);
    g.fillStyle(0xff6b35, 1);
    g.beginPath(); g.arc(0, 6, 10, Math.PI, 0, false); g.closePath();
    g.fillPath(); g.strokePath();
    g.fillStyle(0x8a3f1e, 1);
    g.fillCircle(-4, 2, 2); g.fillCircle(4, 1, 2); g.fillCircle(0, 5, 1.8);
  },

  // Boiled water: clear bottle, cyan cap, shine, clean steam.
  _boiled: function (g, time) {
    const w = Math.sin(time * 3 + 1) * 1.5;
    g.lineStyle(2, 0xffffff, 0.9);
    g.beginPath(); g.moveTo(-3 + w, -20); g.lineTo(-5 + w, -25); g.lineTo(-2 + w, -29); g.strokePath();
    g.beginPath(); g.moveTo(4 - w, -20); g.lineTo(6 - w, -25); g.lineTo(3 - w, -29); g.strokePath();
    // Bottle: pale-blue translucent body, neck, cyan cap.
    g.fillStyle(0xbfe6f2, 0.92);
    g.fillRoundedRect(-8, -14, 16, 28, 5);
    g.lineStyle(2.5, 0x000000, 1); g.strokeRoundedRect(-8, -14, 16, 28, 5);
    g.fillStyle(0xbfe6f2, 0.92);
    g.fillRect(-4, -19, 8, 6);
    g.lineStyle(2, 0x000000, 1); g.strokeRect(-4, -19, 8, 6);
    g.fillStyle(0x2ec4b6, 1);
    g.fillRect(-5, -23, 10, 5);
    g.lineStyle(1.5, 0x000000, 1); g.strokeRect(-5, -23, 10, 5);
    // Shine streak + waterline.
    g.lineStyle(2, 0xffffff, 0.9);
    g.lineBetween(-4, -10, -4, 8);
    g.lineStyle(1.5, 0x4cc9f0, 1);
    g.lineBetween(-6, 4, 6, 4);
  },
};
