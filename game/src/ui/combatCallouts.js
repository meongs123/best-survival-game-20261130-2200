// combatCallouts.js — floating combat damage numbers (§2.6).
// Hits were already visible as plain white numbers; this module makes
// them readable at a glance and adds the two real combat events the
// game actually produces: a crowbar CRIT (10% chance, x2 damage —
// Config SWING_CRIT) and the STUN that crit causes (0.6 s, honoured by
// ai.js). Every number shown is the damage value combat.js really dealt.
window.B2031 = window.B2031 || {};

B2031.CombatCallouts = {
  // Roll one player swing: {dmg, crit}. A crit is a real x2 hit.
  rollSwing: function (st, baseDmg) {
    const C = B2031.Config.SWING_CRIT;
    const crit = Math.random() < C.chance;
    return { dmg: crit ? baseDmg * C.mult : baseDmg, crit: crit };
  },

  // Push the floating damage text for a hit that really dealt `dmg`.
  // opts: {crit, stun} — crits read 'CRIT! -60', stuns add a STUNNED line.
  damageFloater: function (st, e, dmg, opts) {
    const crit = opts && opts.crit;
    const txt = crit ? 'CRIT! -' + dmg : '-' + dmg;
    const color = crit ? '#ffd166' : '#ffffff';
    st.floaters.push({ x: e.x, y: e.y - 44, txt: txt, color: color, t: 0, ttl: 0.9, kind: crit ? 'crit' : 'dmg' });
    if (opts && opts.stun) {
      st.floaters.push({ x: e.x, y: e.y - 68, txt: 'STUNNED', color: '#b388ff', t: 0, ttl: 0.9, kind: 'stun' });
    }
  },
};
