/* ==========================================================================
   Nichirin Katana Cursor Flame Trail & Click Spark Burst
   - Synchronized to Hinokami.clock (zero competing rAF loop)
   - Auto-sleeps when cursor is idle (0% idle CPU/GPU cost!)
   - Triggers subtle 3D WebGL light pulse on click
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  H.initCursorSlashTrail = function initCursorSlashTrail() {
    const canvas = document.getElementById('cursor-slash-canvas');
    if (!canvas) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;

    const trail = [];
    const sparks = [];
    const MAX_TRAIL = 18;
    let unsubClock = null;

    function resize() {
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      const dpr = H.clock ? H.clock.getRenderDpr(w, h, 2) : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    function ensureTick() {
      if (!unsubClock && H.clock) {
        unsubClock = H.clock.subscribe('cursor-slash', tick);
      }
    }

    function stopTick() {
      if (unsubClock) {
        unsubClock();
        unsubClock = null;
      }
    }

    window.addEventListener(
      'pointermove',
      (e) => {
        if (document.body.classList.contains('reduced-fx')) return;
        trail.push({ x: e.clientX, y: e.clientY, life: 1 });
        if (trail.length > MAX_TRAIL) trail.shift();
        ensureTick();
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerdown',
      (e) => {
        if (document.body.classList.contains('reduced-fx')) return;
        for (let i = 0; i < 12; i++) {
          const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.4;
          const speed = 2.0 + Math.random() * 5.2;
          sparks.push({
            x: e.clientX,
            y: e.clientY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 1.5 + Math.random() * 2.6,
            life: 1,
            hue: Math.random() < 0.4 ? 46 : 12 + Math.random() * 24,
          });
        }
        if (H.wallpaper3d && !document.body.classList.contains('wallpaper-mode')) {
          H.wallpaper3d.triggerSlashPulse(e.clientX / Math.max(w, 1), e.clientY / Math.max(h, 1));
        }
        ensureTick();
      },
      { passive: true }
    );

    function tick(_now, dtSeconds) {
      const step = Math.min(3.0, Math.max(0.25, dtSeconds * 60));
      ctx.clearRect(0, 0, w, h);

      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.082 * step;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }

      if (trail.length > 1) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const ratio = i / trail.length;
          const alpha = p1.life * ratio * 0.65;

          ctx.strokeStyle = `rgba(230, 35, 35, ${alpha * 0.7})`;
          ctx.lineWidth = 10 * ratio * p1.life;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 130, 0, ${alpha})`;
          ctx.lineWidth = 5.5 * ratio * p1.life;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 248, 224, ${alpha * 1.15})`;
          ctx.lineWidth = 2.0 * ratio * p1.life;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (sparks.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx * step;
          s.y += s.vy * step;
          const drag = Math.pow(0.94, step);
          s.vx *= drag;
          s.vy *= drag;
          s.life -= 0.052 * step;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          if (H.fx && H.fx.drawGlowDot) {
            H.fx.drawGlowDot(ctx, s.x, s.y, s.size * 2.6 * s.life, s.hue, s.life);
          } else {
            ctx.fillStyle = `hsla(${s.hue}, 100%, 74%, ${s.life})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      if (trail.length === 0 && sparks.length === 0) {
        stopTick();
      }
    }
  };
})();
