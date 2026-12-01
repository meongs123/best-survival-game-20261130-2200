// aoe.js — Age of Empires II pre-rendered-3D shading toolkit for BLACKOUT 2031.
// The whole v1.2 restyle runs through this one module: every sprite, icon,
// building and prop is built from layered, directional shading instead of
// flat fills + thick cartoon outlines. Light comes from the top-left;
// surfaces grade from a lit edge (top-left) to a dark edge (bottom-right);
// a soft elliptical contact shadow grounds every figure and prop.
// Everything here is pure drawing (no gameplay state, no RNG stream):
// texture stipple is a deterministic hash of position, so frames are
// stable and screenshots stay byte-deterministic. NOTE (v1.2 restyle):
// the stipple() / stippleEllipse() texture passes are kept in the toolkit
// but NOT called by the current art — the speckle noise cost ~10 KB of
// PNG per screenshot and pushed the night cover over the 256 KiB budget;
// layered shading + grain lines carry the texture instead.
window.B2031 = window.B2031 || {};

B2031.AoE = {
  // ---- colour helpers (0xRRGGBB in, 0xRRGGBB out) ----
  // tone(c, amt): amt > 0 mixes toward white (lit), amt < 0 toward black.
  tone: function (c, amt) {
    const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
    let nr, ng, nb;
    if (amt >= 0) { nr = r + (255 - r) * amt; ng = g + (255 - g) * amt; nb = b + (255 - b) * amt; }
    else { nr = r * (1 + amt); ng = g * (1 + amt); nb = b * (1 + amt); }
    return ((nr | 0) << 16) | ((ng | 0) << 8) | (nb | 0);
  },

  // Deterministic 0..1 hash of integer coords — texture without flicker.
  hash: function (x, y, k) {
    let h = (x * 374761393 + y * 668265263 + (k || 0) * 974634211) | 0;
    h = (h ^ (h >> 13)) | 0; h = Math.imul(h, 1274126177);
    h = (h ^ (h >> 16)) >>> 0;
    return h / 4294967295;
  },

  // ---- ground contact shadow: 3 stacked soft ellipses, darkest at centre.
  // rx/ry = half-extents; a = peak alpha (0.5 default).
  contactShadow: function (g, x, y, rx, ry, a) {
    const peak = a === undefined ? 0.5 : a;
    g.fillStyle(0x000000, peak * 0.45); g.fillEllipse(x, y, rx * 2, ry * 2);
    g.fillStyle(0x000000, peak * 0.6); g.fillEllipse(x, y, rx * 1.5, ry * 1.5);
    g.fillStyle(0x000000, peak * 0.55); g.fillEllipse(x, y, rx * 0.95, ry * 0.95);
  },

  // Thin dark separator — the only "outline" in the AoE style. Never the
  // 2-3px black cartoon stroke of the old vector pass.
  sep: function (g, alpha) { g.lineStyle(1, 0x000000, alpha === undefined ? 0.4 : alpha); },

  // ---- volumetric ellipse: lit top-left, shaded bottom-right ----
  // base = mid tone. Draws base, a lighter cap offset up-left, a darker
  // crescent offset down-right, and a thin separator. w/h = full extents.
  volEllipse: function (g, x, y, w, h, base) {
    g.fillStyle(base, 1); g.fillEllipse(x, y, w, h);
    g.fillStyle(this.tone(base, 0.38), 0.75);
    g.fillEllipse(x - w * 0.13, y - h * 0.16, w * 0.62, h * 0.58);
    g.fillStyle(this.tone(base, -0.34), 0.55);
    g.fillEllipse(x + w * 0.16, y + h * 0.18, w * 0.58, h * 0.5);
    // Pale rim light along the top-left edge.
    g.lineStyle(1.5, this.tone(base, 0.6), 0.7);
    g.beginPath(); g.arc(x, y, Math.min(w, h) / 2, Math.PI * 1.05, Math.PI * 1.55, false); g.strokePath();
    this.sep(g); g.strokeEllipse(x, y, w, h);
  },

  // ---- volumetric rounded rect: flat body + lit top edge + dark base ----
  // (Deliberately NO fillGradientStyle: a 4-corner gradient on every rect
  // explodes the PNG palette and cost ~30 KB per screenshot. The highlight
  // strip + bottom shade do the volumetric work on a flat body.)
  volRect: function (g, x, y, w, h, r, base) {
    const lt = this.tone(base, 0.42), dk = this.tone(base, -0.38);
    g.fillStyle(base, 1);
    g.fillRoundedRect(x, y, w, h, r);
    g.fillStyle(lt, 0.5); g.fillRoundedRect(x + 1, y + 1, w - 2, Math.max(2, h * 0.22), Math.max(1, r - 1));
    g.fillStyle(dk, 0.45); g.fillRoundedRect(x + 1, y + h * 0.78, w - 2, h * 0.22 - 1, Math.max(1, r - 1));
    this.sep(g); g.strokeRoundedRect(x, y, w, h, r);
    g.fillStyle(base, 1); // restore plain fill style for callers
  },

  // ---- volumetric plain rect (same shading, square corners) ----
  // Flat body + highlight + shade; no gradient fill (see volRect).
  volRectSq: function (g, x, y, w, h, base) {
    const lt = this.tone(base, 0.42), dk = this.tone(base, -0.38);
    g.fillStyle(base, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(lt, 0.45); g.fillRect(x + 1, y + 1, w - 2, Math.max(2, h * 0.2));
    g.fillStyle(dk, 0.4); g.fillRect(x + 1, y + h * 0.8, w - 2, h * 0.2 - 1);
    this.sep(g); g.strokeRect(x, y, w, h);
    g.fillStyle(base, 1);
  },

  // ---- volumetric circle (sphere shading) ----
  volCircle: function (g, x, y, r, base) {
    g.fillStyle(base, 1); g.fillCircle(x, y, r);
    g.fillStyle(this.tone(base, 0.45), 0.8); g.fillCircle(x - r * 0.3, y - r * 0.34, r * 0.55);
    g.fillStyle(this.tone(base, -0.4), 0.5); g.fillCircle(x + r * 0.32, y + r * 0.34, r * 0.5);
    this.sep(g); g.strokeCircle(x, y, r);
  },

  // ---- texture stipple: deterministic speckles inside a rect ----
  // colour = speckle colour, alpha per dot, step = grid spacing, seed = salt.
  stipple: function (g, x, y, w, h, color, alpha, step, seed) {
    const st = step || 5;
    for (let sx = x; sx < x + w; sx += st) {
      for (let sy = y; sy < y + h; sy += st) {
        const v = this.hash(sx | 0, sy | 0, seed || 0);
        if (v < 0.42) { g.fillStyle(color, alpha * (0.5 + v)); g.fillRect(sx, sy, 1.6, 1.6); }
      }
    }
  },

  // ---- speckle dots inside an ellipse (rust, grain, fur) ----
  stippleEllipse: function (g, x, y, w, h, color, alpha, step, seed) {
    const st = step || 5;
    for (let sx = x - w / 2; sx < x + w / 2; sx += st) {
      for (let sy = y - h / 2; sy < y + h / 2; sy += st) {
        const dx = (sx - x) / (w / 2), dy = (sy - y) / (h / 2);
        if (dx * dx + dy * dy > 0.85) continue;
        const v = this.hash(sx | 0, sy | 0, seed || 0);
        if (v < 0.4) { g.fillStyle(color, alpha * (0.5 + v)); g.fillRect(sx, sy, 1.6, 1.6); }
      }
    }
  },

  // ---- 3D-tilted box: top face (lit), front face (mid), right face (dark).
  // x,y = top-left of the front face; d = depth offset up-right.
  isoBox: function (g, x, y, w, h, d, base) {
    const top = this.tone(base, 0.45), side = this.tone(base, -0.42);
    // Right face (darkest).
    g.fillStyle(side, 1);
    g.fillTriangle(x + w, y, x + w + d, y - d, x + w + d, y + h - d);
    g.fillTriangle(x + w, y, x + w + d, y + h - d, x + w, y + h);
    // Front face (mid, flat + lit top band + dark base — no gradient fill).
    g.fillStyle(base, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(this.tone(base, 0.3), 0.6); g.fillRect(x, y, w, Math.max(2, h * 0.18));
    g.fillStyle(this.tone(base, -0.35), 0.5); g.fillRect(x, y + h * 0.82, w, h * 0.18);
    // Top face (lit).
    g.fillStyle(top, 1);
    g.fillTriangle(x, y, x + d, y - d, x + w + d, y - d);
    g.fillTriangle(x, y, x + w + d, y - d, x + w, y);
    // Thin separators only.
    this.sep(g, 0.5);
    g.strokeRect(x, y, w, h);
    g.lineBetween(x, y, x + d, y - d);
    g.lineBetween(x + w, y, x + w + d, y - d);
    g.lineBetween(x + d, y - d, x + w + d, y - d);
    g.fillStyle(base, 1);
  },

  // ---- shaded bar (metal pipe / log / crowbar): light top edge, dark bottom.
  bar: function (g, x1, y1, x2, y2, width, base) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len * width / 2, ny = dx / len * width / 2;
    g.fillStyle(this.tone(base, -0.35), 1);
    g.fillTriangle(x1 + nx, y1 + ny, x2 + nx, y2 + ny, x2 - nx, y2 - ny);
    g.fillTriangle(x1 + nx, y1 + ny, x2 - nx, y2 - ny, x1 - nx, y1 - ny);
    g.fillStyle(this.tone(base, 0.35), 1);
    g.fillTriangle(x1 - nx * 0.4, y1 - ny * 0.4, x2 - nx * 0.4, y2 - ny * 0.4, x2 - nx, y2 - ny);
    g.fillTriangle(x1 - nx * 0.4, y1 - ny * 0.4, x2 - nx, y2 - ny, x1 - nx, y1 - ny);
    g.fillStyle(this.tone(base, 0.12), 1);
    g.fillTriangle(x1 - nx * 0.4, y1 - ny * 0.4, x2 - nx * 0.4, y2 - ny * 0.4, x2 + nx * 0.3, y2 + ny * 0.3);
    g.fillTriangle(x1 - nx * 0.4, y1 - ny * 0.4, x2 + nx * 0.3, y2 + ny * 0.3, x1 + nx * 0.3, y1 + ny * 0.3);
  },
};
