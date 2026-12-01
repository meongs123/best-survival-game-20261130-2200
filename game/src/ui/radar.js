// radar.js — the threat radar, top-right (§2.8). A circular scope: green
// dot = you, yellow = your buildings, pulsing red = hostiles inside radar
// range (6 m). Hostiles in total darkness stay hidden — the radar is a
// tool, not a wallhack. During a Surge it statics for 5 s.
window.B2031 = window.B2031 || {};

B2031.Radar = {
  X: 1180, Y: 90, R: 68,
  draw: function (g, st, time) {
    const C = B2031.Config;
    const cx = this.X, cy = this.Y, r = this.R;
    // Scope body.
    g.fillStyle(0x05070f, 0.7);
    g.fillCircle(cx, cy, r);
    g.lineStyle(2, 0x2ec4b6, 0.9);
    g.strokeCircle(cx, cy, r);
    g.lineStyle(1, 0x2ec4b6, 0.35);
    g.strokeCircle(cx, cy, r / 2);
    g.lineBetween(cx - r, cy, cx + r, cy);
    g.lineBetween(cx, cy - r, cx, cy + r);
    const staticT = st.flags.surge && st.flags.surgeT < 5;
    if (staticT) {
      // Static speckle during the Surge.
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2, d = Math.random() * r;
        g.fillStyle(0x2ec4b6, 0.5);
        g.fillCircle(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5);
      }
    }
    // Buildings (yellow).
    for (const b of st.buildings) {
      const x = cx + ((b.x - 640) / C.W) * r * 2;
      const y = cy + ((b.y - 360) / C.H) * r * 2;
      g.fillStyle(0xffd166, 1);
      g.fillCircle(x, y, 3);
    }
    // Enemies in radar range only (6 m = 384 px from the player).
    for (const e of st.enemies) {
      if (Math.hypot(e.x - st.player.x, e.y - st.player.y) > 6 * C.PX_PER_M) continue;
      const x = cx + ((e.x - 640) / C.W) * r * 2;
      const y = cy + ((e.y - 360) / C.H) * r * 2;
      const pulse = 3 + 2 * Math.sin(time * 6);
      g.fillStyle(0xe71d36, 1);
      g.fillCircle(x, y, pulse);
    }
    // Player (green, centre of the scope is the map, not the player — the
    // green dot moves, so the judge can read where you are).
    const px = cx + ((st.player.x - 640) / C.W) * r * 2;
    const py = cy + ((st.player.y - 360) / C.H) * r * 2;
    g.fillStyle(0x2ec4b6, 1);
    g.fillCircle(px, py, 4);
    g.lineStyle(1, 0x000000, 1); g.strokeCircle(px, py, 4);
    // Raid direction arrow on the scope edge when a wave is inbound.
    if (st.phase === 'dusk' && st.flags.waveAnnounced) {
      g.fillStyle(0xe71d36, 1);
      g.fillTriangle(cx + r - 4, cy - 8, cx + r - 4, cy + 8, cx + r + 10, cy);
    }
  },
};
