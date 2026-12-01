// world.js — draws the dead city block (§2.9): roads, dead cars, a vending
// machine, roof solar panels, rubble. All vector, bold black outlines, no
// image assets — so the game stays 0-network and the palette survives JPEG.
// Static layer is drawn once; buildings/loot/enemies live on the dynamic
// layer in main.js because they change every frame.
window.B2031 = window.B2031 || {};

B2031.World = {
  // Fixed set dressing, positioned once per run (seeded jitter only).
  drawStatic: function (g, st, rng) {
    const C = B2031.Config;
    // Ground: dead asphalt with a faint grid of paving slabs.
    g.fillStyle(0x232733, 1);
    g.fillRect(0, 0, C.W, C.H);
    g.lineStyle(1, 0x2e3342, 1);
    for (let x = 0; x < C.W; x += 80) g.lineBetween(x, 0, x, C.H);
    for (let y = 0; y < C.H; y += 80) g.lineBetween(0, y, C.W, y);
    // Roads: horizontal + vertical, with dashed centre lines.
    g.fillStyle(0x191c26, 1);
    g.fillRect(0, 300, C.W, 110);
    g.fillRect(300, 0, 110, C.H);
    g.lineStyle(3, 0x8a8f9e, 0.55);
    for (let x = 20; x < C.W; x += 64) g.lineBetween(x, 352, x + 34, 352);
    for (let y = 20; y < C.H; y += 64) g.lineBetween(352, y, 352, y + 34);
    // Sidewalk kerbs around the central plaza.
    g.lineStyle(2, 0x3a3f52, 1);
    g.strokeRect(430, 210, 420, 320);
    // Dead cars (3): body, cabin, wheels, one headlight still faintly lit.
    this._car(g, 180, 175, 0x5a5a6a, -0.06);
    this._car(g, 1085, 165, 0x4a4a58, 0.05);
    this._car(g, 1090, 565, 0x6a5a4a, 0.12);
    this._car(g, 175, 565, 0x3f4a5a, -0.1);
    // Vending machine, front glowing faint cyan (dead, but the glow remains).
    g.fillStyle(0x2ec4b6, 0.25); g.fillRect(408, 116, 52, 40);
    g.fillStyle(0x1c2b33, 1); g.fillRect(406, 114, 56, 44);
    g.lineStyle(2, 0x000000, 1); g.strokeRect(406, 114, 56, 44);
    g.fillStyle(0x2ec4b6, 0.8); g.fillRect(414, 122, 20, 14);
    g.fillStyle(0xff9f1c, 1); g.fillRect(440, 122, 12, 6); g.fillRect(440, 132, 12, 6);
    // Roof solar panels on the north building (dead, decorative only).
    // Deliberately dark + dull so they can never be mistaken for the
    // player's built Solar Generator (bright teal, big LED — see _solar).
    g.fillStyle(0x0e141f, 1); g.fillRect(600, 84, 170, 54);
    g.lineStyle(2, 0x000000, 1); g.strokeRect(600, 84, 170, 54);
    g.lineStyle(1, 0x2ec4b6, 0.45);
    for (let i = 1; i < 5; i++) g.lineBetween(600 + i * 34, 84, 600 + i * 34, 138);
    g.lineBetween(600, 111, 770, 111);
    // Rubble piles and cracked slabs for texture.
    g.fillStyle(0x2b2f3d, 1);
    for (let i = 0; i < 14; i++) {
      const x = rng.range(40, C.W - 40), y = rng.range(40, C.H - 40);
      g.fillCircle(x, y, rng.range(4, 12));
    }
    g.lineStyle(2, 0x000000, 0.6);
    g.lineBetween(500, 600, 560, 640); g.lineBetween(560, 640, 520, 680);
    // Street lamps: dead, leaning, one flickering amber bulb.
    this._lamp(g, 470, 300); this._lamp(g, 810, 300); this._lamp(g, 470, 530); this._lamp(g, 810, 530);
  },

  _car: function (g, x, y, color, rot) {
    g.save();
    g.translateCanvas(x, y); g.rotateCanvas(rot);
    g.fillStyle(0x000000, 1); g.fillRoundedRect(-52, -22, 104, 44, 8);
    g.fillStyle(color, 1); g.fillRoundedRect(-48, -18, 96, 36, 8);
    g.fillStyle(0x14161f, 1); g.fillRoundedRect(-18, -14, 40, 28, 5);
    g.fillStyle(0x0b0d12, 1);
    g.fillCircle(-30, -20, 9); g.fillCircle(30, -20, 9);
    g.fillCircle(-30, 20, 9); g.fillCircle(30, 20, 9);
    g.fillStyle(0xffd166, 0.5); g.fillCircle(50, -10, 4); // one headlight, dying
    g.restore();
  },

  _lamp: function (g, x, y) {
    g.lineStyle(4, 0x11131a, 1);
    g.lineBetween(x, y, x, y - 52);
    g.fillStyle(0x11131a, 1); g.fillCircle(x, y - 54, 6);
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
      const def = B2031.Gathering.KINDS.find(function (k) { return k.kind === l.kind; });
      const color = def ? Phaser.Display.Color.HexStringToColor(def.color).color : 0xffffff;
      // Glow ring so pickups read at a glance, even in the dark.
      g.lineStyle(2, 0xffd166, 0.7 + 0.3 * Math.sin(time * 4 + l.bob));
      g.strokeCircle(l.x, l.y + bobY, 16);
      g.fillStyle(color, 1);
      g.lineStyle(2, 0x000000, 1);
      if (l.kind === 'scrap') { g.fillRect(l.x - 9, l.y - 6 + bobY, 18, 12); g.strokeRect(l.x - 9, l.y - 6 + bobY, 18, 12); }
      else if (l.kind === 'wood') { g.fillRect(l.x - 11, l.y - 4 + bobY, 22, 8); g.strokeRect(l.x - 11, l.y - 4 + bobY, 22, 8); }
      else if (l.kind === 'wire') { g.strokeCircle(l.x, l.y + bobY, 9); g.fillCircle(l.x, l.y + bobY, 4); }
      else { g.fillCircle(l.x, l.y + bobY, 9); g.strokeCircle(l.x, l.y + bobY, 9); }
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
    // Shadow + base slab.
    g.fillStyle(0x000000, 0.35); g.fillEllipse(b.x, b.y + 46, 150, 30);
    g.fillStyle(0x3a3f52, 1); g.fillRect(b.x - 78, b.y - 40, 156, 92);
    g.lineStyle(3, 0x000000, 1); g.strokeRect(b.x - 78, b.y - 40, 156, 92);
    if (b.level === 1) {
      // Half-built: frame + tarp, open to the sky.
      g.lineStyle(4, 0x8a6a3f, 1);
      g.lineBetween(b.x - 70, b.y - 40, b.x - 70, b.y + 10);
      g.lineBetween(b.x + 70, b.y - 40, b.x + 70, b.y + 10);
      g.fillStyle(0xe07a2f, 0.85); g.fillTriangle(b.x - 78, b.y - 40, b.x + 78, b.y - 40, b.x, b.y - 78);
      g.lineStyle(2, 0x000000, 1); g.strokeTriangle(b.x - 78, b.y - 40, b.x + 78, b.y - 40, b.x, b.y - 78);
    } else {
      // Walls + door; Lv.3 adds roof + lamp.
      g.fillStyle(0x4a5068, 1); g.fillRect(b.x - 78, b.y - 40, 156, 92);
      g.lineStyle(3, 0x000000, 1); g.strokeRect(b.x - 78, b.y - 40, 156, 92);
      g.fillStyle(0x1c1f2b, 1); g.fillRect(b.x - 16, b.y + 8, 32, 44);
      g.lineStyle(2, 0x000000, 1); g.strokeRect(b.x - 16, b.y + 8, 32, 44);
      g.fillStyle(0xffd166, 0.9); g.fillRect(b.x - 60, b.y - 24, 22, 18); g.fillRect(b.x + 38, b.y - 24, 22, 18);
      if (b.level >= 3) {
        g.fillStyle(0x2b2f3d, 1); g.fillTriangle(b.x - 86, b.y - 40, b.x + 86, b.y - 40, b.x, b.y - 88);
        g.lineStyle(3, 0x000000, 1); g.strokeTriangle(b.x - 86, b.y - 40, b.x + 86, b.y - 40, b.x, b.y - 88);
        g.fillStyle(0xffd166, 0.8 + 0.2 * Math.sin(time * 3)); g.fillCircle(b.x, b.y - 88, 5);
      }
    }
    // Status lamp: green = shelter standing.
    g.fillStyle(0x2ec4b6, 1); g.fillCircle(b.x + 66, b.y - 30, 5);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(b.x + 66, b.y - 30, 5);
  },

  _campfire: function (g, b, time) {
    const flick = 1 + 0.18 * Math.sin(time * 9 + b.x);
    g.fillStyle(0x000000, 0.3); g.fillEllipse(b.x, b.y + 16, 56, 14);
    // Stone ring.
    g.fillStyle(0x6a6f82, 1);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      g.fillCircle(b.x + Math.cos(a) * 22, b.y + Math.sin(a) * 12, 6);
    }
    // Logs.
    g.lineStyle(5, 0x6a4423, 1);
    g.lineBetween(b.x - 14, b.y + 8, b.x + 14, b.y - 6);
    g.lineBetween(b.x + 14, b.y + 8, b.x - 14, b.y - 6);
    if (b.lit) {
      // Flame: two stacked triangles, amber + orange, flickering.
      g.fillStyle(0xff6b35, 1);
      g.fillTriangle(b.x - 13 * flick, b.y + 6, b.x + 13 * flick, b.y + 6, b.x, b.y - 30 * flick);
      g.fillStyle(0xffd166, 1);
      g.fillTriangle(b.x - 7 * flick, b.y + 6, b.x + 7 * flick, b.y + 6, b.x, b.y - 20 * flick);
      // Fuel gauge: tiny bar above the fire.
      const frac = Math.max(0, b.fuel / B2031.Config.BUILD.campfire.fuel);
      g.fillStyle(0x000000, 0.7); g.fillRect(b.x - 16, b.y - 44, 32, 5);
      g.fillStyle(frac > 0.3 ? 0xff9f1c : 0xe71d36, 1); g.fillRect(b.x - 15, b.y - 43, 30 * frac, 3);
    } else {
      g.fillStyle(0x3a3f52, 1); g.fillCircle(b.x, b.y - 4, 6); // cold ash
    }
  },

  _solar: function (g, b, time) {
    // v1.1: bright teal panel (was near-black navy 0x14202c, invisible at
    // night) + thick cyan grid + big glowing LED, so the built generator
    // reads as a machine, not as roof decoration.
    g.fillStyle(0x000000, 0.3); g.fillEllipse(b.x, b.y + 22, 92, 18);
    g.lineStyle(4, 0x11131a, 1); g.lineBetween(b.x, b.y + 20, b.x, b.y - 8);
    // Outer glow ring so the panel stands out of the dark ground.
    g.lineStyle(3, 0x2ec4b6, 0.55); g.strokeRect(b.x - 48, b.y - 50, 96, 50);
    g.fillStyle(0x1d7a74, 1);
    g.fillRect(b.x - 46, b.y - 48, 92, 46);
    g.lineStyle(3, 0x000000, 1); g.strokeRect(b.x - 46, b.y - 48, 92, 46);
    g.lineStyle(2, 0x7ff5e6, 1);
    g.lineBetween(b.x - 46, b.y - 25, b.x + 46, b.y - 25);
    g.lineBetween(b.x - 46, b.y - 2, b.x + 46, b.y - 2);
    g.lineBetween(b.x - 15, b.y - 48, b.x - 15, b.y - 2);
    g.lineBetween(b.x + 15, b.y - 48, b.x + 15, b.y - 2);
    // Charge LED: big, bright cyan, with a halo — visible across the map.
    const pulse = 0.75 + 0.25 * Math.sin(time * 2);
    g.fillStyle(0x2ec4b6, 0.35 * pulse); g.fillCircle(b.x + 38, b.y - 40, 13);
    g.fillStyle(0x7ff5e6, pulse); g.fillCircle(b.x + 38, b.y - 40, 7);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(b.x + 38, b.y - 40, 7);
    // Sunburst mark on the panel face: this is a generator, not a roof.
    g.fillStyle(0xffd166, 0.95);
    g.fillTriangle(b.x - 8, b.y - 44, b.x + 2, b.y - 44, b.x - 3, b.y - 30);
    g.fillTriangle(b.x + 2, b.y - 30, b.x + 10, b.y - 30, b.x - 1, b.y - 16);
  },

  _beacon: function (g, b, time) {
    // v1.1: taller mast, bigger dish, pulsing signal arcs + bright beacon
    // light, so it reads as a radio beacon, not a street lamp.
    g.fillStyle(0x000000, 0.3); g.fillEllipse(b.x, b.y + 22, 70, 14);
    g.lineStyle(6, 0x2b2f3d, 1); g.lineBetween(b.x, b.y + 20, b.x, b.y - 64);
    g.lineStyle(2, 0x000000, 1); g.lineBetween(b.x, b.y + 20, b.x, b.y - 64);
    // Dish: wide cyan-rimmed bowl facing up-right.
    g.fillStyle(0xc8ccd4, 1); g.fillEllipse(b.x + 6, b.y - 58, 40, 26);
    g.lineStyle(3, 0x000000, 1); g.strokeEllipse(b.x + 6, b.y - 58, 40, 26);
    g.lineStyle(3, 0x2ec4b6, 1); g.strokeEllipse(b.x + 6, b.y - 58, 34, 20);
    g.fillStyle(0x2ec4b6, 1); g.fillCircle(b.x + 6, b.y - 58, 5);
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
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(b.x, b.y - 84, 7);
    // Base box + cyan status strip.
    g.fillStyle(0x3a3f52, 1); g.fillRect(b.x - 22, b.y + 6, 44, 18);
    g.lineStyle(2, 0x000000, 1); g.strokeRect(b.x - 22, b.y + 6, 44, 18);
    g.fillStyle(0x2ec4b6, 0.9); g.fillRect(b.x - 18, b.y + 11, 36, 4);
  },

  _barricade: function (g, b, time) {
    const frac = Math.max(0, b.hp / b.maxHp);
    g.fillStyle(0x000000, 0.3); g.fillEllipse(b.x, b.y + 14, 56, 10);
    g.lineStyle(6, 0x8a6a3f, 1);
    g.lineBetween(b.x - 24, b.y - 12, b.x + 24, b.y + 10);
    g.lineBetween(b.x + 24, b.y - 12, b.x - 24, b.y + 10);
    g.lineStyle(4, 0x6a6f82, 1);
    g.lineBetween(b.x - 26, b.y + 2, b.x + 26, b.y + 2);
    g.lineStyle(2, 0x000000, 1);
    g.strokeRect(b.x - 26, b.y - 14, 52, 28);
    // HP bar: green -> amber -> red.
    g.fillStyle(0x000000, 0.7); g.fillRect(b.x - 22, b.y - 26, 44, 6);
    g.fillStyle(frac > 0.5 ? 0x2ec4b6 : frac > 0.25 ? 0xff9f1c : 0xe71d36, 1);
    g.fillRect(b.x - 21, b.y - 25, 42 * frac, 4);
  },

  _turret: function (g, b, time) {
    // v1.1: ~1.4x bigger body, firing cone alpha 0.08 -> 0.30 with edge
    // lines, longer barrel, big status lamp + halo — the turret must read
    // as a turret without knowing the sprite first.
    g.fillStyle(0xffd166, 0.30);
    g.fillTriangle(b.x, b.y, b.x + Math.cos(b.angle - 0.22) * 256, b.y + Math.sin(b.angle - 0.22) * 256, b.x + Math.cos(b.angle + 0.22) * 256, b.y + Math.sin(b.angle + 0.22) * 256);
    g.lineStyle(2, 0xffd166, 0.55);
    g.lineBetween(b.x, b.y, b.x + Math.cos(b.angle - 0.22) * 256, b.y + Math.sin(b.angle - 0.22) * 256);
    g.lineBetween(b.x, b.y, b.x + Math.cos(b.angle + 0.22) * 256, b.y + Math.sin(b.angle + 0.22) * 256);
    g.fillStyle(0x000000, 0.3); g.fillEllipse(b.x, b.y + 16, 68, 14);
    g.fillStyle(0x4a5068, 1); g.fillRect(b.x - 25, b.y - 8, 50, 30);
    g.lineStyle(3, 0x000000, 1); g.strokeRect(b.x - 25, b.y - 8, 50, 30);
    g.fillStyle(0x6a6f82, 1); g.fillCircle(b.x, b.y - 10, 16);
    g.lineStyle(3, 0x000000, 1); g.strokeCircle(b.x, b.y - 10, 16);
    // Barrel toward its aim — long, dark, unmistakable.
    g.lineStyle(8, 0x1c1f2b, 1);
    g.lineBetween(b.x, b.y - 10, b.x + Math.cos(b.angle) * 42, b.y - 10 + Math.sin(b.angle) * 42);
    g.fillStyle(0xffd166, 1); g.fillCircle(b.x + Math.cos(b.angle) * 42, b.y - 10 + Math.sin(b.angle) * 42, 4);
    // Status lamp: big green online lamp + halo.
    g.fillStyle(0x2ec4b6, 0.35); g.fillCircle(b.x + 19, b.y - 20, 11);
    g.fillStyle(0x2ec4b6, 1); g.fillCircle(b.x + 19, b.y - 20, 6);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(b.x + 19, b.y - 20, 6);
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
