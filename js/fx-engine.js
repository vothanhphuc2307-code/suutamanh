/* ==========================================================================
   Shared Ufotable / Kimetsu no Yaiba Ukiyo-e Sun Breathing FX Engine
   Renders sumi-ink outlined curling ukiyo-e fire flames, dragon coils,
   anime speedlines, impact frames & molten sparks at 60 FPS.
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  function quadPoint(p0, p1, p2, t) {
    const m = 1 - t;
    return {
      x: m * m * p0.x + 2 * m * t * p1.x + t * t * p2.x,
      y: m * m * p0.y + 2 * m * t * p1.y + t * t * p2.y,
    };
  }

  /**
   * Draws an authentic Kimetsu no Yaiba / ukiyo-e stylized flame ribbon:
   * 1. Dark sumi-ink outline (iconic 2D anime woodblock edge)
   * 2. Outer crimson fire roar with jagged curling flame tongues
   * 3. Swirling solar orange flames + woodblock spirals
   * 4. Molten gold body
   * 5. Incandescent white-hot Nichirin blade core
   */
  function drawUkiyoFireArc(ctx, points, options = {}) {
    if (!points || points.length < 3) return;
    const {
      fade = 1,
      scale = 1,
      time = 0,
      hueShift = 0,
      inkOutline = true,
      curls = true,
    } = options;

    if (fade <= 0.01) return;

    // Helper: stroke a tapered organic polyline
    const strokePass = (width, color, blur, composite = 'lighter', waveAmp = 0, freq = 14) => {
      ctx.save();
      ctx.globalCompositeOperation = composite;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < points.length; i++) {
        const u = i / (points.length - 1);
        const taper = Math.sin(u * Math.PI);
        const pt = points[i];
        const wOff = waveAmp ? Math.sin(u * freq - time * 0.018) * waveAmp * taper : 0;
        const x = pt.x + wOff * 0.35;
        const y = pt.y + wOff;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, width * scale * fade);
      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
      ctx.stroke();
      ctx.restore();
    };

    const redH = (356 + hueShift + 360) % 360;
    const orangeH = (22 + hueShift + 360) % 360;
    const goldH = (44 + hueShift + 360) % 360;

    // 1. Signature Demon Slayer dark sumi-ink edge behind the flame
    if (inkOutline) {
      strokePass(88, `rgba(12, 3, 7, ${0.72 * fade})`, 0, 'source-over', 18, 12);
    }

    // 2. Wide roaring crimson solar aura
    strokePass(94, `hsla(${redH}, 96%, 44%, ${0.65 * fade})`, 42, 'lighter', 22, 16);

    // 3. Ukiyo-e curling flame licks & jagged tongues branching off the blade arc
    if (curls) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const step = Math.max(2, Math.floor(points.length / 18));
      for (let i = 2; i < points.length - 2; i += step) {
        const u = i / (points.length - 1);
        const env = Math.sin(u * Math.PI);
        if (env < 0.12) continue;

        const prev = points[i - 1];
        const curr = points[i];
        const next = points[i + 1];
        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const len = Math.hypot(tx, ty) || 1;
        const nx = -ty / len;
        const ny = tx / len;

        const side = i % 2 === 0 ? 1 : -1;
        const tongueLen = (26 + 38 * env) * scale * (0.75 + 0.35 * Math.sin(i * 1.9 + time * 0.012));
        const curlX = curr.x + nx * side * tongueLen + (tx / len) * tongueLen * 0.35;
        const curlY = curr.y + ny * side * tongueLen + (ty / len) * tongueLen * 0.35;
        const tipX = curlX - (tx / len) * tongueLen * 0.45 + nx * side * tongueLen * 0.28;
        const tipY = curlY - (ty / len) * tongueLen * 0.45 + ny * side * tongueLen * 0.28;

        // Flame tongue outer crimson-orange
        ctx.beginPath();
        ctx.moveTo(curr.x, curr.y);
        ctx.quadraticCurveTo(curlX, curlY, tipX, tipY);
        ctx.strokeStyle = `hsla(${orangeH}, 100%, 54%, ${0.85 * fade * env})`;
        ctx.lineWidth = Math.max(2, 13 * scale * env * fade);
        ctx.lineCap = 'round';
        ctx.shadowColor = `hsla(${redH}, 100%, 48%, ${0.9 * fade})`;
        ctx.shadowBlur = 18;
        ctx.stroke();

        // Inner golden tongue highlight
        ctx.beginPath();
        ctx.moveTo(curr.x, curr.y);
        ctx.quadraticCurveTo(
          curr.x + (curlX - curr.x) * 0.72,
          curr.y + (curlY - curr.y) * 0.72,
          curr.x + (tipX - curr.x) * 0.65,
          curr.y + (tipY - curr.y) * 0.65
        );
        ctx.strokeStyle = `hsla(${goldH}, 100%, 78%, ${0.92 * fade * env})`;
        ctx.lineWidth = Math.max(1.2, 5 * scale * env * fade);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Blazing orange dragon body
    strokePass(48, `hsla(${orangeH}, 100%, 52%, ${0.92 * fade})`, 28, 'lighter', 13, 18);

    // 5. Molten solar gold heart
    strokePass(22, `hsla(${goldH}, 100%, 72%, ${0.96 * fade})`, 16, 'lighter', 6, 22);

    // 6. Razor-sharp incandescent white-hot Nichirin blade spine
    strokePass(7.5, `rgba(255, 254, 244, ${fade})`, 10, 'lighter', 1.2, 26);
  }

  /**
   * Draws intense anime manga radial speedlines (集中線) from center
   */
  function drawSpeedlines(ctx, w, h, alpha = 0.5, time = 0, color = 'rgba(255, 215, 130, 0.55)') {
    if (alpha <= 0.01) return;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const outerR = Math.hypot(w, h) * 0.65;
    const innerR = Math.min(w, h) * 0.28;
    const count = 64;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.sin(i * 3.7) * 0.03 + time * 0.0004;
      const jitter = 0.78 + 0.42 * Math.abs(Math.sin(i * 12.3 + time * 0.015));
      const r0 = innerR * jitter;
      ctx.lineWidth = i % 3 === 0 ? 2.8 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws expanding crimson-gold Nichirin shockwave rings
   */
  function drawShockwave(ctx, cx, cy, maxR, progress, alphaScale = 0.85) {
    if (progress <= 0 || progress >= 1) return;
    const ease = Math.pow(progress, 0.65);
    const r = maxR * ease;
    const a = (1 - progress) * alphaScale;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255, 180, 48, ${a})`;
    ctx.lineWidth = Math.max(1.5, 18 * (1 - progress));
    ctx.shadowColor = `rgba(230, 35, 35, ${a})`;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 250, 224, ${a * 0.9})`;
    ctx.lineWidth = Math.max(1, 5 * (1 - progress));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws high-velocity glowing fire sparks & ash embers
   */
  function updateAndDrawSparks(ctx, sparks) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.prevX = s.x;
      s.prevY = s.y;
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= s.drag || 0.968;
      s.vy = s.vy * (s.drag || 0.968) + (s.gravity ?? 0.06);
      s.life -= s.decay;

      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }

      // Elongated motion-streak spark (anime style!)
      ctx.strokeStyle = `hsla(${s.hue}, 100%, 84%, ${s.life})`;
      ctx.lineWidth = Math.max(1, s.size * s.life);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.prevX, s.prevY);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      // Glowing ember halo
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.size * 2.8);
      g.addColorStop(0, `hsla(${s.hue}, 100%, 92%, ${s.life * 0.95})`);
      g.addColorStop(0.45, `hsla(${s.hue - 14}, 100%, 55%, ${s.life * 0.65})`);
      g.addColorStop(1, 'hsla(4, 100%, 40%, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Generates points for one of the 6 named Kimetsu no Yaiba Hinokami Kagura forms
   */
  function getFormPoints(style, w, h, sweep, t, reverse = false) {
    const segs = 40;
    const limit = Math.max(2, Math.floor(segs * sweep));
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rad = Math.min(w, h) * 0.38;

    if (style === 'blue-sky') {
      // 碧羅の天 (Bích La Chi Thiên) — 360° blazing solar circle
      const pts = [];
      for (let i = 0; i <= limit; i++) {
        const u = i / segs;
        const a = -Math.PI * 0.75 + u * Math.PI * 2.25;
        pts.push({
          x: cx + Math.cos(a) * rad * 1.24,
          y: cy + Math.sin(a) * rad * 0.92,
        });
      }
      return [pts];
    }

    if (style === 'fire-wheel') {
      // 火車 (Hỏa Xa) — Spinning flaming wheel vortex
      const pts = [];
      const spin = t * Math.PI * 2.2;
      for (let i = 0; i <= limit; i++) {
        const u = i / segs;
        const a = spin + u * Math.PI * 2.4;
        const rMod = rad * (0.52 + 0.58 * u);
        pts.push({
          x: cx + Math.cos(a) * rMod * 1.2,
          y: cy + Math.sin(a) * rMod * 0.9,
        });
      }
      return [pts];
    }

    if (style === 'raging-sun') {
      // 烈日紅鏡 (Liệt Nhật Hồng Kính) — Twin crossed crimson X-slashes
      const a0 = { x: -w * 0.06, y: h * 0.84 };
      const a1 = { x: w * 0.48, y: h * 0.42 };
      const a2 = { x: w * 1.06, y: h * 0.14 };
      const b0 = { x: -w * 0.06, y: h * 0.16 };
      const b1 = { x: w * 0.52, y: h * 0.58 };
      const b2 = { x: w * 1.06, y: h * 0.86 };

      const ptsA = [];
      for (let i = 0; i <= limit; i++) ptsA.push(quadPoint(a0, a1, a2, i / segs));
      const sweepB = Math.max(0, Math.min(1, (t - 0.1) / 0.4));
      const ptsB = [];
      if (sweepB > 0.05) {
        const limB = Math.max(2, Math.floor(segs * sweepB));
        for (let i = 0; i <= limB; i++) ptsB.push(quadPoint(b0, b1, b2, i / segs));
      }
      return ptsB.length ? [ptsA, ptsB] : [ptsA];
    }

    if (style === 'dragon') {
      // 日暈の龍 · 頭舞い (Nhật Vựng Chi Long) — Coiling serpentine Sun Dragon sweeping across screen
      const pts = [];
      for (let i = 0; i <= limit; i++) {
        const u = i / segs;
        const x = reverse ? w * (1.06 - 1.12 * u) : w * (-0.06 + 1.12 * u);
        const y =
          h * (0.68 - 0.36 * u) +
          Math.sin(u * Math.PI * 3.2 - t * 6) * h * 0.2 * Math.sin(u * Math.PI);
        pts.push({ x, y });
      }
      return [pts];
    }

    if (style === 'rainbow' || style === 'heat-haze') {
      // 幻日虹 / 陽華突 (Ảo Nhật Hồng / Dương Hoa Đột) — Twin undulating solar ribbons
      const p0 = reverse ? { x: w * 1.08, y: h * 0.78 } : { x: -w * 0.08, y: h * 0.78 };
      const p1 = { x: w * 0.5, y: h * 0.32 };
      const p2 = reverse ? { x: -w * 0.08, y: h * 0.18 } : { x: w * 1.08, y: h * 0.18 };
      const pts1 = [];
      const pts2 = [];
      for (let i = 0; i <= limit; i++) {
        const u = i / segs;
        const pt = quadPoint(p0, p1, p2, u);
        const wave = Math.sin(u * 18 - t * 14) * 20 * Math.sin(u * Math.PI);
        pts1.push({ x: pt.x, y: pt.y - 22 + wave });
        pts2.push({ x: pt.x, y: pt.y + 22 - wave * 0.85 });
      }
      return [pts1, pts2];
    }

    // Default: 円舞 (Viên Vũ) — Iconic Hinokami Kagura diagonal crescent slash
    const p0 = reverse ? { x: w * 1.08, y: h * 0.8 } : { x: -w * 0.08, y: h * 0.8 };
    const p1 = { x: w * 0.5, y: h * 0.34 };
    const p2 = reverse ? { x: -w * 0.08, y: h * 0.16 } : { x: w * 1.08, y: h * 0.16 };
    const pts = [];
    for (let i = 0; i <= limit; i++) pts.push(quadPoint(p0, p1, p2, i / segs));
    return [pts];
  }

  H.fx = {
    quadPoint,
    drawUkiyoFireArc,
    drawSpeedlines,
    drawShockwave,
    updateAndDrawSparks,
    getFormPoints,
  };
})();
