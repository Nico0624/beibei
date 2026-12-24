/*!
 * nav-theme.js — 滚动切换导航主题（原 V$）
 * 提炼自 https://landonorris.com/ (OFF+BRAND) ln_app.pretty.js:53167
 * [提取] 选最靠近视口顶部的 [data-nav-theme-target] 的值写入 [data-nav-theme]，
 *        200ms 节流防抖；主题值由调用方自定（如 light/dark，不含具体颜色）。
 * 用法：导航容器加 data-nav-theme="light"，页面区块加 data-nav-theme-target="dark|light"。
 * 依赖：无。不含特定文字与颜色。
 */
(function (global) {
  'use strict';
  const LN = (global.LN = global.LN || {});

  function navTheme(options = {}) {
    const o = Object.assign({
      root: document,
      nav: '[data-nav-theme]',
      target: '[data-nav-theme-target]',
      themeAttribute: 'data-nav-theme-target',
      defaultTheme: 'light',
      lockMs: 200,
      onChange: null,
    }, options);
    const nav = o.root.querySelector(o.nav);
    const targets = Array.from(o.root.querySelectorAll(o.target));
    if (!nav) return () => {};
    let current = nav.getAttribute('data-nav-theme') || o.defaultTheme, lock = false, timer = null;
    const set = (theme) => {
      if (theme === current || lock) return;
      lock = true;
      timer = setTimeout(() => { lock = false; onScroll(); }, o.lockMs);
      current = theme;
      nav.setAttribute('data-nav-theme', theme);
      o.onChange && o.onChange(theme);
    };
    const onScroll = () => {
      if (!targets.length) return set(o.defaultTheme);
      let best = targets[0];
      const headerLine = nav.getBoundingClientRect().height / 2;
      targets.forEach((t) => {
        const rect = t.getBoundingClientRect();
        if (rect.top <= headerLine) best = t;
      });
      set(best?.getAttribute(o.themeAttribute) || o.defaultTheme);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(timer); };
  }

  LN.navTheme = navTheme;
})(window);
