// Pitch geometry and painting: a sunset street pitch with marked areas, two
// goals, stands and floodlights. All art is drawn code — no images.
export const PITCH = {
  x0: 60, y0: 90, x1: 1220, y1: 710,
  cx: 640, cy: 400,
  goalY0: 330, goalY1: 470, goalDepth: 34,
  w: 1280, h: 800,
};

// Deterministic crowd dots (seeded so every render matches).
const CROWD = [];
{
  let s = 1234567;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 420; i++) {
    const side = i % 2 === 0 ? 'top' : 'bottom';
    CROWD.push({
      x: 40 + rnd() * 1200,
      y: side === 'top' ? 8 + rnd() * 46 : 726 + rnd() * 56,
      c: ['#ffd23f', '#ff6b35', '#2f7fe0', '#ffffff', '#ff8fb3'][Math.floor(rnd() * 5)],
      r: 2 + rnd() * 2.5,
    });
  }
}

export function drawPitch(ctx, t) {
  // Sunset sky behind the pitch.
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.35, '#7597de');
  sky.addColorStop(0.55, '#ff9a5a');
  sky.addColorStop(0.7, '#3d1e4d');
  sky.addColorStop(1, '#1c0b2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // Low sun.
  const sun = ctx.createRadialGradient(640, 120, 4, 640, 120, 90);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.5, 'rgba(255, 150, 80, 0.45)');
  sun.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(500, 0, 280, 260);
  // Stands.
  ctx.fillStyle = '#241533';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillRect(0, 724, 1280, 76);
  ctx.fillRect(0, 64, 40, 660);
  ctx.fillRect(1240, 64, 40, 660);
  for (const d of CROWD) {
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floodlight glow, gently pulsing.
  const glow = 0.10 + 0.04 * Math.sin(t / 900);
  ctx.fillStyle = `rgba(255, 240, 200, ${glow})`;
  ctx.beginPath(); ctx.arc(90, 110, 130, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1190, 110, 130, 0, Math.PI * 2); ctx.fill();
  // Pitch stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3c';
    ctx.fillRect(PITCH.x0 + i * 116, PITCH.y0, 116, PITCH.y1 - PITCH.y0);
  }
  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x0, PITCH.y0, PITCH.x1 - PITCH.x0, PITCH.y1 - PITCH.y0);
  ctx.beginPath(); ctx.moveTo(PITCH.cx, PITCH.y0); ctx.lineTo(PITCH.cx, PITCH.y1); ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes.
  ctx.strokeRect(PITCH.x0, 250, 150, 300);
  ctx.strokeRect(PITCH.x1 - 150, 250, 150, 300);
  ctx.strokeRect(PITCH.x0, 310, 58, 180);
  ctx.strokeRect(PITCH.x1 - 58, 310, 58, 180);
  // Penalty spots.
  ctx.beginPath(); ctx.arc(PITCH.x0 + 108, PITCH.cy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(PITCH.x1 - 108, PITCH.cy, 4, 0, Math.PI * 2); ctx.fill();
  // Corner arcs.
  for (const [x, y, a0] of [[PITCH.x0, PITCH.y0, 0], [PITCH.x1, PITCH.y0, Math.PI / 2], [PITCH.x1, PITCH.y1, Math.PI], [PITCH.x0, PITCH.y1, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(x, y, 18, a0, a0 + Math.PI / 2); ctx.stroke();
  }
  // Goals: white frames with net, outside the pitch line.
  drawGoal(ctx, PITCH.x0, 'left');
  drawGoal(ctx, PITCH.x1, 'right');
}

function drawGoal(ctx, x, side) {
  const y0 = PITCH.goalY0, y1 = PITCH.goalY1, d = PITCH.goalDepth;
  const gx0 = side === 'left' ? x - d : x;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(gx0, y0, d, y1 - y0);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.strokeRect(gx0, y0, d, y1 - y0);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  for (let y = y0 + 14; y < y1; y += 14) { ctx.beginPath(); ctx.moveTo(gx0, y); ctx.lineTo(gx0 + d, y); ctx.stroke(); }
  for (let gx = gx0 + 11; gx < gx0 + d; gx += 11) { ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx, y1); ctx.stroke(); }
  ctx.fillStyle = '#fff';
  ctx.fillRect(x - 2, y0 - 4, 4, 8);
  ctx.fillRect(x - 2, y1 - 4, 4, 8);
}
