// Staged, real game states for screenshots (#shot=cover|title|boon|results).
import { newBattle, reachable, forecast, unitAt } from './battle.js';
import { BOONS } from './config.js';

function place(st, name, x, y, hp) {
  const u = st.units.find(v => v.name === name);
  if (u) { u.x = x; u.y = y; if (hp != null) u.hp = hp; }
  return u;
}
function setActive(g, st, name) {
  const u = st.units.find(v => v.name === name);
  st.activeId = u.id;
  st.queue = st.units.filter(v => v.hp > 0 && v.id !== u.id)
    .sort((a, b) => b.spd - a.spd).map(v => v.id);
  g.reach = reachable(st, u);
  return u;
}

export function setupShot(g, name) {
  if (name === 'title') {
    g.battle = newBattle(0, {}, null, 4242);
    g.screen = 'title';
    return;
  }
  if (name === 'cover') {
    // Ember Ford mid-battle: Wren on the ridge (+1 range), move tiles lit, forecast on the husk.
    const st = newBattle(0, {}, null, 777);
    st.round = 3;
    place(st, 'Bram', 6, 3, 24); place(st, 'Wren', 4, 2, 19); place(st, 'Sella', 5, 4, 14);
    place(st, 'Odric', 4, 4, 21); place(st, 'Pip', 6, 4, 17);
    const husk = st.units.find(u => u.cls === 'husk'); husk.x = 7; husk.y = 3; husk.hp = 13;
    const brute = st.units.find(u => u.cls === 'brute'); brute.x = 9; brute.y = 4; brute.hp = 29;
    const spitter = st.units.find(u => u.cls === 'spitter'); spitter.x = 10; spitter.y = 3; spitter.hp = 16;
    const stinger = st.units.find(u => u.cls === 'stinger'); stinger.x = 8; stinger.y = 5; stinger.hp = 9;
    st.log = ['Pip CRITS Stinger for 11.', 'Sella hits Ash Husk for 8.', 'Bram raises Shield Wall (+4 DEF).'];
    g.battle = st; g.screen = 'battle'; g.mode = 'move'; g.movedFrom = null;
    const wren = setActive(g, st, 'Wren');
    g.hover = { x: husk.x, y: husk.y };
    g.hoverUnit = husk;
    g.forecast = forecast(st, wren, husk);
    g.banner = null;
    void unitAt;
    return;
  }
  if (name === 'boon') {
    const st = newBattle(1, { atk: 2 }, null, 888);
    st.round = 7;
    place(st, 'Bram', 6, 4, 18); place(st, 'Wren', 5, 3, 12); place(st, 'Sella', 5, 5, 9);
    place(st, 'Odric', 4, 4, 21); place(st, 'Pip', 7, 4, 15);
    for (const u of st.units) if (u.side === 'enemy') u.hp = 0;
    g.battle = st; g.screen = 'boon';
    g.boonChoices = [BOONS[0], BOONS[1], BOONS[3]];
    g.boonIntro = 'Pine Hollow is clear. Choose one boon before the Ashen Keep — wounds carry over.';
    g.campaign = { mapsCleared: 2, rounds: 13, kills: 13, dealt: 214, taken: 96, heroesAlive: 5 };
    return;
  }
  if (name === 'results') {
    const st = newBattle(2, { atk: 2, def: 1 }, null, 999);
    st.round = 8;
    place(st, 'Bram', 7, 4, 16); place(st, 'Wren', 6, 3, 11); place(st, 'Sella', 6, 5, 8);
    place(st, 'Odric', 5, 4, 19); place(st, 'Pip', 8, 4, 13);
    for (const u of st.units) if (u.side === 'enemy') u.hp = 0;
    g.battle = st; g.screen = 'victory';
    g.campaign = { mapsCleared: 3, rounds: 21, kills: 21, dealt: 342, taken: 151, heroesAlive: 5 };
    g.result = { rank: 'A', score: 2275 };
    return;
  }
}
