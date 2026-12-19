// The archipelago: islands, the runway, clouds and the mission route.
// World units are metres. x runs east, z runs north, y is altitude.

export const ISLANDS = [
  { name: 'Palm Cay',    x: -650, z:  500, r: 620, peak: 95,  hue: 0 },
  { name: 'Turtle Isle', x:  900, z: 1500, r: 760, peak: 150, hue: 1 },
  { name: 'Ember Peak',  x: -1500, z: 2900, r: 880, peak: 430, hue: 2, volcano: true },
  { name: 'Lagoon Atoll',x:  650, z: 3400, r: 700, peak: 70,  hue: 3, atoll: true },
  { name: 'Home Field',  x:    0, z: 5200, r: 1050, peak: 120, hue: 1, runway: true },
  { name: 'Far Shoal',   x: -2400, z: 1200, r: 520, peak: 60, hue: 0 },
  { name: 'East Reef',   x:  2500, z: 2600, r: 640, peak: 110, hue: 3 },
  { name: 'Northwatch',  x:  1700, z: 5600, r: 820, peak: 240, hue: 2 },
  { name: 'South Sand',  x: -900, z: -1400, r: 700, peak: 80, hue: 0 },
  { name: 'Gull Rock',   x:  1900, z: -500, r: 430, peak: 130, hue: 1 },
];

export const RUNWAY = { x: 0, z: 5200, heading: 0, length: 900, width: 64 };

// The sortie: three rings threaded between islands, then home to land.
export const MISSIONS = [
  { kind: 'ring', label: 'Ring 1 · Palm Cay gap',   x: -250, z: 1150, y: 300, r: 95 },
  { kind: 'ring', label: 'Ring 2 · Turtle climb',   x:  520, z: 2250, y: 430, r: 90 },
  { kind: 'ring', label: 'Ring 3 · Ember shoulder', x: -420, z: 3600, y: 520, r: 85 },
  { kind: 'land', label: 'Land · Home Field 36',    x: RUNWAY.x, z: RUNWAY.z - 250, y: 40, r: 150 },
];

export const CLOUDS = Array.from({ length: 46 }, (_, i) => {
  const a = seeded(i * 7 + 1), b = seeded(i * 13 + 5), c = seeded(i * 29 + 3);
  return { x: -3600 + a * 7200, z: -1600 + b * 8200, y: 620 + c * 420, s: 130 + seeded(i * 3) * 240, drift: 2 + c * 4 };
});

// Deterministic 0..1 from an integer seed, so scenery never flickers.
export function seeded(n) {
  let t = (n * 2654435761) >>> 0;
  t ^= t >> 15; t = Math.imul(t, 2246822519) >>> 0; t ^= t >> 13;
  return (t >>> 0) / 4294967296;
}

// Ground height under a point: a smooth cone per island, sea level elsewhere.
export function terrainHeightAt(x, z) {
  let h = 0;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d < isl.r) {
      const t = 1 - d / isl.r;
      h = Math.max(h, isl.peak * t * t * (3 - 2 * t));
    }
  }
  // The runway shelf is flattened so a landing there is fair.
  const rd = Math.hypot(x - RUNWAY.x, z - RUNWAY.z);
  if (rd < 620) h = Math.min(h, 14 + Math.max(0, rd - 430) * 0.08);
  return h;
}

export function headingName(deg) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
