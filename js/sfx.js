/* ==========================================================================
   Procedural Web Audio SFX Engine — Nichirin Katana & Hinokami Sunfire
   Zero external audio dependencies; unlocks cleanly on user gesture.
   ========================================================================== */

export function createHinokamiSfx() {
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx, durationSec) {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // Deep resonant katana unsheathe + building solar flame
  function playUnsheathe() {
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;

    // Metallic Nichirin shimmer
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(1420, now);
    osc.frequency.exponentialRampToValueAtTime(3200, now + 0.35);
    osc2.frequency.setValueAtTime(2150, now);
    osc2.frequency.exponentialRampToValueAtTime(4100, now + 0.35);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.48);
    osc2.stop(now + 0.48);
  }

  // Explosive Hinokami Kagura Sun-Breathing slash + fire roar
  function playHinokamiSlash(intensity = 1) {
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;
    const dur = 0.62 * intensity;

    // 1. Filtered noise flame whoosh
    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(audioCtx, dur + 0.2);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.12);
    filter.frequency.exponentialRampToValueAtTime(320, now + dur);
    filter.Q.setValueAtTime(1.6, now);

    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.24 * intensity, now + 0.07);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.05);

    // 2. Sub-bass Taiko impact thump
    const sub = audioCtx.createOscillator();
    const subGain = audioCtx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.28);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.exponentialRampToValueAtTime(0.26 * intensity, now + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    sub.connect(subGain);
    subGain.connect(audioCtx.destination);
    sub.start(now);
    sub.stop(now + 0.36);

    // 3. High katana slice ring
    const ring = audioCtx.createOscillator();
    const ringGain = audioCtx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(2950, now + 0.02);
    ring.frequency.exponentialRampToValueAtTime(1180, now + 0.25);

    ringGain.gain.setValueAtTime(0.0001, now + 0.02);
    ringGain.gain.exponentialRampToValueAtTime(0.08 * intensity, now + 0.045);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    ring.connect(ringGain);
    ringGain.connect(audioCtx.destination);
    ring.start(now + 0.02);
    ring.stop(now + 0.3);
  }

  // Subtle Japanese pentatonic koto pluck for UI feedback
  function playChime(pitchHz = 659.25) {
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitchHz, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  function unlock() {
    ensureContext();
  }

  function isEnabled() {
    return enabled;
  }

  function toggle() {
    enabled = !enabled;
    if (enabled) {
      ensureContext();
      playChime(783.99);
    }
    return enabled;
  }

  // Unlock AudioContext on first user interaction so subsequent clicks have crisp SFX
  const onFirstGesture = () => {
    unlock();
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
  };
  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true });

  return {
    playUnsheathe,
    playHinokamiSlash,
    playChime,
    unlock,
    isEnabled,
    toggle,
  };
}
