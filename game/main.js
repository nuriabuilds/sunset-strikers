// Sunset Strikers: bootstrap, input, the game loop and the HUD.
import { PITCH, drawPitch } from './pitch.js';
import { createBall, drawBall } from './ball.js';
import { createTeams, updatePlayers, drawPlayers, tryKick } from './players.js';
import { createMatch, updateMatch, kickoffReset, formatClock, drawConfetti } from './match.js';
import { kickSound, whistleSound, cheerSound, toggleMute } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const clockEl = document.getElementById('clock');
const bannerEl = document.getElementById('banner');
const dialogueEl = document.getElementById('dialogue');
const staminaEl = document.getElementById('stamina-fill');

const state = {
  teams: createTeams(),
  ball: createBall(),
  match: createMatch(),
  time: 0,
};
kickoffReset(state.match, state.teams, state.ball, true);

// --- Input: WASD/arrows move, Shift sprints, Space passes/shoots, click kicks
// toward the click, M mutes, R restarts.
const keys = new Set();
const input = {
  vector() {
    let x = 0, y = 0;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    if (x === 0 && y === 0) return null;
    const d = Math.hypot(x, y);
    return { x: x / d, y: y / d };
  },
  get sprint() { return keys.has('shift'); },
};
let shotMode = false;
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === ' ') {
    if (state.match.phase === 'play') {
      const r = tryKick(state.teams, state.ball, input);
      if (r) kickSound(r === 'shoot' ? 1 : 0.6);
    }
    return;
  }
  if (k === 'm') { const m = toggleMute(); dialogueEl.textContent = m ? 'Sound off. Press M to turn it back on.' : 'Sound on.'; return; }
  if (k === 'r') {
    state.match = createMatch();
    kickoffReset(state.match, state.teams, state.ball, true);
    whistleSound(1);
    return;
  }
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('click', (e) => {
  if (state.match.phase !== 'play') return;
  const rect = canvas.getBoundingClientRect();
  const tx = (e.clientX - rect.left) * (canvas.width / rect.width);
  const ty = (e.clientY - rect.top) * (canvas.height / rect.height);
  const ctrl = state.teams.controlled;
  const d = Math.hypot(ctrl.x - state.ball.x, ctrl.y - state.ball.y);
  if (d > 30) return;
  const dist = Math.hypot(tx - state.ball.x, ty - state.ball.y);
  const ang = Math.atan2(ty - state.ball.y, tx - state.ball.x);
  const nearGoal = tx > PITCH.x1 - 200;
  const power = nearGoal ? 640 : Math.min(520, 260 + dist * 0.5);
  import('./ball.js').then(({ kick }) => {
    kick(state.ball, ang, power, nearGoal ? 260 : 0);
    kickSound(nearGoal ? 1 : 0.6);
  });
});

// --- HUD.
function updateHUD() {
  const m = state.match;
  scoreEl.textContent = `${m.scoreHome} – ${m.scoreAway}`;
  clockEl.textContent = formatClock(m.clock);
  dialogueEl.textContent = m.line;
  staminaEl.style.width = `${state.teams.controlled.stamina}%`;
  if (m.phase === 'goal') {
    bannerEl.textContent = 'GOAL!';
    bannerEl.classList.remove('hidden', 'small');
  } else if (m.phase === 'over') {
    bannerEl.textContent = 'FULL TIME';
    bannerEl.classList.remove('hidden');
    bannerEl.classList.add('small');
  } else {
    bannerEl.classList.add('hidden');
  }
}

// --- Render.
function render(t) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawPitch(ctx, t);
  drawPlayers(ctx, state.teams, state.ball);
  drawBall(ctx, state.ball);
  if (state.match.phase === 'goal') drawConfetti(ctx, t, 987654);
}

// --- Loop.
let prevPhase = state.match.phase;
let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, (now - last) / 1000);
  last = now;
  state.time = now;
  const m = state.match;
  if (m.phase === 'play' || m.phase === 'kickoff') {
    updatePlayers(state.teams, state.ball, input, dt, m.phase);
  }
  const ev = updateMatch(m, state.teams, state.ball, dt);
  if (ev === 'fulltime') whistleSound(3);
  else if (ev === 'home' || ev === 'away') { cheerSound(); whistleSound(1); }
  if (prevPhase === 'kickoff' && m.phase === 'play') whistleSound(1);
  prevPhase = m.phase;
  updateHUD();
  render(now);
  requestAnimationFrame(frame);
}

// --- Screenshot mode: one deterministic frame, no loop.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  shotMode = true;
  applyShot(state, shot);
  state.time = 1200;
  updateHUD();
  render(1200);
} else {
  requestAnimationFrame(frame);
}
// Exposed for play-testing (and for anyone curious): the live game state.
window.sunsetStrikers = state;

void shotMode;
