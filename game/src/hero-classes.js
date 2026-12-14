// The six hero classes of the Lighthouse Watch and their twelve named

export const ABILITIES = {
  lanternSlam: {
    id: 'lanternSlam', name: 'Lantern Slam', icon: '✦', ap: 1, cooldown: 3,
    range: 1, kind: 'attack', damage: [5, 8], stun: true,
    blurb: 'Melee slam. Stuns the target for a round.',
  },
  bulwarkOath: {
    id: 'bulwarkOath', name: 'Bulwark Oath', icon: '⬢', ap: 1, cooldown: 3,
    range: 0, kind: 'shieldAll', shield: 8, radius: 2,
    blurb: 'Shield self and allies within 2 tiles for 8.',
  },
  piercingHarpoon: {
    id: 'piercingHarpoon', name: 'Piercing Harpoon', icon: '➤', ap: 1, cooldown: 2,
    range: 6, kind: 'attack', damage: [6, 10], pierce: true, hitBonus: 10,
    blurb: 'Long shot that ignores cover. +10 hit.',
  },
  snareNet: {
    id: 'snareNet', name: 'Snare Net', icon: '◎', ap: 1, cooldown: 3,
    range: 4, kind: 'attack', damage: [2, 4], mark: true, root: true,
    blurb: 'Marks and roots: target cannot move next round.',
  },
  aegisRivets: {
    id: 'aegisRivets', name: 'Aegis Rivets', icon: '⬡', ap: 1, cooldown: 2,
    range: 4, kind: 'shieldAlly', shield: 10,
    blurb: 'Rivet a brass aegis onto an ally: +10 shield.',
  },
  emberMortar: {
    id: 'emberMortar', name: 'Ember Mortar', icon: '✸', ap: 2, cooldown: 3,
    range: 6, kind: 'aoe', damage: [5, 8], radius: 1, burn: true,
    blurb: 'Lobbed shell: area damage and burn. 2 AP.',
  },
  maelstrom: {
    id: 'maelstrom', name: 'Maelstrom', icon: '◉', ap: 2, cooldown: 3,
    range: 5, kind: 'aoe', damage: [4, 7], radius: 1, soak: true,
    blurb: 'A drowning vortex: area damage, soaks all hit. 2 AP.',
  },
  riptideSurge: {
    id: 'riptideSurge', name: 'Riptide Surge', icon: '≋', ap: 1, cooldown: 2,
    range: 4, kind: 'attack', damage: [3, 6], knockback: 2, soak: true,
    blurb: 'Knocks the target back 2 tiles and soaks it.',
  },
  slipstreamDash: {
    id: 'slipstreamDash', name: 'Slipstream Dash', icon: '»', ap: 1, cooldown: 2,
    range: 0, kind: 'dash', dashTiles: 5,
    blurb: 'Dash up to 5 tiles. Next strike backstabs (+50%).',
  },
  markForTheDeep: {
    id: 'markForTheDeep', name: 'Mark for the Deep', icon: '✧', ap: 1, cooldown: 2,
    range: 6, kind: 'markOnly', mark: true,
    blurb: 'Mark a foe: allies hit it easier and harder.',
  },
  mendTheDrowned: {
    id: 'mendTheDrowned', name: 'Mend the Drowned', icon: '✚', ap: 1, cooldown: 2,
    range: 4, kind: 'healAlly', heal: [8, 12],
    blurb: 'Restore 8–12 HP to an ally and steady morale.',
  },
  sanctuaryBell: {
    id: 'sanctuaryBell', name: 'Sanctuary Bell', icon: '♪', ap: 2, cooldown: 4,
    range: 0, kind: 'healAll', heal: [5, 8], radius: 2,
    blurb: 'Heal and cleanse allies within 2 tiles. 2 AP.',
  },
};

export const ABILITY_COUNT = Object.keys(ABILITIES).length; // 12

export const HERO_CLASSES = {
  warden: {
    id: 'warden', className: 'Beacon Warden', heroName: 'Mara Vane',
    role: 'Melee tank · holds the line', silhouette: 'warden',
    hp: 34, move: 4, initiative: 8, aim: 8, armor: 2, morale: 90,
    weapon: 'Lantern Maul', weaponRange: 1, weaponDamage: [6, 10],
    abilities: ['lanternSlam', 'bulwarkOath'],
    coat: '#b98a2f', trim: '#ffe9a8', skin: '#c98d64',
  },
  harpooner: {
    id: 'harpooner', className: 'Harpooner', heroName: 'Ivo Kett',
    role: 'Ranged striker · cover hunter', silhouette: 'harpooner',
    hp: 24, move: 5, initiative: 14, aim: 14, armor: 0, morale: 75,
    weapon: 'Whalebone Harpoon', weaponRange: 6, weaponDamage: [5, 9],
    abilities: ['piercingHarpoon', 'snareNet'],
    coat: '#2e7d8c', trim: '#bdf3ff', skin: '#8a5a3b',
  },
  brasswright: {
    id: 'brasswright', className: 'Brasswright', heroName: 'Petra Cog',
    role: 'Engineer · shields and shells', silhouette: 'brasswright',
    hp: 26, move: 4, initiative: 10, aim: 10, armor: 1, morale: 80,
    weapon: 'Rivet Driver', weaponRange: 4, weaponDamage: [4, 7],
    abilities: ['aegisRivets', 'emberMortar'],
    coat: '#7a4a21', trim: '#ffc46b', skin: '#e0aa7e',
  },
  tidecaller: {
    id: 'tidecaller', className: 'Tidecaller', heroName: 'Sable Marr',
    role: 'Tide mage · area control', silhouette: 'tidecaller',
    hp: 22, move: 4, initiative: 12, aim: 12, armor: 0, morale: 70,
    weapon: 'Saltwater Lash', weaponRange: 4, weaponDamage: [4, 8],
    abilities: ['maelstrom', 'riptideSurge'],
    coat: '#274b8f', trim: '#9fd8ff', skin: '#6e4630',
  },
  shadeRunner: {
    id: 'shadeRunner', className: 'Shade Runner', heroName: 'Nix Hallow',
    role: 'Scout · dash and backstab', silhouette: 'shade',
    hp: 23, move: 6, initiative: 18, aim: 12, armor: 0, morale: 72,
    weapon: 'Glass Knives', weaponRange: 1, weaponDamage: [5, 9],
    abilities: ['slipstreamDash', 'markForTheDeep'],
    coat: '#3c3550', trim: '#c9b8ff', skin: '#d9b48f',
  },
  waveCleric: {
    id: 'waveCleric', className: 'Wave Cleric', heroName: 'Odile Fen',
    role: 'Healer · morale anchor', silhouette: 'cleric',
    hp: 25, move: 4, initiative: 11, aim: 10, armor: 1, morale: 88,
    weapon: 'Chime Staff', weaponRange: 3, weaponDamage: [3, 6],
    abilities: ['mendTheDrowned', 'sanctuaryBell'],
    coat: '#e8e3d3', trim: '#3fa7a0', skin: '#a06a44',
  },
};

export const HERO_CLASS_COUNT = Object.keys(HERO_CLASSES).length; // 6
export const PARTY_ORDER = ['warden', 'harpooner', 'brasswright', 'tidecaller', 'shadeRunner', 'waveCleric'];
