/* =========================================================================
 * LNIntro — landonorris.com 「loader 结束 → 进入首页」入场效果
 *
 * 来源：https://lando.itsoffbrand.io/dev-js/lando-by-OFF+BRAND.05.js
 *       (格式化后 research/ln_app.pretty.js)
 *
 * 【真实提取的原文逻辑】
 *   - ovalScroll()  ← e0()   :52030  [data-oval-scroll] 椭圆 clip-path 揭示
 *   - animHigh()    ← AE()   :52100  [data-anim-high] 荧光高亮扫字揭示
 *   - playHero()    ← k0()   :52337  播放容器内 paused timeline
 *   - navEntrance() ← L$()   :53093  导航 scale 1.2 → 1
 *   - 时序           ← mL()   :55330 / cL() :55401
 *       首次加载：loader 退场(H$) 1000ms；hero 入场(k0/o0) 750ms
 *       页面内转场：loader 退场 500ms；hero 入场 50ms
 *   - 配色表         ← AE()   :52116
 *
 * 【还原（非原文）】
 *   - loaderOut() 的荧光绿幕布过渡：原站用 Rive page-transition.riv
 *     状态机（BL/EL/H$ :51095-51159）驱动，依赖专有 .riv 二进制与 Rive
 *     runtime，无法提取。此处按原时序与配色用 CSS/GSAP 还原幕布退场。
 *   - o0() 播放 hero 内 canvas[data-rive-object] 的 Rive 动画：同样依赖
 *     专有 .riv，未提取。
 *
 * 依赖：GSAP 3 + ScrollTrigger（vendor/ 已附带）
 * ========================================================================= */
window.LNIntro = (() => {
  const g = window.gsap;
  const ST = window.ScrollTrigger;
  const PALETTE = {
    lime: "var(--color--lime, #d2ff00)",
    "lime-off": "var(--color--lime-off, #b2c73a)",
    "dark-green": "var(--color--dark-green, #282c20)",
    "dark-green-tint-1": "var(--color--dark-green-tint-1, #3b3c38)",
    black: "var(--color--black, #111112)",
    white: "var(--color--white, #f4f4ed)",
  };

  /* ---------- e0() 原文：[data-oval-scroll] 椭圆揭示 ---------- */
  function ovalScroll(selector = "[data-oval-scroll]") {
    const nodes = document.querySelectorAll(selector);
    const instances = [];
    nodes.forEach((B) => {
      const E = B.getAttribute("data-oval-scroll") || "top";
      let I = B.querySelectorAll(".line");
      if (!I.length) return;
      I.forEach((Z) => {
        if (Z.parentElement.classList.contains("oval-line-clip-wrap")) return;
        const q = document.createElement("div");
        q.classList.add("oval-line-clip-wrap");
        Z.parentNode.insertBefore(q, Z);
        q.appendChild(Z);
      });
      let C = B.querySelectorAll(".oval-line-clip-wrap");
      if (!C.length) return;
      const K = document.createElement("div");
      K.classList.add("oval-outer-wrapper");
      K.style.overflow = "clip";
      const J = C[0];
      J.parentNode.insertBefore(K, J);
      C.forEach((Z) => K.appendChild(Z));
      C.forEach((Z) => {
        const q = Z.querySelector(".line");
        const Y = q.querySelectorAll(".char");
        if (E === "top") {
          g.set(Z, { clipPath: "ellipse(20% 0% at 50% 0%)" });
          g.set(q, { y: "-40%" });
          if (Y.length) g.set(Y, { y: "-40%" });
        } else {
          g.set(Z, { clipPath: "ellipse(20% 0% at 50% 100%)" });
          g.set(q, { y: "40%" });
          if (Y.length) g.set(Y, { y: "40%" });
        }
      });
      const U = 0.15;
      const G = g.timeline({ paused: true });
      G.to(C, {
        clipPath: E === "top" ? "ellipse(100% 120% at 50% 0%)" : "ellipse(100% 120% at 50% 100%)",
        delay: 0,
        duration: 1.5,
        ease: "power2.inOut",
        stagger: U,
      });
      C.forEach((Z, q) => {
        const Y = Z.querySelector(".line");
        const W = Y.querySelectorAll(".char");
        g.to(Y, { y: "0%", duration: 1.5, ease: "power2.inOut", delay: U + 0.1 * q });
        if (W.length)
          g.to(W, {
            y: "0%",
            ease: "power2.inOut",
            duration: 1.5,
            delay: U * q,
            stagger: { amount: 0.015 * W.length, from: "center" },
          });
      });
      const inst = { timeline: G, cleanup: () => G.kill() };
      B._ovalScrollInstance = inst;
      instances.push(inst);
      // 非 hero 容器内的元素由 ScrollTrigger 触发（原文逻辑）
      if (!B.closest("[data-hero-animation-container]") && ST) {
        inst.scrollTrigger = ST.create({ trigger: B, start: "top 95%", once: true, onEnter: () => G.play() });
      }
    });
    return instances;
  }

  /* ---------- AE() 原文：[data-anim-high] 荧光高亮扫字 ---------- */
  function animHigh(selector = "[data-anim-high]") {
    const Q = 0.6, B = 0.6, E = 0.15;
    const nodes = document.querySelectorAll(selector);
    const instances = [];
    nodes.forEach((C) => {
      const K = C.getAttribute("data-anim-high") || "right, lime, 0";
      const [J, U, G] = K.split(",").map((N) => N.trim());
      const H = J === "left" ? "left" : "right";
      const Z = U || "lime";
      const W = PALETTE[Z] || PALETTE.lime;
      const $ = C.querySelectorAll(".line");
      const D = g.timeline({ paused: true });
      $.forEach((N, X) => {
        if (H === "right") g.set(N, { clipPath: "inset(0 100% 0 0)", autoAlpha: 1 });
        else g.set(N, { clipPath: "inset(0 0 0 100%)", autoAlpha: 1 });
        const F = document.createElement("div");
        F.className = "high-line-reveal";
        F.style.position = "absolute";
        F.style.top = "0";
        F.style.left = "0";
        F.style.width = "100%";
        F.style.height = "100%";
        F.style.backgroundColor = W;
        F.style.transformOrigin = H === "right" ? "right center" : "left center";
        F.style.zIndex = "5";
        if (getComputedStyle(N).position === "static") N.style.position = "relative";
        N.appendChild(F);
        g.set(F, { scaleX: 1 });
        const P = X * E;
        if (H === "right") D.to(N, { clipPath: "inset(0 0% 0 0)", duration: Q, ease: "power2.out" }, P);
        else D.to(N, { clipPath: "inset(0 0 0 0%)", duration: Q, ease: "power2.out" }, P);
        D.to(F, { scaleX: 0, duration: B, ease: "power2.inOut" }, P + Q / 2);
      });
      const inst = { timeline: D, cleanup: () => D.kill() };
      C._highLinesInstance = inst;
      instances.push(inst);
      if (!C.closest("[data-hero-animation-container]") && ST) {
        inst.scrollTrigger = ST.create({
          trigger: C, start: "top 90%", once: true, onEnter: () => D.play(),
        });
      }
    });
    return instances;
  }

  /* ---------- k0() 原文：播放 hero 容器内所有 paused timeline ---------- */
  function playHero(container = "[data-hero-animation-container]") {
    document.querySelectorAll(container).forEach((Q) => {
      Q.querySelectorAll("[data-oval-scroll]").forEach((I) => I._ovalScrollInstance?.timeline?.play());
      Q.querySelectorAll("[data-anim-high]").forEach((I) => I._highLinesInstance?.timeline?.play());
    });
  }

  /* ---------- L$() 原文：导航入场 scale 1.2 → 1 ---------- */
  function navEntrance(selector = '[data-nav-group="brand"], [data-nav-group="btns"]') {
    const B = [...document.querySelectorAll(selector)];
    if (!B.length) return null;
    g.set(B, { scale: 1 });
    if (window.innerWidth > 991) {
      g.set(B, { scale: 1.2 });
      return g.to(B, { scale: 1, duration: 1, ease: "power2.out", delay: 0.2 });
    }
    return null;
  }

  /* ---------- 还原：loader 荧光绿幕布退场（对应 H$ / EL / BL） ---------- */
  function loaderOut(overlay = ".transition-w", onDone) {
    const el = typeof overlay === "string" ? document.querySelector(overlay) : overlay;
    if (!el) { onDone?.(); return; }
    el.style.visibility = "visible";
    el.style.pointerEvents = "auto";
    g.killTweensOf(el);
    // 原站 H$(): 100ms 后按钮 opacity=0，500ms 后隐藏容器；
    // mL() 首次加载 1000ms 后调用 H$()，cL() 页面转场 500ms 后调用。
    const btn = el.querySelector(".transition-btn");
    g.to(el, {
      clipPath: "inset(0% 0% 100% 0%)",
      duration: 0.8,
      ease: "power3.inOut",
      delay: 0.2,
      onStart: () => {
        if (btn) g.to(btn, { opacity: 0, duration: 0.3, delay: 0.1 });
      },
      onComplete: () => {
        el.style.visibility = "hidden";
        el.style.pointerEvents = "none";
        onDone?.();
      },
    });
  }

  /* ---------- 完整入场编排 ---------- */
  function initAll() {
    ovalScroll();
    animHigh();
  }
  function enter({ mode = "first" } = {}) {
    // first: loader 退场 1000ms 后，hero 入场 750ms（mL() :55396 / :55324）
    // page : loader 退场 500ms 后，hero 入场 50ms（cL() :55405 / :55424）
    const heroDelay = mode === "first" ? 1000 + 750 : 500 + 50;
    navEntrance();
    setTimeout(() => playHero(), heroDelay);
  }

  return { initAll, ovalScroll, animHigh, playHero, navEntrance, loaderOut, enter, PALETTE };
})();
