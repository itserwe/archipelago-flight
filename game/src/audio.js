// Procedural WebAudio: a puttering propeller engine, ring chimes and a
// touchdown thump. No audio files, everything is synthesised in code.

export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch { return false; }
  }
  function tone(freq, at, dur, type = 'sine', vol = 0.16) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime + at);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + at); osc.stop(ctx.currentTime + at + dur + 0.02);
  }
  return {
    start() { ensure(); },
    setEngine(throttle, flying) {
      if (!ctx || !engineOsc) return;
      const target = muted || !flying ? 0 : 0.028 + throttle * 0.05;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engineOsc.frequency.setTargetAtTime(52 + throttle * 74, ctx.currentTime, 0.12);
    },
    ring() { tone(880, 0, 0.35); tone(1318, 0.1, 0.45); tone(1760, 0.2, 0.5); },
    warn() { tone(220, 0, 0.18, 'square', 0.07); tone(220, 0.24, 0.18, 'square', 0.07); },
    touchdown() { tone(72, 0, 0.4, 'sine', 0.3); tone(523, 0.15, 0.4); tone(784, 0.3, 0.6); },
    crash() { tone(58, 0, 0.8, 'sawtooth', 0.24); tone(41, 0.08, 1.0, 'square', 0.16); },
    toggleMute() { muted = !muted; return muted; },
  };
}
