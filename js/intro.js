/* ==========================================================================
   4-Pose Animated Tanjiro Sakuga Intro Choreography
   0.04s: 全集中 Breathing Inhale Vortex
   0.56s: Pose 1 — Crouch Unsheathe + Blade Hilt Glint Flare
   1.46s: Pose 2 — Mid-Air Explosive Lunge + Downward Ukiyo-e Fire Strike
   2.16s: Pose 3 — Full Hinokami Kagura Sun Dragon Diagonal Cleave + Impact Frame!
   3.08s: Pose 4 — Warrior Landing Follow-Through + Molten Fissure Crack
   3.85s: Violent Diagonal Screen Cleave Reveal!
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  H.createHinokamiIntro = function createHinokamiIntro(sfx = null) {
    const overlay = document.getElementById('hinokami-intro');
    const canvas = document.getElementById('intro-slash-canvas');
    const skipBtn = document.getElementById('intro-skip-btn');
    const poseImgs = overlay ? Array.from(overlay.querySelectorAll('.intro-tanjiro-img')) : [];
    const jpTagEl = overlay ? overlay.querySelector('.intro-jp-tag') : null;
    const viSubEl = overlay ? overlay.querySelector('.intro-vi-sub') : null;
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
      'pose-1',
      'pose-2',
      'pose-3',
      'pose-4',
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

    function waitForPoses(maxWaitMs = 900) {
      if (!poseImgs.length) return Promise.resolve();
      const pending = poseImgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise((res) => {
          img.addEventListener('load', res, { once: true });
          img.addEventListener('error', res, { once: true });
        });
      });
      return Promise.race([
        Promise.all(pending),
        new Promise((res) => setTimeout(res, maxWaitMs)),
      ]);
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
      if (jpTagEl) jpTagEl.textContent = '全集中 · 日の呼吸';
      if (viSubEl) viSubEl.textContent = 'Toàn Tập Trung · Rút Kiếm Nhật Luân';
      resizeCanvas();

      waitForPoses(900).then(() => {
        if (runId !== playRunId || !isPlaying) return;
        startSakugaChoreography();
      });
    }

    function startSakugaChoreography() {
      resizeCanvas();
      const fx = H.fx;

      const sparks = [];
      const vortex = Array.from({ length: 76 }, (_, i) => ({
        angle: (i / 76) * Math.PI * 2,
        radius: Math.max(w, h) * (0.28 + Math.random() * 0.46),
        minR: Math.min(w, h) * (0.05 + Math.random() * 0.14),
        speed: 0.048 + Math.random() * 0.045,
        size: 1.6 + Math.random() * 3.2,
        hue: 10 + Math.random() * 38,
      }));

      const startTime = performance.now();
      let pose1At = 0;
      let pose2At = 0;
      let pose3At = 0;
      let pose4At = 0;
      let cleaveAt = 0;

      // Pose 2 downward-left strike path (matches Pose 2's diagonal katana angle!)
      function lungeSlashPoints() {
        return {
          p0: { x: w * 0.92, y: h * 0.12 },
          p1: { x: w * 0.44, y: h * 0.46 },
          p2: { x: -w * 0.06, y: h * 0.88 },
        };
      }

      // Pose 3 final Hinokami diagonal cleave matching CSS clip-path (0,76%) -> (100%,24%)
      function finalCleavePoints() {
        return {
          p0: { x: -w * 0.08, y: h * 0.8 },
          p1: { x: w * 0.49, y: h * 0.44 },
          p2: { x: w * 1.08, y: h * 0.2 },
        };
      }

      function spawnBurst(pt, count = 18, baseAngle = -0.45) {
        for (let i = 0; i < count; i++) {
          const a = baseAngle + (Math.random() - 0.5) * 2.6;
          const spd = 4 + Math.random() * 20;
          sparks.push({
            x: pt.x + (Math.random() - 0.5) * 30,
            y: pt.y + (Math.random() - 0.5) * 30,
            prevX: pt.x,
            prevY: pt.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - Math.random() * 2.5,
            life: 1,
            decay: 0.013 + Math.random() * 0.02,
            size: 2.2 + Math.random() * 5.2,
            hue: Math.random() < 0.42 ? 48 : 10 + Math.random() * 26,
            drag: 0.965,
            gravity: 0.09,
          });
        }
      }

      // 0.04s: 全集中 Breathing Inhale
      timers.push(
        setTimeout(() => {
          overlay.classList.add('stage-breath');
        }, 40)
      );

      // 0.58s: POSE 1 — Tanjiro crouches & draws Nichirin blade (hilt glint!)
      timers.push(
        setTimeout(() => {
          pose1At = performance.now();
          overlay.classList.add('pose-1');
          if (sfx) sfx.playUnsheathe();
        }, 580)
      );

      // 1.48s: POSE 2 — Tanjiro explodes mid-air swinging fiery katana downward-left!
      timers.push(
        setTimeout(() => {
          pose2At = performance.now();
          overlay.classList.remove('pose-1');
          overlay.classList.add('pose-2');
          if (jpTagEl) jpTagEl.textContent = 'ヒノカミ神楽 · 烈日';
          if (viSubEl) viSubEl.textContent = 'Hơi Thở Mặt Trời · Bật Nhảy Lao Tới';
          if (sfx) sfx.playHinokamiSlash(0.9);
        }, 1480)
      );

      // 2.18s: POSE 3 — FULL HINOKAMI KAGURA SUN DRAGON CLEAVE + UFOTABLE IMPACT FRAME!
      timers.push(
        setTimeout(() => {
          pose3At = performance.now();
          overlay.classList.remove('pose-2');
          overlay.classList.add('pose-3', 'impact-flash', 'shake-impact');
          if (jpTagEl) jpTagEl.textContent = 'ヒノカミ神楽 · 円舞';
          if (viSubEl) viSubEl.textContent = 'Hỏa Thần Thần Lạc · Nhất Thức · Viên Vũ';
          if (sfx) sfx.playHinokamiSlash(1.3);
        }, 2180)
      );

      // 3.12s: POSE 4 — Warrior Landing Follow-Through + Glowing Diagonal Fissure Burn!
      timers.push(
        setTimeout(() => {
          pose4At = performance.now();
          overlay.classList.remove('pose-3', 'impact-flash', 'shake-impact');
          overlay.classList.add('pose-4');
          if (jpTagEl) jpTagEl.textContent = '日の呼吸 · 斬';
          if (viSubEl) viSubEl.textContent = 'Khai Mở Triển Lãm Biên Hòa – Đồng Nai 12A5';
        }, 3120)
      );

      // 3.88s: Screen Cleaves Violently in Half!
      timers.push(
        setTimeout(() => {
          cleaveAt = performance.now();
          overlay.classList.add('is-cleaving');
        }, 3880)
      );

      // 4.92s: Finish
      timers.push(setTimeout(finishIntro, 4920));

      function render(now) {
        if (!isPlaying) return;
        const elapsed = now - startTime;
        ctx.clearRect(0, 0, w, h);

        // 1. Swirling Inhale Fire Vortex (0s – 2.1s)
        if (elapsed < 2200) {
          const inhaleT = Math.min(1, elapsed / 1450);
          const vAlpha = elapsed < 1750 ? Math.min(1, elapsed / 350) : Math.max(0, 1 - (elapsed - 1750) / 450);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (const v of vortex) {
            v.angle += v.speed * (1 + inhaleT * 1.45);
            const curR = v.radius - (v.radius - v.minR) * Math.pow(inhaleT, 1.35);
            const ox = w * 0.5 + Math.cos(v.angle) * curR * 1.15;
            const oy = h * 0.5 + Math.sin(v.angle) * curR * 0.65;
            const tx = w * 0.5 + Math.cos(v.angle - 0.16) * (curR + 14) * 1.15;
            const ty = h * 0.5 + Math.sin(v.angle - 0.16) * (curR + 14) * 0.65;

            ctx.strokeStyle = `hsla(${v.hue}, 100%, 74%, ${vAlpha * 0.84})`;
            ctx.lineWidth = v.size;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(ox, oy);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 2. Pose 1 Unsheathe Hilt Glint Starburst (0.72s – 1.44s)
        if (pose1At > 0 && !pose2At) {
          const gAge = now - pose1At;
          const gT = Math.min(1, gAge / 720);
          const glint = Math.sin(gT * Math.PI);
          if (glint > 0.02) {
            const gx = w * 0.455;
            const gy = h * 0.505;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.translate(gx, gy);
            ctx.rotate(-0.18);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 110 * glint);
            g.addColorStop(0, `rgba(255, 255, 245, ${glint})`);
            g.addColorStop(0.35, `rgba(255, 195, 50, ${glint * 0.82})`);
            g.addColorStop(1, 'rgba(230, 30, 30, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(-310 * glint, -5, 620 * glint, 10);
            ctx.fillRect(-5, -140 * glint, 10, 280 * glint);
            ctx.restore();
            if (Math.random() < 0.65) spawnBurst({ x: gx, y: gy }, 3, 0);
          }
        }

        // 3. Manga Radial Speedlines during Pose 2 & Pose 3
        if (pose2At > 0 && !cleaveAt) {
          const spAlpha = pose4At
            ? Math.max(0, 0.55 * (1 - (now - pose4At) / 600))
            : 0.45 + 0.25 * Math.sin(elapsed * 0.015);
          fx.drawSpeedlines(ctx, w, h, spAlpha, elapsed, 'rgba(255, 198, 92, 0.68)');
        }

        // 4. Pose 2 Downward-Left Ukiyo-e Fire Lunge Slash
        if (pose2At > 0) {
          const age2 = now - pose2At;
          const prog2 = Math.min(1, age2 / 260);
          const fade2 = age2 < 380 ? 1 : Math.max(0, 1 - (age2 - 380) / 480);
          if (fade2 > 0.01) {
            const { p0, p1, p2 } = lungeSlashPoints();
            const segs = 38;
            const lim = Math.max(3, Math.floor(segs * prog2));
            const pts = [];
            for (let i = 0; i <= lim; i++) pts.push(fx.quadPoint(p0, p1, p2, i / segs));
            fx.drawUkiyoFireArc(ctx, pts, { fade: fade2, scale: 1.0, time: elapsed, hueShift: 6 });
            if (prog2 < 1) spawnBurst(pts[pts.length - 1], 16, 2.35);
          }
        }

        // 5. Pose 3 Final Hinokami Diagonal Cleave + Dual Shockwaves + Burning Fissure Crack
        if (pose3At > 0) {
          const age3 = now - pose3At;
          const prog3 = Math.min(1, age3 / 250);
          const fade3 = cleaveAt ? Math.max(0, 1 - (now - cleaveAt) / 760) : Math.max(0.45, 1 - age3 / 2200);

          fx.drawShockwave(ctx, w * 0.5, h * 0.5, Math.max(w, h) * 0.74, age3 / 680, 0.92);
          fx.drawShockwave(ctx, w * 0.5, h * 0.5, Math.max(w, h) * 0.54, (age3 - 85) / 600, 0.72);

          const { p0, p1, p2 } = finalCleavePoints();
          const segs = 46;
          const lim = Math.max(3, Math.floor(segs * prog3));
          const pts = [];
          for (let i = 0; i <= lim; i++) pts.push(fx.quadPoint(p0, p1, p2, i / segs));

          if (fade3 > 0.01) {
            const arcFade = pose4At ? fade3 * 0.55 : fade3;
            fx.drawUkiyoFireArc(ctx, pts, { fade: arcFade, scale: 1.32, time: elapsed });

            // Molten glowing cleave fissure line matching exact CSS diagonal (0,76%)->(100%,24%)
            if (age3 > 160) {
              const fissAlpha = (cleaveAt ? Math.max(0, 1 - (now - cleaveAt) / 680) : 1) * Math.min(1, (age3 - 160) / 140);
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              ctx.beginPath();
              ctx.moveTo(0, h * 0.76);
              ctx.lineTo(w, h * 0.24);
              ctx.strokeStyle = `rgba(255, 250, 224, ${fissAlpha})`;
              ctx.lineWidth = (pose4At ? 6.5 : 4.5) * fissAlpha;
              ctx.shadowColor = `rgba(255, 95, 0, ${fissAlpha})`;
              ctx.shadowBlur = 28;
              ctx.stroke();
              ctx.restore();
            }
          }

          if (prog3 < 1) {
            spawnBurst(pts[pts.length - 1], 26, -0.45);
          } else if (age3 < 1500 && Math.random() < 0.75) {
            spawnBurst(fx.quadPoint(p0, p1, p2, Math.random()), 6, -0.45);
          }
        }

        fx.updateAndDrawSparks(ctx, sparks);
        rafId = requestAnimationFrame(render);
      }

      rafId = requestAnimationFrame(render);
    }

    if (skipBtn) skipBtn.addEventListener('click', finishIntro);
    window.addEventListener('resize', () => {
      if (isPlaying) resizeCanvas();
    });

    return { play, finish: finishIntro };
  };
})();
