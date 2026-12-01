// state.js — GameState: the single source of truth for BLACKOUT 2031.
// Every system reads and writes this one object; nothing keeps a private copy
// of a resource, a count or a timer. That makes ?shot= staging, save/load and
// the post-run summary trivial: they all just read or rewrite this object.
window.B2031 = window.B2031 || {};

B2031.State = {
  // Item labels for the HUD inventory bar (order = slot order on screen).
  INV_DEFS: [
    { id: 'scrap',  label: 'SCRAP',  color: '#c8ccd4' },
    { id: 'wood',   label: 'WOOD',   color: '#b07a3f' },
    { id: 'wire',   label: 'WIRE',   color: '#2ec4b6' },
    { id: 'cloth',  label: 'CLOTH',  color: '#e8e0c8' },
    { id: 'dirty',  label: 'H2O*',   color: '#7a6a3f' },
    { id: 'canned', label: 'FOOD',   color: '#ff9f1c' },
    { id: 'meat',   label: 'MEAT',   color: '#e71d36' },
    { id: 'cell',   label: 'CELL',   color: '#7b2cbf' },
    { id: 'cooked', label: 'COOKED', color: '#ff6b35' },
    { id: 'boiled', label: 'BOILED', color: '#4cc9f0' },
  ],
  // Six resources, in HUD order, with the colour each bar uses.
  RES_DEFS: [
    { id: 'health',  label: 'HEALTH',  color: '#e71d36' },
    { id: 'hunger',  label: 'HUNGER',  color: '#ff9f1c' },
    { id: 'thirst',  label: 'THIRST',  color: '#4cc9f0' },
    { id: 'warmth',  label: 'WARMTH',  color: '#ff6b35' },
    { id: 'battery', label: 'BATTERY', color: '#2ec4b6' },
    { id: 'sanity',  label: 'SANITY',  color: '#b388ff' },
  ],

  create: function (mode, seed) {
    const C = B2031.Config;
    const saved = B2031.Save.load();
    return {
      mode: mode || 'standard',   // standard | hardcore | blitz
      seed: seed,
      time: 0,                    // total seconds since run start
      day: 1,
      phase: 'day',               // day | dusk | night | dawn
      phaseT: 0,                  // seconds inside the current phase
      clockMin: C.CLOCK_START_MIN,// story clock, minutes since 00:00
      res: { health: 100, hunger: 80, thirst: 80, warmth: 70, battery: 60, sanity: 80 },
      inv: { scrap: 2, wood: 2, wire: 0, cloth: 0, dirty: 0, canned: 0, meat: 0, cell: 0, cooked: 0, boiled: 0, medkit: 0, torch: 0 },
      stats: {
        gathered: 0, gatheredBy: {},
        repelledLooter: 0, repelledHound: 0,
        crafted: 0, craftedBy: {},
        buildingsLost: 0, nights: 0, rescue: 0,
      },
      player: { x: 640, y: 470, aim: -Math.PI / 2, swingCd: 0, swingAnim: 0, torchT: 0, moving: false, face: 1, gender: saved.gender || 'male' },
      buildings: [],              // {kind,x,y,hp,maxHp,lit,fuel,level,on,angle,...}
      loot: [],                   // {kind,x,y,bob}
      enemies: [],                // {kind,x,y,hp,maxHp,state,atkCd,zigT,tx,ty,dead}
      floaters: [],               // {x,y,txt,color,t,ttl}
      particles: [],              // {x,y,vx,vy,life,max,size,color}
      halluc: [],                 // fake shadows while Sanity < 30%
      flags: {
        surge: false, surgeT: 0, surgeDoneToday: false, turretOfflineT: 0,
        beaconActive: false, beaconHold: 0, beaconHoldNeed: 3,
        paused: false, over: false, won: false, cause: '',
        showMenu: true, showPause: false, showRecipes: false, showSummary: false,
        waveAnnounced: false, waveSpawned: 0, waveTotal: 0,
        nightCounted: false, rain: false, camShake: 0, duskWarned: false,
        blitzOver: false,        // Blitz run ended at t=180 (score only)
        craftProgress: null,      // {key, name, t, need} while a craft is running
        stagedShot: null,         // 'cover' | 'day' | 'base' | 'stats' when ?shot= is used
      },
      callout: { txt: '', sub: '', t: 0 },
      ledger: [],                 // {day, clock, txt} — newest last, HUD shows last 4
      score: 0,
      best: saved,
    };
  },

  // Score formula, shown verbatim on the summary screen (concept-plan §2.8).
  computeScore: function (st) {
    const s = st.stats;
    const repelled = s.repelledLooter + s.repelledHound;
    let score = (st.day - 1) * 100 + repelled * 15 + s.crafted * 10 + s.gathered;
    if (st.flags.beaconActive) score += 200;
    if (st.flags.won) score += 100;
    if (st.mode === 'hardcore') score *= B2031.Config.HARDCORE_SCORE_MULT;
    return score;
  },

  // Blitz score: pure, no beacon / win bonus, no rescue — the 180-second
  // run is scored on what you did, not on whether a rescue came.
  computeBlitzScore: function (st) {
    const s = st.stats;
    const repelled = s.repelledLooter + s.repelledHound;
    return (st.day - 1) * 100 + repelled * 15 + s.crafted * 10 + s.gathered;
  },

  // Add to the Event Ledger (max 30 kept, HUD shows the last 4).
  log: function (st, txt) {
    st.ledger.push({ day: st.day, clock: B2031.Clock.clockText(st), txt: txt });
    if (st.ledger.length > 30) st.ledger.shift();
  },
};
