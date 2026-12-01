// summary.js — the Post-Run Stats screen (§2.8). One screen, every number:
// Days Survived, Resources Gathered, Hostiles Repelled (looter/hound split),
// Craft Count, Buildings Lost, Nights Survived, Rescue Progress, the exact
// Cause of Death, and the Score with its formula. R = instant restart.
// Pilar 3 restyle: the flat dark panel is a riveted walnut plate with a
// brass frame and two brass rules (under the title, above the score);
// secondary text is warm parchment instead of cold grey. Every number,
// every line and the score formula are unchanged.
window.B2031 = window.B2031 || {};

B2031.Summary = {
  create: function (scene) {
    const S = B2031.HudStyle;
    const mk = function (x, y, size, color, align) {
      const o = scene.add.text(x, y, '', { fontFamily: 'monospace', fontSize: size + 'px', color: color });
      o.setDepth(40);
      if (align === 'center') o.setOrigin(0.5, 0);
      return o;
    };
    const panel = scene.add.graphics();
    panel.setDepth(40);
    S.panel(panel, 340, 80, 600, 560, 0.94);
    // Brass rules: one under the title block, one above the score.
    panel.lineStyle(1, S.BRASS, 0.6);
    panel.lineBetween(380, 184, 900, 184);
    panel.lineBetween(380, 470, 900, 470);
    const c = scene.add.container(0, 0);
    c.setDepth(40);
    const t = {};
    t.title = mk(640, 100, 30, '#ff9f1c', 'center');
    t.cause = mk(640, 146, 16, '#e71d36', 'center');
    t.lines = [];
    for (let i = 0; i < 8; i++) t.lines.push(mk(400, 200 + i * 34, 15, '#ffffff'));
    t.score = mk(640, 490, 24, '#ffd166', 'center');
    t.formula = mk(640, 526, 11, S.MUTED, 'center');
    // Formula text is set per-run in render() (v1.1 R5): it must name every
    // bonus the score actually includes, or the numbers will not add up.
    t.actions = mk(640, 566, 15, '#2ec4b6', 'center');
    t.actions.setText('R — INSTANT RESTART      M — MENU');
    t.seed = mk(640, 600, 12, S.MUTED, 'center');
    c.add([panel, t.title, t.cause, t.score, t.formula, t.actions, t.seed].concat(t.lines));
    c.setVisible(false);
    return { container: c, texts: t };
  },

  render: function (sum, st) {
    const t = sum.texts;
    const s = st.stats;
    if (st.flags.blitzOver) {
      t.title.setText('BLITZ OVER');
      t.title.setColor('#2ec4b6');
      t.cause.setText(st.flags.cause);
      t.cause.setColor('#2ec4b6');
      t.formula.setText('BLITZ SCORE = Days x100 + Repelled x15 + Crafted x10 + Gathered');
    } else {
      t.title.setText(st.flags.won ? 'RESCUED' : 'YOU DIED');
      t.title.setColor(st.flags.won ? '#2ec4b6' : '#e71d36');
      t.cause.setText(st.flags.cause);
      t.cause.setColor(st.flags.won ? '#2ec4b6' : '#ff5a5a');
      t.formula.setText('SCORE = Days x100 + Repelled x15 + Crafted x10 + Gathered + Beacon 200 + Win 100' + (st.mode === 'hardcore' ? ' · Hardcore x2' : ''));
    }
    const repelled = s.repelledLooter + s.repelledHound;
    const topGather = Object.keys(s.gatheredBy).sort(function (a, b) { return s.gatheredBy[b] - s.gatheredBy[a]; })[0];
    const lines = [
      'DAYS SURVIVED      ' + (st.day - 1) + '  (reached Day ' + st.day + ')',
      'RESOURCES GATHERED ' + s.gathered + (topGather ? '  (most: ' + topGather.toUpperCase() + ' x' + s.gatheredBy[topGather] + ')' : ''),
      'HOSTILES REPELLED  ' + repelled + '  (Looter ' + s.repelledLooter + ' / Hound ' + s.repelledHound + ')',
      'CRAFT COUNT        ' + s.crafted,
      'BUILDINGS LOST     ' + s.buildingsLost,
      'NIGHTS SURVIVED    ' + s.nights,
      'RESCUE PROGRESS    ' + s.rescue + '%',
      'MODE               ' + st.mode.toUpperCase(),
    ];
    for (let i = 0; i < 8; i++) t.lines[i].setText(lines[i]);
    t.score.setText('SCORE ' + st.score);
    t.seed.setText('SEED ' + st.seed + ' — share it to replay this exact run');
  },

  show: function (sum, st) {
    this.render(sum, st);
    sum.container.setVisible(true);
    B2031.Save.store(st.score, st.day - 1);
  },
  hide: function (sum) { sum.container.setVisible(false); },
};
