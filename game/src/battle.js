// Battle rules, pure and testable: movement, damage forecast, abilities, enemy AI, win/lose.
import { COLS, ROWS, TERRAIN, CLASSES, HEROES, MAPS } from './config.js';
import { makeRng } from './rng.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainAt = (st, x, y) => TERRAIN[st.rows[y][x]];
export const unitAt = (st, x, y) => st.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
export const alive = (st, side) => st.units.filter(u => u.hp > 0 && u.side === side);

let nextId = 1;
export function makeUnit(cls, name, side, x, y, mods = {}) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, name, side, x, y,
    hp: c.hp + (mods.hp || 0), maxHp: c.hp + (mods.hp || 0),
    atk: c.atk + (mods.atk || 0), def: c.def + (mods.def || 0),
    move: c.move + (mods.move || 0), crit: c.crit + (mods.crit || 0),
    rmin: c.rmin, rmax: c.rmax, spd: c.spd,
    cooldown: 0, guard: 0, acted: false, kills: 0,
  };
}

// Fresh battle state for a campaign map. mods = boons gathered so far; carry = hero HP carried in.
export function newBattle(mapIndex, mods = {}, carry = null, seed = 20261213 + mapIndex * 7919) {
  const map = MAPS[mapIndex];
  const units = [];
  map.heroes.forEach(([x, y], i) => {
    const u = makeUnit(HEROES[i].cls, HEROES[i].name, 'hero', x, y, mods);
    if (carry && carry[i] != null) u.hp = Math.max(1, Math.min(u.maxHp, carry[i]));
    units.push(u);
  });
  for (const [cls, x, y] of map.enemies) units.push(makeUnit(cls, CLASSES[cls].name, 'enemy', x, y));
  const st = {
    mapIndex, map, rows: map.rows, units, round: 1, rng: makeRng(seed),
    queue: [], activeId: null, log: [], over: null, score: { dealt: 0, taken: 0, kills: 0 },
  };
  startRound(st);
  return st;
}

// Turn order: fastest first; heroes win ties. The queue is what the HUD strip shows.
export function turnOrder(st) {
  return st.units.filter(u => u.hp > 0)
    .slice().sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.id - b.id : a.side === 'hero' ? -1 : 1));
}
export function startRound(st) {
  for (const u of st.units) { u.acted = false; if (u.cooldown > 0) u.cooldown--; }
  st.queue = turnOrder(st).map(u => u.id);
  advance(st);
}
export function activeUnit(st) { return st.units.find(u => u.id === st.activeId) || null; }

// Move to the next living unit in the queue; wrap into a new round when it empties.
export function advance(st) {
  while (st.queue.length) {
    const id = st.queue.shift();
    const u = st.units.find(v => v.id === id);
    if (u && u.hp > 0) {
      st.activeId = u.id;
      const t = terrainAt(st, u.x, u.y);
      if (t.heal && u.hp < u.maxHp) { u.hp = Math.min(u.maxHp, u.hp + t.heal); pushLog(st, `${u.name} rests in the fort (+${t.heal} HP).`); }
      if (u.guard > 0) u.guard = 0;
      return u;
    }
  }
  st.round++;
  startRound(st);
  return activeUnit(st);
}
export function pushLog(st, text) { st.log.unshift(text); if (st.log.length > 9) st.log.pop(); }

// Dijkstra over terrain costs. Returns Map key -> {x,y,cost,path:[{x,y}...]} including the start tile.
// Enemy-occupied tiles block; allied tiles may be passed through but not stopped on.
export function reachable(st, unit) {
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] };
  best.set(key(unit.x, unit.y), start);
  const frontier = [start];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const t = terrainAt(st, x, y);
      if (t.move >= 99) continue;
      const occ = unitAt(st, x, y);
      if (occ && occ.side !== unit.side) continue;
      const cost = cur.cost + t.move;
      if (cost > unit.move) continue;
      const k = key(x, y);
      if (best.has(k) && best.get(k).cost <= cost) continue;
      const node = { x, y, cost, path: [...cur.path, { x, y }] };
      best.set(k, node);
      frontier.push(node);
    }
  }
  for (const [k, node] of best) {
    const occ = unitAt(st, node.x, node.y);
    if (occ && occ.id !== unit.id) best.delete(k);
  }
  return best;
}

// Tiles a unit could attack from a given tile (range band, hill extends ranged reach).
export function attackTilesFrom(st, unit, x, y) {
  const bonus = unit.rmax > 1 ? terrainAt(st, x, y).range : 0;
  const tiles = [];
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const d = Math.abs(tx - x) + Math.abs(ty - y);
    if (d >= unit.rmin && d <= unit.rmax + bonus) tiles.push({ x: tx, y: ty });
  }
  return tiles;
}
export function targetsFrom(st, unit, x, y) {
  const bonus = unit.rmax > 1 ? terrainAt(st, x, y).range : 0;
  return st.units.filter(u => u.hp > 0 && u.side !== unit.side &&
    dist({ x, y }, u) >= unit.rmin && dist({ x, y }, u) <= unit.rmax + bonus);
}

// The forecast panel and the AI share this: damage, hit %, crit %, and the counter if any.
export function forecast(st, attacker, defender, fromX = attacker.x, fromY = attacker.y, opts = {}) {
  const dt = terrainAt(st, defender.x, defender.y);
  const at = terrainAt(st, fromX, fromY);
  const pierce = !!opts.pierce;
  const defTotal = defender.def + (pierce ? 0 : dt.def) + (defender.guard || 0);
  const dmg = Math.max(1, attacker.atk + at.atk - defTotal);
  const hit = Math.max(35, Math.min(100, 92 - (pierce ? 0 : dt.evade) - Math.max(0, dist({ x: fromX, y: fromY }, defender) - 1) * 3));
  const crit = Math.min(80, attacker.crit + (opts.critBonus || 0));
  let counter = null;
  const d = dist({ x: fromX, y: fromY }, defender);
  if (defender.hp > dmg && d >= defender.rmin && d <= defender.rmax) {
    counter = {
      dmg: Math.max(1, defender.atk + dt.atk - (attacker.def + at.def + (attacker.guard || 0))),
      hit: Math.max(35, Math.min(100, 92 - at.evade - Math.max(0, d - 1) * 3)),
    };
  }
  return { dmg, hit, crit, counter, cover: pierce ? 0 : dt.def, evade: pierce ? 0 : dt.evade, terrain: dt.name };
}

// Resolve one strike. Returns events for animation/log; mutates HP, score, kills.
export function strike(st, attacker, defender, opts = {}) {
  const f = forecast(st, attacker, defender, attacker.x, attacker.y, opts);
  const events = [];
  const roll = st.rng() * 100;
  if (roll >= f.hit) {
    events.push({ type: 'miss', unit: defender, by: attacker, reason: f.evade > 0 ? `${f.terrain} cover` : 'dodged' });
    pushLog(st, `${attacker.name} misses ${defender.name} — ${f.evade > 0 ? f.terrain + ' cover (' + f.hit + '%)' : 'it slips aside (' + f.hit + '%)'}.`);
  } else {
    const crit = st.rng() * 100 < f.crit;
    const dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
    defender.hp -= dmg;
    if (attacker.side === 'hero') st.score.dealt += dmg; else st.score.taken += dmg;
    events.push({ type: crit ? 'crit' : 'hit', unit: defender, by: attacker, dmg });
    pushLog(st, `${attacker.name} ${crit ? 'CRITS' : 'hits'} ${defender.name} for ${dmg}${f.cover ? ` (cover soaked ${f.cover})` : ''}.`);
    if (defender.hp <= 0) {
      defender.hp = 0; attacker.kills++;
      if (attacker.side === 'hero') st.score.kills++;
      events.push({ type: 'death', unit: defender, by: attacker });
      pushLog(st, `${defender.name} falls.`);
    }
  }
  checkOver(st);
  return events;
}

// Attack + counterattack if the defender survives and can reach back.
export function attack(st, attacker, defender, opts = {}) {
  const events = strike(st, attacker, defender, opts);
  const f = forecast(st, attacker, defender, attacker.x, attacker.y, opts);
  if (!st.over && defender.hp > 0 && f.counter) {
    const roll = st.rng() * 100;
    if (roll >= f.counter.hit) {
      events.push({ type: 'miss', unit: attacker, by: defender, reason: 'counter dodged' });
      pushLog(st, `${defender.name}'s counter misses (${f.counter.hit}%).`);
    } else {
      attacker.hp -= f.counter.dmg;
      if (attacker.side === 'hero') st.score.taken += f.counter.dmg; else st.score.dealt += f.counter.dmg;
      events.push({ type: 'counter', unit: attacker, by: defender, dmg: f.counter.dmg });
      pushLog(st, `${defender.name} counters ${attacker.name} for ${f.counter.dmg}.`);
      if (attacker.hp <= 0) {
        attacker.hp = 0; defender.kills++;
        events.push({ type: 'death', unit: attacker, by: defender });
        pushLog(st, `${attacker.name} falls.`);
      }
    }
  }
  checkOver(st);
  return events;
}

// Class abilities. Returns events; sets cooldown (2 rounds, 1 with Second Wind handled by caller mod).
export function useAbility(st, unit, target, cdRounds = 2) {
  const events = [];
  unit.cooldown = cdRounds;
  if (unit.cls === 'knight') {
    unit.guard = 4;
    events.push({ type: 'guard', unit });
    pushLog(st, `${unit.name} raises Shield Wall (+4 DEF).`);
  } else if (unit.cls === 'cleric' && target) {
    const healed = Math.min(12, target.maxHp - target.hp);
    target.hp += healed;
    events.push({ type: 'heal', unit: target, by: unit, dmg: healed });
    pushLog(st, `${unit.name} mends ${target.name} (+${healed} HP).`);
  } else if (unit.cls === 'mage' && target) {
    const hitTiles = [{ x: target.x, y: target.y }, { x: target.x + 1, y: target.y }, { x: target.x - 1, y: target.y },
      { x: target.x, y: target.y + 1 }, { x: target.x, y: target.y - 1 }];
    for (const t of hitTiles) {
      const u = inBoard(t.x, t.y) ? unitAt(st, t.x, t.y) : null;
      if (u && u.side !== unit.side) {
        u.hp -= 7;
        if (unit.side === 'hero') st.score.dealt += 7;
        events.push({ type: 'nova', unit: u, by: unit, dmg: 7, tile: t });
        if (u.hp <= 0) { u.hp = 0; unit.kills++; if (unit.side === 'hero') st.score.kills++; events.push({ type: 'death', unit: u, by: unit }); }
      } else events.push({ type: 'nova-tile', tile: t });
    }
    pushLog(st, `${unit.name} unleashes Ember Nova.`);
  }
  checkOver(st);
  return events;
}

export function checkOver(st) {
  if (st.over) return st.over;
  if (alive(st, 'enemy').length === 0) st.over = 'won';
  else if (alive(st, 'hero').length === 0) st.over = 'lost';
  return st.over;
}

// Enemy AI: score every reachable tile × target by expected damage, kills, cover and exposure,
// then take the best; otherwise advance toward the softest reachable hero and hold good ground.
export function planEnemyTurn(st, unit) {
  const reach = reachable(st, unit);
  const heroes = alive(st, 'hero');
  let best = null;
  for (const node of reach.values()) {
    const t = terrainAt(st, node.x, node.y);
    for (const hero of heroes) {
      const d = dist(node, hero);
      const bonus = unit.rmax > 1 ? t.range : 0;
      if (d < unit.rmin || d > unit.rmax + bonus) continue;
      const f = forecast(st, unit, hero, node.x, node.y);
      let score = f.dmg * (f.hit / 100) * 2 + (f.dmg >= hero.hp ? 26 : 0) + (hero.maxHp - hero.hp) * 0.25;
      score += t.def * 1.6 + t.evade * 0.06 - (f.counter ? f.counter.dmg * (f.counter.hit / 100) * 1.1 : 0);
      if (hero.cls === 'cleric' || hero.cls === 'mage' || hero.cls === 'archer') score += 3;
      if (hero.guard) score -= 6;
      if (!best || score > best.score) best = { score, node, target: hero };
    }
  }
  if (best) return { path: best.node.path, target: best.target };
  // No shot: advance toward the nearest hero, preferring cover and staying out of easy reach.
  let bestMove = null;
  for (const node of reach.values()) {
    const t = terrainAt(st, node.x, node.y);
    const nearest = Math.min(...heroes.map(h => dist(node, h)));
    const exposure = heroes.filter(h => dist(node, h) <= h.move + h.rmax).length;
    const score = -nearest * 3 + t.def * 1.4 + t.evade * 0.05 - exposure * 1.2 - node.cost * 0.1;
    if (!bestMove || score > bestMove.score) bestMove = { score, node };
  }
  return { path: bestMove.node.path, target: null };
}

// Campaign scoring for the results screen.
export function campaignRank(totalRounds, heroesAlive, kills) {
  const score = kills * 100 + heroesAlive * 250 - totalRounds * 35;
  const rank = score >= 2600 ? 'S' : score >= 2100 ? 'A' : score >= 1600 ? 'B' : score >= 1100 ? 'C' : 'D';
  return { score: Math.max(0, score), rank };
}
