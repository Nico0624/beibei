/*!
 * mobile-breakpoints.js — 移动端适配 / 断点 / 横竖屏 / 视口高度
 * 提炼自 https://landonorris.com/ (OFF+BRAND) ln_app.pretty.js
 *
 * [提取] 原文逻辑：
 *   - KD() :59          桌面/移动分界 >=992；跨断点 debounce 150ms 后 reload
 *   - BD() :15          Safari / iPhone UA 识别并加 class
 *   - lR() :13198       resize 与 DPR 变化时重算 canvas 尺寸
 *   - aR / rR() :13871  移动端竖屏/横屏检测与激活/停用回调
 *   - 响应式系数 :52713 <479→0.25, <991→0.5, 其余→1
 *   - CSS 断点 991/767/479；--vh 视口高度；gl-fallback :51093
 * [通用] 阈值、UA 正则、回调均通过参数配置，不含特定文字与颜色。
 * 依赖：无（纯原生）。
 */
(function (global) {
  'use strict';
  const LN = (global.LN = global.LN || {});

  const DEFAULTS = {
    desktopMin: 992,        // >=992 视为桌面（原 KD/QV/w$ 的统一分界）
    reloadOnCross: true,    // 跨断点是否整页重载（原 KD 行为）
    debounce: 150,          // resize 防抖 ms（原 KD 150ms）
    uaClasses: {            // UA → documentElement class（原 BD）
      safari: /^((?!chrome|android).)*safari/i,
      iphone: /iPhone/i,
    },
    mobileUA: /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i,
    tabletUA: /iPad|Tablet/i,
    setViewportUnit: true,  // 写入 --vh（px），缓解移动端地址栏伸缩
  };

  function mobileAdaptation(options = {}) {
    const o = Object.assign({}, DEFAULTS, options);
    const root = document.documentElement;
    const listeners = { resize: [], dpr: [], orientation: [], breakpoint: [], viewport: [] };
    let isDesktop = window.innerWidth >= o.desktopMin;
    let firstRun = true;
    let timer = null;
    let dprMQ = null;

    function applyUA() {
      Object.entries(o.uaClasses).forEach(([name, re]) => {
        if (re.test(navigator.userAgent)) root.classList.add('is-' + name);
      });
    }

    function setVH() {
      root.style.setProperty('--vh', (window.innerHeight * 0.01) + 'px');
      listeners.viewport.forEach((f) => f(window.innerHeight));
    }

    function isMobileLandscape() {
      const mobile = o.mobileUA.test(navigator.userAgent) && !o.tabletUA.test(navigator.userAgent);
      let landscape = false;
      if (window.screen && window.screen.orientation) {
        landscape = window.screen.orientation.type.includes('landscape');
      } else if (typeof window.orientation !== 'undefined') {
        landscape = window.orientation === 90 || window.orientation === -90;
      } else {
        landscape = window.innerWidth > window.innerHeight;
      }
      return mobile && landscape;
    }

    function responsiveFactor() {
      // 跑马灯等按视口分档的速度系数（原 O$ :52713）
      return window.innerWidth < 479 ? 0.25 : window.innerWidth < 991 ? 0.5 : 1;
    }

    function on(type, fn) {
      (listeners[type] || (listeners[type] = [])).push(fn);
      return () => {
        const i = listeners[type].indexOf(fn);
        if (i >= 0) listeners[type].splice(i, 1);
      };
    }

    function watchDPR() {
      if (dprMQ) dprMQ.removeEventListener('change', onDPR);
      dprMQ = window.matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)');
      dprMQ.addEventListener('change', onDPR);
    }
    function onDPR() {
      watchDPR();
      listeners.dpr.forEach((f) => f(window.devicePixelRatio));
    }

    function handleOrientation() {
      listeners.orientation.forEach((f) => f(isMobileLandscape()));
    }

    function onResize() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (o.setViewportUnit) setVH();
        const now = window.innerWidth >= o.desktopMin;
        if (!firstRun && now !== isDesktop) {
          isDesktop = now;
          listeners.breakpoint.forEach((f) => f(isDesktop));
          if (o.reloadOnCross) return window.location.reload();
        }
        isDesktop = now;
        firstRun = false;
        listeners.resize.forEach((f) => f(window.innerWidth, window.innerHeight));
        handleOrientation();
      }, o.debounce);
    }

    applyUA();
    if (o.setViewportUnit) setVH();
    watchDPR();
    window.addEventListener('resize', onResize, false);
    if (window.screen && window.screen.orientation) {
      window.screen.orientation.addEventListener('change', handleOrientation);
    } else {
      window.addEventListener('orientationchange', handleOrientation);
    }
    firstRun = false;

    return {
      get isDesktop() { return window.innerWidth >= o.desktopMin; },
      isMobileLandscape,
      responsiveFactor,
      on,
      refresh: () => { setVH(); handleOrientation(); },
      destroy() {
        clearTimeout(timer);
        window.removeEventListener('resize', onResize);
        if (window.screen && window.screen.orientation) {
          window.screen.orientation.removeEventListener('change', handleOrientation);
        } else {
          window.removeEventListener('orientationchange', handleOrientation);
        }
        if (dprMQ) dprMQ.removeEventListener('change', onDPR);
        Object.keys(listeners).forEach((k) => (listeners[k] = []));
      },
    };
  }

  LN.mobileAdaptation = mobileAdaptation;
  LN.isWebGL2Available = function () {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
    } catch (e) { return false; }
  };
})(window);
