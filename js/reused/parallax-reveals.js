/*!
 * parallax-reveals.js — 一组 scrub 视差 / 椭圆揭示（原 H_ / k$ / q_ / Y_ / L_ / Z_ / bJ）
 * 提炼自 https://landonorris.com/ (OFF+BRAND) ln_app.pretty.js:53916-53995
 * [提取] 全部为 scrollTrigger scrub 驱动的位置 / clipPath / 缩放动画。
 * 依赖：gsap + ScrollTrigger。不含特定文字与颜色。
 */
(function (global) {
  'use strict';
  const LN = (global.LN = global.LN || {});
  const gsap = global.gsap, ScrollTrigger = global.ScrollTrigger;

  function parallaxReveals(options = {}) {
    if (!gsap || !ScrollTrigger) { console.error('[LN.parallaxReveals] 需要 gsap + ScrollTrigger'); return () => {}; }
    const o = Object.assign({ root: document }, options);
    const cleanups = [];
    const add = (t) => cleanups.push(() => { t.scrollTrigger?.kill(); t.revert(); });
    o.root.querySelectorAll('.story-photo-media img').forEach((image, i) => {
      const amount = () => Math.min(innerWidth < 701 ? 17 : 48, image.parentElement.clientHeight * (.047 + (i % 3) * .017));
      add(gsap.fromTo(image, { y: amount }, { y: () => -amount(), ease: 'none', scrollTrigger: { trigger: image.closest('.story-photo'), start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } }));
    });

    const otot = o.root.querySelector('[data-otot-section]');
    if (otot) {
      const a = otot.querySelector('.otot-home-img-w.is-1 img'), b = otot.querySelector('.otot-home-img-w.is-2 img');
      const c = otot.querySelector('.otot-home-text-col.is-1'), d = otot.querySelector('.otot-home-text-col.is-2');
      if (a && b && c && d) {
        gsap.set(a, { x: '-20rem' }); gsap.set(b, { x: '20rem' });
        gsap.set(c, { x: '-5rem' });  gsap.set(d, { x: '5rem' });
        add(gsap.to([a, b], { x: 0, ease: 'power2.out', scrollTrigger: { trigger: otot, start: 'top bottom', end: 'bottom bottom', scrub: true } }));
        add(gsap.to([c, d], { x: 0, ease: 'none', scrollTrigger: { trigger: otot, start: 'top bottom', end: '60% bottom', scrub: true } }));
      }
    }
    const bottom = o.root.querySelector('[data-otot-bottom] img');
    if (bottom) add(gsap.to(bottom, { y: '-20vh', scale: 1.1, ease: 'none', scrollTrigger: { trigger: bottom.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));

    const visor = o.root.querySelector('[data-exe-visor]');
    if (visor) {
      gsap.set(visor, { clipPath: 'ellipse(70% 0% at 50% 0%)' });
      add(gsap.to(visor, { clipPath: 'ellipse(70% 100% at 50% 0%)', ease: 'none', scrollTrigger: { trigger: visor, start: 'top bottom', end: 'bottom center', scrub: true } }));
    }
    const exe = o.root.querySelector('[data-exe-section]');
    if (exe) exe.querySelectorAll('.exe-cta-img-w img').forEach((img) =>
      add(gsap.to(img, { y: '-4rem', ease: 'none', scrollTrigger: { trigger: exe, start: 'top bottom', end: 'bottom top', scrub: true } })));

    const podium = o.root.querySelector('[data-podium="wrap"]');
    const pText = o.root.querySelector('[data-podium="text"]');
    const pChar = o.root.querySelectorAll('.text-on-t-stat-label-gigantic .char')[1];
    if (podium && pText) {
      gsap.set(pText, { y: window.innerWidth >= 992 ? '17.5rem' : '4rem' });
      add(gsap.to(pText, { y: 0, ease: 'power1.in', scrollTrigger: { trigger: podium, start: 'top bottom', end: 'bottom center', scrub: true } }));
      if (pChar) add(gsap.to(pChar, { y: window.innerWidth >= 480 ? '-17.5rem' : '-6rem', ease: 'power1.in', scrollTrigger: { trigger: podium, start: 'top bottom', end: 'bottom center', scrub: true } }));
    }
    o.root.querySelectorAll('.camp-item').forEach((item) => {
      const imgs = item.querySelectorAll('.camp-item-img-w');
      if (imgs.length !== 2) return;
      gsap.set(imgs[0], { x: '-4rem' }); gsap.set(imgs[1], { x: '4rem' });
      add(gsap.to(imgs, { x: 0, ease: 'power2.out', scrollTrigger: { trigger: item, start: 'top bottom', end: 'bottom center', scrub: true } }));
    });

    const hero = o.root.querySelector('[data-sticky-hero="track"]');
    if (hero) {
      const tracker = hero.querySelector('.hero-eyebrow-tracker');
      const chars = hero.querySelector('[data-hero-anim="msg"]')?.querySelectorAll('.char');
      const imgs = hero.querySelectorAll('[data-hero-anim="img"]');
      const mob1 = hero.querySelector('[data-hero-anim="mob1"]');
      const mob2 = hero.querySelector('[data-hero-anim="mob2"]')?.querySelectorAll('.char');
      if (tracker && chars && imgs) {
        gsap.set(chars, { y: '100%' }); gsap.set(imgs, { autoAlpha: 0, y: '1rem' });
        if (mob1) gsap.set(mob1, { clipPath: 'ellipse(110% 110% at 50% 0%)' });
        if (mob2) gsap.set(mob2, { y: '0%' });
        if (mob1) add(gsap.to(mob1, { clipPath: 'ellipse(100% 0% at 50% 0%)', duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: tracker, start: 'top bottom', end: 'center bottom', scrub: true } }));
        if (mob2?.length) add(gsap.to(mob2, { y: '-100%', duration: 0.8, stagger: 0.02, ease: 'power3.out', scrollTrigger: { trigger: tracker, start: 'top bottom', end: 'center bottom', scrub: true } }));
        const tl = gsap.timeline({ scrollTrigger: { trigger: tracker, start: 'top bottom', end: 'bottom bottom', scrub: true } });
        tl.to(chars, { y: '0', duration: 0.8, stagger: 0.02, ease: 'power3.out' })
          .to(imgs, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, '<0.3');
        add(tl);
      }
    }
    return () => cleanups.forEach((f) => f());
  }

  LN.parallaxReveals = parallaxReveals;
})(window);
