/* ==========================================================================
   Top-Layer Kimetsu no Yaiba Slideshow FX Engine (Renders INSIDE <dialog>)
   - Continuous floating Hinokami embers over active slide stage
   - 6 Ukiyo-e Breathing Form Slide Transitions with Impact Flash + Cut-in Banner
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  const FORMS = [
    {
      id: 'waltz',
      jp: 'ヒノカミ神楽 · 円舞',
      vi: 'Nhất Thức · Viên Vũ',
      animClass: 'anim-waltz',
      charSrc: './assets/tanjiro-hinokami.jpg',
      hueShift: 0,
    },
    {
      id: 'blue-sky',
      jp: 'ヒノカミ神楽 · 碧羅の天',
      vi: 'Nhị Thức · Bích La Chi Thiên',
      animClass: 'anim-blue-sky',
      charSrc: './assets/tanjiro-pose2-lunge.jpg',
      hueShift: 6,
    },
    {
      id: 'raging-sun',
      jp: 'ヒノカミ神楽 · 烈日紅鏡',
      vi: 'Tam Thức · Liệt Nhật Hồng Kính',
      animClass: 'anim-raging-sun',
      charSrc: './assets/tanjiro-pose1-unsheathe.jpg',
      hueShift: -6,
    },
    {
      id: 'rainbow',
      jp: 'ヒノカミ神楽 · 幻日虹',
      vi: 'Tứ Thức · Ảo Nhật Hồng',
      animClass: 'anim-rainbow',
      charSrc: './assets/tanjiro-pose4-aftermath.jpg',
      hueShift: 14,
    },
    {
      id: 'fire-wheel',
      jp: 'ヒノカミ神楽 · 火車',
      vi: 'Ngũ Thức · Hỏa Xa',
      animClass: 'anim-fire-wheel',
      charSrc: './assets/tanjiro-pose2-lunge.jpg',
      hueShift: -2,
    },
    {
      id: 'dragon',
      jp: '日暈の龍 · 頭舞い',
      vi: 'Thập Thức · Nhật Vựng Chi Long',
      animClass: 'anim-dragon',
      charSrc: './assets/tanjiro-hinokami.jpg',
      hueShift: 4,
    },
  ];

  const ALL_ANIM_CLASSES = FORMS.map((f) => f.animClass).concat(['ken-burns-active']);

  H.createSlideshowFx = function createSlideshowFx(sfx = null) {
    const dialog = document.getElementById('photo-lightbox');
    const stage = document.getElementById('lb-stage');
    const canvas = document.getElementById('lb-fx-canvas');
    const lbImg = document.getElementById('lb-img');
    const cutin = document.getElementById('lb-form-cutin');
    const cutinChar = document.getElementById('lb-cutin-char');
    const cutinJp = document.getElementById('lb-cutin-jp');
    const cutinVi = document.getElementById('lb-cutin-vi');

    if (!dialog || !stage || !canvas) {
      return {
        startAmbient: () => {},
        stopAmbient: () => {},
        triggerSlideTransition: (_o, cb) => cb && cb(),
        applyKenBurns: () => {},
        FORMS,
      };
    }

    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let rafId = null;
    let ambientActive = false;
    let cutinTimer = null;
    let formCycleIdx = 0;

    // Active slash state
    let activeSlash = null;
    const sparks = [];
    const embers = [];

    function resize() {
      const rect = stage.getBoundingClientRect();
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createEmber(randomY = false) {
      return {
        x: Math.random() * Math.max(w, 400),
        y: randomY ? Math.random() * Math.max(h, 300) : Math.max(h, 300) + 12,
        vx: (Math.random() - 0.5) * 0.65,
        vy: -(0.45 + Math.random() * 1.15),
        r: 1.1 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.55,
        hue: Math.random() < 0.4 ? 46 : 12 + Math.random() * 24,
      };
    }

    function spawnSparks(x, y, count = 12) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 2.5 + Math.random() * 11;
        sparks.push({
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * 20,
          prevX: x,
          prevY: y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 1.5,
          size: 1.8 + Math.random() * 3.8,
          life: 1,
          decay: 0.025 + Math.random() * 0.022,
          hue: Math.random() < 0.42 ? 48 : 12 + Math.random() * 24,
          drag: 0.955,
          gravity: 0.06,
        });
      }
    }

    function applyKenBurns(animClass = 'ken-burns-active') {
      if (!lbImg) return;
      lbImg.classList.remove(...ALL_ANIM_CLASSES);
      // Force clean animation restart
      void lbImg.offsetWidth;
      if (!document.body.classList.contains('reduced-fx')) {
        lbImg.classList.add(animClass);
      }
    }

    function render(now) {
      if (!ambientActive && !activeSlash && sparks.length === 0) {
        rafId = null;
        return;
      }
      if (!dialog.open) {
        ambientActive = false;
        activeSlash = null;
        sparks.length = 0;
        ctx.clearRect(0, 0, w, h);
        rafId = null;
        return;
      }

      const fx = H.fx;
      ctx.clearRect(0, 0, w, h);

      // 1. Continuous floating Hinokami embers around the presentation photo
      if (ambientActive && !document.body.classList.contains('reduced-fx')) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < embers.length; i++) {
          const e = embers[i];
          e.phase += 0.025;
          e.x += e.vx + Math.sin(e.phase) * 0.4;
          e.y += e.vy;
          const fadeTop = Math.min(1, e.y / Math.max(h * 0.25, 1));
          const a = e.alpha * Math.max(0, fadeTop);
          const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 3.4);
          g.addColorStop(0, `hsla(${e.hue}, 100%, 88%, ${a})`);
          g.addColorStop(0.45, `hsla(${e.hue - 12}, 100%, 56%, ${a * 0.65})`);
          g.addColorStop(1, 'hsla(4, 100%, 40%, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * 3.4, 0, Math.PI * 2);
          ctx.fill();
          if (e.y < -16 || e.x < -20 || e.x > w + 20) {
            embers[i] = createEmber(false);
          }
        }
        ctx.restore();
      }

      // 2. Active Kimetsu no Yaiba Breathing Form Slash Transition
      if (activeSlash) {
        const elapsed = now - activeSlash.start;
        const t = Math.min(1, elapsed / activeSlash.duration);

        if (!activeSlash.midpointFired && t >= 0.34) {
          activeSlash.midpointFired = true;
          if (activeSlash.onMidpoint) activeSlash.onMidpoint(activeSlash.form);
          applyKenBurns(activeSlash.form.animClass);
        }

        // Dramatic brief ink vignette + anime radial speedlines
        const veilAlpha = t < 0.35 ? (t / 0.35) * 0.62 : Math.max(0, (1 - t) / 0.65) * 0.62;
        ctx.fillStyle = `rgba(8, 3, 10, ${veilAlpha})`;
        ctx.fillRect(0, 0, w, h);

        fx.drawSpeedlines(ctx, w, h, veilAlpha * 1.1, now, 'rgba(255, 200, 96, 0.72)');

        // Shockwave burst at midpoint
        if (t > 0.18) {
          fx.drawShockwave(ctx, w * 0.5, h * 0.5, Math.max(w, h) * 0.68, (t - 0.18) / 0.74, 0.92);
        }

        const sweep = Math.min(1, t / 0.45);
        const fade = t < 0.44 ? 1 : Math.max(0, 1 - (t - 0.44) / 0.56);
        const ribbons = fx.getFormPoints(activeSlash.form.id, w, h, sweep, t, activeSlash.reverse);

        for (let r = 0; r < ribbons.length; r++) {
          const pts = ribbons[r];
          fx.drawUkiyoFireArc(ctx, pts, {
            fade: r === 0 ? fade : fade * 0.88,
            scale: r === 0 ? 1.24 : 0.9,
            time: elapsed,
            hueShift: activeSlash.form.hueShift + r * 8,
            inkOutline: true,
            curls: true,
          });
          if (sweep < 1 && pts.length) {
            const tip = pts[pts.length - 1];
            spawnSparks(tip.x, tip.y, r === 0 ? 16 : 8);
          }
        }

        if (t >= 1) {
          activeSlash = null;
        }
      }

      // 3. Flying motion-streak sparks
      if (sparks.length > 0) {
        fx.updateAndDrawSparks(ctx, sparks);
      }

      rafId = requestAnimationFrame(render);
    }

    function ensureLoop() {
      if (!rafId) rafId = requestAnimationFrame(render);
    }

    function startAmbient() {
      resize();
      ambientActive = true;
      if (embers.length === 0) {
        for (let i = 0; i < 36; i++) embers.push(createEmber(true));
      }
      ensureLoop();
    }

    function stopAmbient() {
      ambientActive = false;
      activeSlash = null;
      sparks.length = 0;
      clearTimeout(cutinTimer);
      if (cutin) cutin.classList.remove('is-active');
      stage.classList.remove('is-impact');
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      ctx.clearRect(0, 0, w, h);
    }

    /**
     * Fires a full Kimetsu no Yaiba Breathing Form transition directly over the slide!
     */
    function triggerSlideTransition(options = {}, onMidpoint) {
      const { preferredStyle = 'auto', direction = 1 } = options;

      // Flush any previous pending swap safely so rapid clicking never drops a slide
      if (activeSlash && !activeSlash.midpointFired && activeSlash.onMidpoint) {
        const fn = activeSlash.onMidpoint;
        activeSlash.midpointFired = true;
        fn(activeSlash.form);
      }

      let form;
      if (preferredStyle && preferredStyle !== 'auto') {
        form = FORMS.find((f) => f.id === preferredStyle) || FORMS[0];
      } else {
        form = FORMS[formCycleIdx % FORMS.length];
        formCycleIdx++;
      }

      if (document.body.classList.contains('reduced-fx')) {
        if (onMidpoint) onMidpoint(form);
        return form;
      }

      resize();
      if (sfx) sfx.playHinokamiSlash(0.68);

      // Flash the anime cut-in technique callout WITH animated Tanjiro sakuga dash!
      if (cutin) {
        if (cutinChar && form.charSrc) cutinChar.src = form.charSrc;
        if (cutinJp) cutinJp.textContent = form.jp;
        if (cutinVi) cutinVi.textContent = form.vi;
        cutin.classList.remove('is-active');
        void cutin.offsetWidth;
        cutin.classList.add('is-active');
        clearTimeout(cutinTimer);
        cutinTimer = setTimeout(() => cutin.classList.remove('is-active'), 680);
      }

      // Brief impact white-gold pulse
      stage.classList.remove('is-impact');
      void stage.offsetWidth;
      stage.classList.add('is-impact');

      activeSlash = {
        form,
        start: performance.now(),
        duration: 660,
        reverse: direction < 0,
        midpointFired: false,
        onMidpoint,
      };

      ensureLoop();
      return form;
    }

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => {
        if (dialog.open) resize();
      });
      ro.observe(stage);
    }

    return {
      startAmbient,
      stopAmbient,
      triggerSlideTransition,
      applyKenBurns,
      FORMS,
    };
  };
})();
