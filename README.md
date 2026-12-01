# BLACKOUT 2031: Grid Collapse

[![BLACKOUT 2031](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/meongs123/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/meongs123/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A survival game for the [best-survival-game-20261130-2200 bounty](https://make.fun/bounty/best-survival-game-20261130-2200) on make.fun. **Your light is your life.**

## The game

Year 2031. A class-X solar flare kills the grid, the water and the internet in one night. You are the last person on one dead city block. By day you scavenge scrap, wood and wire from dead cars and vending machines and charge batteries from solar panels. By night the block goes pitch black — and everything hungry walks toward your light.

- **Day 90s → Dusk 15s → Night 90s → Dawn 15s.** Every night a raid comes: **Grid Looters** walk to the brightest light and smash barricades; **Surge Hounds** leap the walls and hunt you directly.
- **6 linked resources:** Health, Hunger, Thirst, Warmth, Battery / Grid Power, Sanity. Sanity below 30% brings hallucinations and slows your pickup. Warmth 0 freezes you. Every resource at 0 eats your Health.
- **Fast crafting, no pause:** hotkeys **1–5** build Campfire, Solar Generator, Radio Beacon, Barricade, Junk Turret. **6** medkit, **7** torch. At a fire, **E** cooks meat, boils water, adds wood.
- **Solar Flare Surge:** once a day the sky turns aurora — solar charge ×3, but turrets go offline 5s and extra hounds arrive.
- **Win:** build the Radio Beacon, transmit, and survive to **Day 5**. **Lose:** Health 0 — with a specific Cause of Death, full Post-Run Stats and instant restart (**R**).
- **Modes:** Standard, Hardcore (drain ×1.5, no pause, score ×2), Blitz 3-Minute.
- **HUD:** an emergency grid-control panel — 6 resource bars, clock, Grid Load %, threat radar, Event Ledger, inventory, craft costs. All diegetic, all live.

## Controls

| Key | Action |
|---|---|
| WASD / Arrows | Move |
| Mouse | Aim flashlight / crowbar |
| Click / Space | Crowbar swing |
| E | Interact (upgrade shelter, cook, boil, fuel fire, repair, transmit) |
| Q / F | Eat / drink |
| 1–5 | Craft building · 6 medkit · 7 torch · 8 use medkit |
| C / H | Recipe Guide & How to Play |
| Esc | Pause (not in Hardcore) · R instant restart · M menu |

## Play it

```sh
node serve.ts   # http://localhost:8080 — game/index.html, zero network requests
```

Deterministic screenshots: `?seed=1&shot=cover|day|base|stats`.

## Structure

25 hand-written source files, one job each, Phaser 4.2.1 vendored as `game/vendor/phaser.min.js`. All art is procedural vector (bold black outlines, navy/amber/cyan palette) — no downloaded assets, no audio files, no network at runtime.

```
game/src/core/      config, state, save, rng
game/src/systems/   clock, weather, survival, gathering, crafting,
                    building, combat, ai, waves
game/src/render/    world, lighting, particles
game/src/entities/  player, enemies
game/src/ui/        hud, callouts, radar, ledger, menus, summary
```

## License

MIT — see [LICENSE](LICENSE).
