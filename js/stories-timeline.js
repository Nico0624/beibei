(() => {
  'use strict';
  const app = window.BeibeiApp;
  const section = document.querySelector('#stories');
  const rail = section?.querySelector('.stories-rail-wrap');
  const route = rail?.querySelector('.stories-route');
  const path = route?.querySelector('[data-tennis-path]');
  const nodeGroup = route?.querySelector('[data-tennis-nodes]');
  const stories = [...(section?.querySelectorAll('.story') || [])];
  if (!app || !path || !stories.length) return;

  const ns = 'http://www.w3.org/2000/svg';
  const host = document.createElement('div'); host.className = 'story-ball-host'; host.hidden = true; host.setAttribute('aria-hidden', 'true');
  const fallback = document.createElement('i'); fallback.className = 'story-ball-fallback'; fallback.hidden = true; host.append(fallback); document.body.append(host);
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  const offsets = [.51, .69, .37, .61, .77, .39, .57];
  let layout, engine = null, nodes = [], raf = 0, gpuFailed = false;

  function layoutRoute() {
    const r = rail.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    const points = [{ x: w * .39, y: 21 }];
    const markers = stories.map((story, i) => {
      const text = story.querySelector('.story-text').getBoundingClientRect();
      const y = clamp(text.top - r.top + text.height * .48, 50, h - 50);
      return { x: w * offsets[i % offsets.length], y };
    });
    markers.forEach((p, i) => {
      const from = points.at(-1);
      if (p.y - from.y > 110) points.push({ x: w * offsets[(i * 2 + 2) % offsets.length], y: from.y + (p.y - from.y) * (i % 2 ? .53 : .38) });
      points.push(p);
    });
    points.push({ x: w * .44, y: h - 17 });
    let d = `M${points[0].x},${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], dy = Math.max(1,b.y - a.y);
      d += ` C${a.x},${a.y + dy * .48} ${b.x},${b.y - dy * .36} ${b.x},${b.y}`;
    }
    route.setAttribute('viewBox', `0 0 ${w} ${h}`); path.setAttribute('d', d);
    nodeGroup.replaceChildren();
    nodes = markers.map((p, i) => {
      const node = document.createElementNS(ns, 'circle');
      node.setAttribute('cx', p.x); node.setAttribute('cy', p.y); node.setAttribute('r', 3.5); node.dataset.routeNode = String(i);
      nodeGroup.append(node); return node;
    });
    const len = path.getTotalLength(), count = Math.max(80, Math.ceil(len / 5));
    const samples = Array.from({ length: count + 1 }, (_, i) => path.getPointAtLength(len * i / count));
    layout = { left: r.left, top: r.top + scrollY, h, markers, samples, len };
    engine?.refresh(); schedule();
  }

  // Hold a node across a tiny scroll band, with zero slope at its edges and
  // unit slope rejoining the natural scroll map. This works in both directions.
  function pauseAtNodes(y) {
    for (const p of layout.markers) {
      const delta = y - p.y, d = Math.abs(delta);
      const stop = 13, ease = 104;
      if (d >= ease) continue;
      if (d <= stop) return p.y;
      const t = (d - stop) / (ease - stop);
      const smooth = (3 * t * t - 2 * t * t * t) * ease + (t * t * t - t * t) * (ease - stop);
      return p.y + Math.sign(delta) * smooth;
    }
    return y;
  }

  function target(y = scrollY, vh = document.documentElement.clientHeight) {
    const driven = y + vh * .62 - layout.top;
    const py = clamp(pauseAtNodes(driven), 21, layout.h - 17);
    const p = layout.samples;
    let a = 0, b = p.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (p[m].y <= py) a = m; else b = m; }
    const ratio = clamp((py - p[a].y) / Math.max(.01,p[b].y - p[a].y),0,1);
    return { x: layout.left + p[a].x + (p[b].x - p[a].x) * ratio, y: layout.top + py - y, py };
  }

  function revealAt(py, active){
    section.setAttribute('data-stories-wired','');
    const {samples,len,markers}=layout;
    let lo=0,hi=samples.length-1;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(samples[mid].y<=py)lo=mid;else hi=mid;}
    const blend=clamp((py-samples[lo].y)/Math.max(.01,samples[hi].y-samples[lo].y),0,1);
    path.style.strokeDasharray=String(len);
    path.style.strokeDashoffset=String(app.reduced?0:len*(1-(lo+blend)/(samples.length-1)));
    nodes.forEach((n,i)=>{
      const distance=py-markers[i].y;
      const photo=app.reduced?1:clamp((distance+108)/107,0,1),text=app.reduced?1:clamp((distance+36)/34,0,1);
      n.classList.toggle('is-current',active&&Math.abs(distance)<30);
      n.style.setProperty('--node-open',String(text));
      stories[i].style.setProperty('--story-open',String(photo*photo*(3-2*photo)));
      stories[i].style.setProperty('--story-text-open',String(text*text*(3-2*text)));
    });
  }
  window.addEventListener('ballmove',event=>{
    if(layout&&!app.reduced&&host.querySelector('.ball__sphere')&&!host.hidden)revealAt(event.detail.y+scrollY-layout.top,true);
  });
  function render() {
    raf = 0;
    if (!layout) return;
    const point = target(), rr = rail.getBoundingClientRect();
    const active = !document.hidden && rr.bottom > innerHeight * .15 && rr.top < innerHeight * .88 && point.y > 54 && point.y < innerHeight - 11;
    if(!document.hidden)revealAt(active&&engine&&Number.isFinite(engine.state.y) ? engine.state.y-layout.top : point.py,active);
    if (!active) {
      if (engine) { engine.destroy(); engine = null; }
      host.hidden = true; section.dataset.tennis = 'off'; return;
    }
    host.hidden = false;
    if (app.reduced && engine) { engine.destroy(); engine = null; }
    if (!engine && !app.reduced && !gpuFailed && window.ScrollBall) {
      try {
        engine = new window.ScrollBall({ container: host, tennis: true, shading: true, shadow: false, initials: false, stamp: 'hole', stamps: {}, size: 50,
          diameter: innerWidth <= 700 ? 38 : 60, maxDpr: app.quality === 'high' ? 2 : 1.4,
          interactive: false, followLight: false, overscrollThrow: false, trail: false, spring: 106, damping: 21,
          path: ({ scrollY, innerHeight }) => { const p = target(scrollY, innerHeight); return [p.x, p.y]; } });
        if (!host.querySelector('.ball__sphere')) { engine.destroy(); engine = null; gpuFailed = true; }
      } catch (error) { console.warn('Stories tennis fallback:', error); host.querySelectorAll('.ball__sphere,.ball__layer,.ball__dock,.ball__shadow').forEach(el => el.remove()); engine = null; gpuFailed = true; }
    }
    fallback.hidden = !!engine || app.reduced;
    if (!fallback.hidden) {
      const radius = fallback.offsetWidth / 2;
      fallback.style.transform = `translate3d(${point.x - radius}px,${point.y - radius}px,0) rotate(${point.py / radius}rad)`;
    }
    section.dataset.tennis = engine ? 'webgl' : app.reduced ? 'static' : 'fallback';
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(render); }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', layoutRoute, { passive: true });
  window.addEventListener('beibei:entered', layoutRoute);
  window.addEventListener('beibei:settings', () => { engine?.destroy(); engine = null; layoutRoute(); });
  const stop = () => { engine?.destroy(); engine = null; host.hidden = true; };
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', layoutRoute);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else schedule(); });
  const observer = new ResizeObserver(layoutRoute); observer.observe(rail);
  app.storyTimeline = {
    get state() { return layout ? { mode: section.dataset.tennis, target: target(), ball: engine?.state, nodes: layout.markers.map(({x,y}) => ({x,y:layout.top+y})) } : null; }
  };
  layoutRoute();
})();
