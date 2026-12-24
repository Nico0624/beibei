(() => {
  'use strict';
  const app = window.BeibeiApp; if (!app) return;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const isPlaceholder = v => /^\s*[\[【].*[\]】]\s*$/.test(String(v ?? '').trim());
  const hasGsap = () => !!(window.gsap && window.ScrollTrigger);

  /* Empty brackets are working notes, not copy: remove them until real text arrives. */
  function stripPlaceholders() {
    document.querySelectorAll('.placeholder-copy, .archive-heading-note, .letter-title, .letter-copy, [data-growth-year], .stage-button small, .story-date, .story-title, .story-body').forEach(el => {
      if (isPlaceholder(el.textContent)) el.remove();
    });
    document.querySelectorAll('.letter').forEach(letter => {
      if (!letter.querySelector('h3, p')) letter.hidden = true;
    });
  }
  stripPlaceholders();

  /* 标题2 (C:\网页素材库\文字\标题2): canvas metrics fill + pointer-driven solid/outline glyphs. */
  const heading = document.querySelector('[data-tech-heading]');
  if (heading && window.BeibeiTechHeading) {
    let mounted = false;
    const mount = () => {
      if (mounted) return; mounted = true;
      const font = getComputedStyle(heading);
      window.BeibeiTechHeading.mount(heading, app, {
        text: heading.textContent.trim(), fontFamily: font.fontFamily, fontWeight: font.fontWeight, fontSize: 190,
        letterSpacing: -.065, color: 'currentColor', accentColor: '#8c6956', align: 'left', reach: 92, softness: .7, dashLength: 4, dashGap: 2, strokeWidth: .85,
        lineStyle: 'dashed', reveal: 'letter', specks: 0, selection: false, labels: false, draggable: false, bounce: .17, sweep: false, speed: 1, clickKick: false, intro: 'metrics', introDuration: 1.28, guides: false
      });
    };
    window.addEventListener('beibei:entered', mount, { once: true });
    if (!document.body.classList.contains('is-loading')) mount();
  }

  /* 滚动标题 (C:\网页素材库\文字\滚动标题): wrap at a measured repeat and reverse with scroll velocity. */
  const wrap = (min, max, v) => (((v - min) % (max - min) + (max - min)) % (max - min)) + min;
  const banners = [...document.querySelectorAll('[data-scroll-title]')].map((el, i) => {
    const track = document.createElement('div'); track.className = 'background-type-track';
    const value = el.dataset.scrollTitle;
    for (let j = 0; j < 7; j++) { const copy = document.createElement('span'); copy.textContent = value; track.append(copy); }
    el.append(track); return { el, track, x: i ? -75 : -15, dir: i ? -1 : 1, width: 0, visible: false };
  });
  let raf = 0, last = 0, lastY = scrollY, v = 0, impulse = 0, time = performance.now();
  function frame(now) {
    raf = 0; if (app.reduced || document.hidden) return;
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    if (now - time > 65) impulse = 0;
    v += (impulse - v) * (1 - Math.exp(-dt / .13));
    for (const b of banners) {
      if (!b.visible || !b.width) continue;
      if (Math.abs(v) > 5) b.dir = Math.sign(v);
      const base = 17, factor = Math.max(-2.4, Math.min(2.4, v * .0035));
      const move = b.dir * base * dt * (1 + b.dir * factor);
      b.x = wrap(-b.width, 0, b.x + move); b.track.style.transform = `translate3d(${b.x}px,0,0)`;
    }
    if (banners.some(b => b.visible)) raf = requestAnimationFrame(frame);
  }
  function startBanners() { if (!raf && !app.reduced && !document.hidden && banners.some(b => b.visible)) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  const observer = new IntersectionObserver(entries => { for (const entry of entries) { const b = banners.find(item => item.el === entry.target); if (b) b.visible = entry.isIntersecting; } startBanners(); });
  banners.forEach(b => { observer.observe(b.el); const ro = new ResizeObserver(() => { b.width = b.track.firstElementChild.getBoundingClientRect().width; startBanners(); }); ro.observe(b.track.firstElementChild); });
  window.addEventListener('scroll', () => { const now = performance.now(), y = scrollY; impulse = (y - lastY) * 1000 / Math.max(15, now - time); lastY = y; time = now; startBanners(); }, { passive: true });
  window.addEventListener('beibei:settings', () => { if (app.reduced) banners.forEach(b => b.track.style.transform = ''); else startBanners(); });
  document.addEventListener('visibilitychange', startBanners);

  /* ---------- 文字动效 DOM 准备（只拆一次，重建时只重播动画） ---------- */

  /* 标题1 ScrollFloat (C:\网页素材库\文字\标题1): split into words > chars, keep <em>/<br>. */
  function splitFloatChars(el) {
    if (el.dataset.floatReady) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const value = node.nodeValue; if (!value || !value.trim()) return;
      const frag = document.createDocumentFragment();
      value.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (!part.trim()) { frag.append(document.createTextNode(part)); return; }
        const word = document.createElement('span'); word.className = 'scroll-float-word';
        Array.from(part).forEach(ch => { const c = document.createElement('span'); c.className = 'scroll-float-char'; c.textContent = ch; word.append(c); });
        frag.append(word);
      });
      node.replaceWith(frag);
    });
    el.dataset.floatReady = '1';
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  }
  function initScrollFloat(el) {
    const effect = el.dataset.scrollFloat || 'float';
    const chars = [...el.querySelectorAll('.scroll-float-char')];
    if (!chars.length) return;
    const size = parseFloat(getComputedStyle(el).fontSize) || 64;
    const ease = 'back.inOut(2)';
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 96%', end: 'top 24%', scrub: true, invalidateOnRefresh: true } });
    if (effect === 'flip') {
      gsap.set(chars, { opacity: 0, rotationX: -90, transformPerspective: size * 4, transformOrigin: '50% 50%', backfaceVisibility: 'hidden', willChange: 'transform,opacity' });
      tl.to(chars, { rotationX: 0, duration: 1, ease, stagger: { each: .05, from: 'start' } }, 0)
        .to(chars, { opacity: 1, duration: 1, ease: 'power1.out', stagger: { each: .05, from: 'start' } }, 0);
    } else if (effect === 'blur') {
      gsap.set(chars, { opacity: 0, y: size * .3, scale: 1.45, filter: `blur(${(size * .2).toFixed(2)}px)`, transformOrigin: '50% 50%', willChange: 'transform,opacity,filter' });
      tl.to(chars, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 1, ease, stagger: { each: .05, from: 'start' } }, 0);
    } else if (effect === 'wave') {
      const squeeze = Math.pow(2.3, -.43);
      const sway = p => Math.sin(p * Math.PI * 2.5) * Math.pow(1 - p, 2.6);
      gsap.set(chars, { opacity: 0, yPercent: 120, scaleY: 2.3, scaleX: squeeze, rotation: 0, transformOrigin: '50% 100%', willChange: 'transform,opacity' });
      tl.to(chars, { yPercent: 0, scaleY: 1, scaleX: 1, duration: 1, ease, stagger: { each: .055, from: 'start' } }, 0)
        .to(chars, { rotation: -16, duration: 1, ease: sway, stagger: { each: .055, from: 'start' } }, 0)
        .to(chars, { opacity: 1, duration: .4, ease: 'power1.out', stagger: { each: .055, from: 'start' } }, 0);
    } else {
      const squeeze = Math.pow(2.3, -.43);
      gsap.set(chars, { opacity: 0, yPercent: 120, scaleY: 2.3, scaleX: squeeze, transformOrigin: '50% 0%', willChange: 'transform,opacity' });
      tl.to(chars, { opacity: 1, yPercent: 0, scaleY: 1, scaleX: 1, duration: 1, ease, stagger: { each: .05, from: 'start' } }, 0);
    }
  }

  /* 正文2 ScrollReveal (C:\网页素材库\文字\正文2): word pieces painted by scroll progress. */
  function segmentText(value) {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    if (!text) return [];
    if (/\s/.test(text)) return text.split(' ').filter(Boolean);
    try {
      if (window.Intl?.Segmenter) return [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)].map(s => s.segment).filter(s => s.trim());
    } catch (_) { /* fall back to characters */ }
    return Array.from(text);
  }
  function prepareReveal(el) {
    if (el.dataset.revealReady) return;
    const text = el.textContent.replace(/\s+/g, ' ').trim(); if (!text) return;
    const spaced = /\s/.test(text);
    const words = segmentText(text);
    el.textContent = ''; el.dataset.revealReady = '1'; el.setAttribute('aria-label', text);
    words.forEach((word, i) => {
      const w = document.createElement('span'); w.className = 'scroll-reveal-word';
      const p = document.createElement('span'); p.className = 'scroll-reveal-piece'; p.textContent = word;
      w.append(p); el.append(w);
      if (spaced && i < words.length - 1) el.append(document.createTextNode(' '));
    });
  }
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  function buildReveal(el) {
    const pieces = [...el.querySelectorAll('.scroll-reveal-piece')]; if (!pieces.length) return;
    const effect = el.dataset.revealEffect || 'fade';
    const baseOpacity = effect === 'rise' ? .16 : .12, blur = 4, gap = .06, span = .55;
    const total = span + Math.max(0, pieces.length - 1) * gap;
    const last = pieces.map(() => -1), state = { p: 0 };
    const render = () => {
      const at = state.p * total;
      pieces.forEach((piece, i) => {
        const t = clamp01((at - i * gap) / span); if (t === last[i]) return; last[i] = t;
        const reveal = effect === 'rise' ? easeOutCubic(t) : t;
        const fadeIn = effect === 'rise' ? clamp01(reveal * 1.25) : t;
        const settle = clamp01(reveal);
        piece.style.opacity = t >= 1 ? '' : (baseOpacity + (1 - baseOpacity) * fadeIn).toFixed(3);
        piece.style.transform = effect === 'rise' && settle < 1 ? `translateY(${((1 - settle) * .8).toFixed(3)}em)` : '';
        piece.style.filter = settle < 1 ? `blur(${(blur * (1 - settle)).toFixed(2)}px)` : '';
      });
    };
    render();
    gsap.to(state, { p: 1, ease: 'none', onUpdate: render, scrollTrigger: { trigger: el, start: 'top 94%', end: 'bottom 50%', scrub: true } });
  }

  /* 正文3 BlurText (C:\网页素材库\文字\正文3): words arrive from blur when the block enters view. */
  function prepareBlur(el) {
    const text = el.textContent.replace(/\s+/g, ' ').trim(); if (!text) return;
    el.textContent = ''; el.setAttribute('aria-label', text);
    text.split(' ').forEach((word, i, arr) => {
      const w = document.createElement('span'); w.className = 'blur-text-word';
      const p = document.createElement('span'); p.className = 'blur-text-piece'; p.textContent = word;
      w.append(p); el.append(w);
      if (i < arr.length - 1) el.append(document.createTextNode(' '));
    });
  }
  function buildBlur(el) {
    const pieces = [...el.querySelectorAll('.blur-text-piece')]; if (!pieces.length) return;
    gsap.set(pieces, { opacity: 0, filter: 'blur(12px)', y: -40 });
    ScrollTrigger.create({
      trigger: el, start: 'top 86%', once: true, onEnter: () => {
        gsap.to(pieces, {
          keyframes: [
            { opacity: .55, filter: 'blur(6px)', y: 3.4, duration: .55, ease: 'power1.out' },
            { opacity: 1, filter: 'blur(0px)', y: 0, duration: .85, ease: 'power2.out' }
          ], stagger: .11, delay: .05
        });
      }
    });
  }

  /* 正文1 FoldText (C:\网页素材库\文字\正文1): paper hinge fold per character. */
  function prepareFold(el) {
    if (el.dataset.foldReady) return;
    const text = el.textContent.replace(/\s+/g, ' ').trim(); if (!text) return;
    el.textContent = ''; el.dataset.foldReady = '1'; el.setAttribute('aria-label', text);
    const frag = document.createDocumentFragment();
    text.split(' ').forEach((word, wi, arr) => {
      const w = document.createElement('span'); w.className = 'fold-text-word';
      Array.from(word).forEach(ch => {
        const seg = document.createElement('span'); seg.className = 'fold-text-segment';
        const piece = document.createElement('span'); piece.className = 'fold-text-piece'; piece.dataset.foldText = ch; piece.textContent = ch;
        seg.append(piece); w.append(seg);
      });
      frag.append(w);
      if (wi < arr.length - 1) frag.append(document.createTextNode(' '));
    });
    el.append(frag);
  }
  function buildFold(el) {
    const pieces = [...el.querySelectorAll('.fold-text-piece')]; if (!pieces.length) return;
    const unfold = gsap.parseEase('power3.out') || (t => t);
    const state = pieces.map(() => ({ t: 0 }));
    const render = () => pieces.forEach((piece, i) => {
      const progress = unfold(state[i].t);
      piece.style.transformOrigin = '50% 0%';
      piece.style.transform = `rotateX(${((1 - progress) * -92).toFixed(2)}deg)`;
      piece.style.opacity = String(clamp01(progress));
      piece.style.setProperty('--fold-crease', String(.55 * clamp01(1 - progress)));
    });
    render();
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(state, { t: 1, duration: 1.1, ease: 'none', stagger: .075, onUpdate: render }) });
  }

  /* 标题4 RotatingText (C:\网页素材库\文字\标题4): used where the title really changes — the day scene name. */
  function prepareRotate(el, text) {
    el.textContent = ''; el.classList.add('text-rotate');
    const words = text.split(/\s+/).filter(Boolean);
    words.forEach((word, wi) => {
      const w = document.createElement('span'); w.className = 'text-rotate-word';
      Array.from(word).forEach(ch => { const c = document.createElement('span'); c.className = 'text-rotate-element'; c.textContent = ch; w.append(c); });
      el.append(w);
      if (wi < words.length - 1) { const s = document.createElement('span'); s.className = 'text-rotate-space'; s.textContent = ' '; el.append(s); }
    });
    el.dataset.rotateText = text;
  }
  const sceneTitle = document.querySelector('.scene-title');
  if (sceneTitle && !sceneTitle.hidden && sceneTitle.textContent.trim() && !isPlaceholder(sceneTitle.textContent)) prepareRotate(sceneTitle, sceneTitle.textContent.trim());
  const sceneDesc = document.querySelector('.scene-description');
  if (sceneDesc && !sceneDesc.hidden && sceneDesc.textContent.trim() && !isPlaceholder(sceneDesc.textContent)) prepareBlur(sceneDesc);

  window.BeibeiTextFx = {
    swapRotate(el, value) {
      if (!el) return;
      const text = String(value || '').trim();
      if (!text || isPlaceholder(text)) { el.textContent = ''; el.dataset.rotateText = ''; return; }
      const previous = el.dataset.rotateText || '';
      if (previous === text && el.querySelector('.text-rotate-element')) return;
      if (!hasGsap() || app.reduced) { el.classList.remove('text-rotate'); el.textContent = text; el.dataset.rotateText = text; return; }
      const token = (el._rotateToken || 0) + 1; el._rotateToken = token;
      const oldChars = [...el.querySelectorAll('.text-rotate-element')];
      const enter = () => {
        if (el._rotateToken !== token) return;
        prepareRotate(el, text);
        const chars = [...el.querySelectorAll('.text-rotate-element')];
        gsap.fromTo(chars, { y: '110%', opacity: 0 }, { y: '0%', opacity: 1, duration: .85, ease: 'power3.out', stagger: .04 });
      };
      if (!oldChars.length) { enter(); return; }
      gsap.to(oldChars, { y: '-120%', opacity: 0, duration: .34, ease: 'power2.in', stagger: .022, onComplete: enter });
    },
    blurSwap(el, value) {
      if (!el) return;
      const text = String(value || '').trim();
      if (!text || isPlaceholder(text)) { el.textContent = ''; return; }
      el.textContent = text; prepareBlur(el);
      if (!hasGsap() || app.reduced) return;
      const pieces = [...el.querySelectorAll('.blur-text-piece')];
      gsap.killTweensOf(pieces);
      gsap.fromTo(pieces, { opacity: 0, filter: 'blur(10px)', y: -28 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: .95, ease: 'power2.out', stagger: .075 });
    }
  };

  /* ---------- 统一构建：设置变化时回滚内联状态再重播 ---------- */
  document.querySelectorAll('[data-scroll-float]').forEach(splitFloatChars);
  document.querySelectorAll('[data-type="scroll-reveal"]').forEach(prepareReveal);
  document.querySelectorAll('[data-type="blur-text"]').forEach(prepareBlur);
  document.querySelectorAll('[data-type="fold-text"]').forEach(prepareFold);

  let fx = null;
  function buildTypography() {
    if (fx) { fx.revert(); fx = null; }
    if (!hasGsap() || app.reduced) return;
    fx = gsap.context(() => {
      document.querySelectorAll('[data-scroll-float]').forEach(initScrollFloat);
      document.querySelectorAll('[data-type="scroll-reveal"]').forEach(buildReveal);
      document.querySelectorAll('[data-type="blur-text"]').forEach(buildBlur);
      document.querySelectorAll('[data-type="fold-text"]').forEach(buildFold);
      const desc = document.querySelector('.scene-description:not([hidden])');
      if (desc && desc.querySelector('.blur-text-piece')) buildBlur(desc);
    });
  }
  window.addEventListener('beibei:settings', () => { buildTypography(); if (hasGsap()) ScrollTrigger.refresh(); });
  window.addEventListener('beibei:entered', () => { if (hasGsap()) ScrollTrigger.refresh(); });
  buildTypography();
})();
