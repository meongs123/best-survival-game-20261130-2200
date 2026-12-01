// iso.js — 2.5D isometric / angled-diorama projection for BLACKOUT 2031 v2.0.
//
// The game logic still lives in plain screen space (1280x720: movement,
// ranges, pickups, waves — all untouched). This module only changes how the
// world LOOKS: ground tiles, roads and static props are drawn through the
// projection below, so the dead city block reads as a tabletop diorama
// viewed from ~40° above the horizon instead of a flat 90° top-down map.
//
// Projection: a ground square (gx, gy) becomes a diamond TW wide, TH tall.
// TH / TW = tan(40°) ≈ 0.84, so the diamond edge sits at ~40° to the
// horizontal — the "angled diorama" tilt. The grid origin is placed so the
// plaza crossing (the shelter, 640,380) lands on grid (8, 8).
//
// Everything here is pure math + drawing helpers. No gameplay state, no
// unseeded randomness: tile variation uses a position hash salted by the
// run seed, so the same seed always bakes the same ground. KOREKSI (1 Des,
// Red Team A/B bot): the gameplay LOGIC is identical to v1.3, but the RNG
// STREAM shifted — v2.0 rubble/props no longer consume the scene RNG, so
// do NOT claim byte-identical streams.
window.B2031 = window.B2031 || {};

B2031.Iso = {
  // ---- projection constants (the v2.0 render config, in-game) ----
  TW: 64,                 // diamond tile width, px
  TH: 54,                 // diamond tile height, px (54/64 -> ~40.1 deg)
  OX: 640,                // screen x of grid (0, 0)
  OY: -52,                // screen y of grid (0, 0)
  GRID: 31,               // tiles per side (0..30 covers the whole screen)
  ROAD_LO: 7,             // road bands: grid 7..9 (3 tiles, ~110 px wide)
  ROAD_HI: 9,
  PLAZA: 8,               // road crossing centre (shelter sits here)

  // ---- v2.0 lighting palette (used by render/lighting.js) ----
  LIGHT: {
    darkDay: 0x0b1026,    // daylight wash colour
    darkDusk: 0x2a1840,   // dusk: bruised purple-orange
    darkNight: 0x141233,  // night: blue-violet fog, NOT pitch black
    darkDawn: 0x1c1430,
    darkSurge: 0x1a0f33,
    fogTint: 0x9d94d8,    // pale lavender fog
    warmCore: 0xff9f1c,   // campfire / torch core
    warmHalo: 0xff6b35,   // campfire halo
    coolTeal: 0x2ec4b6,   // solar / beacon glow
  },

  // Grid (gx, gy) -> screen { x, y }. Works with fractional coords too,
  // so road centrelines and kerbs can be placed between tiles.
  project: function (gx, gy) {
    return {
      x: this.OX + (gx - gy) * (this.TW / 2),
      y: this.OY + (gx + gy) * (this.TH / 2),
    };
  },

  // Screen { x, y } -> grid { gx, gy } (inverse of project).
  unproject: function (sx, sy) {
    const a = (sx - this.OX) / (this.TW / 2);
    const b = (sy - this.OY) / (this.TH / 2);
    return { gx: (a + b) / 2, gy: (b - a) / 2 };
  },

  // Zone of a tile: what the ground is made of there. Roads are the two
  // diagonal bands crossing at the plaza; the plaza is their overlap.
  // Near-road tiles are cracked concrete; far corners are wild grass;
  // everything else is cracked dead earth.
  zone: function (gx, gy) {
    const onA = gy >= this.ROAD_LO && gy <= this.ROAD_HI;
    const onB = gx >= this.ROAD_LO && gx <= this.ROAD_HI;
    if (onA && onB) return 'plaza';
    if (onA || onB) return 'road';
    const nearA = Math.abs(gy - this.PLAZA) <= 2;
    const nearB = Math.abs(gx - this.PLAZA) <= 2;
    if (nearA || nearB) return 'rubble';
    const sum = gx + gy, dif = Math.abs(gx - gy);
    if (sum < 7 || sum > 25 || dif > 15) return 'grass';
    return 'earth';
  },

  // Deterministic 0..1 hash of integer coords + salt. Tile texture,
  // cracks and grass all key off this — no RNG stream is consumed, so
  // the gameplay LOGIC is identical to v1.3 for the same seed (the RNG
  // stream itself shifted in v2.0 — see the header note above).
  hash: function (x, y, salt) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 974634211)) | 0;
    h = (h ^ (h >>> 13)) | 0;
    h = Math.imul(h, 1274126177);
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 4294967295;
  },

  // Canvas-2D path for one diamond tile (corners at the grid points).
  diamondPath: function (ctx, gx, gy) {
    const a = this.project(gx, gy);
    const b = this.project(gx + 1, gy);
    const c = this.project(gx + 1, gy + 1);
    const d = this.project(gx, gy + 1);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
  },

  // Soft directional drop shadow for Phaser Graphics: light comes from
  // the north-west, so every shadow falls to the south-east. ONE wide
  // faint ellipse, offset down-right from the footprint. G7 (1 Des):
  // was two stacked ellipses (wide faint + smaller darker core) — the
  // second ellipse was a second antialiased edge per shadow x ~15
  // shadows/frame, and the contact shadow underneath already supplies
  // the dark core. One ellipse still reads as the directional sun.
  // (x, y) = ground anchor, rx/ry = footprint half-extents, a = peak alpha.
  castShadow: function (g, x, y, rx, ry, a) {
    const peak = a === undefined ? 0.4 : a;
    const dx = rx * 0.42, dy = ry * 0.85;
    g.fillStyle(0x000000, peak * 0.5);
    g.fillEllipse(x + dx, y + dy, rx * 2.1, ry * 2.1);
  },

  // Same directional shadow for the 2D-canvas baker (terrain.js): one
  // soft ellipse, offset south-east from the anchor. G7: was two
  // layered ellipses; the single wide one carries the direction.
  canvasShadow: function (ctx, x, y, rx, ry, a) {
    const dx = rx * 0.45, dy = ry * 0.9;
    ctx.fillStyle = 'rgba(0,0,0,' + (a * 0.4).toFixed(3) + ')';
    ctx.beginPath(); ctx.ellipse(x + dx, y + dy, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2); ctx.fill();
  },
};
