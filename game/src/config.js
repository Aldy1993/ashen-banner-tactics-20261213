// ASHEN BANNER — static data: unit classes, terrain rules, and the three campaign maps.
export const W = 1280, H = 720;
export const COLS = 12, ROWS = 9, TILE = 64, BX = 24, BY = 80;

// Terrain: move = movement cost to enter, def = damage soaked, evade = hit chance removed,
// atk = bonus damage dealt from it, range = bonus max range for ranged units standing on it.
export const TERRAIN = {
  '.': { name: 'Embergrass', move: 1, def: 0, evade: 0,  atk: 0, range: 0, heal: 0 },
  'f': { name: 'Pinewood',   move: 2, def: 2, evade: 15, atk: 0, range: 0, heal: 0 },
  'h': { name: 'High Ridge', move: 2, def: 1, evade: 5,  atk: 2, range: 1, heal: 0 },
  '~': { name: 'Ashwater',   move: 99, def: 0, evade: 0, atk: 0, range: 0, heal: 0 },
  '=': { name: 'Old Bridge', move: 1, def: 0, evade: 0,  atk: 0, range: 0, heal: 0 },
  'r': { name: 'Ruin Wall',  move: 2, def: 3, evade: 10, atk: 0, range: 0, heal: 0 },
  'F': { name: 'Banner Fort',move: 1, def: 3, evade: 10, atk: 0, range: 0, heal: 3 },
  's': { name: 'Cinder Sand',move: 2, def: 0, evade: 5,  atk: 0, range: 0, heal: 0 },
};

// cls: hp, atk, def, move, min/max range, speed (turn order), crit %, ability text.
export const CLASSES = {
  knight: { name: 'Knight',  glyph: 'K', hp: 30, atk: 10, def: 4, move: 4, rmin: 1, rmax: 1, spd: 5, crit: 5,
    weapon: 'Oathblade', ability: 'Shield Wall', abilityText: 'Raise guard: +4 DEF until next turn, taunts nearby foes.',
    blurb: 'Armoured anchor of the banner. Holds bridges and doors.' },
  archer: { name: 'Archer',  glyph: 'A', hp: 19, atk: 9,  def: 1, move: 5, rmin: 2, rmax: 3, spd: 8, crit: 15,
    weapon: 'Yew Longbow', ability: 'Piercing Volley', abilityText: 'Shoot through cover: ignores terrain DEF and evade.',
    blurb: 'Kills from ridge and pinewood. Fragile up close.' },
  mage:   { name: 'Embermage', glyph: 'M', hp: 17, atk: 11, def: 1, move: 4, rmin: 1, rmax: 2, spd: 6, crit: 10,
    weapon: 'Cinder Staff', ability: 'Ember Nova', abilityText: 'Blast a tile and all beside it for 7 damage.',
    blurb: 'Burns clustered husks. Keep her behind the knight.' },
  cleric: { name: 'Cleric',  glyph: 'C', hp: 21, atk: 6,  def: 2, move: 5, rmin: 1, rmax: 1, spd: 7, crit: 0,
    weapon: 'Dawn Mace', ability: 'Mend', abilityText: 'Heal an ally within 2 tiles for 12 HP.',
    blurb: 'Keeps the banner standing. Mend wins long fights.' },
  scout:  { name: 'Scout',   glyph: 'S', hp: 22, atk: 8,  def: 2, move: 7, rmin: 1, rmax: 1, spd: 10, crit: 25,
    weapon: 'Twin Fangs', ability: 'Shadowstep', abilityText: 'Teleport up to 4 tiles, then strike with +30% crit.',
    blurb: 'Fastest blade on the field. Hunts spitters and wounded foes.' },
  husk:   { name: 'Ash Husk', glyph: 'h', hp: 18, atk: 8,  def: 1, move: 4, rmin: 1, rmax: 1, spd: 4, crit: 0,
    weapon: 'Rust Cleaver', ability: '', abilityText: '', blurb: 'Slow dead infantry. Dangerous in a mob.' },
  stinger:{ name: 'Stinger', glyph: 't', hp: 15, atk: 7,  def: 0, move: 7, rmin: 1, rmax: 1, spd: 9, crit: 20,
    weapon: 'Bone Sting', ability: '', abilityText: '', blurb: 'Fast and cruel. Targets your softest unit.' },
  spitter:{ name: 'Spitter', glyph: 'p', hp: 16, atk: 9,  def: 0, move: 4, rmin: 2, rmax: 3, spd: 6, crit: 5,
    weapon: 'Acid Spit', ability: '', abilityText: '', blurb: 'Lobs acid over the front line. Rush it.' },
  brute:  { name: 'Cinder Brute', glyph: 'b', hp: 36, atk: 12, def: 3, move: 3, rmin: 1, rmax: 1, spd: 3, crit: 0,
    weapon: 'Slag Maul', ability: '', abilityText: '', blurb: 'A walking furnace door. Kite it or burn it down.' },
  warlord:{ name: 'Vex, Ash Warlord', glyph: 'V', hp: 44, atk: 13, def: 4, move: 4, rmin: 1, rmax: 2, spd: 7, crit: 10,
    weapon: 'Bannerbreaker', ability: '', abilityText: '', blurb: 'He took the vale. Take it back.' },
};

export const HEROES = [
  { cls: 'knight', name: 'Bram' }, { cls: 'archer', name: 'Wren' }, { cls: 'mage', name: 'Sella' },
  { cls: 'cleric', name: 'Odric' }, { cls: 'scout', name: 'Pip' },
];

// Boons offered between maps: pick 1 of 3.
export const BOONS = [
  { id: 'vigor',  name: 'Banner of Vigor',  text: 'Every hero +6 max HP and healed to full.' },
  { id: 'edge',   name: 'Whetstone Rite',   text: 'Every hero +2 ATK for the rest of the campaign.' },
  { id: 'swift',  name: 'Ashwind Boots',    text: 'Every hero +1 MOVE. Outrun the husks.' },
  { id: 'ward',   name: 'Ironwood Wards',   text: 'Every hero +1 DEF. Hold the line.' },
  { id: 'focus',  name: 'Ember Focus',      text: 'Every hero +10% crit. End fights early.' },
  { id: 'second', name: 'Second Wind',     text: 'Heal to full; abilities recharge 1 turn faster.' },
];

// Maps: rows of terrain chars; heroes/enemies as [cls, x, y] (heroes named by HEROES order).
export const MAPS = [
  {
    name: 'I · The Ember Ford', objective: 'Rout the husks holding the bridge',
    intro: 'Ashwater cuts the vale in two. The husks hold the old bridge — take it back.',
    rows: [
      '....f~~.f...',
      '..f...~~..f.',
      '....h.~~....',
      '.f....==..h.',
      '......==.f..',
      '..h...~~....',
      '....f.~~.r..',
      '.f....~~....',
      '....h.~~..f.',
    ],
    heroes: [[1, 3], [0, 4], [1, 5], [0, 6], [2, 7]],
    enemies: [['husk', 8, 3], ['husk', 8, 4], ['stinger', 9, 2], ['spitter', 10, 4], ['husk', 9, 6], ['brute', 10, 5]],
  },
  {
    name: 'II · Pine Hollow', objective: 'Break the ambush in the pines',
    intro: 'Stingers nest in the pinewood. Cover cuts both ways — use the ridges, watch the trees.',
    rows: [
      'f.f...h..f.f',
      '.ff..f...ff.',
      '..f..rr..f..',
      'h...f..f...h',
      '....fFFf....',
      '.f...ff...f.',
      '..h..rr..h..',
      '.ff..f...ff.',
      'f.f...h..f.f',
    ],
    heroes: [[1, 4], [0, 3], [1, 5], [0, 6], [2, 4]],
    enemies: [['stinger', 9, 2], ['stinger', 10, 6], ['husk', 8, 4], ['spitter', 10, 3], ['spitter', 10, 5], ['brute', 9, 4], ['husk', 8, 1]],
  },
  {
    name: 'III · The Ashen Keep', objective: 'Defeat Vex, the Ash Warlord',
    intro: 'Vex planted his banner in your fort. Every tile of ruin and ridge is a weapon now.',
    rows: [
      '..r...ss..r.',
      '.f..h.ss.h..',
      '....r..r..f.',
      '.h...FF...h.',
      '.....FF.....',
      '.r...ss...r.',
      '..f..ss..f..',
      '.h..r..r..h.',
      '....f..f....',
    ],
    heroes: [[1, 4], [0, 3], [1, 5], [0, 6], [2, 4]],
    enemies: [['warlord', 9, 4], ['brute', 8, 3], ['brute', 8, 5], ['spitter', 10, 2], ['spitter', 10, 6],
      ['stinger', 9, 1], ['stinger', 9, 7], ['husk', 8, 4]],
  },
];
