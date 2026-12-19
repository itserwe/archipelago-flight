// Archipelago Flight — entry point. Wires input, flight model, scenery,
// aircraft, HUD and sound into one requestAnimationFrame loop, and provides
// deterministic ?shot=1..4 scenes so screenshots are real renders of the game.
import { MISSIONS } from './world.js';
import { makeProjector, drawSky, drawOcean, drawIslands, drawRunway, drawRing, drawClouds } from './terrain.js';
import { drawAircraft, drawAircraftShadow, drawContrail } from './aircraft.js';
import { drawHud, drawStartPanel, drawEndPanel } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { newSortie, stepFlight } from './flight.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = createAudio();
let state = newSortie();
let muted = false;

const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) setupShotScene(Number(shotParam));

const input = createInput(canvas, {
  onConfirm() {
    audio.start();
    if (state.mode === 'start') { state.mode = 'fly'; announce('Takeoff. Fly through Ring 1.'); }
    else if (state.mode === 'done' || state.mode === 'crashed') {
      state = newSortie(); state.mode = 'fly'; announce('New sortie. Fly through Ring 1.');
    }
  },
  onPause() { if (state.mode === 'fly') state.paused = !state.paused; },
  onMute() { muted = audio.toggleMute(); announce(muted ? 'Sound off.' : 'Sound on.'); },
  onCamera() {
    state.camera = state.camera === 'chase' ? 'close' : 'chase';
    announce(state.camera === 'close' ? 'Close chase camera.' : 'Chase camera.');
  },
});

function announce(message) { status.textContent = message; }

function resize() {
  const dpr = Math.min(1.6, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = shotParam ? 12.5 : now / 1000;
  if (!shotParam && state.mode === 'fly' && !state.paused) {
    const event = stepFlight(state, input.read(), dt);
    if (event === 'ring') { audio.ring(); announce(state.banner); }
    if (event === 'landed') { audio.touchdown(); announce('Touchdown. Sortie complete.'); }
    if (event === 'crashed') { audio.crash(); announce(state.crashReason); }
    if (event === 'lowfuel') audio.warn();
    if (event === 'bounce') announce(state.banner);
  }
  audio.setEngine(state.plane.throttle, state.mode === 'fly' && !state.paused);
  render(time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function render(time) {
  const w = canvas.width, h = canvas.height, plane = state.plane;
  const proj = makeProjector(plane, w, h);
  ctx.save();
  // The world banks against the aircraft so a turn is felt, not just seen.
  ctx.translate(w / 2, h * 0.55);
  ctx.rotate(-plane.roll * 0.5);
  ctx.scale(1.09, 1.09);
  ctx.translate(-w / 2, -h * 0.55);
  drawSky(ctx, plane, w, h, proj.horizon, time);
  drawOcean(ctx, plane, proj, w, h, time);
  drawIslands(ctx, plane, proj, time);
  drawRunway(ctx, proj, time);
  MISSIONS.forEach((mission, i) => {
    if (mission.kind === 'ring' && i >= state.missionIndex) {
      drawRing(ctx, proj, mission, i, plane, time, i === state.missionIndex);
    }
  });
  drawAircraftShadow(ctx, plane, proj);
  drawContrail(ctx, proj, state.trail);
  drawClouds(ctx, plane, proj, time);
  ctx.restore();

  if (state.camera === 'close') {
    ctx.save();
    ctx.translate(w / 2, h * 0.62); ctx.scale(1.28, 1.28); ctx.translate(-w / 2, -h * 0.62);
    drawAircraft(ctx, plane, w, h, time);
    ctx.restore();
  } else {
    drawAircraft(ctx, plane, w, h, time);
  }
  drawHud(ctx, state, w, h);
  if (state.mode === 'start') drawStartPanel(ctx, w, h);
  if (state.mode === 'done' || state.mode === 'crashed') drawEndPanel(ctx, state, w, h);
}

// Fixed, honest scenes for the entry screenshots: same renderer, same HUD,
// with the aircraft placed mid-mission exactly as a player would see it.
function setupShotScene(shot) {
  state.mode = 'fly';
  const plane = state.plane;
  if (shot === 1) { // Cover: Ring 1 ahead over Palm Cay, full HUD lit.
    Object.assign(plane, { x: -560, y: 335, z: 300, heading: 0.06, pitch: 0.05, roll: -0.16, speed: 62, throttle: 0.72, verticalSpeed: 3 });
    Object.assign(state, { missionIndex: 0, score: 0, time: 18, fuel: 94, damage: 0 });
  } else if (shot === 2) { // Final approach to the Home Field runway.
    Object.assign(plane, { x: -380, y: 150, z: 4050, heading: 0.0, pitch: -0.1, roll: 0.05, speed: 43, throttle: 0.36, verticalSpeed: -4 });
    Object.assign(state, { missionIndex: 3, rings: 3, score: 2960, time: 84, fuel: 61, damage: 4 });
  } else if (shot === 3) { // Banking climb past Ember Peak toward Ring 3.
    Object.assign(plane, { x: -820, y: 540, z: 2680, heading: 0.16, pitch: 0.17, roll: 0.46, speed: 68, throttle: 0.86, verticalSpeed: 11 });
    Object.assign(state, { missionIndex: 2, rings: 2, score: 1980, time: 57, fuel: 76, damage: 2, banner: 'RING 2 CLEAR  +940', bannerT: 2 });
  } else { // Debrief on the runway after a completed sortie.
    Object.assign(plane, { x: 0, y: 25, z: 4920, heading: 0, pitch: 0.01, roll: 0, speed: 17, throttle: 0.1, verticalSpeed: 0 });
    Object.assign(state, { mode: 'done', missionIndex: 4, rings: 3, score: 4210, time: 97, fuel: 44, damage: 4, grade: 'A — smooth operator' });
  }
  for (let i = 1; i <= 9; i++) { // a short vapour trail behind the wings
    for (const side of [-1, 1]) {
      state.trail.push({ x: plane.x + side * 24, y: plane.y - 2 - i, z: plane.z - i * 34, r: 5 + i * 2.4, alpha: 0.3 - i * 0.026 });
    }
  }
}
