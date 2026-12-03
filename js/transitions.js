/* ==========================================================================
   Kimetsu no Yaiba Page-Wide Scene Transitions — Ukiyo-e Multi-Form Slash Wipe
   - Synchronized to Hinokami.clock (24 / 30 / 60 FPS)
   - Triggers 3D WebGL wallpaper volumetric shockwave light pulse
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  H.createKatanaTransition = function createKatanaTransition(sfx = null) {
    const canvas = document.getElementById('knb-transition-canvas');
    const toast = document.getElementById('knb-chapter-toast');
    const toastJp = document.getElementById('knb-toast-jp');
    const toastVi = document.getElementById('knb-toast-vi');

    if (!canvas) {
      return {
        run: (_vi, _jp, onMidpoint) => {
          if (onMidpoint) onMidpoint();
        },
      };
    }

    const ctx = canvas.getContext('2d');
    let unsubClock = null;
    let toastTimer = null;
    let pendingMidpoint = null;

    function stopLoop() {
      if (unsubClock) {
        unsubClock();
        unsubClock = null;
      }
    }

    function run(labelVi, labelJp, onMidpoint, style = 'waltz', midpointRatio = 0.36) {
      if (pendingMidpoint) {
        const fn = pendingMidpoint;
        pendingMidpoint = null;
        fn();
      }

      if (document.body.classList.contains('reduced-fx')) {
        if (sfx) sfx.playChime(659.25);
        if (onMidpoint) onMidpoint();
        return;
      }

      stopLoop();
      if (toastTimer) clearTimeout(toastTimer);

      if (sfx) sfx.playHinokamiSlash(0.85);
      if (H.wallpaper3d) H.wallpaper3d.triggerSlashPulse(0.5, 0.5);

      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const dpr = H.clock ? H.clock.getRenderDpr(w, h, 2) : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      canvas.classList.add('is-active');

      if (toast && labelVi) {
        if (toastJp) toastJp.textContent = labelJp || 'ヒノカミ神楽';
        if (toastVi) toastVi.textContent = labelVi;
        toast.classList.add('is-visible');
        toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 540);
      }

      const fx = H.fx;
      const duration = 640;
      const start = performance.now();
      pendingMidpoint = onMidpoint || null;
      const sparks = [];
      const reverse = Math.random() < 0.5;

      function addSparks(x, y, count = 10) {
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 3 + Math.random() * 14;
          sparks.push({
            x: x + (Math.random() - 0.5) * 24,
            y: y + (Math.random() - 0.5) * 24,
            prevX: x,
            prevY: y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 1.5,
            size: 2 + Math.random() * 4.2,
            life: 1,
            decay: 0.032 + Math.random() * 0.02,
            hue: 12 + Math.random() * 38,
            drag: 0.955,
            gravity: 0.07,
          });
        }
      }

      function frame(now, dt) {
        const elapsed = now - start;
        const t = Math.min(1, elapsed / duration);
        ctx.clearRect(0, 0, w, h);

        if (pendingMidpoint && t >= midpointRatio) {
          const fn = pendingMidpoint;
          pendingMidpoint = null;
          fn();
        }

        const veilAlpha = t < 0.35 ? (t / 0.35) * 0.62 : Math.max(0, (1 - t) / 0.65) * 0.62;
        ctx.fillStyle = `rgba(7, 3, 9, ${veilAlpha})`;
        ctx.fillRect(0, 0, w, h);
        fx.drawSpeedlines(ctx, w, h, veilAlpha * 0.85, now, 'rgba(255, 198, 92, 0.55)');

        if (t > 0.16) {
          fx.drawShockwave(ctx, w * 0.5, h * 0.5, Math.max(w, h) * 0.65, (t - 0.16) / 0.72, 0.82);
        }

        const sweep = Math.min(1, t / 0.44);
        const fade = t < 0.42 ? 1 : Math.max(0, 1 - (t - 0.42) / 0.58);
        const ribbons = fx.getFormPoints(style, w, h, sweep, t, reverse);

        for (let r = 0; r < ribbons.length; r++) {
          const pts = ribbons[r];
          fx.drawUkiyoFireArc(ctx, pts, {
            fade: r === 0 ? fade : fade * 0.82,
            scale: r === 0 ? 1.1 : 0.78,
            time: elapsed,
            hueShift: r * 8,
            inkOutline: true,
            curls: true,
          });
          if (sweep < 1 && pts.length) {
            const tip = pts[pts.length - 1];
            addSparks(tip.x, tip.y, r === 0 ? 11 : 5);
          }
        }

        fx.updateAndDrawSparks(ctx, sparks, dt);

        if (t >= 1) {
          ctx.clearRect(0, 0, w, h);
          canvas.classList.remove('is-active');
          stopLoop();
        }
      }

      if (H.clock) {
        unsubClock = H.clock.subscribe('scene-transition', frame);
      }
    }

    return { run };
  };
})();
