/* ==========================================================================
   Nichirin Katana Cursor Flame Trail & Click Spark Burst (Desktop Fine Pointer)
   ========================================================================== */

export function initCursorSlashTrail() {
  const canvas = document.getElementById('cursor-slash-canvas');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const trail = [];
  const sparks = [];
  const MAX_TRAIL = 18;
  let rafId = null;
  let lastTime = 0;

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });

  function scheduleTick() {
    if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      trail.push({ x: e.clientX, y: e.clientY, life: 1 });
      if (trail.length > MAX_TRAIL) trail.shift();
      scheduleTick();
    },
    { passive: true }
  );

  window.addEventListener(
    'pointerdown',
    (e) => {
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.4;
        const speed = 1.8 + Math.random() * 4.5;
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.4 + Math.random() * 2.4,
          life: 1,
          hue: Math.random() < 0.4 ? 46 : 14 + Math.random() * 22,
        });
      }
      scheduleTick();
    },
    { passive: true }
  );

  function tick(now) {
    const dt = Math.min(2.5, Math.max(0.25, (now - lastTime) / 16.67));
    lastTime = now;
    ctx.clearRect(0, 0, w, h);

    // Age & render tapered Nichirin flame ribbon (frame-rate independent)
    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= 0.085 * dt;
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
        const alpha = p1.life * ratio * 0.55;

        ctx.strokeStyle = `rgba(255, 118, 0, ${alpha})`;
        ctx.lineWidth = 6.5 * ratio * p1.life;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 244, 214, ${alpha * 1.15})`;
        ctx.lineWidth = 2.2 * ratio * p1.life;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Render click fire sparks
    if (sparks.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const drag = Math.pow(0.94, dt);
        s.vx *= drag;
        s.vy *= drag;
        s.life -= 0.055 * dt;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `hsla(${s.hue}, 100%, 72%, ${s.life})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (trail.length > 0 || sparks.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }
}
