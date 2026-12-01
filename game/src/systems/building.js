// building.js — the base: shelter upgrades, campfires, solar, beacon,
// barricades and junk turrets (§2.5). Buildings are plain state objects;
// drawing lives in render/world.js, shooting lives in systems/combat.js.
window.B2031 = window.B2031 || {};

B2031.Building = {
  shelter: function (st) {
    return st.buildings.find(function (b) { return b.kind === 'shelter'; });
  },

  // The run starts with a half-built shelter, one lit campfire and one panel.
  initBase: function (st) {
    const C = B2031.Config;
    st.buildings.push({ kind: 'shelter', x: 640, y: 380, hp: 200, maxHp: 200, level: 1, lit: true });
    st.buildings.push({ kind: 'campfire', x: 556, y: 478, hp: C.BUILD.campfire.hp, maxHp: C.BUILD.campfire.hp, lit: true, fuel: C.BUILD.campfire.fuel });
    st.buildings.push({ kind: 'solar', x: 748, y: 296, hp: C.BUILD.solar.hp, maxHp: C.BUILD.solar.hp, lit: true });
  },

  // Place a crafted building just in front of the player, nudged off walls.
  place: function (st, kind) {
    const C = B2031.Config;
    const p = st.player;
    const dx = Math.cos(p.aim), dy = Math.sin(p.aim);
    let x = p.x + dx * 72, y = p.y + dy * 72;
    x = Math.max(70, Math.min(C.W - 70, x));
    y = Math.max(90, Math.min(C.H - 60, y));
    // Never stack on the shelter itself.
    const sh = this.shelter(st);
    if (sh && Math.hypot(sh.x - x, sh.y - y) < 90) { x = sh.x + 120; y = sh.y + 40; }
    const def = C.BUILD[kind];
    const b = { kind: kind, x: x, y: y, hp: def.hp, maxHp: def.hp, lit: true, on: true, angle: 0, fuel: def.fuel || 0, level: kind === 'shelter' ? 1 : 0, shootCd: 0 };
    st.buildings.push(b);
    return b;
  },

  // Upgrade the shelter two levels (E next to it): walls, then roof + lamp.
  upgradeShelter: function (st) {
    const C = B2031.Config;
    const sh = this.shelter(st);
    if (!sh || sh.level >= 3) return false;
    const cost = C.BUILD.shelter.upgrade[sh.level - 1];
    if (!B2031.Crafting.canAfford(st, cost)) {
      B2031.Callouts.show(st, 'MISSING ' + B2031.Crafting.missing(st, cost), 'Shelter Lv.' + (sh.level + 1) + ' needs more salvage.');
      return false;
    }
    B2031.Crafting.pay(st, cost);
    sh.level += 1;
    sh.hp = 200; sh.maxHp = 200;
    st.stats.crafted += 1;
    st.stats.craftedBy['SHELTER Lv.' + sh.level] = 1;
    B2031.State.log(st, 'Shelter upgraded to Lv.' + sh.level);
    B2031.Callouts.show(st, 'SHELTER Lv.' + sh.level + (sh.level === 3 ? ' — ROOF + LAMP ONLINE' : ' — WALLS UP'), sh.level === 2 ? 'Warmth inside. Looters must use the door.' : 'Permanent light, no battery. Sanity regen inside.');
    return true;
  },

  repairBarricade: function (st, b) {
    const C = B2031.Config;
    if (b.hp >= b.maxHp) return false;
    if (!B2031.Crafting.canAfford(st, C.BARRICADE_REPAIR)) {
      B2031.Callouts.show(st, 'MISSING ' + B2031.Crafting.missing(st, C.BARRICADE_REPAIR), 'Repair needs 2 Scrap.');
      return false;
    }
    B2031.Crafting.pay(st, C.BARRICADE_REPAIR);
    b.hp = Math.min(b.maxHp, b.hp + C.BARRICADE_REPAIR.hp);
    B2031.State.log(st, 'Repaired a barricade (+' + C.BARRICADE_REPAIR.hp + ' HP)');
    return true;
  },

  // A building at 0 HP is lost: scrap flies, the ledger notes it.
  destroy: function (st, b) {
    const i = st.buildings.indexOf(b);
    if (i === -1) return;
    st.buildings.splice(i, 1);
    st.stats.buildingsLost += 1;
    B2031.Particles.burst(st, b.x, b.y, 16, '#c8ccd4');
    B2031.State.log(st, b.kind.toUpperCase() + ' destroyed');
    if (b.kind === 'barricade') B2031.Callouts.show(st, 'BARRICADE BREACHED — WALL DOWN', 'Patch the gap or the next wave walks in.');
    if (b.kind === 'campfire') B2031.Callouts.show(st, 'CAMPFIRE DESTROYED', 'Your light just got smaller.');
  },

  // Nearest building of any kind within radius of the player.
  nearestToPlayer: function (st, radius) {
    const p = st.player;
    let best = null, bd = radius;
    for (const b of st.buildings) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  },
};
