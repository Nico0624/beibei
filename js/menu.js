(() => {
  'use strict';
  const app=window.BeibeiApp;
  const list=document.querySelector('[data-menu-list]'),links=[...list.querySelectorAll('.menu-item')];
  app.photo(document.querySelector('[data-photo="menu"]'),app.config.menu.photo,'贝贝的目录页照片',{priority:true});
  const smooth=p=>p*p*(3-2*p);
  const values=links.map(()=>0);let targets=links.map(()=>0),raf=0,last=0;
  // 原「目录」：连续距离衰减；标记、色彩和文字偏移共用一个平滑值。
  function tick(now){raf=0;const dt=Math.min(.05,(now-last)/1000);last=now;
    const k=1-Math.exp(-dt/.1);let moving=false;
    links.forEach((link,i)=>{const target=app.reduced?0:Math.max(targets[i]||0,link.matches(':focus-visible')?1:0);
      const n=values[i]+(target-values[i])*k;
      const settled=Math.abs(target-n)<.0015;values[i]=settled?target:n;link.style.setProperty('--effect',values[i].toFixed(4));if(!settled)moving=true;});
    if(moving)raf=requestAnimationFrame(tick);
  }
  function wake(){if(!raf){last=performance.now();raf=requestAnimationFrame(tick);}}
  list.addEventListener('pointermove',e=>{if(app.reduced||e.pointerType!=='mouse')return;
    targets=links.map(link=>{const r=link.getBoundingClientRect();return smooth(Math.max(0,1-Math.abs(e.clientY-r.top-r.height/2)/105));});wake();},{passive:true});
  list.addEventListener('pointerleave',()=>{targets=links.map(()=>0);wake();});
  list.addEventListener('focusin',wake);list.addEventListener('focusout',wake);
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');svg.classList.add('menu-route');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(ns,'path'),dot=document.createElementNS(ns,'circle');dot.setAttribute('r','3');svg.append(path,dot);list.before(svg);
  let length=0,markers=[];
  function measure(){
    const h=list.clientHeight,w=31;
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.style.height=h+'px';
    const top=list.getBoundingClientRect().top, nodes=links.map(a=>{const r=a.getBoundingClientRect();return r.top-top+r.height/2;});
    const points=[{x:14,y:0},...nodes.map((y,i)=>({x:[13,16,11,18,13,15][i]||14,y})),{x:15,y:h}];
    const d=points.slice(1).reduce((out,p,i)=>{const a=points[i],dy=(p.y-a.y)*.5;return out+`C${a.x},${a.y+dy} ${p.x},${p.y-dy} ${p.x},${p.y} `;},'M14,0 ');
    path.setAttribute('d',d);length=path.getTotalLength();markers=nodes.map(y=>{let a=0,b=length;for(let step=0;step<14;step++){const c=(a+b)/2;if(path.getPointAtLength(c).y<y)a=c;else b=c;}return(a+b)/2;});
  }
  const clock={p:1};let reveal;
  function draw(reset=false){
    if(!length)return;const d=length*clock.p;
    path.style.strokeDasharray=length;path.style.strokeDashoffset=String(length-d);
    const pt=path.getPointAtLength(d);dot.setAttribute('cx',pt.x);dot.setAttribute('cy',pt.y);
    links.forEach((a,i)=>{
      const p=reset?1:Math.max(0,Math.min(1,(d-markers[i]+9)/28));
      a.style.setProperty('--menu-open',String(smooth(p)));
    });
  }
  new ResizeObserver(()=>{measure();draw(app.reduced);}).observe(list);
  measure();
  function intro(){
    reveal?.kill();clock.p=app.reduced||!window.gsap||document.hidden?1:0;draw(app.reduced);
    if(clock.p<1)reveal=gsap.to(clock,{p:1,duration:1.23,delay:.32,ease:'power2.inOut',onUpdate:()=>draw(),onComplete:()=>draw(true)});
  }
  // Reveal naturally even when navigating by keyboard or switching from a hidden tab.
  document.addEventListener('visibilitychange',()=>{if(document.hidden){reveal?.kill();clock.p=1;draw(true);}});
  window.addEventListener('beibei:settings',()=>{wake();if(app.reduced){reveal?.kill();clock.p=1;draw(true);}});
  intro();
})();
