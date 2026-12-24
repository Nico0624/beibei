/* 片层切换（layer plane switching）— #archive → #ten-years 两个最后章节之间的交接。
 * 机制照搬 C:/网页素材库/片层切换-提示词.txt（LN.chapterScenes / chapterColorTracks / chapterHeroFade）：
 *  1. [data-gl] 场景按需激活：视口前后各半屏缓冲，refreshPriority -99，只有 isRendering 的场景才绘制。
 *  2. 平面贴合容器：每帧按容器 bounds 定位平面（此处为整屏平面：进入 top H→0、离开 0→-H）。
 *  3. 进入 / 离开两段 scrub 位移（ease none）：`top-=H top`→`top top`、`bottom bottom`→`bottom+=H bottom`。
 *  4. 交接过渡（一屏滚动，scrub，power1.inOut）：uFilter 0→1（去色 + 压暗 + 淡出）、
 *     cameraGroup.z 0→-1（推远）、bounds 从整屏缩到 [data-sticky-hero="target"]、
 *     uCursorIntensity 1→0、cameraGroup.y 0→0.1；记录 scrollProgress 衰减鼠标视差。
 *  5. 颜色轨道 [data-gl-change-track]：gsap.utils.interpolate + cubic-bezier(1,0,0.37,1)，scrub，immediateRender。
 * 三层驱动互相独立：时间（uTime 连续流动）、鼠标（缓动坐标 + pace）、滚动（ScrollTrigger scrub）。
 *
 * 近似说明：原站是 Three.js 平面网格；本项目不引入 Three，改用一块常驻全屏 2D canvas，
 * 用同一套 bounds 数学逐场景绘制「平面」（同一张画布、同一循环、同一激活逻辑）。这是明确标记的 canvas 近似。
 * 颜色全部来自 CSS 变量 / data 属性 / options，不写死品牌色或文案；遵守 prefers-reduced-motion 并完整销毁。
 */
(() => {
  'use strict';
  const app = window.BeibeiApp;
  const root = document.documentElement;
  const canvas = document.querySelector('[data-gl-canvas]');
  const containers = [...document.querySelectorAll('[data-gl]')];
  if (!app || !canvas || !containers.length || !window.gsap || !window.ScrollTrigger) return;
  const { chapterScenes, chapterColorTracks, chapterHeroFade } = window.LN || {};
  if (!chapterScenes || !chapterColorTracks || !chapterHeroFade) return;

  const ctx = canvas.getContext('2d');
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const cssVar = name => getComputedStyle(root).getPropertyValue(name).trim();

  /* ---------- 颜色工具：token 来自 CSS 变量，不硬编码品牌色 ---------- */
  const COLORS = {
    archive: cssVar('--charcoal') || '#292a2d',
    'archive-fg': cssVar('--ivory') || '#eae5dc',
    ending: cssVar('--brown') || '#382c27',
    'ending-fg': cssVar('--sand') || '#d8cebf',
    accent: cssVar('--muted') || '#756a60'
  };
  function parseColor(value) {
    const v = String(value || '').trim();
    if (v.startsWith('#')) {
      let hex = v.slice(1);
      if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
      const n = parseInt(hex, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const m = v.match(/rgba?\(([^)]+)\)/i);
    if (m) return m[1].split(',').slice(0, 3).map(Number);
    return [41, 42, 45];
  }
  const mixRgb = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const shadeRgb = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const greyRgb = c => { const g = .299 * c[0] + .587 * c[1] + .114 * c[2]; return [g, g, g]; };
  const css = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.max(0, Math.min(255, v)))).join(',')},${a})`;

  /* cubic-bezier(1, 0, 0.37, 1)：GSAP 核心不解析 CSS 缓动字符串，这里给出等值函数。 */
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sampleX = t => ((ax * t + bx) * t + cx) * t;
    const sampleY = t => ((ay * t + by) * t + cy) * t;
    return p => {
      if (p <= 0) return 0;
      if (p >= 1) return 1;
      let lo = 0, hi = 1, t = p;
      for (let i = 0; i < 24; i++) {
        const x = sampleX(t);
        if (Math.abs(x - p) < 1e-5) break;
        if (x < p) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return sampleY(t);
    };
  }
  const TRACK_EASE = cubicBezier(1, 0, .37, 1);

  /* ---------- 场景（render plane）状态 ---------- */
  const archiveDefault = { bg: COLORS.archive, fg: COLORS['archive-fg'] };
  const scenes = containers.map(el => {
    const id = el.getAttribute('data-gl');
    return {
      el, id,
      isRendering: false, visible: false,
      travel: { top: 0 },                         // scrub 驱动：bounds.top
      bounds: { left: 0, top: 0, width: 0, height: 0 },
      transition: { uFilter: 0, shrink: 0, progress: 0 },
      camera: { x: 0, y: 0, z: 0 },               // cameraGroup.position
      cursor: { intensity: 1 },                   // uCursorIntensity
      leaveProgress: 0,
      tint: { ...archiveDefault },
      z: id === 'archive' ? 1 : 0                 // 旧章节平面压在新章节之上，随过渡淡出露出下一层
    };
  });
  const byId = Object.fromEntries(scenes.map(s => [s.id, s]));
  const archive = byId.archive, ending = byId.ending;
  if (!archive || !ending) return;
  const ordered = scenes.slice().sort((a, b) => a.z - b.z);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let raf = 0, startedAt = 0, active = null;

  function normalize(result) {
    if (!result) return { destroy() {} };
    if (typeof result === 'function') return { destroy: result };
    return result;
  }

  /* ---------- 2. 平面 bounds：贴合容器 → 过渡缩到目标元素 → 相机推远/上移 ---------- */
  function targetRect() {
    const el = document.querySelector('[data-sticky-hero="target"]');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }
  function setScenePlaneDimensions(scene) {
    const W = innerWidth, H = innerHeight;
    const tr = scene.transition;
    let left = 0, top = scene.travel.top, width = W, height = H;
    if (tr.shrink > 0) {
      const t = targetRect() || { left: 0, top: 0, width: W, height: H };
      const k = clamp01(tr.shrink);
      left = lerp(left, t.left, k); top = lerp(top, t.top, k);
      width = lerp(width, t.width, k); height = lerp(height, t.height, k);
    }
    // cameraGroup.position.z 0→-1：相机后撤，平面绕自身中心缩小（推远）。
    const push = 1 + scene.camera.z * .22;
    // cameraGroup.position.y 0→0.1：相机上移，画面整体略微下沉。
    const cx = left + width / 2;
    const cy = top + height / 2 + scene.camera.y * H * .5;
    width *= push; height *= push;
    scene.bounds.left = cx - width / 2;
    scene.bounds.top = cy - height / 2;
    scene.bounds.width = width;
    scene.bounds.height = height;
    scene.visible = scene.isRendering && scene.bounds.top < H - 1 && scene.bounds.top + scene.bounds.height > 1;
  }

  /* ---------- 1. 场景按需激活 ---------- */
  function initScenes() {
    return chapterScenes({
      selector: '[data-gl]',
      buffer: .5,
      refreshPriority: -99,
      onActivate(el) {
        const s = byId[el.getAttribute('data-gl')];
        if (s) { s.isRendering = true; requestDraw(); }
      },
      onDeactivate(el) {
        const s = byId[el.getAttribute('data-gl')];
        if (s) { s.isRendering = false; setScenePlaneDimensions(s); requestDraw(); }
      }
    });
  }

  /* ---------- 3. 进入 / 离开两段 scrub 位移（ease none） ---------- */
  function setScroll() {
    const tweens = [];
    scenes.forEach(scene => {
      const dims = () => { setScenePlaneDimensions(scene); requestDraw(); };
      const enter = gsap.fromTo(scene.travel, { top: () => innerHeight }, {
        top: 0, ease: 'none', immediateRender: true,
        scrollTrigger: {
          trigger: scene.el, start: () => `top-=${innerHeight} top`, end: 'top top',
          scrub: true, invalidateOnRefresh: true, refreshPriority: -99,
          onUpdate: dims, onRefresh: dims
        }
      });
      const leave = gsap.fromTo(scene.travel, { top: 0 }, {
        top: () => -innerHeight, ease: 'none', immediateRender: false,
        scrollTrigger: {
          trigger: scene.el, start: 'bottom bottom', end: () => `bottom+=${innerHeight} bottom`,
          scrub: true, invalidateOnRefresh: true, refreshPriority: -99,
          onUpdate: self => { scene.leaveProgress = self.progress; dims(); },
          onRefresh: self => { scene.leaveProgress = self.progress; dims(); }
        }
      });
      tweens.push(enter, leave);
    });
    return {
      destroy() {
        tweens.forEach(t => { t.scrollTrigger && t.scrollTrigger.kill(); t.kill(); });
      }
    };
  }

  /* ---------- 4. 交接过渡：旧平面去色淡出、推远、缩进目标标题框 ---------- */
  function transition() {
    const dims = () => { setScenePlaneDimensions(archive); requestDraw(); };
    return normalize(chapterHeroFade({
      trigger: archive.el,
      start: 'bottom bottom',
      end: () => `bottom+=${innerHeight} bottom`,
      scrub: true,
      ease: 'power1.inOut',
      targets: [
        { obj: archive.transition, prop: 'uFilter', from: 0, to: 1, duration: 1 },     // uFilter 0→1
        { obj: archive.transition, prop: 'shrink', from: 0, to: 1, duration: 1 },      // bounds 整屏 → 目标元素
        { obj: archive.camera, prop: 'z', from: 0, to: -1, duration: 1 },              // cameraGroup.z 0→-1
        { obj: archive.camera, prop: 'y', from: 0, to: .1, duration: 1 },              // cameraGroup.y 0→0.1
        { obj: archive.cursor, prop: 'intensity', from: 1, to: 0, duration: 1 }        // uCursorIntensity 1→0
      ],
      onUpdate() {
        // record scrollProgress；鼠标视差按 (1 - scrollProgress) 衰减
        archive.transition.progress = clamp01(archive.transition.uFilter);
        dims();
      }
    }));
  }

  /* ---------- 5. 颜色轨道：archive → ending 的 bg / fg 插值 ---------- */
  function setColorTracks() {
    const destroy = chapterColorTracks({
      colors: COLORS,
      ease: TRACK_EASE,           // cubic-bezier(1, 0, 0.37, 1)
      scrub: true,
      setBodyBackground: true,
      onColors({ bg, fg }) {
        ending.tint.bg = bg; ending.tint.fg = fg;
        archive.tint.bg = bg; archive.tint.fg = fg;
        requestDraw();
      }
    });
    return normalize(destroy);
  }

  /* ---------- 平面绘制（canvas 近似）：两张不同的「片层」 ---------- */
  function drawArchivePlane(W, H, bg, fg, accent, t, pad, k = 1) {
    // 深炭色纸面 + 缓慢起伏的等高线，呼应全站的等高线母题。
    const grad = ctx.createLinearGradient(0, -pad, 0, H + pad);
    grad.addColorStop(0, css(mixRgb(bg, fg, .04)));
    grad.addColorStop(1, css(shadeRgb(bg, .84)));
    ctx.fillStyle = grad;
    ctx.fillRect(-pad, -pad, W + 2 * pad, H + 2 * pad);
    const glow = ctx.createRadialGradient(W * .62, H * .42, 0, W * .62, H * .42, Math.max(W, H) * .56);
    glow.addColorStop(0, css(mixRgb(bg, accent, .36), .3));
    glow.addColorStop(1, css(mixRgb(bg, accent, .1), 0));
    ctx.fillStyle = glow;
    ctx.fillRect(-pad, -pad, W + 2 * pad, H + 2 * pad);
    const rows = Math.max(18, Math.round(H / 34));
    ctx.lineWidth = 1;
    for (let i = 0; i < rows; i++) {
      const y0 = (i + .5) / rows * H;
      ctx.beginPath();
      for (let x = -pad; x <= W + pad; x += 24) {
        const u = x / W;
        const drift = Math.sin(u * 6.1 + i * .43 + t * .14) * (15 + 7 * Math.sin(t * .06 + i * .5));
        const swell = Math.sin(u * 2.3 - t * .09 + i * .78) * 24;
        const y = y0 + drift + swell;
        if (x === -pad) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = css(fg, Math.min(.6, (.08 + .05 * (.5 + .5 * Math.sin(i * 1.7 + t * .18))) * k));
      ctx.stroke();
    }
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 4; i++) {
      const y0 = H * (.18 + i * .21);
      ctx.beginPath();
      for (let x = -pad; x <= W + pad; x += 26) {
        const u = x / W;
        const y = y0 + Math.sin(u * 4.4 + i * 1.3 - t * .1) * 44 + Math.sin(u * 8.1 + t * .07 + i) * 12;
        if (x === -pad) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = css(mixRgb(fg, accent, .55), Math.min(.7, .16 * k));
      ctx.stroke();
    }
  }

  function drawEndingPlane(W, H, bg, fg, accent, t, pad) {
    // 暖深棕纸面 + 从画面下方缓慢扩散的同心涟漪（「十年」的年轮感）。
    const grad = ctx.createLinearGradient(0, -pad, 0, H + pad);
    grad.addColorStop(0, css(mixRgb(bg, fg, .055)));
    grad.addColorStop(.55, css(bg));
    grad.addColorStop(1, css(shadeRgb(bg, .8)));
    ctx.fillStyle = grad;
    ctx.fillRect(-pad, -pad, W + 2 * pad, H + 2 * pad);
    const cx = W * .5, cy = H * .64;
    const maxR = Math.hypot(W, H) * .78;
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * .58);
    halo.addColorStop(0, css(mixRgb(bg, accent, .5), .28));
    halo.addColorStop(.6, css(mixRgb(bg, accent, .2), .08));
    halo.addColorStop(1, css(bg, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(-pad, -pad, W + 2 * pad, H + 2 * pad);
    const rings = 30;
    ctx.lineWidth = 1;
    for (let i = 0; i < rings; i++) {
      const phase = (i / rings + t * .02) % 1;
      const r = 34 + phase * maxR;
      const a = Math.pow(1 - phase, 2.2) * .2;
      if (a < .004) continue;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = css(i % 6 === 0 ? mixRgb(fg, accent, .5) : fg, a);
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const px = W * (.18 + .16 * i) + Math.sin(t * .05 + i * 1.7) * 46;
      const py = H * (.3 + .11 * ((i * 3) % 5)) + Math.cos(t * .04 + i) * 34;
      const rr = 120 + 40 * Math.sin(t * .05 + i);
      const spot = ctx.createRadialGradient(px, py, 0, px, py, rr);
      spot.addColorStop(0, css(mixRgb(fg, accent, .4), .06));
      spot.addColorStop(1, css(fg, 0));
      ctx.fillStyle = spot;
      ctx.fillRect(px - rr, py - rr, rr * 2, rr * 2);
    }
  }

  function drawPlane(scene, uTime, W, H) {
    const b = scene.bounds;
    if (b.width < 1 || b.height < 1) return;
    const tr = scene.transition;
    const uFilter = scene.id === 'archive' ? clamp01(tr.uFilter) : 0;
    const rawBg = parseColor(scene.tint.bg), rawFg = parseColor(scene.tint.fg);
    const accent = parseColor(COLORS.accent);
    // uFilter 0→1：去色（保留亮度）+ 向暗色压暗（hard-light tint toward dark），随后整体淡出。
    const bg = uFilter > 0 ? mixRgb(rawBg, shadeRgb(rawBg, .36), uFilter) : rawBg;
    let fg = rawFg;
    if (uFilter > 0) {
      const g = greyRgb(rawFg);
      fg = mixRgb(rawFg, g, uFilter * .75);
    }
    const alpha = scene.id === 'archive' ? Math.pow(1 - uFilter, 1.5) : 1;
    if (alpha <= .002) return;
    const progress = Math.max(clamp01(tr.progress), clamp01(scene.leaveProgress));
    const parallax = scene.cursor.intensity * (1 - progress);
    const ox = mouse.x * 26 * parallax, oy = mouse.y * 18 * parallax;
    const pad = 48;
    ctx.save();
    ctx.beginPath(); ctx.rect(b.left, b.top, b.width, b.height); ctx.clip();
    ctx.globalAlpha = alpha;
    ctx.translate(b.left + ox, b.top + oy);
    ctx.scale(b.width / W, b.height / H);
    if (scene.id === 'archive') drawArchivePlane(W, H, bg, fg, accent, uTime, pad, 1 + uFilter * 2.6);
    else drawEndingPlane(W, H, bg, fg, accent, uTime, pad);
    if (uFilter > 0) {
      // 向深色压暗的罩层（对应 uFilter 的 hard-light tint toward dark）
      ctx.fillStyle = `rgba(8,6,5,${(uFilter * .3).toFixed(3)})`;
      ctx.fillRect(-pad, -pad, W + 2 * pad, H + 2 * pad);
    }
    ctx.restore();
  }

  /* ---------- 单一 World 循环：每帧遍历场景，未激活的场景提前返回 ---------- */
  function requestDraw() { if (!raf && active && !document.hidden) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    if (!active || app.reduced || document.hidden) return;
    if (!startedAt) startedAt = now;
    const uTime = (now - startedAt) / 1000;   // 时间驱动：连续流动，不随滚动
    // 鼠标驱动：缓动坐标 + pace
    mouse.x += (mouse.tx - mouse.x) * .085;
    mouse.y += (mouse.ty - mouse.y) * .085;
    const W = innerWidth, H = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, app.quality === 'high' ? 2 : 1.4);
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    let drawn = false;
    for (const scene of ordered) {
      if (!scene.isRendering) continue;       // 按需渲染
      setScenePlaneDimensions(scene);
      if (!scene.visible) continue;
      drawn = true;
      drawPlane(scene, uTime, W, H);
    }
    if (drawn) { canvas.style.visibility = 'visible'; requestDraw(); }
    else canvas.style.visibility = 'hidden';
  }
  function onPointer(event) {
    if (event.pointerType === 'touch') return;
    mouse.tx = Math.max(-1, Math.min(1, event.clientX / innerWidth * 2 - 1));
    mouse.ty = Math.max(-1, Math.min(1, event.clientY / innerHeight * 2 - 1));
    requestDraw();
  }
  function onResize() { requestDraw(); }

  function resetScenes() {
    scenes.forEach(scene => {
      scene.isRendering = false; scene.visible = false;
      scene.travel.top = 0; scene.leaveProgress = 0;
      scene.transition.uFilter = 0; scene.transition.shrink = 0; scene.transition.progress = 0;
      scene.camera.x = 0; scene.camera.y = 0; scene.camera.z = 0;
      scene.cursor.intensity = 1;
      scene.tint = { ...archiveDefault };
      scene.bounds.left = 0; scene.bounds.top = 0; scene.bounds.width = 0; scene.bounds.height = 0;
    });
    mouse.x = mouse.y = mouse.tx = mouse.ty = 0;
  }

  /* ---------- 构建 / 销毁（设置切换、bfcache、减少动态） ---------- */
  function teardown() {
    if (active) {
      active.cleanups.forEach(c => { try { c.destroy && c.destroy(); } catch (_) { /* keep teardown safe */ } });
      active = null;
    }
    cancelAnimationFrame(raf); raf = 0;
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('scroll', requestDraw);
    window.removeEventListener('resize', onResize);
    if (window.gsap) gsap.killTweensOf([archive.travel, ending.travel, archive.transition, archive.camera, archive.cursor]);
    resetScenes();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.style.visibility = 'hidden';
    document.body.style.backgroundColor = '';
    delete root.dataset.planes;
  }

  function build() {
    teardown();
    if (app.reduced) return;
    root.dataset.planes = 'on';
    startedAt = 0;
    active = { cleanups: [normalize(initScenes()), normalize(setScroll()), normalize(transition()), normalize(setColorTracks())] };
    if (finePointer) window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('scroll', requestDraw, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    ScrollTrigger.refresh();
    requestDraw();
  }

  window.addEventListener('beibei:settings', build);
  window.addEventListener('beibei:entered', () => { if (active) ScrollTrigger.refresh(); });
  window.addEventListener('pagehide', teardown);
  window.addEventListener('pageshow', event => { if (event.persisted) build(); });
  build();

  /* 调试/检查用：只读状态 */
  app.planes = {
    get state() {
      return {
        on: root.dataset.planes === 'on',
        archive: { rendering: archive.isRendering, bounds: { ...archive.bounds }, travel: archive.travel.top, filter: archive.transition.uFilter, shrink: archive.transition.shrink, z: archive.camera.z, cursor: archive.cursor.intensity, progress: archive.transition.progress },
        ending: { rendering: ending.isRendering, bounds: { ...ending.bounds }, travel: ending.travel.top, tint: { ...ending.tint } },
        bodyBg: document.body.style.backgroundColor
      };
    }
  };
})();
