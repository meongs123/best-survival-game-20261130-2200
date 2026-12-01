// player.js — movement, flashlight aim, context interact (E) (§2.8).
// WASD moves, the mouse aims the flashlight and the crowbar swing. E is
// context-sensitive: shelter upgrade > fire cooking/fuel > barricade repair
// > beacon transmit. The prompt above the player always says what E does.
window.B2031 = window.B2031 || {};

B2031.Player = {
  update: function (st, dt, keys, mouse) {
    const C = B2031.Config;
    const p = st.player;
    if (p.swingCd > 0) p.swingCd -= dt;
    if (p.swingAnim > 0) p.swingAnim -= dt;
    // Aim follows the mouse (flashlight cone + swing direction).
    p.aim = Math.atan2(mouse.y - p.y, mouse.x - p.x);
    // Movement: WASD / arrows, clamped to the block.
    let mx = 0, my = 0;
    if (keys.left) mx -= 1;
    if (keys.right) mx += 1;
    if (keys.up) my -= 1;
    if (keys.down) my += 1;
    p.moving = mx !== 0 || my !== 0;
    if (p.moving) {
      const len = Math.hypot(mx, my);
      p.x += (mx / len) * C.PLAYER_SPEED * dt;
      p.y += (my / len) * C.PLAYER_SPEED * dt;
      p.x = Math.max(34, Math.min(C.W - 34, p.x));
      p.y = Math.max(56, Math.min(C.H - 40, p.y));
      p.face = mx !== 0 ? Math.sign(mx) : p.face;
    }
    // Beacon transmit: hold E near an active beacon to build rescue %.
    const beacon = st.buildings.find(function (b) { return b.kind === 'beacon'; });
    if (beacon && Math.hypot(beacon.x - p.x, beacon.y - p.y) < C.INTERACT_RADIUS) {
      if (keys.interact) {
        st.flags.beaconHold += dt;
        if (st.flags.beaconHold >= st.flags.beaconHoldNeed && !st.flags.beaconActive) {
          st.flags.beaconActive = true;
          B2031.Callouts.show(st, 'RADIO BEACON ONLINE — RESCUE ' + st.stats.rescue + '% · SIGNAL HOLDING', 'Someone out there is listening. Hold until dawn.');
          B2031.State.log(st, 'Radio Beacon transmitting');
        }
      } else st.flags.beaconHold = 0;
    } else st.flags.beaconHold = 0;
  },

  // What does E do right here? Returns the prompt text, or '' for none.
  contextPrompt: function (st) {
    const C = B2031.Config;
    const p = st.player;
    const sh = B2031.Building.shelter(st);
    if (sh && sh.level < 3 && Math.hypot(sh.x - p.x, sh.y - p.y) < C.INTERACT_RADIUS + 30) {
      const cost = C.BUILD.shelter.upgrade[sh.level - 1];
      return 'E — UPGRADE SHELTER Lv.' + (sh.level + 1) + ' (' + cost.scrap + ' SCRAP + ' + cost.wood + ' WOOD)';
    }
    const fire = B2031.Survival.nearFire(st, C.INTERACT_RADIUS);
    if (fire) {
      if (st.inv.meat > 0) return 'E — COOK MEAT (1 RAW MEAT)';
      if (st.inv.dirty > 0) return 'E — BOIL WATER (1 DIRTY WATER)';
      if (fire.lit) return 'E — ADD WOOD (FUEL ' + Math.ceil(fire.fuel) + 's)';
      return 'E — RELIGHT FIRE (1 WOOD)';
    }
    // v1.1: a cold fire still offers relight — nearFire only sees lit ones.
    const cold = B2031.Survival.nearCampfire(st, C.INTERACT_RADIUS);
    if (cold && !cold.lit) return 'E — RELIGHT FIRE (1 WOOD)';
    const near = B2031.Building.nearestToPlayer(st, C.INTERACT_RADIUS);
    if (near && near.kind === 'barricade' && near.hp < near.maxHp) {
      return 'E — REPAIR BARRICADE (2 SCRAP)';
    }
    const beacon = st.buildings.find(function (b) { return b.kind === 'beacon'; });
    if (beacon && Math.hypot(beacon.x - p.x, beacon.y - p.y) < C.INTERACT_RADIUS) {
      if (!st.flags.beaconActive) return 'HOLD E — TRANSMIT BEACON (' + Math.ceil(st.flags.beaconHoldNeed - st.flags.beaconHold) + 's)';
      return 'BEACON TRANSMITTING — RESCUE ' + st.stats.rescue + '%';
    }
    return '';
  },

  // One E press: do whatever the prompt says.
  interact: function (st) {
    const C = B2031.Config;
    const p = st.player;
    const sh = B2031.Building.shelter(st);
    if (sh && sh.level < 3 && Math.hypot(sh.x - p.x, sh.y - p.y) < C.INTERACT_RADIUS + 30) {
      B2031.Building.upgradeShelter(st);
      return;
    }
    const fire = B2031.Survival.nearFire(st, C.INTERACT_RADIUS);
    if (fire) {
      if (st.inv.meat > 0) {
        st.inv.meat--; st.inv.cooked++;
        st.floaters.push({ x: p.x, y: p.y - 56, txt: 'COOKED MEAT READY', color: '#ff6b35', t: 0, ttl: 1.2 });
        B2031.State.log(st, 'Cooked meat at the fire');
        return;
      }
      if (st.inv.dirty > 0) {
        st.inv.dirty--; st.inv.boiled++;
        st.floaters.push({ x: p.x, y: p.y - 56, txt: 'BOILED WATER READY — CLEAN +25 THIRST', color: '#4cc9f0', t: 0, ttl: 1.2 });
        B2031.State.log(st, 'Boiled water at the fire');
        return;
      }
      if (st.inv.wood > 0) {
        st.inv.wood--;
        if (!fire.lit) { fire.lit = true; fire.fuel = C.BUILD.campfire.fuel; B2031.State.log(st, 'Relit the campfire'); }
        else { fire.fuel += 120; st.floaters.push({ x: p.x, y: p.y - 56, txt: '+120s FUEL', color: '#ff9f1c', t: 0, ttl: 1.0 }); }
        return;
      }
      st.floaters.push({ x: p.x, y: p.y - 56, txt: 'NEED WOOD', color: '#e71d36', t: 0, ttl: 1.0 });
      return;
    }
    // v1.1: relight a cold fire — the lit-fire branch above can never see
    // one, so without this a dead fire was dead forever.
    const cold = B2031.Survival.nearCampfire(st, C.INTERACT_RADIUS);
    if (cold && !cold.lit) {
      if (st.inv.wood > 0) {
        st.inv.wood--;
        cold.lit = true; cold.fuel = C.BUILD.campfire.fuel;
        st.floaters.push({ x: p.x, y: p.y - 56, txt: 'FIRE RELIT', color: '#ff9f1c', t: 0, ttl: 1.0 });
        B2031.State.log(st, 'Relit the campfire');
      } else {
        st.floaters.push({ x: p.x, y: p.y - 56, txt: 'NEED WOOD TO RELIGHT', color: '#e71d36', t: 0, ttl: 1.0 });
      }
      return;
    }
    const near = B2031.Building.nearestToPlayer(st, C.INTERACT_RADIUS);
    if (near && near.kind === 'barricade' && near.hp < near.maxHp) {
      B2031.Building.repairBarricade(st, near);
    }
  },

  // Big bold-outline survivor: amber jacket, helmet, crowbar toward the aim.
  // v1.1: drawn 1.4x around the player centre (QA B2 — ~48 px was too
  // small at contact-sheet size). Collision / speed are unchanged.
  draw: function (g, st, time) {
    const p = st.player;
    g.save();
    g.translateCanvas(p.x, p.y); g.scaleCanvas(1.4, 1.4); g.translateCanvas(-p.x, -p.y);
    const walk = p.moving ? Math.sin(time * 11) * 4 : 0;
    // Shadow.
    g.fillStyle(0x000000, 0.35);
    g.fillEllipse(p.x, p.y + 24, 44, 12);
    // Legs.
    g.fillStyle(0x2b2f3d, 1);
    g.lineStyle(2, 0x000000, 1);
    g.fillRect(p.x - 12, p.y + 8 + walk, 9, 16);
    g.fillRect(p.x + 3, p.y + 8 - walk, 9, 16);
    // Torso: amber jacket, black 3px outline.
    g.fillStyle(0xff9f1c, 1);
    g.lineStyle(3, 0x000000, 1);
    g.fillRoundedRect(p.x - 17, p.y - 16, 34, 28, 8);
    g.strokeRoundedRect(p.x - 17, p.y - 16, 34, 28, 8);
    // Reflective stripe.
    g.fillStyle(0xffd166, 1);
    g.fillRect(p.x - 17, p.y - 4, 34, 5);
    // Head + helmet.
    g.fillStyle(0xe8b98a, 1);
    g.fillCircle(p.x, p.y - 26, 11);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(p.x, p.y - 26, 11);
    g.fillStyle(0x2ec4b6, 1);
    g.fillEllipse(p.x, p.y - 30, 24, 10);
    g.lineStyle(2, 0x000000, 1); g.strokeEllipse(p.x, p.y - 30, 24, 10);
    // Crowbar arm toward the aim + swing arc.
    const ax = p.x + Math.cos(p.aim) * 22, ay = p.y - 4 + Math.sin(p.aim) * 22;
    g.lineStyle(4, 0x6a6f82, 1);
    g.lineBetween(p.x, p.y - 6, ax + Math.cos(p.aim) * 16, ay + Math.sin(p.aim) * 16);
    if (p.swingAnim > 0) {
      g.lineStyle(3, 0xffffff, 0.85);
      g.beginPath();
      g.arc(p.x, p.y, 62, p.aim - 0.9, p.aim + 0.9, false);
      g.strokePath();
    }
    // Torch glow marker when a torch is lit.
    if (p.torchT > 0) {
      g.fillStyle(0xffd166, 0.8 + 0.2 * Math.sin(time * 6));
      g.fillCircle(p.x - 20, p.y - 10, 4);
    }
    g.restore();
  },
};
