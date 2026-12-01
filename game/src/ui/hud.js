// hud.js — the Illustrated Survival HUD (Pilar 3, v2.0).
// The emergency grid-control panel, restyled as aged Lamphollow brass
// and worn wood: every surface is a riveted plate with a warm gold
// frame — no image assets, 100% offline, deterministic. (G7: the
// procedural speckle + grain are gone — see HudStyle.panel.)
// the same clock / grid load / objective / rescue lines, the same 10
// inventory slots, the same 5 craft cards, the same prompt and the
// same medkit counter — only the chrome around them changed. Nothing
// is added to the middle of the screen: the plates hug the edges.
window.B2031 = window.B2031 || {};

// Shared illustrated-panel toolkit. Every HUD surface in the game
// (hud, radar, menus, ledger, summary) draws through these helpers,
// so the brass-and-wood language stays consistent. hud.js loads
// before the other ui/ files, so this is defined by the time they run.
B2031.HudStyle = {
  // Aged plate colours.
  WOOD: 0x241a10,     // worn walnut body
  WOOD_DK: 0x150e07,  // deep inset / slot well
  WOOD_LT: 0x3d2c19,  // sunlit top edge
  INK: 0x0d0805,      // bar trough, darkest shade
  BRASS: 0xc9a227,    // frame metal
  BRASS_LT: 0xf0d48a, // frame highlight
  BRASS_DK: 0x6e5518, // frame shadow / thin rim
  RUST: 0x8a3a2a,     // unaffordable frame
  // Text colours — warm parchment on dark wood.
  CREAM: '#f2e8d5',
  PARCH: '#c9b48a',
  MUTED: '#9a8a68',
  AMBER: '#ff9f1c',
  GOLD: '#ffd166',
  TEAL: '#2ec4b6',

  // G7 (HUD entropy cut, Huda2): the speckle flecks + wobbly grain lines
  // are GONE from panel(). At 1280x720 they were near-invisible 1px
  // noise, but every fleck / line broke PNG runs across every panel
  // (speckle alone was up to 28 flecks x ~10 panels per frame). Wood
  // texture is now carried by the lit top edge + dark base + brass
  // frame + flat corner rivets. speckle()/grain() deleted (git history
  // has them if texture ever returns).

  // One flat brass rivet per corner: a solid dot reads the same as the
  // old 5-shape volCircle dome (base + lit cap + dark crescent + rim
  // arc + separator) at 3 px, for a fraction of the PNG cost.
  rivets: function (g, x, y, w, h) {
    var px = [x + 8, x + w - 8], py = [y + 8, y + h - 8];
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
      g.fillStyle(this.BRASS, 1);
      g.fillCircle(px[i], py[j], 3);
      g.fillStyle(this.BRASS_LT, 0.9);
      g.fillCircle(px[i] - 1, py[j] - 1, 1);
    }
  },

  // The standard plate: walnut body, lit top edge, dark base, a 2px
  // brass frame, and flat rivets on anything big enough to hold them.
  // `frame` overrides the frame colour (e.g. rust for unaffordable);
  // `wash` tints the body. G7: the body is OPAQUE — `alpha` is accepted
  // for call-site compatibility but ignored. At 0.85-0.92 the terrain
  // bled through at 8-15% and every panel interior (~200k px/frame)
  // inherited the terrain's per-pixel noise; opaque walnut is the
  // colour the plate was already meant to be, and text over it reads
  // better (precedent: the help panel was already alpha 1.0). The
  // pale inner hairline is also gone: one 2px frame + lit top edge
  // carry the plate; the hairline was a second 1px ring on every panel.
  panel: function (g, x, y, w, h, alpha, frame, wash) {
    var fr = frame === undefined ? this.BRASS : frame;
    g.fillStyle(this.WOOD, 1);
    g.fillRoundedRect(x, y, w, h, 4);
    if (wash !== undefined) {
      g.fillStyle(wash, 0.28);
      g.fillRoundedRect(x + 1, y + 1, w - 2, h - 2, 3);
    }
    g.fillStyle(this.WOOD_LT, 0.5);
    g.fillRect(x + 3, y + 1, w - 6, 3);
    g.fillStyle(this.INK, 0.4);
    g.fillRect(x + 3, y + h - 4, w - 6, 3);
    g.lineStyle(2, fr, 0.95);
    g.strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, 4);
    // G7: rivets only on the big plates (resource panel, clock plaque,
    // ledger, menu / summary). On a 126x44 craft card or a 20px strip
    // a 3px dome is barely readable at 1280x720, but it still costs
    // its anti-aliased edge on every frame — 20 rivets dropped in the
    // cover frame alone. The hero plates keep all four corners.
    if (w >= 200 && h >= 80) this.rivets(g, x, y, w, h);
  },

  // Resource bar: dark inset trough with a thin brass rim, a fill
  // graded lit-on-top / dark-at-base, and the old red pulse when low.
  // G7: the trough is opaque (was 0.9 — terrain bled through the
  // 6 troughs); the lit/dark fill bands stay — they are flat rects,
  // cheap to compress, and they are what makes the bar read as shaded.
  bar: function (g, x, y, w, h, frac, color, low, time) {
    var A = B2031.AoE;
    var f = Math.max(0, Math.min(1, frac));
    g.fillStyle(this.INK, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(color, 1);
    g.fillRect(x + 1, y + 1, (w - 2) * f, h - 2);
    g.fillStyle(A.tone(color, 0.45), 0.55);
    g.fillRect(x + 1, y + 1, (w - 2) * f, 3);
    g.fillStyle(A.tone(color, -0.35), 0.5);
    g.fillRect(x + 1, y + h - 4, (w - 2) * f, 3);
    g.lineStyle(1, this.BRASS_DK, 0.85);
    g.strokeRect(x, y, w, h);
    if (low) {
      g.lineStyle(2, 0xe71d36, 0.6 + 0.4 * Math.sin(time * 6));
      g.strokeRect(x, y, w, h);
    }
  },

  // Small slot / card well: deep inset, lit top lip, brass rim when
  // occupied (or affordable), dull brown rim when empty. G7: the well
  // is opaque (was 0.85) and the inner hairline is gone — one rim per
  // slot instead of two rings x 10 slots; the lit lip stays.
  chip: function (g, x, y, w, h, lit) {
    g.fillStyle(this.WOOD_DK, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(this.WOOD_LT, 0.5);
    g.fillRect(x + 1, y + 1, w - 2, 2);
    g.lineStyle(1, lit ? this.BRASS : 0x4a3f2c, 1);
    g.strokeRect(x, y, w, h);
  },
};

B2031.HUD = {
  FONT: 'monospace',
  // Create all HUD text objects once; update() only rewrites changed strings.
  create: function (scene) {
    const t = {};
    const S = B2031.HudStyle;
    const mk = function (x, y, size, color, align) {
      const o = scene.add.text(x, y, '', { fontFamily: B2031.HUD.FONT, fontSize: size + 'px', color: color });
      o.setDepth(30);
      if (align === 'center') o.setOrigin(0.5, 0);
      if (align === 'right') o.setOrigin(1, 0);
      return o;
    };
    t.clock = mk(640, 10, 22, S.CREAM, 'center');
    // G7: secondary HUD text is 1px smaller (clock stays 22px). Glyph
    // edges are the HUD's main remaining PNG cost (~63k zopfli in the
    // cover frame); 11-12px monospace at 720p stays legible, and no
    // line of content is shortened or removed.
    t.gridLoad = mk(640, 36, 12, S.TEAL, 'center');
    t.rescue = mk(640, 84, 11, S.GOLD, 'center'); // R4: Rescue % on the HUD
    t.resLabels = [];
    t.resValues = [];
    for (let i = 0; i < 6; i++) {
      t.resLabels.push(mk(16, 12 + i * 26, 12, S.CREAM));
      t.resValues.push(mk(216, 12 + i * 26, 12, S.CREAM, 'right'));
    }
    t.objective = mk(640, 62, 13, S.GOLD, 'center');
    t.prompt = mk(640, 592, 14, S.CREAM, 'center');
    t.craftLabels = [];
    for (let i = 0; i < 5; i++) t.craftLabels.push(mk(0, 0, 10, S.CREAM, 'center'));
    t.invCounts = [];
    for (let i = 0; i < 10; i++) t.invCounts.push(mk(0, 0, 9, S.CREAM, 'center'));
    t.medkit = mk(1248, 692, 11, S.TEAL, 'right');
    // v1.2: the chosen survivor, so the menu gender pick is visible in-run.
    t.survivor = mk(16, 180, 11, S.GOLD);
    // v1.3: status pills beside the resource bars — 8 reusable labels;
    // StatusEffects.draw() positions + fills them, HUD.draw() clears them.
    t.pills = [];
    for (let i = 0; i < 8; i++) t.pills.push(mk(232, 12, 10, S.CREAM));
    // G7: the persistent controls footer is GONE (was 'WASD MOVE ·
    // MOUSE AIM · CLICK SWING · E INTERACT', ~45 static glyphs). It was
    // the only HUD line carrying no live state, and the full control
    // list still lives on the main menu + How to Play (H/C), while the
    // [E]/[F] context prompt teaches interaction in situ. The text
    // object stays (main.js clears it in the menu/summary branch).
    t.hint = mk(16, 692, 11, S.MUTED);
    t.hint.setText('');
    return t;
  },

  // Draw bar backgrounds + fills into the HUD graphics layer each frame.
  draw: function (g, st, texts) {
    const C = B2031.Config;
    const S = B2031.HudStyle;
    // Top-left panel backing: riveted walnut plate, brass frame.
    S.panel(g, 8, 6, 220, 168, 0.88);
    // Six resource bars.
    for (let i = 0; i < 6; i++) {
      const def = B2031.State.RES_DEFS[i];
      const v = st.res[def.id];
      const y = 14 + i * 26;
      const col = Phaser.Display.Color.HexStringToColor(def.color).color;
      S.bar(g, 86, y, 104, 14, v / 100, col, v < 25, st.time);
      texts.resLabels[i].setText(def.label);
      texts.resValues[i].setText(Math.ceil(v) + '%');
      const low = v < 25;
      texts.resValues[i].setColor(low ? '#ff5a5a' : S.CREAM);
    }
    // v1.3: live status pills beside the bars (real effects only).
    B2031.StatusEffects.draw(g, st, texts);
    // Clock + grid load + objective + rescue: texts first, then the
    // plaque is sized to the widest line so long objectives never
    // spill past the brass frame.
    texts.clock.setText(B2031.Clock.phaseLabel(st));
    texts.gridLoad.setText('GRID LOAD ' + this._gridLoad(st) + '% · BATTERY ' + Math.ceil(st.res.battery) + '%');
    texts.objective.setText(this._objective(st));
    // Rescue progress on the HUD (v1.1 R4): visible whenever a beacon
    // exists or any rescue % has been earned — never hidden in state only.
    const beacon = st.buildings.some(function (b) { return b.kind === 'beacon'; });
    if (st.stats.rescue > 0 || beacon) {
      texts.rescue.setText('RESCUE ' + st.stats.rescue + '% · ' + (st.flags.beaconActive ? 'SIGNAL HOLDING — SURVIVE TO DAY 5' : 'BEACON BUILT — HOLD E AT THE BEACON TO TRANSMIT'));
    } else {
      texts.rescue.setText('');
    }
    const cw = Math.max(300, Math.min(470,
      Math.max(texts.clock.width, texts.gridLoad.width, texts.objective.width, texts.rescue.width) + 40));
    S.panel(g, 640 - cw / 2, 4, cw, 106, 0.85);
    // Context prompt above the inventory, on its own small plaque
    // (skipped when there is nothing to say).
    texts.prompt.setText(B2031.Player.contextPrompt(st));
    if (texts.prompt.text) {
      const pw = Math.min(560, texts.prompt.width + 30);
      S.panel(g, 640 - pw / 2, 588, pw, 26, 0.85);
    }
    // Inventory: 10 slots along the bottom centre.
    const slotW = 52, startX = 640 - (10 * slotW) / 2;
    for (let i = 0; i < 10; i++) {
      const def = B2031.State.INV_DEFS[i];
      const x = startX + i * slotW, y = 668;
      const n = st.inv[def.id] || 0;
      S.chip(g, x + 3, y, 46, 44, n > 0);
      // v1.2: the same vector icon as on the ground (icons.js), sized to
      // read inside a 46x44 slot — shape, not a coloured dot.
      B2031.Icons.draw(g, def.id, x + 26, y + 13, 12, st.time);
      texts.invCounts[i].setPosition(x + 26, y + 26);
      texts.invCounts[i].setText(def.label + ' ' + n);
      texts.invCounts[i].setColor(n > 0 ? S.CREAM : '#6a6252');
    }
    // v1.2: survivor tag under the resource panel — the menu gender pick,
    // visible in-run next to the sprite itself. A slim brass plate so
    // ground loot behind it can never wash the text out.
    S.panel(g, 8, 176, 250, 20, 0.88);
    texts.survivor.setText('SURVIVOR: ' + (st.player.gender === 'female' ? 'WANITA · TEAL JACKET' : 'PRIA · AMBER JACKET'));
    // Craft hotkey bar: 5 recipes, cost shown, red when unaffordable.
    const cw2 = 132, cx0 = 640 - (5 * cw2) / 2;
    const SHORT = { scrap: 'SCR', wood: 'WD', wire: 'WR', cloth: 'CL', cell: 'CELL' };
    for (let i = 0; i < 5; i++) {
      const r = C.RECIPES[i];
      const x = cx0 + i * cw2, y = 618;
      const ok = B2031.Crafting.canAfford(st, r.cost);
      const active = st.flags.craftProgress && st.flags.craftProgress.kind === ['campfire', 'solar', 'beacon', 'barricade', 'turret'][i];
      S.panel(g, x + 3, y, cw2 - 6, 44, active ? 0.8 : 0.7, ok ? S.BRASS : S.RUST, active ? 0x2ec4b6 : undefined);
      const costTxt = Object.keys(r.cost).map(function (k) { return r.cost[k] + ' ' + (SHORT[k] || k); }).join('+');
      texts.craftLabels[i].setPosition(x + cw2 / 2, y + 5);
      texts.craftLabels[i].setText('[' + r.key + '] ' + r.name);
      texts.craftLabels[i].setColor(ok ? S.CREAM : '#ff5a5a');
      // Cost line is drawn as a second text via the same object trick: reuse
      // the prompt area is busy, so draw cost with graphics fillText-like
      // small text stored on the scene by main.js (see hudCostTexts).
      if (texts.craftCosts) {
        texts.craftCosts[i].setPosition(x + cw2 / 2, y + 24);
        texts.craftCosts[i].setText(costTxt);
        texts.craftCosts[i].setColor(ok ? S.GOLD : '#ff5a5a');
      }
    }
    // Medkit / torch counters, bottom-right, on a measured plaque.
    texts.medkit.setText('MEDKIT ' + (st.inv.medkit || 0) + ' [6] · TORCH ' + Math.ceil(st.player.torchT) + 's [7]');
    const mw = Math.min(360, texts.medkit.width + 24);
    S.panel(g, 1248 - mw, 688, mw, 20, 0.85);
    // Craft progress ring around the player.
    const prog = st.flags.craftProgress;
    if (prog) {
      const frac = prog.t / prog.need;
      g.lineStyle(5, 0x2ec4b6, 1);
      g.beginPath();
      g.arc(st.player.x, st.player.y, 40, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2, false);
      g.strokePath();
    }
  },

  // v1.1 R9: GRID LOAD is a real metric now — the draw of everything that
  // is actually consuming power right now (turrets 25 each, transmitting
  // beacon 30, flashlight at night 15, shelter lamp 10), capped at 100.
  // It is independent of BATTERY instead of being 100 minus it.
  _gridLoad: function (st) {
    let load = 0;
    for (const b of st.buildings) {
      if (b.kind === 'turret') load += 25;
      if (b.kind === 'shelter' && b.level >= 3) load += 10;
    }
    if (st.flags.beaconActive) load += 30;
    if (B2031.Clock.isNight(st)) load += 15;
    return Math.min(100, load);
  },

  _objective: function (st) {
    // Blitz: the countdown + live score are the objective — the mode must
    // be readable from the HUD alone (v1.1 R1).
    if (st.mode === 'blitz' && !st.flags.over) {
      return 'BLITZ — ' + Math.ceil(180 - st.time) + 's LEFT · SCORE ' + B2031.State.computeBlitzScore(st);
    }
    if (st.flags.beaconActive) {
      return 'BEACON ONLINE — RESCUE ' + st.stats.rescue + '% · SURVIVE TO DAY 5';
    }
    if (st.day === 1 && st.phase === 'day') return 'DAY 1 — SCAVENGE 8 SCRAP BEFORE DARK';
    if (st.phase === 'night') return 'NIGHT ' + st.day + ' — HOLD THE LIGHT · ' + st.enemies.length + ' HOSTILES OUT THERE';
    if (st.phase === 'dusk') return 'DUSK — NIGHTFALL IN ' + Math.ceil(B2031.Clock.remaining(st)) + 's · LIGHT YOUR FIRE';
    if (st.phase === 'dawn') return 'DAWN — RAID OVER · SALVAGE + REBUILD';
    return 'BUILD THE RADIO BEACON · SURVIVE TO DAY 5';
  },
};
