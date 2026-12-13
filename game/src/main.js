// ASHEN BANNER — game flow, input, animation and enemy turns.
import { W, H, TILE, BX, BY, COLS, ROWS, CLASSES, BOONS } from './config.js';
import { newBattle, reachable, attackTilesFrom, targetsFrom, forecast, attack, useAbility,
  planEnemyTurn, advance, activeUnit, unitAt, dist, key, campaignRank, alive } from './battle.js';
import { drawBackdrop, drawBoard, tileCenter } from './render.js';
import { drawTopBar, drawSidePanel, drawBottomBar, drawBanner, drawTitle, drawBoon, drawResults, drawHelp } from './panels.js';
import { setupShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { makeRng } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const g = {
  screen: 'title', battle: null, mode: 'move', reach: null, attackTiles: [], abilityTiles: [],
  hover: null, hoverUnit: null, forecast: null, pathPreview: null, movedFrom: null,
  anim: null, particles: [], floaters: [], banner: null, buttons: [], help: false,
  muted: false, mods: {}, campaign: null, boonChoices: [], boonIntro: '', result: null,
  mapCarry: null, statsSnapshot: null, lastSide: null, shadowCrit: false, cdRounds: 2,
  campaignRng: makeRng(20261213),
};
let timers = [];
const after = (ms, fn) => timers.push({ at: performance.now() + ms, fn });

function banner(text, sub, color = '#ffd98a', life = 1.5) { g.banner = { text, sub, color, life }; }
function floater(x, y, text, color = '#fff', size = 20) {
  const c = tileCenter(x, y);
  g.floaters.push({ x: c.px, y: c.py - 34, text, color, size, life: 1.15 });
}
function burst(x, y, color, n = 14) {
  const c = tileCenter(x, y);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 90;
    g.particles.push({ x: c.px, y: c.py - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      r: 2 + Math.random() * 3, color, life: 0.55, maxLife: 0.55 });
  }
}
function showEvents(events) {
  for (const e of events) {
    if (e.type === 'hit' || e.type === 'counter') { floater(e.unit.x, e.unit.y, '-' + e.dmg, '#ffb35c', 22); burst(e.unit.x, e.unit.y, '#ffb35c', 10); }
    if (e.type === 'crit') { floater(e.unit.x, e.unit.y, 'CRIT -' + e.dmg, '#ffd98a', 27); burst(e.unit.x, e.unit.y, '#ffd98a', 20); sfx.crit(); }
    if (e.type === 'miss') { floater(e.unit.x, e.unit.y, 'MISS', '#bcd8ff', 19); sfx.miss(); }
    if (e.type === 'heal') { floater(e.unit.x, e.unit.y, '+' + e.dmg, '#7fe08a', 22); burst(e.unit.x, e.unit.y, '#7fe08a', 12); }
    if (e.type === 'nova' && e.unit) { floater(e.unit.x, e.unit.y, '-' + e.dmg, '#ff9a3c', 22); burst(e.unit.x, e.unit.y, '#ff7a3c', 16); }
    if (e.type === 'nova-tile' && e.tile) burst(e.tile.x, e.tile.y, '#ff7a3c', 8);
    if (e.type === 'guard') floater(e.unit.x, e.unit.y, '⛨ +4 DEF', '#9fd8ff', 18);
    if (e.type === 'death') { floater(e.unit.x, e.unit.y, 'FALLEN', '#ff7a5c', 20); burst(e.unit.x, e.unit.y, '#c9c2b2', 22); sfx.death(); }
  }
}

function startCampaign() {
  g.mods = {}; g.cdRounds = 2;
  g.campaign = { mapsCleared: 0, rounds: 0, kills: 0, dealt: 0, taken: 0, heroesAlive: 5 };
  g.campaignRng = makeRng(20261213);
  startMap(0, null);
}
function startMap(index, carry) {
  g.mapCarry = carry;
  g.statsSnapshot = { ...g.campaign };
  g.battle = newBattle(index, g.mods, carry);
  g.screen = 'battle'; g.lastSide = null; g.shadowCrit = false;
  banner(g.battle.map.name, g.battle.map.objective, '#ffd98a', 2.1);
  beginActivation();
}
function beginActivation() {
  const st = g.battle;
  if (st.over) return finishMap();
  const active = activeUnit(st);
  g.mode = 'move'; g.movedFrom = null; g.forecast = null; g.shadowCrit = false;
  g.reach = active.side === 'hero' ? reachable(st, active) : null;
  if (active.side !== g.lastSide) {
    if (g.lastSide !== null) banner(active.side === 'hero' ? 'YOUR MOVE' : 'ENEMY TURN',
      active.side === 'hero' ? `${active.name} leads the order` : 'Hold the line', active.side === 'hero' ? '#7fe0c8' : '#ff9a7a', 1.1);
    g.lastSide = active.side;
    sfx.turn();
  }
  if (active.side === 'enemy') after(380, () => enemyAct(active));
}
function endActivation() {
  const st = g.battle, active = activeUnit(st);
  if (active) active.acted = true;
  g.forecast = null; g.pathPreview = null;
  if (st.over) return finishMap();
  advance(st);
  beginActivation();
}
function finishMap() {
  const st = g.battle;
  g.campaign.rounds += st.round;
  g.campaign.kills += st.score.kills;
  g.campaign.dealt += st.score.dealt;
  g.campaign.taken += st.score.taken;
  g.campaign.heroesAlive = alive(st, 'hero').length;
  if (st.over === 'lost') {
    g.screen = 'defeat'; sfx.lose();
    banner('THE BANNER FALLS', '', '#ff9a7a', 2);
    return;
  }
  g.campaign.mapsCleared = st.mapIndex + 1;
  sfx.win();
  if (st.mapIndex >= 2) {
    g.result = campaignRank(g.campaign.rounds, g.campaign.heroesAlive, g.campaign.kills);
    g.screen = 'victory';
    return;
  }
  const pool = BOONS.slice();
  g.boonChoices = [];
  while (g.boonChoices.length < 3) g.boonChoices.push(pool.splice(Math.floor(g.campaignRng() * pool.length), 1)[0]);
  const fallen = 5 - g.campaign.heroesAlive;
  g.boonIntro = `${st.map.name.split('·')[1].trim()} is clear in ${st.round} rounds.` +
    (fallen ? ` ${fallen} fallen hero${fallen > 1 ? 'es return' : ' returns'} at half HP.` : ' Everyone stands.') +
    ' Choose one boon:';
  g.screen = 'boon';
}
function applyBoon(boon) {
  const st = g.battle;
  const heroes = st.units.filter(u => u.side === 'hero');
  if (boon.id === 'vigor') { g.mods.hp = (g.mods.hp || 0) + 6; }
  if (boon.id === 'edge') g.mods.atk = (g.mods.atk || 0) + 2;
  if (boon.id === 'swift') g.mods.move = (g.mods.move || 0) + 1;
  if (boon.id === 'ward') g.mods.def = (g.mods.def || 0) + 1;
  if (boon.id === 'focus') g.mods.crit = (g.mods.crit || 0) + 10;
  if (boon.id === 'second') g.cdRounds = 1;
  const carry = heroes.map(u => {
    if (boon.id === 'vigor' || boon.id === 'second') return 999;
    return u.hp > 0 ? u.hp : Math.round(u.maxHp / 2);
  });
  sfx.heal();
  startMap(st.mapIndex + 1, carry);
}

function animateMove(unit, path, done) {
  if (!path || path.length < 2) { done(); return; }
  sfx.move();
  const points = path.map(p => tileCenter(p.x, p.y));
  g.anim = { unitId: unit.id, points, seg: 0, t: 0, px: points[0].px, py: points[0].py, done,
    final: path[path.length - 1] };
}
function doAttack(attacker, defender, opts = {}) {
  const cls = attacker.cls;
  if (cls === 'archer' || cls === 'spitter') sfx.bow();
  else if (cls === 'mage') sfx.ember();
  else sfx.sword();
  burst(defender.x, defender.y, '#ffe9a8', 8);
  const events = attack(g.battle, attacker, defender, opts);
  showEvents(events);
  after(620, endActivation);
}
function enemyAct(unit) {
  const st = g.battle;
  if (g.screen !== 'battle' || st.over || unit.hp <= 0) { if (!st.over) endActivation(); return; }
  const plan = planEnemyTurn(st, unit);
  animateMove(unit, plan.path, () => {
    const end = plan.path[plan.path.length - 1];
    unit.x = end.x; unit.y = end.y;
    if (plan.target && plan.target.hp > 0) after(170, () => doAttack(unit, plan.target));
    else after(220, endActivation);
  });
}

function setMode(mode) {
  const st = g.battle, active = activeUnit(st);
  if (!active || active.side !== 'hero') return;
  g.mode = mode; g.forecast = null;
  if (mode === 'attack') {
    g.attackTiles = attackTilesFrom(st, active, active.x, active.y);
    if (!targetsFrom(st, active, active.x, active.y).length) floater(active.x, active.y, 'NO TARGET IN RANGE', '#bcd8ff', 15);
  }
  if (mode === 'ability') {
    if (active.cls === 'knight') {
      showEvents(useAbility(st, active, null, g.cdRounds)); sfx.guard();
      after(500, endActivation); g.mode = 'move'; return;
    }
    g.abilityTiles = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = dist(active, { x, y });
      if (active.cls === 'archer' && d >= active.rmin && d <= active.rmax) g.abilityTiles.push({ x, y });
      if (active.cls === 'mage' && d >= 1 && d <= 2) g.abilityTiles.push({ x, y });
      if (active.cls === 'cleric' && d <= 2) g.abilityTiles.push({ x, y });
      if (active.cls === 'scout' && d >= 1 && d <= 4 && !unitAt(st, x, y) && st.rows[y][x] !== '~') g.abilityTiles.push({ x, y });
    }
  }
  sfx.select();
}

function clickTile(x, y) {
  const st = g.battle, active = activeUnit(st);
  if (g.screen !== 'battle' || g.anim || !active || active.side !== 'hero' || st.over) return;
  const clicked = unitAt(st, x, y);
  if (g.mode === 'move') {
    const node = g.reach && g.reach.get(key(x, y));
    if (node && node.cost > 0) {
      g.movedFrom = { x: active.x, y: active.y };
      animateMove(active, node.path, () => {
        active.x = x; active.y = y;
        g.reach = reachable(st, active);
        if (targetsFrom(st, active, x, y).length) setMode('attack');
      });
    } else if (clicked && clicked.side === 'enemy' && targetsFrom(st, active, active.x, active.y).includes(clicked)) {
      doAttack(active, clicked, { critBonus: g.shadowCrit ? 30 : 0 });
    }
  } else if (g.mode === 'attack') {
    if (clicked && clicked.side === 'enemy' && targetsFrom(st, active, active.x, active.y).includes(clicked)) {
      doAttack(active, clicked, { critBonus: g.shadowCrit ? 30 : 0 });
    } else if (x === active.x && y === active.y) setMode('move');
  } else if (g.mode === 'ability') {
    const inTiles = g.abilityTiles.some(t => t.x === x && t.y === y);
    if (!inTiles) return;
    if (active.cls === 'archer' && clicked && clicked.side === 'enemy') {
      active.cooldown = g.cdRounds; sfx.bow();
      showEvents(attack(st, active, clicked, { pierce: true }));
      after(620, endActivation);
    } else if (active.cls === 'mage') {
      sfx.ember();
      showEvents(useAbility(st, active, { x, y }, g.cdRounds));
      after(650, endActivation);
    } else if (active.cls === 'cleric' && clicked && clicked.side === 'hero') {
      sfx.heal();
      showEvents(useAbility(st, active, clicked, g.cdRounds));
      after(550, endActivation);
    } else if (active.cls === 'scout' && !clicked) {
      active.cooldown = g.cdRounds;
      burst(active.x, active.y, '#9fd8ff', 16);
      active.x = x; active.y = y; g.shadowCrit = true; g.movedFrom = null;
      burst(x, y, '#9fd8ff', 16); sfx.select();
      floater(x, y, 'SHADOWSTEP +30% CRIT', '#9fd8ff', 15);
      setMode('attack');
    }
  }
}

function pressButton(id) {
  if (id === 'help') g.help = true;
  else if (id === 'close-help') g.help = false;
  else if (id === 'mute') { g.muted = !g.muted; setMuted(g.muted); }
  else if (id === 'start' || id === 'again') startCampaign();
  else if (id.startsWith('boon')) applyBoon(g.boonChoices[Number(id.slice(4))]);
  else if (g.screen !== 'battle' || g.anim) return;
  else if (id === 'attack') setMode(g.mode === 'attack' ? 'move' : 'attack');
  else if (id === 'ability') { const a = activeUnit(g.battle); if (a && !a.cooldown) setMode('ability'); }
  else if (id === 'wait') endActivation();
  else if (id === 'undo' && g.movedFrom) {
    const a = activeUnit(g.battle);
    a.x = g.movedFrom.x; a.y = g.movedFrom.y; g.movedFrom = null;
    g.reach = reachable(g.battle, a); setMode('move');
  } else if (id === 'restart') {
    g.campaign = { ...g.statsSnapshot };
    startMap(g.battle.mapIndex, g.mapCarry);
  }
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('mousemove', e => {
  const p = canvasPos(e);
  const tx = Math.floor((p.x - BX) / TILE), ty = Math.floor((p.y - BY) / TILE);
  g.hover = tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS ? { x: tx, y: ty } : null;
  updateHover();
});
function updateHover() {
  g.hoverUnit = g.hover && g.battle ? unitAt(g.battle, g.hover.x, g.hover.y) : null;
  g.forecast = null; g.pathPreview = null;
  const st = g.battle, active = st && activeUnit(st);
  if (!st || !active || active.side !== 'hero' || g.screen !== 'battle') return;
  if (g.mode === 'move' && g.hover && g.reach) {
    const node = g.reach.get(key(g.hover.x, g.hover.y));
    if (node) g.pathPreview = node.path;
  }
  if (g.hoverUnit && g.hoverUnit.side === 'enemy') {
    const inRange = targetsFrom(st, active, active.x, active.y).includes(g.hoverUnit);
    if (inRange && (g.mode === 'attack' || g.mode === 'move'))
      g.forecast = forecast(st, active, g.hoverUnit, active.x, active.y, { critBonus: g.shadowCrit ? 30 : 0 });
    if (g.mode === 'ability' && active.cls === 'archer' && inRange)
      g.forecast = forecast(st, active, g.hoverUnit, active.x, active.y, { pierce: true });
  }
}
canvas.addEventListener('click', e => {
  const p = canvasPos(e);
  for (let i = g.buttons.length - 1; i >= 0; i--) {
    const b = g.buttons[i];
    if (b.enabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { pressButton(b.id); return; }
  }
  if (g.help) return;
  const tx = Math.floor((p.x - BX) / TILE), ty = Math.floor((p.y - BY) / TILE);
  if (tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS) { g.hover = { x: tx, y: ty }; updateHover(); clickTile(tx, ty); }
});
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'tab') e.preventDefault();
  if (k === 'h') { g.help = !g.help; return; }
  if (k === 'm') { g.muted = !g.muted; setMuted(g.muted); return; }
  if (g.help) { if (k === 'escape') g.help = false; return; }
  if (k === 'enter' && (g.screen === 'title' || g.screen === 'victory' || g.screen === 'defeat')) startCampaign();
  else if (g.screen === 'boon' && ['1', '2', '3'].includes(k)) applyBoon(g.boonChoices[Number(k) - 1]);
  else if (g.screen === 'battle' && !g.anim) {
    if (k === 'a') pressButton('attack');
    else if (k === 'q') pressButton('ability');
    else if (k === ' ') pressButton('wait');
    else if (k === 'u') pressButton('undo');
    else if (k === 'r') pressButton('restart');
    else if (k === 'escape') setMode('move');
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  const due = timers.filter(tm => now >= tm.at);
  timers = timers.filter(tm => now < tm.at);
  for (const tm of due) tm.fn();
  if (g.anim) {
    const a = g.anim;
    a.t += dt / 0.11;
    while (a.t >= 1 && a.seg < a.points.length - 2) { a.seg++; a.t -= 1; }
    const p0 = a.points[a.seg], p1 = a.points[Math.min(a.seg + 1, a.points.length - 1)];
    const f = Math.min(1, a.t);
    a.px = p0.px + (p1.px - p0.px) * f;
    a.py = p0.py + (p1.py - p0.py) * f - Math.sin(f * Math.PI) * 6;
    if (a.seg >= a.points.length - 2 && a.t >= 1) { const done = a.done; g.anim = null; done(); }
  }
  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt; }
  g.particles = g.particles.filter(p => p.life > 0);
  for (const f of g.floaters) { f.y -= 34 * dt; f.life -= dt; }
  g.floaters = g.floaters.filter(f => f.life > 0);
  if (g.banner && g.banner.life < 90) g.banner.life -= dt;

  g.buttons = [];
  drawBackdrop(ctx, t);
  if (g.battle) {
    drawTopBar(ctx, g);
    drawBoard(ctx, g, t);
    drawSidePanel(ctx, g, t);
    drawBottomBar(ctx, g);
    drawBanner(ctx, g);
  }
  if (g.screen === 'title') drawTitle(ctx, g, t);
  if (g.screen === 'boon') drawBoon(ctx, g, t);
  if (g.screen === 'victory' || g.screen === 'defeat') drawResults(ctx, g, t);
  if (g.help) drawHelp(ctx, g);
  requestAnimationFrame(frame);
}

// Boot: title over a staged first map, or a screenshot state via #shot=...
g.campaign = { mapsCleared: 0, rounds: 0, kills: 0, dealt: 0, taken: 0, heroesAlive: 5 };
const shot = (location.hash.match(/shot=(\w+)/) || [])[1];
if (shot) setupShot(g, shot);
else { g.battle = newBattle(0, {}, null, 4242); g.screen = 'title'; }
window.__game = { g, startCampaign, clickTile, pressButton, activeUnit: () => activeUnit(g.battle) };
requestAnimationFrame(frame);
void CLASSES; void isMuted;
