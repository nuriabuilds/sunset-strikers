// Match state: the clock, the score, kickoff / goal / full-time phases and
// the lines the game says.
import { PITCH } from './pitch.js';
import { resetBall, updateBall } from './ball.js';
import { resetPositions } from './players.js';

export const MATCH_SECONDS = 120;

export function createMatch() {
  return {
    phase: 'kickoff', // kickoff | play | goal | over
    phaseT: 0,
    clock: MATCH_SECONDS,
    scoreHome: 0,
    scoreAway: 0,
    scorer: null,
    line: 'Welcome to the golden-hour cup. Move with WASD or arrows — Space passes, hold toward goal and Space shoots. Shift sprints (watch stamina).',
  };
}

export function kickoffReset(match, teams, ball, first = false) {
  resetPositions(teams);
  resetBall(ball);
  // The striker starts on the ball, so the player can pass at once.
  const fw = teams.home[4];
  fw.x = 606; fw.y = 400; fw.face = 0;
  match.phase = 'kickoff';
  match.phaseT = 0;
  if (first) match.line = 'Kickoff! Sunset Strikers in orange, Harbor Blues in blue. First to the final whistle wins the cup.';
}

function goalScored(match, teams, ball, side) {
  if (side === 'home') { match.scoreHome++; match.scorer = 'home'; }
  else { match.scoreAway++; match.scorer = 'away'; }
  match.phase = 'goal';
  match.phaseT = 0;
  const who = side === 'home' ? 'Sunset Strikers' : 'Harbor Blues';
  match.line = `GOAL! ${who} score — ${match.scoreHome}–${match.scoreAway}. The crowd is on its feet!`;
}

export function updateMatch(match, teams, ball, dt) {
  match.phaseT += dt;
  if (match.phase === 'kickoff') {
    if (match.phaseT > 1.0) { match.phase = 'play'; match.phaseT = 0; }
    return null;
  }
  if (match.phase === 'goal') {
    if (match.phaseT > 2.4) { kickoffReset(match, teams, ball); }
    return null;
  }
  if (match.phase === 'over') return null;
  // Play: the clock runs, the ball moves, a goal can happen.
  match.clock -= dt;
  const scored = updateBall(ball, dt);
  if (scored) {
    goalScored(match, teams, ball, scored);
    return scored;
  }
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = 'over';
    match.phaseT = 0;
    const h = match.scoreHome, a = match.scoreAway;
    match.line = h > a
      ? `FULL TIME — Sunset Strikers win ${h}–${a}! The golden-hour cup is theirs. Press R to play again.`
      : a > h
        ? `FULL TIME — Harbor Blues win ${a}–${h}. The Strikers will want revenge. Press R to play again.`
        : `FULL TIME — ${h}–${h}, all square under the sunset. A replay would settle it. Press R to play again.`;
    return 'fulltime';
  }
  return null;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `0${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawConfetti(ctx, t, seed) {
  // Deterministic confetti burst for goal celebrations.
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const colors = ['#ffd23f', '#ff6b35', '#2f7fe0', '#ffffff', '#ff8fb3', '#7CFC98'];
  for (let i = 0; i < 90; i++) {
    const x = 200 + rnd() * 880;
    const y0 = 60 + rnd() * 120;
    const fall = ((t / 14 + rnd() * 320) % 480);
    ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
    ctx.fillRect(x, y0 + fall, 6, 4);
  }
  void PITCH;
}
