// Keyboard and mouse controls. Arrow keys / WASD pitch and roll, Q and E yaw,
// Shift and Ctrl (or R and F) work the throttle, and holding the mouse steers
// toward the pointer. Enter starts, P pauses, M mutes, C swaps the camera.

export function createInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { down: false, x: 0, y: 0 };
  addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    keys.add(key);
    if (key === 'enter' || key === ' ') hooks.onConfirm();
    if (key === 'p') hooks.onPause();
    if (key === 'm') hooks.onMute();
    if (key === 'c') hooks.onCamera();
  });
  addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (event) => {
    mouse.down = true; setMouse(event); hooks.onConfirm();
  });
  addEventListener('pointerup', () => { mouse.down = false; });
  canvas.addEventListener('pointermove', setMouse);
  function setMouse(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  }
  return {
    // One frame of pilot intent, each axis in -1..1.
    read() {
      const has = (...names) => names.some((n) => keys.has(n));
      let pitch = (has('arrowup', 'w') ? 1 : 0) - (has('arrowdown', 's') ? 1 : 0);
      let roll = (has('arrowright', 'd') ? 1 : 0) - (has('arrowleft', 'a') ? 1 : 0);
      const yaw = (has('e') ? 1 : 0) - (has('q') ? 1 : 0);
      const throttle = (has('shift', 'r') ? 1 : 0) - (has('control', 'f') ? 1 : 0);
      if (mouse.down) {
        roll += Math.max(-1, Math.min(1, mouse.x * 1.6));
        pitch += Math.max(-1, Math.min(1, -mouse.y * 1.4));
      }
      const clamp = (v) => Math.max(-1, Math.min(1, v));
      return { pitch: clamp(pitch), roll: clamp(roll), yaw, throttle, brake: has('b') };
    },
  };
}
