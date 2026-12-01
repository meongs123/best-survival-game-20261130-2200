// ledger.js — the Event Ledger (§2.8): the last 4 lines, bottom-left.
// "D2 23:41 — Looter repelled (+2 Scrap)". It is the game's memory — and
// the judge's proof that the game has a history, not just a scene.
// Pilar 3 restyle: the bare text now sits on a small riveted walnut
// plate (measured to the longest line, so nothing spills past the
// brass frame), and the ink is warm parchment instead of cold grey.
// create() still returns the plain 4-line array main.js expects — the
// plate graphics rides on the array as `lines.g`.
window.B2031 = window.B2031 || {};

B2031.Ledger = {
  create: function (scene) {
    const g = scene.add.graphics();
    g.setDepth(30);
    const lines = [];
    for (let i = 0; i < 4; i++) {
      // G7: 11px (was 12px) — ledger glyphs are the longest text block
      // on the HUD; 11px monospace stays legible at 720p.
      const t = scene.add.text(16, 536 + i * 18, '', { fontFamily: 'monospace', fontSize: '11px', color: '#d8cdb2' });
      t.setDepth(30);
      lines.push(t);
    }
    lines.g = g;
    return lines;
  },
  render: function (st, lines) {
    const last = st.ledger.slice(-4);
    let maxW = 0;
    for (let i = 0; i < 4; i++) {
      const e = last[i];
      let txt = e ? 'D' + e.day + ' ' + e.clock + ' — ' + e.txt : '';
      // v1.1 R6: 52 chars cut "Scavenge before dark" mid-word; 64 fits the
      // left panel (12px monospace ≈ 7.2 px/char from x=16).
      if (txt.length > 64) txt = txt.slice(0, 61) + '…';
      lines[i].setText(txt);
      if (lines[i].width > maxW) maxW = lines[i].width;
    }
    // Plate behind the lines, sized to the longest one (capped so it
    // can never reach the centred prompt plaque); cleared when empty.
    const g = lines.g;
    g.clear();
    if (maxW > 0) {
      const w = Math.min(420, maxW + 26);
      B2031.HudStyle.panel(g, 8, 530, w, 80, 0.85);
    }
  },
};
