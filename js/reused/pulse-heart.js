/* Native adapter of 点赞效果/PulseHeart.jsx. Preserve OUT/back/swellOf,
   glyph/pill scaling, midpoint swap and digit-roll timing. No React runtime.
   The SVG outline comes from the site's existing heart, not an icon package. */
(() => {
  'use strict';
  const OUT = 0.4;
  const back = (k, c) => {
    const u = k - 1;
    return 1 + (c + 1) * u ** 3 + c * u ** 2;
  };
  const swellOf = (t, c) => (t <= 0 ? 0 : t < OUT ? 1 - (1 - t / OUT) ** 3 : 1 - back((t - OUT) / (1 - OUT), c));
  const format = n => new Intl.NumberFormat().format(n);

  function create(root, options = {}) {
    const cfg = { duration: 560, dotSize: .3, overshoot: 1.7, beat: 3, rollDuration: 350, size: 32, corner: 32, count: 0, liked: false, label: '点赞', ...options };
    const reducedMotion = () => cfg.reduced ? cfg.reduced() : matchMedia('(prefers-reduced-motion: reduce)').matches;
    let liked = !!cfg.liked, total = Math.max(0, Number(cfg.count) || 0);
    let shown = { liked, count: total }, logical = { liked, count: total };
    let raf = 0, swell = 0, rollTimer = 0, viaPointer = false, destroyed = false;
    const listeners = [];
    root.classList.add('pulse-heart');
    root.disabled = false;
    root.dataset.liked = String(liked);
    root.style.setProperty('--ph-size', cfg.size + 'px');
    root.style.setProperty('--ph-corner', cfg.corner + 'px');
    root.style.setProperty('--ph-roll', cfg.rollDuration + 'ms');
    root.style.setProperty('--ph-stroke', (1.5 * cfg.size) / 24 + 'px');
    root.innerHTML = '<span class="pulse-heart__pill"><span class="pulse-heart__heart" aria-hidden="true"><svg viewBox="0 0 24 24"><g><path d="M12 20S3 14.7 3 8.5C3 4 9 3 12 7c3-4 9-3 9 1.5C21 14.7 12 20 12 20Z" vector-effect="non-scaling-stroke"/></g></svg></span><span class="pulse-heart__count" aria-hidden="true"></span><span class="pulse-heart__sr"></span></span>';
    const pill = root.querySelector('.pulse-heart__pill');
    const heart = root.querySelector('.pulse-heart__heart');
    const glyph = root.querySelector('g');
    const count = root.querySelector('.pulse-heart__count');
    const sr = root.querySelector('.pulse-heart__sr');
    function syncAccessible() {
      root.setAttribute('aria-pressed', String(liked));
      root.setAttribute('aria-label', (liked ? '取消点赞' : cfg.label) + '，本浏览器 ' + format(total));
      sr.textContent = cfg.label + '，本浏览器 ' + format(total);
    }
    function renderCount(value) {
      count.replaceChildren();
      for (const ch of format(value)) { const cell = document.createElement('span'); cell.textContent = ch; count.append(cell); }
    }
    function startRoll(from, to) {
      if (from === to) return;
      const a = format(from), b = format(to);
      const changed = a.length === b.length ? [...b].flatMap((ch, i) => (ch !== a[i] ? [i] : [])) : [];
      const roll = { a, b, at: changed.length === 1 ? changed[0] : -1, up: to > from };
      const cells = roll.at === -1
        ? [{ top: roll.up ? roll.a : roll.b, bottom: roll.up ? roll.b : roll.a }]
        : [...roll.b].map((ch, i) => i === roll.at ? { top: roll.up ? roll.a[i] : ch, bottom: roll.up ? ch : roll.a[i] } : { ch });
      count.replaceChildren();
      for (const cell of cells) {
        const span = document.createElement('span');
        if ('ch' in cell) span.textContent = cell.ch;
        else {
          span.className = 'pulse-heart__slot';
          const strip = document.createElement('span'); strip.className = 'pulse-heart__roll';
          for (const value of [cell.top, cell.bottom]) { const digit = document.createElement('span'); digit.textContent = value; strip.append(digit); }
          span.append(strip); count.append(span);
          strip.style.transition = 'none';
          strip.style.transform = `translateY(${roll.up ? '0' : '-1em'})`;
          strip.getBoundingClientRect();
          strip.style.transition = '';
          strip.style.transform = `translateY(${roll.up ? '-1em' : '0'})`;
          continue;
        }
        count.append(span);
      }
      clearTimeout(rollTimer);
      rollTimer = setTimeout(() => renderCount(shown.count), cfg.rollDuration);
    }
    function clearTransforms() {
      glyph.removeAttribute('transform'); heart.style.transform = ''; pill.style.transform = '';
      delete root.dataset.running; delete root.dataset.pressed;
    }
    function settle() {
      cancelAnimationFrame(raf); raf = 0; clearTimeout(rollTimer); swell = 0;
      shown = { ...logical }; root.dataset.liked = String(shown.liked);
      clearTransforms(); renderCount(shown.count); syncAccessible();
    }
    function run(nextLiked, nextCount) {
      const initial = swell;
      root.dataset.running = '';
      let swapped = false, prev = 0;
      const t0 = performance.now();
      const tick = now => {
        if (destroyed) return;
        const { duration: D, dotSize: dot, overshoot: c, beat: B } = cfg;
        const t = D > 0 ? Math.min(1, (now - t0) / D) : 1;
        const step = prev ? now - prev : 1000 / 60;
        prev = now;
        const s = t < OUT ? initial + (1 - initial) * swellOf(t, c) : swellOf(t, c);
        swell = s;
        const k = 1 - (1 - dot) * s;
        glyph.setAttribute('transform', `translate(12 12) scale(${k}) translate(-12 -12)`);
        pill.style.transform = `scale(${1 - (B / 100) * s})`;
        if (!swapped && t + step / 2 / D >= OUT) {
          swapped = true; root.dataset.liked = String(nextLiked);
          startRoll(shown.count, nextCount); shown = { liked: nextLiked, count: nextCount };
        }
        if (t < 1) { raf = requestAnimationFrame(tick); return; }
        raf = 0; clearTransforms();
        if (logical.liked !== shown.liked || logical.count !== shown.count) {
          shown = { ...logical }; root.dataset.liked = String(shown.liked); renderCount(shown.count);
        }
      };
      raf = requestAnimationFrame(tick);
    }
    function listen(type, handler) { root.addEventListener(type, handler); listeners.push([type, handler]); }
    listen('pointerdown', event => {
      if (event.button !== 0 || root.disabled) return;
      viaPointer = true;
      if (!reducedMotion()) root.dataset.pressed = '';
    });
    const release = () => { delete root.dataset.pressed; };
    listen('pointerup', release); listen('pointerleave', release);
    listen('pointercancel', () => { viaPointer = false; release(); });
    listen('keydown', () => { viaPointer = false; });
    listen('click', event => {
      if (root.disabled || destroyed) return;
      if (raf) { cancelAnimationFrame(raf); raf = 0; clearTimeout(rollTimer); renderCount(shown.count); }
      const pointer = viaPointer && event.detail !== 0; viaPointer = false;
      liked = !liked;
      total = Math.max(0, total + (liked ? 1 : -1));
      logical = { liked, count: total }; syncAccessible();
      cfg.onChange?.(liked, total);
      if (pointer && !reducedMotion() && !document.hidden) run(liked, total);
      else settle();
    });
    const onSettings = () => { if (reducedMotion()) settle(); };
    const onVisibility = () => { if (document.hidden) settle(); };
    window.addEventListener('beibei:settings', onSettings);
    document.addEventListener('visibilitychange', onVisibility);
    renderCount(total); syncAccessible();
    return {
      get state() { return { ...logical, running: !!raf }; },
      settle,
      destroy() {
        destroyed = true; settle();
        listeners.forEach(([type, handler]) => root.removeEventListener(type, handler));
        window.removeEventListener('beibei:settings', onSettings);
        document.removeEventListener('visibilitychange', onVisibility);
      }
    };
  }
  window.BeibeiPulseHeart = { create };
})();
