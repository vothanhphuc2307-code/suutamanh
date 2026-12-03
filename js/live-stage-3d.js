/* ==========================================================================
   2.5D / 3D Live Wallpaper Portrait & Fullscreen Wallpaper Engine Mode
   - GPU WebGL 2.5D Depth-Parallax + Living Flame Turbulence + Haori Wind Wave
     + 4K Clarity Unsharp Mask + Seamless Black-Key Alpha Extraction
   - Automatic file:/// CORS-safe fallback to CSS 3D Multi-Plane Parallax
   - Controls BOTH the Hero 3D Live Showcase AND Fullscreen 4K Live Wallpaper
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  const SCENES = [
    {
      id: 'dragon',
      label: '🔥 Rồng Lửa Viên Vũ',
      jp: 'ヒノカミ神楽 · 円舞',
      src: './assets/tanjiro-hinokami.jpg',
      isPhoto: false,
    },
    {
      id: 'unsheathe',
      label: '⚔ Rút Kiếm Nhật Luân',
      jp: '全集中 · 日の呼吸',
      src: './assets/tanjiro-pose1-unsheathe.jpg',
      isPhoto: false,
    },
    {
      id: 'lunge',
      label: '⚡ Lao Chém Hỏa Long',
      jp: 'ヒノカミ神楽 · 烈日紅鏡',
      src: './assets/tanjiro-pose2-lunge.jpg',
      isPhoto: false,
    },
    {
      id: 'aftermath',
      label: '🌋 Dứt Điểm Tàn Hỏa',
      jp: '日の呼吸 · 斬',
      src: './assets/tanjiro-pose4-aftermath.jpg',
      isPhoto: false,
    },
    {
      id: 'bien-hoa',
      label: '✨ Biên Hòa 325 Năm',
      jp: '肆ノ型 · BIÊN HÒA 325 NĂM',
      src: './assets/photos/04_Con_duong_Anh_sang_02.jpg',
      isPhoto: true,
    },
  ];

  const LIVE_VERT = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const LIVE_FRAG = `
    precision highp float;
    varying vec2 vUv;

    uniform sampler2D uTex;
    uniform vec2 uTexel;
    uniform float uTime;
    uniform vec2 uCam;
    uniform float uIsPhoto;
    uniform vec2 uCoverScale;
    uniform vec2 uCoverOffset;

    void main() {
      // Exact aspect-preserving UV mapping (zero stretching at any aspect ratio!)
      vec2 baseUv = (vUv - 0.5) * uCoverScale + 0.5 + uCoverOffset;
      if (baseUv.x < 0.0 || baseUv.x > 1.0 || baseUv.y < 0.0 || baseUv.y > 1.0) {
        discard;
      }

      // 1. Estimate synthetic 2.5D depth map from composition + luminance
      vec4 raw = texture2D(uTex, baseUv);
      float rawLuma = dot(raw.rgb, vec3(0.299, 0.587, 0.114));
      float centerDist = length((baseUv - vec2(0.54, 0.50)) * vec2(1.1, 1.25));
      float depth = uIsPhoto > 0.5
        ? clamp(0.25 + (1.0 - baseUv.y) * 0.35 + rawLuma * 0.45, 0.0, 1.0)
        : clamp(1.0 - centerDist * 0.95 + rawLuma * 0.35, 0.0, 1.0);

      // 2. Smooth 2.5D Stereoscopic Camera Parallax + Autonomous Cinema Breath
      float breath = sin(uTime * 1.35) * 0.0045;
      vec2 camShift = vec2(uCam.x, -uCam.y) * (depth - 0.38) * (uIsPhoto > 0.5 ? 0.022 : 0.032);
      vec2 uv = baseUv + camShift;

      // Subtle breathing scale centered on character torso
      if (uIsPhoto < 0.5) {
        vec2 pivot = vec2(0.55, 0.56);
        uv = pivot + (uv - pivot) * (1.0 - breath);
      }

      // 3. Living Flame Turbulence & Haori Cloth Wind Wave (Wallpaper Engine magic!)
      vec4 midSample = texture2D(uTex, clamp(uv, 0.002, 0.998));
      float fireMask = smoothstep(0.22, 0.78, midSample.r - midSample.b * 0.65)
                     * smoothstep(0.24, 0.72, max(midSample.r, midSample.g));
      float haoriMask = smoothstep(0.06, 0.32, midSample.g - midSample.r * 0.78);

      if (uIsPhoto < 0.5) {
        // Rising organic heat-shimmer & flicker ONLY on Hinokami flames
        vec2 flameDisp = vec2(
          sin(uv.y * 22.0 - uTime * 5.2 + uv.x * 8.0),
          cos(uv.x * 18.0 - uTime * 4.4) - 0.65
        ) * 0.0042 * fireMask;

        // Silky low-frequency breeze ripple on Tanjiro's green-black checkered haori
        vec2 clothDisp = vec2(
          sin(uv.y * 9.0 + uTime * 2.1) * 0.0030,
          cos(uv.x * 11.0 - uTime * 1.7) * 0.0022
        ) * haoriMask;

        uv = clamp(uv + flameDisp + clothDisp, 0.002, 0.998);
      } else {
        // Subtle heat/water reflection shimmer on Biên Hòa night lanterns
        float glowMask = smoothstep(0.55, 0.98, rawLuma);
        uv.x += sin(uv.y * 32.0 - uTime * 2.6) * 0.0012 * glowMask;
        uv = clamp(uv, 0.002, 0.998);
      }

      // 4. 4K Clarity Unsharp Mask (4-tap crisp anime ink & photo detail enhancement)
      vec3 c0 = texture2D(uTex, uv).rgb;
      vec3 cN = texture2D(uTex, uv + vec2(0.0, -uTexel.y)).rgb;
      vec3 cS = texture2D(uTex, uv + vec2(0.0,  uTexel.y)).rgb;
      vec3 cE = texture2D(uTex, uv + vec2( uTexel.x, 0.0)).rgb;
      vec3 cW = texture2D(uTex, uv + vec2(-uTexel.x, 0.0)).rgb;
      vec3 blur = (cN + cS + cE + cW) * 0.25;
      vec3 col = clamp(c0 + (c0 - blur) * 0.42, 0.0, 1.35);

      // 5. Dynamic HDR Rim Pulse on Flames / Night Lights
      float pulse = 0.92 + 0.14 * sin(uTime * 3.8 + uv.x * 6.0);
      if (uIsPhoto < 0.5) {
        col += vec3(1.0, 0.48, 0.08) * fireMask * 0.16 * pulse;
        // Soft specular blade gleam sweep
        float sweep = exp(-pow((uv.x * 0.9 + uv.y * 0.5) - fract(uTime * 0.18) * 2.4 + 0.5, 2.0) * 48.0);
        col += vec3(1.0, 0.92, 0.72) * sweep * smoothstep(0.35, 0.85, max(col.r, col.g)) * 0.28;
      } else {
        float lanternBloom = smoothstep(0.62, 0.98, dot(col, vec3(0.3, 0.55, 0.15)));
        col += vec3(1.0, 0.64, 0.22) * lanternBloom * 0.18 * pulse;
      }

      // 6. Clean JPEG-Dust-Free Black-Key Alpha Extraction for Tanjiro Artworks
      float alpha = 1.0;
      if (uIsPhoto < 0.5) {
        float peak = max(col.r, max(col.g, col.b));
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        // Clean threshold above JPEG dark-void noise (0.045..0.11) -> zero speckles!
        alpha = smoothstep(0.045, 0.115, max(peak, luma * 1.1));
        // Soft outer frame feather
        vec2 edge = smoothstep(0.0, 0.06, baseUv) * smoothstep(1.0, 0.94, baseUv);
        alpha *= edge.x * edge.y;
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), alpha);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  /**
   * Reusable 2.5D WebGL Live Wallpaper Surface with automatic CSS 3D fallback
   */
  function createLiveSurface(canvas, fallbackImg, options = {}) {
    const fitMode = options.fit || 'contain'; // 'contain' or 'cover'
    let gl = null;
    let prog = null;
    let buf = null;
    let tex = null;
    let loc = null;
    let webglReady = false;
    let imgW = 1408;
    let imgH = 768;
    let isPhoto = false;
    let activeSrc = '';
    let simTime = 0;

    function initGL() {
      if (!canvas) return false;
      gl =
        canvas.getContext('webgl', {
          alpha: true,
          premultipliedAlpha: false,
          antialias: true,
          powerPreference: 'high-performance',
        }) || canvas.getContext('experimental-webgl');
      if (!gl) return false;

      const vs = compileShader(gl, gl.VERTEX_SHADER, LIVE_VERT);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, LIVE_FRAG);
      if (!vs || !fs) return false;
      prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;

      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      loc = {
        aPos: gl.getAttribLocation(prog, 'aPos'),
        uTex: gl.getUniformLocation(prog, 'uTex'),
        uTexel: gl.getUniformLocation(prog, 'uTexel'),
        uTime: gl.getUniformLocation(prog, 'uTime'),
        uCam: gl.getUniformLocation(prog, 'uCam'),
        uIsPhoto: gl.getUniformLocation(prog, 'uIsPhoto'),
        uCoverScale: gl.getUniformLocation(prog, 'uCoverScale'),
        uCoverOffset: gl.getUniformLocation(prog, 'uCoverOffset'),
      };
      return true;
    }

    const glSupported = initGL();

    function useFallback() {
      webglReady = false;
      if (canvas) canvas.classList.add('is-hidden');
      if (fallbackImg) fallbackImg.classList.remove('is-hidden');
    }

    function useWebGL() {
      webglReady = true;
      if (canvas) canvas.classList.remove('is-hidden');
      if (fallbackImg) fallbackImg.classList.add('is-hidden');
    }

    function uploadImage(img) {
      if (!glSupported || !gl || !tex) {
        useFallback();
        return;
      }
      try {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        imgW = img.naturalWidth || 1408;
        imgH = img.naturalHeight || 768;
        useWebGL();
      } catch {
        // Happens cleanly on local file:/// due to browser canvas origin policy
        useFallback();
      }
    }

    function setScene(scene) {
      if (!scene) return;
      isPhoto = Boolean(scene.isPhoto);
      if (fallbackImg) {
        fallbackImg.src = scene.src;
        fallbackImg.alt = scene.label;
        fallbackImg.classList.toggle('is-photo-mode', isPhoto);
      }
      if (activeSrc === scene.src && webglReady) return;
      activeSrc = scene.src;

      const loader = new Image();
      loader.decoding = 'async';
      loader.onload = () => {
        if (activeSrc === scene.src) uploadImage(loader);
      };
      loader.onerror = useFallback;
      loader.src = scene.src;
    }

    function resize() {
      if (!canvas || !gl) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = H.clock ? H.clock.getRenderDpr(rect.width, rect.height, 2) : Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.floor(rect.width * dpr);
      const ch = Math.floor(rect.height * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      gl.viewport(0, 0, cw, ch);
    }

    function draw(dt, camX, camY) {
      simTime += dt;
      if (!webglReady || !gl || !prog) return;
      resize();
      if (canvas.width < 2 || canvas.height < 2) return;

      const viewAspect = canvas.width / Math.max(canvas.height, 1);
      const imgAspect = imgW / Math.max(imgH, 1);

      const useCover = isPhoto || fitMode === 'cover';
      let scaleX = 1;
      let scaleY = 1;
      if (useCover) {
        if (viewAspect > imgAspect) {
          scaleY = imgAspect / viewAspect;
        } else {
          scaleX = viewAspect / imgAspect;
        }
      } else {
        if (viewAspect > imgAspect) {
          scaleX = viewAspect / imgAspect;
        } else {
          scaleY = imgAspect / viewAspect;
        }
      }

      // Slight uniform zoom (0.94) in cover mode so 2.5D parallax never exposes edges
      const safeMargin = useCover ? 0.94 : 1.0;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc.aPos);
      gl.vertexAttribPointer(loc.aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(loc.uTex, 0);
      gl.uniform2f(loc.uTexel, 1 / Math.max(imgW, 1), 1 / Math.max(imgH, 1));
      gl.uniform1f(loc.uTime, simTime);
      gl.uniform2f(loc.uCam, camX, camY);
      gl.uniform1f(loc.uIsPhoto, isPhoto ? 1.0 : 0.0);
      gl.uniform2f(loc.uCoverScale, scaleX * safeMargin, scaleY * safeMargin);
      gl.uniform2f(loc.uCoverOffset, 0.0, 0.0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    return {
      setScene,
      draw,
      resize,
      isWebGLActive: () => webglReady,
    };
  }

  /* ==========================================================================
     Initialize Hero 3D Live Diorama + Fullscreen 4K Live Wallpaper Theater
     ========================================================================== */
  H.initLiveStage3D = function initLiveStage3D(sfx = null) {
    // 1. Hero 3D Live Frame
    const heroFrame = document.getElementById('hero-featured-frame');
    const heroCanvas = document.getElementById('hero-live-canvas');
    const heroImg = document.getElementById('hero-live-img');
    const heroTag = document.getElementById('hero-frame-tag');
    const heroTitle = document.getElementById('hero-frame-title');
    const heroModeBtns = document.querySelectorAll('[data-hero-scene]');

    // 2. Fullscreen Live Wallpaper Overlay
    const wpOverlay = document.getElementById('live-wallpaper-overlay');
    const wpStage = document.getElementById('wp-3d-stage');
    const wpCanvas = document.getElementById('wp-live-canvas');
    const wpImg = document.getElementById('wp-live-img');
    const wpSlashCanvas = document.getElementById('wp-slash-canvas');
    const wpJpEl = document.getElementById('wp-scene-jp');
    const wpFpsReadout = document.getElementById('wp-fps-readout');
    const wpSceneBar = document.getElementById('wp-scene-bar');
    const wpLetterboxBtn = document.getElementById('wp-letterbox-btn');
    const wpExitBtn = document.getElementById('wp-exit-btn');
    const wpFpsBtn = document.getElementById('wp-fps-btn');

    const heroSurface = heroCanvas ? createLiveSurface(heroCanvas, heroImg, { fit: 'contain' }) : null;
    const wpSurface = wpCanvas ? createLiveSurface(wpCanvas, wpImg, { fit: 'contain' }) : null;

    let heroSceneId = 'dragon';
    let wpSceneId = 'dragon';
    let wpOpen = false;
    let simTime = 0;
    let hudTimer = null;

    // Interactive Click-to-Slash inside Fullscreen Live Wallpaper Mode
    const wpSlashCtx = wpSlashCanvas ? wpSlashCanvas.getContext('2d') : null;
    let wpActiveSlash = null;
    const wpSparks = [];

    function selectHeroScene(id) {
      const scene = SCENES.find((s) => s.id === id) || SCENES[0];
      heroSceneId = scene.id;
      if (heroSurface) heroSurface.setScene(scene);
      if (heroTag) heroTag.textContent = scene.jp;
      if (heroTitle) {
        heroTitle.textContent =
          scene.id === 'bien-hoa'
            ? 'Con đường ánh sáng ven sông Đồng Nai'
            : 'Tanjiro · Hơi Thở Mặt Trời 3D Live';
      }
      heroModeBtns.forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-hero-scene') === scene.id);
      });
    }

    function selectWpScene(id) {
      const scene = SCENES.find((s) => s.id === id) || SCENES[0];
      wpSceneId = scene.id;
      if (wpSurface) wpSurface.setScene(scene);
      if (wpJpEl) wpJpEl.textContent = scene.jp;
      if (wpSceneBar) {
        wpSceneBar.querySelectorAll('[data-wp-scene]').forEach((b) => {
          b.classList.toggle('is-active', b.getAttribute('data-wp-scene') === scene.id);
        });
      }
    }

    // Build Fullscreen Live Wallpaper Scene Switcher Pills
    if (wpSceneBar) {
      wpSceneBar.innerHTML = '';
      for (const s of SCENES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wp-pill';
        btn.setAttribute('data-wp-scene', s.id);
        btn.textContent = s.label;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          selectWpScene(s.id);
          if (sfx) sfx.playChime(740);
          triggerWallpaperSlash(0.5, 0.5, s.id === 'bien-hoa' ? 'rainbow' : 'waltz');
        });
        wpSceneBar.appendChild(btn);
      }
    }

    heroModeBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectHeroScene(btn.getAttribute('data-hero-scene'));
        if (sfx) sfx.playChime(698);
      });
    });

    function resizeWpSlash() {
      if (!wpSlashCanvas || !wpSlashCtx) return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const dpr = H.clock ? H.clock.getRenderDpr(w, h, 2) : Math.min(window.devicePixelRatio || 1, 2);
      wpSlashCanvas.width = Math.floor(w * dpr);
      wpSlashCanvas.height = Math.floor(h * dpr);
      wpSlashCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function triggerWallpaperSlash(nx = 0.5, ny = 0.5, forcedStyle = null) {
      if (!wpOpen || !wpSlashCtx) return;
      resizeWpSlash();
      const styles = ['waltz', 'blue-sky', 'raging-sun', 'dragon', 'fire-wheel'];
      const style = forcedStyle || styles[Math.floor(Math.random() * styles.length)];
      wpActiveSlash = {
        style,
        start: performance.now(),
        duration: 620,
        reverse: nx > 0.5,
      };
      if (H.wallpaper3d) H.wallpaper3d.triggerSlashPulse(nx, ny);
      if (sfx) sfx.playHinokamiSlash(0.85);
    }

    function showWpHudTemporarily() {
      if (!wpOverlay) return;
      wpOverlay.classList.remove('is-hud-hidden');
      clearTimeout(hudTimer);
      hudTimer = setTimeout(() => {
        if (wpOpen) wpOverlay.classList.add('is-hud-hidden');
      }, 4200);
    }

    function openWallpaperMode(initialScene = null) {
      if (!wpOverlay) return;
      wpOpen = true;
      if (initialScene) selectWpScene(initialScene);
      document.body.classList.add('wallpaper-mode');
      wpOverlay.classList.add('is-open');
      wpOverlay.setAttribute('aria-hidden', 'false');
      if (H.wallpaper3d) {
        H.wallpaper3d.setPaused(false);
        H.wallpaper3d.setIntensity(1.42);
      }
      resizeWpSlash();
      showWpHudTemporarily();
      if (sfx) {
        sfx.unlock();
        sfx.playUnsheathe();
      }
    }

    function closeWallpaperMode() {
      if (!wpOverlay || !wpOpen) return;
      wpOpen = false;
      clearTimeout(hudTimer);
      wpActiveSlash = null;
      wpSparks.length = 0;
      document.body.classList.remove('wallpaper-mode');
      wpOverlay.classList.remove('is-open', 'is-hud-hidden');
      wpOverlay.setAttribute('aria-hidden', 'true');
      if (H.wallpaper3d) H.wallpaper3d.setIntensity(1.0);
    }

    if (wpOverlay) {
      wpOverlay.addEventListener('pointermove', showWpHudTemporarily, { passive: true });
      wpOverlay.addEventListener('click', (e) => {
        if (e.target.closest('.wp-hud') || e.target.closest('button')) return;
        const nx = e.clientX / Math.max(window.innerWidth, 1);
        const ny = e.clientY / Math.max(window.innerHeight, 1);
        triggerWallpaperSlash(nx, ny);
      });
    }

    if (wpExitBtn) {
      wpExitBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeWallpaperMode();
      });
    }

    if (wpLetterboxBtn && wpOverlay) {
      wpLetterboxBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const active = wpOverlay.classList.toggle('is-cinema-bars');
        wpLetterboxBtn.setAttribute('aria-pressed', String(active));
        if (sfx) sfx.playChime(620);
      });
    }

    if (wpFpsBtn && H.clock) {
      wpFpsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        H.clock.cycleFps();
        if (sfx) sfx.playChime(780);
      });
    }

    document.addEventListener('keydown', (e) => {
      if (wpOpen && e.key === 'Escape') {
        e.preventDefault();
        closeWallpaperMode();
      }
    });

    window.addEventListener('resize', () => {
      if (wpOpen) resizeWpSlash();
    });

    // Initialize default scenes
    selectHeroScene('dragon');
    selectWpScene('dragon');

    // Subscribe to unified Cinema Clock (24 / 30 / 60 FPS)
    if (H.clock) {
      H.clock.subscribe('live-stage-3d', (now, dt, frameIndex) => {
        if (document.body.classList.contains('reduced-fx')) return;
        simTime += dt;

        const p = H.wallpaper3d ? H.wallpaper3d.getPointerState() : { camX: 0, camY: 0 };
        // Autonomous gentle figure-8 camera orbit blended with mouse tracking (true Live Wallpaper feel!)
        const autoX = Math.sin(simTime * 0.42) * 0.28;
        const autoY = Math.cos(simTime * 0.31) * 0.18;
        const camX = p.camX * 0.85 + autoX;
        const camY = p.camY * 0.85 + autoY;

        // Render Hero 3D Stage only when visible on screen and fullscreen wallpaper isn't covering it
        if (!wpOpen && heroFrame && heroSurface && window.scrollY < window.innerHeight * 1.35) {
          heroSurface.draw(dt, camX, camY);
          const rotY = camX * 8.5;
          const rotX = camY * 6.5;
          heroFrame.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
        }

        // Render Fullscreen 4K Live Wallpaper Mode
        if (wpOpen && wpSurface) {
          wpSurface.draw(dt, camX * 1.15, camY * 1.15);

          if (wpStage) {
            const rotY = camX * 7.5;
            const rotX = camY * 5.2;
            const swayY = Math.sin(simTime * 1.1) * 6;
            wpStage.style.transform = `perspective(1400px) translate3d(0, ${swayY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
          }

          // Update live FPS readout every 12 frames
          if (wpFpsReadout && frameIndex % 12 === 0) {
            const target = H.clock.getTargetFps();
            const actual = H.clock.getMeasuredFps();
            const q = H.clock.getQualityScale();
            const tier = q >= 0.98 ? '4K ULTRA' : q >= 0.82 ? '4K HIGH' : 'SMOOTH';
            wpFpsReadout.textContent = `${actual}/${target} FPS · ${tier}`;
          }

          // Draw interactive click-slash FX over Fullscreen Live Wallpaper
          if (wpSlashCtx && (wpActiveSlash || wpSparks.length > 0)) {
            const w = window.innerWidth;
            const h = window.innerHeight;
            wpSlashCtx.clearRect(0, 0, w, h);

            if (wpActiveSlash && H.fx) {
              const elapsed = now - wpActiveSlash.start;
              const t = Math.min(1, elapsed / wpActiveSlash.duration);
              const sweep = Math.min(1, t / 0.44);
              const fade = t < 0.42 ? 1 : Math.max(0, 1 - (t - 0.42) / 0.58);

              if (t > 0.14) {
                H.fx.drawShockwave(wpSlashCtx, w * 0.5, h * 0.5, Math.max(w, h) * 0.65, (t - 0.14) / 0.78, 0.85);
              }
              const ribbons = H.fx.getFormPoints(wpActiveSlash.style, w, h, sweep, t, wpActiveSlash.reverse);
              for (let r = 0; r < ribbons.length; r++) {
                const pts = ribbons[r];
                H.fx.drawUkiyoFireArc(wpSlashCtx, pts, {
                  fade: r === 0 ? fade : fade * 0.85,
                  scale: r === 0 ? 1.25 : 0.9,
                  time: elapsed,
                  hueShift: r * 8,
                });
                if (sweep < 1 && pts.length) {
                  const tip = pts[pts.length - 1];
                  for (let k = 0; k < 10; k++) {
                    const a = Math.random() * Math.PI * 2;
                    const spd = 3.2 + Math.random() * 13.5;
                    wpSparks.push({
                      x: tip.x,
                      y: tip.y,
                      prevX: tip.x,
                      prevY: tip.y,
                      vx: Math.cos(a) * spd,
                      vy: Math.sin(a) * spd - 1.6,
                      size: 2 + Math.random() * 4.2,
                      life: 1,
                      decay: 0.024 + Math.random() * 0.02,
                      hue: Math.random() < 0.42 ? 48 : 14 + Math.random() * 24,
                      drag: 0.955,
                      gravity: 0.07,
                    });
                  }
                }
              }
              if (t >= 1) wpActiveSlash = null;
            }

            if (wpSparks.length > 0 && H.fx) {
              H.fx.updateAndDrawSparks(wpSlashCtx, wpSparks, dt);
            }
          }
        }
      });
    }

    return {
      openWallpaperMode,
      closeWallpaperMode,
      isWallpaperOpen: () => wpOpen,
      selectHeroScene,
      getHeroSceneId: () => heroSceneId,
    };
  };
})();
