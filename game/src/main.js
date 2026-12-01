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

  // ---- ?shot= staging: build the exact frame each screenshot needs ----
  function stageShot(scene, name) {
    var st = scene.state;
    var rng = scene.rng;
    st.flags.stagedShot = name;
    st.flags.showMenu = false;
    function building(kind, x, y, extra) {
      var b = { kind: kind, x: x, y: y, hp: 100, maxHp: 100, lit: true, on: true, angle: 0, fuel: 90, level: 1, shootCd: 0 };
      if (extra) for (var k in extra) b[k] = extra[k];
      st.buildings.push(b);
      return b;
    }
    function enemy(kind, x, y, hp) {
      var def = kind === 'hound' ? C.HOUND : C.LOOTER;
      // FIX v1.2.1: staged looters get the same spawn-locked look as
      // Enemies.spawn() (hash of the staged position, no rng) — otherwise
      // the cover's 4 looters would all fall back to variant 0.
      var look = kind === 'looter' ? (Math.abs(Math.floor(x * 7 + y * 13)) % 3) : 0;
      st.enemies.push({ kind: kind, x: x, y: y, look: look, hp: hp || def.hp, maxHp: def.hp, speed: def.speed, state: 'seek', atkCd: 0.5, zigT: 1, stuckT: 0, lx: x, ly: y, flash: 0, dead: false, moving: true });
    }
    function log(day, clock, txt) { st.ledger.push({ day: day, clock: clock, txt: txt }); }
    st.time = 2.5; // frozen frame: flicker / sine values are fixed
    if (name === 'cover') {
      // v1.1 R3 re-stage: solar + turret + barricades sit INSIDE the fire
      // glow (not at the dark edge); 6 staged enemies = HUD count (6) =
      // callout (6) = Night 2 config wave [4 looters, 2 hounds]; ledger
      // entries are all consistent with the frame (no breached barricade
      // that still stands, no solar charging at night).
      st.day = 2; st.phase = 'night'; st.phaseT = 41; st.clockMin = 23 * 60 + 41;
      st.res = { health: 78, hunger: 64, thirst: 58, warmth: 71, battery: 34, sanity: 66 };
      st.inv = { scrap: 8, wood: 6, wire: 4, cloth: 3, dirty: 2, canned: 2, meat: 1, cell: 1, cooked: 1, boiled: 1, medkit: 1, torch: 0 };
      st.stats = { gathered: 34, gatheredBy: { scrap: 18, wood: 8, wire: 5, cloth: 3 }, repelledLooter: 6, repelledHound: 2, crafted: 7, craftedBy: {}, buildingsLost: 0, nights: 1, rescue: 0 };
      building('shelter', 640, 380, { level: 2, hp: 200, maxHp: 200 });
      building('campfire', 556, 478, { fuel: 200 });
      building('campfire', 730, 500, { fuel: 170 });
      building('solar', 762, 438);
      building('turret', 815, 500, { angle: 0.3 });
      building('barricade', 880, 455, { hp: 100 });
      building('barricade', 755, 585, { hp: 100 });
      building('beacon', 556, 400, { hp: 120, maxHp: 120 });
      st.player.x = 640; st.player.y = 470; st.player.aim = 0.15;
      enemy('looter', 940, 400, 60); enemy('looter', 985, 470, 42); enemy('looter', 920, 540, 60); enemy('looter', 1020, 505, 60);
      enemy('hound', 860, 435, 40); enemy('hound', 1050, 600, 40);
      st.loot.push({ kind: 'scrap', x: 700, y: 540, bob: 1 });
      st.loot.push({ kind: 'wood', x: 480, y: 560, bob: 2 });
      st.floaters.push({ x: 700, y: 500, txt: '+1 SCRAP', color: '#ffffff', t: 0.2, ttl: 1.1 });
      log(2, '14:05', 'Solar Flare Surge — charge x3');
      log(2, '18:20', 'Built Junk Turret — covering east');
      log(2, '23:31', 'Night 2 raid — 4 Looters + 2 Hounds');
      log(2, '23:38', 'Turret killed Looter (+2 Scrap)');
      B2031.Callouts.show(st, 'NIGHT RAID — 6 HOSTILES INCOMING FROM THE EAST', 'They walk toward your light. Barricade, or fight.');
      st.callout.t = 0.4;
      st.tracer = { x1: 815, y1: 500, x2: 940, y2: 400, t: 0, ttl: 0.12 };
      st.particles.push({ x: 556, y: 470, vx: 0, vy: -30, life: 0.3, max: 1.2, size: 3, color: '#ff9f1c' });
      st.particles.push({ x: 730, y: 492, vx: 0, vy: -26, life: 0.5, max: 1.2, size: 3, color: '#ff9f1c' });
    } else if (name === 'day') {
      st.day = 1; st.phase = 'day'; st.phaseT = 42; st.clockMin = 9 * 60 + 12;
      st.res = { health: 100, hunger: 80, thirst: 74, warmth: 70, battery: 68, sanity: 88 };
      st.inv = { scrap: 8, wood: 6, wire: 4, cloth: 2, dirty: 1, canned: 1, meat: 0, cell: 0, cooked: 0, boiled: 0, medkit: 0, torch: 0 };
      st.stats = { gathered: 11, gatheredBy: { scrap: 6, wood: 3, wire: 2 }, repelledLooter: 0, repelledHound: 0, crafted: 1, craftedBy: {}, buildingsLost: 0, nights: 0, rescue: 0 };
      building('shelter', 640, 380, { level: 1, hp: 200, maxHp: 200 });
      building('campfire', 556, 478, { fuel: 200 });
      building('solar', 748, 296);
      st.player.x = 330; st.player.y = 250; st.player.aim = -0.5;
      st.loot.push({ kind: 'scrap', x: 396, y: 262, bob: 1 });
      st.loot.push({ kind: 'scrap', x: 430, y: 300, bob: 3 });
      st.loot.push({ kind: 'wire', x: 640, y: 640, bob: 2 });
      st.floaters.push({ x: 396, y: 226, txt: '+1 SCRAP', color: '#ffffff', t: 0.2, ttl: 1.1 });
      log(1, '09:12', 'Gathered Scrap x3');
      log(1, '08:40', 'Built Solar Generator — charging +2/s');
      log(1, '07:05', 'Day 1 — the grid is dead. Scavenge before dark.');
    } else if (name === 'base') {
      st.day = 1; st.phase = 'dusk'; st.phaseT = 0; st.clockMin = 17 * 60 + 45;
      st.res = { health: 92, hunger: 58, thirst: 52, warmth: 64, battery: 81, sanity: 74 };
      st.inv = { scrap: 6, wood: 4, wire: 6, cloth: 2, dirty: 0, canned: 2, meat: 1, cell: 2, cooked: 0, boiled: 1, medkit: 0, torch: 0 };
      st.stats = { gathered: 26, gatheredBy: { scrap: 14, wood: 6, wire: 4, cloth: 2 }, repelledLooter: 0, repelledHound: 0, crafted: 5, craftedBy: {}, buildingsLost: 0, nights: 0, rescue: 40 };
      building('shelter', 640, 380, { level: 2, hp: 200, maxHp: 200 });
      building('campfire', 556, 478, { fuel: 200 });
      building('campfire', 730, 500, { fuel: 170 });
      building('solar', 748, 296);
      building('turret', 822, 452, { angle: -0.4 });
      // v1.1 R4: all 3 barricades sit low and wide, clear of the centre
      // callout text (was: 2 of 3 hidden behind NIGHTFALL callout).
      building('barricade', 470, 545, { hp: 100 });
      building('barricade', 810, 545, { hp: 100 });
      building('barricade', 920, 560, { hp: 100 });
      building('beacon', 556, 400, { hp: 120, maxHp: 120 });
      st.player.x = 640; st.player.y = 470; st.player.aim = -Math.PI / 2;
      log(1, '17:44', 'Shelter upgraded to Lv.2 — walls up');
      log(1, '17:30', 'Night 1 raid — 3 Looters incoming');
      log(1, '16:02', 'Built Junk Turret — covering the approach');
      log(1, '12:20', 'Radio Beacon built — hold E to transmit');
      B2031.Callouts.show(st, 'NIGHTFALL IN 15s — LIGHT YOUR FIRE', 'Dusk is short. The raid is not.');
      st.callout.t = 0.4;
    } else if (name === 'stats') {
      st.day = 5; st.phase = 'dawn'; st.phaseT = 10; st.clockMin = 6 * 60;
      st.res = { health: 64, hunger: 52, thirst: 48, warmth: 66, battery: 44, sanity: 58 };
      st.inv = { scrap: 12, wood: 8, wire: 5, cloth: 4, dirty: 1, canned: 3, meat: 2, cell: 1, cooked: 2, boiled: 2, medkit: 1, torch: 0 };
      st.stats = { gathered: 87, gatheredBy: { scrap: 41, wood: 22, wire: 14, cloth: 10 }, repelledLooter: 17, repelledHound: 6, crafted: 14, craftedBy: {}, buildingsLost: 1, nights: 4, rescue: 100 };
      building('shelter', 640, 380, { level: 3, hp: 200, maxHp: 200 });
      building('campfire', 556, 478, { fuel: 180 });
      building('solar', 748, 296);
      building('turret', 822, 452, { angle: 0.2 });
      building('barricade', 908, 392, { hp: 80 });
      building('beacon', 552, 296, { hp: 120, maxHp: 120 });
      st.flags.beaconActive = true;
      st.flags.won = true;
      st.flags.over = true;
      st.flags.cause = 'RESCUED — DAY 5';
      st.score = B2031.State.computeScore(st);
      st.flags.showSummary = true;
      log(5, '06:00', 'Rescue inbound — hold until dawn');
      log(4, '23:41', 'Looter repelled (+2 Scrap)');
    }
    B2031.World.drawStatic(scene.worldG, st, rng);
    window.__shotReady = true;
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
        stageShot(this, p.shot);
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
      kb.on('keydown-F', function () { self._guarded(function () { B2031.Survival.drink(self.state); }); });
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
      } else {
        this.calloutBig.setText(''); this.calloutSmall.setText('');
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
      for (var i = 0; i < this.floaterPool.length; i++) {
        var f = st.floaters[i];
        var o = this.floaterPool[i];
        if (!f) { o.setVisible(false); continue; }
        o.setVisible(true);
        o.setText(f.txt);
        o.setColor(f.color);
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
