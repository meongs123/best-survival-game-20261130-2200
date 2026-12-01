// combat.js — damage, turret fire, the player's crowbar swing (§2.6/§2.9).
// Hits are always visible: a white burst, a floating damage number, and a
// tracer line for turret shots. Nothing is a hidden number.
window.B2031 = window.B2031 || {};

B2031.Combat = {
  // Player swing (mouse click or Space): an arc in front of the player.
  swing: function (st) {
    const C = B2031.Config;
    const p = st.player;
    if (p.swingCd > 0 || st.flags.craftProgress) return;
    p.swingCd = C.PLAYER_SWING.cooldown;
    p.swingAnim = 0.22;
    let hitAny = false;
    for (const e of st.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d > C.PLAYER_SWING.range + 18) continue;
      const ang = Math.atan2(e.y - p.y, e.x - p.x);
      let diff = Math.abs(ang - p.aim);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      if (diff < C.PLAYER_SWING.arc) {
        // v1.3: the roll is real — a crit deals x2 and stuns 0.6 s.
        const roll = B2031.CombatCallouts.rollSwing(st, C.PLAYER_SWING.dmg);
        if (roll.crit) { e.stunT = C.SWING_CRIT.stunS; e.atkCd += C.SWING_CRIT.stunS; }
        this.damageEnemy(st, e, roll.dmg, p.x + Math.cos(p.aim) * 40, p.y + Math.sin(p.aim) * 40, { crit: roll.crit, stun: roll.crit });
        hitAny = true;
      }
    }
    if (!hitAny) B2031.Particles.burst(st, p.x + Math.cos(p.aim) * 60, p.y + Math.sin(p.aim) * 60, 3, '#c8ccd4');
  },

  damageEnemy: function (st, e, dmg, hx, hy, opts) {
    e.hp -= dmg;
    // v1.3: the floating number IS this hit's damage (combatCallouts).
    B2031.CombatCallouts.damageFloater(st, e, dmg, opts);
    B2031.Particles.burst(st, hx || e.x, hy || e.y, 6, '#ffffff');
    e.flash = 0.12;
    if (e.hp <= 0 && !e.dead) {
      e.dead = true;
      if (e.kind === 'looter') {
        st.stats.repelledLooter += 1;
        st.inv.scrap += B2031.Config.LOOTER.dropScrap;
        B2031.State.log(st, 'Looter repelled (+' + B2031.Config.LOOTER.dropScrap + ' Scrap)');
      } else {
        st.stats.repelledHound += 1;
        st.inv.meat += 1;
        B2031.State.log(st, 'Surge Hound repelled (+1 Raw Meat)');
      }
      B2031.Particles.burst(st, e.x, e.y, 14, e.kind === 'hound' ? '#2ec4b6' : '#e07a2f');
    }
  },

  // Turrets: nearest enemy in 4 m, one shot per 0.8 s, -1 Battery per shot.
  updateTurrets: function (st, dt) {
    const C = B2031.Config;
    if (st.flags.turretOfflineT > 0) { st.flags.turretOfflineT -= dt; return; }
    for (const b of st.buildings) {
      if (b.kind !== 'turret' || !b.on) continue;
      b.shootCd -= dt;
      if (st.res.battery <= 10) continue; // needs >10% to stay online
      let target = null, bd = C.BUILD.turret.rangeM * C.PX_PER_M;
      for (const e of st.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - b.x, e.y - b.y);
        if (d < bd) { bd = d; target = e; }
      }
      if (target) {
        b.angle = Math.atan2(target.y - b.y, target.x - b.x);
        if (b.shootCd <= 0) {
          // v1.3: LOW POWER (battery <35%) runs the turret -30% — the
          // reload is the real rate, 0.8 s / 0.7 = 1.14 s per shot.
          b.shootCd = C.BUILD.turret.rate / B2031.StatusEffects.turretRateMult(st);
          st.res.battery = Math.max(0, st.res.battery - C.DRAIN.batteryTurretShot);
          st.tracer = { x1: b.x, y1: b.y, x2: target.x, y2: target.y, t: 0, ttl: 0.12 };
          this.damageEnemy(st, target, C.BUILD.turret.dmg, target.x, target.y);
        }
      }
    }
    if (st.tracer) {
      st.tracer.t += dt;
      if (st.tracer.t > st.tracer.ttl) st.tracer = null;
    }
  },

  // An enemy hits the player: damage, shake, a red flash on the HUD.
  hurtPlayer: function (st, e, dmg) {
    st.res.health = Math.max(0, st.res.health - dmg);
    st.flags.camShake = 0.25;
    st.floaters.push({ x: st.player.x, y: st.player.y - 60, txt: '-' + dmg, color: '#e71d36', t: 0, ttl: 0.9 });
    B2031.Particles.burst(st, st.player.x, st.player.y, 8, '#e71d36');
    if (st.res.health <= 0 && !st.flags.over) {
      B2031.Survival.die(st, e.kind === 'hound' ? 'Killed by Surge Hound — Night ' + st.day : 'Killed by Grid Looter — Night ' + st.day);
    }
  },
};
