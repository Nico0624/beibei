(() => {
  'use strict';
  const app=window.BeibeiApp, root=document.querySelector('[data-flex-gallery]');
  if(!app||!root||!window.BeibeiFlexCarousel)return;
  const items=(app.config.ending.gallery||[]).filter(item=>item.src);
  window.BeibeiFlexCarousel.mount(root,app,items);
})();
