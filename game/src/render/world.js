// world.js — draws the dead city block (§2.9): roads, dead cars, a vending
// machine, roof solar panels, rubble. Age of Empires II pre-rendered-3D
// style (v1.2 restyle): directional shading, textured surfaces, 3D-tilted
// boxes and soft contact shadows — no flat fills, no thick cartoon
// outlines. No image assets, so the game stays 0-network. Static layer is
// drawn once; buildings/loot/enemies live on the dynamic layer in main.js
// because they change every frame.
window.B2031 = window.B2031 || {};

B2031.World = {
  // Fixed set dressing, positioned once per run (seeded jitter only).
  drawStatic: function (g, st, rng) {
    const A = B2031.AoE;
    const C = B2031.Config;
    // Ground: dead asphalt with a faint grid of paving-slab joints.
    g.fillStyle(0x232733, 1);
    g.fillRect(0, 0, C.W, C.H);
    // (No full-screen speckle: it cost ~30 KB of PNG per shot. Ground
    // texture comes from the slab joints, roads, kerbs and rubble.)
    g.lineStyle(1, 0x2e3342, 1);
    for (let x = 0; x < C.W; x += 80) g.lineBetween(x, 0, x, C.H);
    for (let y = 0; y < C.H; y += 80) g.lineBetween(0, y, C.W, y);
    // Roads: horizontal + vertical, dark asphalt with a sunlit kerb edge
    // and dashed centre lines.
    g.fillStyle(0x191c26, 1);
    g.fillRect(0, 300, C.W, 110);
    g.fillRect(300, 0, 110, C.H);
    g.lineStyle(1.5, 0x3a3f52, 0.8);
    g.lineBetween(0, 300, C.W, 300); g.lineBetween(0, 410, C.W, 410);
    g.lineBetween(300, 0, 300, C.H); g.lineBetween(410, 0, 410, C.H);
    g.lineStyle(3, 0x8a8f9e, 0.55);
    for (let x = 20; x < C.W; x += 64) g.lineBetween(x, 352, x + 34, 352);
    for (let y = 20; y < C.H; y += 64) g.lineBetween(352, y, 352, y + 34);
    // Sidewalk kerbs around the central plaza.
    g.lineStyle(2, 0x3a3f52, 1);
    g.strokeRect(430, 210, 420, 320);
    g.lineStyle(1, 0x565e78, 0.6);
    g.strokeRect(432, 212, 416, 316);
    // Dead cars (4): rusted hulks with shaded bodies and glass.
    this._car(g, 180, 175, 0x5a5a6a, -0.06);
    this._car(g, 1085, 165, 0x4a4a58, 0.05);
    this._car(g, 1090, 565, 0x6a5a4a, 0.12);
    this._car(g, 175, 565, 0x3f4a5a, -0.1);
    // Vending machine, front glowing faint cyan (dead, but the glow remains).
    A.isoBox(g, 406, 118, 56, 40, 6, 0x1c2b33);
    g.fillStyle(0x2ec4b6, 0.25); g.fillRect(408, 116, 52, 40);
    g.fillStyle(0x2ec4b6, 0.8); g.fillRect(414, 122, 20, 14);
    g.fillStyle(0xff9f1c, 1); g.fillRect(440, 122, 12, 6); g.fillRect(440, 132, 12, 6);
    // Roof solar panels on the north building (dead, decorative only).
    // Deliberately dark + dull so they can never be mistaken for the
    // player's built Solar Generator (bright teal, big LED — see _solar).
    g.fillStyle(0x14202c, 1);
    g.fillRect(600, 84, 170, 54);
    g.fillStyle(0x1a2a44, 0.8); g.fillRect(600, 84, 170, 10);
    g.fillStyle(0x2ec4b6, 0.25); g.fillRect(600, 84, 170, 4);
    A.sep(g, 0.5); g.strokeRect(600, 84, 170, 54);
    g.lineStyle(1, 0x2ec4b6, 0.45);
    for (let i = 1; i < 5; i++) g.lineBetween(600 + i * 34, 84, 600 + i * 34, 138);
    g.lineBetween(600, 111, 770, 111);
    g.fillStyle(0x1c2b33, 1);
    // Rubble piles and cracked slabs for texture.
    for (let i = 0; i < 14; i++) {
      const x = rng.range(40, C.W - 40), y = rng.range(40, C.H - 40);
      A.volCircle(g, x, y, rng.range(4, 12), 0x2b2f3d);
    }
    g.lineStyle(2, 0x000000, 0.6);
    g.lineBetween(500, 600, 560, 640); g.lineBetween(560, 640, 520, 680);
    // Street lamps: dead, leaning, one flickering amber bulb.
    this._lamp(g, 470, 300); this._lamp(g, 810, 300); this._lamp(g, 470, 530); this._lamp(g, 810, 530);
  },

  _car: function (g, x, y, color, rot) {
    const A = B2031.AoE;
    g.save();
    g.translateCanvas(x, y); g.rotateCanvas(rot);
    // Contact shadow + rusted body: lit roof, dark flank, rust speckle.
    A.contactShadow(g, 0, 24, 56, 10, 0.55);
    g.fillStyle(color, 1);
    g.fillRoundedRect(-48, -18, 96, 36, 8);
    g.fillStyle(A.tone(color, 0.45), 0.8); g.fillRoundedRect(-44, -16, 88, 8, 6);
    g.fillStyle(A.tone(color, -0.5), 0.7); g.fillRoundedRect(-44, 8, 88, 8, 6);
    A.sep(g, 0.5); g.strokeRoundedRect(-48, -18, 96, 36, 8);
    // Cabin glass: dark blue-grey with a diagonal reflection streak.
    g.fillStyle(0x1a2230, 1);
    g.fillRoundedRect(-18, -14, 40, 28, 5);
    g.fillStyle(0x2e3a4a, 0.8); g.fillRoundedRect(-17, -13, 38, 10, 4);
    g.lineStyle(2, 0x8ab4d8, 0.5);
    g.lineBetween(-12, 10, 8, -10);
    A.sep(g, 0.5); g.strokeRoundedRect(-18, -14, 40, 28, 5);
    // Wheels: shaded tyres with lit hubs.
    for (const [wx, wy] of [[-30, -20], [30, -20], [-30, 20], [30, 20]]) {
      A.volCircle(g, wx, wy, 9, 0x0b0d12);
      A.volCircle(g, wx, wy, 3.5, 0x6a6f82);
    }
    g.fillStyle(0xffd166, 0.5); g.fillCircle(50, -10, 4); // one headlight, dying
    g.fillStyle(0xffd166, 0.2); g.fillCircle(50, -10, 8);
    g.restore();
  },

  _lamp: function (g, x, y) {
    const A = B2031.AoE;
    A.bar(g, x, y, x, y - 52, 4, 0x11131a);
    A.volCircle(g, x, y - 54, 6, 0x1c1f2b);
    g.fillStyle(0xff9f1c, 0.35); g.fillCircle(x, y - 54, 3);
  },

  // ---- Dynamic layer: everything that moves or changes, redrawn each frame.
  drawDynamic: function (g, st, time) {
    this._drawLoot(g, st, time);
    this._drawBuildings(g, st, time);
    B2031.Enemies.drawAll(g, st, time);
    B2031.Player.draw(g, st, time);
    B2031.Particles.draw(g, st);
    this._drawFloaters(g, st);
    this._drawHalluc(g, st, time);
    if (st.tracer) {
      g.lineStyle(3, 0xffd166, 0.9);
      g.lineBetween(st.tracer.x1, st.tracer.y1, st.tracer.x2, st.tracer.y2);
    }
  },

  _drawLoot: function (g, st, time) {
    for (const l of st.loot) {
      const bobY = Math.sin(l.bob) * 3;
      // Glow ring so pickups read at a glance, even in the dark.
      g.lineStyle(2, 0xffd166, 0.7 + 0.3 * Math.sin(time * 4 + l.bob));
      g.strokeCircle(l.x, l.y + bobY, 16);
      // v1.2: a real vector icon for the item itself (icons.js) — the
      // shape on the ground is the shape in the inventory slot.
      B2031.Icons.draw(g, l.kind, l.x, l.y + bobY, 15, time);
    }
  },

  _drawBuildings: function (g, st, time) {
    // v1.3: building renderers live in render/buildings.js (B2031.Buildings).
    for (const b of st.buildings) B2031.Buildings.draw(g, b, time);
  },

  _drawFloaters: function (g, st) {
    // Floaters are Phaser Text objects, synced by main.js — nothing to draw here.
  },

  _drawHalluc: function (g, st, time) {
    // Fake shadows while Sanity is low: BIG violet-outlined figures that
    // drift toward the player (v1.1: was a small black ellipse + 2px eyes,
    // invisible black-on-black, absent 13 of 30 seconds).
    for (const h of st.halluc) {
      const a = 0.55 + 0.35 * Math.sin(time * 6 + h.x);
      g.fillStyle(0x2a1a4a, a);
      g.fillEllipse(h.x, h.y, 44, 88);
      g.lineStyle(3, 0xb388ff, a);
      g.strokeEllipse(h.x, h.y, 44, 88);
      g.fillStyle(0x2a1a4a, a);
      g.fillCircle(h.x, h.y - 52, 17);
      g.lineStyle(3, 0xb388ff, a);
      g.strokeCircle(h.x, h.y - 52, 17);
      // Big violet eyes with white cores — wrong, and the player knows it.
      g.fillStyle(0xb388ff, Math.min(1, a + 0.25));
      g.fillCircle(h.x - 6, h.y - 54, 4.5); g.fillCircle(h.x + 6, h.y - 54, 4.5);
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(h.x - 6, h.y - 54, 1.8); g.fillCircle(h.x + 6, h.y - 54, 1.8);
      // Reaching arms: the shadow wants in.
      g.lineStyle(4, 0xb388ff, a * 0.8);
      g.lineBetween(h.x - 18, h.y - 20, h.x - 30, h.y + 6);
      g.lineBetween(h.x + 18, h.y - 20, h.x + 30, h.y + 6);
    }
  },
};
