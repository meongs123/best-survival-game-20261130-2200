// lighting.js — dynamic lighting, the game's visual core (§2.9).
//
// Implementation note (verified 1 Des, headless Chromium): Phaser 4.2.1's
// RenderTexture renders NOTHING under this WebGL stack — fill(), draw()
// and erase() all leave the canvas untouched. So lighting is built from
// primitives that do render: a fullscreen dark Graphics rect (depth 20)
// plus additive radial-glow images (depth 21) cut from one offscreen
// 2D-canvas texture. Outside the pools the block is almost pitch black;
// inside them the world burns amber. HUD (depth 30) stays above it all.
window.B2031 = window.B2031 || {};

B2031.Lighting = {
  MAX_GLOWS: 24,

  // One white radial-gradient texture; every light is a tinted copy of it.
  create: function (scene) {
    if (!scene.textures.exists('b2031-glow')) {
      const cv = document.createElement('canvas');
      cv.width = 256; cv.height = 256;
      const ctx = cv.getContext('2d');
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.5)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      scene.textures.addCanvas('b2031-glow', cv);
    }
    const glows = [];
    for (let i = 0; i < this.MAX_GLOWS; i++) {
      const img = scene.add.image(-100, -100, 'b2031-glow');
      img.setDepth(21).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
      glows.push(img);
    }
    return { darkG: scene.add.graphics().setDepth(20), glows: glows };
  },

  // How dark the overlay is per phase (0 = full daylight, 1 = pitch black).
  darkness: function (st) {
    const surge = st.flags.surge;
    switch (st.phase) {
      case 'day': return surge ? 0.22 : 0.10;
      case 'dusk': return 0.45;
      case 'night': return surge ? 0.80 : 0.84; // v1.1: 0.88 -> 0.84, figures must read at contact-sheet size
      case 'dawn': return 0.35;
      default: return 0.5;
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
    dark = Math.max(0, Math.min(0.92, dark));
    L.darkG.clear();
    L.darkG.fillStyle(0x05070f, dark);
    L.darkG.fillRect(0, 0, C.W, C.H);

    // Collect this frame's lights: [x, y, radiusPx, tint, alpha].
    // Alphas stay low: ADD glows saturate to white where they overlap, so
    // a campfire next to the shelter must not white out the player.
    const lights = [];
    const night = B2031.Clock.isNight(st) || st.phase === 'dusk';
    const dayDim = night ? 1 : 0.45; // fires glow softer in daylight
    for (const b of st.buildings) {
      if (b.kind === 'campfire' && b.lit) {
        const r = C.BUILD.campfire.lightM * C.PX_PER_M * 0.7 * (1 + 0.07 * Math.sin(time * 9 + b.x * 0.13));
        lights.push([b.x, b.y, r, 0xff9f1c, 0.45 * dayDim]);
      }
      if (b.kind === 'shelter' && b.level >= 2) lights.push([b.x, b.y, 110, 0xffd166, 0.35 * dayDim]);
      if (b.kind === 'shelter' && b.level >= 3) lights.push([b.x, b.y, 150, 0xffd166, 0.4 * dayDim]);
      if (b.kind === 'solar') lights.push([b.x, b.y, 42, 0x2ec4b6, 0.4 * dayDim]);
      if (b.kind === 'beacon') lights.push([b.x, b.y, 70, 0x2ec4b6, 0.4 * dayDim]);
      if (b.kind === 'turret') lights.push([b.x, b.y, 56, 0xffd166, 0.4 * dayDim]);
    }
    const p = st.player;
    if (night) lights.push([p.x, p.y, 52, 0xffffff, 0.25]);
    if (night || p.torchT > 0) {
      const flick = st.flags.surge ? (Math.sin(time * 23) > 0.2 ? 1 : 0.35) : 1;
      const reach = 4 * C.PX_PER_M * flick;
      for (let i = 1; i <= 3; i++) {
        const d = (reach * i) / 3;
        const r = 34 + i * 26;
        lights.push([p.x + Math.cos(p.aim) * d, p.y + Math.sin(p.aim) * d, r, 0xfff2cc, 0.38]);
      }
    }
    if (p.torchT > 0) lights.push([p.x, p.y, 110, 0xff9f1c, 0.5]);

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
    this._skyTint(scene.skyG, st, time);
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
  },
};
