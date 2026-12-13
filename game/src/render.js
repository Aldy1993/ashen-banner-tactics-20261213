// Board rendering: terrain, highlights, and unit silhouettes drawn entirely in code.
import { W, H, COLS, ROWS, TILE, BX, BY, CLASSES } from './config.js';
import { key, terrainAt, activeUnit } from './battle.js';

export const tileCenter = (x, y) => ({ px: BX + x * TILE + TILE / 2, py: BY + y * TILE + TILE / 2 });
const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) >>> 0) / 4294967295; };

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function text(ctx, s, x, y, size = 16, color = '#f3e9d2', align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function drawBackdrop(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#17121f'); grad.addColorStop(0.55, '#241a26'); grad.addColorStop(1, '#120e16');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    const x = (hash(i, 7) * W + t * (6 + hash(i, 3) * 14)) % W;
    const y = H - ((hash(i, 11) * H + t * (12 + hash(i, 5) * 22)) % H);
    ctx.fillStyle = `rgba(255,${140 + Math.floor(hash(i, 2) * 70)},60,${0.25 + hash(i, 9) * 0.5})`;
    ctx.beginPath(); ctx.arc(x, y, 1 + hash(i, 4) * 2, 0, 7); ctx.fill();
  }
}

function drawTerrainTile(ctx, st, x, y, t) {
  const px = BX + x * TILE, py = BY + y * TILE;
  const ch = st.rows[y][x];
  const h = hash(x, y);
  const base = { '.': (x + y) % 2 ? '#4a5d3a' : '#52663f', 'f': '#3d5233', 'h': '#6b6250', '~': '#274b5e',
    '=': '#7a5c38', 'r': '#5d5a52', 'F': '#66584a', 's': '#8a744e' }[ch];
  ctx.fillStyle = base; ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = `rgba(255,255,255,${h * 0.05})`; ctx.fillRect(px, py, TILE, 3);
  if (ch === '.' || ch === 'f') {
    ctx.strokeStyle = 'rgba(30,46,24,0.55)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      const gx = px + 8 + hash(x * 4 + i, y) * 48, gy = py + 12 + hash(x, y * 4 + i) * 44;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 6); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 7); ctx.stroke();
    }
  }
  if (ch === 'f') {
    for (const [ox, oy, s] of [[20, 38, 1], [42, 30, 0.8], [32, 48, 0.65]]) {
      ctx.fillStyle = '#4a3421'; ctx.fillRect(px + ox - 2, py + oy, 4, 9);
      ctx.fillStyle = '#223d26';
      for (let i = 0; i < 3; i++) {
        const w = (26 - i * 6) * s, yy = py + oy - i * 10 * s;
        ctx.beginPath(); ctx.moveTo(px + ox - w / 2, yy); ctx.lineTo(px + ox + w / 2, yy); ctx.lineTo(px + ox, yy - 16 * s); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(140,190,120,0.35)';
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy - 36 * s); ctx.lineTo(px + ox + 5 * s, py + oy - 18 * s); ctx.lineTo(px + ox, py + oy - 18 * s); ctx.closePath(); ctx.fill();
    }
  } else if (ch === 'h') {
    ctx.fillStyle = '#7d7260';
    ctx.beginPath(); ctx.moveTo(px + 6, py + 54); ctx.lineTo(px + 32, py + 12); ctx.lineTo(px + 58, py + 54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#94876e';
    ctx.beginPath(); ctx.moveTo(px + 32, py + 12); ctx.lineTo(px + 58, py + 54); ctx.lineTo(px + 32, py + 54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d2';
    ctx.beginPath(); ctx.moveTo(px + 24, py + 26); ctx.lineTo(px + 32, py + 12); ctx.lineTo(px + 41, py + 26); ctx.lineTo(px + 35, py + 22); ctx.lineTo(px + 30, py + 27); ctx.closePath(); ctx.fill();
  } else if (ch === '~') {
    ctx.strokeStyle = 'rgba(150,210,235,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const yy = py + 14 + i * 18, off = Math.sin(t * 2 + x + i * 2) * 3;
      ctx.beginPath(); ctx.moveTo(px + 6 + off, yy); ctx.quadraticCurveTo(px + 20 + off, yy - 5, px + 34 + off, yy);
      ctx.quadraticCurveTo(px + 46 + off, yy + 5, px + 58 + off, yy); ctx.stroke();
    }
  } else if (ch === '=') {
    ctx.fillStyle = '#2c5468'; ctx.fillRect(px, py, TILE, 8); ctx.fillRect(px, py + TILE - 8, TILE, 8);
    ctx.fillStyle = '#8a683f';
    for (let i = 0; i < 5; i++) ctx.fillRect(px + 2 + i * 13, py + 6, 10, TILE - 12);
    ctx.fillStyle = '#6d5130'; ctx.fillRect(px, py + 8, TILE, 5); ctx.fillRect(px, py + TILE - 13, TILE, 5);
  } else if (ch === 'r' || ch === 'F') {
    ctx.strokeStyle = 'rgba(40,36,30,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(px + 4, py + 16 + i * 18); ctx.lineTo(px + TILE - 4, py + 16 + i * 18); ctx.stroke(); }
    ctx.fillStyle = ch === 'F' ? '#7d6c58' : '#6a665c';
    ctx.fillRect(px + 8, py + 10, 14, 20); ctx.fillRect(px + 42, py + 34, 14, 20); ctx.fillRect(px + 26, py + 6, 12, 14);
    if (ch === 'F') {
      ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px + 32, py + 52); ctx.lineTo(px + 32, py + 8); ctx.stroke();
      const wave = Math.sin(t * 4 + x) * 2;
      ctx.fillStyle = '#c33d2e';
      ctx.beginPath(); ctx.moveTo(px + 32, py + 9); ctx.lineTo(px + 54, py + 14 + wave); ctx.lineTo(px + 32, py + 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(px + 39, py + 14 + wave / 2, 2.6, 0, 7); ctx.fill();
    }
  } else if (ch === 's') {
    ctx.fillStyle = 'rgba(60,44,26,0.5)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(px + 8 + hash(x * 7 + i, y) * 48, py + 8 + hash(x, y * 7 + i) * 48, 1.8, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,120,50,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(px + 8, py + 46); ctx.lineTo(px + 26, py + 36); ctx.lineTo(px + 40, py + 44); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(12,10,8,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

// Distinct silhouette per class; heroes in banner teal/gold, enemies in ash red/grey.
export function drawUnitFigure(ctx, u, px, py, scale = 1, t = 0) {
  const hero = u.side === 'hero';
  const main = hero ? '#1f7a74' : '#8c3a34';
  const dark = hero ? '#14524e' : '#5e2723';
  const accent = hero ? '#ffd98a' : '#e08a5a';
  const skin = hero ? '#e8b98d' : '#9aa08e';
  const bob = Math.sin(t * 3 + u.id * 1.7) * 1.2;
  ctx.save(); ctx.translate(px, py + bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 20, 17, 6, 0, 0, 7); ctx.fill();
  const body = (w, h, color) => { ctx.fillStyle = color; roundRect(ctx, -w / 2, 18 - h, w, h, 7); ctx.fill(); };
  const head = (r = 8, color = skin) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -14, r, 0, 7); ctx.fill(); };
  const eyes = (color = '#201812') => { ctx.fillStyle = color; ctx.fillRect(-4.5, -15.5, 2.6, 2.6); ctx.fillRect(2, -15.5, 2.6, 2.6); };
  switch (u.cls) {
    case 'knight':
      body(26, 34, '#9fb4c4'); ctx.fillStyle = main; roundRect(ctx, -13, -4, 26, 12, 4); ctx.fill();
      head(8, '#c7d4de'); ctx.fillStyle = '#c33d2e'; ctx.beginPath(); ctx.moveTo(-2, -22); ctx.quadraticCurveTo(8, -30, 14, -22); ctx.lineTo(2, -19); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#33424f'; ctx.fillRect(-6, -15, 12, 3);
      ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(10, -8); ctx.lineTo(24, -6); ctx.lineTo(22, 12); ctx.lineTo(16, 19); ctx.lineTo(10, 12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(17, 2, 3.4, 0, 7); ctx.fill();
      ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(-24, -14); ctx.stroke();
      break;
    case 'archer':
      body(20, 32, '#3f6b35');
      ctx.fillStyle = '#2e5228'; ctx.beginPath(); ctx.arc(0, -14, 10, Math.PI, 0); ctx.lineTo(10, -6); ctx.lineTo(-10, -6); ctx.closePath(); ctx.fill();
      head(6.8); eyes();
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(14, -2, 17, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(14 + 17 * Math.cos(-1.25), -2 + 17 * Math.sin(-1.25)); ctx.lineTo(14 + 17 * Math.cos(1.25), -2 + 17 * Math.sin(1.25)); ctx.stroke();
      ctx.strokeStyle = '#d8c9a3'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(30, -2); ctx.stroke();
      ctx.fillStyle = '#c33d2e'; ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(-4, -6); ctx.lineTo(-4, 2); ctx.closePath(); ctx.fill();
      break;
    case 'mage':
      ctx.fillStyle = '#5b3a8c'; ctx.beginPath(); ctx.moveTo(-14, 19); ctx.lineTo(-8, -8); ctx.lineTo(8, -8); ctx.lineTo(14, 19); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd98a'; ctx.fillRect(-8, 6, 16, 3);
      head(7.5);
      ctx.fillStyle = '#43306e'; ctx.beginPath(); ctx.moveTo(-13, -16); ctx.lineTo(13, -16); ctx.lineTo(3, -38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(3, -38, 3.4, 0, 7); ctx.fill();
      eyes();
      ctx.strokeStyle = '#6d4a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(15, 18); ctx.lineTo(19, -20); ctx.stroke();
      const glow = 5 + Math.sin(t * 5) * 1.4;
      ctx.fillStyle = 'rgba(255,150,60,0.35)'; ctx.beginPath(); ctx.arc(19, -24, glow + 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb35c'; ctx.beginPath(); ctx.arc(19, -24, glow, 0, 7); ctx.fill();
      break;
    case 'cleric':
      body(22, 33, '#e3d7bd'); ctx.fillStyle = '#c9a227'; ctx.fillRect(-11, -2, 22, 4);
      head(7.5);
      ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, -17, 8.5, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      eyes();
      ctx.fillStyle = '#fff3cf'; ctx.fillRect(-2, 2, 4, 12); ctx.fillRect(-6, 6, 12, 4);
      ctx.strokeStyle = '#6d4a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(13, 14); ctx.lineTo(20, -8); ctx.stroke();
      ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(21, -11, 5.5, 0, 7); ctx.fill();
      break;
    case 'scout':
      body(19, 30, '#31435c'); head(7.5);
      ctx.fillStyle = '#22314a'; ctx.beginPath(); ctx.arc(0, -15, 9, Math.PI, 0); ctx.lineTo(9, -7); ctx.lineTo(-9, -7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0e1622'; ctx.fillRect(-7, -15, 14, 5); eyes('#ffd98a');
      ctx.fillStyle = '#c33d2e'; ctx.fillRect(-9, -6, 18, 4);
      ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-11, 6); ctx.lineTo(-22, -4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11, 6); ctx.lineTo(22, -4); ctx.stroke();
      break;
    case 'husk':
      ctx.save(); ctx.rotate(0.1); body(22, 30, '#5c5a4e'); head(7.5, '#8b8d7a');
      ctx.fillStyle = '#2c2c24'; ctx.fillRect(-6, -16, 3, 3); ctx.fillRect(3, -16, 3, 3); ctx.fillRect(-3, -8, 7, 2);
      ctx.strokeStyle = '#7d7a6a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(12, 4); ctx.lineTo(24, -8); ctx.stroke();
      ctx.fillStyle = '#a33b2e'; ctx.fillRect(-11, 2, 22, 4); ctx.restore();
      break;
    case 'stinger':
      ctx.strokeStyle = '#3d2c22'; ctx.lineWidth = 2.6;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(s * 8, 4 + i * 5); ctx.lineTo(s * 20, 10 + i * 6); ctx.stroke();
      }
      ctx.fillStyle = '#7a4a26'; ctx.beginPath(); ctx.ellipse(0, 2, 13, 16, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#c9a227'; ctx.fillRect(-12, -2, 24, 4); ctx.fillRect(-11, 6, 22, 4);
      head(6.5, '#5e3a20'); eyes('#ff5a3c');
      ctx.strokeStyle = '#2c1c12'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(14, 24, 22, 12); ctx.stroke();
      ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.moveTo(22, 12); ctx.lineTo(27, 4); ctx.lineTo(18, 7); ctx.closePath(); ctx.fill();
      break;
    case 'spitter':
      body(22, 30, '#5e6b35'); head(8, '#7d8c46');
      ctx.fillStyle = '#a8c256'; ctx.beginPath(); ctx.ellipse(0, 8, 10, 11, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#d7e88a'; ctx.beginPath(); ctx.arc(-3, 4, 3, 0, 7); ctx.arc(4, 11, 2.4, 0, 7); ctx.fill();
      eyes('#1c2410');
      ctx.fillStyle = '#3d4a22'; ctx.beginPath(); ctx.ellipse(0, -8, 5, 3.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#b8d94e'; ctx.beginPath(); ctx.arc(0, -3 + Math.sin(t * 4) * 1, 2.2, 0, 7); ctx.fill();
      break;
    case 'brute': case 'warlord': {
      const big = u.cls === 'warlord' ? 1.12 : 1.22;
      ctx.scale(big, big);
      if (u.cls === 'warlord') { ctx.fillStyle = '#4a1f2e'; ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(-22, 20); ctx.lineTo(22, 20); ctx.lineTo(14, -10); ctx.closePath(); ctx.fill(); }
      body(30, 36, u.cls === 'warlord' ? '#4c3a52' : '#6b4a3a');
      ctx.fillStyle = '#ff7a3c'; ctx.beginPath(); ctx.arc(0, 6, 5 + Math.sin(t * 4) * 1, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,150,60,0.3)'; ctx.beginPath(); ctx.arc(0, 6, 10, 0, 7); ctx.fill();
      head(8.5, u.cls === 'warlord' ? '#c9a184' : '#8b6a52');
      ctx.strokeStyle = '#2c2018'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-8, -18); ctx.quadraticCurveTo(-17, -26, -15, -33); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -18); ctx.quadraticCurveTo(17, -26, 15, -33); ctx.stroke();
      eyes('#ff5a3c');
      ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(15, 12); ctx.lineTo(26, -14); ctx.stroke();
      ctx.fillStyle = '#8c8578'; roundRect(ctx, 19, -24, 15, 12, 3); ctx.fill();
      break;
    }
    default: body(22, 32, main); head(); eyes();
  }
  ctx.restore();
}

export function drawBoard(ctx, g, t) {
  const st = g.battle;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, BX - 8, BY - 8, COLS * TILE + 16, ROWS * TILE + 16, 12); ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, st, x, y, t);

  const active = activeUnit(st);
  // Range overlays never hide the board: translucent fill + bright rim.
  const overlay = (tiles, fill, rim) => {
    for (const tile of tiles) {
      ctx.fillStyle = fill; ctx.fillRect(BX + tile.x * TILE + 2, BY + tile.y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = rim; ctx.lineWidth = 2;
      ctx.strokeRect(BX + tile.x * TILE + 3, BY + tile.y * TILE + 3, TILE - 6, TILE - 6);
    }
  };
  if (g.screen === 'battle' && active && active.side === 'hero' && !g.anim) {
    if (g.mode === 'move' && g.reach) overlay([...g.reach.values()].filter(n => n.cost > 0), 'rgba(70,150,255,0.20)', 'rgba(140,200,255,0.85)');
    if (g.mode === 'attack') overlay(g.attackTiles || [], 'rgba(255,80,60,0.26)', 'rgba(255,130,100,0.9)');
    if (g.mode === 'ability') overlay(g.abilityTiles || [], 'rgba(190,110,255,0.28)', 'rgba(215,160,255,0.9)');
    if (g.pathPreview && g.pathPreview.length > 1) {
      ctx.fillStyle = '#ffe9a8';
      for (const p of g.pathPreview.slice(1)) { const c = tileCenter(p.x, p.y); ctx.beginPath(); ctx.arc(c.px, c.py, 5, 0, 7); ctx.fill(); }
    }
  }
  if (g.hover && g.screen === 'battle') {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.4;
    ctx.strokeRect(BX + g.hover.x * TILE + 2, BY + g.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  // Forecast arrow to the hovered target.
  if (g.forecast && active && g.hoverUnit) {
    const a = tileCenter(active.x, active.y), b = tileCenter(g.hoverUnit.x, g.hoverUnit.y);
    ctx.strokeStyle = 'rgba(255,90,60,0.95)'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.moveTo(a.px, a.py - 18); ctx.lineTo(b.px, b.py - 18); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ff6a4a';
    ctx.beginPath(); ctx.arc(b.px, b.py - 18, 6, 0, 7); ctx.fill();
  }

  const sorted = st.units.filter(u => u.hp > 0).slice().sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    let { px, py } = tileCenter(u.x, u.y);
    if (g.anim && g.anim.unitId === u.id && g.anim.px != null) { px = g.anim.px; py = g.anim.py; }
    const isActive = active && u.id === active.id && g.screen === 'battle';
    if (isActive) {
      ctx.strokeStyle = u.side === 'hero' ? '#ffd98a' : '#ff7a5c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(px, py + 21, 24 + Math.sin(t * 5) * 2, 9, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = u.side === 'hero' ? '#ffd98a' : '#ff7a5c';
      ctx.beginPath(); ctx.moveTo(px - 7, py - 46 + Math.sin(t * 5) * 2); ctx.lineTo(px + 7, py - 46 + Math.sin(t * 5) * 2); ctx.lineTo(px, py - 37 + Math.sin(t * 5) * 2); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = u.acted && !isActive ? 0.55 : 1;
    drawUnitFigure(ctx, u, px, py, u.cls === 'brute' || u.cls === 'warlord' ? 1.02 : 0.98, t);
    ctx.globalAlpha = 1;
    // HP bar + class glyph badge + guard marker.
    const bw = 44, frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(10,8,6,0.75)'; roundRect(ctx, px - bw / 2 - 1, py + 24, bw + 2, 8, 3); ctx.fill();
    ctx.fillStyle = u.side === 'hero' ? (frac > 0.35 ? '#5fc46a' : '#e8b13c') : '#e05a4a';
    if (frac > 0) { roundRect(ctx, px - bw / 2, py + 25, bw * frac, 6, 3); ctx.fill(); }
    text(ctx, String(u.hp), px, py + 28, 9, '#fff', 'center', '700');
    ctx.fillStyle = u.side === 'hero' ? '#14524e' : '#5e2723';
    ctx.beginPath(); ctx.arc(px - 24, py - 22, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = u.side === 'hero' ? '#ffd98a' : '#e08a5a'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, CLASSES[u.cls].glyph, px - 24, py - 21.5, 11, '#fff', 'center', '700');
    if (u.guard) text(ctx, '⛨', px + 24, py - 22, 15, '#9fd8ff', 'center', '700');
  }
  // Particles and floating combat text.
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.min(1, f.life / 0.4);
    text(ctx, f.text, f.x, f.y, f.size, f.color, 'center', '800');
  }
  ctx.globalAlpha = 1;
  void key; void terrainAt;
}
