// sprites.js — vector character sprites for BLACKOUT 2031 (v1.2).
// One shared human figure for the player AND the Grid Looters, so the two
// read as the same species at a glance but never as the same person: the
// player wears a bright survivor jacket + backpack + crowbar; looters wear
// dull hoodies / caps / masks and carry a crowbar or a pipe. The Surge
// Hound is a hunched quadruped with glowing red eyes — a different shape
// entirely, so looter vs hound reads in one glance even in firelight.
// All figures are drawn in local coords centred on (x, y), ~56 px tall at
// scale 1 (callers scale 1.4x, as before). No hitboxes, speeds or AI live
// here — pure drawing. `flash` turns the figure white on a hit (as before).
window.B2031 = window.B2031 || {};

B2031.Sprites = {
  // o: { x, y, scale, gender ('male'|'female'), jacket, pants, skin, hair,
  //      walk (-1..1, 0 = standing), aim (rad), weapon ('crowbar'|'pipe'|'none'),
  //      hood, hat, mask, backpack, flash }
  drawHuman: function (g, o) {
    const x = o.x, y = o.y;
    const female = o.gender === 'female';
    const flash = o.flash ? 0xffffff : null;
    const jacket = flash || o.jacket || 0xff9f1c;
    const pants = flash || o.pants || 0x2b2f3d;
    const skin = flash || o.skin || 0xe8b98a;
    const hairC = flash || o.hair || 0x2b2118;
    const walk = o.walk || 0;
    const w = female ? 28 : 34;           // torso width: slimmer for women
    const legW = female ? 7 : 9;
    g.save();
    g.translateCanvas(x, y); g.scaleCanvas(o.scale || 1, o.scale || 1); g.translateCanvas(-x, -y);
    // Shadow.
    g.fillStyle(0x000000, 0.35);
    g.fillEllipse(x, y + 24, 44, 12);
    // Legs: alternating walk offsets; shoes point forward.
    g.fillStyle(pants, 1);
    g.lineStyle(2, 0x000000, 1);
    g.fillRect(x - legW - 3, y + 8 + walk * 4, legW, 16 - Math.abs(walk) * 1.5);
    g.fillRect(x + 3, y + 8 - walk * 4, legW, 16 - Math.abs(walk) * 1.5);
    g.fillStyle(flash || 0x11131a, 1);
    g.fillRect(x - legW - 4, y + 21 + walk * 4, legW + 2, 4);
    g.fillRect(x + 2, y + 21 - walk * 4, legW + 2, 4);
    // Backpack (behind the torso, on the side away from the aim).
    if (o.backpack) {
      const side = Math.cos(o.aim || 0) >= 0 ? -1 : 1;
      g.fillStyle(flash || 0x5e522f, 1);
      g.lineStyle(2, 0x000000, 1);
      g.fillRoundedRect(x + side * (w / 2 + 2) - 6, y - 12, 12, 22, 4);
      g.strokeRoundedRect(x + side * (w / 2 + 2) - 6, y - 12, 12, 22, 4);
      g.fillStyle(flash || 0x8a6a3f, 1);
      g.fillRect(x + side * (w / 2 + 2) - 6, y - 12, 12, 5);
    }
    // Torso: jacket, black outline, zipper + collar + pocket.
    g.fillStyle(jacket, 1);
    g.lineStyle(3, 0x000000, 1);
    g.fillRoundedRect(x - w / 2, y - 16, w, 28, 8);
    g.strokeRoundedRect(x - w / 2, y - 16, w, 28, 8);
    g.lineStyle(2, 0x000000, 0.8);
    g.lineBetween(x, y - 14, x, y + 10);
    g.lineStyle(2, 0x000000, 0.6);
    g.lineBetween(x - w / 2 + 3, y - 2, x + w / 2 - 3, y - 2);
    // Reflective stripe for the player only (bright survivor tell).
    if (o.stripe) {
      g.fillStyle(0xffd166, 1);
      g.fillRect(x - w / 2, y + 4, w, 4);
    }
    // Head.
    g.fillStyle(skin, 1);
    g.fillCircle(x, y - 26, 11);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(x, y - 26, 11);
    // Hair / hood / hat — the gender + variant tell.
    if (o.hood) {
      // Hood up: dark cowl over the head, face in shadow.
      g.fillStyle(flash || o.hoodColor || 0x3a2f28, 1);
      g.fillEllipse(x, y - 28, 26, 18);
      g.lineStyle(2, 0x000000, 1); g.strokeEllipse(x, y - 28, 26, 18);
      g.fillStyle(0x1a1210, 1);
      g.fillEllipse(x, y - 25, 16, 11);
    } else if (o.hat) {
      // Cap: dome + brim, tilted.
      g.fillStyle(flash || o.hatColor || 0x4a3a2a, 1);
      g.beginPath(); g.arc(x, y - 28, 11, Math.PI, 0, false); g.closePath();
      g.fillPath(); g.strokePath();
      g.fillStyle(flash || o.hatColor || 0x4a3a2a, 1);
      g.fillRect(x - 2, y - 32, 16, 5);
      g.lineStyle(2, 0x000000, 1); g.strokeRect(x - 2, y - 32, 16, 5);
    } else if (female) {
      // Long hair: cap + fall down both sides + ponytail behind.
      g.fillStyle(hairC, 1);
      g.beginPath(); g.arc(x, y - 29, 11.5, Math.PI * 0.95, Math.PI * 2.05, false); g.closePath();
      g.fillPath();
      g.lineStyle(2, 0x000000, 1); g.strokePath();
      g.fillRoundedRect(x - 13, y - 28, 5, 16, 2);
      g.fillRoundedRect(x + 8, y - 28, 5, 16, 2);
      // Ponytail swinging behind.
      g.lineStyle(5, hairC, 1);
      g.lineBetween(x - 8, y - 32, x - 16 - walk * 2, y - 14);
    } else {
      // Short male hair: cap on top of the head.
      g.fillStyle(hairC, 1);
      g.beginPath(); g.arc(x, y - 29, 11, Math.PI, 0, false); g.closePath();
      g.fillPath();
      g.lineStyle(2, 0x000000, 1); g.strokePath();
    }
    // Eyes (hidden under a mask) + mask band.
    if (o.mask) {
      g.fillStyle(flash || 0x2b2f3d, 1);
      g.fillRect(x - 9, y - 28, 18, 8);
      g.lineStyle(2, 0x000000, 1); g.strokeRect(x - 9, y - 28, 18, 8);
      // Pale eyes — red is reserved for the hound, so the two never share
      // a tell in the dark.
      g.fillStyle(0xe8e0c8, 1);
      g.fillCircle(x - 4, y - 30, 1.8); g.fillCircle(x + 4, y - 30, 1.8);
    } else {
      g.fillStyle(0x11131a, 1);
      g.fillCircle(x - 4, y - 27, 1.8); g.fillCircle(x + 4, y - 27, 1.8);
    }
    // Weapon arm toward the aim + swing arc (player) or a low carry (looter).
    if (o.weapon && o.weapon !== 'none' && o.aim !== undefined) {
      const ax = x + Math.cos(o.aim) * 22, ay = y - 4 + Math.sin(o.aim) * 22;
      const tipX = ax + Math.cos(o.aim) * 16, tipY = ay + Math.sin(o.aim) * 16;
      if (o.weapon === 'crowbar') {
        g.lineStyle(4, flash || 0x6a6f82, 1);
        g.lineBetween(x, y - 6, tipX, tipY);
        // Crowbar hook.
        g.lineStyle(3, flash || 0x6a6f82, 1);
        g.lineBetween(tipX, tipY, tipX - Math.sin(o.aim) * 6, tipY + Math.cos(o.aim) * 6);
      } else {
        // Pipe: thicker, rust-brown, carried low.
        g.lineStyle(6, flash || 0x8a5a3a, 1);
        g.lineBetween(x, y - 6, tipX, tipY);
        g.lineStyle(2, 0x000000, 1);
        g.lineBetween(x, y - 6, tipX, tipY);
      }
      if (o.swingAnim > 0) {
        g.lineStyle(3, 0xffffff, 0.85);
        g.beginPath();
        g.arc(x, y, 62, o.aim - 0.9, o.aim + 0.9, false);
        g.strokePath();
      }
    }
    // Torch glow marker when a torch is lit (player only).
    if (o.torch) {
      g.fillStyle(0xffd166, 0.8 + 0.2 * Math.sin((o.time || 0) * 6));
      g.fillCircle(x - 20, y - 10, 4);
    }
    g.restore();
  },

  // Surge Hound: hunched quadruped, shaggy arched back, head low and
  // forward, tail tucked — and glowing RED eyes (looters have none, the
  // player has none). Nothing humanoid about it at any distance.
  drawHound: function (g, o) {
    const x = o.x, y = o.y;
    const flash = o.flash ? 0xffffff : null;
    const body = flash || 0x2a3049;
    const run = o.moving ? Math.sin((o.time || 0) * 14 + x * 0.08) * 4 : 0;
    const dir = x < 640 ? 1 : -1; // head faces the player side
    g.save();
    g.translateCanvas(x, y); g.scaleCanvas(o.scale || 1, o.scale || 1); g.translateCanvas(-x, -y);
    g.fillStyle(0x000000, 0.35); g.fillEllipse(x, y + 12, 64, 12);
    // Body: low slate silhouette with a hunched, arched back.
    g.fillStyle(body, 1);
    g.lineStyle(3, 0x000000, 1);
    g.fillEllipse(x, y, 46, 20);
    g.strokeEllipse(x, y, 46, 20);
    // Shoulder hump: the hunch that makes it a dog, not a person.
    g.fillStyle(body, 1);
    g.fillEllipse(x + dir * 8, y - 10, 26, 16);
    g.lineStyle(2, 0x000000, 1); g.strokeEllipse(x + dir * 8, y - 10, 26, 16);
    // Shaggy fur spikes along the arched back.
    g.fillStyle(body, 1);
    g.lineStyle(2, 0x000000, 1);
    for (let i = -2; i <= 2; i++) {
      const fx = x + i * 9 - dir * 4;
      g.fillTriangle(fx - 4, y - 12, fx, y - 22 - Math.abs(i) * -2, fx + 4, y - 12);
      g.strokeTriangle(fx - 4, y - 12, fx, y - 22 - Math.abs(i) * -2, fx + 4, y - 12);
    }
    // Red rim-light along the back — the hound's tell in the dark.
    g.lineStyle(2, 0xff2a2a, 0.85);
    g.beginPath(); g.arc(x, y, 24, Math.PI * 1.15, Math.PI * 1.85, false); g.strokePath();
    // Head + snout, low and forward.
    g.fillStyle(body, 1);
    g.fillCircle(x + dir * 24, y - 8, 12);
    g.lineStyle(2, 0x000000, 1); g.strokeCircle(x + dir * 24, y - 8, 12);
    g.fillStyle(body, 1);
    g.fillTriangle(x + dir * 30, y - 12, x + dir * 41, y - 6, x + dir * 30, y - 2);
    // Ears, laid back.
    g.fillTriangle(x + dir * 16, y - 18, x + dir * 18, y - 28, x + dir * 25, y - 17);
    // RED glowing eyes with a halo — never cyan, never the player's.
    g.fillStyle(0xff2a2a, 0.35); g.fillCircle(x + dir * 27, y - 10, 7);
    g.fillCircle(x + dir * 19, y - 10, 7);
    g.fillStyle(0xff2a2a, 1);
    g.fillCircle(x + dir * 27, y - 10, 4);
    g.fillCircle(x + dir * 19, y - 10, 4);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x + dir * 27, y - 11, 1.6);
    g.fillCircle(x + dir * 19, y - 11, 1.6);
    // Legs (bent, running) + tucked tail.
    g.lineStyle(4, body, 1);
    g.lineBetween(x - 16, y + 8, x - 16, y + 16 + run);
    g.lineBetween(x + 16, y + 8, x + 16, y + 16 - run);
    g.lineBetween(x - dir * 22, y - 2, x - dir * 32, y + 6 - run);
    g.restore();
  },
};
