/*!
 * contour-background.js — 等高线背景（WebGL 两遍渲染）
 * 提炼自 https://landonorris.com/ (OFF+BRAND) ln_app.pretty.js
 *   - class f9  :43175  backgroundNoise：3D simplex snoise(:44022) 双层扭曲 →
 *                 ×NOISE_DETAIL → fract 分层 → step(0.5) 二值，输出到 FBO
 *   - class O9  :39050 / w9 :41083  采样 FBO + 邻域像素 != 边缘检测描出等高线
 * [提取] 原版 Ashima snoise 与全部噪声参数、描边算法原样保留。
 * [通用] 颜色、滚动耦合、鼠标强度全部走 options；默认中性色，不含特定文字与颜色。
 * 依赖：无（原生 WebGL）。
 */
(function (global) {
  'use strict';
  const LN = (global.LN = global.LN || {});

  const SIMPLEX = `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){
  const vec2  C = vec2(1.0/6.0, 1.0/3.0);
  const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + 1.0 * C.xxx;
  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
  vec3 x3 = x0 - 1. + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy), b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0, s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy,h.x), p1 = vec3(a0.zw,h.y), p2 = vec3(a1.xy,h.z), p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}`;

  const VERT = `attribute vec2 aPos; varying vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

  const NOISE_FRAG = `precision highp float;
${SIMPLEX}
varying vec2 vUv;
uniform float uAspect, uTime, uMousePace, uReveal, uScroll;
uniform vec2 uMouseCoords;
uniform float SCALE, SPEED, DISTORT_SCALE, DISTORT_INTENSITY, NOISE_DETAIL;
uniform float CURSOR_INTENSITY, CURSOR_SCALE, CURSOR_BOUNCE, REVEAL_SIZE;
void main(){
  vec2 uv = vUv; uv.x *= uAspect;
  uv.y += (REVEAL_SIZE + REVEAL_SIZE / 3.) * (1.0 - uReveal);
  uv.y /= 1.0 + REVEAL_SIZE * (1.0 - uReveal);
  uv.y += uScroll;
  vec2 mouse = uMouseCoords * 0.5 + 0.5; mouse.x *= uAspect; mouse.y += uScroll;
  float cursor = 1.0 - distance(mouse, uv) * CURSOR_SCALE;
  cursor *= uMousePace;
  cursor = clamp(cursor, CURSOR_BOUNCE, 1.0);
  float noiseDistort = 0.5 + snoise(vec3(uv.x * DISTORT_SCALE, uv.y * DISTORT_SCALE, uTime * SPEED * 0.1)) * 0.5;
  float noiseFinal = 0.5 + snoise(vec3(
      (uv.x + cursor * CURSOR_INTENSITY + noiseDistort * DISTORT_INTENSITY) * SCALE,
      (uv.y + cursor * CURSOR_INTENSITY + noiseDistort * DISTORT_INTENSITY) * SCALE,
      uTime * SPEED)) * 0.5;
  noiseFinal *= NOISE_DETAIL;
  noiseFinal = fract(noiseFinal);
  float noiseBase = step(0.5, noiseFinal);
  gl_FragColor = vec4(vec3(noiseBase, noiseFinal, 0.0), 1.0);
}`;

  const COMP_FRAG = `precision highp float;
varying vec2 vUv;
uniform sampler2D tBackgroundNoise;
uniform vec2 uRes;
uniform float uThicknessPx;
uniform float uReveal, uCursorIntensity, uFilter;
uniform vec2 uMouseCoords;
uniform float uAspect;
uniform vec3 L_BG, L_FG, L_OUTLINE, L_CBG, L_CFG, L_COUT;
uniform vec3 D_BG, D_FG, D_OUTLINE;
vec3 composite(vec3 BG, vec3 FG, vec3 OUTLINE, vec3 CBG, vec3 CFG, vec3 COUT, float noiseBase, float edge, float cEffect){
  vec3 background = mix(BG, mix(BG, FG, uReveal), noiseBase);
  vec3 cursorBackground = mix(CBG, CFG, noiseBase);
  background = mix(background, mix(BG, OUTLINE, uReveal), edge);
  cursorBackground = mix(cursorBackground, COUT, edge);
  return mix(background, cursorBackground, cEffect);
}
void main(){
  vec4 n = texture2D(tBackgroundNoise, vUv);
  float noiseBase = n.r;
  vec2 t = vec2(uThicknessPx) / uRes;
  float edge = 0.0;
  if (texture2D(tBackgroundNoise, vUv + vec2(t.x, 0.0)).r != n.r ||
      texture2D(tBackgroundNoise, vUv + vec2(-t.x, 0.0)).r != n.r ||
      texture2D(tBackgroundNoise, vUv + vec2(0.0, t.y)).r != n.r ||
      texture2D(tBackgroundNoise, vUv + vec2(0.0, -t.y)).r != n.r) edge = 1.0;
  vec2 m = uMouseCoords * 0.5 + 0.5; m.x *= uAspect;
  vec2 uv = vUv; uv.x *= uAspect;
  float cEffect = smoothstep(0.32, 0.02, distance(m, uv)) * uCursorIntensity;
  vec3 lightC = composite(L_BG, L_FG, L_OUTLINE, L_CBG, L_CFG, L_COUT, noiseBase, edge, cEffect);
  vec3 darkC  = composite(D_BG, D_FG, D_OUTLINE, D_BG, D_FG, D_OUTLINE, noiseBase, edge, cEffect);
  gl_FragColor = vec4(mix(lightC, darkC, uFilter), 1.0);
}`;

  function hex(h) {
    if (Array.isArray(h)) return h;
    const n = parseInt(String(h).replace('#', ''), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function contourBackground(canvas, options = {}) {
    const o = Object.assign({
      SCALE: 1, SPEED: 0.1, DISTORT_SCALE: 1, DISTORT_INTENSITY: 0.5,
      NOISE_DETAIL: 3, CURSOR_INTENSITY: 0.15, CURSOR_SCALE: 3, CURSOR_BOUNCE: -0.75,
      REVEAL_SIZE: 25, thicknessPx: 1, scrollFactor: 0.6,
      // 颜色由调用方提供；默认中性灰阶，不设定特定颜色
      light: { bg: 'white', fg: 'black', outline: '#888', cursorBg: '#ddd', cursorFg: '#aaa', cursorOutline: '#888' },
      dark:  { bg: '#111', fg: '#222', outline: '#444' },
      time: true, mouse: true, scroll: true, maxDpr: 2,
    }, options);
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const compile = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const program = (v, f) => {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, v)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, f));
      gl.linkProgram(p); return p;
    };
    const pN = program(VERT, NOISE_FRAG), pC = program(VERT, COMP_FRAG);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const rtTex = gl.createTexture(), rtFbo = gl.createFramebuffer();
    let W = 0, H = 0;
    function resize() {
      const dpr = Math.min(global.devicePixelRatio || 1, o.maxDpr);
      W = Math.floor(canvas.clientWidth * dpr); H = Math.floor(canvas.clientHeight * dpr);
      canvas.width = W; canvas.height = H;
      gl.bindTexture(gl.TEXTURE_2D, rtTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rtTex, 0);
    }
    resize();
    global.addEventListener('resize', resize);

    const uN = {}, uC = {};
    ['uAspect','uTime','uMousePace','uReveal','uScroll','uMouseCoords','SCALE','SPEED','DISTORT_SCALE','DISTORT_INTENSITY','NOISE_DETAIL','CURSOR_INTENSITY','CURSOR_SCALE','CURSOR_BOUNCE','REVEAL_SIZE']
      .forEach((k) => (uN[k] = gl.getUniformLocation(pN, k)));
    ['tBackgroundNoise','uRes','uThicknessPx','uReveal','uCursorIntensity','uFilter','uMouseCoords','uAspect','L_BG','L_FG','L_OUTLINE','L_CBG','L_CFG','L_COUT','D_BG','D_FG','D_OUTLINE']
      .forEach((k) => (uC[k] = gl.getUniformLocation(pC, k)));

    const mouse = { tx: 0, ty: 0, x: 0, y: 0, paceT: 0, pace: 0 };
    const onMove = (e) => {
      mouse.tx = (e.clientX / innerWidth) * 2 - 1;
      mouse.ty = 1 - (e.clientY / innerHeight) * 2;
      mouse.paceT = 1;
    };
    global.addEventListener('pointermove', onMove);

    let elapsed = 0, last = performance.now(), raf = 0;
    function frame(now) {
      const dt = (now - last) / 1000; last = now;
      if (o.time) elapsed += dt;
      mouse.x += (mouse.tx - mouse.x) * 0.025;
      mouse.y += (mouse.ty - mouse.y) * 0.025;
      mouse.pace += (mouse.paceT - mouse.pace) * 0.01;
      mouse.paceT *= 0.92;
      const maxScroll = Math.max(1, document.body.scrollHeight - innerHeight);
      const prog = (window.scrollY || document.documentElement.scrollTop || 0) / maxScroll;
      const scrollOffset = o.scroll ? ((window.scrollY || 0) / innerHeight) * o.scrollFactor * 0.6 : 0;
      const filter = o.palette ? 0 : Math.min(1, Math.max(0, (prog - 0.55) / 0.35));
      const colors = o.palette?.() || o.light;

      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      const aN = gl.getAttribLocation(pN, 'aPos'), aC = gl.getAttribLocation(pC, 'aPos');
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtFbo); gl.viewport(0, 0, W, H); gl.useProgram(pN);
      gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(uN.uAspect, W / H);
      gl.uniform1f(uN.uTime, elapsed);
      gl.uniform1f(uN.uMousePace, o.mouse ? mouse.pace * 4 : 0);
      gl.uniform1f(uN.uReveal, 1);
      gl.uniform1f(uN.uScroll, scrollOffset);
      gl.uniform2f(uN.uMouseCoords, o.mouse ? mouse.x : 99, o.mouse ? mouse.y : 99);
      gl.uniform1f(uN.SCALE, o.SCALE); gl.uniform1f(uN.SPEED, o.SPEED);
      gl.uniform1f(uN.DISTORT_SCALE, o.DISTORT_SCALE); gl.uniform1f(uN.DISTORT_INTENSITY, o.DISTORT_INTENSITY);
      gl.uniform1f(uN.NOISE_DETAIL, o.NOISE_DETAIL); gl.uniform1f(uN.CURSOR_INTENSITY, o.CURSOR_INTENSITY);
      gl.uniform1f(uN.CURSOR_SCALE, o.CURSOR_SCALE); gl.uniform1f(uN.CURSOR_BOUNCE, o.CURSOR_BOUNCE);
      gl.uniform1f(uN.REVEAL_SIZE, o.REVEAL_SIZE);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(pC);
      gl.enableVertexAttribArray(aC); gl.vertexAttribPointer(aC, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtTex);
      gl.uniform1i(uC.tBackgroundNoise, 0);
      gl.uniform2f(uC.uRes, W, H);
      gl.uniform1f(uC.uThicknessPx, o.thicknessPx * Math.min(global.devicePixelRatio || 1, o.maxDpr));
      gl.uniform1f(uC.uReveal, 1);
      gl.uniform1f(uC.uCursorIntensity, o.mouse ? 0.35 : 0);
      gl.uniform1f(uC.uFilter, filter);
      gl.uniform2f(uC.uMouseCoords, mouse.x, mouse.y);
      gl.uniform1f(uC.uAspect, W / H);
      gl.uniform3fv(uC.L_BG, hex(colors.bg)); gl.uniform3fv(uC.L_FG, hex(colors.fg));
      gl.uniform3fv(uC.L_OUTLINE, hex(colors.outline)); gl.uniform3fv(uC.L_CBG, hex(colors.cursorBg || colors.bg));
      gl.uniform3fv(uC.L_CFG, hex(colors.cursorFg || colors.fg)); gl.uniform3fv(uC.L_COUT, hex(colors.cursorOutline || colors.outline));
      gl.uniform3fv(uC.D_BG, hex(o.dark.bg)); gl.uniform3fv(uC.D_FG, hex(o.dark.fg));
      gl.uniform3fv(uC.D_OUTLINE, hex(o.dark.outline));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return {
      destroy() {
        cancelAnimationFrame(raf);
        global.removeEventListener('resize', resize);
        global.removeEventListener('pointermove', onMove);
        gl.deleteFramebuffer(rtFbo);
        gl.deleteTexture(rtTex);
        gl.deleteBuffer(quad);
        gl.deleteProgram(pN);
        gl.deleteProgram(pC);
      },
    };
  }

  LN.contourBackground = contourBackground;
})(window);
