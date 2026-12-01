// staging.js — deterministic ?shot= staging for screenshots (§2.11).
// Moved out of main.js (v1.3 modularity audit) unchanged in behaviour,
// except the v1.3 cover frame: campfire 1 sits 19 px closer to the player
// so the [F] fire-craft prompt is live in-frame, and a real turret damage
// number ('-22' = BUILD.turret.dmg) floats over the tracer's target.
window.B2031 = window.B2031 || {};

B2031.Staging = {
  stageShot: function (scene, name) {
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
      var def = kind === 'hound' ? B2031.Config.HOUND : B2031.Config.LOOTER;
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
      // v1.3: campfire 1 at (575,478) — 65 px from the player, inside the
      // 70 px interact radius, so the [F] COOK MEAT prompt is live; the
      // staged '-22' floater is the turret's real damage on its target.
      // v1.3-fix (Red Team K3): player y 470->489 — verified distances:
      // fire 1 = 65.9 px (< 70, [F] stays live), shelter = 109 px
      // (> 100, E no longer offers the shelter upgrade, so E also cooks),
      // and 109 < 110 keeps insideShelter true, so WARMING stays +3.3.
      // (y=490 would put the shelter at exactly 110 px, and
      // insideShelter is a strict < 110 — WARMING would drop to +2.3.)
      st.day = 2; st.phase = 'night'; st.phaseT = 41; st.clockMin = 23 * 60 + 41;
      st.res = { health: 78, hunger: 64, thirst: 58, warmth: 71, battery: 34, sanity: 66 };
      st.inv = { scrap: 8, wood: 6, wire: 4, cloth: 3, dirty: 2, canned: 2, meat: 1, cell: 1, cooked: 1, boiled: 1, medkit: 1, torch: 0 };
      st.stats = { gathered: 34, gatheredBy: { scrap: 18, wood: 8, wire: 5, cloth: 3 }, repelledLooter: 6, repelledHound: 2, crafted: 7, craftedBy: {}, buildingsLost: 0, nights: 1, rescue: 0 };
      building('shelter', 640, 380, { level: 2, hp: 200, maxHp: 200 });
      building('campfire', 575, 478, { fuel: 200 });
      building('campfire', 730, 500, { fuel: 170 });
      building('solar', 762, 438);
      building('turret', 815, 500, { angle: 0.3 });
      building('barricade', 880, 455, { hp: 100 });
      building('barricade', 755, 585, { hp: 100 });
      building('beacon', 556, 400, { hp: 120, maxHp: 120 });
      st.player.x = 640; st.player.y = 489; st.player.aim = 0.15;
      enemy('looter', 940, 400, 60); enemy('looter', 985, 470, 42); enemy('looter', 920, 540, 60); enemy('looter', 1020, 505, 60);
      enemy('hound', 860, 435, 40); enemy('hound', 1050, 600, 40);
      st.loot.push({ kind: 'scrap', x: 700, y: 540, bob: 1 });
      st.loot.push({ kind: 'wood', x: 480, y: 560, bob: 2 });
      st.floaters.push({ x: 700, y: 500, txt: '+1 SCRAP', color: '#ffffff', t: 0.2, ttl: 1.1 });
      st.floaters.push({ x: 940, y: 356, txt: '-22', color: '#ffffff', t: 0.2, ttl: 0.9, kind: 'dmg' });
      log(2, '14:05', 'Solar Flare Surge — charge x3');
      log(2, '18:20', 'Built Junk Turret — covering east');
      log(2, '23:31', 'Night 2 raid — 4 Looters + 2 Hounds');
      log(2, '23:38', 'Turret killed Looter (+2 Scrap)');
      B2031.Callouts.show(st, 'NIGHT RAID — 6 HOSTILES INCOMING FROM THE EAST', 'They walk toward your light. Barricade, or fight.');
      st.callout.t = 0.4;
      st.tracer = { x1: 815, y1: 500, x2: 940, y2: 400, t: 0, ttl: 0.12 };
      st.particles.push({ x: 575, y: 470, vx: 0, vy: -30, life: 0.3, max: 1.2, size: 3, color: '#ff9f1c' });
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
  },
};
