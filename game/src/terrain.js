// Sky, sea, islands, runway and target rings, drawn with a hand-rolled
// perspective projection from the chase camera behind the aircraft.
import { ISLANDS, RUNWAY, CLOUDS, seeded, terrainHeightAt } from './world.js';

export function makeProjector(plane, w, h) {
  const sinH = Math.sin(plane.heading), cosH = Math.cos(plane.heading);
  const cam = { x: plane.x - sinH * 58, y: plane.y + 24, z: plane.z - cosH * 58 };
  const horizon = h * 0.455 + plane.pitch * h * 0.85;
  const focal = h * 1.02;
  function project(wx, wy, wz, clampNear = false) {
    const dx = wx - cam.x, dz = wz - cam.z;
    let fwd = dx * sinH + dz * cosH;
    const right = dx * cosH - dz * sinH;
    if (fwd < 10) { if (!clampNear) return null; fwd = 10; }
    const scale = focal / fwd;
    return { x: w / 2 + right * scale, y: horizon + (cam.y - wy) * scale, scale, fwd };
  }
  return { project, cam, horizon, focal };
}

export function drawSky(ctx, plane, w, h, horizon, time) {
  const g = ctx.createLinearGradient(0, -h * 0.3, 0, horizon + h * 0.12);
  g.addColorStop(0, '#1d5fa8'); g.addColorStop(0.45, '#4f9fd8');
  g.addColorStop(0.8, '#a8dcf2'); g.addColorStop(1, '#e8f6e9');
  ctx.fillStyle = g; ctx.fillRect(-w * 0.4, -h * 0.5, w * 1.8, horizon + h * 0.62);
  // Sun, fixed in the north-east so it swings as the pilot turns.
  const rel = Math.atan2(Math.sin(0.65 - plane.heading), Math.cos(0.65 - plane.heading));
  if (Math.abs(rel) < 1.15) {
    const sx = w / 2 + Math.tan(rel) * h * 1.02, sy = horizon - h * 0.34;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, h * 0.30);
    glow.addColorStop(0, 'rgba(255,246,190,0.95)'); glow.addColorStop(0.18, 'rgba(255,226,140,0.55)');
    glow.addColorStop(1, 'rgba(255,226,140,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy, h * 0.30, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff7cf'; ctx.beginPath(); ctx.arc(sx, sy, h * 0.045, 0, 7); ctx.fill();
  }
  // High cirrus streaks.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const y = h * (0.06 + i * 0.045), x = ((seeded(i * 31) * 1.4 + time * 0.004 * (i % 3 + 1)) % 1.4 - 0.2) * w;
    ctx.lineWidth = 3 + i; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * 0.16, y - 6); ctx.stroke();
  }
}

export function drawOcean(ctx, plane, proj, w, h, time) {
  const horizon = proj.horizon;
  const g = ctx.createLinearGradient(0, horizon, 0, h * 1.25);
  g.addColorStop(0, '#7fd4d9'); g.addColorStop(0.12, '#2fa8c4');
  g.addColorStop(0.45, '#12749e'); g.addColorStop(1, '#0a4d78');
  ctx.fillStyle = g; ctx.fillRect(-w * 0.4, horizon, w * 1.8, h * 0.95);
  // Sun glitter path and a projected swell grid give the sea its speed.
  ctx.lineWidth = 1.4;
  const step = 420, range = 5200;
  const gx = Math.round(plane.x / step), gz = Math.round(plane.z / step);
  for (let i = -8; i <= 8; i++) {
    for (const vertical of [true, false]) {
      ctx.beginPath(); let pen = false;
      for (let j = -12; j <= 14; j++) {
        const wx = vertical ? (gx + i) * step : plane.x + j * step * 0.8;
        const wz = vertical ? plane.z + j * step * 0.8 : (gz + i) * step;
        const p = proj.project(wx, 0, wz);
        if (!p || p.y < horizon - 2 || p.y > h * 1.2) { pen = false; continue; }
        if (pen) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
        pen = true;
      }
      ctx.strokeStyle = 'rgba(220,250,255,0.09)'; ctx.stroke();
    }
  }
  for (let i = 0; i < 130; i++) {
    const wx = plane.x + (seeded(i * 17 + Math.floor(time * 2)) - 0.5) * range;
    const wz = plane.z + seeded(i * 41) * range * 0.8;
    const p = proj.project(wx, 0, wz);
    if (!p || p.y < horizon || p.y > h) continue;
    const len = Math.min(26, 900 * p.scale * 0.02 + 3);
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + seeded(i) * 0.22})`;
    ctx.beginPath(); ctx.moveTo(p.x - len / 2, p.y); ctx.lineTo(p.x + len / 2, p.y); ctx.stroke();
  }
}

function islandLayer(ctx, proj, isl, radiusScale, height, colour) {
  ctx.beginPath();
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const wobble = 1 + (seeded(isl.x + i * 3) - 0.5) * 0.16;
    const p = proj.project(isl.x + Math.cos(a) * isl.r * radiusScale * wobble, height,
      isl.z + Math.sin(a) * isl.r * radiusScale * wobble, true);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
}

function drawTreesAndHouses(ctx, proj, isl) {
  const centre = proj.project(isl.x, isl.peak * 0.4, isl.z);
  if (!centre || centre.fwd > 3400) return;
  for (let i = 0; i < 30; i++) {
    const a = seeded(isl.z + i * 7) * Math.PI * 2, rr = Math.sqrt(seeded(isl.x + i * 11)) * isl.r * 0.78;
    const wx = isl.x + Math.cos(a) * rr, wz = isl.z + Math.sin(a) * rr;
    const wy = terrainHeightAt(wx, wz);
    if (wy < 6) continue;
    const base = proj.project(wx, wy, wz), top = proj.project(wx, wy + 26, wz);
    if (!base || !top || base.fwd < 70) continue;
    const s = Math.max(2, base.y - top.y);
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = Math.max(1, s * 0.09);
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    ctx.fillStyle = i % 3 ? '#1e7a3c' : '#2e9e4f';
    ctx.beginPath(); ctx.arc(top.x, top.y - s * 0.22, s * 0.42, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(120,220,130,0.8)';
    ctx.beginPath(); ctx.arc(top.x - s * 0.14, top.y - s * 0.38, s * 0.2, 0, 7); ctx.fill();
  }
  if (isl.runway) {
    for (let i = 0; i < 7; i++) {
      const wx = isl.x + 190 + (i % 3) * 95, wz = isl.z - 320 + Math.floor(i / 3) * 150;
      drawBuilding(ctx, proj, wx, wz, 46, 30, 20, i % 2 ? '#f2e3c2' : '#e8b4a0', '#b5502f');
    }
    drawBuilding(ctx, proj, isl.x - 210, isl.z + 60, 90, 60, 34, '#cfd8dc', '#546e7a'); // hangar
    drawBuilding(ctx, proj, isl.x + 150, isl.z + 210, 34, 34, 74, '#eceff1', '#1565c0'); // tower
  }
  if (isl.name === 'Palm Cay') { // lighthouse on the point
    const base = proj.project(isl.x + isl.r * 0.55, 8, isl.z + isl.r * 0.4);
    const top = proj.project(isl.x + isl.r * 0.55, 96, isl.z + isl.r * 0.4);
    if (base && top) {
      const wd = Math.max(3, 13 * base.scale);
      ctx.fillStyle = '#fafafa'; ctx.fillRect(top.x - wd / 2, top.y, wd, base.y - top.y);
      ctx.fillStyle = '#d8433a';
      for (let i = 0; i < 3; i++) ctx.fillRect(top.x - wd / 2, top.y + (base.y - top.y) * (0.18 + i * 0.3), wd, (base.y - top.y) * 0.15);
      ctx.fillStyle = '#263238'; ctx.fillRect(top.x - wd * 0.7, top.y - wd * 0.8, wd * 1.4, wd * 0.8);
      ctx.fillStyle = '#ffe082'; ctx.beginPath(); ctx.arc(top.x, top.y - wd * 0.4, wd * 0.32, 0, 7); ctx.fill();
    }
  }
}

function drawBuilding(ctx, proj, wx, wz, wd, dep, ht, wall, roof) {
  const gy = Math.max(10, terrainHeightAt(wx, wz));
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) =>
    proj.project(wx + sx * wd / 2, gy, wz + sz * dep / 2, true));
  const top = proj.project(wx, gy + ht, wz, true);
  ctx.fillStyle = wall; ctx.beginPath();
  corners.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = roof; ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y - (corners[0].y - top.y) * 0.55);
  ctx.lineTo(top.x, top.y); ctx.lineTo(corners[2].x, corners[2].y - (corners[2].y - top.y) * 0.55);
  ctx.closePath(); ctx.fill();
}

export function drawIslands(ctx, plane, proj, time) {
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.x - plane.x, b.z - plane.z) - Math.hypot(a.x - plane.x, a.z - plane.z));
  for (const isl of sorted) {
    const dist = Math.hypot(isl.x - plane.x, isl.z - plane.z);
    if (dist > 9500) continue;
    // Foam ring, beach, then green terraces up to the peak.
    islandLayer(ctx, proj, isl, 1.09, 0, 'rgba(240,255,250,0.55)');
    islandLayer(ctx, proj, isl, 1.0, 3, '#eed9a0');
    islandLayer(ctx, proj, isl, 0.86, isl.peak * 0.16, isl.atoll ? '#57c785' : '#3da35d');
    if (isl.atoll) islandLayer(ctx, proj, isl, 0.52, isl.peak * 0.2, '#37c8c0');
    islandLayer(ctx, proj, isl, 0.62, isl.peak * 0.42, isl.volcano ? '#6d7c5f' : '#2c8a4b');
    islandLayer(ctx, proj, isl, 0.36, isl.peak * 0.72, isl.volcano ? '#7a6a58' : '#1f7040');
    const peak = proj.project(isl.x, isl.peak, isl.z, true);
    const left = proj.project(isl.x - isl.r * 0.36, isl.peak * 0.7, isl.z, true);
    const right = proj.project(isl.x + isl.r * 0.36, isl.peak * 0.7, isl.z, true);
    ctx.fillStyle = isl.volcano ? '#5d4a3a' : '#175c33';
    ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(peak.x, peak.y); ctx.lineTo(right.x, right.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath(); ctx.moveTo(peak.x, peak.y); ctx.lineTo(right.x, right.y);
    ctx.lineTo((peak.x + right.x) / 2, (peak.y + right.y) / 2); ctx.closePath(); ctx.fill();
    if (isl.volcano) {
      ctx.fillStyle = '#ff7043'; ctx.beginPath();
      ctx.ellipse(peak.x, peak.y + 3, Math.max(3, 26 * peak.scale), Math.max(1.5, 7 * peak.scale), 0, 0, 7); ctx.fill();
      for (let i = 0; i < 6; i++) { // drifting smoke puffs
        const t = (time * 0.06 + i / 6) % 1;
        const p = proj.project(isl.x + t * 260, isl.peak + 40 + t * 190, isl.z - t * 60);
        if (!p) continue;
        ctx.fillStyle = `rgba(240,240,240,${0.5 - t * 0.38})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, (16 + t * 60) * p.scale + 3, 0, 7); ctx.fill();
      }
    }
    drawTreesAndHouses(ctx, proj, isl);
  }
}

export function drawRunway(ctx, proj, time) {
  const { x, z, length, width } = RUNWAY, y = 16;
  const quad = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) =>
    proj.project(x + sx * width / 2, y, z + sz * length / 2, true));
  ctx.fillStyle = '#37474f'; ctx.beginPath();
  quad.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 2; ctx.stroke();
  // Threshold bars and centreline dashes.
  ctx.fillStyle = '#ffffff';
  for (let i = -2; i <= 2; i++) {
    const a = proj.project(x + i * 11 - 3, y + 1, z - length / 2 + 14, true);
    const b = proj.project(x + i * 11 + 3, y + 1, z - length / 2 + 70, true);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.lineWidth = Math.max(1.5, 5 * a.scale); ctx.strokeStyle = '#fff'; ctx.stroke();
  }
  for (let d = -length / 2 + 110; d < length / 2 - 40; d += 90) {
    const a = proj.project(x, y + 1, z + d, true), b = proj.project(x, y + 1, z + d + 44, true);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.lineWidth = Math.max(1.5, 4.5 * a.scale); ctx.stroke();
  }
  // Edge lights, PAPI boxes and a windsock.
  for (let d = -length / 2; d <= length / 2; d += 90) {
    for (const sx of [-1, 1]) {
      const p = proj.project(x + sx * (width / 2 + 7), y + 3, z + d);
      if (!p) continue;
      ctx.fillStyle = Math.floor(time * 2 + d / 90) % 2 ? '#ffd54f' : '#fff8e1';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, 3.4 * p.scale), 0, 7); ctx.fill();
    }
  }
  const sockBase = proj.project(x - 95, y, z - length / 2 + 60, true);
  const sockTop = proj.project(x - 95, y + 34, z - length / 2 + 60, true);
  ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sockBase.x, sockBase.y); ctx.lineTo(sockTop.x, sockTop.y); ctx.stroke();
  ctx.fillStyle = '#ff7043'; ctx.beginPath();
  ctx.moveTo(sockTop.x, sockTop.y); ctx.lineTo(sockTop.x + 30 * sockTop.scale + 6, sockTop.y + 5);
  ctx.lineTo(sockTop.x, sockTop.y + 9); ctx.closePath(); ctx.fill();
}

export function drawRing(ctx, proj, mission, index, plane, time, active) {
  const p = proj.project(mission.x, mission.y, mission.z);
  if (!p) return;
  const ground = proj.project(mission.x, 0, mission.z, true);
  ctx.strokeStyle = active ? 'rgba(255,213,79,0.35)' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2; ctx.setLineDash([8, 10]);
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(ground.x, ground.y); ctx.stroke();
  ctx.setLineDash([]);
  const r = Math.max(14, mission.r * p.scale);
  const pulse = 1 + Math.sin(time * 3.2) * 0.025;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(pulse, pulse * 0.97);
  const glow = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.35);
  glow.addColorStop(0, 'rgba(255,160,40,0)'); glow.addColorStop(0.78, active ? 'rgba(255,160,40,0.35)' : 'rgba(160,200,220,0.2)');
  glow.addColorStop(1, 'rgba(255,160,40,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, 7); ctx.fill();
  ctx.fillStyle = active ? 'rgba(255,214,120,0.13)' : 'rgba(200,230,240,0.10)';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.lineWidth = Math.max(5, r * 0.13);
  ctx.strokeStyle = active ? '#ff8f1f' : '#90a4ae';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
  ctx.lineWidth = Math.max(2, r * 0.045); ctx.strokeStyle = '#fff3e0';
  ctx.beginPath(); ctx.arc(0, 0, r * 1.045, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.955, 0, 7); ctx.stroke();
  for (let i = 0; i < 8; i++) { // pennant flags around the hoop
    const a = i / 8 * Math.PI * 2 + time * 0.25;
    const fx = Math.cos(a) * r, fy = Math.sin(a) * r;
    ctx.fillStyle = i % 2 ? '#ffd54f' : '#ef5350';
    ctx.beginPath(); ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(a) * r * 0.22, fy + Math.sin(a) * r * 0.22);
    ctx.lineTo(fx + Math.cos(a + 0.5) * r * 0.16, fy + Math.sin(a + 0.5) * r * 0.16);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (active) {
    const dist = Math.round(Math.hypot(mission.x - plane.x, mission.z - plane.z));
    const label = `RING ${index + 1} · ${dist} m`;
    ctx.font = `700 ${Math.max(13, Math.min(24, r * 0.24))}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(8,32,48,0.78)';
    roundRect(ctx, p.x - tw / 2 - 12, p.y - r - 44, tw + 24, 32, 9); ctx.fill();
    ctx.fillStyle = '#ffd54f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, p.x, p.y - r - 27);
  }
}

export function drawClouds(ctx, plane, proj, time) {
  const sorted = [...CLOUDS].sort((a, b) =>
    Math.hypot(b.x - plane.x, b.z - plane.z) - Math.hypot(a.x - plane.x, a.z - plane.z));
  for (const cloud of sorted) {
    const wx = cloud.x + ((time * cloud.drift) % 800);
    const p = proj.project(wx, cloud.y, cloud.z);
    if (!p || p.fwd < 260 || p.fwd > 9000) continue;
    const s = cloud.s * p.scale;
    if (s < 6) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (const [ox, oy, rr] of [[-0.55, 0.12, 0.5], [-0.2, -0.12, 0.68], [0.22, -0.2, 0.78], [0.6, 0.08, 0.52], [0, 0.2, 0.72]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s * 0.5, rr * s, rr * s * 0.52, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(180,215,235,0.55)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + s * 0.26, s * 0.85, s * 0.2, 0, 0, 7); ctx.fill();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
