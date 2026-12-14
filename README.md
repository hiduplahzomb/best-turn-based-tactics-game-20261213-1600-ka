# TIDEBRASS

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/hiduplahzomb/best-turn-based-tactics-game-20261213-1600-ka/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/hiduplahzomb/best-turn-based-tactics-game-20261213-1600-ka/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Turn-based tactics in a flooded brass port. The Lighthouse Watch — six heroes
with lanterns, harpoons and tide-magic — holds the beacons against rust
raiders, ash cultists and the drowned dead, across dawn docks, a flooded
market, an ember foundry, ashen steps and a midnight citadel.

## Content

- **6 hero classes**, each with its own silhouette and role: Beacon Warden
  (melee tank), Harpooner (ranged striker), Brasswright (shields and shells),
  Tidecaller (area-control mage), Shade Runner (dash and backstab), Wave
  Cleric (healer and morale anchor).
- **12 named abilities** with action-point costs and cooldowns: Lantern Slam,
  Bulwark Oath, Piercing Harpoon, Snare Net, Aegis Rivets, Ember Mortar,
  Maelstrom, Riptide Surge, Slipstream Dash, Mark for the Deep, Mend the
  Drowned, Sanctuary Bell — plus basic attacks and overwatch.
- **8 enemy kinds + 1 boss**: Rust Husk, Ash Skitter, Cinder Brute, Salt
  Revenant, Chain Wraith, Ember Cultist, Drowned Marksman, Hullbreaker, and
  the finale boss **VESPER, THE RUST SAINT**, whose Bell of Ruin rains embers
  every third round.
- **5 campaign missions** with different objectives: eliminate the raiders,
  hold the beacon for 5 rounds, rescue two captives to the escape skiff,
  survive 6 rounds of ash waves, and slay the Rust Saint.
- **Skirmish mode** with a shareable seed and a **daily seed** patrol — same
  seed, same flooded street, same fight.

## Systems

- Isometric 2.5D board (12×9) with real tile height: high ground grants
  +10 hit and +1 damage per level; terraces see over rooftops.
- Terrain that matters: shallow water slows movement and soaks, dock planks,
  market stalls and brass crates give −25 cover, rubble gives light cover,
  ember beds burn, tall drowned houses block line of sight.
- Flanking (+15 hit), backstabs (×1.5 damage), marks, zone of control that
  ends movement, overwatch fire on moving enemies.
- Action points (2 per hero), an initiative turn-order ribbon, blue move
  range and red weapon range overlays, and an itemised **damage forecast**
  (hit %, damage range, crit, cover/height/flank/mark modifiers) shown before
  every attack is committed — click once to read it, click again to strike.
- Status effects with overhead icons: burning, soaked, stunned, marked,
  rooted, shielded, overwatch. Morale that rises and collapses — panicked
  units lose action points or flee.
- Enemy AI that scores every reachable tile and target (expected damage,
  kill value, healer priority, cover, height, hazards, objective pressure)
  and paths with A*; movement reachability uses Dijkstra with terrain costs.
- Undo move, 1–3 star mission ratings, campaign progress saved in
  localStorage, procedural WebAudio sound (no audio files), and fully
  code-drawn vector units — no external assets, fonts or network calls.

## Controls

- **Mouse**: click a hero, blue tiles move, red tiles attack (forecast
  first), ability bar buttons aim abilities.
- **Keys 1–4**: attack / abilities / overwatch. **Enter**: end turn (or
  confirm a forecast). **Esc**: cancel. **Tab**: next hero. **U**: undo move.
  **WASD / arrows**: grid cursor, **F**: click at cursor. **Space**: overwatch.

## Run

Open `game/index.html` in a desktop browser (or serve the `game/` folder
with any static server). Screenshot scenes for the entry contact sheet are
deterministic: `game/index.html?shot=1` … `?shot=4`.

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` into `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes the
make.fun `dossier.json` via the vendored `vendor/makefun-game.ts`.

## Architecture

`game/src/` modules by responsibility: `hero-classes`, `enemy-roster`,
`campaign-missions`, `board-terrain`, `pathfinding`, `combat-forecast`,
`enemy-ai`, `game-engine`, `render-board`, `render-units`, `render-hud`,
`input-controls`, `procedural-audio`, `seeded-random`, `screenshot-scenes`,
`main`.

## License

MIT — see `LICENSE`.
