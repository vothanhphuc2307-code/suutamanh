/* ==========================================================================
   Ambient Hinokami Kagura Floating Embers Engine (Canvas 2D)
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  H.initAmbientEmbers = function initAmbientEmbers() {
    const canvas = document.getElementById('ember-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let pointerX = 0.5;
    let rafId = null;

    const EMBER_COUNT = 64;
    const embers = [];

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createEmber(randomY = false) {
      const isHot = Math.random() < 0.38;
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : h + 10 + Math.random() * 60,
        r: isHot ? 1.5 + Math.random() * 2.4 : 0.9 + Math.random() * 1.7,
        vy: -(0.4 + Math.random() * 1.05),
        vx: (Math.random() - 0.5) * 0.45,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.016 + Math.random() * 0.025,
        alpha: 0.28 + Math.random() * 0.65,
        hue: isHot ? 42 + Math.random() * 14 : 8 + Math.random() * 24,
      };
    }

    resize();
    for (let i = 0; i < EMBER_COUNT; i++) embers.push(createEmber(true));

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener(
      'pointermove',
      (e) => {
        pointerX = e.clientX / Math.max(w, 1);
      },
      { passive: true }
    );

    function tick() {
      if (document.hidden) {
        rafId = null;
        return;
      }
      ctx.clearRect(0, 0, w, h);
      if (document.body.classList.contains('reduced-fx')) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const wind = (pointerX - 0.5) * 0.6;
      const topFadeDist = Math.max(h * 0.25, 1);

      for (let i = 0; i < embers.length; i++) {
        const p = embers[i];
        p.wobblePhase += p.wobbleSpeed;
        p.x += p.vx + wind + Math.sin(p.wobblePhase) * 0.48;
        p.y += p.vy;

        const fadeEdge = Math.min(1, p.y / topFadeDist);
        const a = p.alpha * Math.max(0, fadeEdge);

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.4);
        grad.addColorStop(0, `hsla(${p.hue}, 100%, 85%, ${a})`);
        grad.addColorStop(0.4, `hsla(${p.hue - 10}, 100%, 56%, ${a * 0.72})`);
        grad.addColorStop(1, 'hsla(4, 95%, 45%, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
        ctx.fill();

        if (p.y < -20 || p.x < -30 || p.x > w + 30) {
          embers[i] = createEmber(false);
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    });

    rafId = requestAnimationFrame(tick);
  };
})();
