// The player's seaplane, drawn large in chase view: wings, floats, a spinning
// propeller disc, lit navigation lights and a shadow on the water below.
import { terrainHeightAt } from './world.js';

export function drawAircraftShadow(ctx, plane, proj) {
  const groundY = Math.max(0, terrainHeightAt(plane.x, plane.z));
  const p = proj.project(plane.x + 30, groundY + 2, plane.z + 20, true);
  const heightAbove = Math.max(20, plane.y - groundY);
  const s = Math.max(18, 19000 / (heightAbove + 130));
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-plane.roll * 0.5);
  ctx.fillStyle = `rgba(4,40,60,${Math.max(0.08, 0.34 - heightAbove / 2600)})`;
  ctx.beginPath(); ctx.ellipse(0, 0, s * 2.1, s * 0.34, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.42, s * 1.15, 0, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawContrail(ctx, proj, trail) {
  for (const puff of trail) {
    const p = proj.project(puff.x, puff.y, puff.z);
    if (!p) continue;
    const r = Math.max(2, puff.r * p.scale);
    ctx.fillStyle = `rgba(255,255,255,${puff.alpha})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
  }
}

export function drawAircraft(ctx, plane, w, h, time) {
  const u = h / 720;
  const cx = w / 2, cy = h * 0.575 - plane.pitch * 46 * u;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.62);
  ctx.scale(u, u);
  const bob = Math.sin(time * 7) * 1.6;
  ctx.translate(0, bob);

  // Main wing: swept, cream with red tips and ailerons that answer the roll.
  const aileron = plane.rollInput * 13;
  for (const side of [-1, 1]) {
    const wing = ctx.createLinearGradient(0, -30, side * 330, 30);
    wing.addColorStop(0, '#fdf6e3'); wing.addColorStop(0.72, '#f3d9a4'); wing.addColorStop(1, '#d8433a');
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(side * 26, -34); ctx.lineTo(side * 318, 6); ctx.lineTo(side * 336, 30);
    ctx.lineTo(side * 300, 52); ctx.lineTo(side * 30, 34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,20,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#1565c0';
    ctx.beginPath(); ctx.moveTo(side * 196, 12); ctx.lineTo(side * 238, 20);
    ctx.lineTo(side * 232, 42); ctx.lineTo(side * 192, 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = side < 0 ? '#c62828' : '#2e7d32';
    ctx.beginPath(); ctx.arc(side * 328, 24, 8, 0, 7); ctx.fill();
    if (Math.sin(time * 6) > 0.55) { // strobe flash on the wingtips
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(side * 328, 24, 15, 0, 7); ctx.fill();
    }
    // Aileron surface, deflected by the pilot's roll input.
    ctx.fillStyle = '#e8c98f';
    ctx.beginPath();
    ctx.moveTo(side * 210, 40); ctx.lineTo(side * 298, 50 + side * aileron * 0.4);
    ctx.lineTo(side * 292, 62 + side * aileron * 0.4); ctx.lineTo(side * 206, 52);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Float and its struts: this is a seaplane, at home on the lagoon.
    ctx.strokeStyle = '#546e7a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(side * 92, 30); ctx.lineTo(side * 118, 96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 150, 34); ctx.lineTo(side * 126, 96); ctx.stroke();
    const floatGrad = ctx.createLinearGradient(0, 92, 0, 132);
    floatGrad.addColorStop(0, '#eceff1'); floatGrad.addColorStop(0.55, '#b0bec5'); floatGrad.addColorStop(1, '#d8433a');
    ctx.fillStyle = floatGrad;
    ctx.beginPath();
    ctx.moveTo(side * 96, 104); ctx.quadraticCurveTo(side * 122, 88, side * 152, 102);
    ctx.lineTo(side * 158, 122); ctx.quadraticCurveTo(side * 124, 140, side * 100, 126);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(38,50,56,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  }

  // Tailplane and fin with the Archipelago Flight sun badge.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#f3d9a4';
    ctx.beginPath();
    ctx.moveTo(side * 14, 96); ctx.lineTo(side * 128, 116); ctx.lineTo(side * 132, 134);
    ctx.lineTo(side * 16, 126); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d8433a';
    ctx.beginPath(); ctx.moveTo(side * 104, 112); ctx.lineTo(side * 128, 116);
    ctx.lineTo(side * 132, 134); ctx.lineTo(side * 102, 130); ctx.closePath(); ctx.fill();
  }
  const rudder = plane.yawInput * 10;
  ctx.fillStyle = '#d8433a';
  ctx.beginPath();
  ctx.moveTo(-6, 58); ctx.quadraticCurveTo(2, 6, 20, -6); ctx.lineTo(30, 66);
  ctx.lineTo(24 + rudder, 132); ctx.lineTo(-14, 132); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,20,20,0.5)'; ctx.stroke();
  ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(7, 58, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#1565c0';
  ctx.beginPath(); ctx.moveTo(-8, 72); ctx.quadraticCurveTo(7, 58, 22, 72);
  ctx.quadraticCurveTo(7, 82, -8, 72); ctx.fill();

  // Fuselage running away from the camera to the engine cowling.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#c9a86a'); body.addColorStop(0.28, '#fdf6e3');
  body.addColorStop(0.55, '#fffdf4'); body.addColorStop(1, '#b98d4f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-30, -118); ctx.quadraticCurveTo(-48, -30, -34, 70);
  ctx.quadraticCurveTo(-24, 128, 0, 138); ctx.quadraticCurveTo(24, 128, 34, 70);
  ctx.quadraticCurveTo(48, -30, 30, -118); ctx.quadraticCurveTo(0, -134, -30, -118);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,20,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#d8433a';
  ctx.beginPath(); ctx.moveTo(-40, 26); ctx.lineTo(40, 26); ctx.lineTo(36, 48); ctx.lineTo(-36, 48);
  ctx.closePath(); ctx.fill();

  // Canopy glass with the pilot's helmet inside.
  const glass = ctx.createLinearGradient(-30, -96, 30, -20);
  glass.addColorStop(0, '#b3e5fc'); glass.addColorStop(0.5, '#4fc3f7'); glass.addColorStop(1, '#01579b');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -52, 31, 52, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#37474f'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#8d5a33'; ctx.beginPath(); ctx.arc(0, -34, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#d8433a'; ctx.beginPath(); ctx.arc(0, -40, 16, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-13, -72, 8, 24, 0.35, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(38,50,56,0.65)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -104); ctx.lineTo(0, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-30, -52); ctx.lineTo(30, -52); ctx.stroke();

  // Engine cowling, exhausts and the blurred propeller disc ahead.
  ctx.fillStyle = '#37474f';
  ctx.beginPath(); ctx.ellipse(0, -122, 34, 24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd54f';
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 18, -122, 6, 0, 7); ctx.fill(); }
  const propAngle = time * (14 + plane.throttle * 46);
  ctx.save(); ctx.translate(0, -140);
  ctx.fillStyle = 'rgba(220,240,250,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 0, 118, 30, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(240,250,255,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 118, 30, 0, 0, 7); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const a = propAngle + i * Math.PI * 2 / 3;
    ctx.save(); ctx.rotate(a); ctx.scale(1, 0.26);
    ctx.fillStyle = 'rgba(38,50,56,0.82)';
    ctx.beginPath(); ctx.ellipse(58, 0, 58, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.ellipse(104, 0, 13, 12, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#d8433a'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3e0'; ctx.beginPath(); ctx.arc(-4, -4, 4, 0, 7); ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#37474f'; ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.fillText('AF-01', 0, 96);
  ctx.restore();
}
