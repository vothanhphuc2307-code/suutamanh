/* ==========================================================================
   Kimetsu no Yaiba Multi-Form Scene Transitions — 6 Hinokami Kagura Styles
   Styles: 'waltz' | 'blue-sky' | 'raging-sun' | 'rainbow' | 'fire-wheel' | 'heat-haze'
   ========================================================================== */

export function createKatanaTransition(sfx = null) {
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
  let rafId = null;
  let toastTimer = null;
  let pendingMidpoint = null;

  function drawFireRibbon(points, fade, scale = 1, hueShift = 0) {
    if (points.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const strokeLayer = (width, color, blur) => {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.5, width * fade * scale);
      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
      ctx.stroke();
    };

    const redHue = 356 + hueShift;
    const orangeHue = 26 + hueShift;
    const goldHue = 46 + hueShift;

    strokeLayer(64, `hsla(${redHue}, 92%, 44%, ${0.56 * fade})`, 32);
    strokeLayer(32, `hsla(${orangeHue}, 100%, 52%, ${0.88 * fade})`, 20);
    strokeLayer(13, `hsla(${goldHue}, 100%, 72%, ${0.95 * fade})`, 12);
    strokeLayer(4.5, `rgba(255, 254, 244, ${fade})`, 8);
    ctx.restore();
  }

  function quadPoint(p0, p1, p2, t) {
    const m = 1 - t;
    return {
      x: m * m * p0.x + 2 * m * t * p1.x + t * t * p2.x,
      y: m * m * p0.y + 2 * m * t * p1.y + t * t * p2.y,
    };
  }

  function run(labelVi, labelJp, onMidpoint, style = 'waltz', midpointRatio = 0.36) {
    // Flush any cancelled transition's midpoint safely so UI never gets stuck
    if (pendingMidpoint) {
      const fn = pendingMidpoint;
      pendingMidpoint = null;
      fn();
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (sfx) sfx.playChime(659.25);
      if (onMidpoint) onMidpoint();
      return;
    }

    if (rafId) cancelAnimationFrame(rafId);
    if (toastTimer) clearTimeout(toastTimer);

    if (sfx) sfx.playHinokamiSlash(0.75);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas.classList.add('is-active');

    if (toast && labelVi) {
      if (toastJp) toastJp.textContent = labelJp || 'ヒノカミ神楽';
      if (toastVi) toastVi.textContent = labelVi;
      toast.classList.add('is-visible');
      toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 460);
    }

    const duration = 560;
    const start = performance.now();
    pendingMidpoint = onMidpoint || null;
    const sparks = [];

    const reverse = Math.random() < 0.5;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const radius = Math.min(w, h) * 0.36;

    function addSparks(x, y, count = 7) {
      for (let i = 0; i < count; i++) {
        sparks.push({
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 12,
          vy: (Math.random() - 0.5) * 12 - 1.5,
          size: 1.8 + Math.random() * 3.8,
          life: 1,
          hue: 14 + Math.random() * 36,
        });
      }
    }

    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      ctx.clearRect(0, 0, w, h);

      if (pendingMidpoint && t >= midpointRatio) {
        const fn = pendingMidpoint;
        pendingMidpoint = null;
        fn();
      }

      // Brief dark Taisho ink veil behind flame choreography
      const veilAlpha = t < 0.35 ? (t / 0.35) * 0.48 : Math.max(0, (1 - t) / 0.65) * 0.48;
      ctx.fillStyle = `rgba(7, 4, 9, ${veilAlpha})`;
      ctx.fillRect(0, 0, w, h);

      const sweep = Math.min(1, t / 0.46);
      const fade = t < 0.42 ? 1 : Math.max(0, 1 - (t - 0.42) / 0.58);
      const segs = 36;
      const limit = Math.max(2, Math.floor(segs * sweep));

      if (style === 'blue-sky' || style === 'fire-wheel') {
        // 360-degree Circular Solar Wheel Slash (碧羅の天 / 火車)
        const spinOffset = style === 'fire-wheel' ? t * Math.PI * 1.4 : -Math.PI * 0.7;
        const pts = [];
        for (let i = 0; i <= limit; i++) {
          const u = i / segs;
          const a = spinOffset + u * Math.PI * 2.15;
          const rMod = style === 'fire-wheel' ? radius * (0.78 + 0.28 * Math.sin(u * Math.PI)) : radius;
          pts.push({
            x: cx + Math.cos(a) * rMod * 1.15,
            y: cy + Math.sin(a) * rMod * 0.92,
          });
        }
        drawFireRibbon(pts, fade, 0.95);
        if (sweep < 1 && pts.length) addSparks(pts[pts.length - 1].x, pts[pts.length - 1].y, 8);
      } else if (style === 'raging-sun') {
        // Twin Crossed Crimson X-Slashes (烈日紅鏡)
        const a0 = { x: -w * 0.06, y: h * 0.82 };
        const a1 = { x: w * 0.48, y: h * 0.44 };
        const a2 = { x: w * 1.06, y: h * 0.16 };

        const b0 = { x: -w * 0.06, y: h * 0.18 };
        const b1 = { x: w * 0.52, y: h * 0.56 };
        const b2 = { x: w * 1.06, y: h * 0.84 };

        const ptsA = [];
        const ptsB = [];
        const sweepB = Math.max(0, Math.min(1, (t - 0.09) / 0.42));
        const limitB = Math.max(2, Math.floor(segs * sweepB));

        for (let i = 0; i <= limit; i++) ptsA.push(quadPoint(a0, a1, a2, i / segs));
        drawFireRibbon(ptsA, fade, 0.88);
        if (sweep < 1 && ptsA.length) addSparks(ptsA[ptsA.length - 1].x, ptsA[ptsA.length - 1].y, 6);

        if (sweepB > 0.05) {
          for (let i = 0; i <= limitB; i++) ptsB.push(quadPoint(b0, b1, b2, i / segs));
          drawFireRibbon(ptsB, fade, 0.84);
          if (sweepB < 1 && ptsB.length) addSparks(ptsB[ptsB.length - 1].x, ptsB[ptsB.length - 1].y, 6);
        }
      } else if (style === 'heat-haze' || style === 'rainbow') {
        // Shimmering Double Parallel Solar Arc (陽華突 / 幻日虹)
        const p0 = reverse ? { x: w * 1.08, y: h * 0.75 } : { x: -w * 0.08, y: h * 0.75 };
        const p1 = { x: w * 0.5, y: h * 0.34 };
        const p2 = reverse ? { x: -w * 0.08, y: h * 0.2 } : { x: w * 1.08, y: h * 0.2 };
        const pts1 = [];
        const pts2 = [];
        for (let i = 0; i <= limit; i++) {
          const u = i / segs;
          const pt = quadPoint(p0, p1, p2, u);
          const wave = Math.sin(u * 18 - t * 14) * 14 * Math.sin(u * Math.PI);
          pts1.push({ x: pt.x, y: pt.y - 16 + wave });
          pts2.push({ x: pt.x, y: pt.y + 18 - wave * 0.8 });
        }
        drawFireRibbon(pts1, fade, 0.85, style === 'rainbow' ? 12 : 0);
        drawFireRibbon(pts2, fade * 0.75, 0.55, style === 'rainbow' ? -10 : 6);
        if (sweep < 1 && pts1.length) addSparks(pts1[pts1.length - 1].x, pts1[pts1.length - 1].y, 9);
      } else {
        // Signature Hinokami Waltz Slash (円舞)
        const p0 = reverse ? { x: w * 1.08, y: h * 0.78 } : { x: -w * 0.08, y: h * 0.78 };
        const p1 = { x: w * 0.5, y: h * 0.36 };
        const p2 = reverse ? { x: -w * 0.08, y: h * 0.18 } : { x: w * 1.08, y: h * 0.18 };
        const pts = [];
        for (let i = 0; i <= limit; i++) {
          pts.push(quadPoint(p0, p1, p2, i / segs));
        }
        drawFireRibbon(pts, fade, 1);
        if (sweep < 1 && pts.length) addSparks(pts[pts.length - 1].x, pts[pts.length - 1].y, 9);
      }

      // Render glowing sparks
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.042;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `hsla(${s.hue}, 100%, 74%, ${s.life})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (t < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
        canvas.classList.remove('is-active');
        rafId = null;
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  return { run };
}
