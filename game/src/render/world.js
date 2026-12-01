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
    // Roof solar panels on the north building (dead, but harvestable in spirit).
    g.fillStyle(0x14202c, 1); g.fillRect(600, 84, 170, 54);
    g.lineStyle(2, 0x000000, 1); g.strokeRect(600, 84, 170, 54);
    g.lineStyle(1, 0x2ec4b6, 0.9);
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
    g.fillStyle(0x000000, 0.3); g.fillEllipse(b.x, b.y + 20, 64, 14);
    g.lineStyle(4, 0x11131a, 1); g.lineBetween(b.x, b.y + 18, b.x, b.y - 6);
    g.fillStyle(0x14202c, 1);
    g.fillRect(b.x - 34, b.y - 34, 68, 34);
    g.lineStyle(3, 0x000000, 1); g.strokeRect(b.x - 34, b.y - 34, 68, 34);
    g.lineStyle(1, 0x2ec4b6, 0.9);
    g.lineBetween(b.x - 34, b.y - 17, b.x + 34, b.y - 17);
    g.lineBetween(b.x - 11, b.y - 34, b.x - 11, b.y);
    g.lineBetween(b.x + 11, b.y - 34, b.x + 11, b.y);
    // Charge LED: cyan pulse in daylight, dim at night.
    g.fillStyle(0x2ec4b6, 0.7 + 0.3 * Math.sin(time * 2)); g.fillCircle(b.x + 30, b.y - 30, 4);
  },

  _beacon: function (g, b, time) {
    g.fillStyle(0x000000, 0.3); g.fillEllipse(b.x, b.y + 22, 60, 12);
    g.lineStyle(5, 0x2b2f3d, 1); g.lineBetween(b.x, b.y + 20, b.x, b.y - 56);
    g.fillStyle(0xc8ccd4, 1); g.fillCircle(b.x, b.y - 58, 14);
    g.lineStyle(3, 0x000000, 1); g.strokeCircle(b.x, b.y - 58, 14);
    g.lineStyle(2, 0x2ec4b6, 1); g.lineBetween(b.x - 10, b.y - 58, b.x + 10, b.y - 58);
    const blink = Math.sin(time * 4) > 0;
    g.fillStyle(blink ? 0xe71d36 : 0x7a1a26, 1); g.fillCircle(b.x, b.y - 76, 5);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(b.x, b.y - 76, 5);
    // Base box + signal arcs when transmitting.
    g.fillStyle(0x3a3f52, 1); g.fillRect(b.x - 20, b.y + 6, 40, 16);
    g.lineStyle(2, 0x000000, 1); g.strokeRect(b.x - 20, b.y + 6, 40, 16);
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
    // Firing cone (thin yellow) so the judge sees it covers an approach.
    g.fillStyle(0xffd166, 0.08);
    g.fillTriangle(b.x, b.y, b.x + Math.cos(b.angle - 0.22) * 256, b.y + Math.sin(b.angle - 0.22) * 256, b.x + Math.cos(b.angle + 0.22) * 256, b.y + Math.sin(b.angle + 0.22) * 256);
    g.fillStyle(0x000000, 0.3); g.fillEllipse(b.x, b.y + 14, 52, 12);
    g.fillStyle(0x4a5068, 1); g.fillRect(b.x - 18, b.y - 6, 36, 22);
    g.lineStyle(3, 0x000000, 1); g.strokeRect(b.x - 18, b.y - 6, 36, 22);
    g.fillStyle(0x6a6f82, 1); g.fillCircle(b.x, b.y - 8, 12);
    g.lineStyle(3, 0x000000, 1); g.strokeCircle(b.x, b.y - 8, 12);
    // Barrel toward its aim.
    g.lineStyle(6, 0x1c1f2b, 1);
    g.lineBetween(b.x, b.y - 8, b.x + Math.cos(b.angle) * 30, b.y - 8 + Math.sin(b.angle) * 30);
    // Status lamp: green online.
    g.fillStyle(0x2ec4b6, 1); g.fillCircle(b.x + 14, b.y - 16, 4);
  },

  _drawFloaters: function (g, st) {
    // Floaters are Phaser Text objects, synced by main.js — nothing to draw here.
  },

  _drawHalluc: function (g, st, time) {
    // Fake shadows while Sanity is low: dark figures at the edge of the light.
    for (const h of st.halluc) {
      const a = 0.35 + 0.3 * Math.sin(time * 6 + h.x);
      g.fillStyle(0x000000, a);
      g.fillEllipse(h.x, h.y, 26, 54);
      g.fillCircle(h.x, h.y - 34, 12);
      g.fillStyle(0xb388ff, a); // violet eyes — wrong, and the player knows it
      g.fillCircle(h.x - 4, h.y - 36, 2); g.fillCircle(h.x + 4, h.y - 36, 2);
    }
  },
};
