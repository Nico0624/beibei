/* ID badge (Lanyard) — mounts the ported component in the section after the opening.
   Copy/facts come from BEIBEI.badge; reduced motion or missing WebGL falls back to a static card. */
(() => {
  'use strict';
  const app = window.BeibeiApp;
  if (!app) return;
  const host = document.querySelector('[data-lanyard]');
  const section = document.getElementById('badge');
  if (!host || !section) return;
  const cfg = app.config.badge || {};
  const isPlaceholder = value => /^\s*[\[【].*[\]】]\s*$/.test(String(value ?? '').trim());

  const intro = document.querySelector('[data-badge-intro]');
  if (intro) {
    const text = String(cfg.intro || '').trim();
    if (text && !isPlaceholder(text)) intro.textContent = text; else intro.hidden = true;
  }
  const list = document.querySelector('[data-badge-fields]');
  if (list) {
    list.innerHTML = '';
    (cfg.fields || []).forEach(item => {
      if (!item || isPlaceholder(item.value) || !String(item.value ?? '').trim()) return;
      const row = document.createElement('div'); row.className = 'badge-field';
      const dt = document.createElement('dt'); dt.textContent = item.label || '';
      const dd = document.createElement('dd'); dd.textContent = item.value;
      row.append(dt, dd); list.append(row);
    });
    if (!list.children.length) list.hidden = true;
  }
  const hint = document.querySelector('[data-badge-hint]');
  if (hint) {
    const text = String(cfg.hint || '').trim();
    if (text && !isPlaceholder(text)) hint.textContent = text; else hint.hidden = true;
  }

  const fallback = document.querySelector('[data-badge-fallback]');
  let handle = null;

  const options = () => ({
    frontImage: app.asset('assets/web/badge-front.png'),
    backImage: app.asset('assets/web/badge-back.png'),
    imageFit: 'cover',
    cardColor: '#382C27',
    orientation: 'portrait',
    finish: 'glossy',
    cornerRadius: .32,
    size: .62,
    anchor: 'center',
    strapLength: .46,
    strapColor: '#c9b8a3',
    strapWidth: .62,
    metal: 'silver',
    gravity: 1,
    damping: .5,
    elasticity: .5,
    breeze: .32,
    interactive: true,
    intro: true,
    maxDpr: app.quality === 'high' ? 2 : 1.5
  });

  function showFallback(on) {
    if (fallback) fallback.hidden = !on;
    host.style.visibility = on ? 'hidden' : '';
  }
  function teardown() {
    if (handle) { try { handle.destroy(); } catch (_) { /* already gone */ } handle = null; }
  }
  function build() {
    teardown();
    const reduce = app.reduced || app.quality === 'minimal';
    if (reduce || !window.BeibeiLanyard) { showFallback(true); return; }
    try { handle = window.BeibeiLanyard.mount(host, options()); } catch (_) { handle = null; }
    showFallback(!handle);
  }

  window.addEventListener('beibei:lanyard-ready', build);
  window.addEventListener('beibei:settings', build);
  window.addEventListener('pagehide', teardown);
  window.addEventListener('pageshow', event => { if (event.persisted) build(); });
  build();

  app.badge = {
    get state() {
      const s = handle ? handle.state : null;
      return { mounted: !!handle, fallback: !fallback?.hidden, ...(s || {}) };
    }
  };
})();
