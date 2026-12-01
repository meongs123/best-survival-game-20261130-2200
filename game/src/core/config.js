// config.js — the single place where balance lives (concept-plan §2.12 Q3).
// Drain rates, costs, wave sizes and timings are tuned ONLY here, so a
// playtest fix never requires hunting numbers through the systems.
window.B2031 = window.B2031 || {};

B2031.Config = {
  W: 1280, H: 720,
  PX_PER_M: 64,                 // 1 metre = 64 px (light radii are in metres)
  PLAYER_SPEED: 205,            // px per second
  PLAYER_RADIUS: 22,

  // Phase lengths in seconds. Standard: Day 90 / Dusk 15 / Night 90 / Dawn 15.
  PHASE_LEN: { day: 90, dusk: 15, night: 90, dawn: 15 },
  // Blitz is exactly 180 s: Day 45 / Dusk 10 / Night 90 / Dawn 35.
  // The run ends at t=180 with a Blitz score screen (see main.js).
  BLITZ_LEN: { day: 45, dusk: 10, night: 90, dawn: 35 },
  // Displayed clock: Day 1 starts 07:00, one full cycle = 24h of story time.
  CLOCK_START_MIN: 7 * 60,

  // ---- 6-resource drains, per second (Standard; Hardcore multiplies x1.5) ----
  DRAIN: {
    hunger: 0.22,               // ~7.5 min to empty from 100
    thirst: 0.22,               // v1.1: 0.28 -> 0.22 — Day 5 win was RNG-gated
                                // (demand 235 vs supply ~232); 0.22 gives a
                                // competent player a real margin (~185 demand).
    warmthDay: 0.05,            // barely drains in daylight
    warmthNight: 0.70,          // cold bites at night
    warmthRain: 0.35,           // extra when it rains
    sanityDark: 0.55,           // standing in total darkness
    sanityLight: 0.70,          // regen near fire / lamp / beacon
    batteryFlash: 0.12,         // flashlight at night
    batteryTurretShot: 1,       // per turret shot
    batteryBeaconNight: 0.10,   // transmitting beacon
    healthPerZeroVital: 1.2,    // per resource sitting at 0
    healthSanityZero: 0.8,      // panic self-harm
    healthRegen: 0.6,           // near fire with all vitals > 25
  },
  SOLAR_CHARGE: 2,              // battery per second, daylight
  SOLAR_SURGE_MULT: 3,          // Solar Flare Surge multiplies solar charge
  WARMTH_FIRE: 3.0,             // warmth per second standing by a lit fire
  WARMTH_SHELTER: 1.0,          // inside an upgraded shelter

  // ---- Crafting recipes: hotkeys 1-5 place buildings, 6-7 make consumables ----
  // cost: { scrap, wood, wire, cloth, cell } — keys match state.inv.
  RECIPES: [
    { key: '1', name: 'CAMPFIRE',       cost: { wood: 4, scrap: 2 },                 desc: 'Light + Warmth + Sanity, 3 m. Cook & boil here.' },
    { key: '2', name: 'SOLAR GENERATOR',cost: { scrap: 6, wire: 4 },                 desc: 'Charges Battery +2/s in daylight, x3 in a Surge.' },
    { key: '3', name: 'RADIO BEACON',   cost: { scrap: 8, wire: 6, cell: 2 },        desc: 'Hold E to transmit. Rescue +25% every dawn.' },
    { key: '4', name: 'BARRICADE',      cost: { scrap: 5, wood: 2 },                 desc: 'HP 100. Blocks looters. Repair with E + 2 Scrap.' },
    { key: '5', name: 'JUNK TURRET',    cost: { scrap: 8, wire: 4, cell: 1 },        desc: 'Auto-fires 4 m. Each shot -1 Battery. Needs >10%.' },
  ],
  CONSUMABLES: [
    { key: '6', name: 'MEDKIT', cost: { cloth: 2, cell: 1 }, desc: '+40 Health. Sterilised with a battery cell.' },
    { key: '7', name: 'TORCH',  cost: { wood: 1, cloth: 1 }, desc: 'Portable light, 60 s. No battery needed.' },
  ],
  // Craft at a fire with E (context action): cooked meat, boiled water, fuel.
  FIRE_CRAFT: {
    cookedMeat: { in: 'meat', out: 'cooked', hunger: 35, health: 5 },
    boiledWater: { in: 'dirty', out: 'boiled', thirst: 25 },
    fuelWood: 1,                 // wood added per E press to refuel a fire
  },
  EAT: { canned: 25, cooked: 35, meatRaw: 15 },   // hunger restored
  DRINK: { boiled: 25, dirty: 15 },               // thirst restored
  RAW_MEAT_PENALTY: { health: 5, sanity: 3 },     // eating raw hurts
  DIRTY_WATER_PENALTY: { health: 6 },             // drinking dirty hurts
  MEDKIT_HEAL: 40,

  // ---- Buildings ----
  BUILD: {
    campfire: { max: 3, hp: 60, lightM: 3.0, fuel: 240 },   // fuel seconds per wood (one wood ≈ one day)
    solar:    { max: 2, hp: 80, lightM: 0.6 },
    beacon:   { max: 1, hp: 120, lightM: 1.0 },
    barricade:{ max: 8, hp: 100 },
    turret:   { max: 2, hp: 90, rangeM: 4, rate: 0.8, dmg: 22, lightM: 0.8 },
    shelter:  { upgrade: [ { scrap: 6, wood: 4 }, { scrap: 10, wood: 8 } ] },
  },
  BARRICADE_REPAIR: { scrap: 2, hp: 50 },

  // ---- Enemies ----
  LOOTER: { hp: 60, speed: 55, dmg: 8, atkRate: 1.0, range: 46, dropScrap: 2 },
  HOUND:  { hp: 40, speed: 132, dmg: 10, atkRate: 0.9, range: 42, leap: true },
  PLAYER_SWING: { dmg: 30, range: 84, arc: 1.9, cooldown: 0.45 },
  // v1.3 judge mechanics: crowbar crit (real x2 hit; a crit stuns 0.6 s),
  // LOW POWER (battery <35% → turret fire rate -30%), PARANOIA (sanity
  // <50% → hallucinations start stirring; full rate still below 30%).
  SWING_CRIT: { chance: 0.10, mult: 2, stunS: 0.6 },
  LOW_POWER_BELOW: 35,
  LOW_POWER_TURRET_MULT: 0.7,
  PARANOIA_BELOW: 50,
  FLEE_HP: 0.25,                 // enemies flee below 25% HP

  // ---- Night Raid waves: [looters, hounds] per night (concept-plan §2.6) ----
  WAVES: { 1: [3, 0], 2: [4, 2], 3: [5, 3], 4: [6, 3] },
  WAVE_EXTRA_LOOTER_PER_NIGHT: 1,
  WAVE_EXTRA_HOUND_PER_2_NIGHTS: 1,

  // ---- Solar Flare Surge: once per day, 20 s ----
  SURGE: { duration: 20, turretOffline: 5, extraHounds: 2, chancePerDay: 1.0 },

  // ---- Win / lose ----
  WIN_DAY: 5,                   // rescue arrives Day 5, 06:00
  RESCUE_PER_DAWN: 25,          // % per dawn while the beacon transmits
  HARDCORE_DRAIN_MULT: 1.5,
  HARDCORE_EXTRA_ENEMY: 1,
  HARDCORE_SCORE_MULT: 2,

  // ---- Feel ----
  PICKUP_RADIUS: 40,
  INTERACT_RADIUS: 70,
  SANITY_HALLUC_BELOW: 30,      // below 30%: fake shadows + 25% SMALLER pickup radius (v1.1: was x1.25 — the wrong sign, a buff)
  FLOATER_TTL: 1.1,
  MAX_PARTICLES: 150,
};
