// icons.js — Age of Empires II pre-rendered-3D item icons for BLACKOUT 2031
// (v1.2 visual restyle). The 10 inventory items are drawn as dense, solid,
// textured objects — jagged steel, grained wood, coiled copper, folded
// cloth — with directional shading (lit top-left, dark bottom-right),
// a thin separator instead of a thick cartoon outline, and a soft contact
// shadow under the ground pickup. No image assets (0-network). Ground loot
// (world.js) and the HUD inventory slots (hud.js) share this code, so an
// item reads the same on the ground and in a slot. Drawn in a -18..+18 box
// centred on (x, y); `size` is the half-extent in px (ground ~15, slot ~12).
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
    // Soft contact shadow under the object (ground pickups only read as
    // "sitting on the ground" with it; in a slot it is clipped by the slot).
    B2031.AoE.contactShadow(g, 0, 13, 15, 4, 0.4);
    const fn = this['_' + kind] || this._scrap;
    fn.call(this, g, time || 0);
    g.restore();
  },

  // Jagged steel plate + bolts: brushed steel grading light-to-dark,
  // rust speckles, rivets as shaded domes, bright sheared edge top-left.
  _scrap: function (g) {
    const A = B2031.AoE;
    g.fillStyle(A.tone(0xc8ccd4, 0.25), 1);
    g.beginPath();
    g.moveTo(-14, -6); g.lineTo(-6, -13); g.lineTo(2, -8); g.lineTo(10, -13);
    g.lineTo(15, -4); g.lineTo(10, 2); g.lineTo(14, 10); g.lineTo(4, 12);
    g.lineTo(-4, 8); g.lineTo(-12, 12); g.lineTo(-15, 2); g.closePath();
    g.fillPath();
    // Volume: dark steel wedge bottom-right, bright sheared edge top-left.
    g.fillStyle(A.tone(0x8a8f9e, -0.25), 0.7);
    g.beginPath(); g.moveTo(2, 12); g.lineTo(14, 10); g.lineTo(10, 2); g.lineTo(4, 12); g.closePath(); g.fillPath();
    g.fillStyle(0xe8ecf2, 0.9);
    g.beginPath(); g.moveTo(-14, -6); g.lineTo(-6, -13); g.lineTo(2, -8); g.lineTo(-2, -3); g.lineTo(-10, -2); g.closePath(); g.fillPath();
    A.sep(g, 0.45); g.strokePath();
    // Brushed-steel scratches + rust speckle.
    g.lineStyle(1, 0x6a6f82, 0.8);
    g.lineBetween(-10, -6, 8, 6);
    g.lineStyle(1, 0x9aa0ae, 0.6);
    g.lineBetween(-11, -3, 6, 8);
    // Rivets: shaded domes (light cap, dark base).
    const riv = [[-6, -2], [5, 4], [8, -6]];
    for (const [rx, ry] of riv) A.volCircle(g, rx, ry, 2.6, 0x4a4f62);
  },

  // Log: plank with fibre grain + end-grain disc with growth rings,
  // bark-dark underside, sunlit top edge.
  _wood: function (g) {
    const A = B2031.AoE;
    A.volRect(g, -16, -7, 30, 14, 5, 0x8a5a2b);
    // Fibre grain: wavy dark lines + pale fibre highlights.
    g.lineStyle(1.2, 0x5e3a1a, 0.8);
    g.beginPath(); g.moveTo(-13, -3); g.lineTo(-2, -4); g.lineTo(10, -2); g.strokePath();
    g.beginPath(); g.moveTo(-13, 3); g.lineTo(0, 4); g.lineTo(10, 2); g.strokePath();
    g.lineStyle(1, 0xc98d4e, 0.7);
    g.beginPath(); g.moveTo(-13, 0); g.lineTo(2, -1); g.lineTo(10, 0); g.strokePath();
    // End grain: pale disc, shaded rim, two growth rings, dark core.
    A.volCircle(g, 12, 0, 7.5, 0xd9a066);
    g.lineStyle(1.2, 0x8a5a2b, 0.9); g.strokeCircle(12, 0, 4.5); g.strokeCircle(12, 0, 2);
    g.fillStyle(0x6a3a14, 0.8); g.fillCircle(12, 0, 1.2);
  },

  // Copper coil: concentric copper rings with a lit top-left arc,
  // dark inner bore, loose tail with a hooked end.
  _wire: function (g) {
    const A = B2031.AoE;
    A.volCircle(g, 0, 0, 13, 0xb45a1e);
    // Wound-coil ridges: alternating copper arcs.
    g.lineStyle(1.4, 0xd97b29, 0.8);
    g.beginPath(); g.arc(0, 0, 10.5, Math.PI * 0.15, Math.PI * 0.7, false); g.strokePath();
    g.lineStyle(1.4, 0x7a2e08, 0.8);
    g.beginPath(); g.arc(0, 0, 10.5, Math.PI * 0.65, Math.PI * 1.1, false); g.strokePath();
    g.lineStyle(1.6, 0xff9f5a, 0.85);
    g.beginPath(); g.arc(0, 0, 10.5, Math.PI * 1.1, Math.PI * 1.5, false); g.strokePath();
    A.volCircle(g, 0, 0, 8, 0x1c1f2b);
    A.volCircle(g, 0, 0, 3.5, 0xd97b29);
    // Loose tail: shaded copper bar with a hooked end.
    A.bar(g, 10, 4, 18, 11, 3.5, 0xb45a1e);
    A.bar(g, 18, 11, 14, 15, 3, 0xb45a1e);
  },

  // Folded cloth / rolled bandage: layered folds with lit crests and
  // shadowed creases, pale-blue hem, bandage roll with a shaded spiral.
  _cloth: function (g) {
    const A = B2031.AoE;
    A.volRect(g, -15, -9, 30, 18, 4, 0xe8e0c8);
    // Fold crests (lit) and creases (shadowed).
    g.fillStyle(A.tone(0xe8e0c8, 0.5), 0.8); g.fillRect(-14, -8, 8, 16);
    g.fillStyle(A.tone(0xe8e0c8, -0.3), 0.7); g.fillRect(6, -8, 8, 16);
    g.lineStyle(1.2, 0x9a8f6a, 0.7);
    g.lineBetween(-5, -9, -5, 9);
    g.lineBetween(5, -9, 5, 9);
    // Hem stripe, shaded like a woven band.
    A.volRectSq(g, -15, 4, 30, 5, 0x7fb3d5);
    // Bandage roll: white dome with a blue spiral, shaded underside.
    A.volCircle(g, 9, -5, 6.5, 0xffffff);
    g.lineStyle(1.4, 0x7fb3d5, 0.9);
    g.beginPath(); g.arc(9, -5, 3.5, 0, Math.PI * 1.5, false); g.strokePath();
    g.fillStyle(A.tone(0xffffff, -0.25), 0.6); g.fillCircle(11, -2, 2.4);
  },

  // Murky-water jerrycan: olive can with a sunlit face, dark recessed
  // handle, cap, wavy murk line and bubbles.
  _dirty: function (g) {
    const A = B2031.AoE;
    A.volRect(g, -13, -12, 26, 26, 4, 0x7a6a3f);
    // Moulded ribs on the can face.
    g.lineStyle(1.2, 0x5e522f, 0.7);
    g.lineBetween(-8, -8, -8, 10); g.lineBetween(8, -8, 8, 10);
    g.lineStyle(1, 0x9a8a55, 0.6);
    g.lineBetween(-4, -8, -4, 10); g.lineBetween(4, -8, 4, 10);
    // Handle + cap, shaded as solid lumps.
    A.volRectSq(g, -6, -17, 12, 6, 0x5e522f);
    A.volRectSq(g, 8, -17, 6, 5, 0x3a3f52);
    // Murky waterline + bubbles.
    g.lineStyle(2, 0x4a3d1e, 0.9);
    g.beginPath();
    g.moveTo(-10, 2); g.lineTo(-5, -1); g.lineTo(0, 2); g.lineTo(5, -1); g.lineTo(10, 2);
    g.strokePath();
    A.volCircle(g, -6, 8, 1.8, 0x4a3d1e); A.volCircle(g, 3, 9, 1.5, 0x4a3d1e);
  },

  // Ration can: orange tin with a sunlit crown, yellow label band,
  // brushed-steel lid with a pull tab.
  _canned: function (g) {
    const A = B2031.AoE;
    A.volRect(g, -11, -13, 22, 26, 4, 0xd97b29);
    // Label band, shaded like printed paper.
    A.volRectSq(g, -11, -4, 22, 9, 0xffd166);
    g.lineStyle(1, 0x8a5a1e, 0.6);
    g.lineBetween(-8, 0, 8, 0);
    // Lid: brushed steel ellipse with a bright rim and dark pull tab.
    g.fillStyle(A.tone(0xc8ccd4, 0.2), 1); g.fillEllipse(0, -13, 22, 7);
    g.fillStyle(0xe8ecf2, 0.8); g.fillEllipse(-3, -14.5, 12, 3);
    g.fillStyle(A.tone(0x8a8f9e, -0.2), 0.7); g.fillEllipse(4, -11.5, 10, 2.5);
    A.sep(g, 0.45); g.strokeEllipse(0, -13, 22, 7);
    A.volCircle(g, 0, -13, 2.5, 0x8a8f9e);
    A.bar(g, 0, -13, 6, -9, 2, 0x3a3f52);
    // Dented bottom edge.
    g.lineStyle(1.2, 0x7a2e08, 0.6);
    g.beginPath(); g.arc(0, 11, 8, Math.PI * 0.15, Math.PI * 0.85, false); g.strokePath();
  },

  // Drumstick: pink meat with a glossy lit crown and dark underside,
  // pale fat stripe, shaded bone with two knobs.
  _meat: function (g) {
    const A = B2031.AoE;
    // Bone first (behind the meat).
    A.bar(g, 6, 4, 15, 11, 4, 0xf2ead8);
    A.volCircle(g, 16, 12, 3.6, 0xffffff);
    A.volCircle(g, 12, 15, 3.2, 0xf2ead8);
    // Meat: shaded dome + glossy highlight + fat stripe.
    A.volEllipse(g, -2, 0, 24, 18, 0xe88a7a);
    g.lineStyle(1.6, 0xf5c6bd, 0.9);
    g.beginPath(); g.arc(-2, 0, 8, Math.PI * 1.2, Math.PI * 1.8, false); g.strokePath();
    g.fillStyle(0xc25a4a, 0.55); g.fillEllipse(0, 6, 14, 5);
  },

  // Battery cell: dark-green cylinder with a lit left edge and dark
  // right flank, gold terminal, yellow + pole.
  _cell: function (g) {
    const A = B2031.AoE;
    A.volRect(g, -9, -14, 18, 28, 4, 0x1e5c2e);
    // Cylindrical shading: bright spine left, dark flank right.
    g.fillStyle(A.tone(0x2e7a40, 0.3), 0.7); g.fillRect(-8, -12, 4, 24);
    g.fillStyle(0x0e2e16, 0.7); g.fillRect(4, -12, 4, 24);
    // Gold terminal nub + black base band.
    A.volRectSq(g, -4, -19, 8, 6, 0xc9a227);
    A.volRectSq(g, -9, 8, 18, 6, 0x11131a);
    // Yellow + pole mark, shaded.
    g.fillStyle(A.tone(0xffd166, 0.15), 1);
    g.fillRect(-2, -7, 4, 12); g.fillRect(-6, -3, 12, 4);
    g.fillStyle(A.tone(0xffd166, -0.35), 0.8);
    g.fillRect(0, -7, 2, 12); g.fillRect(0, -3, 6, 4);
    A.sep(g, 0.35); g.strokeRect(-2, -7, 4, 12); g.strokeRect(-6, -3, 12, 4);
  },

  // Cooked meal: shaded plate, steaming orange mound with chunks,
  // wisps of steam (wobble with time; frozen for screenshots).
  _cooked: function (g, time) {
    const A = B2031.AoE;
    const w = Math.sin(time * 3) * 1.5;
    g.lineStyle(2, 0xffffff, 0.85);
    g.beginPath(); g.moveTo(-6 + w, -12); g.lineTo(-8 + w, -17); g.lineTo(-5 + w, -21); g.strokePath();
    g.beginPath(); g.moveTo(5 - w, -12); g.lineTo(7 - w, -17); g.lineTo(4 - w, -21); g.strokePath();
    // Plate: shaded rim, bright inner ring.
    A.volEllipse(g, 0, 7, 32, 13, 0xe8e0c8);
    g.lineStyle(1.2, 0x9a8f6a, 0.6); g.strokeEllipse(0, 7, 26, 9);
    // Food mound: shaded dome with dark chunks and a glossy crown.
    g.fillStyle(0xff6b35, 1);
    g.beginPath(); g.arc(0, 6, 10, Math.PI, 0, false); g.closePath(); g.fillPath();
    g.fillStyle(A.tone(0xff6b35, 0.4), 0.85);
    g.beginPath(); g.arc(-2, 4, 6, Math.PI, 0, false); g.closePath(); g.fillPath();
    g.fillStyle(A.tone(0xff6b35, -0.35), 0.7);
    g.beginPath(); g.arc(3, 6, 6, Math.PI * 0.2, Math.PI * 0.9, false); g.closePath(); g.fillPath();
    A.sep(g, 0.4); g.strokePath();
    A.volCircle(g, -4, 2, 2, 0x8a3f1e); A.volCircle(g, 4, 1, 2, 0x8a3f1e); A.volCircle(g, 0, 5, 1.8, 0x6a2a12);
  },

  // Boiled water: clear bottle with a lit spine and dark flank,
  // cyan cap, shine streak, clean waterline, steam.
  _boiled: function (g, time) {
    const A = B2031.AoE;
    const w = Math.sin(time * 3 + 1) * 1.5;
    g.lineStyle(2, 0xffffff, 0.9);
    g.beginPath(); g.moveTo(-3 + w, -20); g.lineTo(-5 + w, -25); g.lineTo(-2 + w, -29); g.strokePath();
    g.beginPath(); g.moveTo(4 - w, -20); g.lineTo(6 - w, -25); g.lineTo(3 - w, -29); g.strokePath();
    // Bottle: pale-blue body, bright spine left, shaded flank right.
    g.fillStyle(0xbfe6f2, 0.92); g.fillRoundedRect(-8, -14, 16, 28, 5);
    g.fillStyle(0xe8f7fb, 0.9); g.fillRoundedRect(-7, -13, 5, 26, 3);
    g.fillStyle(0x7fb8cc, 0.7); g.fillRoundedRect(3, -13, 4, 26, 2);
    A.sep(g, 0.45); g.strokeRoundedRect(-8, -14, 16, 28, 5);
    // Neck + cyan cap, shaded.
    g.fillStyle(0xbfe6f2, 0.92); g.fillRect(-4, -19, 8, 6);
    A.sep(g, 0.4); g.strokeRect(-4, -19, 8, 6);
    A.volRectSq(g, -5, -23, 10, 5, 0x2ec4b6);
    // Shine streak + waterline.
    g.lineStyle(2, 0xffffff, 0.9);
    g.lineBetween(-4, -10, -4, 8);
    g.lineStyle(1.5, 0x4cc9f0, 0.9);
    g.lineBetween(-6, 4, 6, 4);
  },
};
