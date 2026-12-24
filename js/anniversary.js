(() => {
  'use strict';
  const app=window.BeibeiApp, root=document.querySelector('[data-flex-gallery]');
  if(!app||!root||!window.BeibeiFlexCarousel)return;
  const items=(app.config.ending.gallery||[]).filter(item=>item.src);
  root.querySelector('[data-flex-note]').textContent=items.length?'拖动或点箭头浏览':'空片框演示 · 等待选片';
  window.BeibeiFlexCarousel.mount(root,app,items);
})();
