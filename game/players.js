// Teams, formations, control switching, stamina and the AI: pressing,
// support runs, marking and goalkeepers who track the ball.
import { PITCH } from './pitch.js';
import { kick } from './ball.js';

export const HOME = { name: 'Sunset Strikers', color: '#ff6b35', dark: '#c2410c', attack: 1 };
export const AWAY = { name: 'Harbor Blues', color: '#2f7fe0', dark: '#1d4e9e', attack: -1 };

const BASE = {
  home: [
    ['gk', 96, 400], ['df', 292, 268], ['df', 292, 532], ['mf', 545, 322], ['fw', 562, 478],
  ],
  away: [
    ['gk', 1184, 400], ['df', 988, 268], ['df', 988, 532], ['mf', 735, 322], ['fw', 718, 478],
  ],
};
const NUMBERS = { home: [1, 4, 5, 8, 9], away: [1, 2, 3, 7, 10] };

export function createTeams() {
  const mk = (team, i) => {
    const [role, x, y] = BASE[team][i];
    return { team, role, num: NUMBERS[team][i], x, y, vx: 0, vy: 0, stamina: 100, sprinting: false, face: team === 'home' ? 0 : Math.PI };
  };
  const home = [0, 1, 2, 3, 4].map(i => mk('home', i));
  const away = [0, 1, 2, 3, 4].map(i => mk('away', i));
  return { home, away, controlled: home[4], all: [...home, ...away] };
}

export function resetPositions(teams) {
  for (const p of teams.all) {
    const [role, x, y] = BASE[p.team][teams[p.team].indexOf(p)];
    p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.stamina = 100;
  }
  teams.controlled = teams.home[4];
}

function clampPitch(p) {
  p.x = Math.max(PITCH.x0 + 14, Math.min(PITCH.x1 - 14, p.x));
  p.y = Math.max(PITCH.y0 + 14, Math.min(PITCH.y1 - 14, p.y));
}

function seek(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const s = Math.min(speed, (d / dt) * 0.6);
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
  p.face = Math.atan2(dy, dx);
}

function formationSpot(p, ball) {
  // Find this player's base spot by matching role+number order.
  const base = (p.team === 'home' ? BASE.home : BASE.away)[(p.team === 'home' ? [1, 4, 5, 8, 9] : [1, 2, 3, 7, 10]).indexOf(p.num)];
  const shiftX = (ball.x - PITCH.cx) * 0.32;
  const shiftY = (ball.y - PITCH.cy) * 0.28;
  return { x: base[1] + shiftX, y: base[2] + shiftY };
}

function nearestOutfield(players, ball) {
  let best = null, bd = 1e9;
  for (const p of players) {
    if (p.role === 'gk') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

export function updatePlayers(teams, ball, input, dt, phase) {
  const { home, away } = teams;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  // --- Control: nearest home outfield player to a slow ball takes over.
  if (phase === 'play' && ballSpeed < 260) {
    const n = nearestOutfield(home, ball);
    if (n && n !== teams.controlled && Math.hypot(n.x - ball.x, n.y - ball.y) < Math.hypot(teams.controlled.x - ball.x, teams.controlled.y - ball.y) - 30) {
      teams.controlled = n;
    }
  }
  const ctrl = teams.controlled;
  // --- Controlled player.
  const iv = input.vector();
  const wantSprint = input.sprint && ctrl.stamina > 12;
  ctrl.sprinting = !!iv && wantSprint;
  const speed = ctrl.sprinting ? 330 : 225;
  if (iv) {
    ctrl.vx = iv.x * speed;
    ctrl.vy = iv.y * speed;
    ctrl.face = Math.atan2(iv.y, iv.x);
  } else {
    ctrl.vx *= 0.82; ctrl.vy *= 0.82;
  }
  ctrl.stamina = Math.max(0, Math.min(100, ctrl.stamina + (ctrl.sprinting ? -30 * dt : 15 * dt)));
  // --- Home AI teammates: hold a shifted formation, press when closest.
  // During kickoff everyone holds their spot so the ball stays put.
  for (const p of home) {
    if (p === ctrl || p.role === 'gk') continue;
    const spot = formationSpot(p, ball);
    const closest = nearestOutfield(home, ball) === p;
    if (phase === 'play' && closest && ballSpeed < 300) seek(p, ball.x, ball.y, 235, dt);
    else seek(p, spot.x, spot.y, 190, dt);
  }
  // --- Away AI: press, cut the lane, mark. Holds formation at kickoff.
  const presser = nearestOutfield(away, ball);
  for (const p of away) {
    if (p.role === 'gk') continue;
    if (phase === 'play' && p === presser) seek(p, ball.x + ball.vx * 0.12, ball.y + ball.vy * 0.12, 240, dt);
    else {
      const spot = formationSpot(p, ball);
      // Second-nearest drops between the ball and its own goal.
      const gx = p.team === 'away' ? PITCH.x1 : PITCH.x0;
      const lane = { x: (ball.x + gx) / 2, y: (ball.y + PITCH.cy) / 2 };
      const isSecond = [...away].filter(q => q.role !== 'gk').sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))[1] === p;
      if (phase === 'play' && isSecond) seek(p, lane.x, lane.y, 205, dt);
      else seek(p, spot.x, spot.y, 190, dt);
    }
  }
  // --- Goalkeepers track the ball and rush a slow ball nearby (play only).
  for (const p of [...home, ...away].filter(q => q.role === 'gk')) {
    const gx = p.team === 'home' ? PITCH.x0 + 26 : PITCH.x1 - 26;
    const gy = Math.max(PITCH.goalY0 + 20, Math.min(PITCH.goalY1 - 20, ball.y));
    const dBall = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (phase === 'play' && dBall < 130 && ballSpeed < 320) seek(p, ball.x, ball.y, 300, dt);
    else seek(p, gx, gy, 260, dt);
  }
  // --- Integrate + separate.
  for (const p of teams.all) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    clampPitch(p);
  }
  for (let i = 0; i < teams.all.length; i++) {
    for (let j = i + 1; j < teams.all.length; j++) {
      const a = teams.all[i], b = teams.all[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < 28) {
        const push = (28 - d) / 2;
        const nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
  // --- Ball control: trap and dribble. A slow ball at a player's feet is
  // held and moves with them; a sprinting opponent can tackle it away, and a
  // kicked ball cannot be re-trapped until its grace runs out. At kickoff
  // the ball stays put.
  if (phase === 'play' && ball.freeT <= 0 && ball.z < 4 && ballSpeed < 260) {
    for (const p of teams.all) {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d >= 24) continue;
      const pSpeed = Math.hypot(p.vx, p.vy);
      const holder = ball.heldBy;
      const canTake = holder === null || holder === p ||
        (holder.team !== p.team && pSpeed > 170);
      if (!canTake) continue;
      ball.heldBy = p;
      ball.lastTouch = p.team;
      ball.vx = p.vx * 0.85;
      ball.vy = p.vy * 0.85;
      // Keep the ball just ahead of the dribbler's feet.
      const tx = p.x + Math.cos(p.face) * 16;
      const ty = p.y + Math.sin(p.face) * 16;
      ball.x += (tx - ball.x) * 0.25;
      ball.y += (ty - ball.y) * 0.25;
    }
  }
}

// The controlled player kicks: Space passes to the best teammate in the aim
// direction; in the final third, aiming at the goal shoots instead.
export function tryKick(teams, ball, input) {
  const ctrl = teams.controlled;
  const d = Math.hypot(ctrl.x - ball.x, ctrl.y - ball.y);
  if (d > 30 || Math.hypot(ball.vx, ball.vy) > 420) return null;
  const aim = input.vector();
  const goalX = PITCH.x1, goalY = PITCH.cy;
  const toGoal = Math.atan2(goalY - ctrl.y, goalX - ctrl.x);
  const inFinalThird = ctrl.x > PITCH.x1 - 380;
  const aimingGoal = aim && Math.abs(angDiff(Math.atan2(aim.y, aim.x), toGoal)) < 0.6;
  if (inFinalThird && (aimingGoal || !aim)) {
    const spread = aim ? Math.atan2(aim.y, aim.x) * 0.15 : 0;
    kick(ball, toGoal + spread + (Math.random() * 0.1 - 0.05), 640, 260);
    return 'shoot';
  }
  // Pass: best outfield teammate in the aim direction, else nearest.
  // The keeper never takes a pass: control must stay outfield.
  let best = null, bestScore = -1e9;
  for (const t of teams.home) {
    if (t === ctrl || t.role === 'gk') continue;
    const a = Math.atan2(t.y - ctrl.y, t.x - ctrl.x);
    const dist = Math.hypot(t.x - ctrl.x, t.y - ctrl.y);
    let s = -dist * 0.6;
    if (aim) s += Math.cos(angDiff(a, Math.atan2(aim.y, aim.x))) * 300;
    if (s > bestScore) { bestScore = s; best = t; }
  }
  if (!best) return null;
  const lead = 0.25;
  const tx = best.x + best.vx * lead, ty = best.y + best.vy * lead;
  kick(ball, Math.atan2(ty - ctrl.y, tx - ctrl.x), 430, 0);
  teams.controlled = best;
  return 'pass';
}

function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function drawPlayers(ctx, teams, ball) {
  for (const p of teams.all) {
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    const col = p.team === 'home' ? HOME : AWAY;
    ctx.fillStyle = col.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col.dark;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.stroke();
    // Facing tick, drawn just outside the shirt so the number stays clean.
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.face) * 16, p.y + Math.sin(p.face) * 16);
    ctx.lineTo(p.x + Math.cos(p.face) * 22, p.y + Math.sin(p.face) * 22);
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    // Controlled ring + stamina bar.
    if (p === teams.controlled) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 19, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(p.x - 18, p.y - 30, 36, 6);
      ctx.fillStyle = p.stamina > 25 ? '#ffb347' : '#ff4444';
      ctx.fillRect(p.x - 17, p.y - 29, 34 * (p.stamina / 100), 4);
    }
  }
  void ball;
}
