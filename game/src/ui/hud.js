// hud.js — the emergency grid-control panel (§2.7): 6 resource bars top-left,
// clock + Grid Load top-centre, inventory + craft hotkeys along the bottom.
// Every number the player needs is on screen; nothing is hidden.
window.B2031 = window.B2031 || {};

B2031.HUD = {
  FONT: 'monospace',
  // Create all HUD text objects once; update() only rewrites changed strings.
  create: function (scene) {
    const t = {};
    const mk = function (x, y, size, color, align) {
      const o = scene.add.text(x, y, '', { fontFamily: B2031.HUD.FONT, fontSize: size + 'px', color: color });
      o.setDepth(30);
      if (align === 'center') o.setOrigin(0.5, 0);
      if (align === 'right') o.setOrigin(1, 0);
      return o;
    };
    t.clock = mk(640, 10, 22, '#ffffff', 'center');
    t.gridLoad = mk(640, 36, 13, '#2ec4b6', 'center');
    t.rescue = mk(640, 84, 12, '#2ec4b6', 'center'); // R4: Rescue % on the HUD
    t.resLabels = [];
    t.resValues = [];
    for (let i = 0; i < 6; i++) {
      t.resLabels.push(mk(16, 12 + i * 26, 13, '#ffffff'));
      t.resValues.push(mk(216, 12 + i * 26, 13, '#ffffff', 'right'));
    }
    t.objective = mk(640, 62, 14, '#ffd166', 'center');
    t.prompt = mk(640, 592, 15, '#ffffff', 'center');
    t.craftLabels = [];
    for (let i = 0; i < 5; i++) t.craftLabels.push(mk(0, 0, 11, '#ffffff', 'center'));
    t.invCounts = [];
    for (let i = 0; i < 10; i++) t.invCounts.push(mk(0, 0, 10, '#ffffff', 'center'));
    t.medkit = mk(1248, 692, 12, '#2ec4b6', 'right');
    // v1.2: the chosen survivor, so the menu gender pick is visible in-run.
    t.survivor = mk(16, 180, 12, '#ffd166');
    // v1.3: status pills beside the resource bars — 8 reusable labels;
    // StatusEffects.draw() positions + fills them, HUD.draw() clears them.
    t.pills = [];
    for (let i = 0; i < 8; i++) t.pills.push(mk(232, 12, 11, '#ffffff'));
    t.hint = mk(16, 692, 12, '#8a8f9e');
    t.hint.setText('WASD MOVE · MOUSE AIM · CLICK SWING · E INTERACT');
    return t;
  },

  // Draw bar backgrounds + fills into the HUD graphics layer each frame.
  draw: function (g, st, texts) {
    const C = B2031.Config;
    // Top-left panel backing.
    g.fillStyle(0x05070f, 0.62);
    g.fillRect(8, 6, 220, 168);
    g.lineStyle(1, 0x2ec4b6, 0.5);
    g.strokeRect(8, 6, 220, 168);
    // Six resource bars.
    for (let i = 0; i < 6; i++) {
      const def = B2031.State.RES_DEFS[i];
      const v = st.res[def.id];
      const y = 14 + i * 26;
      const frac = v / 100;
      const col = Phaser.Display.Color.HexStringToColor(def.color).color;
      g.fillStyle(0x000000, 0.8); g.fillRect(86, y, 104, 14);
      g.fillStyle(col, 1); g.fillRect(87, y + 1, 102 * frac, 12);
      if (v < 25) {
        // Low bar pulses red so the warning reads before the number does.
        g.lineStyle(2, 0xe71d36, 0.6 + 0.4 * Math.sin(st.time * 6));
        g.strokeRect(86, y, 104, 14);
      }
      texts.resLabels[i].setText(def.label);
      texts.resValues[i].setText(Math.ceil(v) + '%');
      const low = v < 25;
      texts.resValues[i].setColor(low ? '#ff5a5a' : '#ffffff');
    }
    // v1.3: live status pills beside the bars (real effects only).
    B2031.StatusEffects.draw(g, st, texts);
    // Clock + grid load.
    texts.clock.setText(B2031.Clock.phaseLabel(st));
    texts.gridLoad.setText('GRID LOAD ' + this._gridLoad(st) + '% · BATTERY ' + Math.ceil(st.res.battery) + '%');
    // Rescue progress on the HUD (v1.1 R4): visible whenever a beacon
    // exists or any rescue % has been earned — never hidden in state only.
    const beacon = st.buildings.some(function (b) { return b.kind === 'beacon'; });
    if (st.stats.rescue > 0 || beacon) {
      texts.rescue.setText('RESCUE ' + st.stats.rescue + '% · ' + (st.flags.beaconActive ? 'SIGNAL HOLDING — SURVIVE TO DAY 5' : 'BEACON BUILT — HOLD E AT THE BEACON TO TRANSMIT'));
    } else {
      texts.rescue.setText('');
    }
    // Objective banner under the clock.
    texts.objective.setText(this._objective(st));
    // Context prompt above the inventory.
    texts.prompt.setText(B2031.Player.contextPrompt(st));
    // Inventory: 10 slots along the bottom centre.
    const slotW = 52, startX = 640 - (10 * slotW) / 2;
    for (let i = 0; i < 10; i++) {
      const def = B2031.State.INV_DEFS[i];
      const x = startX + i * slotW, y = 668;
      const n = st.inv[def.id] || 0;
      g.fillStyle(0x05070f, 0.7); g.fillRect(x + 3, y, 46, 44);
      g.lineStyle(1, n > 0 ? 0x2ec4b6 : 0x3a3f52, 1);
      g.strokeRect(x + 3, y, 46, 44);
      // v1.2: the same vector icon as on the ground (icons.js), sized to
      // read inside a 46x44 slot — shape, not a coloured dot.
      B2031.Icons.draw(g, def.id, x + 26, y + 13, 12, st.time);
      texts.invCounts[i].setPosition(x + 26, y + 26);
      texts.invCounts[i].setText(def.label + ' ' + n);
      texts.invCounts[i].setColor(n > 0 ? '#ffffff' : '#5a5f70');
    }
    // v1.2: survivor tag under the resource panel — the menu gender pick,
    // visible in-run next to the sprite itself. Dark backing (same as the
    // panel) so ground loot behind it can never wash the text out.
    g.fillStyle(0x05070f, 0.62);
    g.fillRect(8, 176, 250, 20);
    g.lineStyle(1, 0x2ec4b6, 0.5);
    g.strokeRect(8, 176, 250, 20);
    texts.survivor.setText('SURVIVOR: ' + (st.player.gender === 'female' ? 'WANITA · TEAL JACKET' : 'PRIA · AMBER JACKET'));
    // Craft hotkey bar: 5 recipes, cost shown, red when unaffordable.
    const cw = 132, cx0 = 640 - (5 * cw) / 2;
    const SHORT = { scrap: 'SCR', wood: 'WD', wire: 'WR', cloth: 'CL', cell: 'CELL' };
    for (let i = 0; i < 5; i++) {
      const r = C.RECIPES[i];
      const x = cx0 + i * cw, y = 618;
      const ok = B2031.Crafting.canAfford(st, r.cost);
      const active = st.flags.craftProgress && st.flags.craftProgress.kind === ['campfire', 'solar', 'beacon', 'barricade', 'turret'][i];
      g.fillStyle(active ? 0x2ec4b6 : 0x05070f, active ? 0.5 : 0.7);
      g.fillRect(x + 3, y, cw - 6, 44);
      g.lineStyle(1, ok ? 0xff9f1c : 0xe71d36, 1);
      g.strokeRect(x + 3, y, cw - 6, 44);
      const costTxt = Object.keys(r.cost).map(function (k) { return r.cost[k] + ' ' + (SHORT[k] || k); }).join('+');
      texts.craftLabels[i].setPosition(x + cw / 2, y + 5);
      texts.craftLabels[i].setText('[' + r.key + '] ' + r.name);
      texts.craftLabels[i].setColor(ok ? '#ffffff' : '#ff5a5a');
      // Cost line is drawn as a second text via the same object trick: reuse
      // the prompt area is busy, so draw cost with graphics fillText-like
      // small text stored on the scene by main.js (see hudCostTexts).
      if (texts.craftCosts) {
        texts.craftCosts[i].setPosition(x + cw / 2, y + 24);
        texts.craftCosts[i].setText(costTxt);
        texts.craftCosts[i].setColor(ok ? '#ffd166' : '#ff5a5a');
      }
    }
    // Medkit / torch counters, bottom-right.
    texts.medkit.setText('MEDKIT ' + (st.inv.medkit || 0) + ' [6] · TORCH ' + Math.ceil(st.player.torchT) + 's [7]');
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
