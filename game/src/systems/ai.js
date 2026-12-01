// ai.js — enemy behaviour: SEEK_LIGHT -> ATTACK -> FLEE (§2.6).
// Deliberately simple, no pathfinding: enemies walk straight at the
// brightest light. If a barricade blocks them they smash it; hounds leap
// low barricades instead. Stuck > 5 s? They sidestep to the nearest light.
window.B2031 = window.B2031 || {};

B2031.AI = {
  // The brightest light right now: a lit campfire, else the shelter, else you.
  brightestTarget: function (st) {
    let best = null, bd = Infinity;
    for (const b of st.buildings) {
      if (b.kind === 'campfire' && b.lit) {
        const d = Math.hypot(b.x - st.player.x, b.y - st.player.y);
        if (d < bd) { bd = d; best = { x: b.x, y: b.y, kind: 'campfire' }; }
      }
    }
    const sh = B2031.Building.shelter(st);
    if (!best && sh) best = { x: sh.x, y: sh.y, kind: 'shelter' };
    if (!best) best = { x: st.player.x, y: st.player.y, kind: 'player' };
    return best;
  },

  update: function (st, dt) {
    const C = B2031.Config;
    const p = st.player;
    for (const e of st.enemies) {
      if (e.dead) continue;
      e.atkCd -= dt;
      if (e.flash > 0) e.flash -= dt;
      // v1.3: STUNNED by a crowbar crit — frozen in place, no move/attack.
      if (e.stunT > 0) { e.stunT -= dt; continue; }
      // FLEE below 25% HP: run to the nearest edge and vanish.
      if (e.hp < e.maxHp * C.FLEE_HP) e.state = 'flee';
      if (e.state === 'flee') {
        const a = Math.atan2(e.y - 360, e.x - 640);
        e.x += Math.cos(a) * e.speed * dt;
        e.y += Math.sin(a) * e.speed * dt;
        if (e.x < -40 || e.x > C.W + 40 || e.y < -40 || e.y > C.H + 40) e.dead = true;
        continue;
      }
      const dPlayer = Math.hypot(p.x - e.x, p.y - e.y);
      // ATTACK the player when close enough.
      if (dPlayer < (e.kind === 'hound' ? C.HOUND.range : C.LOOTER.range)) {
        e.state = 'attack';
        if (e.atkCd <= 0) {
          e.atkCd = e.kind === 'hound' ? C.HOUND.atkRate : C.LOOTER.atkRate;
          B2031.Combat.hurtPlayer(st, e, e.kind === 'hound' ? C.HOUND.dmg : C.LOOTER.dmg);
        }
        continue;
      }
      // SEEK_LIGHT: walk at the brightest light; smash a barricade in the way.
      const target = this.brightestTarget(st);
      let tx = target.x, ty = target.y;
      // Hounds zig-zag so turrets miss more often.
      if (e.kind === 'hound') {
        e.zigT += dt;
        const perp = Math.atan2(ty - e.y, tx - e.x) + Math.PI / 2;
        const zig = Math.sin(e.zigT * 5) * 0.7;
        tx += Math.cos(perp) * zig * 40;
        ty += Math.sin(perp) * zig * 40;
      }
      const dx = tx - e.x, dy = ty - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const step = e.speed * dt;
      let nx = e.x + (dx / d) * step, ny = e.y + (dy / d) * step;
      // Barricade in the way? Looters stop and smash it; hounds leap over.
      const blocker = this._barricadeAt(st, nx, ny, e.kind);
      if (blocker && e.kind === 'looter') {
        e.state = 'attack';
        if (e.atkCd <= 0) {
          e.atkCd = C.LOOTER.atkRate;
          blocker.hp -= 12;
          B2031.Particles.burst(st, blocker.x, blocker.y, 4, '#c8ccd4');
          if (blocker.hp <= 0) B2031.Building.destroy(st, blocker);
        }
        continue;
      }
      e.state = 'seek';
      e.x = nx; e.y = ny;
      e.moving = true;
      // Anti-stuck: barely moved for 5 s? Sidestep toward the nearest light.
      if (Math.hypot(e.x - (e.lx || e.x), e.y - (e.ly || e.y)) < 2) {
        e.stuckT = (e.stuckT || 0) + dt;
        if (e.stuckT > 5) { e.stuckT = 0; e.x += (Math.random() - 0.5) * 60; e.y += (Math.random() - 0.5) * 60; }
      } else e.stuckT = 0;
      e.lx = e.x; e.ly = e.y;
    }
    // Remove the dead (and the fled).
    for (let i = st.enemies.length - 1; i >= 0; i--) {
      if (st.enemies[i].dead) st.enemies.splice(i, 1);
    }
  },

  _barricadeAt: function (st, x, y, kind) {
    if (kind === 'hound') return null; // hounds leap low barricades
    for (const b of st.buildings) {
      if (b.kind !== 'barricade') continue;
      if (Math.hypot(b.x - x, b.y - y) < 34) return b;
    }
    return null;
  },
};
