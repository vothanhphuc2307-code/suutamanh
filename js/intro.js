/* ==========================================================================
   4K 30 FPS 3D Live Wallpaper Opening Intro — Tanjiro Hinokami Kagura
   - GPU WebGL Volumetric 3D Solar Eclipse + Flowing Fire Mist + Depth Bokeh
   - Living 2.5D/3D Tanjiro Shader: Depth Parallax, Haori Wind Wave, Living Flames,
     4K Clarity Unsharp Mask & Smooth Fire-Dissolve Morphing Across All 4 Poses
   - Shader-Native Diagonal Screen Cleave Reveal (true alpha transparency!)
   - Locked to 30 FPS via Hinokami.clock + automatic file:/// CSS-3D fallback
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  const POSE_SOURCES = [
    './assets/tanjiro-pose1-unsheathe.jpg', // 0: Unsheathe Crouch
    './assets/tanjiro-pose2-lunge.jpg',     // 1: Mid-Air Explosive Lunge
    './assets/tanjiro-hinokami.jpg',        // 2: Hinokami Kagura Sun Dragon Climax
    './assets/tanjiro-pose4-aftermath.jpg', // 3: Warrior Landing Follow-Through
  ];

  const INTRO_VERT = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const INTRO_FRAG = `
    precision highp float;
    varying vec2 vUv;

    uniform vec2 uRes;
    uniform float uTime;
    uniform vec2 uCam;
    uniform float uZoom;
    uniform float uRoll;
    uniform sampler2D uTexA;
    uniform sampler2D uTexB;
    uniform vec2 uImgSizeA;
    uniform vec2 uImgSizeB;
    uniform float uMorph;
    uniform float uCharAlpha;
    uniform float uEclipse;
    uniform float uFlash;
    uniform float uCleave;
    uniform float uFissure;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 3; i++) {
        v += a * noise(p);
        p = rot * p * 2.05;
        a *= 0.5;
      }
      return v;
    }

    vec2 rotate2d(vec2 p, float a) {
      float s = sin(a);
      float c = cos(a);
      return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
    }

    vec3 acesToneMap(vec3 x) {
      float a = 2.51;
      float b = 0.03;
      float c = 2.43;
      float d = 0.59;
      float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    // 3D Volumetric Hinokami Solar Eclipse Backdrop + Depth Embers
    vec3 renderEclipseSky(vec2 uv, vec2 cam, float time, float eclipsePower) {
      float aspect = uRes.x / max(uRes.y, 1.0);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

      vec3 col = mix(vec3(0.025, 0.008, 0.02), vec3(0.075, 0.014, 0.026), smoothstep(1.0, 0.0, uv.y));

      // Solar Eclipse centered slightly behind Tanjiro
      vec2 sunCenter = vec2(0.04, -0.04) - cam * 0.055;
      vec2 sp = p - sunCenter;
      float d = length(sp);
      float ang = atan(sp.y, sp.x);

      // Rotating corona rays
      float rays = sin(ang * 14.0 - time * 0.75) * 0.5 + 0.5;
      rays *= sin(ang * 7.0 + time * 0.45) * 0.5 + 0.5;

      float corona = exp(-abs(d - 0.30) * 14.0) * (1.1 + 0.55 * rays) * eclipsePower;
      float halo = exp(-d * 2.4) * 0.65 * eclipsePower;
      col += vec3(0.95, 0.16, 0.06) * halo;
      col += vec3(1.0, 0.62, 0.16) * corona;

      // Dark eclipse core
      float coreMask = smoothstep(0.285, 0.255, d);
      col = mix(col, vec3(0.015, 0.005, 0.012), coreMask * 0.92 * eclipsePower);

      // 3D Volumetric Drifting Fire Mist
      vec2 mistUv = p * vec2(1.4, 2.2) + vec2(time * 0.09, -time * 0.18) - cam * 0.08;
      float mist = fbm(mistUv);
      float mistBand = smoothstep(0.0, 0.85, uv.y) * smoothstep(0.32, 0.88, mist);
      col += vec3(0.55, 0.09, 0.04) * mistBand * 0.45 * eclipsePower;

      // 3D Perspective Depth Bokeh Embers (2 layers)
      for (int layer = 0; layer < 2; layer++) {
        float fl = float(layer) + 1.0;
        vec2 gridUv = p * (5.5 + fl * 4.0) + vec2(cam.x * (0.25 * fl), -time * (0.38 + fl * 0.22));
        vec2 cid = floor(gridUv);
        vec2 cf = fract(gridUv) - 0.5;
        float rnd = hash21(cid + fl * 17.3);
        if (rnd > 0.78) {
          vec2 off = vec2(hash21(cid + 3.1) - 0.5, hash21(cid + 9.7) - 0.5) * 0.55;
          float ed = length(cf - off);
          float rad = mix(0.18, 0.07, fl - 1.0);
          float spark = smoothstep(rad, 0.0, ed) * (0.45 + 0.55 * sin(time * 4.0 + rnd * 20.0));
          vec3 eCol = mix(vec3(1.0, 0.35, 0.08), vec3(1.0, 0.85, 0.35), fract(rnd * 13.7));
          col += eCol * spark * 0.72;
        }
      }

      return col;
    }

    // Living 2.5D/3D Pose Sampler (Depth Parallax + Flame Turbulence + Haori Cloth + 4K Sharpen)
    vec4 sampleLivingPose(sampler2D tex, vec2 imgSize, vec2 screenUv, vec2 cam, float zoom, float roll, float time) {
      float viewAspect = uRes.x / max(uRes.y, 1.0);
      float imgAspect = imgSize.x / max(imgSize.y, 1.0);

      // Aspect-preserving contain fit (keeps full sword & flames visible at any viewport)
      vec2 fitScale = viewAspect > imgAspect
        ? vec2(viewAspect / imgAspect, 1.0)
        : vec2(1.0, imgAspect / viewAspect);

      vec2 centered = rotate2d(screenUv - 0.5, roll);
      vec2 baseUv = (centered / zoom) * fitScale * 1.02 + 0.5;

      // Soft feathered edge mask prevents ANY rectangular box edge
      float edgeMask = smoothstep(0.0, 0.075, baseUv.x)
                     * smoothstep(1.0, 0.925, baseUv.x)
                     * smoothstep(0.0, 0.075, baseUv.y)
                     * smoothstep(1.0, 0.925, baseUv.y);
      if (edgeMask <= 0.001) return vec4(0.0);

      vec2 clampedBase = clamp(baseUv, 0.002, 0.998);
      vec4 raw = texture2D(tex, clampedBase);
      float rawLuma = dot(raw.rgb, vec3(0.299, 0.587, 0.114));

      // Synthetic 2.5D depth parallax + subtle organic breathing
      float centerDist = length((clampedBase - vec2(0.52, 0.50)) * vec2(1.05, 1.25));
      float depth = clamp(1.0 - centerDist * 0.92 + rawLuma * 0.35, 0.0, 1.0);
      float breath = sin(time * 2.1) * 0.0055;

      vec2 uv = clampedBase + vec2(cam.x, -cam.y) * (depth - 0.35) * 0.036;
      vec2 pivot = vec2(0.54, 0.54);
      uv = pivot + (uv - pivot) * (1.0 - breath);

      // Living Flame Heat Turbulence + Haori Checkered Cloth Wind Wave
      vec4 mid = texture2D(tex, clamp(uv, 0.002, 0.998));
      float fireMask = smoothstep(0.20, 0.76, mid.r - mid.b * 0.65)
                     * smoothstep(0.22, 0.70, max(mid.r, mid.g));
      float haoriMask = smoothstep(0.05, 0.28, mid.g - mid.r * 0.78);

      vec2 flameDisp = vec2(
        sin(uv.y * 24.0 - time * 6.2 + uv.x * 8.0),
        cos(uv.x * 19.0 - time * 5.0) - 0.65
      ) * 0.0048 * fireMask;

      vec2 clothDisp = vec2(
        sin(uv.y * 10.0 + time * 2.6) * 0.0038,
        cos(uv.x * 12.0 - time * 2.1) * 0.0026
      ) * haoriMask;

      uv = clamp(uv + flameDisp + clothDisp, 0.002, 0.998);

      // 4K Clarity 4-Tap Unsharp Mask
      vec2 texel = 1.0 / max(imgSize, vec2(1.0));
      vec3 c0 = texture2D(tex, uv).rgb;
      vec3 blur = (
        texture2D(tex, uv + vec2(texel.x, 0.0)).rgb +
        texture2D(tex, uv - vec2(texel.x, 0.0)).rgb +
        texture2D(tex, uv + vec2(0.0, texel.y)).rgb +
        texture2D(tex, uv - vec2(0.0, texel.y)).rgb
      ) * 0.25;
      vec3 sharp = clamp(c0 + (c0 - blur) * 0.45, 0.0, 1.25);

      // Living fire brightness shimmer
      sharp += vec3(0.18, 0.07, 0.01) * fireMask * (0.5 + 0.5 * sin(time * 9.0 + uv.y * 16.0));

      // Seamless Black-Key Alpha Extraction
      float maxC = max(sharp.r, max(sharp.g, sharp.b));
      float alpha = smoothstep(0.045, 0.16, maxC) * edgeMask;

      return vec4(sharp, alpha);
    }

    void main() {
      vec2 screenUv = vUv;
      float edgeGlow = 0.0;

      // 1. Diagonal Cleave Split along (0, 0.76) -> (1, 0.24)
      if (uCleave > 0.001) {
        vec2 sep = vec2(0.22, 0.38) * uCleave;
        float rotAng = 0.055 * uCleave;

        // Check Top-Left half
        vec2 pTL = rotate2d((screenUv + sep) - 0.5, rotAng) + 0.5;
        float lineTL = pTL.y - (0.76 - 0.52 * pTL.x);

        // Check Bottom-Right half
        vec2 pBR = rotate2d((screenUv - sep) - 0.5, -rotAng) + 0.5;
        float lineBR = pBR.y - (0.76 - 0.52 * pBR.x);

        if (lineTL <= 0.0 && pTL.x >= -0.02 && pTL.x <= 1.02 && pTL.y >= -0.02 && pTL.y <= 1.02) {
          screenUv = pTL;
          edgeGlow = exp(-abs(lineTL) * 58.0);
        } else if (lineBR > 0.0 && pBR.x >= -0.02 && pBR.x <= 1.02 && pBR.y >= -0.02 && pBR.y <= 1.02) {
          screenUv = pBR;
          edgeGlow = exp(-abs(lineBR) * 58.0);
        } else {
          // Inside the open cleaved gap: true transparent alpha reveals homepage!
          gl_FragColor = vec4(0.0);
          return;
        }
      } else if (uFissure > 0.001) {
        float lineD = abs(screenUv.y - (0.76 - 0.52 * screenUv.x));
        edgeGlow = exp(-lineD * 68.0) * uFissure;
      }

      // 2. Render 3D Volumetric Hinokami Sky
      vec3 sky = renderEclipseSky(screenUv, uCam, uTime, uEclipse);

      // 3. Render Living Tanjiro Pose(s) with Volumetric Fire-Dissolve Zoom-Blur Morph
      vec4 charCol = vec4(0.0);
      if (uCharAlpha > 0.005) {
        if (uMorph <= 0.005) {
          charCol = sampleLivingPose(uTexA, uImgSizeA, screenUv, uCam, uZoom, uRoll, uTime);
        } else if (uMorph >= 0.995) {
          charCol = sampleLivingPose(uTexB, uImgSizeB, screenUv, uCam, uZoom, uRoll, uTime);
        } else {
          float zoomOut = uZoom * (1.0 + uMorph * 0.11);
          float zoomIn = uZoom * (1.0 - (1.0 - uMorph) * 0.10);
          vec4 a = sampleLivingPose(uTexA, uImgSizeA, screenUv, uCam, zoomOut, uRoll - uMorph * 0.03, uTime);
          vec4 b = sampleLivingPose(uTexB, uImgSizeB, screenUv, uCam, zoomIn, uRoll + (1.0 - uMorph) * 0.03, uTime);

          float dissolve = fbm(screenUv * 5.2 + vec2(0.0, -uTime * 1.4));
          float thresh = smoothstep(uMorph - 0.22, uMorph + 0.22, dissolve);
          charCol = mix(b, a, thresh);

          // Blazing molten gold seam along the fire-dissolve morph frontier
          float seam = exp(-abs(dissolve - uMorph) * 14.0) * sin(uMorph * 3.14159);
          charCol.rgb += vec3(1.0, 0.52, 0.12) * seam * 1.35 * max(a.a, b.a);
        }
        charCol.a *= uCharAlpha;
      }

      // Additive flame bloom + solid cel-shaded character composite
      vec3 col = mix(sky, max(sky * 0.45, charCol.rgb), charCol.a);
      col += charCol.rgb * charCol.a * 0.16;

      // Molten incandescent edge along the diagonal sword cleave
      if (edgeGlow > 0.01) {
        col += vec3(1.0, 0.42, 0.08) * edgeGlow * 1.8;
        col += vec3(1.0, 0.96, 0.85) * pow(edgeGlow, 3.0) * 2.2;
      }

      // Impact Flash & Filmic Vignette + ACES 4K Grading
      col += vec3(1.0, 0.88, 0.68) * uFlash * 0.9;
      float vig = 1.0 - dot(screenUv - 0.5, screenUv - 0.5) * 0.65;
      col *= vig;
      col = acesToneMap(col);

      gl_FragColor = vec4(col, 1.0);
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

  H.createHinokamiIntro = function createHinokamiIntro(sfx = null) {
    const overlay = document.getElementById('hinokami-intro');
    const glCanvas = document.getElementById('intro-webgl-canvas');
    const slashCanvas = document.getElementById('intro-slash-canvas');
    const stage = overlay ? overlay.querySelector('.intro-stage') : null;
    const skipBtn = document.getElementById('intro-skip-btn');
    const poseImgs = overlay ? Array.from(overlay.querySelectorAll('.intro-tanjiro-img')) : [];
    const jpTagEl = overlay ? overlay.querySelector('.intro-jp-tag') : null;
    const viSubEl = overlay ? overlay.querySelector('.intro-vi-sub') : null;
    if (!overlay || !slashCanvas) return { play: () => {}, finish: () => {} };

    const slashCtx = slashCanvas.getContext('2d');
    let unsubClock = null;
    let timers = [];
    let isPlaying = false;
    let playRunId = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;

    // Mouse parallax inside intro
    const camState = { targetX: 0, targetY: 0, x: 0, y: 0 };
    window.addEventListener(
      'pointermove',
      (e) => {
        if (!isPlaying) return;
        camState.targetX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2.0;
        camState.targetY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2.0;
      },
      { passive: true }
    );

    // Optional GPU WebGL 4K Intro Renderer
    let gl = null;
    let prog = null;
    let quadBuf = null;
    let loc = null;
    const textures = [null, null, null, null];
    const imgSizes = [
      [1408, 768],
      [1408, 768],
      [1408, 768],
      [1408, 768],
    ];
    let webglReady = false;

    function initWebGL() {
      if (!glCanvas) return false;
      gl =
        glCanvas.getContext('webgl', {
          alpha: true,
          premultipliedAlpha: false,
          antialias: true,
          powerPreference: 'high-performance',
        }) || glCanvas.getContext('experimental-webgl');
      if (!gl) return false;

      const vs = compileShader(gl, gl.VERTEX_SHADER, INTRO_VERT);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, INTRO_FRAG);
      if (!vs || !fs) return false;

      prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;

      quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      loc = {
        aPos: gl.getAttribLocation(prog, 'aPos'),
        uRes: gl.getUniformLocation(prog, 'uRes'),
        uTime: gl.getUniformLocation(prog, 'uTime'),
        uCam: gl.getUniformLocation(prog, 'uCam'),
        uZoom: gl.getUniformLocation(prog, 'uZoom'),
        uRoll: gl.getUniformLocation(prog, 'uRoll'),
        uTexA: gl.getUniformLocation(prog, 'uTexA'),
        uTexB: gl.getUniformLocation(prog, 'uTexB'),
        uImgSizeA: gl.getUniformLocation(prog, 'uImgSizeA'),
        uImgSizeB: gl.getUniformLocation(prog, 'uImgSizeB'),
        uMorph: gl.getUniformLocation(prog, 'uMorph'),
        uCharAlpha: gl.getUniformLocation(prog, 'uCharAlpha'),
        uEclipse: gl.getUniformLocation(prog, 'uEclipse'),
        uFlash: gl.getUniformLocation(prog, 'uFlash'),
        uCleave: gl.getUniformLocation(prog, 'uCleave'),
        uFissure: gl.getUniformLocation(prog, 'uFissure'),
      };
      return true;
    }

    const glSupported = initWebGL();

    function uploadPoseTextures() {
      if (!glSupported || !gl) return false;
      try {
        for (let i = 0; i < 4; i++) {
          const img = poseImgs[i];
          if (!img || !img.complete || img.naturalWidth === 0) return false;
          if (!textures[i]) textures[i] = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, textures[i]);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          imgSizes[i] = [img.naturalWidth || 1408, img.naturalHeight || 768];
        }
        return true;
      } catch {
        // file:/// origin policy cleanly falls back to CSS 4-pose sakuga!
        return false;
      }
    }

    function resizeCanvases() {
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      const dpr = H.clock ? H.clock.getRenderDpr(w, h, 2) : Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.floor(w * dpr);
      const ch = Math.floor(h * dpr);

      if (slashCanvas.width !== cw || slashCanvas.height !== ch) {
        slashCanvas.width = cw;
        slashCanvas.height = ch;
      }
      slashCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (glCanvas && glSupported) {
        if (glCanvas.width !== cw || glCanvas.height !== ch) {
          glCanvas.width = cw;
          glCanvas.height = ch;
        }
        if (gl && !gl.isContextLost()) {
          gl.viewport(0, 0, cw, ch);
        }
      }
    }

    function clearAll() {
      if (unsubClock) {
        unsubClock();
        unsubClock = null;
      }
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    }

    const ALL_CLASSES = [
      'is-webgl-active',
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
      if (stage) stage.style.transform = '';
      slashCtx.clearRect(0, 0, w, h);
      if (gl && glCanvas) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
    }

    function waitForPoses(maxWaitMs = 1100) {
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
      resizeCanvases();

      waitForPoses(1100).then(() => {
        if (runId !== playRunId || !isPlaying) return;
        webglReady = uploadPoseTextures();
        if (webglReady) {
          overlay.classList.add('is-webgl-active');
        }
        startSakugaChoreography(webglReady);
      });
    }

    function smoothstep(a, b, x) {
      const t = Math.max(0, Math.min(1, (x - a) / Math.max(0.0001, b - a)));
      return t * t * (3 - 2 * t);
    }

    function startSakugaChoreography(useWebGL) {
      resizeCanvases();
      const fx = H.fx;
      const sparks = [];
      const vortex = Array.from({ length: 68 }, (_, i) => ({
        angle: (i / 68) * Math.PI * 2,
        radius: Math.max(w, h) * (0.28 + Math.random() * 0.44),
        minR: Math.min(w, h) * (0.05 + Math.random() * 0.14),
        speed: 2.8 + Math.random() * 2.5,
        size: 1.6 + Math.random() * 3.0,
        hue: 10 + Math.random() * 38,
      }));

      const startTime = performance.now();
      let simTime = 0;
      let pose1At = 0;
      let pose2At = 0;
      let pose3At = 0;
      let pose4At = 0;
      let cleaveAt = 0;

      function lungeSlashPoints() {
        return {
          p0: { x: w * 0.92, y: h * 0.12 },
          p1: { x: w * 0.44, y: h * 0.46 },
          p2: { x: -w * 0.06, y: h * 0.88 },
        };
      }

      function finalCleavePoints() {
        return {
          p0: { x: -w * 0.08, y: h * 0.8 },
          p1: { x: w * 0.49, y: h * 0.44 },
          p2: { x: w * 1.08, y: h * 0.2 },
        };
      }

      function spawnBurst(pt, count = 16, baseAngle = -0.45) {
        for (let i = 0; i < count; i++) {
          const a = baseAngle + (Math.random() - 0.5) * 2.6;
          const spd = 4.5 + Math.random() * 20;
          sparks.push({
            x: pt.x + (Math.random() - 0.5) * 28,
            y: pt.y + (Math.random() - 0.5) * 28,
            prevX: pt.x,
            prevY: pt.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - Math.random() * 2.5,
            life: 1,
            decay: 0.015 + Math.random() * 0.02,
            size: 2.2 + Math.random() * 4.8,
            hue: Math.random() < 0.42 ? 48 : 10 + Math.random() * 26,
            drag: 0.965,
            gravity: 0.09,
          });
        }
      }

      // Act 0 (0.04s): 全集中 Breathing Inhale
      timers.push(
        setTimeout(() => {
          overlay.classList.add('stage-breath');
        }, 40)
      );

      // Act I (0.65s): Pose 1 — Crouch Unsheathe + Hilt Glint
      timers.push(
        setTimeout(() => {
          pose1At = performance.now();
          overlay.classList.add('pose-1');
          if (sfx) sfx.playUnsheathe();
        }, 650)
      );

      // Act II (1.75s): Pose 2 — Mid-Air Explosive Lunge + Fire Slash
      timers.push(
        setTimeout(() => {
          pose2At = performance.now();
          overlay.classList.remove('pose-1');
          overlay.classList.add('pose-2');
          if (jpTagEl) jpTagEl.textContent = 'ヒノカミ神楽 · 烈日';
          if (viSubEl) viSubEl.textContent = 'Hơi Thở Mặt Trời · Bật Nhảy Lao Tới';
          if (sfx) sfx.playHinokamiSlash(0.9);
        }, 1750)
      );

      // Act III (2.75s): Pose 3 — Full Hinokami Sun Dragon Climax + Impact Frame!
      timers.push(
        setTimeout(() => {
          pose3At = performance.now();
          overlay.classList.remove('pose-2');
          overlay.classList.add('pose-3', 'impact-flash', 'shake-impact');
          if (jpTagEl) jpTagEl.textContent = 'ヒノカミ神楽 · 円舞';
          if (viSubEl) viSubEl.textContent = 'Hỏa Thần Thần Lạc · Nhất Thức · Viên Vũ';
          if (sfx) sfx.playHinokamiSlash(1.3);
        }, 2750)
      );

      // Act IV (3.95s): Pose 4 — Warrior Landing & Molten Fissure
      timers.push(
        setTimeout(() => {
          pose4At = performance.now();
          overlay.classList.remove('pose-3', 'impact-flash', 'shake-impact');
          overlay.classList.add('pose-4');
          if (jpTagEl) jpTagEl.textContent = '日の呼吸 · 斬';
          if (viSubEl) viSubEl.textContent = 'Khai Mở Triển Lãm Biên Hòa – Đồng Nai 12A5';
        }, 3950)
      );

      // Act V (4.75s): 3D Diagonal Screen Cleave Reveal
      timers.push(
        setTimeout(() => {
          cleaveAt = performance.now();
          overlay.classList.add('is-cleaving');
        }, 4750)
      );

      // Complete (5.68s)
      timers.push(setTimeout(finishIntro, 5680));

      function render(now, dt) {
        if (!isPlaying) return;
        simTime += dt;
        const elapsed = now - startTime;
        const sec = elapsed * 0.001;

        // Smooth camera dolly + figure-8 3D orbit + mouse parallax
        const damp = 1 - Math.exp(-dt * 5.0);
        camState.x += (camState.targetX - camState.x) * damp;
        camState.y += (camState.targetY - camState.y) * damp;
        const autoX = Math.sin(sec * 1.15) * 0.42;
        const autoY = Math.cos(sec * 0.85) * 0.28;
        const camX = camState.x * 0.55 + autoX;
        const camY = camState.y * 0.55 + autoY;

        // --- GPU WebGL 4K 30 FPS Pass ---
        if (useWebGL && gl && prog && !gl.isContextLost()) {
          // Select active Pose A -> Pose B & smooth 0.34s fire-dissolve morph
          let idxA = 0;
          let idxB = 0;
          let morph = 0;

          if (sec >= 3.95) {
            idxA = 2;
            idxB = 3;
            morph = smoothstep(3.95, 4.28, sec);
          } else if (sec >= 2.75) {
            idxA = 1;
            idxB = 2;
            morph = smoothstep(2.75, 3.06, sec);
          } else if (sec >= 1.75) {
            idxA = 0;
            idxB = 1;
            morph = smoothstep(1.75, 2.06, sec);
          }

          const charAlpha = smoothstep(0.55, 0.95, sec);
          const zoom =
            sec < 1.75
              ? 0.96 + smoothstep(0.65, 1.75, sec) * 0.09
              : sec < 2.75
                ? 1.05 + smoothstep(1.75, 2.75, sec) * 0.09
                : sec < 3.95
                  ? 1.12 + smoothstep(2.75, 3.95, sec) * 0.1
                  : 1.04;

          const roll =
            sec >= 1.75 && sec < 2.75
              ? -0.045 * Math.sin(smoothstep(1.75, 2.75, sec) * Math.PI)
              : sec >= 2.75 && sec < 3.95
                ? 0.035 * Math.sin(smoothstep(2.75, 3.95, sec) * Math.PI)
                : 0.0;

          const eclipse = 0.45 + 0.55 * smoothstep(0.15, 2.8, sec);
          const flash =
            sec >= 2.75 && sec < 3.18 ? Math.sin(((sec - 2.75) / 0.43) * Math.PI) * 0.72 : 0.0;
          const fissure = sec >= 2.92 ? smoothstep(2.92, 3.15, sec) : 0.0;
          const cleave = sec >= 4.75 ? smoothstep(4.75, 5.6, sec) : 0.0;

          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.disable(gl.BLEND);
          gl.useProgram(prog);

          gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
          gl.enableVertexAttribArray(loc.aPos);
          gl.vertexAttribPointer(loc.aPos, 2, gl.FLOAT, false, 0, 0);

          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, textures[idxA]);
          gl.uniform1i(loc.uTexA, 0);

          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, textures[idxB]);
          gl.uniform1i(loc.uTexB, 1);

          gl.uniform2f(loc.uRes, glCanvas.width, glCanvas.height);
          gl.uniform1f(loc.uTime, simTime);
          gl.uniform2f(loc.uCam, camX, camY);
          gl.uniform1f(loc.uZoom, zoom);
          gl.uniform1f(loc.uRoll, roll);
          gl.uniform2f(loc.uImgSizeA, imgSizes[idxA][0], imgSizes[idxA][1]);
          gl.uniform2f(loc.uImgSizeB, imgSizes[idxB][0], imgSizes[idxB][1]);
          gl.uniform1f(loc.uMorph, morph);
          gl.uniform1f(loc.uCharAlpha, charAlpha);
          gl.uniform1f(loc.uEclipse, eclipse);
          gl.uniform1f(loc.uFlash, flash);
          gl.uniform1f(loc.uCleave, cleave);
          gl.uniform1f(loc.uFissure, fissure);

          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        } else if (stage && !cleaveAt) {
          const rotY = camX * 5.2;
          const rotX = -camY * 3.8;
          stage.style.transform = `perspective(1400px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
        }

        // --- Overlay Canvas 2D Ukiyo-e Katana Fire Slashes + Sparks ---
        slashCtx.clearRect(0, 0, w, h);

        // 1. Swirling Inhale Fire Vortex (0s – 2.5s)
        if (elapsed < 2500) {
          const inhaleT = Math.min(1, elapsed / 1700);
          const vAlpha =
            elapsed < 2000 ? Math.min(1, elapsed / 350) : Math.max(0, 1 - (elapsed - 2000) / 500);
          slashCtx.save();
          slashCtx.globalCompositeOperation = 'lighter';
          for (const v of vortex) {
            v.angle += v.speed * dt * (1 + inhaleT * 1.45);
            const curR = v.radius - (v.radius - v.minR) * Math.pow(inhaleT, 1.35);
            const ox = w * 0.5 + Math.cos(v.angle) * curR * 1.15;
            const oy = h * 0.5 + Math.sin(v.angle) * curR * 0.65;
            const tx = w * 0.5 + Math.cos(v.angle - 0.16) * (curR + 14) * 1.15;
            const ty = h * 0.5 + Math.sin(v.angle - 0.16) * (curR + 14) * 0.65;

            slashCtx.strokeStyle = `hsla(${v.hue}, 100%, 74%, ${vAlpha * 0.84})`;
            slashCtx.lineWidth = v.size;
            slashCtx.lineCap = 'round';
            slashCtx.beginPath();
            slashCtx.moveTo(tx, ty);
            slashCtx.lineTo(ox, oy);
            slashCtx.stroke();
          }
          slashCtx.restore();
        }

        // 2. Pose 1 Unsheathe Hilt Glint Starburst
        if (pose1At > 0 && !pose2At) {
          const gAge = now - pose1At;
          const gT = Math.min(1, gAge / 1000);
          const glint = Math.sin(gT * Math.PI);
          if (glint > 0.02) {
            const gx = w * 0.455;
            const gy = h * 0.505;
            slashCtx.save();
            slashCtx.globalCompositeOperation = 'lighter';
            slashCtx.translate(gx, gy);
            slashCtx.rotate(-0.18);
            slashCtx.fillStyle = `rgba(255, 195, 50, ${glint * 0.42})`;
            slashCtx.fillRect(-300 * glint, -5, 600 * glint, 10);
            slashCtx.fillRect(-5, -140 * glint, 10, 280 * glint);
            slashCtx.fillStyle = `rgba(255, 255, 245, ${glint * 0.9})`;
            slashCtx.fillRect(-200 * glint, -2, 400 * glint, 4);
            slashCtx.fillRect(-2, -90 * glint, 4, 180 * glint);
            slashCtx.restore();
            if (Math.random() < 0.6) spawnBurst({ x: gx, y: gy }, 3, 0);
          }
        }

        // 3. Manga Radial Speedlines during Pose 2 & Pose 3
        if (pose2At > 0 && !cleaveAt) {
          const spAlpha = pose4At
            ? Math.max(0, 0.5 * (1 - (now - pose4At) / 600))
            : 0.42 + 0.22 * Math.sin(elapsed * 0.014);
          fx.drawSpeedlines(slashCtx, w, h, spAlpha, elapsed, 'rgba(255, 198, 92, 0.68)');
        }

        // 4. Pose 2 Downward-Left Ukiyo-e Fire Lunge Slash
        if (pose2At > 0) {
          const age2 = now - pose2At;
          const prog2 = Math.min(1, age2 / 260);
          const fade2 = age2 < 400 ? 1 : Math.max(0, 1 - (age2 - 400) / 500);
          if (fade2 > 0.01) {
            const { p0, p1, p2 } = lungeSlashPoints();
            const segs = 36;
            const lim = Math.max(3, Math.floor(segs * prog2));
            const pts = [];
            for (let i = 0; i <= lim; i++) pts.push(fx.quadPoint(p0, p1, p2, i / segs));
            fx.drawUkiyoFireArc(slashCtx, pts, { fade: fade2, scale: 1.0, time: elapsed, hueShift: 6 });
            if (prog2 < 1) spawnBurst(pts[pts.length - 1], 14, 2.35);
          }
        }

        // 5. Pose 3 Final Hinokami Diagonal Cleave + Dual Shockwaves
        if (pose3At > 0) {
          const age3 = now - pose3At;
          const prog3 = Math.min(1, age3 / 260);
          const fade3 = cleaveAt
            ? Math.max(0, 1 - (now - cleaveAt) / 700)
            : Math.max(0.42, 1 - age3 / 2400);

          fx.drawShockwave(slashCtx, w * 0.5, h * 0.5, Math.max(w, h) * 0.74, age3 / 700, 0.92);
          fx.drawShockwave(slashCtx, w * 0.5, h * 0.5, Math.max(w, h) * 0.54, (age3 - 85) / 620, 0.72);

          const { p0, p1, p2 } = finalCleavePoints();
          const segs = 42;
          const lim = Math.max(3, Math.floor(segs * prog3));
          const pts = [];
          for (let i = 0; i <= lim; i++) pts.push(fx.quadPoint(p0, p1, p2, i / segs));

          if (fade3 > 0.01) {
            const arcFade = pose4At ? fade3 * 0.52 : fade3;
            fx.drawUkiyoFireArc(slashCtx, pts, { fade: arcFade, scale: 1.32, time: elapsed });
          }

          if (prog3 < 1) {
            spawnBurst(pts[pts.length - 1], 22, -0.45);
          } else if (age3 < 1800 && Math.random() < 0.7) {
            spawnBurst(fx.quadPoint(p0, p1, p2, Math.random()), 5, -0.45);
          }
        }

        fx.updateAndDrawSparks(slashCtx, sparks, dt);
      }

      if (H.clock) {
        unsubClock = H.clock.subscribe('intro-sakuga', render);
      }
    }

    if (skipBtn) skipBtn.addEventListener('click', finishIntro);
    window.addEventListener('resize', () => {
      if (isPlaying) resizeCanvases();
    });

    return { play, finish: finishIntro };
  };
})();
