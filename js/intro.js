/* ==========================================================================
   Choreographed Opening Intro — Tanjiro Hinokami Kagura (Sun Breathing) Slash
   ========================================================================== */

export function createHinokamiIntro(sfx = null) {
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

  function finishIntro() {
    playRunId++;
    clearAll();
    isPlaying = false;
    overlay.classList.remove(
      'stage-focus',
      'stage-slash',
      'flash-bang',
      'shake-impact',
      'is-cleaving'
    );
    overlay.classList.add('is-done');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('intro-locked', 'force-intro-motion');
    ctx.clearRect(0, 0, w, h);
  }

  function waitForArtwork(maxWaitMs = 650) {
    if (!tanjiroImg) return Promise.resolve();
    if (tanjiroImg.complete && tanjiroImg.naturalWidth > 0) {
      return typeof tanjiroImg.decode === 'function'
        ? Promise.race([tanjiroImg.decode().catch(() => {}), new Promise((r) => setTimeout(r, 150))])
        : Promise.resolve();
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

  function play(options = {}) {
    const force = Boolean(options.force);
    const reducedMotion =
      !force && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    clearAll();
    const runId = ++playRunId;
    isPlaying = true;
    document.body.classList.add('intro-locked');
    if (force) {
      document.body.classList.add('force-intro-motion');
    } else {
      document.body.classList.remove('force-intro-motion');
    }

    overlay.setAttribute('aria-hidden', 'false');
    overlay.classList.remove(
      'is-done',
      'stage-focus',
      'stage-slash',
      'flash-bang',
      'shake-impact',
      'is-cleaving'
    );

    resizeCanvas();

    // Gentle reduced-motion sequence on auto-play: still showcases Tanjiro + clean Sun Breathing
    // slash line without camera shake or bright strobe flash (explicit Replay plays full motion!)
    if (reducedMotion) {
      waitForArtwork(500).then(() => {
        if (runId !== playRunId || !isPlaying) return;
        overlay.classList.add('stage-focus');
        // Draw static golden-crimson Hinokami blade line across the stage
        const drawStaticSlash = () => {
          ctx.clearRect(0, 0, w, h);
          const p0 = { x: -w * 0.05, y: h * 0.78 };
          const p1 = { x: w * 0.48, y: h * 0.44 };
          const p2 = { x: w * 1.05, y: h * 0.22 };
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          const layers = [
            [42, 'rgba(214, 18, 28, 0.45)', 24],
            [18, 'rgba(255, 118, 0, 0.75)', 16],
            [6, 'rgba(255, 236, 179, 0.92)', 8],
          ];
          for (const [lw, color, blur] of layers) {
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
            ctx.strokeStyle = color;
            ctx.lineWidth = lw;
            ctx.shadowColor = color;
            ctx.shadowBlur = blur;
            ctx.stroke();
          }
          ctx.restore();
        };
        timers.push(setTimeout(drawStaticSlash, 520));
        timers.push(setTimeout(finishIntro, 1550));
      });
      return;
    }

    waitForArtwork(650).then(() => {
      if (runId !== playRunId || !isPlaying) return;
      startChoreography();
    });
  }

  function startChoreography() {
    resizeCanvas();

    const sparks = [];
    const orbiters = Array.from({ length: 52 }, (_, i) => ({
      angle: (i / 52) * Math.PI * 2,
      radius: Math.min(w, h) * (0.2 + Math.random() * 0.28),
      speed: 0.032 + Math.random() * 0.036,
      size: 1.6 + Math.random() * 2.9,
      hue: 14 + Math.random() * 36,
    }));

    const startTime = performance.now();
    let slashTriggered = false;
    let cleaveTriggered = false;

    function getSlashPoints() {
      // Diagonal matching CSS clip-path: (0, 76%) -> (100%, 24%)
      return {
        p0: { x: -w * 0.06, y: h * 0.79 },
        p1: { x: w * 0.48, y: h * 0.44 },
        p2: { x: w * 1.06, y: h * 0.21 },
      };
    }

    function quadPoint(t) {
      const { p0, p1, p2 } = getSlashPoints();
      const mt = 1 - t;
      return {
        x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
        y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
      };
    }

    function spawnSlashBurst(pt, count = 14) {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.22 + (Math.random() - 0.5) * 2.1;
        const speed = 3 + Math.random() * 15;
        sparks.push({
          x: pt.x + (Math.random() - 0.5) * 28,
          y: pt.y + (Math.random() - 0.5) * 28,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - Math.random() * 2.5,
          life: 1,
          decay: 0.014 + Math.random() * 0.022,
          size: 2 + Math.random() * 5.4,
          hue: Math.random() < 0.4 ? 48 : 12 + Math.random() * 24,
        });
      }
    }

    // Stage 1: Tanjiro draws Nichirin katana & gathers Sun Breathing aura
    timers.push(
      setTimeout(() => {
        overlay.classList.add('stage-focus');
        if (sfx) sfx.playUnsheathe();
      }, 40)
    );

    // Stage 2: Blazing Hinokami Kagura Sun-Breathing Slash at 1.08s
    timers.push(
      setTimeout(() => {
        slashTriggered = true;
        overlay.classList.add('stage-slash', 'flash-bang', 'shake-impact');
        if (sfx) sfx.playHinokamiSlash(1.15);
      }, 1080)
    );

    // Stage 3: Screen literally cleaves apart along the burning blade line at 1.82s
    timers.push(
      setTimeout(() => {
        cleaveTriggered = true;
        overlay.classList.add('is-cleaving');
      }, 1820)
    );

    // Stage 4: Complete & unlock gallery at 2.82s
    timers.push(setTimeout(finishIntro, 2820));

    function render(now) {
      if (!isPlaying) return;
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, w, h);

      // 1. Pre-slash swirling Hinokami solar fire ring around Tanjiro
      if (elapsed < 1800) {
        const ringAlpha =
          elapsed < 1080
            ? Math.min(1, elapsed / 480)
            : Math.max(0, 1 - (elapsed - 1080) / 560);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const o of orbiters) {
          o.angle += o.speed * (elapsed > 780 ? 2.0 : 1);
          const ox = w * 0.5 + Math.cos(o.angle) * o.radius * 1.18;
          const oy = h * 0.5 + Math.sin(o.angle) * o.radius * 0.66;
          const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, o.size * 4.4);
          g.addColorStop(0, `hsla(${o.hue}, 100%, 84%, ${ringAlpha * 0.92})`);
          g.addColorStop(0.5, `hsla(${o.hue - 14}, 100%, 52%, ${ringAlpha * 0.45})`);
          g.addColorStop(1, 'hsla(0, 100%, 40%, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(ox, oy, o.size * 4.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Blazing Multi-Layer Hinokami Sun-Breathing Slash Arc + Shockwave Ring
      if (slashTriggered) {
        const slashAge = elapsed - 1080;
        const progress = Math.min(1, slashAge / 320);
        const fade = cleaveTriggered ? Math.max(0, 1 - (elapsed - 1820) / 740) : 1;

        // Expanding crimson-gold solar shockwave ring on slash impact
        if (slashAge < 750) {
          const shockT = slashAge / 750;
          const shockR = Math.max(w, h) * 0.65 * Math.pow(shockT, 0.72);
          const shockAlpha = (1 - shockT) * 0.65;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(255, 168, 38, ${shockAlpha})`;
          ctx.lineWidth = Math.max(1, 14 * (1 - shockT));
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.5, shockR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (progress < 1) {
          spawnSlashBurst(quadPoint(progress), 18);
        } else if (slashAge < 740 && Math.random() < 0.72) {
          spawnSlashBurst(quadPoint(Math.random()), 6);
        }

        if (fade > 0.01) {
          const steps = 48;
          const maxStep = Math.max(2, Math.floor(steps * progress));

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          const drawFlameRibbon = (widthBase, color, blur, waveAmp) => {
            ctx.beginPath();
            for (let i = 0; i <= maxStep; i++) {
              const t = i / steps;
              const pt = quadPoint(t);
              const wave = Math.sin(t * 20 - elapsed * 0.026) * waveAmp * Math.sin(t * Math.PI);
              const x = pt.x + wave * 0.35;
              const y = pt.y + wave;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = color;
            ctx.lineWidth = widthBase;
            ctx.shadowColor = color;
            ctx.shadowBlur = blur;
            ctx.stroke();
          };

          // Layer 1: Wide deep crimson sunfire roar
          drawFlameRibbon(98 * fade, `rgba(214, 18, 28, ${0.55 * fade})`, 48, 28);
          // Layer 2: Swirling ukiyo-e blazing orange dragon trail
          drawFlameRibbon(52 * fade, `rgba(255, 102, 0, ${0.86 * fade})`, 32, 17);
          // Layer 3: Molten solar gold heart
          drawFlameRibbon(22 * fade, `rgba(255, 212, 86, ${0.96 * fade})`, 18, 7);
          // Layer 4: Incandescent white-hot Nichirin blade core
          drawFlameRibbon(7.5 * fade, `rgba(255, 253, 240, ${fade})`, 12, 1.5);

          ctx.restore();
        }
      }

      // 3. Flying Fire Sparks & Embers
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.975;
        s.vy += 0.08;
        s.life -= s.decay;

        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.size * 2.4);
        g.addColorStop(0, `hsla(${s.hue}, 100%, 92%, ${s.life})`);
        g.addColorStop(0.45, `hsla(${s.hue - 12}, 100%, 58%, ${s.life * 0.8})`);
        g.addColorStop(1, 'hsla(4, 100%, 40%, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);
  }

  window.addEventListener(
    'resize',
    () => {
      if (isPlaying) resizeCanvas();
    },
    { passive: true }
  );

  window.addEventListener('keydown', (e) => {
    if (isPlaying && e.key === 'Escape') {
      finishIntro();
    }
  });

  if (skipBtn) {
    skipBtn.addEventListener('click', finishIntro);
  }

  return { play, finish: finishIntro };
}
