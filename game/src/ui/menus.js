// menus.js — main menu, pause, How to Play and the Recipe Guide (§2.8).
// Menus are Phaser containers drawn over the game, not separate scenes, so
// the world behind them stays visible. Hardcore never pauses: Esc there
// only opens the Recipe Guide while the game keeps running.
// Pilar 3 restyle: the flat dark panels are now riveted walnut plates
// with brass frames (shared HudStyle), and the grey secondary text is
// warm parchment — the same illustrated language as the in-run HUD.
// Every line of text, every key binding and every behaviour is unchanged.
window.B2031 = window.B2031 || {};

B2031.Menus = {
  // Build the three overlay containers once; main.js toggles visibility.
  create: function (scene, st) {
    const C = B2031.Config;
    const S = B2031.HudStyle;
    const mk = function (x, y, size, color, align) {
      const o = scene.add.text(x, y, '', { fontFamily: 'monospace', fontSize: size + 'px', color: color });
      o.setDepth(40);
      if (align === 'center') o.setOrigin(0.5, 0);
      return o;
    };
    const panel = function (x, y, w, h, alpha) {
      const g = scene.add.graphics();
      g.setDepth(40);
      S.panel(g, x, y, w, h, alpha === undefined ? 0.92 : alpha);
      return g;
    };
    const out = {};

    // ---- Main menu ----
    const m = scene.add.container(0, 0); m.setDepth(40);
    m.add(panel(290, 110, 700, 500));
    const t1 = mk(640, 140, 44, '#ff9f1c', 'center'); t1.setText('BLACKOUT 2031');
    const t2 = mk(640, 196, 18, '#2ec4b6', 'center'); t2.setText('GRID COLLAPSE — YOUR LIGHT IS YOUR LIFE');
    const t3 = mk(640, 240, 14, '#ffffff', 'center');
    t3.setText('Solar flare killed the grid. Scavenge by day.\nHold your fire by night. Build the Radio Beacon\nand survive to Day 5.');
    const t4 = mk(640, 330, 15, '#ffd166', 'center');
    t4.setText('[1] STANDARD — survive to Day 5, rescue by beacon\n[2] HARDCORE — drain x1.5, no pause\n[3] BLITZ 3-MIN — 180 seconds, pure score, no rescue');
    const t5 = mk(640, 404, 14, '#ffffff', 'center');
    t5.setText('G — SURVIVOR: PRIA / WANITA      H — HOW TO PLAY      C — RECIPE GUIDE');
    const best = st.best;
    const t6 = mk(640, 440, 13, S.MUTED, 'center');
    t6.setText(best.score > 0 ? 'BEST SCORE ' + best.score + ' · BEST ' + best.days + ' DAYS' : 'NO RUNS YET — THE GRID IS WAITING');
    const t7 = mk(640, 500, 13, S.MUTED, 'center');
    t7.setText('WASD MOVE · MOUSE AIM · CLICK SWING · E INTERACT · Q EAT · F DRINK');
    // v1.2: live gender pick — updated every frame by sync() below.
    const t8 = mk(640, 468, 14, '#ffd166', 'center');
    t8.setText('');
    m.add([t1, t2, t3, t4, t5, t6, t7, t8]);
    out.menu = m;
    out.genderLine = t8;

    // ---- Pause ----
    const p = scene.add.container(0, 0); p.setDepth(40);
    p.add(panel(390, 200, 500, 320));
    const p1 = mk(640, 220, 30, '#ffffff', 'center'); p1.setText('PAUSED');
    const p2 = mk(640, 270, 14, '#ffffff', 'center');
    p2.setText('ESC — RESUME\nC — RECIPE GUIDE\nH — HOW TO PLAY\nM — QUIT TO MENU');
    const p3 = mk(640, 380, 13, '#ffd166', 'center');
    p3.setText(B2031.Clock.phaseLabel(st));
    p.add([p1, p2, p3]);
    out.pause = p;

    // ---- How to Play + Recipe Guide (one panel, two pages) ----
    // Fully opaque (alpha 1): the 0.92 panel let the staged world floater
    // "WALK OVER GLOWING SALVAGE..." bleed through onto the "Raw meat..."
    // line — the pre-existing help-panel overlap note.
    const h = scene.add.container(0, 0); h.setDepth(40);
    h.add(panel(240, 90, 800, 540, 1));
    const h1 = mk(640, 110, 26, '#ff9f1c', 'center'); h1.setText('HOW TO PLAY — RECIPE GUIDE');
    const h2 = mk(280, 160, 14, '#ffffff');
    h2.setText(
      'GOAL: build the RADIO BEACON and survive to DAY 5, 06:00.\n' +
      'Day is for scavenging. Night is for holding your light.\n\n' +
      'CONTROLS\n' +
      'WASD / Arrows — move        Mouse — aim flashlight\n' +
      'Click / Space — crowbar swing        E — interact (context)\n' +
      'Q — eat        F — drink        R — instant restart\n' +
      '1-5 — craft building        6 — medkit        7 — torch\n' +
      'C — recipes        Esc — pause (not in Hardcore)\n\n' +
      'BLITZ: 180 seconds, pure score — no rescue, no win screen.\n' +
      'The run ends at 0s and the Blitz score is shown.\n\n' +
      'THE TRADE: light keeps Sanity up but draws looters.\n' +
      'Dirty water can be drunk raw (-health) or boiled at a fire.\n' +
      'Raw meat can be eaten raw (-health) or cooked at a fire.');
    const h3 = mk(280, 448, 14, '#ffd166');
    h3.setText(
      'RECIPES — 1 CAMPFIRE 4 Wood+2 Scrap · 2 SOLAR 6 Scrap+4 Wire\n' +
      '3 BEACON 8 Scrap+6 Wire+2 Cell · 4 BARRICADE 5 Scrap+2 Wood\n' +
      '5 TURRET 8 Scrap+4 Wire+1 Cell · 6 MEDKIT 2 Cloth+1 Cell\n' +
      '7 TORCH 1 Wood+1 Cloth · AT A FIRE: cook meat, boil water, add wood');
    const h4 = mk(640, 590, 13, S.MUTED, 'center'); h4.setText('C / H / ESC — CLOSE');
    h.add([h1, h2, h3, h4]);
    out.help = h;

    m.setVisible(true); p.setVisible(false); h.setVisible(false);
    return out;
  },

  // Which overlay is visible, given the state flags.
  // K1: the help panel may sit over the main menu (showRecipes while
  // showMenu) — the menu hides underneath until the panel closes.
  sync: function (overlays, st) {
    overlays.menu.setVisible(!!st.flags.showMenu && !st.flags.showRecipes);
    overlays.pause.setVisible(!!st.flags.showPause && !st.flags.showMenu);
    overlays.help.setVisible(!!st.flags.showRecipes);
    // v1.2: the gender line always shows the live pick (menu + in-run save).
    if (overlays.genderLine) {
      overlays.genderLine.setText(st.player.gender === 'female'
        ? 'SURVIVOR: WANITA — TEAL JACKET · LONG HAIR · PONYTAIL  (press G to change)'
        : 'SURVIVOR: PRIA — AMBER JACKET · SHORT HAIR  (press G to change)');
    }
  },
};
