// campfireCraft.js — the diegetic [F] prompt above a lit campfire (§2.4).
// F at a fire performs the EXACT conversion the E path already does
// (player.js interact): raw meat -> cooked, dirty water -> boiled.
// Same priority (meat first), same costs, same results — the label is
// the true effect: cooked restores EAT.cooked hunger, boiled restores
// DRINK.boiled thirst. Away from a fire, F stays the drink key.
// v1.3-fix (Red Team K3): F also honours E's context priority — when E
// is offering a shelter upgrade at this spot (player.js contextPrompt:
// shelter first), F does not cook past it, so E and F never disagree in
// one frame. The shelter check is the only pre-emption possible while a
// lit fire is in range: E's fire branch comes before barricade/beacon,
// so no other E action can outrank fire-craft here.
window.B2031 = window.B2031 || {};

B2031.CampfireCraft = {
  // What F does at a lit fire right now: {kind, fire} or null.
  // Gated on E's context priority (see header): a shelter upgrade
  // outranks fire-craft, so F stays silent where E offers one.
  actionFor: function (st) {
    const C = B2031.Config;
    const sh = B2031.Building.shelter(st);
    if (sh && sh.level < 3 && Math.hypot(sh.x - st.player.x, sh.y - st.player.y) < C.INTERACT_RADIUS + 30) return null;
    const fire = B2031.Survival.nearFire(st, C.INTERACT_RADIUS);
    if (!fire) return null;
    if (st.inv.meat > 0) return { kind: 'cook', fire: fire };
    if (st.inv.dirty > 0) return { kind: 'boil', fire: fire };
    return null;
  },

  // The floating prompt text above the fire ('' when F does nothing here).
  // NOTE: cooked meat restores +35 hunger (EAT.cooked / FIRE_CRAFT
  // cookedMeat.hunger) — the label says +35 because that is the real
  // effect, not the +45 in the brief.
  promptFor: function (st) {
    const a = this.actionFor(st);
    if (!a) return '';
    if (a.kind === 'cook') return '[F] COOK MEAT (+' + B2031.Config.EAT.cooked + ' HUNGER)';
    return '[F] BOIL WATER (H2O* -> BOILED +' + B2031.Config.DRINK.boiled + ' THIRST)';
  },

  // F at the fire: the same conversion the E path performs, floater and
  // ledger line included. Returns false when there is nothing to craft
  // (caller falls through to drink).
  fireCraft: function (st) {
    const a = this.actionFor(st);
    if (!a) return false;
    const p = st.player;
    if (a.kind === 'cook') {
      st.inv.meat--; st.inv.cooked++;
      st.floaters.push({ x: p.x, y: p.y - 56, txt: 'COOKED MEAT READY', color: '#ff6b35', t: 0, ttl: 1.2 });
      B2031.State.log(st, 'Cooked meat at the fire');
    } else {
      st.inv.dirty--; st.inv.boiled++;
      st.floaters.push({ x: p.x, y: p.y - 56, txt: 'BOILED WATER READY — CLEAN +25 THIRST', color: '#4cc9f0', t: 0, ttl: 1.2 });
      B2031.State.log(st, 'Boiled water at the fire');
    }
    return true;
  },
};
