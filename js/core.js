(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('has-js');
  const config = window.BEIBEI;
  const base = document.body.dataset.base || '.';
  const storage = {
    get(key) { try { return localStorage.getItem('beibei:' + key); } catch (_) { return null; } },
    set(key, value) { try { localStorage.setItem('beibei:' + key, String(value)); } catch (_) { /* Private mode is supported without persistence. */ } }
  };
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let motionOverride = storage.get('motion');
  if (!['full', 'reduced'].includes(motionOverride)) motionOverride = null;
  let quality = storage.get('quality') || (innerWidth < 700 ? 'balanced' : 'high');
  if (!['high', 'balanced', 'minimal'].includes(quality)) quality = 'balanced';
  const paw = '<svg class="brand-mark" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><ellipse cx="10" cy="17" rx="5" ry="7" transform="rotate(-24 10 17)"/><ellipse cx="20" cy="10" rx="5" ry="7" transform="rotate(-8 20 10)"/><ellipse cx="31" cy="10" rx="5" ry="7" transform="rotate(8 31 10)"/><ellipse cx="40" cy="18" rx="5" ry="7" transform="rotate(24 40 18)"/><path d="M24 22C17 22 12 30 12 35c0 7 7 7 12 5 5 2 13 2 13-5 0-5-6-13-13-13Z"/></svg>';
  const page = document.body.dataset.page;
  const header = document.querySelector('[data-header]');
  if (header) {
    header.innerHTML = `<a class="brand" data-nav-group="brand" href="${base}/index.html" aria-label="贝贝，返回首页">${paw}</a>
      <div class="header-actions" data-nav-group="btns">
        <button class="music-control" data-music-control type="button" aria-label="背景音乐" hidden><span class="music-lines" aria-hidden="true"><i></i><i></i><i></i></span></button>
        <details class="settings"><summary aria-label="设置" title="设置"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 7h7M15 7h5M4 12h2M10 12h10M4 17h9M17 17h3"/><circle cx="13" cy="7" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="15" cy="17" r="2"/></svg></summary><div class="settings-panel"><label>画质<select data-quality-control aria-label="画质"><option value="high">高画质</option><option value="balanced">均衡</option><option value="minimal">轻量</option></select></label><button class="motion-control" data-motion-control type="button" aria-pressed="false">减少动态：关</button></div></details>
        <a class="menu-link" href="${page === 'menu' ? base + '/index.html' : base + '/pages/menu.html'}"><span class="sr-only">${page === 'menu' ? '关闭目录' : '打开目录'}</span><span class="menu-lines" aria-hidden="true"><i></i><i></i></span></a>
      </div>`;
  }
  const app = window.BeibeiApp = {
    config, storage, base,
    get quality() { return quality; },
    get reduced() { return quality === 'minimal' || (motionOverride ? motionOverride === 'reduced' : media.matches); },
    status(text) { const el = document.querySelector('[data-status]'); if (el) el.textContent = text; },
    asset(path) { return /^(https?:|data:|blob:)/.test(path) ? path : base + '/' + path.replace(/^\//, ''); },
    photo(slot, source, alt, { priority = false, eager = false, contain = false } = {}) {
      if (!slot) return;
      slot.querySelectorAll('img').forEach(img => img.remove());
      slot.classList.remove('has-photo');
      if (!source) return;
      const item = typeof source === 'string' ? { src: source } : source;
      if (!item.src) return;
      const image = new Image();
      image.alt = alt;
      image.decoding = 'async';
      image.loading = priority || eager ? 'eager' : 'lazy';
      if (priority) image.fetchPriority = 'high';
      if (item.width) image.width = item.width;
      if (item.height) image.height = item.height;
      if (item.srcset) image.srcset = item.srcset.split(',').map(part => base + '/' + part.trim()).join(', ');
      if (item.sizes) image.sizes = item.sizes;
      if (contain) image.style.objectFit = 'contain';
      image.addEventListener('load', () => { if (image.parentElement === slot) slot.classList.add('has-photo'); });
      image.addEventListener('error', () => { if (image.parentElement === slot) { slot.classList.remove('has-photo'); image.remove(); } });
      image.src = app.asset(item.src);
      slot.prepend(image);
    }
  };
  function syncSettings(announce = false) {
    root.dataset.quality = quality;
    root.dataset.motion = app.reduced ? 'reduced' : 'full';
    document.querySelectorAll('[data-quality-control]').forEach(el => { el.value = quality; });
    document.querySelectorAll('[data-motion-control]').forEach(el => {
      el.textContent = '减少动态：' + (app.reduced ? '开' : '关');
      el.setAttribute('aria-pressed', String(app.reduced));
      el.disabled = quality === 'minimal';
    });
    window.dispatchEvent(new CustomEvent('beibei:settings', { detail: { quality, reduced: app.reduced } }));
    if (announce) app.status('设置已更新。');
  }
  document.querySelectorAll('[data-quality-control]').forEach(el => el.addEventListener('change', () => {
    quality = el.value; storage.set('quality', quality); syncSettings(true);
  }));
  document.querySelectorAll('[data-motion-control]').forEach(el => el.addEventListener('click', () => {
    motionOverride = app.reduced ? 'full' : 'reduced'; storage.set('motion', motionOverride); syncSettings(true);
  }));
  media.addEventListener('change', () => { if (!motionOverride) syncSettings(); });
  syncSettings();
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (window.LN?.mobileAdaptation) LN.mobileAdaptation({ reloadOnCross: false });
  if (window.LN?.navTheme && page === 'home') LN.navTheme();
  function headerScroll() { if (header) header.classList.toggle('is-scrolled', scrollY > 40); }
  window.addEventListener('scroll', headerScroll, { passive: true });
  headerScroll();
  document.addEventListener('click', event => {
    const details = document.querySelector('.settings');
    if (details && !details.contains(event.target)) details.open = false;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.getAttribute('href').slice(1));
    if (!target) return;
    event.preventDefault();
    history.pushState(null, '', link.getAttribute('href'));
    target.scrollIntoView({ behavior: app.reduced ? 'auto' : 'smooth', block: 'start' });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { const details = document.querySelector('.settings'); if (details) details.open = false; }
  });

  /* Keep the provided two-pass WebGL algorithm. Only palette and rendering budget are adapted. */
  const contourManagers = [];
  document.querySelectorAll('[data-contour]').forEach(canvas => {
    let instance = null, visible = true;
    const globalCanvas = canvas.classList.contains('site-contours');
    const tones = {
      opening: [0xeae5dc,0xe6e0d5,0xbeb09b], badge: [0x2c221d,0x342922,0x5e4a3d], growing: [0x382c27,0x3d302a,0x57463d],
      stories: [0xe2d7c9,0xdcd0c3,0xb8a797], day: [0xd5d1cb,0xdad6d0,0xa8a29b],
      menu: [0xd5cdc4,0xddd4cc,0xa5958b]
    };
    const anchors = ['badge','growing','stories','day'].map(id=>document.getElementById(id));
    const end = document.querySelector('#archive');
    const rgb = n => [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];
    const palettes = Object.fromEntries(Object.entries(tones).map(([id,values])=>[id,values.map(rgb)]));
    let positions=[], measures=0, cutoff=Infinity;
    const keys=['opening','badge','growing','stories','day'];
    let current=palettes[globalCanvas?'opening':'menu'];
    const clamp01=v=>Math.max(0,Math.min(1,v));
    const smooth=t=>t*t*(3-2*t);
    const silk=t=>t*t*t*(t*(t*6-15)+10);
    function palette(){return {bg:current[0],fg:current[1],outline:current[2]};}
    function syncTone(){
      measures=0;
      if(globalCanvas){
        const H=innerHeight, edge=H*.24, span=Math.max(250,H*.66);
        current=palettes.opening;
        // The opening sheet starts shrinking at scrollY 0, so its paper colour starts
        // leaving at the same instant and only settles once the sheet reaches its frame.
        const openingEnd=Math.max(1,(positions[0]??H)-H);
        let openingTone=0;
        positions.forEach((y,i)=>{
          let p;
          if(i===0){p=silk(clamp01(scrollY/openingEnd));openingTone=smooth(clamp01(scrollY/openingEnd));}
          else{p=smooth(clamp01((scrollY+edge-y+span*.55)/span));}
          if(!p)return;const a=palettes[keys[i]],b=palettes[keys[i+1]];
          current=a.map((c,j)=>c.map((v,k)=>v+(b[j][k]-v)*p));
        });
        // 标题随画面缩小一开始就淡出，不再以象牙色浮回；变暗只发生在画框之外，画框内保持 landing 的浅色纸面。
        const ink=0;
        const typeOpacity=1-smooth(clamp01(openingTone/.28));
        root.style.setProperty('--opening-tone',openingTone.toFixed(4));
        root.style.setProperty('--opening-ink',ink.toFixed(4));
        root.style.setProperty('--opening-type-opacity',typeOpacity.toFixed(4));
        const next=scrollY < cutoff+8;
        if(visible!==next){visible=next;refresh();}
      }
      const css=current[0].map(v=>Math.round(v*255)).join(',');
      document.body.style.setProperty('--contour-paper',`rgb(${css})`);
    }
    function queueTone(){if(!measures)measures=requestAnimationFrame(syncTone);}
    function measure(){positions=anchors.filter(Boolean).map(el=>el.getBoundingClientRect().top+scrollY);cutoff=end?end.getBoundingClientRect().top+scrollY:Infinity; syncTone();}
    function stop() { if (instance) instance.destroy(); instance = null; }
    function refresh() {
      stop();
      if (!visible || document.hidden || app.reduced || app.quality === 'minimal' || !window.LN?.contourBackground) { canvas.hidden = true; return; }
      canvas.hidden = false;
      try {
        instance = LN.contourBackground(canvas, { palette, maxDpr: app.quality === 'high' ? 1.5 : 1, thicknessPx: app.quality === 'high' ? .8 : 1, SPEED: .055, SCALE:.8, NOISE_DETAIL: 3.2, CURSOR_INTENSITY: .32, CURSOR_SCALE:1.7, scrollFactor: .16, mouse: matchMedia('(hover: hover) and (pointer: fine)').matches });
        if (!instance) canvas.hidden = true;
      } catch (_) { canvas.hidden = true; }
    }
    if(globalCanvas){
      window.addEventListener('scroll',queueTone,{passive:true});
      window.addEventListener('resize',measure,{passive:true});
      window.addEventListener('beibei:entered',measure);
      new ResizeObserver(measure).observe(document.querySelector('#main'));
    }
    measure();
    window.addEventListener('beibei:settings', refresh);
    document.addEventListener('visibilitychange', refresh);
    contourManagers.push({ refresh, stop });
    refresh();
  });
  window.addEventListener('pagehide', () => contourManagers.forEach(manager => manager.stop()));
  window.addEventListener('pageshow', event => { if (event.persisted) contourManagers.forEach(manager => manager.refresh()); });

  /* No audio file is chosen. This interface activates only when the owner supplies one. */
  const musicButton = document.querySelector('[data-music-control]');
  if (musicButton && !(config.features.music && config.audio.src)) musicButton.hidden = true;
  if (config.features.music && config.audio.src && musicButton) {
    const audio = new Audio(app.asset(config.audio.src));
    audio.loop = true; audio.preload = 'none'; audio.volume = config.audio.volume;
    const previousTime = Number(storage.get('audio-time')) || 0;
    audio.addEventListener('loadedmetadata', () => { if (audio.duration > previousTime) audio.currentTime = previousTime; });
    musicButton.hidden = false;
    musicButton.disabled = false;
    function syncMusic() {
      musicButton.setAttribute('aria-label', audio.paused ? '播放背景音乐' : '暂停背景音乐');
      musicButton.setAttribute('aria-pressed', String(!audio.paused));
      musicButton.dataset.state = audio.paused ? 'off' : 'on';
    }
    musicButton.addEventListener('click', async () => {
      if (!audio.paused) audio.pause();
      else { try { await audio.play(); } catch (_) { app.status('浏览器未允许播放，请再次点击音乐控件。'); } }
      syncMusic();
    });
    window.addEventListener('pagehide', () => storage.set('audio-time', audio.currentTime));
    syncMusic();
    app.audio = audio;
  }
  /* The chapter index stays a real page; the curtain only enhances local links. */
  let arrival = null;
  const transitionKey = 'beibei:arrival', returnKey = 'beibei:menu-return';
  try {
    const saved = JSON.parse(sessionStorage.getItem(transitionKey) || 'null');
    sessionStorage.removeItem(transitionKey);
    if (saved?.href === location.href && Date.now() - saved.time < 5000) arrival = saved;
  } catch (_) { /* Navigation still works without storage. */ }
  const curtain = document.createElement('div'); curtain.className = 'page-curtain'; curtain.setAttribute('aria-hidden','true');
  document.body.append(curtain);
  if (arrival) {
    if (!app.reduced) {
      curtain.classList.add('is-arriving');
      requestAnimationFrame(() => requestAnimationFrame(() => curtain.classList.add('is-leaving')));
      setTimeout(() => curtain.className = 'page-curtain', 690);
    }
    if (Number.isFinite(arrival.scroll)) {
      document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(() => scrollTo(0, arrival.scroll)), { once:true });
    }
  }
  let navigating = false;
  window.addEventListener('pageshow', e => { if(e.persisted){navigating=false;curtain.className='page-curtain';} });
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !/^https?:$/.test(location.protocol)) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;
    let url = new URL(link.href, location.href), savedScroll = null;
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    if (!['index.html','menu.html','archive.html'].includes(url.pathname.split('/').pop())) return;
    if (navigating) { event.preventDefault(); return; }
    try {
      if (link.matches('.menu-link') && page !== 'menu') sessionStorage.setItem(returnKey, JSON.stringify({ href:location.href, scroll:scrollY }));
      if (link.matches('.menu-link') && page === 'menu') {
        const saved = JSON.parse(sessionStorage.getItem(returnKey) || 'null');
        sessionStorage.removeItem(returnKey);
        if (saved?.href) { const back = new URL(saved.href); if(back.origin === location.origin) { url = back; savedScroll = saved.scroll; } }
      }
      sessionStorage.setItem(transitionKey,JSON.stringify({ href:url.href, time:Date.now(), scroll:savedScroll }));
    } catch (_) { return; }
    event.preventDefault(); navigating=true;
    if(app.reduced){location.assign(url.href);return;}
    curtain.classList.add('is-covering');
    setTimeout(() => location.assign(url.href), 425);
  });

  const loader = arrival ? null : document.getElementById('loader');
  if (arrival && page === 'home') document.addEventListener('DOMContentLoaded', () => {
    if (!Number.isFinite(arrival.scroll)) window.dispatchEvent(new Event('beibei:entered'));
  }, { once:true });
  if (loader) {
    root.classList.add('has-js');
    document.body.classList.add('is-loading');
    const site = document.getElementById('site');
    if (site) site.inert = true;
    let entered = false, finished = false, fallback = null;
    loader.dataset.state = 'waiting';
    const button = document.getElementById('enter-button');
    function done() {
      if (finished) return;
      finished = true;
      clearTimeout(fallback);
      loader.dataset.state = 'entered';
      loader.hidden = true;
      document.body.classList.remove('is-loading');
      if (site) site.inert = false;
      if (window.LNIntro && window.gsap && !app.reduced) {
        try { LNIntro.playHero(); } catch (_) { /* Entry must never block the static website. */ }
      }
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      window.dispatchEvent(new Event('beibei:entered'));
      if (document.activeElement === button) document.getElementById('main')?.focus({ preventScroll: true });
    }
    function enter() {
      if (entered) return;
      entered = true;
      clearTimeout(autoEnter);
      loader.dataset.state = 'animating';
      fallback = setTimeout(() => {
        if (window.gsap) gsap.killTweensOf(loader);
        done();
      }, 2200);
      try {
        if (window.LNIntro && window.gsap && !app.reduced && !document.hidden) {
          LNIntro.initAll();
          LNIntro.navEntrance();
          LNIntro.loaderOut(loader, done);
        } else done();
      } catch (error) {
        loader.dataset.error = error.message;
        done();
      }
    }
    const holdLoader = new URLSearchParams(location.search).has('hold');
    const autoEnter = setTimeout(enter, holdLoader ? 600000 : app.reduced ? 180 : 1100);
    button?.addEventListener('click', () => { if (entered) done(); else enter(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !entered) enter(); });
    window.addEventListener('beibei:settings', () => { if (!loader.hidden && app.reduced) { if (window.gsap) gsap.killTweensOf(loader); entered = true; clearTimeout(autoEnter); done(); } });
  }
})();
