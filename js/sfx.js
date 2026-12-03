/* ==========================================================================
   Procedural Web Audio SFX Engine — Nichirin Katana & Hinokami Sunfire
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  H.createHinokamiSfx = function createHinokamiSfx() {
    let ctx = null;
    let enabled = true;
    let gestureUnlocked = false;

    function hasUserActivation() {
      if (typeof navigator !== 'undefined' && navigator.userActivation) {
        return navigator.userActivation.hasBeenActive;
      }
      return gestureUnlocked;
    }

    function getOrCreateContext() {
      if (!enabled || !gestureUnlocked || !hasUserActivation()) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) ctx = new AudioCtx();
      return ctx;
    }

    function withRunningContext(callback) {
      const audioCtx = getOrCreateContext();
      if (!audioCtx) return;

      if (audioCtx.state === 'running') {
        callback(audioCtx);
        return;
      }

      if (audioCtx.state === 'suspended') {
        const requestedAt = performance.now();
        audioCtx
          .resume()
          .then(() => {
            if (enabled && audioCtx.state === 'running' && performance.now() - requestedAt < 250) {
              callback(audioCtx);
            }
          })
          .catch(() => {});
      }
    }

    function createNoiseBuffer(audioCtx, durationSec) {
      const sampleRate = audioCtx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * durationSec));
      const buffer = audioCtx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      return buffer;
    }

    function playUnsheathe() {
      withRunningContext((audioCtx) => {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc2.type = 'triangle';
        osc.frequency.setValueAtTime(1420, now);
        osc.frequency.exponentialRampToValueAtTime(3400, now + 0.38);
        osc2.frequency.setValueAtTime(2150, now);
        osc2.frequency.exponentialRampToValueAtTime(4200, now + 0.38);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.08, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc2.start(now);
        osc.stop(now + 0.5);
        osc2.stop(now + 0.5);
      });
    }

    function playHinokamiSlash(intensity = 1) {
      withRunningContext((audioCtx) => {
        const now = audioCtx.currentTime;
        const dur = 0.65 * intensity;

        const noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer(audioCtx, dur + 0.2);

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(240, now);
        filter.frequency.exponentialRampToValueAtTime(2600, now + 0.11);
        filter.frequency.exponentialRampToValueAtTime(300, now + dur);
        filter.Q.setValueAtTime(1.5, now);

        const noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0.001, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.25 * intensity, now + 0.065);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(audioCtx.destination);
        noise.start(now);
        noise.stop(now + dur + 0.05);

        const sub = audioCtx.createOscillator();
        const subGain = audioCtx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(150, now);
        sub.frequency.exponentialRampToValueAtTime(36, now + 0.3);

        subGain.gain.setValueAtTime(0.001, now);
        subGain.gain.exponentialRampToValueAtTime(0.28 * intensity, now + 0.025);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

        sub.connect(subGain);
        subGain.connect(audioCtx.destination);
        sub.start(now);
        sub.stop(now + 0.38);

        const ring = audioCtx.createOscillator();
        const ringGain = audioCtx.createGain();
        ring.type = 'triangle';
        ring.frequency.setValueAtTime(3100, now + 0.02);
        ring.frequency.exponentialRampToValueAtTime(1180, now + 0.26);

        ringGain.gain.setValueAtTime(0.0001, now + 0.02);
        ringGain.gain.exponentialRampToValueAtTime(0.085 * intensity, now + 0.045);
        ringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

        ring.connect(ringGain);
        ringGain.connect(audioCtx.destination);
        ring.start(now + 0.02);
        ring.stop(now + 0.3);
      });
    }

    function playChime(pitchHz = 659.25) {
      withRunningContext((audioCtx) => {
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
      });
    }

    function unlock() {
      gestureUnlocked = true;
      const audioCtx = getOrCreateContext();
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    }

    function isEnabled() {
      return enabled;
    }

    function toggle() {
      enabled = !enabled;
      if (enabled) {
        unlock();
        playChime(783.99);
      }
      return enabled;
    }

    const onFirstGesture = (e) => {
      if (e && e.isTrusted === false) return;
      unlock();
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
      window.removeEventListener('click', onFirstGesture, true);
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true, capture: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true, capture: true });
    window.addEventListener('click', onFirstGesture, { passive: true, capture: true });

    return { playUnsheathe, playHinokamiSlash, playChime, unlock, isEnabled, toggle };
  };
})();
