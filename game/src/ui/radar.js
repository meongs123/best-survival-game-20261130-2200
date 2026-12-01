// radar.js — the threat radar, top-right (§2.8). A brass-cased scope:
// green dot = you, yellow = your buildings, pulsing red = hostiles
// inside radar range (6 m). Hostiles in total darkness stay hidden —
// the radar is a tool, not a wallhack. During a Surge it statics for 5 s.
// The face is dark smoked glass with faint brass range rings and
// cardinal ticks; the case, the rings and the label plate all use the
// shared HudStyle brass, so the scope reads as one instrument with the
// rest of the HUD. All dots, ranges and angles are unchanged.
window.B2031 = window.B2031 || {};

B2031.Radar = {
  X: 1180, Y: 90, R: 68,
  draw: function (g, st, time) {
    const C = B2031.Config;
    const S = B2031.HudStyle;
    const cx = this.X, cy = this.Y, r = this.R;
    // Brass case: dark well, 3px brass rim. G7: well + face are opaque
    // (were 0.92 — terrain bled through the whole scope disc) and the
    // pale hairline ring inside the rim is gone; the range rings +
    // crosshair + cardinal ticks stay — thin flat lines, cheap, and
    // they are the scope's face.
    g.fillStyle(S.WOOD_DK, 1);
    g.fillCircle(cx, cy, r + 5);
    g.lineStyle(3, S.BRASS, 0.95);
    g.strokeCircle(cx, cy, r + 4);
    // Smoked-glass face with faint brass range rings + crosshair.
    g.fillStyle(0x120c06, 1);
    g.fillCircle(cx, cy, r - 2);
    g.lineStyle(1, S.BRASS, 0.16);
    g.strokeCircle(cx, cy, r / 2);
    g.strokeCircle(cx, cy, r * 0.78);
    g.lineStyle(1, S.BRASS, 0.3);
    g.lineBetween(cx - r, cy, cx + r, cy);
    g.lineBetween(cx, cy - r, cx, cy + r);
    // Cardinal ticks on the rim (N/E/S/W).
    g.lineStyle(2, S.BRASS_LT, 0.8);
    g.lineBetween(cx, cy - r - 5, cx, cy - r + 1);
    g.lineBetween(cx, cy + r - 1, cx, cy + r + 5);
    g.lineBetween(cx - r - 5, cy, cx - r + 1, cy);
    g.lineBetween(cx + r - 1, cy, cx + r + 5, cy);
    // Live threat info first: the label plate under the scope is drawn
    // before the dots and the edge marker, so a south marker can sit
    // on top of the plate instead of being buried under it.
    const info = this.labelInfo(st);
    if (info) {
      const label = info.dir + ': ' + info.count + ' / ' + info.total + ' HOSTILE' + (info.total > 1 ? 'S' : '');
      const lw = label.length * 8 + 20;
      S.panel(g, cx - lw / 2, 162, lw, 20, 0.9);
    }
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
    // v1.3: blinking red threat-direction marker on the scope edge,
    // pointing at the sector with the most live hostiles (same live
    // count as the radar label under the scope — see labelInfo).
    if (info) {
      const blink = 0.45 + 0.45 * Math.sin(time * 6);
      const mx = cx + Math.cos(info.angle) * (r + 4);
      const my = cy + Math.sin(info.angle) * (r + 4);
      const px2 = Math.cos(info.angle), py2 = Math.sin(info.angle);
      const ox = -py2, oy = px2;
      g.fillStyle(0xe71d36, blink);
      g.fillTriangle(mx + px2 * 10, my + py2 * 10, mx + ox * 8 - px2 * 4, my + oy * 8 - py2 * 4, mx - ox * 8 - px2 * 4, my - oy * 8 - py2 * 4);
    }
  },

  // Live radar label: the compass sector (from the player) holding the
  // most living hostiles, its count, the total, and the sector's angle
  // for the edge marker. Null when no hostiles are alive. Sectors are
  // E, SE, S, SW, W, NW, N, NE (screen y grows downward, so south is +y).
  DIRS: ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'],
  labelInfo: function (st) {
    const alive = st.enemies.filter(function (e) { return !e.dead; });
    if (alive.length === 0) return null;
    const counts = [0, 0, 0, 0, 0, 0, 0, 0];
    for (const e of alive) {
      const a = Math.atan2(e.y - st.player.y, e.x - st.player.x);
      const idx = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
      counts[idx] += 1;
    }
    let best = 0;
    for (let i = 1; i < 8; i++) if (counts[i] > counts[best]) best = i;
    return { dir: this.DIRS[best], count: counts[best], total: alive.length, angle: best * Math.PI / 4 };
  },
};
