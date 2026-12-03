/* ==========================================================================
   GPU WebGL 3D Hinokami Kagura Live Wallpaper Engine
   - Pass 1: 3D Perspective Volumetric Fire Nebula, Solar Eclipse, God-Rays,
             Parallax Taisho Mountain Silhouettes, ACES 4K Filmic Tone Mapping
   - Pass 2: True 3D Orbiting Hinokami Sun-Dragon Energy Ribbons (GPU Projected)
   - Pass 3: 280 True 3D Depth-of-Field Bokeh Embers (100% GPU Vertex Animated)
   - Zero external dependencies, works on BOTH Vercel HTTPS & local file:///
   - Synchronized to Hinokami.clock (24 / 30 / 60 FPS) with adaptive 4K DPR
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  /* ---------- GLSL Shaders (WebGL 1.0 universally compatible) ---------- */

  const BG_VERT = `
    precision highp float;
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const BG_FRAG = `
    precision highp float;
    varying vec2 vUv;

    uniform vec2 uRes;
    uniform float uTime;
    uniform vec2 uCam;
    uniform float uScroll;
    uniform float uIntensity;
    uniform float uPulse;
    uniform vec2 uPulsePos;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    // 4-octave FBM with slight domain rotation for silky volumetric clouds
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.52;
      mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.04 + vec2(1.7, 9.2);
        a *= 0.5;
      }
      return v;
    }

    vec3 acesFilm(vec3 x) {
      float a = 2.51;
      float b = 0.03;
      float c = 2.43;
      float d = 0.59;
      float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    void main() {
      vec2 uv = vUv;
      float aspect = uRes.x / max(uRes.y, 1.0);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

      // Subtle 3D handheld cinema breathing + mouse parallax camera angles
      float breathX = sin(uTime * 0.28) * 0.024;
      float breathY = cos(uTime * 0.21) * 0.016;
      float yaw = uCam.x * 0.24 + breathX;
      float pitch = uCam.y * 0.16 + breathY - uScroll * 0.12;

      // 3D Camera Ray
      vec3 rd = normalize(vec3(p.x, p.y, -1.55));
      float cy = cos(yaw), sy = sin(yaw);
      float cp = cos(pitch), sp = sin(pitch);
      rd.xz = mat2(cy, -sy, sy, cy) * rd.xz;
      rd.yz = mat2(cp, -sp, sp, cp) * rd.yz;

      // Base Taisho Midnight Obsidian-Crimson Night Sky (true linear-space OLED film grading!)
      float hGrad = clamp(rd.y * 0.95 + 0.34, 0.0, 1.0);
      vec3 zenithCol = vec3(0.0012, 0.0008, 0.0028);
      vec3 midCol = vec3(0.0065, 0.0014, 0.0042);
      vec3 horizonCol = vec3(0.026, 0.0038, 0.0045);
      vec3 col = mix(horizonCol, midCol, smoothstep(0.0, 0.44, hGrad));
      col = mix(col, zenithCol, smoothstep(0.32, 0.92, hGrad));

      // 3D Solar Eclipse / Hinokami Blood-Sun Position (gracefully framed on both 4K landscape & portrait mobile!)
      float portraitFactor = clamp(aspect, 0.62, 1.0);
      vec3 sunDir = normalize(vec3(0.16 * portraitFactor, 0.16 - uScroll * 0.08, -1.0));
      float sunDot = max(dot(rd, sunDir), 0.0);
      float sunScale = mix(1.42, 1.0, smoothstep(0.5, 1.0, aspect));
      float sunDist = length(rd.xy - sunDir.xy) * sunScale;

      // Volumetric Solar Corona & Eclipse Ring (crisp high-contrast blood-gold eclipse!)
      float outerGlow = pow(sunDot, 14.0) * 0.12 + pow(sunDot, 48.0) * 0.34;
      float eclipseCore = smoothstep(0.108, 0.084, sunDist);
      float eclipseRim = exp(-abs(sunDist - 0.098) * 74.0) * 0.95;
      col += vec3(0.95, 0.14, 0.04) * outerGlow * uIntensity;
      col += vec3(1.0, 0.58, 0.14) * eclipseRim * uIntensity;
      col = mix(col, vec3(0.0015, 0.0006, 0.0020), eclipseCore * 0.96);

      // Volumetric Crepuscular God-Rays radiating softly from the Hinokami Eclipse
      vec2 toSun = rd.xy - sunDir.xy;
      float rayAngle = atan(toSun.y, toSun.x);
      float rayPattern = 0.5 + 0.5 * sin(rayAngle * 9.0 + uTime * 0.22)
                       * sin(rayAngle * 5.0 - uTime * 0.16);
      float rayMask = exp(-sunDist * 3.6) * smoothstep(0.07, 0.22, sunDist);
      col += vec3(0.90, 0.28, 0.06) * rayPattern * rayMask * 0.065 * uIntensity;

      // Subtle Anamorphic Horizontal Cinema Lens Flare
      float anamorphic = exp(-abs(toSun.y) * 52.0) * exp(-abs(toSun.x) * 3.8);
      col += vec3(1.0, 0.44, 0.12) * anamorphic * 0.11 * uIntensity;

      // 3D Volumetric Cloud Layer 1 (Deep Moody Crimson Fire Nebula)
      vec2 cloudUv1 = rd.xy / (abs(rd.y) + 0.46) * 1.5;
      cloudUv1 += vec2(uTime * 0.025, -uTime * 0.014);
      float c1 = fbm(cloudUv1);
      float c1Lit = smoothstep(0.46, 0.90, c1) * (0.16 + 0.84 * pow(sunDot, 5.0));
      col += mix(vec3(0.14, 0.012, 0.028), vec3(0.55, 0.12, 0.025), c1) * c1Lit * 0.14 * uIntensity;

      // 3D Volumetric Cloud Layer 2 (Closer Drifting Ember Mist near horizon)
      vec2 cloudUv2 = rd.xy * 2.2 + vec2(-uTime * 0.052 + uCam.x * 0.3, -uTime * 0.038);
      float c2 = fbm(cloudUv2);
      float mistBand = smoothstep(0.18, -0.45, rd.y);
      col += vec3(0.48, 0.075, 0.02) * smoothstep(0.50, 0.92, c2) * mistBand * 0.11 * uIntensity;

      // 3D Parallax Taisho Mountain Silhouettes (Far Ridge + Near Ridge)
      float farX = (uv.x - 0.5) * aspect * 2.8 + yaw * 0.95;
      float farH = -0.34 + 0.11 * sin(farX * 1.6 + 0.4)
                 + 0.05 * sin(farX * 4.2 - 1.1)
                 + 0.025 * noise(vec2(farX * 5.0, 2.0));
      float farMask = smoothstep(farH + 0.016, farH - 0.01, p.y - pitch * 0.35);
      float farRim = exp(-abs(p.y - pitch * 0.35 - farH) * 68.0);
      col = mix(col, vec3(0.0045, 0.0018, 0.0050), farMask * 0.92);
      col += vec3(0.85, 0.24, 0.06) * farRim * 0.075 * uIntensity;

      float nearX = (uv.x - 0.5) * aspect * 2.2 + yaw * 1.85;
      float nearH = -0.44 + 0.095 * sin(nearX * 2.1 - 0.8)
                  + 0.04 * cos(nearX * 5.4 + 0.5);
      float nearMask = smoothstep(nearH + 0.012, nearH - 0.008, p.y - pitch * 0.62);
      float nearRim = exp(-abs(p.y - pitch * 0.62 - nearH) * 84.0);
      col = mix(col, vec3(0.0020, 0.0008, 0.0026), nearMask * 0.96);
      col += vec3(0.95, 0.36, 0.08) * nearRim * 0.09 * uIntensity;

      // Subtle Ground Rising Firelight Bounce
      float bottomGlow = exp(-max(uv.y, 0.0) * 6.0);
      col += vec3(0.38, 0.055, 0.015) * bottomGlow * (0.10 + 0.08 * c2) * uIntensity;

      // Interactive Katana Slash Volumetric Light Pulse
      if (uPulse > 0.005) {
        vec2 dp = (uv - uPulsePos) * vec2(aspect, 1.0);
        float d = length(dp);
        float ring = exp(-abs(d - (1.0 - uPulse) * 0.85) * 24.0) * uPulse;
        float coreFlash = exp(-d * 4.5) * uPulse;
        col += vec3(1.0, 0.48, 0.12) * (ring * 0.35 + coreFlash * 0.22);
      }

      // Rich Cinema Vignette (frames text & hero focus dramatically)
      float vig = 1.0 - dot(p * vec2(0.72, 0.90), p * vec2(0.72, 0.90)) * 0.65;
      col *= clamp(vig, 0.22, 1.0);

      // ACES 4K Filmic Tone Mapping + Gamma
      col = acesFilm(col * 1.05);
      col = pow(col, vec3(1.0 / 2.2));

      // Ultra-Fine 35mm Cinema Grain (prevents 8-bit gradient banding on 4K displays)
      float grain = (hash(gl_FragCoord.xy + fract(uTime * 24.0) * 100.0) - 0.5) * 0.016;
      col = clamp(col + grain, 0.0, 1.0);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  /* ---------- Pass 2: True 3D Orbiting Hinokami Sun-Dragon Energy Ribbons ---------- */

  const RIBBON_VERT = `
    precision highp float;
    attribute vec3 aRibbon; // x = u [0..1], y = side [-1..1], z = ringId [0 or 1]
    uniform float uTime;
    uniform float uAspect;
    uniform vec2 uCam;
    uniform float uScroll;
    uniform float uIntensity;

    varying float vU;
    varying float vSide;
    varying float vDepthFade;

    void main() {
      float u = aRibbon.x;
      float side = aRibbon.y;
      float ringId = aRibbon.z;

      float speed = ringId < 0.5 ? 0.38 : -0.31;
      float angle = u * 6.2831853 * 1.15 + uTime * speed + ringId * 2.1;
      float radius = ringId < 0.5 ? 3.25 : 4.2;

      // 3D Undulating Toroidal Dragon Orbit
      float wave = sin(u * 12.566 - uTime * 2.2 + ringId * 3.0) * 0.34;
      vec3 pos = vec3(
        cos(angle) * (radius + wave),
        sin(angle * 2.0 + uTime * 0.6) * (ringId < 0.5 ? 0.85 : 1.25) + (ringId < 0.5 ? 0.15 : -0.25),
        sin(angle) * (radius + wave)
      );

      // Tilt the 3D ring planes dramatically in space
      float tilt = ringId < 0.5 ? 0.42 : -0.36;
      float ct = cos(tilt), st = sin(tilt);
      pos.yz = mat2(ct, -st, st, ct) * pos.yz;

      // Ribbon tangent for clean 3D width expansion
      float a2 = angle + 0.04;
      vec3 pos2 = vec3(
        cos(a2) * (radius + wave),
        sin(a2 * 2.0 + uTime * 0.6) * (ringId < 0.5 ? 0.85 : 1.25) + (ringId < 0.5 ? 0.15 : -0.25),
        sin(a2) * (radius + wave)
      );
      pos2.yz = mat2(ct, -st, st, ct) * pos2.yz;

      // Apply unified 3D camera transform
      float yaw = uCam.x * 0.38 + sin(uTime * 0.28) * 0.04;
      float pitch = uCam.y * 0.24 + cos(uTime * 0.21) * 0.03;
      float cy = cos(yaw), sy = sin(yaw);
      float cp = cos(pitch), sp = sin(pitch);

      pos.xz = mat2(cy, -sy, sy, cy) * pos.xz;
      pos.yz = mat2(cp, -sp, sp, cp) * pos.yz;
      pos.y += uScroll * 1.4;
      pos.z -= 6.4;

      pos2.xz = mat2(cy, -sy, sy, cy) * pos2.xz;
      pos2.yz = mat2(cp, -sp, sp, cp) * pos2.yz;
      pos2.y += uScroll * 1.4;
      pos2.z -= 6.4;

      // Perspective projection
      float fov = 1.6;
      vec2 ndc1 = vec2(pos.x * fov / (uAspect * max(-pos.z, 0.5)), pos.y * fov / max(-pos.z, 0.5));
      vec2 ndc2 = vec2(pos2.x * fov / (uAspect * max(-pos2.z, 0.5)), pos2.y * fov / max(-pos2.z, 0.5));

      vec2 screenDelta = vec2((ndc2.x - ndc1.x) * uAspect, ndc2.y - ndc1.y);
      vec2 dir = normalize(screenDelta + vec2(0.0001));
      vec2 normal = vec2(-dir.y, dir.x);

      float taper = sin(u * 3.14159265);
      float halfWidth = (0.012 + 0.028 * taper) * (5.0 / max(-pos.z, 1.2)) * uIntensity;
      vec2 finalNdc = ndc1 + normal * side * halfWidth * vec2(1.0 / uAspect, 1.0);

      vU = u;
      vSide = side;
      vDepthFade = clamp((pos.z + 11.0) / 8.5, 0.15, 1.0) * taper * uIntensity;
      gl_Position = vec4(finalNdc, 0.0, 1.0);
    }
  `;

  const RIBBON_FRAG = `
    precision highp float;
    uniform float uTime;
    varying float vU;
    varying float vSide;
    varying float vDepthFade;

    void main() {
      float across = abs(vSide);
      // Incandescent Hinokami ribbon profile: razor-hot core + glowing flame envelope
      float flameRipple = 0.85 + 0.15 * sin(vU * 38.0 - uTime * 6.5);
      float core = exp(-across * across * 16.0);
      float mid = exp(-across * across * 4.2) * flameRipple;
      float outer = smoothstep(1.0, 0.15, across) * 0.45;

      vec3 col = vec3(0.92, 0.10, 0.08) * outer
               + vec3(1.0, 0.48, 0.08) * mid * 0.85
               + vec3(1.0, 0.96, 0.82) * core * 0.95;

      float alpha = clamp((outer + mid * 0.65 + core * 0.9) * vDepthFade * 0.28, 0.0, 0.85);
      gl_FragColor = vec4(col, alpha);
    }
  `;

  /* ---------- Pass 3: 280 GPU-Animated 3D Depth-of-Field Bokeh Embers ---------- */

  const EMBER_VERT = `
    precision highp float;
    attribute vec4 aSeed; // x: baseX, y: baseY, z: depth [0..1], w: size+phase
    uniform float uTime;
    uniform float uAspect;
    uniform float uPointScale;
    uniform vec2 uCam;
    uniform float uScroll;
    uniform float uIntensity;

    varying float vHeat;
    varying float vBlur;
    varying float vAlpha;

    void main() {
      float zNorm = aSeed.z; // 0 = far, 1 = very close foreground lens bokeh
      float speed = 0.09 + zNorm * 0.18 + fract(aSeed.w * 7.3) * 0.08;
      float phase = aSeed.w * 6.2831853;

      // Seamless vertical wrap in 3D world volume
      float yWrap = fract(aSeed.y + uTime * speed + uScroll * (0.28 + zNorm * 0.55));
      float worldY = (yWrap - 0.5) * 9.5;
      float sway = sin(uTime * (0.9 + zNorm * 0.7) + phase) * (0.42 + zNorm * 0.35);
      float wind = uCam.x * (0.6 + zNorm * 1.4);
      float worldX = (aSeed.x - 0.5) * 14.0 + sway + wind;
      float worldZ = -mix(12.0, 1.45, zNorm);

      // Rotate by unified 3D camera
      float yaw = uCam.x * 0.36;
      float pitch = uCam.y * 0.22;
      float cy = cos(yaw), sy = sin(yaw);
      float cp = cos(pitch), sp = sin(pitch);

      vec3 pos = vec3(worldX, worldY, worldZ);
      pos.xz = mat2(cy, -sy, sy, cy) * pos.xz;
      pos.yz = mat2(cp, -sp, sp, cp) * pos.yz;

      float depth = max(-pos.z, 0.85);
      float fov = 1.62;
      vec2 ndc = vec2(pos.x * fov / (uAspect * depth), pos.y * fov / depth);

      // True Optical Depth-of-Field Circle-of-Confusion around focal plane (depth ~ 4.8)
      float coc = clamp(abs(depth - 4.8) / 4.2, 0.0, 1.0);
      float nearBokeh = smoothstep(3.6, 1.4, depth);
      float baseSize = (14.0 + fract(aSeed.w * 13.7) * 18.0) / depth;
      float finalSize = (baseSize + nearBokeh * 34.0) * uPointScale;

      // Soft top/bottom fade + twinkle
      float edgeFade = smoothstep(0.0, 0.14, yWrap) * smoothstep(1.0, 0.80, yWrap);
      float twinkle = 0.72 + 0.28 * sin(uTime * (2.6 + zNorm * 2.0) + phase * 3.0);

      vHeat = fract(aSeed.w * 3.17);
      vBlur = clamp(coc * 0.65 + nearBokeh * 0.85, 0.08, 1.0);
      vAlpha = edgeFade * twinkle * mix(0.45, 0.92, zNorm) * (1.0 - nearBokeh * 0.35) * uIntensity;

      gl_Position = vec4(ndc, 0.0, 1.0);
      gl_PointSize = clamp(finalSize, 2.0, 96.0);
    }
  `;

  const EMBER_FRAG = `
    precision highp float;
    varying float vHeat;
    varying float vBlur;
    varying float vAlpha;

    void main() {
      vec2 c = gl_PointCoord * 2.0 - 1.0;
      float r = length(c);
      if (r > 1.0) discard;

      // Crisp spark core when in focus vs creamy cinema bokeh disc when close to lens
      float sharpness = mix(5.5, 1.4, vBlur);
      float disc = pow(1.0 - r * r, sharpness);
      float bokehRing = smoothstep(0.45, 0.85, r) * smoothstep(1.0, 0.84, r) * vBlur * 0.55;
      float core = exp(-r * r * mix(16.0, 4.0, vBlur));

      // Blackbody Hinokami Fire Palette (deep crimson -> blazing orange -> molten gold -> white)
      vec3 crimson = vec3(0.95, 0.14, 0.08);
      vec3 amber = vec3(1.0, 0.48, 0.08);
      vec3 gold = vec3(1.0, 0.84, 0.36);
      vec3 whiteHot = vec3(1.0, 0.98, 0.90);

      vec3 col = mix(crimson, amber, smoothstep(0.0, 0.55, vHeat));
      col = mix(col, gold, smoothstep(0.45, 1.0, vHeat));
      col = mix(col, whiteHot, core * (1.0 - vBlur * 0.55));

      float a = clamp((disc + bokehRing) * vAlpha, 0.0, 1.0);
      gl_FragColor = vec4(col, a);
    }
  `;

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  H.initLiveWallpaper3D = function initLiveWallpaper3D() {
    const canvas = document.getElementById('live-wallpaper-3d');
    if (!canvas) return null;

    // Shared 3D camera pointer state (damped spring) — synced across all 3D layers!
    const pointer = {
      targetX: 0,
      targetY: 0,
      camX: 0,
      camY: 0,
    };

    let paused = false;
    let targetIntensity = 1.0;
    let currentIntensity = 1.0;
    let pulse = 0;
    let pulseX = 0.5;
    let pulseY = 0.5;
    let simTime = 0;
    let scrollNorm = 0;
    let targetScrollNorm = 0;

    function updateScrollTarget() {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      targetScrollNorm = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    }

    window.addEventListener(
      'pointermove',
      (e) => {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        pointer.targetX = (e.clientX / w - 0.5) * 2;
        pointer.targetY = (0.5 - e.clientY / h) * 2;
      },
      { passive: true }
    );
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    updateScrollTarget();

    // Try WebGL 1.0 (works everywhere including file:///)
    const gl =
      canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      }) || canvas.getContext('experimental-webgl');

    if (!gl) {
      // Clean sprite-cached 2D fallback if WebGL is disabled
      return initFallback2D(canvas, pointer);
    }

    // Precompute static geometry data on CPU so webglcontextrestored can rebuild GPU buffers losslessly!
    const quadData = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);

    const RIBBON_SEGS = 72;
    const ribbonVerts = [];
    for (let ring = 0; ring < 2; ring++) {
      for (let i = 0; i <= RIBBON_SEGS; i++) {
        const u = i / RIBBON_SEGS;
        ribbonVerts.push(u, -1, ring, u, 1, ring);
      }
    }
    const ribbonData = new Float32Array(ribbonVerts);
    const vertsPerRibbon = (RIBBON_SEGS + 1) * 2;

    const EMBER_COUNT = 280;
    const emberSeeds = new Float32Array(EMBER_COUNT * 4);
    for (let i = 0; i < EMBER_COUNT; i++) {
      // Stratified depth distribution so near bokeh & deep embers always stay balanced
      const zBias = Math.pow(Math.random(), 1.35);
      emberSeeds[i * 4 + 0] = Math.random();
      emberSeeds[i * 4 + 1] = Math.random();
      emberSeeds[i * 4 + 2] = zBias;
      emberSeeds[i * 4 + 3] = Math.random();
    }

    let bgProg = null;
    let ribbonProg = null;
    let emberProg = null;
    let quadBuf = null;
    let ribbonBuf = null;
    let emberBuf = null;
    let bgLoc = null;
    let ribLoc = null;
    let embLoc = null;
    let gpuReady = false;

    function rebuildGpuResources() {
      gpuReady = false;
      bgProg = createProgram(gl, BG_VERT, BG_FRAG);
      ribbonProg = createProgram(gl, RIBBON_VERT, RIBBON_FRAG);
      emberProg = createProgram(gl, EMBER_VERT, EMBER_FRAG);

      if (!bgProg || !ribbonProg || !emberProg) {
        return false;
      }

      quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STATIC_DRAW);

      ribbonBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, ribbonBuf);
      gl.bufferData(gl.ARRAY_BUFFER, ribbonData, gl.STATIC_DRAW);

      emberBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, emberBuf);
      gl.bufferData(gl.ARRAY_BUFFER, emberSeeds, gl.STATIC_DRAW);

      bgLoc = {
        aPos: gl.getAttribLocation(bgProg, 'aPos'),
        uRes: gl.getUniformLocation(bgProg, 'uRes'),
        uTime: gl.getUniformLocation(bgProg, 'uTime'),
        uCam: gl.getUniformLocation(bgProg, 'uCam'),
        uScroll: gl.getUniformLocation(bgProg, 'uScroll'),
        uIntensity: gl.getUniformLocation(bgProg, 'uIntensity'),
        uPulse: gl.getUniformLocation(bgProg, 'uPulse'),
        uPulsePos: gl.getUniformLocation(bgProg, 'uPulsePos'),
      };

      ribLoc = {
        aRibbon: gl.getAttribLocation(ribbonProg, 'aRibbon'),
        uTime: gl.getUniformLocation(ribbonProg, 'uTime'),
        uAspect: gl.getUniformLocation(ribbonProg, 'uAspect'),
        uCam: gl.getUniformLocation(ribbonProg, 'uCam'),
        uScroll: gl.getUniformLocation(ribbonProg, 'uScroll'),
        uIntensity: gl.getUniformLocation(ribbonProg, 'uIntensity'),
      };

      embLoc = {
        aSeed: gl.getAttribLocation(emberProg, 'aSeed'),
        uTime: gl.getUniformLocation(emberProg, 'uTime'),
        uAspect: gl.getUniformLocation(emberProg, 'uAspect'),
        uPointScale: gl.getUniformLocation(emberProg, 'uPointScale'),
        uCam: gl.getUniformLocation(emberProg, 'uCam'),
        uScroll: gl.getUniformLocation(emberProg, 'uScroll'),
        uIntensity: gl.getUniformLocation(emberProg, 'uIntensity'),
      };

      gpuReady = true;
      return true;
    }

    if (!rebuildGpuResources()) {
      // Replace WebGL-bound canvas with a fresh canvas before requesting 2D context
      const fresh = canvas.cloneNode(false);
      if (canvas.parentNode) canvas.parentNode.replaceChild(fresh, canvas);
      return initFallback2D(fresh, pointer);
    }

    let cw = 1;
    let ch = 1;
    let currentDpr = 1;

    function resize() {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      // Use adaptive 4K-safe DPR from cinema clock
      currentDpr = H.clock ? H.clock.getRenderDpr(w, h, 2) : Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.floor(w * currentDpr);
      ch = Math.floor(h * currentDpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      if (!contextLost && !gl.isContextLost()) {
        gl.viewport(0, 0, cw, ch);
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (H.clock && H.clock.onQualityChange) {
      H.clock.onQualityChange(resize);
    }

    let contextLost = false;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      contextLost = true;
      gpuReady = false;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      contextLost = false;
      if (rebuildGpuResources()) {
        resize();
      }
    });

    function render(_now, dt) {
      if (paused || contextLost || !gpuReady || gl.isContextLost()) return;
      if (document.body.classList.contains('reduced-fx')) return;

      simTime += dt;

      // Damped spring camera interpolation (smooth cinematic inertia, zero jitter!)
      const damp = 1 - Math.exp(-dt * 4.2);
      pointer.camX += (pointer.targetX - pointer.camX) * damp;
      pointer.camY += (pointer.targetY - pointer.camY) * damp;
      scrollNorm += (targetScrollNorm - scrollNorm) * (1 - Math.exp(-dt * 5.0));
      currentIntensity += (targetIntensity - currentIntensity) * (1 - Math.exp(-dt * 4.5));
      if (pulse > 0.001) {
        pulse = Math.max(0, pulse - dt * 1.9);
      }

      const aspect = cw / Math.max(ch, 1);

      // --- Pass 1: 3D Volumetric Hinokami Sky + Eclipse + Mountains + ACES 4K ---
      gl.disable(gl.BLEND);
      gl.useProgram(bgProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(bgLoc.aPos);
      gl.vertexAttribPointer(bgLoc.aPos, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(bgLoc.uRes, cw, ch);
      gl.uniform1f(bgLoc.uTime, simTime);
      gl.uniform2f(bgLoc.uCam, pointer.camX, pointer.camY);
      gl.uniform1f(bgLoc.uScroll, scrollNorm);
      gl.uniform1f(bgLoc.uIntensity, currentIntensity);
      gl.uniform1f(bgLoc.uPulse, pulse);
      gl.uniform2f(bgLoc.uPulsePos, pulseX, pulseY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // --- Pass 2: 3D Orbiting Hinokami Sun-Dragon Energy Ribbons ---
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(ribbonProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, ribbonBuf);
      gl.enableVertexAttribArray(ribLoc.aRibbon);
      gl.vertexAttribPointer(ribLoc.aRibbon, 3, gl.FLOAT, false, 0, 0);

      gl.uniform1f(ribLoc.uTime, simTime);
      gl.uniform1f(ribLoc.uAspect, aspect);
      gl.uniform2f(ribLoc.uCam, pointer.camX, pointer.camY);
      gl.uniform1f(ribLoc.uScroll, scrollNorm);
      gl.uniform1f(ribLoc.uIntensity, currentIntensity);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertsPerRibbon);
      gl.drawArrays(gl.TRIANGLE_STRIP, vertsPerRibbon, vertsPerRibbon);

      // --- Pass 3: 280 True 3D Depth-of-Field Bokeh Embers ---
      const activeEmbers = Math.round(EMBER_COUNT * (H.clock ? H.clock.getQualityScale() : 1));
      gl.useProgram(emberProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, emberBuf);
      gl.enableVertexAttribArray(embLoc.aSeed);
      gl.vertexAttribPointer(embLoc.aSeed, 4, gl.FLOAT, false, 0, 0);

      gl.uniform1f(embLoc.uTime, simTime);
      gl.uniform1f(embLoc.uAspect, aspect);
      gl.uniform1f(embLoc.uPointScale, (ch / 900) * 1.0);
      gl.uniform2f(embLoc.uCam, pointer.camX, pointer.camY);
      gl.uniform1f(embLoc.uScroll, scrollNorm);
      gl.uniform1f(embLoc.uIntensity, currentIntensity);
      gl.drawArrays(gl.POINTS, 0, activeEmbers);
    }

    if (H.clock) {
      H.clock.subscribe('wallpaper-3d', render);
    }

    const api = {
      isWebGL: true,
      setPaused(v) {
        paused = Boolean(v);
      },
      setIntensity(v) {
        targetIntensity = Math.max(0.4, Math.min(2.0, Number(v) || 1.0));
      },
      triggerSlashPulse(nx = 0.5, ny = 0.5) {
        pulse = 1.0;
        pulseX = nx;
        pulseY = 1.0 - ny;
      },
      getPointerState() {
        return pointer;
      },
    };

    H.wallpaper3d = api;
    return api;
  };

  /* ---------- Ultra-Lightweight Sprite-Cached 2D Fallback (No WebGL) ---------- */
  function initFallback2D(canvas, pointer) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let paused = false;
    let w = window.innerWidth;
    let h = window.innerHeight;

    function resize() {
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const embers = Array.from({ length: 72 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: Math.random(),
      vy: -(24 + Math.random() * 56),
      phase: Math.random() * Math.PI * 2,
      hue: Math.random() < 0.4 ? 44 : 16,
    }));

    function render(_now, dt) {
      if (paused || document.body.classList.contains('reduced-fx')) return;
      const damp = 1 - Math.exp(-dt * 4.2);
      pointer.camX += (pointer.targetX - pointer.camX) * damp;
      pointer.camY += (pointer.targetY - pointer.camY) * damp;

      const grad = ctx.createRadialGradient(
        w * (0.52 - pointer.camX * 0.08),
        h * (0.38 + pointer.camY * 0.06),
        10,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.85
      );
      grad.addColorStop(0, '#3a0c14');
      grad.addColorStop(0.45, '#13070e');
      grad.addColorStop(1, '#050307');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const e of embers) {
        e.phase += dt * 1.8;
        e.y += e.vy * dt * (0.5 + e.z);
        e.x += (Math.sin(e.phase) * 22 + pointer.camX * 30 * e.z) * dt;
        if (e.y < -20) {
          e.y = h + 20;
          e.x = Math.random() * w;
        }
        const r = 1.5 + e.z * 4.5;
        if (H.fx && H.fx.drawGlowDot) {
          H.fx.drawGlowDot(ctx, e.x, e.y, r * 3.5, e.hue, 0.3 + e.z * 0.5);
        } else {
          ctx.fillStyle = `hsla(${e.hue}, 100%, 68%, ${0.3 + e.z * 0.5})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    if (H.clock) {
      H.clock.subscribe('wallpaper-3d', render);
    }

    const api = {
      isWebGL: false,
      setPaused(v) {
        paused = Boolean(v);
      },
      setIntensity() {},
      triggerSlashPulse() {},
      getPointerState() {
        return pointer;
      },
    };
    H.wallpaper3d = api;
    return api;
  }
})();
