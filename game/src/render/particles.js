// particles.js — embers, sparks and ash (§2.9). V1 keeps embers only:
// rising orange motes above every lit fire, capped at ~150 live particles.
// Everything else (rain, ash, flare static) was cut per §2.13.
window.B2031 = window.B2031 || {};

B2031.Particles = {
  burst: function (st, x, y, n, color) {
    const C = B2031.Config;
    for (let i = 0; i < n; i++) {
      if (st.particles.length >= C.MAX_PARTICLES) return;
      const a = Math.random() * Math.PI * 2;
      const sp = 20 + Math.random() * 60;
      st.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
        life: 0, max: 0.4 + Math.random() * 0.5,
        size: 2 + Math.random() * 3, color: color,
      });
    }
  },

  // One ember per lit fire every ~0.12 s, rising and fading.
  update: function (st, dt) {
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
        if (st.particles.length < B2031.Config.MAX_PARTICLES) {
          st.particles.push({
            x: b.x + (Math.random() - 0.5) * 16, y: b.y - 8,
            vx: (Math.random() - 0.5) * 10, vy: -28 - Math.random() * 22,
            life: 0, max: 0.9 + Math.random() * 0.7,
            size: 2 + Math.random() * 2, color: '#ff9f1c',
          });
        }
      }
    }
  },

  draw: function (g, st) {
    for (const pt of st.particles) {
      const a = 1 - pt.life / pt.max;
      const c = Phaser.Display.Color.HexStringToColor(pt.color).color;
      g.fillStyle(c, a);
      g.fillCircle(pt.x, pt.y, pt.size);
    }
  },
};
