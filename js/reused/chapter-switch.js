/*!
 * chapter-switch.js — 页面章节之间的切换机制（取自 C:/网页素材库/modules/chapter-switch.js）
 * 提炼自 https://landonorris.com/ (OFF+BRAND) ln_app.pretty.js
 *
 * 【真实提取的三层机制】
 *  1. chapterScenes()      ← 各场景 setIsRendering()
 *     每个章节对应一个场景，用 ScrollTrigger 在「容器距视口上下各半屏」区间
 *     切换 isRendering（onEnter/onEnterBack→true，onLeave/onLeaveBack→false）。
 *  2. chapterColorTracks() ← PL() 章节背景色渐变轨道
 *     [data-gl-change-track] 用 from/to 颜色 token + scrub ScrollTrigger +
 *     gsap.utils.interpolate 插值背景色与前景色，同步写入 body 背景与回调。
 *  3. chapterHeroFade()    ← O9.transition() 首屏淡出转场的通用补间
 *     在一屏滚动内把若干数值属性从 from 补间到 to（uFilter / 相机 z / 光标强度 / 平面 bounds）。
 *
 * 【通用】颜色表、选择器、回调全部由参数提供，不含特定文字与颜色。
 * 依赖：gsap + ScrollTrigger。
 */
(function (global) {
  'use strict';
  const LN = (global.LN = global.LN || {});
  const gsap = global.gsap, ScrollTrigger = global.ScrollTrigger;

  function requireGSAP(name) {
    if (!gsap || !ScrollTrigger) { console.error(`[LN.${name}] 需要 gsap + ScrollTrigger`); return false; }
    return true;
  }

  /**
   * 1. 章节场景按需激活
   * 对每个 [data-gl] 元素建立 ScrollTrigger，在视口前后半屏区间内激活。
   */
  function chapterScenes(options = {}) {
    if (!requireGSAP('chapterScenes')) return () => {};
    const o = Object.assign({
      root: document,
      selector: '[data-gl]',
      buffer: 0.5,            // 半屏缓冲：start top-=${buffer*height} bottom
      refreshPriority: -99,
      onActivate: null,       // (el, index) => void
      onDeactivate: null,     // (el, index) => void
    }, options);
    const triggers = [];
    const states = [];
    const els = Array.from(o.root.querySelectorAll(o.selector));
    els.forEach((el, index) => {
      const state = { isRendering: false };
      states[index] = state;
      const st = ScrollTrigger.create({
        trigger: el,
        start: () => `top-=${window.innerHeight * o.buffer} bottom`,
        end: () => `bottom+=${window.innerHeight * o.buffer} top`,
        invalidateOnRefresh: true,
        refreshPriority: o.refreshPriority,
        onEnter: () => { state.isRendering = true; o.onActivate && o.onActivate(el, index); },
        onEnterBack: () => { state.isRendering = true; o.onActivate && o.onActivate(el, index); },
        onLeave: () => { state.isRendering = false; o.onDeactivate && o.onDeactivate(el, index); },
        onLeaveBack: () => { state.isRendering = false; o.onDeactivate && o.onDeactivate(el, index); },
      });
      triggers.push(st);
    });
    return {
      states,
      destroy: () => triggers.forEach((t) => t.kill()),
    };
  }

  /**
   * 2. 章节背景色渐变轨道
   * colors: 颜色 token 表（默认空，调用方传入）。
   * 每个 [data-gl-change-track] 读 data-gl-change-from / to（"bg" 或 "bg, fg"），
   * data-gl-change-trigger-start / end（默认 "top top" / "bottom bottom"）。
   */
  function chapterColorTracks(options = {}) {
    if (!requireGSAP('chapterColorTracks')) return () => {};
    const o = Object.assign({
      root: document,
      selector: '[data-gl-change-track]',
      colors: {},
      defaultBg: null,
      ease: 'cubic-bezier(1, 0, 0.37, 1)',
      scrub: true,
      onColors: null,         // ({ bg, fg, progress, el }) => void
      setBodyBackground: true,
    }, options);
    const resolve = (name) => {
      if (!name) return null;
      const v = name.trim();
      return o.colors[v.toLowerCase()] || v;
    };
    const pair = (str) => {
      if (!str) return [null, null];
      const [a, b] = str.split(',').map((s) => s.trim());
      return [resolve(a), resolve(b || a)];
    };
    if (o.defaultBg && o.setBodyBackground) document.body.style.backgroundColor = o.defaultBg;
    const triggers = [];
    o.root.querySelectorAll(o.selector).forEach((el) => {
      const [fromBg, fromFg] = pair(el.getAttribute('data-gl-change-from'));
      const [toBg, toFg] = pair(el.getAttribute('data-gl-change-to'));
      if (!fromBg || !toBg) { console.warn('[LN.chapterColorTracks] 无效颜色:', el); return; }
      const start = el.getAttribute('data-gl-change-trigger-start') || 'top top';
      const end = el.getAttribute('data-gl-change-trigger-end') || 'bottom bottom';
      const prog = { value: 0 };
      const tween = gsap.fromTo(prog, { value: 0 }, {
        value: 1,
        ease: o.ease,
        scrollTrigger: {
          trigger: el, start, end, scrub: o.scrub, invalidateOnRefresh: true,
          onUpdate: () => {
            const bg = gsap.utils.interpolate(fromBg, toBg, prog.value);
            const fg = fromFg && toFg ? gsap.utils.interpolate(fromFg, toFg, prog.value) : null;
            if (o.setBodyBackground) document.body.style.backgroundColor = bg;
            o.onColors && o.onColors({ bg, fg, progress: prog.value, el });
          },
        },
        immediateRender: true,
      });
      triggers.push(tween.scrollTrigger);
    });
    return () => triggers.forEach((t) => t.kill());
  }

  /**
   * 3. 首屏淡出转场（O9.transition 的通用版）
   * 在一屏滚动内，将若干数值/属性从 from 补间到 to，常用于
   * 滤镜强度(uFilter)、相机推远、光标强度衰减、平面缩放。
   */
  function chapterHeroFade(options = {}) {
    if (!requireGSAP('chapterHeroFade')) return () => {};
    const o = Object.assign({
      trigger: '[data-gl-track="head"]',
      start: () => 'top top',
      end: () => `top+=${window.innerHeight} top`,
      scrub: true,
      ease: 'power1.inOut',
      targets: [],   // [{ obj, prop, from, to, duration }] —— obj 为普通对象（如 uniforms.uFilter）
      onUpdate: null, // (targets) => void，便于把补间值应用到 DOM
    }, options);
    const tweens = o.targets.map((t) => {
      const st = { trigger: o.trigger, start: o.start, end: o.end, scrub: o.scrub };
      if (o.onUpdate) st.onUpdate = () => o.onUpdate(o.targets);
      return gsap.fromTo(t.obj,
        { [t.prop]: t.from },
        { [t.prop]: t.to, duration: t.duration, ease: t.ease || o.ease, scrollTrigger: st }
      );
    });
    return () => tweens.forEach((t) => { t.scrollTrigger && t.scrollTrigger.kill(); t.kill(); });
  }

  LN.chapterScenes = chapterScenes;
  LN.chapterColorTracks = chapterColorTracks;
  LN.chapterHeroFade = chapterHeroFade;
})(window);
