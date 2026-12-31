/* Native DOM port of DomeGallery.jsx: original staggered coordinates,
   tile angular math and damped drag. Scroll unfold adapts its tile rotations. */
(() => {
  'use strict';
  const clamp = (v,min,max) => Math.min(Math.max(v,min),max);
  const wrapAngleSigned = deg => (((deg + 180) % 360) + 360) % 360 - 180;
  function buildItems(segments) {
    return Array.from({length:segments},(_,i)=>-37+i*2).flatMap((x,c)=>
      (c%2===0?[-4,-2,0,2,4]:[-3,-1,1,3,5]).map(y=>({x,y,sizeX:2,sizeY:2})));
  }
  function computeItemBaseRotation(offsetX,offsetY,sizeX,sizeY,segments) {
    const unit=360/segments/2;
    return {rotateY:unit*(offsetX+(sizeX-1)/2),rotateX:unit*(offsetY-(sizeY-1)/2)};
  }
  function mount(root,app,onSelect) {
    const scene=root.querySelector('.dome-scene'), sphere=root.querySelector('.dome-sphere');
    const segments=35, coords=buildItems(segments), limit=7;
    let rx=0,ry=6,progress=0,frame=0,gesture=null,lastDrag=0,pool=[],radius=520;
    const tiles=coords.map((coord,i)=>{
      const tile=document.createElement('div'); tile.className='dome-tile';
      const b=document.createElement('button'); b.className='dome-card'; b.type='button';
      b.addEventListener('click',()=>{ if(performance.now()-lastDrag>220 && b.item) onSelect(b.item,b); });
      tile.append(b); sphere.append(tile);
      return {tile,b,i,...computeItemBaseRotation(coord.x,coord.y,2,2,segments)};
    });
    const TILE_FIT = .86;
    function rotate(){sphere.style.transform=`translateZ(${-radius}px) rotateX(${rx}deg) rotateY(${ry}deg)`;}
    function size(){const {width:w,height:h}=scene.getBoundingClientRect(); radius=Math.round(clamp(Math.min(w*.83,h*1.35),300,1220)); root.style.setProperty('--dome-radius',radius+'px');root.style.setProperty('--dome-size',(radius*6.28/segments*TILE_FIT)+'px');rotate();}
    function setProgress(p){progress=clamp(p,0,1);root.dataset.progress=progress.toFixed(3);root.style.setProperty('--spread-x',String(.4+.6*progress));root.style.setProperty('--spread-y',String(.36+.64*progress));root.style.setProperty('--dome-visibility',String(.58+.42*progress));const turn=root.querySelector('.dome-turn');if(turn)turn.style.transform=`scale(${.72+.28*progress})`;}
    const frontFirst=[...tiles].sort((a,b)=>Math.hypot(a.rotateY+6,a.rotateX*1.5)-Math.hypot(b.rotateY+6,b.rotateX*1.5));
    const ranks=new Map(frontFirst.map((tile,i)=>[tile.i,i]));
    function setItems(data){pool=data;tiles.forEach(({tile,b,i,rotateX,rotateY})=>{
      // Fill from the optical center. Each configured item gets a unique primary slot.
      const rank=ranks.get(i),item=pool.length?pool[rank%pool.length]:null;
      b.item=item;b.disabled=!item;b.tabIndex=item&&rank<Math.min(10,pool.length)?0:-1;
      b.replaceChildren();tile.classList.toggle('is-filled',!!item);
      if(item){const img=new Image();img.alt=item.alt||'贝贝的档案照片';img.loading='lazy';img.decoding='async';img.src=app.asset(item.thumbnail);img.addEventListener('error',()=>{img.remove();tile.classList.remove('is-filled');});b.append(img);}
      else {const n=document.createElement('span');n.className='dome-card-index';n.textContent=String(i+1).padStart(3,'0');b.append(n);}
      tile.style.setProperty('--tile-y',rotateY+'deg');tile.style.setProperty('--tile-x',rotateX+'deg');
      tile.style.setProperty('--tile-tone',String(.24+(i%5)*.07));
    });}
    function stop(){cancelAnimationFrame(frame);frame=0;}
    function inertia(vx,vy){
      let x=clamp(vx,-1.4,1.4)*80,y=clamp(vy,-1.4,1.4)*80,frames=0;
      const d=.48, friction=.94+.055*d, threshold=.015-.01*d;
      function step(){x*=friction;y*=friction;if((Math.abs(x)<threshold&&Math.abs(y)<threshold)||++frames>Math.round(90+270*d)){frame=0;return;}rx=clamp(rx-y/200,-limit,limit);ry=wrapAngleSigned(ry+x/200);rotate();frame=requestAnimationFrame(step);}
      if(!app.reduced){stop();frame=requestAnimationFrame(step);}
    }
    scene.addEventListener('pointerdown',e=>{if(e.button!==0)return;stop();gesture={id:e.pointerId,x:e.clientX,y:e.clientY,rx,ry,px:e.clientX,py:e.clientY,t:e.timeStamp,vx:0,vy:0,moved:false};});
    scene.addEventListener('pointermove',e=>{const g=gesture;if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(!g.moved&&Math.abs(dx)>5&&Math.abs(dx)>Math.abs(dy)*.65){g.moved=true; scene.setPointerCapture(e.pointerId);scene.classList.add('is-dragging');}
      if(!g.moved)return;const dt=Math.max(10,e.timeStamp-g.t);g.vx=(e.clientX-g.px)/dt;g.vy=(e.clientY-g.py)/dt;g.px=e.clientX;g.py=e.clientY;g.t=e.timeStamp;
      rx=clamp(g.rx-dy/20,-limit,limit);ry=wrapAngleSigned(g.ry+dx/20);rotate();});
    const end=e=>{const g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;scene.classList.remove('is-dragging');if(g.moved){lastDrag=performance.now();if(e.type==='pointerup'&&e.timeStamp-g.t<100)inertia(g.vx,g.vy);}};
    ['pointerup','pointercancel','lostpointercapture','pointerleave'].forEach(type=>scene.addEventListener(type,end));
    function turn(delta){stop();if(app.reduced){ry=wrapAngleSigned(ry+delta);rotate();return;}
      const from=ry,t0=performance.now();function glide(now){const p=clamp((now-t0)/420,0,1);ry=from+delta*(1-Math.pow(1-p,3));rotate();frame=p<1?requestAnimationFrame(glide):0;}
      frame=requestAnimationFrame(glide);
    }
    scene.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();turn(e.key==='ArrowLeft'?12:-12);});
    new ResizeObserver(size).observe(scene);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    size();setProgress(0);
    return {setItems,setProgress,turn,stop};
  }
  window.BeibeiDomeGallery={mount};
})();
