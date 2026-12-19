// The pilot's instruments: compass tape, speed and altitude tapes, a lit
// dashboard of round gauges, mission banner, minimap and the start/debrief
// panels. Everything is drawn big and high-contrast so it reads at a glance.
import { ISLANDS, MISSIONS, headingName } from './world.js';
import { roundRect } from './terrain.js';

const INK = '#eaf6ff', AMBER = '#ffd54f', PANEL = 'rgba(7,28,44,0.82)';

function panel(ctx, x, y, w, h, fill = PANEL) {
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(150,210,240,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, str, x, y, size, colour = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.shadowColor = 'rgba(0,20,40,0.45)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, state, w, h) {
  const plane = state.plane, u = h / 720;
  const knots = Math.round(plane.speed * 1.944);
  const feet = Math.max(0, Math.round(plane.y * 3.281));
  const headingDeg = ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
  const mission = MISSIONS[state.missionIndex];

  // Mission banner, top left.
  panel(ctx, 18 * u, 16 * u, 372 * u, 86 * u);
  text(ctx, 'ARCHIPELAGO FLIGHT', 36 * u, 38 * u, 21 * u, AMBER);
  text(ctx, mission ? `▸ ${mission.label}` : '▸ Sortie complete', 36 * u, 66 * u, 20 * u);
  text(ctx, `SCORE ${state.score}   TIME ${formatTime(state.time)}`, 36 * u, 90 * u, 16 * u, '#a9d6ee', 'left', 600);
  for (let i = 0; i < MISSIONS.length; i++) { // mission pips
    ctx.fillStyle = i < state.missionIndex ? '#69f0ae' : i === state.missionIndex ? AMBER : 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.arc((330 + i * 22) * u, 36 * u, 7 * u, 0, 7); ctx.fill();
  }

  drawCompass(ctx, headingDeg, w, u);
  drawMinimap(ctx, state, w, u);
  drawTape(ctx, 26 * u, h * 0.30, 104 * u, h * 0.34, knots, 20, 'SPEED', 'kt', '#69f0ae');
  drawTape(ctx, w - 130 * u, h * 0.30, 104 * u, h * 0.34, feet, 200, 'ALTITUDE', 'ft', '#4fc3f7');
  drawTargetArrow(ctx, state, w, h, u);
  drawDashboard(ctx, state, w, h, u, knots, feet, headingDeg);

  // Warnings a pilot must not miss.
  const warnings = [];
  if (state.mode === 'fly' && plane.speed < 34 && plane.y > 60) warnings.push(['STALL — nose down, add throttle', '#ff5252']);
  if (state.fuel < 22 && state.mode === 'fly') warnings.push(['LOW FUEL', '#ffb300']);
  if (state.damage > 55 && state.mode === 'fly') warnings.push(['AIRFRAME DAMAGE', '#ff7043']);
  warnings.forEach(([msg, colour], i) => {
    const tw = 430 * u;
    panel(ctx, w / 2 - tw / 2, (108 + i * 44) * u, tw, 38 * u, 'rgba(60,10,10,0.82)');
    text(ctx, `⚠ ${msg}`, w / 2, (128 + i * 44) * u, 20 * u, colour, 'center');
  });

  if (state.banner && state.bannerT > 0) {
    const bw = 560 * u;
    panel(ctx, w / 2 - bw / 2, h * 0.20, bw, 64 * u, 'rgba(10,60,40,0.88)');
    text(ctx, state.banner, w / 2, h * 0.20 + 33 * u, 30 * u, '#b9f6ca', 'center', 800);
  }
  if (state.paused) {
    panel(ctx, w / 2 - 170 * u, h * 0.4, 340 * u, 74 * u);
    text(ctx, 'PAUSED — P to resume', w / 2, h * 0.4 + 38 * u, 25 * u, AMBER, 'center');
  }
}

function drawCompass(ctx, headingDeg, w, u) {
  const cw = 430 * u, x = w / 2 - cw / 2, y = 16 * u;
  panel(ctx, x, y, cw, 62 * u);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 8 * u, y, cw - 16 * u, 62 * u); ctx.clip();
  for (let d = -50; d <= 50; d += 10) {
    const deg = Math.round((headingDeg + d) / 10) * 10;
    const px = w / 2 + (deg - headingDeg) * 3.4 * u;
    const norm = ((deg % 360) + 360) % 360;
    const major = norm % 45 === 0;
    ctx.strokeStyle = major ? AMBER : 'rgba(200,230,250,0.6)'; ctx.lineWidth = major ? 3 : 1.6;
    ctx.beginPath(); ctx.moveTo(px, y + 34 * u); ctx.lineTo(px, y + (major ? 48 : 43) * u); ctx.stroke();
    if (major) text(ctx, headingName(norm), px, y + 20 * u, 19 * u, norm === 0 ? '#ff8a65' : INK, 'center', 800);
    else if (norm % 30 === 0) text(ctx, String(norm / 10).padStart(2, '0'), px, y + 20 * u, 14 * u, '#a9d6ee', 'center', 600);
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(w / 2 - 9 * u, y + 54 * u); ctx.lineTo(w / 2 + 9 * u, y + 54 * u);
  ctx.lineTo(w / 2, y + 66 * u); ctx.closePath(); ctx.fill();
  text(ctx, `${String(Math.round(headingDeg)).padStart(3, '0')}° ${headingName(headingDeg)}`, w / 2 + cw / 2 - 62 * u, y + 31 * u, 19 * u, AMBER, 'center', 800);
}

function drawMinimap(ctx, state, w, u) {
  const mw = 178 * u, mh = 178 * u, x = w - mw - 18 * u, y = 16 * u;
  panel(ctx, x, y, mw, mh, 'rgba(6,42,66,0.85)');
  ctx.save(); ctx.beginPath(); roundRect(ctx, x, y, mw, mh, 12 * u); ctx.clip();
  const toMap = (wx, wz) => [x + mw / 2 + wx / 46 * u, y + mh - 18 * u - (wz + 600) / 46 * u];
  for (const isl of ISLANDS) {
    const [ix, iy] = toMap(isl.x, isl.z);
    ctx.fillStyle = isl.runway ? '#8bc34a' : '#43a047';
    ctx.beginPath(); ctx.arc(ix, iy, Math.max(3, isl.r / 46 * u), 0, 7); ctx.fill();
    ctx.strokeStyle = '#eed9a0'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  const mission = MISSIONS[state.missionIndex];
  if (mission) {
    const [mx, my] = toMap(mission.x, mission.z);
    ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(mx, my, 9 * u, 0, 7); ctx.stroke();
    ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(mx, my, 3 * u, 0, 7); ctx.fill();
  }
  const [px, py] = toMap(state.plane.x, state.plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -11 * u); ctx.lineTo(8 * u, 9 * u); ctx.lineTo(0, 4 * u);
  ctx.lineTo(-8 * u, 9 * u); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.restore();
  text(ctx, 'N ↑', x + 30 * u, y + 20 * u, 16 * u, '#a9d6ee', 'center', 800);
}

function drawTape(ctx, x, y, tw, th, value, step, label, unit, colour) {
  const u = th / 245;
  panel(ctx, x, y, tw, th);
  text(ctx, label, x + tw / 2, y + 22 * u, 15 * u, '#a9d6ee', 'center', 800);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y + 36 * u, tw, th - 72 * u); ctx.clip();
  const base = Math.round(value / step) * step;
  for (let d = -2; d <= 2; d++) {
    const v = base + d * step;
    if (v < 0) continue;
    const py = y + th / 2 - (v - value) / step * 34 * u;
    ctx.strokeStyle = 'rgba(200,230,250,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + tw * 0.62, py); ctx.lineTo(x + tw * 0.86, py); ctx.stroke();
    text(ctx, String(v), x + tw * 0.34, py, 16 * u, '#cfe9f7', 'center', 600);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(5,20,32,0.95)';
  roundRect(ctx, x + 8 * u, y + th / 2 - 24 * u, tw - 16 * u, 48 * u, 8 * u); ctx.fill();
  ctx.strokeStyle = colour; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, String(value), x + tw / 2, y + th / 2 - 4 * u, 27 * u, colour, 'center', 800);
  text(ctx, unit, x + tw / 2, y + th / 2 + 16 * u, 13 * u, '#a9d6ee', 'center', 700);
}

function drawTargetArrow(ctx, state, w, h, u) {
  const mission = MISSIONS[state.missionIndex];
  if (!mission || state.mode !== 'fly') return;
  const bearing = Math.atan2(mission.x - state.plane.x, mission.z - state.plane.z);
  let rel = bearing - state.plane.heading;
  rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  const dist = Math.round(Math.hypot(mission.x - state.plane.x, mission.z - state.plane.z));
  const x = w / 2 + Math.sin(rel) * 300 * u, y = h * 0.16;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rel);
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(0, -20 * u); ctx.lineTo(15 * u, 14 * u); ctx.lineTo(0, 5 * u);
  ctx.lineTo(-15 * u, 14 * u); ctx.closePath(); ctx.fill(); ctx.restore();
  text(ctx, `${dist} m`, x, y + 36 * u, 17 * u, AMBER, 'center', 800);
}

function gauge(ctx, cx, cy, r, fraction, label, value, colour) {
  const u = r / 52;
  const face = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#2c4256'); face.addColorStop(1, '#0b1c2a');
  ctx.fillStyle = face; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 3 * u; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,213,79,0.85)'; ctx.lineWidth = 1.6 * u;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.92, 0, 7); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i > 8 ? '#ff7043' : '#cfd8dc'; ctx.lineWidth = (i % 5 === 0 ? 3 : 1.6) * u;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.74, cy + Math.sin(a) * r * 0.74);
    ctx.lineTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86); ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 4.4 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * r * 0.16, cy - Math.sin(a) * r * 0.16);
  ctx.lineTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72); ctx.stroke();
  ctx.fillStyle = '#eceff1'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.11, 0, 7); ctx.fill();
  text(ctx, label, cx, cy + r * 0.52, 12.5 * u, '#a9d6ee', 'center', 800);
  text(ctx, value, cx, cy + r * 0.76, 15 * u, '#ffffff', 'center', 800);
}

function drawDashboard(ctx, state, w, h, u, knots, feet, headingDeg) {
  const dh = 138 * u, y = h - dh;
  const grad = ctx.createLinearGradient(0, y, 0, h);
  grad.addColorStop(0, 'rgba(38,50,56,0.94)'); grad.addColorStop(0.14, 'rgba(18,32,44,0.97)');
  grad.addColorStop(1, 'rgba(8,18,28,0.99)');
  ctx.fillStyle = grad; ctx.fillRect(0, y, w, dh);
  ctx.fillStyle = '#8d6e63'; ctx.fillRect(0, y, w, 5 * u);
  ctx.fillStyle = 'rgba(255,213,79,0.25)'; ctx.fillRect(0, y + 5 * u, w, 2 * u);
  const cy = y + dh * 0.52, r = 54 * u, gap = 132 * u, startX = w / 2 - gap * 2;
  gauge(ctx, startX, cy, r, knots / 220, 'SPEED kt', String(knots), '#69f0ae');
  gauge(ctx, startX + gap, cy, r, (feet % 1000) / 1000, 'ALT ft', String(feet), '#4fc3f7');
  gauge(ctx, startX + gap * 2, cy, r, headingDeg / 360, 'HEADING', `${String(Math.round(headingDeg)).padStart(3, '0')}°`, AMBER);
  gauge(ctx, startX + gap * 3, cy, r, state.fuel / 100, 'FUEL', `${Math.round(state.fuel)}%`, state.fuel < 22 ? '#ff7043' : '#ffb300');
  gauge(ctx, startX + gap * 4, cy, r, state.plane.throttle, 'THROTTLE', `${Math.round(state.plane.throttle * 100)}%`, '#ff8a65');
  // Damage and vertical-speed readouts flank the gauges.
  text(ctx, 'HULL', 66 * u, y + 34 * u, 15 * u, '#a9d6ee', 'center', 800);
  panel(ctx, 24 * u, y + 52 * u, 168 * u, 22 * u, 'rgba(255,255,255,0.14)');
  ctx.fillStyle = state.damage > 55 ? '#ff5252' : '#69f0ae';
  roundRect(ctx, 27 * u, y + 55 * u, 162 * u * Math.max(0, 1 - state.damage / 100), 16 * u, 6 * u); ctx.fill();
  text(ctx, `${Math.max(0, Math.round(100 - state.damage))}%`, 108 * u, y + 96 * u, 19 * u, INK, 'center', 800);
  const vs = Math.round(state.plane.verticalSpeed * 196.85);
  text(ctx, 'VERT SPEED', w - 96 * u, y + 34 * u, 15 * u, '#a9d6ee', 'center', 800);
  text(ctx, `${vs >= 0 ? '+' : ''}${vs}`, w - 96 * u, y + 66 * u, 28 * u, vs < -700 ? '#ff7043' : '#69f0ae', 'center', 800);
  text(ctx, 'ft/min', w - 96 * u, y + 96 * u, 14 * u, '#a9d6ee', 'center', 700);
}

export function drawStartPanel(ctx, w, h) {
  const u = h / 720, pw = 640 * u, ph = 430 * u, x = w / 2 - pw / 2, y = h * 0.13;
  panel(ctx, x, y, pw, ph, 'rgba(6,30,50,0.88)');
  text(ctx, '✈ ARCHIPELAGO FLIGHT', w / 2, y + 52 * u, 44 * u, AMBER, 'center', 800);
  text(ctx, 'Thread three rings over the islands, then land at Home Field.', w / 2, y + 96 * u, 20 * u, INK, 'center', 600);
  const lines = [
    ['↑ ↓ / W S', 'pitch'], ['← → / A D', 'bank & turn'], ['Q / E', 'rudder'],
    ['Shift / Ctrl', 'throttle'], ['Hold mouse', 'steer'], ['B', 'brake · P pause · C camera'],
  ];
  lines.forEach(([key, what], i) => {
    const ly = y + (140 + i * 34) * u;
    text(ctx, key, x + 210 * u, ly, 19 * u, '#8be9fd', 'right', 800);
    text(ctx, what, x + 232 * u, ly, 19 * u, INK, 'left', 600);
  });
  ctx.fillStyle = '#2e9e4f'; roundRect(ctx, w / 2 - 170 * u, y + ph - 76 * u, 340 * u, 52 * u, 14 * u); ctx.fill();
  text(ctx, '▶  PRESS ENTER TO FLY', w / 2, y + ph - 49 * u, 23 * u, '#ffffff', 'center', 800);
}

export function drawEndPanel(ctx, state, w, h) {
  const u = h / 720, pw = 620 * u, ph = 438 * u, x = w / 2 - pw / 2, y = h * 0.10;
  const won = state.mode === 'done';
  panel(ctx, x, y, pw, ph, won ? 'rgba(8,52,36,0.90)' : 'rgba(58,16,16,0.90)');
  text(ctx, won ? '🏆 SORTIE COMPLETE' : '💥 AIRCRAFT DOWN', w / 2, y + 54 * u, 42 * u, won ? '#b9f6ca' : '#ffcdd2', 'center', 800);
  text(ctx, won ? 'Touchdown at Home Field — the islands salute you.' : state.crashReason, w / 2, y + 98 * u, 20 * u, INK, 'center', 600);
  const rows = [
    ['Rings threaded', `${state.rings} / 3`], ['Score', String(state.score)],
    ['Flight time', formatTime(state.time)], ['Fuel remaining', `${Math.round(state.fuel)}%`],
    ['Hull remaining', `${Math.max(0, Math.round(100 - state.damage))}%`],
    ['Pilot grade', state.grade],
  ];
  rows.forEach(([k, v], i) => {
    const ly = y + (146 + i * 36) * u;
    text(ctx, k, x + 300 * u, ly, 20 * u, '#a9d6ee', 'right', 600);
    text(ctx, v, x + 326 * u, ly, 21 * u, '#ffffff', 'left', 800);
  });
  ctx.fillStyle = '#1565c0'; roundRect(ctx, w / 2 - 180 * u, y + ph - 72 * u, 360 * u, 50 * u, 14 * u); ctx.fill();
  text(ctx, '↻  PRESS ENTER TO FLY AGAIN', w / 2, y + ph - 46 * u, 22 * u, '#ffffff', 'center', 800);
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
