// lighting.js — atmospheric night lighting + weather fog, BLACKOUT 2031 v2.0.
//
// v1.3 was almost pitch black at night (darkness 0.84 over near-black
// 0x05070f): figures outside a fire pool were unreadable. v2.0 replaces
// that dead black with a dusk/night blue-violet fog palette and LAYERED
// warm radial light: every campfire gets a wide faint halo plus a
// bright core, so light falls off softly into the fog instead of cutting
// off at a hard edge. Two slow-drifting fog bands (pale lavender,
// depth 22) hang over the block at night.
//
// Implementation note (verified 1 Des, headless Chromium): Phaser 4.2.1's
// RenderTexture renders NOTHING under this WebGL stack — fill(), draw()
// and erase() all leave the canvas untouched. So lighting is built from
// primitives that do render: a fullscreen dark Graphics rect (depth 20)
// plus additive radial-glow images (depth 21) cut from one offscreen
// 2D-canvas texture. Outside the pools the block is foggy violet, never
// dead black; inside them the world burns amber. HUD (depth 30) stays
// above it all.
window.B2031 = window.B2031 || {};

B2031.Lighting = {
  MAX_GLOWS: 32,
  MAX_FOG: 2,

  // One white radial-gradient texture; every light is a tinted copy of
  // it. Fog is a SECOND texture: a VERTICAL linear gradient (transparent
  // -> white -> transparent), stretched into wide horizontal bands. A
  // radial fog disc costs ~100 KB of PNG per screenshot (a varying
  // multiplier over textured ground defeats PNG filtering); a linear
  // band varies along one axis only and compresses almost for free —
  // same ground-fog look, shippable under the 256 KiB cap.
  create: function (scene) {
    if (!scene.textures.exists('b2031-glow')) {
      const cv = document.createElement('canvas');
      cv.width = 256; cv.height = 256;
      const ctx = cv.getContext('2d');
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      // G7: steeper falloff (0.4 at 0.35, was 0.5 at 0.45). A softer
      // texture measured +4 KB — it holds mid-tones over a wider area
      // and lifts more terrain into high-entropy values. Steeper keeps
      // the pool tight around the light and falls off fast.
      g.addColorStop(0.35, 'rgba(255,255,255,0.4)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      scene.textures.addCanvas('b2031-glow', cv);
    }
    if (!scene.textures.exists('b2031-fogband')) {
      const fv = document.createElement('canvas');
      fv.width = 256; fv.height = 256;
      const fctx = fv.getContext('2d');
      const fg = fctx.createLinearGradient(0, 0, 0, 256);
      fg.addColorStop(0, 'rgba(255,255,255,0)');
      fg.addColorStop(0.35, 'rgba(255,255,255,0.8)');
      fg.addColorStop(0.65, 'rgba(255,255,255,0.8)');
      fg.addColorStop(1, 'rgba(255,255,255,0)');
      fctx.fillStyle = fg;
      fctx.fillRect(0, 0, 256, 256);
      scene.textures.addCanvas('b2031-fogband', fv);
    }
    const glows = [];
    for (let i = 0; i < this.MAX_GLOWS; i++) {
      const img = scene.add.image(-100, -100, 'b2031-glow');
      img.setDepth(21).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
      glows.push(img);
    }
    const fogs = [];
    for (let i = 0; i < this.MAX_FOG; i++) {
      const img = scene.add.image(-100, -100, 'b2031-fogband');
      img.setDepth(22).setTint(B2031.Iso.LIGHT.fogTint).setVisible(false);
      fogs.push(img);
    }
    return { darkG: scene.add.graphics().setDepth(20), glows: glows, fogs: fogs };
  },

  // How dark the overlay is per phase (0 = full daylight, 1 = pitch black).
  // v2.0: night drops 0.84 -> 0.62 — foggy violet, figures still read.
  // G7 NOTE (1 Des): dusk was tried at 0.43 and REVERTED — the deeper
  // dusk purple measurably COST +~10 KB on the base shot (more saturated
  // purple mixed into the terrain = more distinct mid-tone colours).
  darkness: function (st) {
    const surge = st.flags.surge;
    switch (st.phase) {
      case 'day': return surge ? 0.20 : 0.08;
      case 'dusk': return 0.40;
      case 'night': return surge ? 0.56 : 0.62;
      case 'dawn': return 0.30;
      default: return 0.5;
    }
  },

  // The dark overlay is no longer black: each phase gets its own
  // blue-violet dusk colour, so "dark" reads as fog, not as void.
  darkColor: function (st) {
    const L = B2031.Iso.LIGHT;
    if (st.flags.surge) return L.darkSurge;
    switch (st.phase) {
      case 'day': return L.darkDay;
      case 'dusk': return L.darkDusk;
      case 'night': return L.darkNight;
      case 'dawn': return L.darkDawn;
      default: return L.darkNight;
    }
  },

  // Redraw the lighting every frame: dark rect, then one glow per light.
  render: function (scene, st, time) {
    const C = B2031.Config;
    const L = scene.lighting;
    let dark = this.darkness(st);
    // Low battery makes the lights flicker before the callout does.
    if (st.res.battery < 15 && B2031.Clock.isNight(st)) {
      dark += 0.06 * Math.sin(time * 17);
    }
    dark = Math.max(0, Math.min(0.85, dark));
    L.darkG.clear();
    L.darkG.fillStyle(this.darkColor(st), dark);
    L.darkG.fillRect(0, 0, C.W, C.H);

    // Collect this frame's lights: [x, y, radiusPx, tint, alpha].
    // Layered where it matters: campfires push a wide faint halo AND a
    // bright core, so the falloff is soft. G7+K2 (1 Des): the halo is
    // kept TIGHT (x1.2, not x1.5) and faint (0.20, not 0.30). The old
    // x1.5 halos stacked into one white-hot blob over the whole base
    // (centre luminance 86.7, turret point 231 — the turret body and
    // barrel were invisible in the cover, only the cone/tracer/-22
    // proved the turret existed). A tighter halo still reads as fire
    // light, leaves the turret body readable, and shrinks the glow area
    // that lifts terrain texture into high-entropy mid-tones (every
    // glow disc over textured ground costs PNG bytes). Beacon / turret /
    // torch get ONE disc each (a second halo disc per light is pure PNG
    // cost for no visible gain). Alphas stay low: ADD glows saturate to
    // white where they overlap, so a campfire next to the shelter must
    // not white out the player.
    const lights = [];
    const night = B2031.Clock.isNight(st) || st.phase === 'dusk';
    const dayDim = night ? 1 : 0.45; // fires glow softer in daylight
    function halo(x, y, r, tint, a) { lights.push([x, y, r * 1.15, tint, a * 0.19]); lights.push([x, y, r, tint, a]); }
    for (const b of st.buildings) {
      if (b.kind === 'campfire' && b.lit) {
        const r = C.BUILD.campfire.lightM * C.PX_PER_M * 0.44 * (1 + 0.07 * Math.sin(time * 9 + b.x * 0.13));
        halo(b.x, b.y, r, B2031.Iso.LIGHT.warmCore, 0.36 * dayDim);
      }
      if (b.kind === 'shelter' && b.level >= 2) lights.push([b.x, b.y, 80, 0xffd166, 0.25 * dayDim]);
      if (b.kind === 'shelter' && b.level >= 3) lights.push([b.x, b.y, 120, 0xffd166, 0.28 * dayDim]);
      if (b.kind === 'solar') lights.push([b.x, b.y, 50, 0x2ec4b6, 0.28 * dayDim]);
      if (b.kind === 'beacon') lights.push([b.x, b.y, 76, 0x2ec4b6, 0.34 * dayDim]);
      // K2: the turret's own glow was the single biggest washout at its
      // body (gradient 1.0 at the disc centre x alpha 0.42). 0.10 leaves
      // a warm pool around the machine without white-ing out its body.
      if (b.kind === 'turret') lights.push([b.x, b.y, 48, 0xffd166, 0.10 * dayDim]);
    }
    const p = st.player;
    if (night) lights.push([p.x, p.y, 48, 0xffffff, 0.20]);
    if (night || p.torchT > 0) {
      const flick = st.flags.surge ? (Math.sin(time * 23) > 0.2 ? 1 : 0.35) : 1;
      const reach = 4 * C.PX_PER_M * flick;
      for (let i = 1; i <= 3; i++) {
        const d = (reach * i) / 3;
        const r = 26 + i * 18;
        lights.push([p.x + Math.cos(p.aim) * d, p.y + Math.sin(p.aim) * d, r, 0xfff2cc, 0.18]);
      }
    }
    if (p.torchT > 0) lights.push([p.x, p.y, 116, 0xff9f1c, 0.42]);

    for (let i = 0; i < L.glows.length; i++) {
      const img = L.glows[i];
      const l = lights[i];
      if (!l) { img.setVisible(false); continue; }
      img.setVisible(true);
      img.setPosition(l[0], l[1]);
      img.setScale((l[2] * 2) / 256);
      img.setTint(l[3]);
      img.setAlpha(l[4]);
    }
    this._fog(scene, st, time);
    this._skyTint(scene.skyG, st, time);
  },

  // Two fog bands drifting slowly across the block: full-width strips
  // of the linear-gradient fog texture, one low, one high. Positions
  // are pure functions of time (no RNG, no state), so frozen ?shot=
  // frames are stable and every run with the same seed shows the same fog.
  _fog: function (scene, st, time) {
    const L = scene.lighting;
    let base = 0.03;
    if (st.phase === 'dusk') base = 0.07;
    else if (st.phase === 'night') base = 0.08; // G7: was 0.10
    else if (st.phase === 'dawn') base = 0.06;
    if (st.flags.rain) base += 0.04;
    for (let i = 0; i < L.fogs.length; i++) {
      const img = L.fogs[i];
      const fy = (i === 0 ? 210 : 500) + 36 * Math.sin(time * 0.06 + i * 1.9);
      img.setVisible(true);
      img.setPosition(640, fy);
      img.setScale(1280 / 256, (150 + i * 40) / 256);
      img.setAlpha(base * (0.8 + 0.2 * Math.sin(time * 0.11 + i * 2.4)));
    }
  },

  // Sky tint, drawn ABOVE the darkness so the aurora reads at night.
  _skyTint: function (g, st, time) {
    const C = B2031.Config;
    if (st.phase === 'day') {
      // Daylight wash: lifts the dead asphalt so day reads as DAY.
      g.fillStyle(0xbfd0ff, 0.16);
      g.fillRect(0, 0, C.W, C.H);
    }
    const aur = B2031.Weather.aurora(st);
    if (aur > 0) {
      g.fillStyle(0x7b2cbf, 0.20 * aur);
      g.fillRect(0, 0, C.W, 150 + 40 * Math.sin(time * 0.4));
      g.fillStyle(0x2ec4b6, 0.16 * aur);
      g.fillRect(0, 60, C.W, 120 + 30 * Math.sin(time * 0.3 + 2));
    }
    if (st.phase === 'dusk') {
      g.fillStyle(0xff6b35, 0.10);
      g.fillRect(0, 0, C.W, C.H);
    }
    if (st.phase === 'dawn') {
      g.fillStyle(0xffd166, 0.08);
      g.fillRect(0, 0, C.W, C.H);
    }
    if (st.phase === 'night') {
      // Violet horizon haze + a faint all-over lift: the night is fog,
      // not a black curtain. The orange remnant at the top edge is the
      // dusk that never quite left the sky.
      g.fillStyle(0x2a1e55, 0.07);
      g.fillRect(0, 0, C.W, C.H);
      g.fillStyle(0x3b2a6b, 0.12);
      g.fillRect(0, 0, C.W, 110);
      g.fillStyle(0xff6b35, 0.05);
      g.fillRect(0, 0, C.W, 26);
    }
  },
};
