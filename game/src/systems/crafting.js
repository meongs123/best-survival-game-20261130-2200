// crafting.js — fast hotkey crafting, no pausing the game (§2.4).
// Press 1-5 to place a building (0.8 s progress ring around the player),
// 6-7 to make a medkit or a torch. Missing materials blink red in the HUD
// craft bar and call out exactly what is missing.
window.B2031 = window.B2031 || {};

B2031.Crafting = {
  COST_LABEL: { scrap: 'SCRAP', wood: 'WOOD', wire: 'WIRE', cloth: 'CLOTH', cell: 'CELL' },

  canAfford: function (st, cost) {
    for (const k in cost) if ((st.inv[k] || 0) < cost[k]) return false;
    return true;
  },
  missing: function (st, cost) {
    const out = [];
    for (const k in cost) {
      const need = cost[k] - (st.inv[k] || 0);
      if (need > 0) out.push(need + ' ' + (this.COST_LABEL[k] || k));
    }
    return out.join(' + ');
  },
  pay: function (st, cost) {
    for (const k in cost) st.inv[k] -= cost[k];
  },

  // Start a building craft (hotkeys 1-5). Returns false with a callout if
  // the player cannot afford it or the building cap is already reached.
  startBuild: function (st, index) {
    const C = B2031.Config;
    const recipe = C.RECIPES[index];
    if (!recipe || st.flags.craftProgress) return false;
    const kind = ['campfire', 'solar', 'beacon', 'barricade', 'turret'][index];
    const cap = C.BUILD[kind].max;
    const have = st.buildings.filter(function (b) { return b.kind === kind; }).length;
    if (have >= cap) {
      B2031.Callouts.show(st, recipe.name + ' — MAX ' + cap + ' BUILT', 'Salvage more of the block first.');
      return false;
    }
    if (!this.canAfford(st, recipe.cost)) {
      B2031.Callouts.show(st, 'MISSING ' + this.missing(st, recipe.cost), recipe.name + ' needs more salvage.');
      return false;
    }
    this.pay(st, recipe.cost);
    st.flags.craftProgress = { kind: kind, name: recipe.name, t: 0, need: 0.8 };
    return true;
  },

  // Start a consumable craft (hotkeys 6-7) — instant, no placement.
  startConsumable: function (st, index) {
    const C = B2031.Config;
    const recipe = C.CONSUMABLES[index];
    if (!recipe || st.flags.craftProgress) return false;
    if (!this.canAfford(st, recipe.cost)) {
      B2031.Callouts.show(st, 'MISSING ' + this.missing(st, recipe.cost), recipe.name + ' needs more salvage.');
      return false;
    }
    this.pay(st, recipe.cost);
    if (index === 0) { st.inv.medkit += 1; B2031.State.log(st, 'Crafted a Medkit'); }
    else { st.player.torchT = 60; B2031.State.log(st, 'Lit a Torch — 60 s of portable light'); }
    st.stats.crafted += 1;
    st.stats.craftedBy[recipe.name] = (st.stats.craftedBy[recipe.name] || 0) + 1;
    B2031.Particles.burst(st, st.player.x, st.player.y - 10, 10, '#2ec4b6');
    st.floaters.push({ x: st.player.x, y: st.player.y - 56, txt: recipe.name + ' READY', color: '#2ec4b6', t: 0, ttl: 1.2 });
    return true;
  },

  // Tick an in-progress building craft; place it when the ring completes.
  update: function (st, dt) {
    const prog = st.flags.craftProgress;
    if (!prog) return;
    prog.t += dt;
    if (prog.t < prog.need) return;
    st.flags.craftProgress = null;
    const placed = B2031.Building.place(st, prog.kind);
    if (placed) {
      st.stats.crafted += 1;
      st.stats.craftedBy[prog.name] = (st.stats.craftedBy[prog.name] || 0) + 1;
      B2031.State.log(st, 'Built ' + prog.name);
      B2031.Particles.burst(st, placed.x, placed.y - 20, 12, '#ffd166');
      if (prog.kind === 'turret') B2031.Callouts.show(st, 'JUNK TURRET ONLINE — COVERING THE APPROACH', '');
      if (prog.kind === 'beacon') B2031.Callouts.show(st, 'RADIO BEACON BUILT — HOLD E TO TRANSMIT', 'Rescue needs a signal. Give it one.');
    }
  },
};
