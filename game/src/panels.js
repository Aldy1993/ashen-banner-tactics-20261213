// HUD panels: top bar, turn-order strip, unit card, damage forecast, log, title/boon/results.
import { W, H, CLASSES, TERRAIN } from './config.js';
import { activeUnit, alive, terrainAt, turnOrder } from './battle.js';
import { roundRect, text, drawUnitFigure } from './render.js';

export const PANEL_X = 812, PANEL_W = 444;
function panel(ctx, x, y, w, h, fill = 'rgba(24,18,28,0.92)') {
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
}
export function button(ctx, g, id, x, y, w, h, label, enabled = true, hot = false) {
  g.buttons.push({ id, x, y, w, h, enabled });
  ctx.fillStyle = !enabled ? 'rgba(70,62,72,0.7)' : hot ? '#a83226' : '#2e4a52';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = enabled ? 'rgba(255,217,138,0.7)' : 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 15, enabled ? '#fff3d6' : '#9a8f96', 'center', '700');
}
function hpBar(ctx, x, y, w, u) {
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; roundRect(ctx, x, y, w, 13, 5); ctx.fill();
  ctx.fillStyle = u.side === 'hero' ? (frac > 0.35 ? '#5fc46a' : '#e8b13c') : '#e05a4a';
  if (frac > 0) { roundRect(ctx, x + 1, y + 1, (w - 2) * frac, 11, 4); ctx.fill(); }
  text(ctx, `${u.hp} / ${u.maxHp} HP`, x + w / 2, y + 7, 11, '#fff', 'center', '700');
}
function wrap(ctx, s, x, y, maxW, size = 14, color = '#d8cbb2', lh = 18) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { text(ctx, line, x, yy, size, color); line = ''; yy += lh; }
    line += word + ' ';
  }
  if (line) text(ctx, line.trim(), x, yy, size, color);
  return yy + lh;
}

export function drawTopBar(ctx, g) {
  const st = g.battle;
  panel(ctx, 16, 12, W - 32, 56);
  text(ctx, '⚑ ASHEN BANNER', 34, 40, 24, '#ffd98a', 'left', '800');
  if (st) {
    text(ctx, st.map.name, 300, 31, 17, '#f3e9d2', 'left', '700');
    text(ctx, st.map.objective, 300, 52, 13.5, '#b9a888');
    text(ctx, `ROUND ${st.round}`, 880, 31, 17, '#ffd98a', 'center', '800');
    text(ctx, `Heroes ${alive(st, 'hero').length}  ·  Foes ${alive(st, 'enemy').length}`, 880, 52, 13.5, '#d8cbb2', 'center');
  }
  button(ctx, g, 'help', 1046, 22, 92, 36, '? Help');
  button(ctx, g, 'mute', 1148, 22, 100, 36, g.muted ? '♪ Muted' : '♪ Sound');
}

export function drawSidePanel(ctx, g, t) {
  const st = g.battle, active = activeUnit(st);
  panel(ctx, PANEL_X, 80, PANEL_W, 576);
  let y = 104;
  text(ctx, 'TURN ORDER', PANEL_X + 18, y, 14, '#ffd98a', 'left', '800');
  text(ctx, 'fastest acts first', PANEL_X + PANEL_W - 18, y, 12, '#9a8f96', 'right');
  y += 16;
  const order = [active, ...st.queue.map(id => st.units.find(u => u.id === id))].filter(u => u && u.hp > 0).slice(0, 10);
  order.forEach((u, i) => {
    const cx = PANEL_X + 18 + i * 42;
    ctx.fillStyle = i === 0 ? (u.side === 'hero' ? '#1f7a74' : '#8c3a34') : 'rgba(255,255,255,0.07)';
    roundRect(ctx, cx, y, 38, 46, 7); ctx.fill();
    if (i === 0) { ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2; ctx.stroke(); }
    drawUnitFigure(ctx, u, cx + 19, y + 24, 0.42, t);
    text(ctx, String(u.hp), cx + 19, y + 40, 10, '#fff', 'center', '700');
  });
  y += 58;
  if (active) {
    const c = CLASSES[active.cls];
    const hero = active.side === 'hero';
    text(ctx, hero ? 'YOUR MOVE' : 'ENEMY TURN', PANEL_X + 18, y, 14, hero ? '#7fe0c8' : '#ff9a7a', 'left', '800');
    text(ctx, `${active.name} · ${c.name}`, PANEL_X + PANEL_W - 18, y, 17, '#f3e9d2', 'right', '800');
    y += 14;
    hpBar(ctx, PANEL_X + 18, y, PANEL_W - 36, active);
    y += 30;
    const stats = [['MOVE', active.move], ['RANGE', active.rmin === active.rmax ? active.rmax : `${active.rmin}–${active.rmax}`],
      ['ATK', active.atk], ['DEF', active.def + (active.guard || 0)], ['SPD', active.spd], ['CRIT', active.crit + '%']];
    stats.forEach(([k, v], i) => {
      const cx = PANEL_X + 18 + i * 69;
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(ctx, cx, y, 63, 40, 7); ctx.fill();
      text(ctx, k, cx + 31, y + 12, 10.5, '#9a8f96', 'center', '700');
      text(ctx, String(v), cx + 31, y + 29, 16, '#fff3d6', 'center', '800');
    });
    y += 52;
    const terr = terrainAt(st, active.x, active.y);
    text(ctx, `${c.weapon}  ·  standing on ${terr.name}${terr.def ? ` (+${terr.def} DEF, ${terr.evade}% evade)` : ''}${terr.atk ? ` (+${terr.atk} ATK)` : ''}`,
      PANEL_X + 18, y, 13.5, '#d8cbb2');
    y += 20;
    if (hero && c.ability) {
      text(ctx, `✦ ${c.ability}${active.cooldown ? `  (ready in ${active.cooldown})` : '  (Q)'}`, PANEL_X + 18, y, 14.5, '#d9a8ff', 'left', '700');
      y = wrap(ctx, c.abilityText, PANEL_X + 18, y + 18, PANEL_W - 36, 13, '#b9a8c9', 16) + 2;
    }
  }
  // Forecast / hovered unit box.
  const boxY = 408;
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; roundRect(ctx, PANEL_X + 14, boxY, PANEL_W - 28, 104, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.25)'; ctx.stroke();
  if (g.forecast && g.hoverUnit && active) {
    const f = g.forecast, d = g.hoverUnit;
    text(ctx, `FORECAST — ${active.name} → ${d.name}`, PANEL_X + 28, boxY + 20, 14.5, '#ffd98a', 'left', '800');
    text(ctx, `${f.dmg} dmg`, PANEL_X + 28, boxY + 50, 26, '#ff9a7a', 'left', '800');
    text(ctx, `${f.hit}% hit`, PANEL_X + 150, boxY + 50, 20, '#f3e9d2', 'left', '700');
    text(ctx, `${f.crit}% crit`, PANEL_X + 258, boxY + 50, 20, '#ffd98a', 'left', '700');
    const notes = [];
    if (f.cover) notes.push(`${f.terrain} cover soaks ${f.cover}, ${f.evade}% evade`);
    if (f.counter) notes.push(`counter: ${f.counter.dmg} dmg at ${f.counter.hit}%`);
    else notes.push('no counter — out of their reach');
    if (f.dmg >= d.hp) notes.push('LETHAL if it lands');
    text(ctx, notes.join('  ·  '), PANEL_X + 28, boxY + 82, 13.5, '#d8cbb2');
  } else if (g.hoverUnit) {
    const u = g.hoverUnit, c = CLASSES[u.cls], terr = terrainAt(st, u.x, u.y);
    text(ctx, `${u.name} · ${c.name}  (${u.side === 'hero' ? 'hero' : 'foe'})`, PANEL_X + 28, boxY + 20, 15, '#f3e9d2', 'left', '800');
    hpBar(ctx, PANEL_X + 28, boxY + 34, 200, u);
    text(ctx, `ATK ${u.atk} · DEF ${u.def} · MOVE ${u.move} · RNG ${u.rmin}–${u.rmax}`, PANEL_X + 28, boxY + 66, 13.5, '#d8cbb2');
    text(ctx, `On ${terr.name}: ${c.blurb}`, PANEL_X + 28, boxY + 88, 12.5, '#b9a888');
  } else if (g.hover) {
    const terr = terrainAt(st, g.hover.x, g.hover.y);
    text(ctx, terr.name, PANEL_X + 28, boxY + 22, 16, '#f3e9d2', 'left', '800');
    const bits = [`move cost ${terr.move >= 99 ? '—' : terr.move}`];
    if (terr.def) bits.push(`+${terr.def} DEF`);
    if (terr.evade) bits.push(`${terr.evade}% evade`);
    if (terr.atk) bits.push(`+${terr.atk} ATK`);
    if (terr.range) bits.push('+1 range (ranged)');
    if (terr.heal) bits.push(`heals ${terr.heal}/turn`);
    if (terr.move >= 99) bits.push('impassable — use the bridge');
    text(ctx, bits.join('  ·  '), PANEL_X + 28, boxY + 50, 14, '#d8cbb2');
    text(ctx, g.mode === 'move' ? 'Click a blue tile to move, then attack or wait.' :
      g.mode === 'attack' ? 'Click a red-ringed foe to strike. Esc to go back.' :
      g.mode === 'ability' ? 'Click a purple tile to use the ability. Esc to cancel.' : '',
      PANEL_X + 28, boxY + 80, 13.5, '#7fe0c8');
  }
  // Action buttons.
  const by = 524, heroTurn = active && active.side === 'hero' && !g.anim;
  button(ctx, g, 'attack', PANEL_X + 14, by, 132, 42, '⚔ Attack (A)', heroTurn && g.mode !== 'attack', g.mode === 'attack');
  button(ctx, g, 'ability', PANEL_X + 156, by, 140, 42,
    active && active.cooldown ? `✦ Ability (${active.cooldown})` : '✦ Ability (Q)',
    heroTurn && active && !active.cooldown && !!CLASSES[active.cls].ability, g.mode === 'ability');
  button(ctx, g, 'wait', PANEL_X + 306, by, 124, 42, 'Wait (␣)', heroTurn);
  button(ctx, g, 'undo', PANEL_X + 14, by + 50, 200, 34, '↩ Undo move (U)', heroTurn && g.movedFrom != null);
  button(ctx, g, 'restart', PANEL_X + 224, by + 50, 206, 34, 'Restart map (R)', !g.anim);
  // Battle log.
  let ly = 634;
  for (const line of st.log.slice(0, 2)) { text(ctx, '· ' + line, PANEL_X + 18, ly, 12.5, '#a89a80'); ly += 16; }
}

export function drawBottomBar(ctx, g) {
  panel(ctx, 16, 666, W - 32, 42);
  text(ctx, 'Click blue tile = move · A = attack · Q = ability · Space = wait · U = undo move · Esc = back · Pinewood +2 DEF · Ridge +2 ATK/+1 range · Fort heals',
    W / 2, 688, 14.5, '#d8cbb2', 'center');
  void g;
}

export function drawBanner(ctx, g) {
  if (!g.banner || g.banner.life <= 0) return;
  const a = Math.min(1, g.banner.life / 0.35);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(16,12,20,0.82)';
  roundRect(ctx, 200, 94, 420, 66, 14); ctx.fill();
  ctx.strokeStyle = g.banner.color; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, g.banner.text, 410, 120, 28, g.banner.color, 'center', '800');
  if (g.banner.sub) text(ctx, g.banner.sub, 410, 146, 14, '#d8cbb2', 'center');
  ctx.globalAlpha = 1;
}

export function drawTitle(ctx, g, t) {
  // Demo battle sits behind (drawn by main); title card over it.
  ctx.fillStyle = 'rgba(10,8,14,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 96, 680, 528, 'rgba(22,16,28,0.94)');
  text(ctx, '⚑', 640, 158, 40, '#c33d2e', 'center', '800');
  text(ctx, 'ASHEN BANNER', 640, 212, 62, '#ffd98a', 'center', '800');
  text(ctx, 'Tactics of the Ember Vale', 640, 252, 22, '#e8dcc0', 'center');
  wrap(ctx, 'Five heroes. Three maps. One stolen banner. Move on the grid, strike from ridge and pinewood, ' +
    'read the forecast before you commit — and bring everyone home.',
    390, 292, 500, 16, '#d8cbb2', 22);
  const heroes = ['knight', 'archer', 'mage', 'cleric', 'scout'];
  heroes.forEach((cls, i) => {
    const cx = 430 + i * 105;
    drawUnitFigure(ctx, { cls, side: 'hero', id: i + 1 }, cx, 404, 1.05, t);
    text(ctx, CLASSES[cls].name, cx, 448, 13.5, '#f3e9d2', 'center', '700');
    text(ctx, `MOV ${CLASSES[cls].move} · RNG ${CLASSES[cls].rmin}–${CLASSES[cls].rmax}`, cx, 468, 11.5, '#9a8f96', 'center');
  });
  button(ctx, g, 'start', 500, 492, 280, 54, '▶  Raise the Banner', true, true);
  text(ctx, 'Mouse + keyboard · Enter to start · H for help · M mute', 640, 574, 14, '#b9a888', 'center');
}

export function drawBoon(ctx, g, t) {
  ctx.fillStyle = 'rgba(10,8,14,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 120, 900, 470, 'rgba(22,16,28,0.96)');
  text(ctx, 'VICTORY — THE BANNER ADVANCES', 640, 172, 30, '#7fe0c8', 'center', '800');
  text(ctx, g.boonIntro || 'Choose one boon before the next map. Your heroes keep their wounds — choose well.',
    640, 208, 16, '#d8cbb2', 'center');
  g.boonChoices.forEach((boon, i) => {
    const x = 240 + i * 280, y = 250;
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(ctx, x, y, 256, 220, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, ['✦', '⚔', '♞'][i] || '✦', x + 128, y + 48, 38, '#ffd98a', 'center', '800');
    text(ctx, boon.name, x + 128, y + 96, 19, '#f3e9d2', 'center', '800');
    wrap(ctx, boon.text, x + 24, y + 128, 208, 15, '#d8cbb2', 20);
    button(ctx, g, 'boon' + i, x + 38, y + 168, 180, 40, `Choose (${i + 1})`, true, i === 0);
  });
  text(ctx, `Heroes standing: ${g.campaign.heroesAlive} / 5 · Rounds so far: ${g.campaign.rounds} · Kills: ${g.campaign.kills}`,
    640, 524, 15, '#b9a888', 'center');
  void t;
}

export function drawResults(ctx, g, t) {
  ctx.fillStyle = 'rgba(10,8,14,0.6)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 320, 90, 640, 540, 'rgba(22,16,28,0.96)');
  const won = g.screen === 'victory';
  text(ctx, won ? '⚑ THE VALE IS YOURS' : 'THE BANNER FALLS', 640, 156, 38, won ? '#ffd98a' : '#ff9a7a', 'center', '800');
  text(ctx, won ? 'Vex is broken, the fort is yours, and the embergrass grows again.'
    : 'The husks keep the vale — this time. Regroup and strike again.', 640, 196, 16, '#d8cbb2', 'center');
  if (won && g.result) {
    ctx.fillStyle = '#a83226'; ctx.beginPath(); ctx.arc(640, 292, 54, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, g.result.rank, 640, 294, 58, '#fff3d6', 'center', '800');
    text(ctx, `Score ${g.result.score}`, 640, 372, 22, '#ffd98a', 'center', '800');
  }
  const c = g.campaign;
  const rows = [['Maps cleared', `${c.mapsCleared} / 3`], ['Rounds fought', c.rounds], ['Foes felled', c.kills],
    ['Damage dealt', c.dealt], ['Damage taken', c.taken], ['Heroes standing', `${c.heroesAlive} / 5`]];
  rows.forEach(([k, v], i) => {
    const y = 404 + i * 28;
    text(ctx, k, 470, y, 16, '#b9a888');
    text(ctx, String(v), 810, y, 16, '#f3e9d2', 'right', '800');
  });
  button(ctx, g, 'again', 500, 556, 280, 50, won ? '▶  New Campaign' : '▶  Try Again', true, true);
  void t;
}

export function drawHelp(ctx, g) {
  ctx.fillStyle = 'rgba(8,6,12,0.78)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 270, 70, 740, 580, 'rgba(22,16,28,0.97)');
  text(ctx, 'HOW TO PLAY', 640, 116, 30, '#ffd98a', 'center', '800');
  const lines = [
    'Units act in turn order (fastest first, shown top-right). On a hero\'s turn:',
    '1 · Click a blue tile to move (terrain costs movement; pinewood and ridges cost 2).',
    '2 · Press A / Attack, then click a foe in the red band. The forecast shows damage,',
    '     hit %, crit %, cover and the counter before you commit. Esc goes back.',
    '3 · Press Q for the class ability: Shield Wall, Piercing Volley, Ember Nova,',
    '     Mend, or Shadowstep. Space waits. U undoes a move before you attack.',
    '',
    'Terrain matters: Pinewood +2 DEF and 15% evade · High Ridge +2 ATK and +1 range',
    'for ranged units · Ruin Wall +3 DEF · Banner Fort +3 DEF and heals 3 a turn ·',
    'Ashwater is impassable except by bridge. A miss tells you why it missed.',
    '',
    'Clear all 3 maps and defeat Vex. Between maps pick a boon; wounds carry over,',
    'so mend before the last blow. Rank S needs speed, kills and everyone alive.',
  ];
  lines.forEach((line, i) => text(ctx, line, 330, 162 + i * 27, 16, '#e8dcc0'));
  button(ctx, g, 'close-help', 530, 576, 220, 46, 'Close (H)', true, true);
}
export { TERRAIN };
