// Flight model and mission logic: throttle, pitch, banked turns, stall,
// fuel burn, terrain collision, ring passes and the Home Field landing.
import { MISSIONS, RUNWAY, terrainHeightAt } from './world.js';

export function newSortie() {
  return {
    mode: 'start', paused: false, camera: 'chase',
    plane: {
      x: -250, y: 300, z: 250, heading: 0, pitch: 0.04, roll: 0,
      speed: 58, throttle: 0.68, verticalSpeed: 0, rollInput: 0, yawInput: 0,
    },
    missionIndex: 0, rings: 0, score: 0, time: 0,
    fuel: 100, damage: 0, banner: '', bannerT: 0,
    crashReason: '', grade: '—', trail: [], trailTimer: 0, warned: false,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const approach = (v, target, rate, dt) => v + clamp(target - v, -rate * dt, rate * dt);

// Advance one frame. Returns an event name ('ring', 'landed', 'crashed',
// 'lowfuel') or null, so the caller can play sounds and show banners.
export function stepFlight(state, input, dt) {
  const plane = state.plane;
  state.time += dt;
  if (state.bannerT > 0) state.bannerT -= dt;

  plane.throttle = clamp(plane.throttle + input.throttle * dt * 0.55, 0, 1);
  plane.rollInput = input.roll; plane.yawInput = input.yaw;
  plane.roll = approach(plane.roll, input.roll * 0.95, 2.6, dt);
  plane.pitch = approach(plane.pitch, input.pitch * 0.44, 1.9, dt);

  const stalled = plane.speed < 34 && plane.y > 55;
  if (stalled) plane.pitch = approach(plane.pitch, -0.34, 1.4, dt);
  const targetSpeed = 16 + plane.throttle * 76 - Math.sin(plane.pitch) * 34 - (input.brake ? 22 : 0);
  plane.speed = approach(plane.speed, clamp(targetSpeed, 12, 96), 13, dt);
  plane.heading += Math.sin(plane.roll) * dt * 0.62 * clamp(plane.speed / 56, 0.5, 1.5)
    + input.yaw * dt * 0.22;
  plane.verticalSpeed = Math.sin(plane.pitch) * plane.speed - (stalled ? 9 : 0);
  plane.y = clamp(plane.y + plane.verticalSpeed * dt, 0, 1450);
  const groundSpeed = Math.cos(plane.pitch) * plane.speed;
  plane.x = clamp(plane.x + Math.sin(plane.heading) * groundSpeed * dt, -6200, 6200);
  plane.z = clamp(plane.z + Math.cos(plane.heading) * groundSpeed * dt, -3200, 9000);

  state.fuel = Math.max(0, state.fuel - dt * (0.34 + plane.throttle * 0.78));
  if (state.fuel <= 0) plane.throttle = approach(plane.throttle, 0, 0.5, dt);

  // Wingtip vapour trail at high throttle.
  state.trailTimer -= dt;
  if (plane.throttle > 0.55 && state.trailTimer <= 0) {
    state.trailTimer = 0.07;
    for (const side of [-1, 1]) {
      state.trail.push({
        x: plane.x + Math.cos(plane.heading) * side * 24, y: plane.y - 2,
        z: plane.z - Math.sin(plane.heading) * side * 24, r: 5, alpha: 0.34,
      });
    }
  }
  for (const puff of state.trail) { puff.r += dt * 16; puff.alpha -= dt * 0.22; puff.y += dt * 3; }
  state.trail = state.trail.filter((puff) => puff.alpha > 0);

  const mission = MISSIONS[state.missionIndex];
  if (mission && mission.kind === 'ring') {
    const dist = Math.hypot(plane.x - mission.x, plane.y - mission.y, plane.z - mission.z);
    if (dist < mission.r * 0.92) {
      const centred = Math.round((1 - dist / mission.r) * 500);
      state.score += 700 + centred + Math.round(plane.speed);
      state.rings++; state.missionIndex++;
      state.banner = `RING ${state.rings} CLEAR  +${700 + centred}`;
      state.bannerT = 2.6;
      return 'ring';
    }
  }

  const ground = Math.max(0, terrainHeightAt(plane.x, plane.z));
  if (plane.y <= ground + 9) {
    const onRunway = Math.abs(plane.x - RUNWAY.x) < RUNWAY.width / 2 + 14
      && Math.abs(plane.z - RUNWAY.z) < RUNWAY.length / 2;
    const gentle = plane.verticalSpeed > -7.5 && Math.abs(plane.roll) < 0.42;
    if (onRunway && gentle && plane.speed < 56 && state.missionIndex >= 3) {
      state.score += 1000 + Math.round(state.fuel) * 6 + Math.round(100 - state.damage) * 4;
      state.mode = 'done'; state.grade = gradeFor(state);
      plane.y = ground + 9;
      return 'landed';
    }
    if (onRunway && gentle && plane.speed < 56) {
      // A touch-and-go before the rings are done: bounce back into the air.
      plane.y = ground + 26; plane.pitch = 0.22; plane.speed = Math.max(plane.speed, 44);
      state.damage = Math.min(100, state.damage + 6);
      state.banner = 'TOUCH-AND-GO — FINISH THE RINGS FIRST';
      state.bannerT = 2.6;
      return 'bounce';
    }
    state.mode = 'crashed';
    state.crashReason = ground <= 1
      ? 'You ditched in the sea. Keep the nose up and the speed on.'
      : 'You flew into the island. Climb earlier over high ground.';
    state.grade = gradeFor(state);
    return 'crashed';
  }
  if (state.fuel < 22 && !state.warned) { state.warned = true; return 'lowfuel'; }
  return null;
}

export function gradeFor(state) {
  if (state.mode !== 'done') return state.rings >= 2 ? 'C — brave, bent' : 'D — back to school';
  if (state.score >= 4300 && state.damage < 12) return 'S — island ace';
  if (state.score >= 3800) return 'A — smooth operator';
  if (state.score >= 3300) return 'B — solid sortie';
  return 'C — home, mostly intact';
}
