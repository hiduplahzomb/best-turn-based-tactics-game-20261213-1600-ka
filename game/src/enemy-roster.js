// Eight rust-and-ash enemy kinds plus the named finale boss. The AI scores

export const ENEMY_KINDS = {
  rustHusk: {
    id: 'rustHusk', name: 'Rust Husk', silhouette: 'husk',
    hp: 16, move: 4, initiative: 7, aim: 6, armor: 1, morale: 55,
    weapon: 'Corroded Blade', weaponRange: 1, weaponDamage: [4, 7],
    coat: '#8a4b2a', trim: '#d98a4b', value: 10,
    trait: 'Shambles forward, fearless in numbers.',
  },
  ashSkitter: {
    id: 'ashSkitter', name: 'Ash Skitter', silhouette: 'skitter',
    hp: 11, move: 6, initiative: 17, aim: 8, armor: 0, morale: 45,
    weapon: 'Cinder Claws', weaponRange: 1, weaponDamage: [3, 6],
    coat: '#4a4038', trim: '#ff9a3c', value: 12,
    trait: 'Fast flanker. Burns what it claws.',
  },
  cinderBrute: {
    id: 'cinderBrute', name: 'Cinder Brute', silhouette: 'brute',
    hp: 36, move: 3, initiative: 5, aim: 6, armor: 2, morale: 80,
    weapon: 'Forge Hammer', weaponRange: 1, weaponDamage: [7, 12],
    coat: '#5c2e1e', trim: '#ffb03c', value: 26,
    trait: 'Slow siege engine. Knockback on hit.',
  },
  saltRevenant: {
    id: 'saltRevenant', name: 'Salt Revenant', silhouette: 'revenant',
    hp: 20, move: 4, initiative: 10, aim: 10, armor: 0, morale: 100,
    weapon: 'Brine Curse', weaponRange: 4, weaponDamage: [4, 8],
    coat: '#cfd8d2', trim: '#7fd4c1', value: 20,
    trait: 'Never panics. Soaks its victims.',
  },
  chainWraith: {
    id: 'chainWraith', name: 'Chain Wraith', silhouette: 'wraith',
    hp: 18, move: 5, initiative: 15, aim: 11, armor: 0, morale: 65,
    weapon: 'Anchor Chain', weaponRange: 3, weaponDamage: [4, 7],
    coat: '#2c3440', trim: '#9fb4c7', value: 20,
    trait: 'Drags heroes out of cover with its chain.',
  },
  emberCultist: {
    id: 'emberCultist', name: 'Ember Cultist', silhouette: 'cultist',
    hp: 15, move: 4, initiative: 12, aim: 11, armor: 0, morale: 60,
    weapon: 'Ashbrand', weaponRange: 5, weaponDamage: [4, 7],
    coat: '#6e2430', trim: '#ffcf5c', value: 18,
    trait: 'Sets heroes burning from range.',
  },
  drownedMarksman: {
    id: 'drownedMarksman', name: 'Drowned Marksman', silhouette: 'marksman',
    hp: 15, move: 4, initiative: 13, aim: 15, armor: 0, morale: 62,
    weapon: 'Barnacled Rifle', weaponRange: 7, weaponDamage: [5, 9],
    coat: '#33503f', trim: '#b8e6c8', value: 22,
    trait: 'Long rifle. Loves high ground and cover.',
  },
  hullbreaker: {
    id: 'hullbreaker', name: 'Hullbreaker', silhouette: 'hullbreaker',
    hp: 28, move: 4, initiative: 9, aim: 9, armor: 3, morale: 85,
    weapon: 'Shipwright Axe', weaponRange: 1, weaponDamage: [6, 10],
    coat: '#54432a', trim: '#e8c97a', value: 28,
    trait: 'Armoured boarder. Shrugs off small hits.',
  },
};

export const ENEMY_KIND_COUNT = Object.keys(ENEMY_KINDS).length; // 8

export const BOSS = {
  id: 'vesper', name: 'VESPER, THE RUST SAINT', silhouette: 'boss',
  hp: 95, move: 3, initiative: 9, aim: 13, armor: 2, morale: 100,
  weapon: 'Bell of Ruin', weaponRange: 5, weaponDamage: [7, 12],
  coat: '#5e4066', trim: '#ffb03c', value: 120, boss: true,
  trait: 'Her bell tolls: area burn every third round.',
};
