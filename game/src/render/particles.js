// particles.js — embers, sparks, ash and night fog motes (§2.9).
// V1 keeps embers only: rising orange motes above every lit fire, capped
// at ~150 live particles. Everything else (rain, flare static) was cut
// per §2.13. v2.0 adds slow-drifting fog motes at night — pale lavender
// dots that hang in the air between the light pools.
// Deterministic: every random-looking value keys off AoE.hash (position
// + counter), never Math.random — the same run always sparks the same way.
window.B2031 = window.B2031 || {};

B2031.Particles = {
  burst: function (st, x, y, n, color) {
    const C = B2031.Config;
    const H = B2031.AoE.hash;
    for (let i = 0; i < n; i++) {
      if (st.particles.length >= C.MAX_PARTICLES) return;
      const a = H(x + i * 13, y - i * 7, 5) * Math.PI * 2;
      const sp = 20 + H(x - i * 5, y + i * 11, 6) * 60;
      st.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
        life: 0, max: 0.4 + H(x + i * 3, y + i * 17, 7) * 0.5,
        size: 2 + H(x - i * 9, y - i * 2, 8) * 3, color: color,
      });
    }
  },

  // One ember per lit fire every ~0.12 s, rising and fading.
  update: function (st, dt) {
    const H = B2031.AoE.hash;
    for (let i = st.particles.length - 1; i >= 0; i--) {
      const pt = st.particles[i];
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy -= 12 * dt;
      if (pt.life > pt.max) st.particles.splice(i, 1);
    }
    for (const b of st.buildings) {
      if (b.kind !== 'campfire' || !b.lit) continue;
      b._emberT = (b._emberT || 0) + dt;
      if (b._emberT > 0.12) {
        b._emberT = 0;
        b._emberN = (b._emberN || 0) + 1;
        if (st.particles.length < B2031.Config.MAX_PARTICLES) {
          const n = b._emberN;
          st.particles.push({
            x: b.x + (H(b.x | 0, n, 11) - 0.5) * 16, y: b.y - 8,
            vx: (H(b.x | 0, n, 12) - 0.5) * 10, vy: -28 - H(b.x | 0, n, 13) * 22,
            life: 0, max: 0.9 + H(b.x | 0, n, 14) * 0.7,
            size: 2 + H(b.x | 0, n, 15) * 2, color: '#ff9f1c',
          });
        }
      }
    }
  },

  draw: function (g, st, time) {
    for (const pt of st.particles) {
      const a = 1 - pt.life / pt.max;
      const c = Phaser.Display.Color.HexStringToColor(pt.color).color;
      g.fillStyle(c, a);
      g.fillCircle(pt.x, pt.y, pt.size);
    }
    this._fogMotes(g, st, time);
  },

  // Night fog motes: 16 pale dots drifting east on the wind. Positions
  // are pure functions of (index, time) via the position hash, so frozen
  // ?shot= frames are stable and no particle state is needed at all.
  // G7: was 22 dots.
  _fogMotes: function (g, st, time) {
    const H = B2031.AoE.hash;
    let base = 0.03;
    if (st.phase === 'dusk') base = 0.10;
    else if (st.phase === 'night') base = 0.14;
    else if (st.phase === 'dawn') base = 0.07;
    for (let i = 0; i < 16; i++) {
      const h1 = H(i, 7, 3);
      const h2 = H(i, 11, 3);
      const speed = 4 + h1 * 6;
      const x = ((h1 * 1280 + time * speed) % 1400) - 60;
      const y = 60 + h2 * 600 + Math.sin(time * 0.2 + i * 1.7) * 8;
      g.fillStyle(0x9d94d8, base * (0.6 + 0.4 * Math.sin(time * 0.5 + i)));
      g.fillCircle(x, y, 3 + h1 * 4);
    }
  },
};
