// terrain.js — procedural isometric terrain baker for BLACKOUT 2031 v2.0.
//
// The old ground was a flat 90° top-down slab: plain asphalt, slab-joint
// grid lines, dashed road centrelines. This bakes the whole city block
// ONCE at boot into one offscreen 2D canvas (1280x720, added as a single
// image at depth -1, under the vector props in world.js):
//
//   * iso diamond tiles (~40° tilt, see render/iso.js) in five zones —
//     cracked dead earth, wild grass, worn asphalt roads, concrete
//     rubble verges, and a cracked-slab plaza where the roads cross;
//   * the two roads as diagonal iso bands with tyre wear, faded edges
//     and cracks — no more dashed centrelines;
//   * dead trees, leaning palisade fences and rubble piles, each with a
//     soft directional drop shadow falling south-east (light from the
//     north-west).
// No vignette: a full-frame radial gradient costs ~560 KB of PNG per
// screenshot and would break the 256 KiB dossier cap (measured 1 Des).
//
// Deterministic: tile variation keys off Iso.hash (position + run-seed
// salt), props off a dedicated bake RNG derived from st.seed. The scene
// RNG stream is never touched, so the gameplay LOGIC is identical to v1.3
// for the same seed — but the RNG STREAM itself shifted: the v2.0 rubble
// and props no longer consume the scene RNG (proven by Red Team A/B bot
// runs), so do NOT claim byte-identical streams. The same seed always
// bakes the same ground.
window.B2031 = window.B2031 || {};

B2031.Terrain = {
  KEY: 'b2031-terrain',

  // Bake the terrain for this run and show it. Safe to call again (menu
  // restart, ?shot= staging): the previous image + texture are removed
  // first, then re-baked from the same seed.
  bake: function (scene, st) {
    const C = B2031.Config;
    const Iso = B2031.Iso;
    const seed = (st.seed || 0) >>> 0;
    const salt = (seed & 0xffff) ^ 0x5f3a;
    const rng = B2031.Rng.create((seed ^ 0x9e3779b9) >>> 0);

    let cv = document.createElement('canvas');
    cv.width = C.W; cv.height = C.H;
    const ctx = cv.getContext('2d');

    this._tiles(ctx, Iso, salt);
    this._roadWear(ctx, Iso);
    this._plazaKerb(ctx, Iso);
    this._props(ctx, Iso, rng, salt);
    // NOTE: no vignette. A full-frame radial gradient costs ~560 KB of
    // PNG per screenshot (measured: flat 21 KB, flat+vignette 581 KB)
    // and would push every shot over the 256 KiB dossier cap. The
    // diorama depth comes from the tiles, roads and shadows instead.

    if (scene._terrainImg) { scene._terrainImg.destroy(); scene._terrainImg = null; }
    if (scene.textures.exists(this.KEY)) scene.textures.remove(this.KEY);
    scene.textures.addCanvas(this.KEY, cv);
    const img = scene.add.image(0, 0, this.KEY).setOrigin(0, 0).setDepth(-1);
    scene._terrainImg = img;
    return img;
  },

  // ---- the tile field -------------------------------------------------
  // v2.0-size: ONE flat colour per zone. Per-tile colour variation
  // (3 shades/zone) cost ~90 KB of PNG per screenshot for almost no
  // visible gain — the diamonds read through the zone shapes, the
  // roads, the plaza joints and the cracks/tufts, not through tile
  // shading. Flat zones keep the baked terrain shippable under the
  // 256 KiB dossier cap (measured 1 Des, harness terrain-test.html).
  _tiles: function (ctx, Iso, salt) {
    const PAL = {
      earth: '#33291f',
      // G7: grass shares earth's colour. The wild-grass read survives
      // through the tufts; the green tint was a long diagonal boundary
      // across all four corners for ~8 KB of PNG. One fewer zone colour.
      grass: '#33291f',
      road: '#22242e',
      plaza: '#3a3d47',
      // v2.0-size: rubble shares earth's colour — the verge keeps its
      // chunks (see _tileDetail 'rubble') but the colour edge against
      // earth disappears, which saves two long diagonal boundaries
      // per road in the PNG.
      rubble: '#33291f',
    };
    for (let gx = 0; gx < Iso.GRID; gx++) {
      for (let gy = 0; gy < Iso.GRID; gy++) {
        const c = Iso.project(gx + 0.5, gy + 0.5);
        if (c.x < -70 || c.x > 1350 || c.y < -50 || c.y > 770) continue;
        const zone = Iso.zone(gx, gy);
        Iso.diamondPath(ctx, gx, gy);
        ctx.fillStyle = PAL[zone];
        // G7 (1 Des): fill THREE times. One antialiased fill leaves every
        // shared diamond edge at ~75% alpha over the transparent canvas
        // — a 1px dark grid over ~40k edge pixels that costs ~40 KB of
        // PNG per screenshot for an outline the v2.0-size pass already
        // decided the diorama does not need. Three fills top the shared
        // edges up to ~98% alpha, so the grid all but vanishes (the zone
        // shapes, joints and cracks still carry the read). The outer
        // diorama rim stays a clean single-fill edge.
        ctx.fill();
        ctx.fill();
        ctx.fill();
        // v2.0-size: NO per-tile stroke — 961 stroked diamonds cost
        // ~100 KB of PNG per screenshot and push the cover over the
        // 256 KiB cap. The diamond read comes from the zone shapes,
        // joints + cracks, not from outlines.
        this._tileDetail(ctx, Iso, gx, gy, zone, salt);
      }
    }
  },

  // One tile's texture: cracks, grass tufts, pebbles, slab joints.
  // All positions key off the position hash, so the detail never flickers.
  // G7 (1 Des): densities cut ~40% across every zone. High-frequency
  // speckle is the PNG filter's enemy: each crack/tuft/pebble is a small
  // antialiased shape whose edges defeat row filtering, and under the
  // night glow the lifted texture costs double. The zones, roads, joints
  // and props still carry the diorama — the speckle was garnish.
  _tileDetail: function (ctx, Iso, gx, gy, zone, salt) {
    const c = Iso.project(gx + 0.5, gy + 0.5);
    const h1 = Iso.hash(gx, gy, salt + 11);
    const h2 = Iso.hash(gx, gy, salt + 23);
    const h3 = Iso.hash(gx, gy, salt + 37);
    if (zone === 'plaza') {
      // Slab joint across the diamond, alternating direction per tile.
      ctx.strokeStyle = 'rgba(0,0,0,0.30)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (h1 < 0.5) { const a = Iso.project(gx, gy + 0.5), b = Iso.project(gx + 1, gy + 0.5); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      else { const a = Iso.project(gx + 0.5, gy), b = Iso.project(gx + 0.5, gy + 1); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      ctx.stroke();
      if (h2 < 0.08) this._crack(ctx, c.x, c.y, h3, 12);
      return;
    }
    if (zone === 'grass') {
      if (h1 < 0.10) this._tuft(ctx, c.x, c.y, h2, h3);
      if (h2 < 0.03) this._pebbles(ctx, c.x, c.y, h3, 1);
      return;
    }
    if (zone === 'rubble') {
      if (h1 < 0.08) this._chunk(ctx, c.x, c.y, h2, h3);
      if (h2 < 0.04) this._crack(ctx, c.x, c.y, h3, 11);
      return;
    }
    if (zone === 'road') {
      if (h1 < 0.04) this._crack(ctx, c.x, c.y, h3, 14);
      if (h2 < 0.02) this._patch(ctx, c.x, c.y, h3);
      return;
    }
    // earth: cracked ground, occasional pebbles and dry tufts.
    if (h1 < 0.06) this._crack(ctx, c.x, c.y, h3, 16);
    else if (h1 < 0.18) this._tuft(ctx, c.x, c.y, h2, h3);
    if (h2 < 0.03) this._pebbles(ctx, c.x, c.y, h3, 1);
  },

  // Jagged dark crack: 3 segments, seeded by the hash values.
  _crack: function (ctx, x, y, h, len) {
    const a = h * Math.PI * 2;
    let px = x + Math.cos(a) * len * 0.4, py = y + Math.sin(a) * len * 0.4;
    ctx.strokeStyle = 'rgba(8,6,5,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let i = 0; i < 3; i++) {
      px += Math.cos(a + (h - 0.5) * 1.6 + i * 0.7) * len * 0.36;
      py += Math.sin(a + (h - 0.5) * 1.6 + i * 0.7) * len * 0.3;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  },

  // Wild grass tuft: 3 thin strokes fanning up from one root, one
  // colour. G7: was 4 strokes in 3 cycling greens — the colour cycling
  // bought nothing at night and each extra stroke is an antialiased
  // edge the PNG has to encode.
  _tuft: function (ctx, x, y, h2, h3) {
    ctx.strokeStyle = '#4a5a2a';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 3; i++) {
      const lean = -0.9 + i * 0.9 + (h2 - 0.5) * 0.5;
      const len = 7 + h3 * 7 + (i % 2) * 3;
      ctx.beginPath();
      ctx.moveTo(x, y + 2);
      ctx.lineTo(x + lean * 4, y + 2 - len);
      ctx.stroke();
    }
  },

  // Small stones / pebbles scattered on a tile.
  _pebbles: function (ctx, x, y, h, n) {
    for (let i = 0; i < n; i++) {
      const px = x + (h - 0.5) * 36 + (i - 1) * 11;
      const py = y + ((h * 7 + i * 0.31) % 1 - 0.5) * 20;
      ctx.fillStyle = i % 2 ? 'rgba(140,140,150,0.5)' : 'rgba(90,90,100,0.5)';
      ctx.fillRect(px, py, 2.4, 2.4);
    }
  },

  // One angular concrete chunk on a rubble tile. G7: the pale top
  // highlight rect is dropped — one flat shape reads the same at night.
  _chunk: function (ctx, x, y, h2, h3) {
    const s = 5 + h2 * 6;
    const a = h3 * Math.PI * 2;
    ctx.fillStyle = h2 < 0.5 ? '#454850' : '#3a3d47';
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s * 0.7);
    ctx.lineTo(x + Math.cos(a + 2.1) * s, y + Math.sin(a + 2.1) * s * 0.7);
    ctx.lineTo(x + Math.cos(a + 4.2) * s, y + Math.sin(a + 4.2) * s * 0.7);
    ctx.closePath();
    ctx.fill();
  },

  // Faded tar patch on a road tile (a repair that never held). G7: the
  // outline stroke is dropped — the flat dark shape is the patch.
  _patch: function (ctx, x, y, h) {
    ctx.fillStyle = 'rgba(10,10,14,0.35)';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 4);
    ctx.lineTo(x + 2, y - 10);
    ctx.lineTo(x + 16, y - 2);
    ctx.lineTo(x + 4, y + 8);
    ctx.lineTo(x - 12, y + 6);
    ctx.closePath();
    ctx.fill();
  },

  // ---- roads: tyre wear + faded edges, along the two iso bands -------
  _roadWear: function (ctx, Iso) {
    const lo = Iso.ROAD_LO, hi = Iso.ROAD_HI + 1;
    // Two tyre tracks per road, 0.7 tiles either side of the centreline.
    const tracks = [
      [0, lo + 0.3, Iso.GRID, lo + 0.6], [0, hi - 0.6, Iso.GRID, hi - 0.3],
      [lo + 0.3, 0, lo + 0.6, Iso.GRID], [hi - 0.6, 0, hi - 0.3, Iso.GRID],
    ];
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (const t of tracks) {
      const a = Iso.project(t[0], t[1]), b = Iso.project(t[2], t[1]);
      const c = Iso.project(t[2], t[3]), d = Iso.project(t[0], t[3]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
      ctx.closePath(); ctx.fill();
    }
    // Faded edge lines where asphalt meets the verge.
    ctx.strokeStyle = 'rgba(190,195,210,0.10)';
    ctx.lineWidth = 2;
    for (const g of [lo, hi]) {
      const a = Iso.project(0, g), b = Iso.project(Iso.GRID, g);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const c = Iso.project(g, 0), d = Iso.project(g, Iso.GRID);
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    }
  },

  // Kerb diamond around the plaza + its two slab diagonals.
  _plazaKerb: function (ctx, Iso) {
    const lo = Iso.ROAD_LO, hi = Iso.ROAD_HI + 1;
    const t = Iso.project(lo, lo), r = Iso.project(hi, lo);
    const b = Iso.project(hi, hi), l = Iso.project(lo, hi);
    ctx.strokeStyle = 'rgba(185,190,205,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y); ctx.lineTo(r.x, r.y);
    ctx.lineTo(b.x, b.y); ctx.lineTo(l.x, l.y);
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.stroke();
  },

  // ---- static props: dead trees, palisades, rubble piles --------------
  // Placement is seeded (bake RNG) but rejection-tested: never on a road
  // or the plaza, never inside the base cluster or the north building.
  _props: function (ctx, Iso, rng, salt) {
    const spots = [];
    let guard = 0;
    while (spots.length < 14 && guard++ < 200) {
      const gx = rng.int(1, Iso.GRID - 2), gy = rng.int(1, Iso.GRID - 2);
      const zone = Iso.zone(gx, gy);
      if (zone === 'road' || zone === 'plaza') continue;
      const p = Iso.project(gx + 0.5, gy + 0.5);
      if (p.x < 50 || p.x > 1230 || p.y < 60 || p.y > 680) continue;
      if (Math.hypot(p.x - 640, p.y - 380) < 150) continue;
      if (Math.hypot(p.x - 556, p.y - 478) < 110) continue;
      if (Math.hypot(p.x - 748, p.y - 296) < 110) continue;
      if (Math.hypot(p.x - 640, p.y - 470) < 90) continue;
      if (p.x > 380 && p.x < 800 && p.y > 60 && p.y < 170) continue;
      if (spots.some(function (s) { return Math.hypot(s.x - p.x, s.y - p.y) < 90; })) continue;
      spots.push(p);
    }
    for (let i = 0; i < spots.length; i++) {
      const p = spots[i];
      if (i < 5) this._tree(ctx, p.x, p.y, rng);
      else if (i < 8) this._palisade(ctx, p.x, p.y, rng);
      else this._rubblePile(ctx, p.x, p.y, rng);
    }
  },

  // Dead tree: leaning trunk + bare branches, soft SE shadow.
  _tree: function (ctx, x, y, rng) {
    B2031.Iso.canvasShadow(ctx, x, y + 2, 26, 7, 0.5);
    const lean = rng.range(-9, 9);
    const topX = x + lean, topY = y - 52;
    // Trunk shadow streak, cast south-east along the ground.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.moveTo(x - 3, y); ctx.lineTo(x + 3, y);
    ctx.lineTo(topX + 16, topY + 46); ctx.lineTo(topX + 10, topY + 46);
    ctx.closePath(); ctx.fill();
    // Trunk: tapered quad, lit west edge.
    ctx.fillStyle = '#241a12';
    ctx.beginPath();
    ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y);
    ctx.lineTo(topX + 2, topY); ctx.lineTo(topX - 2, topY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a3421';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x - 3, y - 4); ctx.lineTo(topX - 1, topY + 2); ctx.stroke();
    // Bare branches: 3 strokes from the upper trunk. G7: was 4 — the
    // fourth branch added an antialiased edge for no silhouette gain.
    ctx.strokeStyle = '#1c130c';
    ctx.lineWidth = 2;
    const dirs = [[-1, -0.7], [-0.4, -1], [0.5, -0.9], [1, -0.5]];
    for (let i = 0; i < 3; i++) {
      const bx = topX + dirs[i][0] * 4, by = topY + 14 - i * 4;
      const len = 13 + rng.range(0, 9);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + dirs[i][0] * len, by + dirs[i][1] * len);
      ctx.stroke();
    }
  },

  // Palisade fence: a run of 7 leaning planks with pointed tops, standing
  // along one iso direction, with one long soft shadow to the south-east.
  _palisade: function (ctx, x, y, rng) {
    const alongGx = rng.chance(0.5);
    const dx = alongGx ? 0.76 : -0.76, dy = 0.64;
    const n = 7, step = 10;
    // One long shadow strip for the whole run, offset south-east.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.moveTo(x + 13, y + 9);
    ctx.lineTo(x + dx * step * n + 13, y + dy * step * n + 9);
    ctx.lineTo(x + dx * step * n + 20, y + dy * step * n + 13);
    ctx.lineTo(x + 20, y + 13);
    ctx.closePath(); ctx.fill();
    const woods = ['#6a4a28', '#5a3d20'];
    for (let i = 0; i < n; i++) {
      const px = x + dx * step * i, py = y + dy * step * i;
      const lean = rng.range(-4, 4);
      const h = 30 + rng.range(0, 8);
      const w = 7;
      // G7: no per-plank outline stroke and no nail head — 7 planks x 2
      // extra shapes was pure edge entropy; the plank shapes, lit west
      // edges and cross rail carry the fence.
      ctx.fillStyle = woods[i % 2];
      ctx.beginPath();
      ctx.moveTo(px - w / 2, py);
      ctx.lineTo(px - w / 2, py - h + 5);
      ctx.lineTo(px + lean, py - h - 3); // pointed top
      ctx.lineTo(px + w / 2, py - h + 5);
      ctx.lineTo(px + w / 2, py);
      ctx.closePath(); ctx.fill();
      // Lit west edge.
      ctx.strokeStyle = 'rgba(220,190,140,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px - w / 2 + 1, py - 2); ctx.lineTo(px - w / 2 + 1, py - h + 6); ctx.stroke();
    }
    // Cross rail binding the planks.
    ctx.strokeStyle = '#4a3018';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 12); ctx.lineTo(x + dx * step * (n - 1) - 2, y + dy * step * (n - 1) - 12);
    ctx.stroke();
  },

  // Rubble pile: a cluster of grey angular slabs + soft shadow. G7:
  // two slab colours, no per-slab highlight rect.
  _rubblePile: function (ctx, x, y, rng) {
    B2031.Iso.canvasShadow(ctx, x, y + 2, 22, 6, 0.45);
    const cols = ['#3a3d47', '#2c2f38'];
    const n = 4 + rng.int(0, 2);
    for (let i = 0; i < n; i++) {
      const px = x + rng.range(-16, 16), py = y + rng.range(-6, 6);
      const s = 6 + rng.range(0, 8);
      const a = rng.range(0, Math.PI * 2);
      ctx.fillStyle = cols[i % 2];
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * s, py + Math.sin(a) * s * 0.6);
      ctx.lineTo(px + Math.cos(a + 2.1) * s, py + Math.sin(a + 2.1) * s * 0.6);
      ctx.lineTo(px + Math.cos(a + 4.2) * s, py + Math.sin(a + 4.2) * s * 0.6);
      ctx.closePath(); ctx.fill();
    }
  },
};
