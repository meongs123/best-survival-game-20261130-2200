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
    for (const b of st.buildings) {
      if (b.kind === 'shelter') this._shelter(g, b, time);
      else if (b.kind === 'campfire') this._campfire(g, b, time);
      else if (b.kind === 'solar') this._solar(g, b, time);
      else if (b.kind === 'beacon') this._beacon(g, b, time);
      else if (b.kind === 'barricade') this._barricade(g, b, time);
      else if (b.kind === 'turret') this._turret(g, b, time);
    }
  },

  _shelter: function (g, b, time) {
    const A = B2031.AoE;
    // Contact shadow + base slab with a 3D-tilted edge.
    A.contactShadow(g, b.x, b.y + 46, 82, 15, 0.5);
    A.isoBox(g, b.x - 78, b.y - 40, 156, 92, 8, 0x3a3f52);
    if (b.level === 1) {
      // Half-built: shaded posts + tarp roof, open to the sky.
      A.bar(g, b.x - 70, b.y - 40, b.x - 70, b.y + 10, 6, 0x8a6a3f);
      A.bar(g, b.x + 70, b.y - 40, b.x + 70, b.y + 10, 6, 0x8a6a3f);
      // Tarp: two faces — lit left slope, shaded right slope.
      g.fillStyle(A.tone(0xe07a2f, 0.25), 1);
      g.fillTriangle(b.x - 78, b.y - 40, b.x, b.y - 78, b.x, b.y - 40);
      g.fillStyle(A.tone(0xe07a2f, -0.3), 1);
      g.fillTriangle(b.x, b.y - 78, b.x + 78, b.y - 40, b.x, b.y - 40);
      A.sep(g, 0.5);
      g.strokeTriangle(b.x - 78, b.y - 40, b.x + 78, b.y - 40, b.x, b.y - 78);
    } else {
      // Walls: shaded planks + door + lit windows; Lv.3 adds roof + lamp.
      A.volRectSq(g, b.x - 78, b.y - 40, 156, 92, 0x4a5068);
      g.lineStyle(1, A.tone(0x4a5068, -0.4), 0.6);
      for (let px = b.x - 52; px < b.x + 78; px += 26) g.lineBetween(px, b.y - 40, px, b.y + 52);
      g.lineStyle(1, A.tone(0x4a5068, 0.35), 0.5);
      for (let px = b.x - 65; px < b.x + 78; px += 26) g.lineBetween(px, b.y - 40, px, b.y + 52);
      // FIX v1.2.1 (Red Team K2): right side wall — dark plank face
      // offset up-right, so the shelter reads 3/4, not flat-front.
      g.fillStyle(A.tone(0x4a5068, -0.45), 1);
      g.fillTriangle(b.x + 78, b.y - 40, b.x + 88, b.y - 50, b.x + 88, b.y + 42);
      g.fillTriangle(b.x + 78, b.y - 40, b.x + 88, b.y + 42, b.x + 78, b.y + 52);
      g.lineStyle(1, A.tone(0x4a5068, -0.6), 0.6);
      g.lineBetween(b.x + 80, b.y - 14, b.x + 88, b.y - 22);
      g.lineBetween(b.x + 80, b.y + 12, b.x + 88, b.y + 4);
      g.lineBetween(b.x + 80, b.y + 38, b.x + 88, b.y + 30);
      A.sep(g, 0.5);
      g.lineBetween(b.x + 78, b.y - 40, b.x + 88, b.y - 50);
      g.lineBetween(b.x + 88, b.y - 50, b.x + 88, b.y + 42);
      // Door: dark recessed slab with a lit top edge + handle.
      A.volRectSq(g, b.x - 16, b.y + 8, 32, 44, 0x1c1f2b);
      g.fillStyle(A.tone(0x1c1f2b, 0.4), 0.8); g.fillRect(b.x - 15, b.y + 9, 30, 3);
      A.volCircle(g, b.x + 10, b.y + 30, 2.5, 0xc9a227);
      // Windows: warm glass with frames + mullions.
      for (const wx of [b.x - 60, b.x + 38]) {
        A.volRectSq(g, wx, b.y - 24, 22, 18, 0xffd166);
        g.fillStyle(0x8a5a10, 0.5); g.fillRect(wx + 10, b.y - 24, 2, 18);
        g.fillStyle(0x8a5a10, 0.5); g.fillRect(wx, b.y - 16, 22, 2);
      }
      if (b.level === 2) {
        // FIX v1.2.1 (Red Team K2): Lv.2 — the level staged on the cover —
        // had NO roof at all (flat facade). Timber two-face roof, same
        // geometry as Lv.3 but lower peak + timber, no lamp (lamp is Lv.3).
        g.fillStyle(A.tone(0x8a6a3f, 0.25), 1);
        g.fillTriangle(b.x - 86, b.y - 40, b.x, b.y - 78, b.x, b.y - 40);
        g.fillStyle(A.tone(0x8a6a3f, -0.3), 1);
        g.fillTriangle(b.x, b.y - 78, b.x + 86, b.y - 40, b.x, b.y - 40);
        A.sep(g, 0.5);
        g.strokeTriangle(b.x - 86, b.y - 40, b.x + 86, b.y - 40, b.x, b.y - 78);
        g.lineStyle(2, A.tone(0x8a6a3f, 0.5), 0.8);
        g.lineBetween(b.x - 4, b.y - 74, b.x + 4, b.y - 78);
      }
      if (b.level >= 3) {
        // Roof: two faces, lit left slope / shaded right slope + ridge cap.
        g.fillStyle(A.tone(0x2b2f3d, 0.3), 1);
        g.fillTriangle(b.x - 86, b.y - 40, b.x, b.y - 88, b.x, b.y - 40);
        g.fillStyle(A.tone(0x2b2f3d, -0.35), 1);
        g.fillTriangle(b.x, b.y - 88, b.x + 86, b.y - 40, b.x, b.y - 40);
        A.sep(g, 0.5);
        g.strokeTriangle(b.x - 86, b.y - 40, b.x + 86, b.y - 40, b.x, b.y - 88);
        g.lineStyle(2, A.tone(0x2b2f3d, 0.5), 0.8);
        g.lineBetween(b.x - 4, b.y - 84, b.x + 4, b.y - 88);
        g.fillStyle(0xffd166, 0.8 + 0.2 * Math.sin(time * 3)); g.fillCircle(b.x, b.y - 88, 5);
        g.fillStyle(0xffd166, 0.25); g.fillCircle(b.x, b.y - 88, 10);
      }
    }
    // Status lamp: green = shelter standing.
    A.volCircle(g, b.x + 66, b.y - 30, 5, 0x2ec4b6);
  },

  _campfire: function (g, b, time) {
    const A = B2031.AoE;
    const flick = 1 + 0.18 * Math.sin(time * 9 + b.x);
    A.contactShadow(g, b.x, b.y + 16, 30, 7, 0.5);
    // Stone ring: shaded domes, lit tops.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      A.volCircle(g, b.x + Math.cos(a) * 22, b.y + Math.sin(a) * 12, 6, 0x6a6f82);
    }
    // Logs: bark-shaded bars with lit tops.
    A.bar(g, b.x - 14, b.y + 8, b.x + 14, b.y - 6, 6, 0x6a4423);
    A.bar(g, b.x + 14, b.y + 8, b.x - 14, b.y - 6, 6, 0x6a4423);
    g.lineStyle(1, 0x3a2410, 0.7);
    g.lineBetween(b.x - 12, b.y + 6, b.x + 12, b.y - 4);
    if (b.lit) {
      // Flame: three layered tongues — deep orange, amber, pale core.
      g.fillStyle(0xe64a19, 1);
      g.fillTriangle(b.x - 15 * flick, b.y + 6, b.x + 15 * flick, b.y + 6, b.x, b.y - 34 * flick);
      g.fillStyle(0xff6b35, 1);
      g.fillTriangle(b.x - 12 * flick, b.y + 6, b.x + 12 * flick, b.y + 6, b.x, b.y - 28 * flick);
      g.fillStyle(0xffd166, 1);
      g.fillTriangle(b.x - 7 * flick, b.y + 6, b.x + 7 * flick, b.y + 6, b.x, b.y - 20 * flick);
      g.fillStyle(0xfff3c4, 0.95);
      g.fillTriangle(b.x - 3.5 * flick, b.y + 6, b.x + 3.5 * flick, b.y + 6, b.x, b.y - 12 * flick);
      // Fuel gauge: tiny bar above the fire.
      const frac = Math.max(0, b.fuel / B2031.Config.BUILD.campfire.fuel);
      g.fillStyle(0x000000, 0.7); g.fillRect(b.x - 16, b.y - 44, 32, 5);
      g.fillStyle(frac > 0.3 ? 0xff9f1c : 0xe71d36, 1); g.fillRect(b.x - 15, b.y - 43, 30 * frac, 3);
    } else {
      A.volCircle(g, b.x, b.y - 4, 6, 0x3a3f52); // cold ash
    }
  },

  _solar: function (g, b, time) {
    const A = B2031.AoE;
    // v1.1: bright teal panel (was near-black navy 0x14202c, invisible at
    // night) + thick cyan grid + big glowing LED, so the built generator
    // reads as a machine, not as roof decoration.
    A.contactShadow(g, b.x, b.y + 22, 48, 9, 0.5);
    A.bar(g, b.x, b.y + 20, b.x, b.y - 8, 7, 0x11131a);
    // FIX v1.2.1 (Red Team K2): the panel is a 3D-tilted isoBox, not a
    // flat fillRect — lit top face + dark right side, light from top-left,
    // exactly like the turret base / beacon base. Front-face details
    // (grid, sheen, LED, sunburst) are drawn on the isoBox front face.
    A.isoBox(g, b.x - 48, b.y - 50, 96, 50, 10, 0x1d7a74);
    // Cell dividers carried across the lit top face (parallelogram
    // x-48..x+48 at y-50, shifted +10/-10): the top is panel, not frame.
    g.lineStyle(1.5, 0x7ff5e6, 0.8);
    for (const fx of [-15, 15]) {
      g.lineBetween(b.x + fx, b.y - 50, b.x + fx + 10, b.y - 60);
    }
    g.lineBetween(b.x - 48, b.y - 50, b.x - 38, b.y - 60);
    g.lineBetween(b.x + 48, b.y - 50, b.x + 58, b.y - 60);
    // Outer glow ring so the panel stands out of the dark ground.
    g.lineStyle(3, 0x2ec4b6, 0.55); g.strokeRect(b.x - 48, b.y - 50, 96, 50);
    // Panel face: teal body + sunlit top band + cell grid + sheen.
    g.fillStyle(0x1d7a74, 1);
    g.fillRect(b.x - 46, b.y - 48, 92, 46);
    g.fillStyle(0x7ff5e6, 0.35); g.fillRect(b.x - 46, b.y - 48, 92, 8);
    g.lineStyle(2, 0x7ff5e6, 1);
    g.lineBetween(b.x - 46, b.y - 25, b.x + 46, b.y - 25);
    g.lineBetween(b.x - 46, b.y - 2, b.x + 46, b.y - 2);
    g.lineBetween(b.x - 15, b.y - 48, b.x - 15, b.y - 2);
    g.lineBetween(b.x + 15, b.y - 48, b.x + 15, b.y - 2);
    // Diagonal sheen across the glass.
    g.fillStyle(0xffffff, 0.12);
    g.fillTriangle(b.x - 30, b.y - 48, b.x - 10, b.y - 48, b.x - 34, b.y - 2);
    g.fillTriangle(b.x - 10, b.y - 48, b.x + 6, b.y - 48, b.x - 18, b.y - 2);
    A.sep(g, 0.5); g.strokeRect(b.x - 46, b.y - 48, 92, 46);
    // Charge LED: big, bright cyan, with a halo — visible across the map.
    const pulse = 0.75 + 0.25 * Math.sin(time * 2);
    g.fillStyle(0x2ec4b6, 0.35 * pulse); g.fillCircle(b.x + 38, b.y - 40, 13);
    g.fillStyle(0x7ff5e6, pulse); g.fillCircle(b.x + 38, b.y - 40, 7);
    A.sep(g, 0.5); g.strokeCircle(b.x + 38, b.y - 40, 7);
    // Sunburst mark on the panel face: this is a generator, not a roof.
    g.fillStyle(0xffd166, 0.95);
    g.fillTriangle(b.x - 8, b.y - 44, b.x + 2, b.y - 44, b.x - 3, b.y - 30);
    g.fillTriangle(b.x + 2, b.y - 30, b.x + 10, b.y - 30, b.x - 1, b.y - 16);
  },

  _beacon: function (g, b, time) {
    const A = B2031.AoE;
    // v1.1: taller mast, bigger dish, pulsing signal arcs + bright beacon
    // light, so it reads as a radio beacon, not a street lamp.
    A.contactShadow(g, b.x, b.y + 22, 36, 7, 0.5);
    A.bar(g, b.x, b.y + 20, b.x, b.y - 64, 7, 0x2b2f3d);
    g.lineStyle(1, 0x565e78, 0.6); g.lineBetween(b.x - 2, b.y + 18, b.x - 2, b.y - 62);
    // Dish: shaded bowl facing up-right — lit rim, dark bowl, cyan hub.
    g.fillStyle(A.tone(0xc8ccd4, 0.3), 1); g.fillEllipse(b.x + 6, b.y - 58, 40, 26);
    g.fillStyle(0x8a8f9e, 1); g.fillEllipse(b.x + 6, b.y - 56, 34, 20);
    g.fillStyle(0x565e78, 1); g.fillEllipse(b.x + 8, b.y - 55, 24, 12);
    A.sep(g, 0.5); g.strokeEllipse(b.x + 6, b.y - 58, 40, 26);
    g.lineStyle(2.5, 0x2ec4b6, 1); g.strokeEllipse(b.x + 6, b.y - 58, 34, 20);
    A.volCircle(g, b.x + 6, b.y - 58, 5, 0x2ec4b6);
    // Signal arcs above the dish — the "transmitting" tell.
    const arcA = 0.5 + 0.4 * Math.sin(time * 4);
    g.lineStyle(3, 0x2ec4b6, arcA);
    g.beginPath(); g.arc(b.x + 6, b.y - 58, 30, -Math.PI * 0.85, -Math.PI * 0.15, false); g.strokePath();
    g.lineStyle(2, 0x7ff5e6, arcA * 0.8);
    g.beginPath(); g.arc(b.x + 6, b.y - 58, 42, -Math.PI * 0.85, -Math.PI * 0.15, false); g.strokePath();
    // Beacon light: big red blink on top of the mast + halo.
    const blink = Math.sin(time * 4) > 0;
    g.fillStyle(0xe71d36, blink ? 0.4 : 0.15); g.fillCircle(b.x, b.y - 84, 12);
    g.fillStyle(blink ? 0xff5a5a : 0x7a1a26, 1); g.fillCircle(b.x, b.y - 84, 7);
    A.sep(g, 0.5); g.strokeCircle(b.x, b.y - 84, 7);
    // Base box + cyan status strip, 3D-tilted.
    A.isoBox(g, b.x - 22, b.y + 6, 44, 18, 5, 0x3a3f52);
    g.fillStyle(0x2ec4b6, 0.9); g.fillRect(b.x - 18, b.y + 11, 36, 4);
    g.fillStyle(0x7ff5e6, 0.7); g.fillRect(b.x - 18, b.y + 11, 36, 1.5);
  },

  _barricade: function (g, b, time) {
    const A = B2031.AoE;
    const frac = Math.max(0, b.hp / b.maxHp);
    A.contactShadow(g, b.x, b.y + 14, 30, 5, 0.5);
    // Crossed planks: shaded timber bars with grain + nail heads.
    A.bar(g, b.x - 24, b.y - 12, b.x + 24, b.y + 10, 8, 0x8a6a3f);
    A.bar(g, b.x + 24, b.y - 12, b.x - 24, b.y + 10, 8, 0x8a6a3f);
    g.lineStyle(1, 0x5e4620, 0.7);
    g.lineBetween(b.x - 20, b.y - 9, b.x + 20, b.y + 8);
    g.lineBetween(b.x + 20, b.y - 9, b.x - 20, b.y + 8);
    // Steel crossbeam + nails.
    A.bar(g, b.x - 26, b.y + 2, b.x + 26, b.y + 2, 5, 0x6a6f82);
    for (const [nx, ny] of [[b.x - 22, b.y - 11], [b.x + 22, b.y - 11], [b.x - 22, b.y + 9], [b.x + 22, b.y + 9]]) {
      A.volCircle(g, nx, ny, 2.2, 0x3a3f52);
    }
    A.sep(g, 0.5);
    g.strokeRect(b.x - 26, b.y - 14, 52, 28);
    // HP bar: green -> amber -> red.
    g.fillStyle(0x000000, 0.7); g.fillRect(b.x - 22, b.y - 26, 44, 6);
    g.fillStyle(frac > 0.5 ? 0x2ec4b6 : frac > 0.25 ? 0xff9f1c : 0xe71d36, 1);
    g.fillRect(b.x - 21, b.y - 25, 42 * frac, 4);
  },

  _turret: function (g, b, time) {
    const A = B2031.AoE;
    // v1.1: ~1.4x bigger body, firing cone alpha 0.08 -> 0.30 with edge
    // lines, longer barrel, big status lamp + halo — the turret must read
    // as a turret without knowing the sprite first.
    g.fillStyle(0xffd166, 0.30);
    g.fillTriangle(b.x, b.y, b.x + Math.cos(b.angle - 0.22) * 256, b.y + Math.sin(b.angle - 0.22) * 256, b.x + Math.cos(b.angle + 0.22) * 256, b.y + Math.sin(b.angle + 0.22) * 256);
    g.lineStyle(2, 0xffd166, 0.55);
    g.lineBetween(b.x, b.y, b.x + Math.cos(b.angle - 0.22) * 256, b.y + Math.sin(b.angle - 0.22) * 256);
    g.lineBetween(b.x, b.y, b.x + Math.cos(b.angle + 0.22) * 256, b.y + Math.sin(b.angle + 0.22) * 256);
    A.contactShadow(g, b.x, b.y + 16, 36, 7, 0.5);
    // Base: 3D-tilted steel box; dome: shaded sphere; barrel: metal bar.
    A.isoBox(g, b.x - 25, b.y - 8, 50, 30, 6, 0x4a5068);
    A.volCircle(g, b.x, b.y - 10, 16, 0x6a6f82);
    g.fillStyle(A.tone(0x6a6f82, 0.4), 0.8); g.fillCircle(b.x - 5, b.y - 15, 6);
    // Barrel toward its aim — long, dark, unmistakable.
    A.bar(g, b.x, b.y - 10, b.x + Math.cos(b.angle) * 42, b.y - 10 + Math.sin(b.angle) * 42, 8, 0x1c1f2b);
    A.volCircle(g, b.x + Math.cos(b.angle) * 42, b.y - 10 + Math.sin(b.angle) * 42, 4, 0xffd166);
    // Status lamp: big green online lamp + halo.
    g.fillStyle(0x2ec4b6, 0.35); g.fillCircle(b.x + 19, b.y - 20, 11);
    A.volCircle(g, b.x + 19, b.y - 20, 6, 0x2ec4b6);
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
