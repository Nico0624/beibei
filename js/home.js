(() => {
  'use strict';
  const app = window.BeibeiApp;
  const config = app.config;
  const text = (selector, value) => { const el = document.querySelector(selector); if (el) el.textContent = value; };
  const openingPortrait = document.querySelector('[data-hero-body] img');
  if (config.opening.bodyLayer && openingPortrait.getAttribute('src') !== config.opening.bodyLayer) openingPortrait.src = app.asset(config.opening.bodyLayer);
  text('[data-growth-copy]', config.growth.introduction);
  text('[data-ending-title]', config.ending.title);
  text('[data-ending-letter]', config.ending.letter);
  app.photo(document.querySelector('[data-photo="ending"]'), config.ending.photo, '贝贝的十周年真实照片');

  /* Separate transforms: scroll acts on the outer frame, pointer acts on the depth layer. */
  let scrollTween = null, parallaxCleanup = null, mouseCleanup = null;
  function buildMotion() {
    scrollTween?.scrollTrigger?.kill();
    scrollTween?.kill(); scrollTween = null;
    if (parallaxCleanup) parallaxCleanup(); parallaxCleanup = null;
    if (mouseCleanup) mouseCleanup(); mouseCleanup = null;
    const frame = document.querySelector('.opening-frame');
    const depth = document.querySelector('.hero-depth');
    const mat = document.querySelector('[data-opening-mat]');
    const matBox = mat?.querySelector('i');
    const paper = document.querySelector('[data-opening-paper]');
    const bottomBar = frame?.querySelector('.hero-bottom');
    if (window.gsap) gsap.set([frame, depth, mat, matBox, paper, bottomBar].filter(Boolean), { clearProps: 'transform,clipPath,opacity,top,right,bottom,left,borderRadius,transformOrigin,scale,xPercent,yPercent,x,y' });
    const compact = innerWidth <= 700;
    /* The sheet shrinks to a centred picture frame (not full screen) and Beibei's head is centred inside it.
       The cutout's face sits above the square's geometric centre, so the target shifts down by the same amount.
       Horizontal centring is owned by GSAP (xPercent: -50), not CSS translate, so the browser can never drop it. */
    const inset = compact ? { x: 6, y: 18, round: 10 } : { x: 21, y: 11, round: 12 };
    const HEAD_CENTER = .45;
    const clip = `inset(${inset.y}% ${inset.x}% ${inset.y}% ${inset.x}% round ${inset.round}px)`;
    const fitScale = () => {
      const w = frame.clientWidth || innerWidth, h = frame.clientHeight || innerHeight;
      const winW = w * (1 - inset.x * 2 / 100), winH = h * (1 - inset.y * 2 / 100);
      const box = depth.offsetWidth || 1;
      return Math.min(winW / box, winH / box) * .88;
    };
    const centredBottom = () => {
      const box = depth.offsetHeight || 1;
      return (frame.clientHeight - box) / 2 - (0.5 - HEAD_CENTER) * box * fitScale();
    };
    const fromLeft = () => (frame.clientWidth || innerWidth) * (compact ? .5 : .605);
    const fromBottom = () => (frame.clientHeight || innerHeight) * (compact ? .015 : .008);
    if (depth && window.gsap) gsap.set(depth, { xPercent: -50, left: fromLeft, bottom: fromBottom });
    if (app.reduced || !window.gsap || !window.ScrollTrigger) { window.ScrollTrigger?.refresh(); return; }
    scrollTween = gsap.timeline({
      scrollTrigger: { trigger: '#opening', start: 'top top+=30', end: 'bottom bottom', scrub: .48, invalidateOnRefresh: true }
    });
    scrollTween.to(frame, { clipPath: clip, ease: 'power1.inOut', duration: 1 }, 0);
    /* The landing paper (static contours on ivory) takes over from the live contour surface before it darkens,
       so the layer Beibei sits on keeps its landing colour for the whole shrink. */
    if (paper) scrollTween.fromTo(paper, { opacity: 0 }, { opacity: 1, ease: 'power1.out', duration: .14 }, .075);
    if (bottomBar) scrollTween.to(bottomBar, { opacity: 0, ease: 'power1.out', duration: .1 }, .075);
    if (depth) {
      scrollTween.fromTo(depth,
        { left: fromLeft, bottom: fromBottom },
        { left: () => frame.clientWidth / 2, bottom: centredBottom, scale: fitScale, transformOrigin: '50% 50%', ease: 'power1.inOut', duration: 1, immediateRender: false }, 0);
    }
    if (mat && matBox) {
      scrollTween.fromTo(mat, { opacity: 0 }, { opacity: 1, ease: 'power1.out', duration: .2 }, .12)
        .to(matBox, { top: `${inset.y}%`, right: `${inset.x}%`, bottom: `${inset.y}%`, left: `${inset.x}%`, borderRadius: `${inset.round}px`, ease: 'power1.inOut', duration: 1 }, 0);
    }
    if (window.LN?.parallaxReveals) parallaxCleanup = LN.parallaxReveals();
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const host = frame;
      const contour = document.querySelector('.site-contours');
      const makeAxis = (node, axis) => gsap.quickTo(node, axis, { duration: .85, ease: 'power3.out' });
      const bodyX = makeAxis(depth, 'x'), bodyY = makeAxis(depth,'y');
      const bgX = makeAxis(contour,'x'), bgY = makeAxis(contour,'y');
      const move = event => {
        const rect = host.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
        const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
        bodyX(x * 6); bodyY(y * 3);
        bgX(x * -19); bgY(y * -11);
      };
      const leave = () => { bodyX(0); bodyY(0); bgX(0); bgY(0); };
      host.addEventListener('pointermove', move);
      host.addEventListener('pointerleave', leave);
      mouseCleanup = () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); gsap.killTweensOf([depth, contour]); gsap.set([depth, contour], { clearProps: 'transform' }); };
    }
    ScrollTrigger.refresh();
  }
  window.addEventListener('beibei:settings', buildMotion);
  window.addEventListener('beibei:entered', () => {
    window.ScrollTrigger?.refresh();
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      window.dispatchEvent(new Event('scroll'));
    }
  });
  let mobile = innerWidth < 700;
  window.addEventListener('resize', () => { const next = innerWidth < 700; if (next !== mobile) { mobile = next; buildMotion(); } });

  let stage = 0, hoverTimer = null, touchStart = null;
  const isPlaceholder = value => /^\s*[\[【].*[\]】]\s*$/.test(String(value ?? '').trim());
  const windowEl = document.querySelector('[data-growth-window]');
  const stages = config.growth.stages;
  document.querySelectorAll('[data-growth-layer]').forEach((el, index) => {
    const asset=stages[index]?.photo, img=el.querySelector('img');
    if (asset && img.getAttribute('src') !== asset) img.src=app.asset(asset);
    el.dataset.growthLabel = String(index + 1).padStart(2, '0');
    const button = document.querySelector('[data-stage="' + index + '"]');
    const age = document.createElement('small'); age.textContent = stages[index]?.age || '[年龄待填]';
    if (isPlaceholder(age.textContent)) age.hidden = true;
    button.append(age);
  });
  function setStage(index, announce = false) {
    stage = Math.max(0, Math.min(stages.length - 1, index));
    document.querySelectorAll('[data-growth-layer]').forEach((el, i) => { el.classList.toggle('is-active', i === stage); el.setAttribute('aria-hidden', String(i !== stage)); });
    document.querySelectorAll('[data-stage]').forEach((el, i) => el.setAttribute('aria-pressed', String(i === stage)));
    text('[data-growth-title]', stages[stage]?.title || '[阶段名称]');
    const age = stages[stage]?.age;
    const year = document.querySelector('[data-growth-year]');
    if (year) { year.textContent = age || ''; year.hidden = !age || isPlaceholder(age); }
    windowEl.dataset.activeStage = String(stage);
    document.querySelector('.growth-controls').style.setProperty('--active-stage', String(stage));
    if (announce) app.status('已切换至成长阶段 ' + String(stage + 1).padStart(2, '0') + '。');
  }
  document.querySelectorAll('[data-stage]').forEach(el => el.addEventListener('click', () => setStage(Number(el.dataset.stage), true)));
  windowEl.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !matchMedia('(hover: hover)').matches) return;
    const rect = windowEl.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const index = Math.max(0, Math.min(stages.length - 1, Math.floor(x * stages.length)));
    clearTimeout(hoverTimer);
    if (index !== stage) hoverTimer = setTimeout(() => setStage(index), 42);
  });
  windowEl.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
  windowEl.addEventListener('pointerdown', event => { if (event.pointerType === 'touch') touchStart = { x: event.clientX, y: event.clientY }; });
  windowEl.addEventListener('pointerup', event => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart.x, dy = event.clientY - touchStart.y;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) setStage(stage + (dx < 0 ? 1 : -1), true);
    touchStart = null;
  });
  windowEl.addEventListener('pointercancel', () => { touchStart = null; });
  windowEl.addEventListener('keydown', event => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    setStage(event.key === 'Home' ? 0 : event.key === 'End' ? stages.length - 1 : stage + (event.key === 'ArrowRight' ? 1 : -1), true);
  });
  setStage(0);

  const storyList = document.querySelector('[data-stories-list]');
  app.storyLikes = [];
  config.stories.forEach((story, index) => {
    const article = document.createElement('article');
    article.className = 'story';
    article.id = 'story-' + story.id;
    article.innerHTML = '<div class="story-text"><p class="story-date"></p><h3 class="story-title"></h3><p class="story-body"></p><div class="story-like-group"><button data-story-like type="button" aria-label="点赞" disabled></button></div></div><div class="photo-slot story-photo"><span class="slot-label"><span class="slot-number"></span></span></div>';
    article.querySelector('.story-date').textContent = story.date;
    article.querySelector('.story-title').textContent = story.title;
    article.querySelector('.story-body').textContent = story.body;
    article.querySelector('.slot-number').textContent = String(index + 1).padStart(2, '0');
    storyList.append(article);
    const frame = article.querySelector('.story-photo');
    const media = document.createElement('div'); media.className = 'story-photo-media'; frame.prepend(media);
    app.photo(media, story.photo, '故事 ' + (index + 1) + ' 对应的真实照片');
    media.querySelector('img')?.addEventListener('load', () => frame.classList.add('has-photo'));
    const likeButton = article.querySelector('[data-story-like]');
    likeButton.dataset.storyLike = story.id;
    if (config.features.storyLikes && window.BeibeiPulseHeart) {
      const liked = app.storage.get('like:' + story.id) === '1';
      app.storyLikes.push(BeibeiPulseHeart.create(likeButton, {
        liked, count: liked ? 1 : 0, label: '点赞故事 ' + story.id,
        reduced: () => app.reduced,
        onChange(nextLiked) { app.storage.set('like:' + story.id, nextLiked ? '1' : '0'); }
      }));
    } else article.querySelector('.story-like-group').remove();
  });

  window.addEventListener('pagehide', () => app.storyLikes.forEach(instance => instance.settle()));

  const timeline = document.querySelector('[data-day-timeline]');
  const panel = document.querySelector('[data-day-panel]');
  const scenes = config.day;
  let scene = 0;
  timeline.style.setProperty('--scene-count', String(scenes.length || 1));
  scenes.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'time-button'; button.id = 'day-tab-' + index;
    button.setAttribute('role', 'tab'); button.setAttribute('aria-controls', 'day-panel');
    button.setAttribute('aria-label', '场景 ' + item.id + '，' + (item.time || '时间待填写'));
    button.append(document.createTextNode(item.time || '--:--'));
    const small = document.createElement('small'); small.textContent = item.id; button.append(small);
    button.addEventListener('click', () => setScene(index));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? scenes.length - 1 : (scene + (event.key === 'ArrowRight' ? 1 : scenes.length - 1)) % scenes.length;
      setScene(next); timeline.querySelectorAll('[role="tab"]')[next].focus();
    });
    timeline.append(button);
  });
  const indicator = document.createElement('span'); indicator.className = 'time-indicator'; indicator.setAttribute('aria-hidden', 'true'); timeline.append(indicator);
  function setScene(index) {
    const item = scenes[index]; if (!item) return;
    scene = index;
    timeline.style.setProperty('--scene-index', String(index));
    timeline.querySelectorAll('[role="tab"]').forEach((button, i) => { button.setAttribute('aria-selected', String(i === index)); button.tabIndex = i === index ? 0 : -1; });
    panel.setAttribute('aria-labelledby', 'day-tab-' + index);
    text('[data-scene-number]', item.id);
    text('[data-scene-time]', item.time || '--:--'); text('[data-scene-time-small]', item.time || '--:--');
    const titleEl = document.querySelector('[data-scene-title]');
    if (titleEl) {
      const blank = isPlaceholder(item.title); titleEl.hidden = blank;
      if (blank) { titleEl.textContent = ''; titleEl.dataset.rotateText = ''; }
      else if (window.BeibeiTextFx?.swapRotate) window.BeibeiTextFx.swapRotate(titleEl, item.title);
      else titleEl.textContent = item.title;
    }
    const descEl = document.querySelector('[data-scene-description]');
    if (descEl) {
      const blank = isPlaceholder(item.description); descEl.hidden = blank;
      if (blank) descEl.textContent = '';
      else if (window.BeibeiTextFx?.blurSwap) window.BeibeiTextFx.blurSwap(descEl, item.description);
      else descEl.textContent = item.description;
    }
    app.photo(document.querySelector('[data-lineart]'), item.lineart, '场景 ' + item.id + ' 的线稿', { contain: true });
    app.photo(document.querySelector('[data-photo="day"]'), item.photo, '场景 ' + item.id + ' 对应的真实照片');
    panel.classList.remove('scene-fade');
    if (!app.reduced) { void panel.offsetWidth; panel.classList.add('scene-fade'); }
  }
  setScene(0);
  buildMotion();
})();
