// buildings.js — the six buildable structures (§2.9), moved out of
// world.js (v1.3 modularity audit) with no visual or gameplay change.
// Age of Empires II pre-rendered-3D style: directional shading, textured
// surfaces, 3D-tilted boxes and soft contact shadows.
// v2.0: every structure also casts a soft directional drop shadow to the
// south-east (light from the north-west, Iso.castShadow), matching the
// baked terrain shadows — the buildings sit ON the diorama, not on it.
window.B2031 = window.B2031 || {};

B2031.Buildings = {
  draw: function (g, b, time) {
    if (b.kind === 'shelter') this._shelter(g, b, time);
    else if (b.kind === 'campfire') this._campfire(g, b, time);
    else if (b.kind === 'solar') this._solar(g, b, time);
    else if (b.kind === 'beacon') this._beacon(g, b, time);
    else if (b.kind === 'barricade') this._barricade(g, b, time);
    else if (b.kind === 'turret') this._turret(g, b, time);
  },

  _shelter: function (g, b, time) {
    const A = B2031.AoE;
    // v2.0: directional drop shadow, south-east of the footprint.
    B2031.Iso.castShadow(g, b.x, b.y + 46, 82, 15, 0.45);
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
      // G7: one plank-line set, not two (the pale set was a second
      // antialiased line per plank for no extra read at night).
      g.lineStyle(1, A.tone(0x4a5068, -0.4), 0.6);
      for (let px = b.x - 52; px < b.x + 78; px += 26) g.lineBetween(px, b.y - 40, px, b.y + 52);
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
      // Door: dark recessed slab with a lit top edge + handle. G7: flat
      // slab + flat handle (was volRectSq + volCircle, 8 shapes).
      g.fillStyle(0x1c1f2b, 1); g.fillRect(b.x - 16, b.y + 8, 32, 44);
      g.fillStyle(A.tone(0x1c1f2b, 0.4), 0.8); g.fillRect(b.x - 15, b.y + 9, 30, 3);
      g.fillStyle(0xc9a227, 1); g.fillCircle(b.x + 10, b.y + 30, 2.5);
      // Windows: warm glass with frames + mullions. G7: flat glass
      // (was volRectSq per window).
      for (const wx of [b.x - 60, b.x + 38]) {
        g.fillStyle(0xffd166, 1); g.fillRect(wx, b.y - 24, 22, 18);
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
    // Status lamp: green = shelter standing. G7: flat dot (was volCircle).
    g.fillStyle(0x2ec4b6, 1); g.fillCircle(b.x + 66, b.y - 30, 5);
  },

  _campfire: function (g, b, time) {
    const A = B2031.AoE;
    const flick = 1 + 0.18 * Math.sin(time * 9 + b.x);
    B2031.Iso.castShadow(g, b.x, b.y + 16, 30, 7, 0.4);
    A.contactShadow(g, b.x, b.y + 16, 30, 7, 0.5);
    // Stone ring: flat stones with a lit top dot. G7: was volCircle
    // (4 layered shapes per stone) — at r=6 under firelight the flat
    // stone + dot reads the same for half the edges.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const sx = b.x + Math.cos(a) * 22, sy = b.y + Math.sin(a) * 12;
      g.fillStyle(0x6a6f82, 1); g.fillCircle(sx, sy, 6);
      g.fillStyle(A.tone(0x6a6f82, 0.45), 0.8); g.fillCircle(sx - 2, sy - 2, 2.5);
    }
    // Logs: flat bark bars. G7: thick strokes (was A.bar, 3 triangles each).
    g.lineStyle(6, 0x6a4423, 1);
    g.lineBetween(b.x - 14, b.y + 8, b.x + 14, b.y - 6);
    g.lineBetween(b.x + 14, b.y + 8, b.x - 14, b.y - 6);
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
    B2031.Iso.castShadow(g, b.x, b.y + 22, 48, 9, 0.4);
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
    // G7: the diagonal glass sheen (2 pale triangles, alpha 0.12) is
    // dropped — invisible under the night overlay, two edges saved.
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
    B2031.Iso.castShadow(g, b.x, b.y + 22, 36, 7, 0.4);
    // v1.1: taller mast, bigger dish, pulsing signal arcs + bright beacon
    // light, so it reads as a radio beacon, not a street lamp.
    A.contactShadow(g, b.x, b.y + 22, 36, 7, 0.5);
    A.bar(g, b.x, b.y + 20, b.x, b.y - 64, 7, 0x2b2f3d);
    g.lineStyle(1, 0x565e78, 0.6); g.lineBetween(b.x - 2, b.y + 18, b.x - 2, b.y - 62);
    // Dish: shaded bowl facing up-right — lit rim, dark bowl, cyan hub.
    // G7: two ellipses (was three — the middle bowl tone is dropped).
    g.fillStyle(A.tone(0xc8ccd4, 0.3), 1); g.fillEllipse(b.x + 6, b.y - 58, 40, 26);
    g.fillStyle(0x565e78, 1); g.fillEllipse(b.x + 8, b.y - 55, 24, 12);
    A.sep(g, 0.5); g.strokeEllipse(b.x + 6, b.y - 58, 40, 26);
    g.lineStyle(2.5, 0x2ec4b6, 1); g.strokeEllipse(b.x + 6, b.y - 58, 34, 20);
    A.volCircle(g, b.x + 6, b.y - 58, 5, 0x2ec4b6);
    // Signal arc above the dish — the "transmitting" tell. G7: one arc,
    // not two (the fainter outer arc was a second antialiased curve).
    const arcA = 0.5 + 0.4 * Math.sin(time * 4);
    g.lineStyle(3, 0x2ec4b6, arcA);
    g.beginPath(); g.arc(b.x + 6, b.y - 58, 30, -Math.PI * 0.85, -Math.PI * 0.15, false); g.strokePath();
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
    B2031.Iso.castShadow(g, b.x, b.y + 14, 30, 5, 0.4);
    A.contactShadow(g, b.x, b.y + 14, 30, 5, 0.5);
    // Crossed planks: flat timber bars. G7: thick strokes (was A.bar,
    // 3 triangles each) — the X silhouette + HP bar carry the read.
    g.lineStyle(8, 0x8a6a3f, 1);
    g.lineBetween(b.x - 24, b.y - 12, b.x + 24, b.y + 10);
    g.lineBetween(b.x + 24, b.y - 12, b.x - 24, b.y + 10);
    // G7: one grain line, not two.
    g.lineStyle(1, 0x5e4620, 0.7);
    g.lineBetween(b.x - 20, b.y - 9, b.x + 20, b.y + 8);
    // Steel crossbeam + nails. G7: flat beam stroke (was A.bar) + flat
    // nail heads (was volCircle each).
    g.lineStyle(5, 0x6a6f82, 1);
    g.lineBetween(b.x - 26, b.y + 2, b.x + 26, b.y + 2);
    g.fillStyle(0x3a3f52, 1);
    for (const [nx, ny] of [[b.x - 22, b.y - 11], [b.x + 22, b.y - 11], [b.x - 22, b.y + 9], [b.x + 22, b.y + 9]]) {
      g.fillCircle(nx, ny, 2.2);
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
    B2031.Iso.castShadow(g, b.x, b.y + 16, 36, 7, 0.4);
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
    // Status lamp: big green online lamp + halo. G7: flat core (was volCircle).
    g.fillStyle(0x2ec4b6, 0.35); g.fillCircle(b.x + 19, b.y - 20, 11);
    g.fillStyle(0x2ec4b6, 1); g.fillCircle(b.x + 19, b.y - 20, 6);
  },
};
