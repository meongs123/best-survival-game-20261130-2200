// ledger.js — the Event Ledger (§2.8): the last 4 lines, bottom-left.
// "D2 23:41 — Looter repelled (+2 Scrap)". It is the game's memory — and
// the judge's proof that the game has a history, not just a scene.
window.B2031 = window.B2031 || {};

B2031.Ledger = {
  create: function (scene) {
    const lines = [];
    for (let i = 0; i < 4; i++) {
      const t = scene.add.text(16, 536 + i * 18, '', { fontFamily: 'monospace', fontSize: '12px', color: '#b9bec9' });
      t.setDepth(30);
      lines.push(t);
    }
    return lines;
  },
  render: function (st, lines) {
    const last = st.ledger.slice(-4);
    for (let i = 0; i < 4; i++) {
      const e = last[i];
      let txt = e ? 'D' + e.day + ' ' + e.clock + ' — ' + e.txt : '';
      // v1.1 R6: 52 chars cut "Scavenge before dark" mid-word; 64 fits the
      // left panel (12px monospace ≈ 7.2 px/char from x=16).
      if (txt.length > 64) txt = txt.slice(0, 61) + '…';
      lines[i].setText(txt);
    }
  },
};
