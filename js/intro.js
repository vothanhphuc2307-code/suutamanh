/* ==========================================================================
   Ufotable-Grade Opening Intro — Tanjiro Hinokami Kagura Multi-Stage Slash
   Stage 1 (0.00s): 全集中 Breathing Inhale Vortex + Kanji Slam
   Stage 2 (0.62s): Tanjiro Lunge + Blade Glint + Swirling Sun Aura
   Stage 3 (1.32s): Combo Slash #1 — Ukiyo-e Crimson Dragon Crescent
   Stage 4 (1.82s): Final Hinokami Diagonal Cleave + Impact Frame + 250 Sparks
   Stage 5 (2.58s): Molten Fissure Burn -> Screen Rips in Half!
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  H.createHinokamiIntro = function createHinokamiIntro(sfx = null) {
    const overlay = document.getElementById('hinokami-intro');
    const canvas = document.getElementById('intro-slash-canvas');
    const skipBtn = document.getElementById('intro-skip-btn');
    const tanjiroImg = overlay ? overlay.querySelector('.intro-tanjiro-img') : null;
    if (!overlay || !canvas) return { play: () => {}, finish: () => {} };

    const ctx = canvas.getContext('2d');
    let rafId = null;
    let timers = [];
    let isPlaying = false;
    let playRunId = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function clearAll() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    }

    const ALL_CLASSES = [
      'stage-breath',
      'stage-focus',
      'stage-slash-1',
      'stage-slash-2',
      'impact-flash',
      'shake-impact',
      'is-cleaving',
    ];

    function finishIntro() {
      playRunId++;
      clearAll();
      isPlaying = false;
      overlay.classList.remove(...ALL_CLASSES);
      overlay.classList.add('is-done');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('intro-locked');
      ctx.clearRect(0, 0, w, h);
    }

    function waitForArtwork(maxWaitMs = 700) {
      if (!tanjiroImg) return Promise.resolve();
      if (tanjiroImg.complete && tanjiroImg.naturalWidth > 0) {
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          clearTimeout(cap);
          tanjiroImg.removeEventListener('load', done);
          tanjiroImg.removeEventListener('error', done);
          resolve();
        };
        const cap = setTimeout(done, maxWaitMs);
        tanjiroImg.addEventListener('load', done, { once: true });
        tanjiroImg.addEventListener('error', done, { once: true });
      });
    }

    function play() {
      if (document.body.classList.contains('reduced-fx')) {
        finishIntro();
        return;
      }

      clearAll();
      const runId = ++playRunId;
      isPlaying = true;
      document.body.classList.add('intro-locked');
      overlay.setAttribute('aria-hidden', 'false');
      overlay.classList.remove('is-done', ...ALL_CLASSES);
      resizeCanvas();

      waitForArtwork(700).then(() => {
        if (runId !== playRunId || !isPlaying) return;
        startChoreography();
      });
    }

    function startChoreography() {
      resizeCanvas();
      const fx = H.fx;

      const sparks = [];
      const vortex = Array.from({ length: 72 }, (_, i) => ({
        angle: (i / 72) * Math.PI * 2,
        radius: Math.max(w, h) * (0.28 + Math.random() * 0.45),
        minR: Math.min(w, h) * (0.06 + Math.random() * 0.14),
        speed: 0.045 + Math.random() * 0.045,
        size: 1.6 + Math.random() * 3.2,
        hue: 10 + Math.random() * 38,
      }));

      const startTime = performance.now();
      let slash1At = 0;
      let slash2At = 0;
      let cleaveAt = 0;

      // Exact diagonal matching CSS clip-path: (0, 76%) -> (100%, 24%)
      function slash2Points() {
        return {
          p0: { x: -w * 0.08, y: h * 0.8 },
          p1: { x: w * 0.49, y: h * 0.44 },
          p2: { x: w * 1.08, y: h * 0.2 },
        };
      }

      // First combo slash: high sweeping crescent right -> left
      function slash1Points() {
        return {
          p0: { x: w * 1.06, y: h * 0.26 },
          p1: { x: w * 0.44, y: h * 0.72 },
          p2: { x: -w * 0.08, y: h * 0.44 },
        };
      }

      function spawnBurst(pt, count = 18, baseAngle = -0.45) {
        for (let i = 0; i < count; i++) {
          const a = baseAngle + (Math.random() - 0.5) * 2.6;
          const spd = 4 + Math.random() * 19;
          sparks.push({
            x: pt.x + (Math.random() - 0.5) * 32,
            y: pt.y + (Math.random() - 0.5) * 32,
            prevX: pt.x,
            prevY: pt.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - Math.random() * 2.5,
            life: 1,
            decay: 0.012 + Math.random() * 0.02,
            size: 2.2 + Math.random() * 5.2,
            hue: Math.random() < 0.42 ? 48 : 10 + Math.random() * 26,
            drag: 0.965,
            gravity: 0.09,
          });
        }
      }

      // 0.04s: Stage 1 — 全集中 Breathing Inhale & Kanji Stamp
      timers.push(
        setTimeout(() => {
          overlay.classList.add('stage-breath');
          if (sfx) sfx.playUnsheathe();
        }, 40)
      );

      // 0.72s: Stage 2 — Tanjiro surges into view with glowing Nichirin blade
      timers.push(
        setTimeout(() => {
          overlay.classList.add('stage-focus');
        }, 720)
      );

      // 1.55s: Stage 3 — Combo Slash #1 (Sweeping Ukiyo-e Fire Arc)
      timers.push(
        setTimeout(() => {
          slash1At = performance.now();
          overlay.classList.add('stage-slash-1');
          if (sfx) sfx.playHinokamiSlash(0.85);
        }, 1550)
      );

      // 2.15s: Stage 4 — Final Hinokami Kagura Diagonal Screen Cleave + Impact Frame!
      timers.push(
        setTimeout(() => {
          slash2At = performance.now();
          overlay.classList.add('stage-slash-2', 'impact-flash', 'shake-impact');
          if (sfx) sfx.playHinokamiSlash(1.25);
        }, 2150)
      );

      // 3.05s: Stage 5 — Screen literally cleaves apart along the glowing blade cut!
      timers.push(
        setTimeout(() => {
          cleaveAt = performance.now();
          overlay.classList.add('is-cleaving');
        }, 3050)
      );

      // 4.15s: Complete
      timers.push(setTimeout(finishIntro, 4150));

      function render(now) {
        if (!isPlaying) return;
        const elapsed = now - startTime;
        ctx.clearRect(0, 0, w, h);

        // 1. Swirling Breathing Inhale Vortex (0s – 1.85s)
        if (elapsed < 2200) {
          const inhaleT = Math.min(1, elapsed / 1300);
          const vortexAlpha = elapsed < 1750 ? Math.min(1, elapsed / 380) : Math.max(0, 1 - (elapsed - 1750) / 450);

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (const v of vortex) {
            v.angle += v.speed * (1 + inhaleT * 1.4);
            const curR = v.radius - (v.radius - v.minR) * Math.pow(inhaleT, 1.35);
            const ox = w * 0.5 + Math.cos(v.angle) * curR * 1.15;
            const oy = h * 0.5 + Math.sin(v.angle) * curR * 0.65;
            const tailX = w * 0.5 + Math.cos(v.angle - 0.16) * (curR + 12) * 1.15;
            const tailY = h * 0.5 + Math.sin(v.angle - 0.16) * (curR + 12) * 0.65;

            ctx.strokeStyle = `hsla(${v.hue}, 100%, 72%, ${vortexAlpha * 0.82})`;
            ctx.lineWidth = v.size;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(ox, oy);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 2. Anime Manga Radial Speedlines during Focus & Slashes
        if (elapsed > 680 && elapsed < 2700) {
          const spAlpha =
            elapsed < 1840
              ? 0.24 + 0.22 * Math.sin(elapsed * 0.01)
              : Math.max(0, 0.72 * (1 - (elapsed - 1840) / 860));
          fx.drawSpeedlines(ctx, w, h, spAlpha, elapsed, 'rgba(255, 198, 92, 0.65)');
        }

        // 3. Razor-Sharp Nichirin Blade Glint Flare before Slash #1
        if (elapsed > 860 && elapsed < 1340) {
          const gT = (elapsed - 860) / 480;
          const glintAlpha = Math.sin(gT * Math.PI);
          const gx = w * 0.62;
          const gy = h * 0.58;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.translate(gx, gy);
          ctx.rotate(-0.35);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 90 * glintAlpha);
          g.addColorStop(0, `rgba(255, 255, 240, ${glintAlpha})`);
          g.addColorStop(0.4, `rgba(255, 178, 36, ${glintAlpha * 0.7})`);
          g.addColorStop(1, 'rgba(230, 30, 30, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(-260 * glintAlpha, -4, 520 * glintAlpha, 8);
          ctx.fillRect(-4, -120 * glintAlpha, 8, 240 * glintAlpha);
          ctx.restore();
        }

        // 4. Combo Slash #1 — Sweeping Ukiyo-e Fire Crescent
        if (slash1At > 0) {
          const age1 = now - slash1At;
          const prog1 = Math.min(1, age1 / 280);
          const fade1 = age1 < 340 ? 1 : Math.max(0, 1 - (age1 - 340) / 520);
          if (fade1 > 0.01) {
            const { p0, p1, p2 } = slash1Points();
            const segs = 38;
            const lim = Math.max(3, Math.floor(segs * prog1));
            const pts = [];
            for (let i = 0; i <= lim; i++) pts.push(fx.quadPoint(p0, p1, p2, i / segs));
            fx.drawUkiyoFireArc(ctx, pts, { fade: fade1, scale: 0.92, time: elapsed, hueShift: 4 });
            if (prog1 < 1) spawnBurst(pts[pts.length - 1], 14, 2.6);
          }
        }

        // 5. Final Hinokami Diagonal Cleave + Dual Shockwaves + Burning Fissure Crack
        if (slash2At > 0) {
          const age2 = now - slash2At;
          const prog2 = Math.min(1, age2 / 260);
          const fade2 = cleaveAt ? Math.max(0, 1 - (now - cleaveAt) / 760) : 1;

          // Dual expanding crimson-gold shockwave rings
          fx.drawShockwave(ctx, w * 0.5, h * 0.5, Math.max(w, h) * 0.72, age2 / 700, 0.9);
          fx.drawShockwave(ctx, w * 0.5, h * 0.5, Math.max(w, h) * 0.52, (age2 - 80) / 620, 0.7);

          const { p0, p1, p2 } = slash2Points();
          const segs = 46;
          const lim = Math.max(3, Math.floor(segs * prog2));
          const pts = [];
          for (let i = 0; i <= lim; i++) pts.push(fx.quadPoint(p0, p1, p2, i / segs));

          if (fade2 > 0.01) {
            fx.drawUkiyoFireArc(ctx, pts, { fade: fade2, scale: 1.28, time: elapsed });

            // Molten glowing cleave fissure line matching exact CSS diagonal (0,76%)->(100%,24%)
            if (age2 > 180) {
              const fissAlpha = fade2 * Math.min(1, (age2 - 180) / 140);
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              ctx.beginPath();
              ctx.moveTo(0, h * 0.76);
              ctx.lineTo(w, h * 0.24);
              ctx.strokeStyle = `rgba(255, 250, 224, ${fissAlpha})`;
              ctx.lineWidth = 4.5 * fissAlpha;
              ctx.shadowColor = `rgba(255, 110, 0, ${fissAlpha})`;
              ctx.shadowBlur = 24;
              ctx.stroke();
              ctx.restore();
            }
          }

          if (prog2 < 1) {
            spawnBurst(pts[pts.length - 1], 24, -0.45);
          } else if (age2 < 780 && Math.random() < 0.85) {
            spawnBurst(fx.quadPoint(p0, p1, p2, Math.random()), 8, -0.45);
          }
        }

        // 6. Blazing Motion-Streak Sparks
        fx.updateAndDrawSparks(ctx, sparks);

        rafId = requestAnimationFrame(render);
      }

      rafId = requestAnimationFrame(render);
    }

    if (skipBtn) {
      skipBtn.addEventListener('click', finishIntro);
    }

    window.addEventListener('resize', () => {
      if (isPlaying) resizeCanvas();
    });

    return { play, finish: finishIntro };
  };
})();
