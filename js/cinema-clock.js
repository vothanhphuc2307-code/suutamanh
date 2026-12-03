/* ==========================================================================
   Cinema Frame Pacer (24 / 30 / 60 FPS) & Adaptive 4K Performance Governor
   - Single synchronized master rAF loop (eliminates competing canvas loops)
   - Drift-free vblank-tolerant pacing so 30 FPS locks cleanly on 60/120/144Hz
   - Measures real frame work time & smoothly scales shader DPR to prevent lag
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  const STORAGE_KEY = 'hinokami-cinema-fps';
  const ALLOWED_FPS = [30, 24, 60];

  function loadInitialFps() {
    try {
      const saved = Number(window.localStorage.getItem(STORAGE_KEY));
      if (ALLOWED_FPS.includes(saved)) return saved;
    } catch {
      // Ignore storage errors (private mode / file://)
    }
    return 30; // Default: 30 FPS Cinematic 3D Live Wallpaper cadence
  }

  function createCinemaClock() {
    let targetFps = loadInitialFps();
    let frameInterval = targetFps >= 60 ? 0 : 1000 / targetFps;
    const subscribers = new Map();
    const fpsListeners = new Set();
    const qualityListeners = new Set();

    let rafId = null;
    let lastTickTime = 0;
    let nextTickTime = 0;
    let warmupStart = performance.now();
    let frameIndex = 0;

    // Telemetry & adaptive governor
    let measuredFps = targetFps;
    let fpsWindowStart = performance.now();
    let fpsWindowFrames = 0;
    let emaWorkMs = 4;
    let overloadFrames = 0;
    let headroomFrames = 0;
    let qualityScale = 1.0; // 1.0 (Ultra 4K) -> 0.85 (High) -> 0.72 (Smooth)

    function notifyQuality() {
      qualityListeners.forEach((cb) => {
        try {
          cb(qualityScale);
        } catch {
          // Isolate listener errors
        }
      });
    }

    function updateGovernor(workMs, now) {
      // Allow brief startup / resume warmup so one-time shader compile never falsely downgrades 4K
      if (now - warmupStart < 1200) return;

      emaWorkMs = emaWorkMs * 0.9 + workMs * 0.1;
      const budgetMs = targetFps === 24 ? 24 : targetFps === 30 ? 20 : 11;

      if (emaWorkMs > budgetMs) {
        overloadFrames++;
        headroomFrames = 0;
        if (overloadFrames >= 28) {
          overloadFrames = 0;
          const next = qualityScale > 0.9 ? 0.85 : qualityScale > 0.78 ? 0.72 : qualityScale;
          if (next !== qualityScale) {
            qualityScale = next;
            notifyQuality();
          }
        }
      } else if (emaWorkMs < budgetMs * 0.5) {
        headroomFrames++;
        overloadFrames = 0;
        if (headroomFrames >= 75 && qualityScale < 1.0) {
          headroomFrames = 0;
          qualityScale = qualityScale < 0.8 ? 0.85 : 1.0;
          notifyQuality();
        }
      } else {
        overloadFrames = Math.max(0, overloadFrames - 1);
      }
    }

    function loop(now) {
      if (document.hidden || subscribers.size === 0) {
        rafId = null;
        return;
      }

      if (!lastTickTime) {
        lastTickTime = now;
        nextTickTime = now;
      }

      // Drift-free phase accumulator:
      // - 24 FPS achieves exact 3:2 pulldown averaging 24.00 FPS on 60Hz (and exact 24 on 120/144Hz)
      // - 30 FPS locks at exact 30.00 FPS on 60/120/144Hz without beat-aliasing stutter
      const shouldRender = frameInterval <= 0 || now >= nextTickTime - 2.0;

      if (shouldRender) {
        const elapsed = now - lastTickTime;
        const dt = Math.min(0.08, Math.max(0.004, elapsed > 0 ? elapsed / 1000 : 1 / targetFps));
        lastTickTime = now;

        if (frameInterval > 0) {
          nextTickTime += frameInterval;
          // Re-sync cleanly if tab stalled or fell far behind
          if (nextTickTime < now - frameInterval * 1.5) {
            nextTickTime = now + frameInterval;
          }
        }

        frameIndex++;

        const workStart = performance.now();
        subscribers.forEach((fn) => {
          try {
            fn(now, dt, frameIndex);
          } catch {
            // Keep other render layers alive
          }
        });
        const workMs = performance.now() - workStart;
        updateGovernor(workMs, now);

        fpsWindowFrames++;
        const winElapsed = now - fpsWindowStart;
        if (winElapsed >= 1000) {
          measuredFps = Math.round((fpsWindowFrames * 1000) / winElapsed);
          fpsWindowFrames = 0;
          fpsWindowStart = now;
        }
      }

      rafId = requestAnimationFrame(loop);
    }

    function ensureRunning() {
      if (!rafId && !document.hidden && subscribers.size > 0) {
        lastTickTime = 0;
        nextTickTime = 0;
        rafId = requestAnimationFrame(loop);
      }
    }

    function subscribe(id, fn) {
      subscribers.set(id, fn);
      ensureRunning();
      return function unsubscribe() {
        subscribers.delete(id);
        if (subscribers.size === 0 && rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      };
    }

    function setTargetFps(fps) {
      const next = ALLOWED_FPS.includes(fps) ? fps : 30;
      targetFps = next;
      frameInterval = targetFps >= 60 ? 0 : 1000 / targetFps;
      lastTickTime = 0;
      nextTickTime = 0;
      measuredFps = targetFps;
      fpsWindowFrames = 0;
      fpsWindowStart = performance.now();
      overloadFrames = 0;
      try {
        window.localStorage.setItem(STORAGE_KEY, String(targetFps));
      } catch {
        // Ignore
      }
      fpsListeners.forEach((cb) => {
        try {
          cb(targetFps);
        } catch {
          // Ignore
        }
      });
      return targetFps;
    }

    function cycleFps() {
      const idx = ALLOWED_FPS.indexOf(targetFps);
      const next = ALLOWED_FPS[(idx + 1) % ALLOWED_FPS.length];
      return setTargetFps(next);
    }

    /**
     * Computes crisp 4K-safe DPR for WebGL/Canvas layers:
     * - Full sharpness on Retina / 4K up to 2x DPR
     * - Caps total shader pixel count cleanly to 4K budget (8.3M px)
     * - Applies adaptive qualityScale when GPU is busy
     */
    function getRenderDpr(width, height, maxDpr = 2) {
      const nativeDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      let dpr = nativeDpr * qualityScale;
      const maxPixels = 3840 * 2160;
      const pixels = Math.max(1, width * height * dpr * dpr);
      if (pixels > maxPixels) {
        dpr *= Math.sqrt(maxPixels / pixels);
      }
      return Math.max(0.75, dpr);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        lastTickTime = 0;
        nextTickTime = 0;
        warmupStart = performance.now();
        fpsWindowFrames = 0;
        fpsWindowStart = warmupStart;
        ensureRunning();
      }
    });

    return {
      subscribe,
      setTargetFps,
      cycleFps,
      getTargetFps: () => targetFps,
      getMeasuredFps: () => measuredFps,
      getQualityScale: () => qualityScale,
      getRenderDpr,
      onFpsChange: (cb) => {
        fpsListeners.add(cb);
        return () => fpsListeners.delete(cb);
      },
      onQualityChange: (cb) => {
        qualityListeners.add(cb);
        return () => qualityListeners.delete(cb);
      },
    };
  }

  H.clock = createCinemaClock();
})();
