/* 滚动 + 切换：最后三个部分（#day / #archive / #ten-years）改成整屏停靠的面板。
 * 鼠标滚一下、键盘 PageUp/PageDown 或触摸上下一划，就自动缓动切到下一个停靠点；
 * 其余章节保持普通自由滚动。停靠点 = [#day 顶, #archive 顶, #ten-years 顶, 页面底部]。
 * 减少动态（prefers-reduced-motion / 设置里的「减少动态」/ 轻量画质）时完全关闭，恢复原生滚动。
 * 不写死颜色或文案；不改动页面内容，只拦截滚轮 / 键盘 / 触摸并驱动真实 scrollY，
 * 所以章节里已有的 ScrollTrigger、片层交接、穹顶与画廊动画都会照常随滚动播放。
 */
(() => {
  'use strict';
  const app = window.BeibeiApp;
  if (!app) return;
  const root = document.documentElement;
  const day = document.getElementById('day');
  const archive = document.getElementById('archive');
  const ten = document.getElementById('ten-years');
  if (!day || !archive || !ten) return;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeInOutCubic = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const maxScroll = () => Math.max(0, root.scrollHeight - innerHeight);
  const topOf = el => el.getBoundingClientRect().top + scrollY;
  /* 每次实时读取，字体 / 图片 / 设置变化后自动保持准确。
     某章内容比视口高（小屏手机 / 横屏）时，在章底补一个停靠点，避免一划跳过没看完的内容。 */
  const contentBottom = el => {
    const box = el.getBoundingClientRect();
    const kids = [...el.children].filter(n => n.offsetParent !== null && !n.matches('.background-type,dialog'));
    const last = kids.length ? kids[kids.length - 1] : el;
    return Math.min(box.bottom, last.getBoundingClientRect().bottom) + scrollY;
  };
  const stops = () => {
    const end = maxScroll(), vh = innerHeight;
    const sections = [day, archive, ten];
    const tops = sections.map(topOf);
    const list = [];
    tops.forEach((top, i) => {
      list.push(top);
      const next = i < tops.length - 1 ? tops[i + 1] : end;
      if (i < tops.length - 1) {
        if (contentBottom(sections[i]) - top > vh + 8) {
          const bottomAligned = next - vh;
          if (bottomAligned - top > 40) list.push(bottomAligned);
        }
      } else if (next - top > vh + 8) {
        const n = Math.ceil((next - top) / vh);
        for (let k = 1; k < n; k++) list.push(top + (next - top) * k / n);
      }
    });
    list.push(end);
    const out = [];
    list.map(v => Math.round(clamp(v, 0, end))).sort((a, b) => a - b).forEach(v => {
      if (!out.length || v - out[out.length - 1] > 40) out.push(v);
    });
    if (out.length > 1 && end - out[out.length - 1] <= 40) out[out.length - 1] = end;
    return out;
  };
  const zoneStart = () => topOf(day) - innerHeight * .55;
  const nextStop = y => stops().find(s => s > y + 6) ?? null;
  const prevStop = y => {
    const list = stops().filter(s => s < y - 6);
    return list.length ? list[list.length - 1] : null;
  };

  let active = false, animating = false, raf = 0, locked = false, wheelAccum = 0, wheelLast = 0, touch = null;
  const state = { from: 0, to: 0 };

  function animateTo(target) {
    if (animating || target == null) return false;
    const from = scrollY, dist = Math.abs(target - from);
    if (dist < 2) return false;
    const duration = clamp(420 + dist * .42, 700, 1180);
    animating = true; state.from = Math.round(from); state.to = Math.round(target);
    root.dataset.switch = 'moving';
    const start = performance.now();
    const step = now => {
      if (!active) { cancel(); return; }
      const t = clamp((now - start) / duration, 0, 1);
      scrollTo(0, from + (target - from) * easeInOutCubic(t));
      if (t < 1) { raf = requestAnimationFrame(step); return; }
      raf = 0; animating = false;
      delete root.dataset.switch;
      // 到位后继续锁住，直到滚轮手势停稳，避免触控板惯性连跳。
      locked = true; wheelLast = performance.now();
    };
    raf = requestAnimationFrame(step);
    return true;
  }
  function cancel() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; animating = false; locked = false; wheelAccum = 0; touch = null;
    delete root.dataset.switch;
  }
  function inZone(y) { return y >= zoneStart() && y <= maxScroll() + 1; }

  function onWheel(event) {
    if (!active || event.ctrlKey) return;
    const now = performance.now();
    const y = scrollY;
    if (animating) { event.preventDefault(); wheelLast = now; return; }
    if (!inZone(y)) return;
    const dy = event.deltaY;
    if (!dy) return;
    if (now - wheelLast > 240) { wheelAccum = 0; locked = false; }
    wheelLast = now;
    const dir = Math.sign(dy);
    const target = dir > 0 ? nextStop(y) : prevStop(y);
    // 向上且前面已没有停靠点：交还给普通滚动，回到故事章节。
    if (target == null && dir < 0) return;
    event.preventDefault();
    if (locked) return;
    wheelAccum += dy;
    if (Math.abs(wheelAccum) < 10) return;
    wheelAccum = 0;
    if (target != null) { locked = true; animateTo(target); }
  }

  function onKey(event) {
    if (!active) return;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    const typing = target && target.closest && target.closest('input,select,textarea,[contenteditable="true"]');
    if (typing) return;
    let dir = 0;
    if (event.key === 'PageDown' || event.key === 'ArrowDown') dir = 1;
    else if (event.key === 'PageUp' || event.key === 'ArrowUp') dir = -1;
    else if (event.key === ' ' && !(target && target.closest && target.closest('button,a,summary,[role="tab"],[role="button"]'))) dir = event.shiftKey ? -1 : 1;
    if (!dir) return;
    if (animating) { event.preventDefault(); return; }
    const y = scrollY;
    if (!inZone(y)) return;
    const to = dir > 0 ? nextStop(y) : prevStop(y);
    if (to == null && dir < 0) return;
    event.preventDefault();
    if (to != null) animateTo(to);
  }

  function onTouchStart(event) {
    if (!active || animating || event.touches.length !== 1 || !inZone(scrollY)) { touch = null; return; }
    touch = { x: event.touches[0].clientX, y: event.touches[0].clientY, target: undefined, dir: 0, decided: false };
  }
  function onTouchMove(event) {
    if (!touch) return;
    if (event.touches.length !== 1) { touch = null; return; }
    const dx = touch.x - event.touches[0].clientX;
    const dy = touch.y - event.touches[0].clientY;
    if (!touch.decided) {
      if (Math.abs(dy) < 10) return;
      // 横向拖动（穹顶、画廊、成长三阶）优先交给它们自己，不触发翻页。
      if (Math.abs(dx) > Math.abs(dy) * .9) { touch = null; return; }
      touch.decided = true;
      touch.dir = Math.sign(dy);
      touch.target = touch.dir > 0 ? nextStop(scrollY) : prevStop(scrollY);
    }
    if (touch.target != null) { if (event.cancelable) event.preventDefault(); }
    else if (touch.dir < 0) touch = null; // 向上没有停靠点：交还原生滚动
  }
  function onTouchEnd(event) {
    if (!touch) return;
    const t = touch; touch = null;
    const dy = t.y - (event.changedTouches[0] ? event.changedTouches[0].clientY : t.y);
    if (t.target == null || Math.abs(dy) < 36) return;
    locked = true; animateTo(t.target);
  }
  function onTouchCancel() { touch = null; }

  const listeners = [
    ['wheel', onWheel, { passive: false }],
    ['keydown', onKey, false],
    ['touchstart', onTouchStart, { passive: true }],
    ['touchmove', onTouchMove, { passive: false }],
    ['touchend', onTouchEnd, { passive: true }],
    ['touchcancel', onTouchCancel, { passive: true }]
  ];
  function bind() { listeners.forEach(([type, fn, opts]) => window.addEventListener(type, fn, opts)); }
  function unbind() { listeners.forEach(([type, fn, opts]) => window.removeEventListener(type, fn, opts)); }

  function sync() {
    cancel();
    const on = !app.reduced;
    if (on === active) return;
    active = on;
    if (on) { root.dataset.switch = 'on'; bind(); }
    else { delete root.dataset.switch; unbind(); }
  }
  window.addEventListener('beibei:settings', sync);
  window.addEventListener('pagehide', cancel);
  window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
  sync();

  /* 调试 / 检查用：只读状态 + 手动触发一次切换 */
  app.sectionSwitch = {
    get state() {
      return { active, animating, from: state.from, to: state.to, scrollY: Math.round(scrollY), stops: stops(), zoneStart: Math.round(zoneStart()) };
    },
    go(dir) {
      const y = scrollY;
      const target = dir > 0 ? nextStop(y) : prevStop(y);
      if (target != null) animateTo(target);
      return target;
    }
  };
})();
