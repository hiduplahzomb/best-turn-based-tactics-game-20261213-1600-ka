// Five campaign missions with five different objectives, plus seeded

export const MISSIONS = [
  {
    id: 'dawn-docks', name: 'Mission 1 · Dawn Docks', biome: 'dawnDocks',
    timeLabel: 'Dawn · low tide', objective: 'eliminate',
    objectiveText: 'ELIMINATE the rust raiders on the docks',
    intro: 'Raiders are stripping the brass docks at first light. Drive them into the harbour.',
    map: [
      '....CC....#.',
      '.^^..==..C#.',
      '..==....==..',
      '==..CC..^^..',
      '....==..C...',
      '.R..==....C.',
      '..~~..==.R..',
      '.~~~~.==....',
      '~~~~~~==~~..',
    ],
    heroes: [['warden', 1, 3], ['harpooner', 0, 2], ['brasswright', 1, 5],
             ['tidecaller', 0, 4], ['shadeRunner', 2, 2], ['waveCleric', 1, 4]],
    enemies: [['rustHusk', 8, 2], ['rustHusk', 9, 4], ['ashSkitter', 7, 5],
              ['emberCultist', 10, 3], ['drownedMarksman', 8, 3], ['rustHusk', 6, 6],
              ['saltRevenant', 9, 5]],
  },
  {
    id: 'flooded-market', name: 'Mission 2 · The Flooded Market', biome: 'floodedMarket',
    timeLabel: 'Midday · flood tide', objective: 'hold', holdRounds: 5, beaconHp: 44,
    objectiveText: 'HOLD THE BEACON for 5 rounds',
    intro: 'The market beacon guides the rescue skiffs. Keep it lit, whatever wades toward it.',
    map: [
      '....SS....#.',
      '.^^..~~..S..',
      '..S..~~.^^..',
      '....~~..S...',
      '.R..~~B.....',
      '....~~..R.S.',
      '..S.~~....^^',
      '.^^.~~..S...',
      '....~~......',
    ],
    heroes: [['warden', 5, 3], ['harpooner', 2, 1], ['brasswright', 3, 5],
             ['tidecaller', 3, 3], ['shadeRunner', 5, 5], ['waveCleric', 4, 6]],
    enemies: [['rustHusk', 9, 2], ['ashSkitter', 10, 4], ['chainWraith', 8, 6],
              ['emberCultist', 10, 1], ['rustHusk', 9, 7], ['drownedMarksman', 10, 6],
              ['ashSkitter', 8, 3]],
    waves: [{ round: 3, spawns: [['rustHusk', 11, 4], ['ashSkitter', 11, 2]] }],
  },
  {
    id: 'ember-foundry', name: 'Mission 3 · Ember Foundry', biome: 'emberFoundry',
    timeLabel: 'Dusk · forge glow', objective: 'rescue',
    objectiveText: 'RESCUE both captives to the escape skiff (west)',
    intro: 'Two foundry hands are chained by the slag channel. Free them and walk them out.',
    map: [
      '...##....*..',
      '.^^.##..^^..',
      '....**....C.',
      '.C..**..##..',
      'X...**..##..',
      '.^^.**....*.',
      '....**..C...',
      '.R..**..^^..',
      '....**......',
    ],
    heroes: [['warden', 2, 4], ['harpooner', 1, 1], ['brasswright', 2, 6],
             ['tidecaller', 1, 3], ['shadeRunner', 3, 2], ['waveCleric', 1, 5]],
    enemies: [['cinderBrute', 8, 4], ['emberCultist', 9, 2], ['rustHusk', 7, 6],
              ['hullbreaker', 9, 5], ['ashSkitter', 6, 3], ['emberCultist', 10, 7],
              ['rustHusk', 7, 1]],
    captives: [[10, 4], [10, 6]],
  },
  {
    id: 'ashen-steps', name: 'Mission 4 · The Ashen Steps', biome: 'ashenSteps',
    timeLabel: 'Grey noon · ashfall', objective: 'survive', holdRounds: 6,
    objectiveText: 'SURVIVE 6 rounds of ash waves',
    intro: 'The evacuation climbs the ashen steps behind you. Nothing gets past. Nothing.',
    map: [
      '....^^..HH..',
      '.R..^^..HH#.',
      '....^^......',
      '..CC....CC..',
      '......##....',
      '.^^...##..R.',
      '.^^.........',
      '....R..CC...',
      '.......^^...',
    ],
    heroes: [['warden', 4, 4], ['harpooner', 4, 2], ['brasswright', 3, 5],
             ['tidecaller', 4, 6], ['shadeRunner', 5, 3], ['waveCleric', 3, 4]],
    enemies: [['rustHusk', 9, 3], ['ashSkitter', 10, 5], ['emberCultist', 10, 2],
              ['rustHusk', 8, 6], ['chainWraith', 10, 7]],
    waves: [
      { round: 2, spawns: [['ashSkitter', 11, 4], ['rustHusk', 11, 6]] },
      { round: 4, spawns: [['cinderBrute', 11, 4], ['drownedMarksman', 11, 1], ['ashSkitter', 11, 7]] },
    ],
  },
  {
    id: 'night-citadel', name: 'Mission 5 · Night Citadel', biome: 'nightCitadel',
    timeLabel: 'Midnight · bell toll', objective: 'boss',
    objectiveText: 'SLAY VESPER, THE RUST SAINT',
    intro: 'Above the drowned citadel her bell is already tolling. End the ringing.',
    map: [
      '..##....##..',
      '.^^..HH..^^.',
      '....HHHH....',
      '.C..H..H..C.',
      '....H..H....',
      '.R......R...',
      '....CC......',
      '.^^....^^...',
      '............',
    ],
    heroes: [['warden', 3, 5], ['harpooner', 2, 7], ['brasswright', 4, 6],
             ['tidecaller', 2, 5], ['shadeRunner', 4, 4], ['waveCleric', 3, 7]],
    enemies: [['saltRevenant', 9, 3], ['chainWraith', 8, 5], ['drownedMarksman', 9, 1],
              ['hullbreaker', 7, 6], ['emberCultist', 10, 4], ['ashSkitter', 6, 7]],
    boss: [8, 4],
  },
];

export const MISSION_COUNT = MISSIONS.length; // 5

// A seeded skirmish: same seed, same flooded street, same raiders.
export function makeSkirmishMission(rng, seedLabel) {
  const biomes = ['dawnDocks', 'floodedMarket', 'emberFoundry', 'ashenSteps', 'nightCitadel'];
  const biome = biomes[Math.floor(rng() * biomes.length)];
  const grid = [];
  for (let y = 0; y < 9; y++) {
    const row = [];
    for (let x = 0; x < 12; x++) {
      let ch = '.';
      const roll = rng();
      if (x >= 3 && x <= 8) {
        if (roll < 0.10) ch = '~';
        else if (roll < 0.18) ch = 'C';
        else if (roll < 0.24) ch = '^';
        else if (roll < 0.28) ch = '#';
        else if (roll < 0.33) ch = 'R';
        else if (roll < 0.36) ch = '*';
      }
      row.push(ch);
    }
    grid.push(row);
  }
  const kinds = ['rustHusk', 'ashSkitter', 'emberCultist', 'saltRevenant',
                 'chainWraith', 'drownedMarksman', 'hullbreaker', 'cinderBrute'];
  const enemies = [];
  const used = new Set();
  for (let i = 0; i < 7; i++) {
    let x = 8 + Math.floor(rng() * 4);
    let y = Math.floor(rng() * 9);
    let guard = 0;
    while ((used.has(x + ',' + y) || grid[y][x] === '#' || grid[y][x] === 'C') && guard++ < 40) {
      x = 8 + Math.floor(rng() * 4); y = Math.floor(rng() * 9);
    }
    grid[y][x] = '.';
    used.add(x + ',' + y);
    enemies.push([kinds[Math.floor(rng() * kinds.length)], x, y]);
  }
  return {
    id: 'skirmish', name: 'Skirmish · ' + seedLabel, biome,
    timeLabel: 'Seeded patrol', objective: 'eliminate',
    objectiveText: 'ELIMINATE the raiding party',
    intro: 'A seeded patrol through the flooded streets. Same seed, same fight.',
    map: grid.map((r) => r.join('')),
    heroes: [['warden', 1, 4], ['harpooner', 0, 2], ['brasswright', 1, 6],
             ['tidecaller', 0, 4], ['shadeRunner', 2, 3], ['waveCleric', 1, 5]],
    enemies,
  };
}
