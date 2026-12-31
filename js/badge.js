/* ID badge (Lanyard) — mounts the ported component in the section after the opening.
   The front face is a static image; the back (facts from BEIBEI.badge.fields) is painted at runtime,
   so editing config.js updates the card. Reduced motion or missing WebGL falls back to a static card. */
(() => {
  'use strict';
  const app = window.BeibeiApp;
  if (!app) return;
  const host = document.querySelector('[data-lanyard]');
  const section = document.getElementById('badge');
  if (!host || !section) return;
  const fallback = document.querySelector('[data-badge-fallback]');
  const desc = document.querySelector('[data-badge-desc]');
  const PAW = ["M 59.18 74.46 C 58.22 74.53 57.57 74.58 56.05 74.27 C 54.54 73.96 52.38 72.57 50.1 72.61 C 47.82 72.64 44.16 74.19 42.38 74.46 C 40.61 74.74 40.48 74.51 39.45 74.27 C 38.43 74.02 37.2 73.59 36.23 73 C 35.26 72.4 34.38 71.69 33.64 70.7 C 32.9 69.72 32.16 68 31.79 67.09 C 31.41 66.18 31.46 65.95 31.4 65.23 C 31.33 64.52 31.2 63.85 31.4 62.79 C 31.59 61.74 32.72 59.69 32.57 58.89 C 32.41 58.08 31.06 58.29 30.47 57.96 C 29.87 57.63 29.53 57.38 29 56.88 C 28.47 56.39 27.82 55.75 27.29 54.98 C 26.77 54.21 26.2 53.24 25.83 52.25 C 25.46 51.25 25.18 50.1 25.05 49.02 C 24.92 47.95 24.97 46.71 25.05 45.8 C 25.13 44.89 25.28 44.34 25.54 43.55 C 25.8 42.77 26.21 41.79 26.61 41.11 C 27.01 40.44 27.43 39.97 27.93 39.5 C 28.43 39.04 29 38.62 29.59 38.33 C 30.18 38.04 30.69 37.82 31.45 37.74 C 32.2 37.67 33.63 38.45 34.13 37.89 C 34.63 37.33 34.11 35.63 34.42 34.38 C 34.73 33.12 35.34 31.52 35.99 30.37 C 36.63 29.22 37.44 28.25 38.28 27.49 C 39.12 26.73 40.04 26.17 41.02 25.83 C 41.99 25.49 43.31 25.42 44.14 25.44 C 44.97 25.46 45.26 25.53 46 25.93 C 46.74 26.33 47.93 27.16 48.58 27.83 C 49.24 28.5 49.29 30.09 49.9 29.93 C 50.51 29.78 51.55 27.59 52.25 26.9 C 52.95 26.22 53.26 26.07 54.1 25.83 C 54.95 25.59 56.32 25.34 57.32 25.44 C 58.33 25.54 59.32 25.95 60.16 26.42 C 60.99 26.88 61.63 27.37 62.35 28.22 C 63.08 29.08 63.98 30.5 64.5 31.54 C 65.02 32.58 65.27 33.41 65.48 34.47 C 65.69 35.53 65.29 37.35 65.77 37.89 C 66.25 38.44 67.52 37.62 68.36 37.74 C 69.2 37.87 70.03 38.13 70.8 38.62 C 71.57 39.12 72.4 39.9 73 40.72 C 73.59 41.54 74.06 42.69 74.37 43.55 C 74.67 44.42 74.77 44.99 74.85 45.9 C 74.93 46.81 75.07 47.79 74.85 49.02 C 74.64 50.26 74.19 52.06 73.58 53.32 C 72.97 54.58 71.95 55.79 71.19 56.59 C 70.43 57.4 69.69 57.77 69.04 58.15 C 68.4 58.54 67.42 58.08 67.33 58.89 C 67.24 59.69 68.33 61.85 68.51 62.99 C 68.68 64.13 68.54 64.86 68.41 65.72 C 68.28 66.59 68.07 67.37 67.72 68.16 C 67.38 68.96 66.92 69.78 66.36 70.51 C 65.8 71.23 65.11 71.95 64.36 72.51 C 63.6 73.07 62.68 73.55 61.82 73.88 C 60.95 74.2 60.14 74.4 59.18 74.46 Z","M 44.43 45.85 C 43.82 46.01 43.28 45.93 42.77 45.85 C 42.27 45.77 41.98 45.74 41.41 45.36 C 40.83 44.98 39.85 44.18 39.31 43.55 C 38.76 42.93 38.46 42.42 38.13 41.6 C 37.81 40.79 37.45 39.73 37.35 38.67 C 37.26 37.61 37.32 36.34 37.55 35.25 C 37.78 34.16 38.21 33.05 38.72 32.13 C 39.23 31.21 39.95 30.31 40.62 29.74 C 41.3 29.16 42.11 28.81 42.77 28.66 C 43.44 28.52 44 28.56 44.63 28.86 C 45.26 29.16 45.99 29.65 46.53 30.47 C 47.08 31.29 47.54 32.5 47.9 33.79 C 48.26 35.07 48.57 36.98 48.68 38.18 C 48.8 39.39 48.73 40.17 48.58 41.02 C 48.44 41.86 48.15 42.62 47.8 43.26 C 47.45 43.9 47.05 44.44 46.48 44.87 C 45.92 45.3 45.05 45.69 44.43 45.85 Z","M 57.13 45.85 C 56.38 46.03 55.6 45.91 54.98 45.75 C 54.36 45.59 53.87 45.22 53.42 44.87 C 52.97 44.52 52.6 44.08 52.29 43.65 C 51.99 43.22 51.79 42.84 51.61 42.29 C 51.43 41.73 51.25 41.31 51.22 40.33 C 51.19 39.36 51.19 37.83 51.42 36.43 C 51.64 35.03 52.09 33.11 52.59 31.93 C 53.08 30.75 53.83 29.89 54.39 29.35 C 54.96 28.8 55.35 28.73 55.96 28.66 C 56.56 28.6 57.33 28.65 58.01 28.96 C 58.68 29.26 59.42 29.81 60.01 30.47 C 60.6 31.13 61.15 31.92 61.57 32.91 C 62 33.9 62.42 35.29 62.55 36.43 C 62.68 37.57 62.58 38.7 62.35 39.75 C 62.13 40.79 61.66 41.85 61.18 42.68 C 60.7 43.5 60.15 44.15 59.47 44.68 C 58.8 45.21 57.88 45.67 57.13 45.85 Z","M 35.25 56.01 C 34.55 56.1 33.85 56.02 33.11 55.71 C 32.36 55.4 31.37 54.7 30.76 54.15 C 30.15 53.61 29.84 53.2 29.44 52.44 C 29.04 51.68 28.56 50.67 28.37 49.61 C 28.17 48.55 28.17 47.09 28.27 46.09 C 28.37 45.1 28.61 44.39 28.96 43.65 C 29.31 42.91 29.89 42.1 30.37 41.65 C 30.85 41.2 31.41 41.08 31.84 40.97 C 32.26 40.85 32.49 40.87 32.91 40.97 C 33.33 41.06 33.86 41.2 34.38 41.55 C 34.89 41.9 35.38 42.31 35.99 43.07 C 36.6 43.82 37.5 45.13 38.04 46.09 C 38.57 47.05 38.98 48.01 39.21 48.83 C 39.44 49.64 39.49 50.21 39.4 50.98 C 39.32 51.74 39.07 52.73 38.72 53.42 C 38.37 54.11 37.88 54.7 37.3 55.13 C 36.73 55.56 35.95 55.91 35.25 56.01 Z","M 65.62 56.01 C 64.96 56.07 64.23 56.01 63.57 55.71 C 62.92 55.41 62.17 54.86 61.67 54.2 C 61.17 53.54 60.77 52.6 60.6 51.76 C 60.42 50.91 60.43 49.98 60.6 49.12 C 60.76 48.26 61.04 47.57 61.57 46.58 C 62.11 45.59 63.16 44 63.82 43.16 C 64.48 42.33 65 41.92 65.53 41.55 C 66.06 41.19 66.57 41.06 66.99 40.97 C 67.42 40.87 67.61 40.82 68.07 40.97 C 68.52 41.11 69.26 41.43 69.73 41.85 C 70.19 42.26 70.53 42.72 70.85 43.46 C 71.17 44.2 71.5 45.38 71.63 46.29 C 71.76 47.2 71.74 48.06 71.63 48.93 C 71.52 49.79 71.27 50.7 70.95 51.46 C 70.62 52.23 70.24 52.87 69.68 53.52 C 69.12 54.16 68.25 54.91 67.58 55.32 C 66.9 55.74 66.29 55.94 65.62 56.01 Z","M 58.98 71.24 C 58.02 71.39 57.67 71.34 56.35 71.04 C 55.03 70.75 52.43 69.73 51.07 69.48 C 49.72 69.24 49.58 69.3 48.24 69.58 C 46.91 69.86 44.4 70.88 43.07 71.14 C 41.73 71.4 41.16 71.34 40.23 71.14 C 39.31 70.95 38.27 70.52 37.5 69.97 C 36.73 69.43 36.08 68.69 35.6 67.87 C 35.12 67.05 34.77 65.93 34.62 65.04 C 34.47 64.14 34.55 63.3 34.72 62.5 C 34.88 61.7 35.32 60.82 35.6 60.25 C 35.87 59.68 35.6 59.88 36.38 59.08 C 37.16 58.28 39.1 56.88 40.28 55.47 C 41.47 54.05 42.6 51.75 43.51 50.59 C 44.41 49.42 45.01 48.98 45.7 48.49 C 46.39 47.99 47.01 47.8 47.66 47.61 C 48.31 47.41 48.93 47.33 49.61 47.31 C 50.29 47.3 51.03 47.33 51.76 47.51 C 52.49 47.69 53.23 47.88 54 48.39 C 54.78 48.9 55.51 49.45 56.4 50.59 C 57.28 51.72 58.19 53.81 59.33 55.18 C 60.47 56.54 62.4 57.94 63.23 58.79 C 64.06 59.64 63.96 59.51 64.31 60.25 C 64.65 61 65.12 62.5 65.28 63.28 C 65.45 64.06 65.36 64.34 65.28 64.94 C 65.2 65.54 65.09 66.23 64.79 66.89 C 64.5 67.56 63.97 68.4 63.53 68.95 C 63.08 69.49 62.87 69.78 62.11 70.17 C 61.35 70.55 59.94 71.09 58.98 71.24 Z"];
  const isPlaceholder = value => /^\s*[\[【].*[\]】]\s*$/.test(String(value ?? '').trim());
  const rows = (app.config.badge && Array.isArray(app.config.badge.fields) ? app.config.badge.fields : []).filter(f => f && String(f.value ?? '').trim() && !isPlaceholder(f.value));
  if (desc) desc.textContent = '贝贝的身份工牌：' + rows.map(f => String(f.label || '').split('/')[0].trim() + ' ' + f.value).join('，') + '。';

  /* Paints the back of the card (1024x1440) with the facts from config. */
  function paintBack(fields) {
    const W = 1024, H = 1440;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); if (!x) return null;
    const IVORY = '#EAE5DC', BROWN = '#382C27';
    x.fillStyle = BROWN; x.fillRect(0, 0, W, H);
    // faint contour lines, echoing the page background
    x.strokeStyle = 'rgba(234,229,220,.055)'; x.lineWidth = 2;
    const curves = [
      [-40, 250, 170, 190, 330, 380, 560, 300, 720, 250, 900, 160, 1080, 250],
      [-40, 1090, 190, 1020, 370, 1180, 590, 1100, 730, 1050, 920, 1000, 1080, 1080]
    ];
    curves.forEach(v => {
      x.beginPath(); x.moveTo(v[0], v[1]);
      x.bezierCurveTo(v[2], v[3], v[4], v[5], v[6], v[7]);
      x.bezierCurveTo(v[8], v[9], v[10], v[11], v[12], v[13]);
      x.stroke();
    });
    x.textBaseline = 'alphabetic';
    x.fillStyle = 'rgba(234,229,220,.62)';
    x.font = '28px Georgia, "Times New Roman", serif';
    x.letterSpacing = '5px';
    x.textAlign = 'left'; x.fillText('BEIBEI', 104, 132);
    x.textAlign = 'right'; x.fillText('ID CARD', 916, 132);
    // paw outline
    x.save();
    x.translate(512, 330); x.scale(4.4, 4.4); x.translate(-50, -50);
    x.strokeStyle = 'rgba(234,229,220,.95)'; x.lineWidth = 2.35; x.lineCap = 'round'; x.lineJoin = 'round';
    PAW.forEach(d => x.stroke(new Path2D(d)));
    x.restore();
    // name
    x.textAlign = 'center';
    x.fillStyle = IVORY;
    x.font = '108px SimSun, "Songti SC", "STSong", serif';
    x.letterSpacing = '12px';
    x.fillText('贝贝', 518, 600);
    x.font = '28px Georgia, "Times New Roman", serif';
    x.letterSpacing = '12px';
    x.fillStyle = 'rgba(234,229,220,.66)';
    x.fillText('BEIBEI', 518, 656);
    // divider
    x.letterSpacing = '0px';
    x.strokeStyle = 'rgba(234,229,220,.26)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(104, 716); x.lineTo(920, 716); x.stroke();
    // facts
    const rows = (Array.isArray(fields) ? fields : []).filter(f => f && String(f.value ?? '').trim() && !isPlaceholder(f.value));
    let y = 792;
    rows.forEach(f => {
      x.textAlign = 'left'; x.fillStyle = 'rgba(234,229,220,.56)';
      x.font = '25px SimSun, "Songti SC", "STSong", serif'; x.letterSpacing = '2px';
      x.fillText(String(f.label || ''), 104, y);
      x.textAlign = 'right'; x.fillStyle = 'rgba(234,229,220,.95)';
      x.font = '31px SimSun, "Songti SC", "STSong", serif'; x.letterSpacing = '2px';
      x.fillText(String(f.value), 920, y);
      x.strokeStyle = 'rgba(234,229,220,.14)'; x.lineWidth = 1.5;
      x.beginPath(); x.moveTo(104, y + 27); x.lineTo(920, y + 27); x.stroke();
      y += 80;
    });
    // footer
    x.textAlign = 'center'; x.fillStyle = 'rgba(234,229,220,.5)';
    x.font = '25px SimSun, "Songti SC", "STSong", serif'; x.letterSpacing = '8px';
    x.fillText('十周年纪念 · TEN YEARS', 518, 1336);
    return c;
  }

  let handle = null, loading = false;
  const options = () => ({
    frontImage: app.asset('assets/web/badge-front.jpg'),
    backImage: paintBack(app.config.badge && app.config.badge.fields),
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
  function loadModule() {
    if (loading || window.BeibeiLanyard) return;
    loading = true;
    import(new URL(app.asset('js/reused/lanyard.js'), location.href).href).then(() => { loading = false; build(); }).catch(err => { loading = false; host.dataset.loadError = String(err && err.message || err); showFallback(true); });
  }
  function build() {
    teardown();
    const reduce = app.reduced || app.quality === 'minimal';
    if (reduce) { showFallback(true); return; }
    if (!window.BeibeiLanyard) { showFallback(true); loadModule(); return; }
    try { handle = window.BeibeiLanyard.mount(host, options()); } catch (_) { handle = null; }
    showFallback(!handle);
  }

  /* The 3D library is only fetched when the badge section approaches the viewport. */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { io.disconnect(); build(); }
    }, { rootMargin: '300px 0px' });
    io.observe(section);
  } else build();
  window.addEventListener('beibei:settings', build);
  window.addEventListener('pagehide', teardown);
  window.addEventListener('pageshow', event => { if (event.persisted) build(); });

  app.badge = {
    get state() {
      const s = handle ? handle.state : null;
      return { mounted: !!handle, fallback: !fallback?.hidden, ...(s || {}) };
    }
  };
})();
