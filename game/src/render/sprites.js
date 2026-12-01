// sprites.js — Age of Empires II pre-rendered-3D character sprites for
// BLACKOUT 2031 (v1.2 visual restyle). One shared human figure for the
// player AND the Grid Looters, so the two read as the same species at a
// glance but never as the same person: the player wears a bright survivor
// jacket + backpack + crowbar; looters wear dull hoodies / caps / masks and
// carry a crowbar or a pipe. The Surge Hound is a hunched quadruped with
// glowing red eyes — a different shape entirely, so looter vs hound reads
// in one glance even in firelight.
// Every surface is shaded volumetrically (lit top-left, dark bottom-right,
// thin separator instead of a thick cartoon outline) and every figure
// stands on a soft elliptical contact shadow. All figures are drawn in
// local coords centred on (x, y), ~56 px tall at scale 1 (callers scale
// 1.4x, as before). No hitboxes, speeds or AI live here — pure drawing.
// `flash` turns the figure white on a hit (as before).
window.B2031 = window.B2031 || {};

B2031.Sprites = {
  // o: { x, y, scale, gender ('male'|'female'), jacket, pants, skin, hair,
  //      walk (-1..1, 0 = standing), aim (rad), weapon ('crowbar'|'pipe'|'none'),
  //      hood, hat, mask, backpack, flash }
  drawHuman: function (g, o) {
    const A = B2031.AoE;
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
    // v2.0: directional drop shadow to the south-east (light from the
    // north-west), then the soft contact shadow under the feet.
    B2031.Iso.castShadow(g, x, y + 24, 24, 6.5, 0.4);
    // Soft contact shadow (layered, darkest at the feet).
    A.contactShadow(g, x, y + 24, 24, 6.5, 0.5);
    // Legs: shaded cargo trousers — lit outer edge, dark inner seam,
    // knee crease; shoes are dark boots with a lit toe cap.
    const leg = function (lx, lift) {
      const top = y + 8 + lift, h = 16 - Math.abs(walk) * 1.5;
      A.volRectSq(g, lx, top, legW, h, pants);
      g.fillStyle(A.tone(pants, -0.4), 0.6); g.fillRect(lx + legW - 2, top + 2, 2, h - 2);
      g.lineStyle(1, A.tone(pants, -0.5), 0.5);
      g.lineBetween(lx + 1, top + h * 0.55, lx + legW - 1, top + h * 0.55); // knee crease
      // Boot: dark leather, lit toe, pale sole edge.
      const bx = lx - 1, by = top + h - 1;
      A.volRectSq(g, bx, by, legW + 2, 4.5, flash || 0x1a1512);
      g.fillStyle(A.tone(0x3a2f28, 0.3), 0.8); g.fillRect(bx + 1, by, legW, 1.6);
    };
    leg(x - legW - 3, walk * 4);
    leg(x + 3, -walk * 4);
    // Backpack (behind the torso, on the side away from the aim).
    if (o.backpack) {
      const side = Math.cos(o.aim || 0) >= 0 ? -1 : 1;
      const bx = x + side * (w / 2 + 2) - 6;
      A.volRect(g, bx, y - 12, 12, 22, 4, flash || 0x5e522f);
      // Flap + roll: lit top, dark bottom, bedroll strap.
      A.volRectSq(g, bx, y - 12, 12, 5, flash || 0x8a6a3f);
      g.fillStyle(A.tone(0x8a6a3f, 0.3), 0.7); g.fillRect(bx + 1, y - 11, 10, 2);
      g.lineStyle(1.2, 0x2b2118, 0.7); g.lineBetween(bx + 1, y + 2, bx + 11, y + 2);
      g.fillStyle(flash || 0x3a2f28, 1); g.fillCircle(bx + 6, y + 2, 1.6);
    }
    // Torso: tactical jacket — gradient body, lit shoulder cap, dark
    // under-arm shade, fold creases, zipper, collar, pocket, belt.
    A.volRect(g, x - w / 2, y - 16, w, 28, 8, jacket);
    // Shoulder caps (lit) + under-arm shade.
    g.fillStyle(A.tone(jacket, 0.45), 0.75);
    g.fillEllipse(x - w / 2 + 5, y - 13, 10, 6);
    g.fillEllipse(x + w / 2 - 5, y - 13, 10, 6);
    g.fillStyle(A.tone(jacket, -0.4), 0.5);
    g.fillEllipse(x - w / 2 + 4, y + 9, 9, 5);
    g.fillEllipse(x + w / 2 - 4, y + 9, 9, 5);
    // Fabric folds: thin dark creases + pale crests.
    g.lineStyle(1, A.tone(jacket, -0.35), 0.55);
    g.beginPath(); g.moveTo(x - w / 4, y - 12); g.lineTo(x - w / 4 - 2, y + 8); g.strokePath();
    g.beginPath(); g.moveTo(x + w / 4, y - 12); g.lineTo(x + w / 4 + 2, y + 8); g.strokePath();
    g.lineStyle(1, A.tone(jacket, 0.5), 0.5);
    g.beginPath(); g.moveTo(x - w / 4 + 2, y - 12); g.lineTo(x - w / 4, y + 8); g.strokePath();
    // Zipper + collar + chest pocket with stitching.
    g.lineStyle(1.4, A.tone(jacket, -0.55), 0.8);
    g.lineBetween(x, y - 14, x, y + 10);
    g.fillStyle(A.tone(jacket, 0.3), 1);
    g.fillRoundedRect(x - 7, y - 17, 14, 5, 2);
    A.sep(g, 0.4); g.strokeRoundedRect(x - 7, y - 17, 14, 5, 2);
    g.fillStyle(A.tone(jacket, -0.25), 0.85);
    g.fillRect(x + (female ? -10 : -12), y - 4, female ? 9 : 11, 8);
    A.sep(g, 0.4); g.strokeRect(x + (female ? -10 : -12), y - 4, female ? 9 : 11, 8);
    // Belt + buckle.
    g.fillStyle(flash || 0x1c1f2b, 1); g.fillRect(x - w / 2 + 1, y + 10, w - 2, 3);
    g.fillStyle(flash || 0xc9a227, 1); g.fillRect(x - 3, y + 10, 6, 3);
    // Reflective stripe for the player only (bright survivor tell).
    if (o.stripe) {
      g.fillStyle(0xffd166, 1);
      g.fillRect(x - w / 2, y + 4, w, 4);
      g.fillStyle(0xffffff, 0.5); g.fillRect(x - w / 2, y + 4, w, 1.2);
      g.fillStyle(jacket, 1);
    }
    // Head: shaded skin sphere — lit cheek top-left, jaw shade bottom-right.
    A.volCircle(g, x, y - 26, 11, skin);
    // Neck + collar shadow.
    g.fillStyle(A.tone(skin, -0.35), 0.8); g.fillRect(x - 4, y - 17, 8, 4);
    // Hair / hood / hat — the gender + variant tell.
    if (o.hood) {
      // Hood up: dark cowl with a lit rim, face sunk in shadow.
      g.fillStyle(flash || A.tone(o.hoodColor || 0x3a2f28, 0.25), 1);
      g.fillEllipse(x, y - 28, 26, 18);
      g.fillStyle(flash || o.hoodColor || 0x3a2f28, 1);
      g.fillEllipse(x, y - 26, 22, 15);
      g.fillStyle(A.tone(o.hoodColor || 0x3a2f28, -0.4), 0.7);
      g.fillEllipse(x + 4, y - 22, 14, 8);
      A.sep(g, 0.5); g.strokeEllipse(x, y - 28, 26, 18);
      g.fillStyle(0x1a1210, 1);
      g.fillEllipse(x, y - 25, 16, 11);
    } else if (o.hat) {
      // Cap: shaded dome + brim with a lit top edge.
      const hc = flash || o.hatColor || 0x4a3a2a;
      g.fillStyle(A.tone(hc, 0.3), 1);
      g.beginPath(); g.arc(x, y - 28, 11, Math.PI, 0, false); g.closePath(); g.fillPath();
      g.fillStyle(hc, 1);
      g.beginPath(); g.arc(x, y - 27, 10, Math.PI, 0, false); g.closePath(); g.fillPath();
      g.fillStyle(A.tone(hc, -0.35), 0.7);
      g.beginPath(); g.arc(x, y - 27, 10, Math.PI * 0.15, Math.PI * 0.85, false); g.closePath(); g.fillPath();
      A.sep(g, 0.45); g.strokePath();
      g.fillStyle(A.tone(hc, 0.25), 1); g.fillRect(x - 2, y - 32, 16, 5);
      g.fillStyle(hc, 1); g.fillRect(x - 2, y - 30.5, 16, 3.5);
      A.sep(g, 0.45); g.strokeRect(x - 2, y - 32, 16, 5);
    } else if (female) {
      // Long hair: shaded cap + falls down both sides + ponytail behind.
      g.fillStyle(A.tone(hairC, 0.3), 1);
      g.beginPath(); g.arc(x, y - 29, 11.5, Math.PI * 0.95, Math.PI * 2.05, false); g.closePath(); g.fillPath();
      g.fillStyle(hairC, 1);
      g.beginPath(); g.arc(x, y - 28, 11, Math.PI * 0.95, Math.PI * 2.05, false); g.closePath(); g.fillPath();
      A.sep(g, 0.4); g.strokePath();
      A.volRect(g, x - 13, y - 28, 5, 16, 2, hairC);
      A.volRect(g, x + 8, y - 28, 5, 16, 2, hairC);
      // Ponytail swinging behind, shaded strand.
      A.bar(g, x - 8, y - 32, x - 16 - walk * 2, y - 14, 5, hairC);
      g.fillStyle(A.tone(hairC, 0.35), 0.8);
      g.fillCircle(x - 14 - walk * 2, y - 18, 1.8);
    } else {
      // Short male hair: shaded cap with a lit crown.
      g.fillStyle(A.tone(hairC, 0.3), 1);
      g.beginPath(); g.arc(x, y - 29, 11, Math.PI, 0, false); g.closePath(); g.fillPath();
      g.fillStyle(hairC, 1);
      g.beginPath(); g.arc(x, y - 28, 10.5, Math.PI, 0, false); g.closePath(); g.fillPath();
      A.sep(g, 0.4); g.strokePath();
    }
    // Eyes (hidden under a mask) + mask band.
    if (o.mask) {
      A.volRectSq(g, x - 9, y - 28, 18, 8, flash || 0x2b2f3d);
      // Pale eyes — red is reserved for the hound, so the two never share
      // a tell in the dark.
      g.fillStyle(0xe8e0c8, 1);
      g.fillCircle(x - 4, y - 30, 1.8); g.fillCircle(x + 4, y - 30, 1.8);
      g.fillStyle(0x11131a, 1);
      g.fillCircle(x - 4, y - 30, 0.9); g.fillCircle(x + 4, y - 30, 0.9);
    } else {
      g.fillStyle(0x11131a, 1);
      g.fillCircle(x - 4, y - 27, 1.8); g.fillCircle(x + 4, y - 27, 1.8);
      // Brow shading + cheek warmth.
      g.lineStyle(1, A.tone(skin, -0.3), 0.5);
      g.lineBetween(x - 6, y - 31, x - 2, y - 31);
      g.lineBetween(x + 2, y - 31, x + 6, y - 31);
    }
    // Weapon arm toward the aim + swing arc (player) or a low carry (looter).
    if (o.weapon && o.weapon !== 'none' && o.aim !== undefined) {
      const ax = x + Math.cos(o.aim) * 22, ay = y - 4 + Math.sin(o.aim) * 22;
      const tipX = ax + Math.cos(o.aim) * 16, tipY = ay + Math.sin(o.aim) * 16;
      // Forearm: jacket sleeve reaching from the shoulder to the grip.
      A.bar(g, x + Math.cos(o.aim) * 8, y - 8 + Math.sin(o.aim) * 8, ax, ay, 9, jacket);
      g.fillStyle(skin, 1); g.fillCircle(ax, ay, 4); // gripping hand
      A.sep(g, 0.4); g.strokeCircle(ax, ay, 4);
      if (o.weapon === 'crowbar') {
        // Crowbar: brushed steel bar, lit top edge, hooked end.
        A.bar(g, ax, ay, tipX, tipY, 4.5, flash || 0x6a6f82);
        A.bar(g, tipX, tipY, tipX - Math.sin(o.aim) * 6, tipY + Math.cos(o.aim) * 6, 3.5, flash || 0x6a6f82);
        g.fillStyle(A.tone(0x9aa0ae, 0.4), 0.9);
        g.fillCircle(ax + Math.cos(o.aim) * 6, ay + Math.sin(o.aim) * 6, 1.4);
      } else {
        // Pipe: thick rust-brown bar with rust speckle, carried low.
        A.bar(g, ax, ay, tipX, tipY, 6.5, flash || 0x8a5a3a);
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
  // Fur is shaded in layers: lit spine, dark belly, rust-brown flecks.
  drawHound: function (g, o) {
    const A = B2031.AoE;
    const x = o.x, y = o.y;
    const flash = o.flash ? 0xffffff : null;
    const body = flash || 0x2a3049;
    const run = o.moving ? Math.sin((o.time || 0) * 14 + x * 0.08) * 4 : 0;
    const dir = x < 640 ? 1 : -1; // head faces the player side
    g.save();
    g.translateCanvas(x, y); g.scaleCanvas(o.scale || 1, o.scale || 1); g.translateCanvas(-x, -y);
    // v2.0: directional drop shadow to the south-east, then contact shadow.
    B2031.Iso.castShadow(g, x, y + 12, 34, 6, 0.4);
    A.contactShadow(g, x, y + 12, 34, 6, 0.5);
    // Body: low slate silhouette with a hunched, arched back — lit spine,
    // shaded belly, fur flecks.
    A.volEllipse(g, x, y, 46, 20, body);
    // Shoulder hump: the hunch that makes it a dog, not a person.
    A.volEllipse(g, x + dir * 8, y - 10, 26, 16, body);
    // Shaggy fur spikes along the arched back, two-tone.
    for (let i = -2; i <= 2; i++) {
      const fx = x + i * 9 - dir * 4;
      const fy = y - 22 - Math.abs(i) * -2;
      g.fillStyle(A.tone(body, 0.25), 1);
      g.fillTriangle(fx - 4, y - 12, fx, fy, fx + 4, y - 12);
      g.fillStyle(A.tone(body, -0.3), 0.8);
      g.fillTriangle(fx, fy, fx + 4, y - 12, fx + 1, y - 12);
    }
    // Red rim-light along the back — the hound's tell in the dark.
    g.lineStyle(2, 0xff2a2a, 0.85);
    g.beginPath(); g.arc(x, y, 24, Math.PI * 1.15, Math.PI * 1.85, false); g.strokePath();
    // Head + snout, low and forward, shaded like a muzzle.
    A.volCircle(g, x + dir * 24, y - 8, 12, body);
    g.fillStyle(A.tone(body, -0.3), 0.8);
    g.fillTriangle(x + dir * 30, y - 12, x + dir * 41, y - 6, x + dir * 30, y - 2);
    g.fillStyle(A.tone(body, 0.3), 0.8);
    g.fillTriangle(x + dir * 30, y - 12, x + dir * 38, y - 7, x + dir * 30, y - 6);
    // Ears, laid back.
    g.fillStyle(A.tone(body, 0.2), 1);
    g.fillTriangle(x + dir * 16, y - 18, x + dir * 18, y - 28, x + dir * 25, y - 17);
    A.sep(g, 0.4);
    g.strokeTriangle(x + dir * 16, y - 18, x + dir * 18, y - 28, x + dir * 25, y - 17);
    // RED glowing eyes with a halo — never cyan, never the player's.
    g.fillStyle(0xff2a2a, 0.35); g.fillCircle(x + dir * 27, y - 10, 7);
    g.fillCircle(x + dir * 19, y - 10, 7);
    g.fillStyle(0xff2a2a, 1);
    g.fillCircle(x + dir * 27, y - 10, 4);
    g.fillCircle(x + dir * 19, y - 10, 4);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(x + dir * 27, y - 11, 1.6);
    g.fillCircle(x + dir * 19, y - 11, 1.6);
    // Legs (bent, running) + tucked tail, shaded bars.
    A.bar(g, x - 16, y + 6, x - 16, y + 16 + run, 4.5, body);
    A.bar(g, x + 16, y + 6, x + 16, y + 16 - run, 4.5, body);
    A.bar(g, x - dir * 22, y - 2, x - dir * 32, y + 6 - run, 4, body);
    g.restore();
  },
};
