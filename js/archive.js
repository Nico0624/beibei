(() => {
  'use strict';
  const app=window.BeibeiApp, stage=document.getElementById('archive-stage');
  if (!app || !stage || !window.BeibeiDomeGallery) return;
  const photos=app.config.archive.photos.filter(p=>p.thumbnail);
  const filters=document.querySelector('.archive-filters');
  const dialog=document.querySelector('#archive-viewer'), figure=dialog.querySelector('figure'), image=figure.querySelector('img'), caption=figure.querySelector('figcaption');
  let selection=photos, index=0, opener=null, frame=0;
  const count=document.querySelector('[data-archive-count]');
  function showPhoto(next){
    index=(next+selection.length)%selection.length;
    const item=selection[index]; if(!item)return;
    image.alt=item.alt||'贝贝的档案照片';
    image.onerror=()=>{if(item.full&&image.getAttribute('src')!==app.asset(item.thumbnail))image.src=app.asset(item.thumbnail);};
    image.src=app.asset(item.full||item.thumbnail);
    caption.textContent=[item.date||item.year, item.alt].filter(Boolean).join(' · ') || '贝贝的档案照片';
  }
  const dome=window.BeibeiDomeGallery.mount(stage,app,(item,tile)=>{
    opener=tile;dome.stop();showPhoto(selection.indexOf(item));dialog.showModal();
  });
  const years=[...new Set(photos.map(p=>String(p.year||'')).filter(Boolean))].sort().reverse();
  years.forEach(year=>{const btn=document.createElement('button');btn.type='button';btn.dataset.year=year;btn.textContent=year;btn.setAttribute('aria-pressed','false');filters.append(btn);});
  function filter(year=''){
    selection=year?photos.filter(p=>String(p.year)===year):photos;
    count.textContent=String(selection.length).padStart(2,'0');
    filters.querySelectorAll('button[data-year]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.year===year)));
    dome.setItems(selection);stage.dataset.empty=String(!photos.length);
    document.querySelector('.archive-controls-note').textContent=photos.length?'按真实年份筛选':'空片框演示 · 没有加入照片';
  }
  filters.addEventListener('click',e=>{const b=e.target.closest('button[data-year]');if(b)filter(b.dataset.year);});
  stage.querySelectorAll('[data-dome-turn]').forEach(b=>b.addEventListener('click',()=>dome.turn(Number(b.dataset.domeTurn)*15)));
  dialog.querySelectorAll('[data-view-step]').forEach(b=>b.addEventListener('click',()=>showPhoto(index+Number(b.dataset.viewStep))));
  dialog.querySelector('[data-view-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showPhoto(index+(e.key==='ArrowLeft'?-1:1));}});
  dialog.addEventListener('close',()=>{image.removeAttribute('src');opener?.focus({preventScroll:true});});
  function motion(){
    if(app.reduced){dome.stop();dome.setProgress(1);return;}
    const y=stage.getBoundingClientRect().top, h=document.documentElement.clientHeight;
    const progress=Math.max(0,Math.min(1,(h*.95-y)/(h*.68)));
    dome.setProgress(progress*progress*(3-2*progress));
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;motion();});}
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('pageshow',motion);window.addEventListener('beibei:settings',motion);window.addEventListener('beibei:entered',schedule);
  filter();motion();
})();
