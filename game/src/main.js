// main.js — boot, the one Phaser Scene, the game loop, input, and the
// deterministic ?shot= staging for screenshots (concept-plan §2.11).
// BLACKOUT 2031: Grid Collapse. Single 1280x720 arena = one dead city block.
// Run: node serve.ts, then open localhost:8080 (or ?seed=1&shot=cover).
window.B2031 = window.B2031 || {};

(function () {
  var C = B2031.Config;

  function urlParams() {
    var q = new URLSearchParams(window.location.search);
    var seedRaw = q.get('seed');
    var seed = seedRaw === null ? (Math.random() * 1e9) | 0
      : /^-?\d+$/.test(seedRaw) ? parseInt(seedRaw, 10) : B2031.Rng.hashSeed(seedRaw);
    return { seed: seed >>> 0, shot: q.get('shot'), mode: q.get('mode') || 'standard', debug: q.get('debug') === '1' };
  }

  function startRun(scene, mode, seed) {
    scene.state = B2031.State.create(mode, seed);
    scene.rng = B2031.Rng.create(seed);
    B2031.Building.initBase(scene.state);
    B2031.Gathering.init(scene.state, scene.rng);
    B2031.World.drawStatic(scene.worldG, scene.state, scene.rng);
    scene.state.flags.showMenu = false;
    B2031.State.log(scene.state, 'Day 1 — the grid is dead. Scavenge before dark.');
    // v1.1 R8: one-time hint floater over the spawn-path scrap — the first
    // pickup is explained on screen, with no blocking tutorial.
    scene.state.floaters.push({ x: 640, y: 430, txt: 'WALK OVER GLOWING SALVAGE TO PICK IT UP', color: '#ffd166', t: 0, ttl: 8 });
    B2031.Callouts.show(scene.state, 'DAY 1 — SCAVENGE 8 SCRAP BEFORE DARK', 'Your light is your life. The fire is already lit.');
  }

  var GameScene = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function () { Phaser.Scene.call(this, { key: 'Game' }); },

    create: function () {
      var p = urlParams();
      this.params = p;
      this.state = B2031.State.create(p.mode, p.seed);
      this.rng = B2031.Rng.create(p.seed);
      this.keys = { up: false, down: false, left: false, right: false, interact: false };
      this.mouse = { x: 640, y: 300 };
      this.frozen = false;

      // Layers, back to front.
      this.worldG = this.add.graphics().setDepth(0);
      this.skyG = this.add.graphics().setDepth(22);
      this.dynG = this.add.graphics().setDepth(5);
      this.lighting = B2031.Lighting.create(this);
      // v2.0 isometric overhaul: the scene exposes the iso projection
      // (render-time only — gameplay coords stay plain screen space);
      // the baked terrain is drawn by World.drawStatic below, and the
      // layered night lighting is built by Lighting.create above.
      this.iso = B2031.Iso;
      this.hudG = this.add.graphics().setDepth(30);
      this.radarG = this.add.graphics().setDepth(30);
      this.hud = B2031.HUD.create(this);
      this.hud.craftCosts = [];
      for (var i = 0; i < 5; i++) {
        var ct = this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '10px', color: '#ffd166' });
        ct.setDepth(30).setOrigin(0.5, 0);
        this.hud.craftCosts.push(ct);
      }
      this.calloutBig = this.add.text(640, 250, '', { fontFamily: 'monospace', fontSize: '30px', color: '#ff9f1c', stroke: '#000000', strokeThickness: 6 });
      this.calloutBig.setDepth(31).setOrigin(0.5, 0);
      this.calloutSmall = this.add.text(640, 292, '', { fontFamily: 'monospace', fontSize: '15px', color: '#ffffff', stroke: '#000000', strokeThickness: 4 });
      this.calloutSmall.setDepth(31).setOrigin(0.5, 0);
      this.ledgerLines = B2031.Ledger.create(this);
      // v1.3: diegetic [F] prompt floating above the campfire + live
      // radar direction label under the scope (both set every frame).
      this.firePrompt = this.add.text(640, 400, '', { fontFamily: 'monospace', fontSize: '14px', color: '#ffd166', stroke: '#000000', strokeThickness: 4, backgroundColor: '#05070fcc', padding: { x: 8, y: 4 } });
      this.firePrompt.setDepth(25).setOrigin(0.5, 0).setVisible(false);
      this.radarLabel = this.add.text(1180, 164, '', { fontFamily: 'monospace', fontSize: '13px', color: '#ff5a5a', stroke: '#000000', strokeThickness: 4 });
      this.radarLabel.setDepth(30).setOrigin(0.5, 0);
      this.overlays = B2031.Menus.create(this, this.state);
      this.summary = B2031.Summary.create(this);
      // Floating damage / pickup text pool.
      this.floaterPool = [];
      for (var f = 0; f < 16; f++) {
        var ft = this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '15px', color: '#ffffff', stroke: '#000000', strokeThickness: 3 });
        ft.setDepth(25).setOrigin(0.5, 0).setVisible(false);
        this.floaterPool.push(ft);
      }
      this._bindInput();
      this.modeKeys = null; // mode select is event-driven (see _bindInput)

      B2031.Building.initBase(this.state);
      B2031.Gathering.init(this.state, this.rng);
      B2031.World.drawStatic(this.worldG, this.state, this.rng);

      if (p.shot) {
        // Deterministic screenshot staging: fresh state, staged, frozen.
        this.state = B2031.State.create(p.mode, p.seed);
        this.rng = B2031.Rng.create(p.seed);
        B2031.Staging.stageShot(this, p.shot);
        this.frozen = true;
        if (p.shot === 'stats') B2031.Summary.show(this.summary, this.state);
        window.__shotReady = true;
      }
      if (p.debug) window.__scene = this; // playtest handle (?debug=1 only)
      window.__gameReady = true;
    },

    _bindInput: function () {
      var self = this;
      var kb = this.input.keyboard;
      function track(code, field) {
        kb.on('keydown-' + code, function () { self.keys[field] = true; });
        kb.on('keyup-' + code, function () { self.keys[field] = false; });
      }
      track('W', 'up'); track('UP', 'up');
      track('S', 'down'); track('DOWN', 'down');
      track('A', 'left'); track('LEFT', 'left');
      track('D', 'right'); track('RIGHT', 'right');
      track('E', 'interact');
      kb.on('keydown-E', function () { self._onInteract(); });
      kb.on('keydown-Q', function () { self._guarded(function () { B2031.Survival.eat(self.state); }); });
      kb.on('keydown-F', function () { self._guarded(function () {
        // v1.3: F at a lit fire cooks/boils (the exact E conversion);
        // anywhere else F stays the drink key.
        if (!B2031.CampfireCraft.fireCraft(self.state)) B2031.Survival.drink(self.state);
      }); });
      kb.on('keydown-SPACE', function () { self._guarded(function () { B2031.Combat.swing(self.state); }); });
      kb.on('keydown-R', function () { self._onRestart(); });
      kb.on('keydown-M', function () { self._toMenu(); });
      kb.on('keydown-ESC', function () { self._onEsc(); });
      kb.on('keydown-C', function () { self._toggleHelp(); });
      kb.on('keydown-H', function () { self._toggleHelp(); });
      // v1.2: G toggles the survivor gender on the main menu only. The
      // pick is saved (Save.setGender) and read by State.create, so it
      // survives restarts and shows in the sprite + HUD tag in-run.
      kb.on('keydown-G', function () {
        var st = self.state;
        if (!st.flags.showMenu || self.frozen) return;
        var next = st.player.gender === 'female' ? 'male' : 'female';
        st.player.gender = next;
        B2031.Save.setGender(next);
      });
      // Menu mode select (event-driven: a polled checkDown can miss a fast
      // keypress when frames are throttled, e.g. in a background tab).
      kb.on('keydown-ONE', function () { if (self.state.flags.showMenu) startRun(self, 'standard', (Math.random() * 1e9) | 0); });
      kb.on('keydown-TWO', function () { if (self.state.flags.showMenu) startRun(self, 'hardcore', (Math.random() * 1e9) | 0); });
      kb.on('keydown-THREE', function () { if (self.state.flags.showMenu) startRun(self, 'blitz', (Math.random() * 1e9) | 0); });
      for (var i = 1; i <= 5; i++) {
        (function (n) {
          kb.on('keydown-' + ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'][n - 1], function () { self._guarded(function () { B2031.Crafting.startBuild(self.state, n - 1); }); });
        })(i);
      }
      kb.on('keydown-SIX', function () { self._guarded(function () { B2031.Crafting.startConsumable(self.state, 0); }); });
      kb.on('keydown-SEVEN', function () { self._guarded(function () { B2031.Crafting.startConsumable(self.state, 1); }); });
      kb.on('keydown-EIGHT', function () { self._guarded(function () { B2031.Survival.useMedkit(self.state); }); });
      this.input.on('pointermove', function (ptr) { self.mouse.x = ptr.x; self.mouse.y = ptr.y; });
      this.input.on('pointerdown', function (ptr) {
        self.mouse.x = ptr.x; self.mouse.y = ptr.y;
        self._guarded(function () { B2031.Combat.swing(self.state); });
      });
    },

    // Run a gameplay action only when the game is actually being played.
    _guarded: function (fn) {
      var st = this.state;
      if (this.frozen || st.flags.showMenu || st.flags.over) return;
      if (st.flags.showPause || st.flags.showRecipes) return;
      fn();
    },

    _onInteract: function () {
      var st = this.state;
      if (this.frozen || st.flags.showMenu || st.flags.over) return;
      if (st.flags.showPause || st.flags.showRecipes) return;
      B2031.Player.interact(st);
    },

    _onRestart: function () {
      var st = this.state;
      if (this.frozen) return;
      if (st.flags.showMenu) { startRun(this, st.mode, (Math.random() * 1e9) | 0); return; }
      B2031.Summary.hide(this.summary);
      startRun(this, st.mode, (Math.random() * 1e9) | 0);
    },

    _toMenu: function () {
      if (this.frozen) return;
      var st = this.state;
      st.flags.showMenu = true;
      st.flags.showPause = false;
      st.flags.showRecipes = false;
      B2031.Summary.hide(this.summary);
    },

    _onEsc: function () {
      var st = this.state;
      if (this.frozen || st.flags.over) return;
      // K1: Esc on the main menu closes the help panel (if open) and
      // returns to the menu itself — it never starts a run.
      if (st.flags.showMenu) { if (st.flags.showRecipes) st.flags.showRecipes = false; return; }
      if (st.flags.showRecipes) { st.flags.showRecipes = false; st.flags.showPause = false; return; }
      if (st.mode === 'hardcore') { st.flags.showRecipes = true; return; } // no pause in Hardcore
      st.flags.showPause = !st.flags.showPause;
    },

    _toggleHelp: function () {
      var st = this.state;
      if (this.frozen) return;
      // K1: H/C also work from the main menu — open the help panel over
      // the menu. Esc/C closes it back to the menu (see _onEsc). In-run
      // behaviour is unchanged.
      if (st.flags.showMenu) { st.flags.showRecipes = !st.flags.showRecipes; return; }
      st.flags.showRecipes = !st.flags.showRecipes;
      if (st.mode !== 'hardcore') st.flags.showPause = st.flags.showRecipes;
    },

    update: function (time, delta) {
      var dt = Math.min(delta / 1000, 0.05);
      var st = this.state;
      var t = time / 1000;
      if (!this.frozen && !st.flags.showMenu && !st.flags.showPause && !st.flags.showRecipes && !st.flags.over) {
        this._simulate(dt);
      }
      if (st.flags.over && !st.flags.showSummary) {
        st.flags.showSummary = true;
        B2031.Summary.show(this.summary, st);
      }
      // ---- Render (always, even frozen / menu / paused) ----
      this.dynG.clear();
      this.skyG.clear();
      this.hudG.clear();
      this.radarG.clear();
      B2031.World.drawDynamic(this.dynG, st, st.time);
      B2031.Lighting.render(this, st, st.time);
      if (!st.flags.showMenu && !st.flags.showSummary) {
        B2031.HUD.draw(this.hudG, st, this.hud);
        B2031.Radar.draw(this.radarG, st, st.time);
        B2031.Ledger.render(st, this.ledgerLines);
        B2031.Callouts.render(st, this.calloutBig, this.calloutSmall);
        // v1.3: [F] fire-craft prompt above the fire; radar label below
        // the scope — both live, both hidden when nothing applies.
        const fa = B2031.CampfireCraft.actionFor(st);
        if (fa) {
          this.firePrompt.setText(B2031.CampfireCraft.promptFor(st));
          this.firePrompt.setPosition(fa.fire.x, fa.fire.y - 72);
          this.firePrompt.setVisible(true);
        } else this.firePrompt.setVisible(false);
        const ri = B2031.Radar.labelInfo(st);
        // v1.3-fix (Red Team K2): show sector count AND total live
        // hostiles — 'E: 3 HOSTILES' hid the 3 more coming from the west.
        this.radarLabel.setText(ri ? ri.dir + ': ' + ri.count + ' / ' + ri.total + ' HOSTILE' + (ri.total > 1 ? 'S' : '') : '');
      } else {
        this.calloutBig.setText(''); this.calloutSmall.setText('');
        this.firePrompt.setVisible(false);
        this.radarLabel.setText('');
        for (let pi = 0; pi < this.hud.pills.length; pi++) this.hud.pills[pi].setText('');
        for (var i = 0; i < this.ledgerLines.length; i++) this.ledgerLines[i].setText('');
        this.hud.clock.setText(''); this.hud.gridLoad.setText(''); this.hud.objective.setText(''); this.hud.rescue.setText('');
        this.hud.prompt.setText(''); this.hud.medkit.setText(''); this.hud.hint.setText(''); this.hud.survivor.setText('');
        for (var j = 0; j < 6; j++) { this.hud.resLabels[j].setText(''); this.hud.resValues[j].setText(''); }
        for (var k = 0; k < 5; k++) { this.hud.craftLabels[k].setText(''); this.hud.craftCosts[k].setText(''); }
        for (var m = 0; m < 10; m++) this.hud.invCounts[m].setText('');
      }
      this._syncFloaters();
      B2031.Menus.sync(this.overlays, st);
      if (st.flags.camShake > 0) {
        this.cameras.main.shake(120, 0.008);
        st.flags.camShake = 0;
      }
      // v1.1 R2: gentle camera tremor while Sanity is low — the "screen
      // shakes" the design promised. Only while actually playing.
      else if (st.res.sanity < 30 && !st.flags.showMenu && !st.flags.over && !st.flags.showSummary && !this.frozen) {
        this.cameras.main.shake(100, 0.004);
      }
      if (this.frozen) window.__shotReady = true;
    },

    // Blitz ends at 180 s with a pure score screen (v1.1 R1).
    _blitzEnd: function (st) {
      st.flags.over = true;
      st.flags.blitzOver = true;
      st.flags.won = false;
      st.flags.cause = 'BLITZ 3-MIN — TIME UP';
      st.score = B2031.State.computeBlitzScore(st);
      B2031.State.log(st, 'Blitz over — score ' + st.score);
    },

    _simulate: function (dt) {
      var st = this.state;
      // Clock first: phase changes drive announcements, waves, win/lose.
      // M2: snapshot the day before the clock runs — at t=180 the
      // dawn→day rollover bumps day to 2 in the same tick Blitz ends,
      // and no Day 2 was ever played.
      var dayBeforeClock = st.day;
      var left = B2031.Clock.update(st, dt);
      // v1.1 R1: Blitz ends at t=180 with a score screen — it is a 3-minute
      // mode, not a shorter Standard run.
      if (st.mode === 'blitz' && st.time >= 180 && !st.flags.over) {
        st.day = dayBeforeClock;
        this._blitzEnd(st);
        return;
      }
      // v1.1 R8: one early dusk warning on Day 1, so "before dark" is felt
      // within the first minute, not just read in the banner.
      if (st.day === 1 && st.phase === 'day' && st.time > 30 && !st.flags.duskWarned) {
        st.flags.duskWarned = true;
        B2031.Callouts.show(st, 'DUSK COMES FAST — THE SKY IS ALREADY TURNING', 'Scavenge now. The fire is already lit.');
      }
      if (left === 'day') {
        B2031.Callouts.show(st, 'NIGHTFALL IN 15s — LIGHT YOUR FIRE', 'Dusk is short. The raid is not.');
        B2031.Waves.announce(st);
      } else if (left === 'dusk') {
        B2031.Waves.spawnWave(st, this.rng);
      } else if (left === 'night') {
        if (st.flags.beaconActive) {
          st.stats.rescue = Math.min(100, st.stats.rescue + B2031.Config.RESCUE_PER_DAWN);
          B2031.Callouts.show(st, 'RADIO BEACON ONLINE — RESCUE ' + st.stats.rescue + '% · SIGNAL HOLDING', 'Dawn came. The signal held.');
          B2031.State.log(st, 'Beacon transmitted — rescue ' + st.stats.rescue + '%');
        } else {
          B2031.Callouts.show(st, 'DAWN — RAID OVER', 'Salvage what they dropped. Rebuild what they broke.');
        }
      } else if (left === 'dawn') {
        B2031.Gathering.dawnRestock(st, this.rng);
        if (st.day >= B2031.Config.WIN_DAY) {
          B2031.Survival.win(st);
          return;
        }
      }
      B2031.Weather.update(st, dt, this.rng);
      B2031.Player.update(st, dt, this.keys, this.mouse);
      B2031.Survival.update(st, dt);
      if (st.flags.over) return;
      B2031.Gathering.update(st, dt);
      B2031.Crafting.update(st, dt);
      B2031.Combat.updateTurrets(st, dt);
      B2031.AI.update(st, dt);
      B2031.Particles.update(st, dt);
      B2031.Callouts.update(st, dt);
      // Floaters age.
      for (var i = st.floaters.length - 1; i >= 0; i--) {
        st.floaters[i].t += dt;
        if (st.floaters[i].t > st.floaters[i].ttl) st.floaters.splice(i, 1);
      }
    },

    _syncFloaters: function () {
      var st = this.state;
      var SIZE = { dmg: 18, crit: 22, stun: 14 };
      for (var i = 0; i < this.floaterPool.length; i++) {
        var f = st.floaters[i];
        var o = this.floaterPool[i];
        if (!f) { o.setVisible(false); continue; }
        o.setVisible(true);
        o.setText(f.txt);
        o.setColor(f.color);
        // v1.3: combat numbers read at a glance — crits biggest + bold.
        o.setFontSize(SIZE[f.kind] || 15);
        o.setFontStyle(f.kind === 'crit' ? 'bold' : 'normal');
        o.setPosition(f.x, f.y - f.t * 34);
        o.setAlpha(1 - f.t / f.ttl);
      }
    },
  });

  new Phaser.Game({
    type: Phaser.AUTO,
    width: C.W,
    height: C.H,
    parent: document.body,
    backgroundColor: '#0b1026',
    scene: GameScene,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    banner: false,
  });
})();
