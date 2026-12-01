// survival.js — drain and regen of the 6 linked resources (§2.3).
// Health is a consequence, never a cause: every other resource at 0 eats it.
// Fire is the hub — Warmth, Sanity and Health regen all meet at a lit fire.
window.B2031 = window.B2031 || {};

B2031.Survival = {
  _clamp: function (v) { return Math.max(0, Math.min(100, v)); },

  // Is the player within radius px of any lit campfire / shelter lamp?
  nearFire: function (st, radius) {
    const p = st.player;
    for (const b of st.buildings) {
      if (b.kind === 'campfire' && b.lit) {
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < radius) return b;
      }
    }
    return null;
  },
  // Nearest campfire whatever its state — lit or cold. v1.1: a fire that
  // burns out must be RELIGHTABLE (nearFire only returns lit fires, so a
  // dead fire was unreachable forever and a run could freeze to death
  // with wood in the pack — seed 11, v1.1 balance run).
  nearCampfire: function (st, radius) {
    const p = st.player;
    let best = null, bd = radius;
    for (const b of st.buildings) {
      if (b.kind !== 'campfire') continue;
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  },
  nearLight: function (st, radius) {
    const p = st.player;
    if (this.nearFire(st, radius)) return true;
    for (const b of st.buildings) {
      if ((b.kind === 'shelter' && b.level >= 2) || b.kind === 'beacon') {
        if (Math.hypot(b.x - p.x, b.y - p.y) < radius) return true;
      }
    }
    return false;
  },
  insideShelter: function (st) {
    const b = B2031.Building.shelter(st);
    if (!b || b.level < 2) return false;
    return Math.hypot(b.x - st.player.x, b.y - st.player.y) < 110;
  },

  update: function (st, dt) {
    const C = B2031.Config;
    const D = C.DRAIN;
    const mult = st.mode === 'hardcore' ? C.HARDCORE_DRAIN_MULT : 1;
    const r = st.res;
    const night = B2031.Clock.isNight(st);
    const fire = this.nearFire(st, 3 * C.PX_PER_M);
    const lit = fire || this.nearLight(st, 2.5 * C.PX_PER_M);
    const inShelter = this.insideShelter(st);
    const surge = st.flags.surge;

    // Hunger / thirst always tick down; faster while sprinting is skipped in v1.
    r.hunger -= D.hunger * mult * dt;
    r.thirst -= D.thirst * mult * dt;

    // Warmth: night cold, fire and shelter push back.
    let warmthRate = night ? -D.warmthNight : -D.warmthDay;
    if (st.flags.rain) warmthRate -= D.warmthRain;
    if (fire) warmthRate += C.WARMTH_FIRE;
    if (inShelter) warmthRate += C.WARMTH_SHELTER;
    r.warmth += warmthRate * mult * dt;

    // Battery: solar charges by day (x3 in a Surge), flashlight + beacon drain.
    let battRate = 0;
    const solarCount = st.buildings.filter(function (b) { return b.kind === 'solar'; }).length;
    if (!night && solarCount > 0) {
      battRate += solarCount * C.SOLAR_CHARGE * (surge ? C.SOLAR_SURGE_MULT : 1);
    }
    if (night) battRate -= D.batteryFlash;
    if (st.player.torchT > 0) battRate += 0; // torch is battery-free by design
    if (st.flags.beaconActive) battRate -= D.batteryBeaconNight;
    r.battery += battRate * dt;

    // Sanity: darkness lies to you; light and the beacon's human voice heal.
    if (lit || (night === false && st.phase === 'day')) r.sanity += D.sanityLight * dt;
    else r.sanity -= D.sanityDark * mult * dt;
    if (st.flags.beaconActive && this.nearLight(st, 4 * C.PX_PER_M)) r.sanity += 0.5 * dt;

    // Health: every zeroed vital eats it; fire + full vitals slowly restore it.
    let healthRate = 0;
    if (r.hunger <= 0) healthRate -= D.healthPerZeroVital;
    if (r.thirst <= 0) healthRate -= D.healthPerZeroVital;
    if (r.warmth <= 0) healthRate -= D.healthPerZeroVital;
    if (r.sanity <= 0) healthRate -= D.healthSanityZero;
    if (healthRate === 0 && fire && r.hunger > 25 && r.thirst > 25 && r.warmth > 25) {
      healthRate += D.healthRegen;
    }
    r.health += healthRate * dt;

    for (const k of ['health', 'hunger', 'thirst', 'warmth', 'battery', 'sanity']) {
      r[k] = this._clamp(r[k]);
    }

    // Torch burns down; campfire fuel burns down.
    if (st.player.torchT > 0) st.player.torchT -= dt;
    for (const b of st.buildings) {
      if (b.kind === 'campfire' && b.lit) {
        b.fuel -= dt;
        if (b.fuel <= 0) {
          b.lit = false;
          B2031.Callouts.show(st, 'CAMPFIRE DIED — ADD WOOD (E)', 'A fire with no fuel is just a pile of sticks.');
          B2031.State.log(st, 'Campfire died — out of wood');
        }
      }
    }

    // Sanity hallucinations: fake shadows at the edge of the light (§2.3).
    // v1.1: spawn ~3x as often, up to 4 at once, closer (210 px), longer
    // (3.5 s), and they drift toward the player — so a low-sanity player
    // actually SEES them instead of an empty screen 13 of 30 seconds.
    // v1.3: the rate comes from StatusEffects — shadows start stirring
    // below 50% sanity (PARANOIA pill), full rate below 30%.
    const hallucRate = B2031.StatusEffects ? B2031.StatusEffects.hallucRate(st) : 0;
    if (hallucRate > 0 && night) {
      if (st.halluc.length < 4 && Math.random() < dt * hallucRate) {
        const a = Math.random() * Math.PI * 2;
        st.halluc.push({ x: st.player.x + Math.cos(a) * 210, y: st.player.y + Math.sin(a) * 210, t: 0, ttl: 3.5 });
      }
    }
    for (let i = st.halluc.length - 1; i >= 0; i--) {
      const h = st.halluc[i];
      h.t += dt;
      // Drift toward the player: the shadow wants in.
      const dx = st.player.x - h.x, dy = st.player.y - h.y, d = Math.hypot(dx, dy) || 1;
      h.x += (dx / d) * 18 * dt; h.y += (dy / d) * 18 * dt;
      if (h.t > h.ttl) st.halluc.splice(i, 1);
    }

    // Death: the cause is specific, never a generic "Game Over" (§2.8).
    if (r.health <= 0 && !st.flags.over) {
      let cause = 'Killed by Grid Looter';
      if (r.warmth <= 0) cause = 'Froze — Warmth 0%';
      else if (r.hunger <= 0) cause = 'Starved — Hunger 0%';
      else if (r.thirst <= 0) cause = 'Dehydrated — Thirst 0%';
      else if (r.sanity <= 0) cause = 'Lost your mind — Sanity 0%';
      B2031.Survival.die(st, cause);
    }
    // One-shot low-resource warnings (callouts fire once per crossing).
    this._warn(st, 'hunger', 25, 'HUNGER CRITICAL — FIND FOOD (Q TO EAT)');
    this._warn(st, 'thirst', 25, 'THIRST CRITICAL — DRINK (F) OR BOIL WATER');
    this._warn(st, 'warmth', 25, 'WARMTH CRITICAL — FIND FIRE OR FREEZE');
    this._warn(st, 'battery', 12, 'GRID POWER CRITICAL — BATTERY 12%');
    this._warn(st, 'sanity', 30, 'SANITY CRITICAL — THE DARK IS LYING TO YOU');
  },

  _warned: {},
  _warn: function (st, key, below, txt) {
    const id = key + ':' + st.day;
    if (st.res[key] < below && !this._warned[id]) {
      this._warned[id] = true;
      B2031.Callouts.show(st, txt, '');
    } else if (st.res[key] > below + 15) {
      delete this._warned[id];
    }
  },

  die: function (st, cause) {
    st.flags.over = true;
    st.flags.cause = cause;
    st.flags.won = false;
    st.score = B2031.State.computeScore(st);
    B2031.State.log(st, 'Died — ' + cause);
  },

  win: function (st) {
    st.flags.over = true;
    st.flags.won = true;
    st.flags.cause = st.flags.beaconActive ? 'RESCUED — DAY 5' : 'SURVIVED — DAY 5 · NO SIGNAL';
    st.score = B2031.State.computeScore(st);
    B2031.State.log(st, 'Rescue arrived — ' + st.flags.cause);
  },

  // Eat (Q) / drink (F). Cooked > canned > raw meat; boiled > dirty water.
  eat: function (st) {
    const inv = st.inv;
    if (inv.cooked > 0) { inv.cooked--; st.res.hunger = this._clamp(st.res.hunger + B2031.Config.EAT.cooked); st.res.health = this._clamp(st.res.health + B2031.Config.FIRE_CRAFT.cookedMeat.health); this._float(st, 'ATE COOKED MEAT +35', '#ff6b35'); }
    else if (inv.canned > 0) { inv.canned--; st.res.hunger = this._clamp(st.res.hunger + B2031.Config.EAT.canned); this._float(st, 'ATE CANNED FOOD +25', '#ff9f1c'); }
    else if (inv.meat > 0) {
      inv.meat--; st.res.hunger = this._clamp(st.res.hunger + B2031.Config.EAT.meatRaw);
      st.res.health = this._clamp(st.res.health - B2031.Config.RAW_MEAT_PENALTY.health);
      st.res.sanity = this._clamp(st.res.sanity - B2031.Config.RAW_MEAT_PENALTY.sanity);
      this._float(st, 'ATE RAW MEAT +15 · -5 HEALTH', '#e71d36');
    } else this._float(st, 'NO FOOD — SCAVENGE (Q)', '#e71d36');
  },
  drink: function (st) {
    const inv = st.inv;
    if (inv.boiled > 0) { inv.boiled--; st.res.thirst = this._clamp(st.res.thirst + B2031.Config.DRINK.boiled); this._float(st, 'DRANK BOILED WATER +25', '#4cc9f0'); }
    else if (inv.dirty > 0) {
      inv.dirty--; st.res.thirst = this._clamp(st.res.thirst + B2031.Config.DRINK.dirty);
      st.res.health = this._clamp(st.res.health - B2031.Config.DIRTY_WATER_PENALTY.health);
      this._float(st, 'DRANK DIRTY WATER +15 · -6 HEALTH', '#e71d36');
    } else this._float(st, 'NO WATER — BOIL AT A FIRE (E)', '#e71d36');
  },
  useMedkit: function (st) {
    if (st.inv.medkit <= 0) { this._float(st, 'NO MEDKIT — CRAFT WITH 6', '#e71d36'); return; }
    if (st.res.health >= 100) { this._float(st, 'HEALTH ALREADY FULL', '#2ec4b6'); return; }
    st.inv.medkit--;
    st.res.health = this._clamp(st.res.health + B2031.Config.MEDKIT_HEAL);
    this._float(st, 'MEDKIT +40 HEALTH', '#2ec4b6');
  },
  _float: function (st, txt, color) {
    st.floaters.push({ x: st.player.x, y: st.player.y - 56, txt: txt, color: color, t: 0, ttl: 1.4 });
  },
};
