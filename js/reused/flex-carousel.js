/* FlexCarousel native port: original looping distance/critical spring, and unmodified
   card and liquid-lens shader passes. WebGL2 directly replaces OGL's wrappers. */
(() => {
  'use strict';
  const wrap=(value,size)=>((((value+size/2)%size)+size)%size)-size/2;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function mount(root, app, data) {
    const surface=root.querySelector('.flex-surface'), canvas=root.querySelector('canvas'), status=root.querySelector('[data-flex-position]');
    const demo=!data.length;
    const items=demo?Array.from({length:5},(_,i)=>({title:'片框 '+String(i+1).padStart(2,'0')})):data;
    const n=items.length;
    root.dataset.empty=String(demo);
    const shades=['#866d5d','#68564d','#9a8067','#6d564c','#827468'];
    let pos=0,goal=0,vel=0,tween=0,last=0,visible=false,gpu=null,unavailable=false,gesture=null,width=0,height=0,centered=-1,layout=null;
    let energy=0, lastPos=0, strength=0, autoOn=true, hovering=false;
    const play=root.querySelector('[data-flex-play]');
    function canAuto(){return n>1&&visible&&!document.hidden&&!app.reduced&&autoOn&&!hovering&&!gesture&&!root.contains(document.activeElement);}
    function syncPlay(){
      if(!play)return;play.hidden=app.reduced||n<2;
      play.textContent=autoOn?'暂停':'播放';play.setAttribute('aria-label',autoOn?'暂停自动滚动':'播放自动滚动');
    }
    play?.addEventListener('click',()=>{autoOn=!autoOn;syncPlay();start();});
    root.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!hovering){hovering=true;}},{passive:true});
    root.addEventListener('pointerleave',()=>{hovering=false;start();});
    root.addEventListener('focusin',start);root.addEventListener('focusout',()=>queueMicrotask(start));
    const fallback=root.querySelector('.flex-static');
    function updateLabel(i){ if(i===centered)return;centered=i;status.textContent=String(i+1).padStart(2,'0')+' / '+String(n).padStart(2,'0');root.querySelector('[data-flex-caption]').textContent=items[i].title||'';fallback.style.setProperty('--frame-shade',shades[i%shades.length]);fallback.textContent=items[i].title||'纪念照片';if(items[i].src){const img=new Image();img.alt=items[i].alt||'';img.src=app.asset(items[i].src);img.addEventListener('load',()=>{if(centered===i)fallback.replaceChildren(img);});}}
    const nearest=(m,at)=>m.centers.reduce((best,c,i)=>Math.abs(wrap(c-at,m.loop))<Math.abs(wrap(m.centers[best]-at,m.loop))?i:best,0);
    const snapPoint=(m,at)=>at+wrap(m.centers[nearest(m,at)]-at,m.loop);
    function step(delta){if(!layout)return;const i=nearest(layout,goal),j=(i+delta+n)%n;
      goal=snapPoint(layout,goal)+(n>1?delta*(layout.widths[i]/2+layout.gap+layout.widths[j]/2):0);
      if(app.reduced||!gpu){pos=goal;vel=0;updateLabel(j);}start();}
    function start(){if(!tween&&visible&&!document.hidden){last=performance.now();tween=requestAnimationFrame(frame);}}
    function resize(){
      width=Math.max(1,surface.clientWidth); height=Math.max(1,surface.clientHeight);
      const i=layout?nearest(layout,goal):0, h=Math.min(height*.65,width*.67), gap=14;
      const widths=items.map((_,j)=>h*[.76,.96,.82,1.02,.84][j%5]);let loop=0;const centers=widths.map(w=>{const c=loop+w/2;loop+=w+gap;return c;});
      layout={h,widths,centers,gap,loop};pos=goal=lastPos=centers[i];vel=0;
      if(gpu)try{gpu.resize(width,height);}catch(e){lose(e);}
      updateLabel(i);start();
    }
    function lose(error){gpu?.dispose();gpu=null;unavailable=true;root.dataset.renderer='static';if(error)console.warn('周年画廊降级：',error.message);}
    function frame(now){
      tween=0;if(!visible||!layout||document.hidden)return;
      if(!gpu&&!unavailable&&!app.reduced){try{gpu=renderEngine(canvas,items,app,()=>{start();});gpu.resize(width,height);root.dataset.renderer='webgl';}catch(e){lose(e);}}
      if(!gpu||app.reduced){root.dataset.renderer='static';pos=goal;vel=0;updateLabel(nearest(layout,goal));return;}
      root.dataset.renderer='webgl';
      const dt=clamp((now-last)/1000,.001,.05);last=now;
      /* Continuous flow: advance the target at a steady pitch per second so the lens strip keeps gliding;
         any pause, hover, focus or drag settles onto the nearest card. */
      const auto=canAuto();
      if(!gesture?.moved){
        if(auto){goal+=layout.loop/n*.36*dt;}
        else{const settled=snapPoint(layout,goal);if(Math.abs(settled-goal)>.01)goal=settled;}
      }
      if(!gesture?.moved){const k=55,c=2*Math.sqrt(k),steps=Math.ceil(dt/(1/240)),h=dt/steps;for(let i=0;i<steps;i++){vel+=(k*(goal-pos)-c*vel)*h;pos+=vel*h;}}
      if(Math.abs(goal-pos)<.05&&Math.abs(vel)<.5&&!auto){pos=goal;vel=0;}
      if(Math.abs(pos)>layout.loop*8){const shift=Math.round(pos/layout.loop)*layout.loop;pos-=shift;goal-=shift;lastPos-=shift;if(gesture)gesture.pos-=shift;}
      const travel=Math.abs(pos-lastPos)/dt;lastPos=pos;
      const next=Math.min(travel/2600,1);energy+=(next-energy)*(1-Math.exp(-dt/(next>energy?.07:.35)));
      strength=Math.min(1,strength+dt*1.65);updateLabel(nearest(layout,pos));
      try{gpu.draw(layout,pos,energy,strength);}catch(e){lose(e);return;}
      if(auto||vel||Math.abs(pos-goal)>.05||strength<1||energy>.004||gesture?.moved)tween=requestAnimationFrame(frame);
    }
    surface.addEventListener('pointerdown',e=>{if(e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,pos,moved:false,prev:e.clientX,time:e.timeStamp,speed:0};});
    surface.addEventListener('pointermove',e=>{const g=gesture;if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.x;
      if(!g.moved&&Math.abs(dx)>6&&Math.abs(dx)>Math.abs(e.clientY-g.y)){g.moved=true;surface.setPointerCapture(e.pointerId);surface.classList.add('is-dragging');}
      if(!g.moved||!gpu||app.reduced)return;g.speed=(e.clientX-g.prev)/Math.max(8,e.timeStamp-g.time);g.prev=e.clientX;g.time=e.timeStamp;pos=goal=g.pos-dx;vel=0;start();});
    const end=e=>{const g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;surface.classList.remove('is-dragging');if(g.moved){if(gpu&&!app.reduced){const release=e.type==='pointerup'&&e.timeStamp-g.time<95?clamp(g.speed*135,-260,260):0;goal=snapPoint(layout,pos-release);start();}else if(e.type==='pointerup')step(e.clientX<g.x?1:-1);}};
    ['pointerup','pointercancel','lostpointercapture','pointerleave'].forEach(t=>surface.addEventListener(t,end));
    root.querySelectorAll('[data-flex-step]').forEach(b=>b.addEventListener('click',()=>step(Number(b.dataset.flexStep))));
    root.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();step(e.key==='ArrowLeft'?-1:1);});
    new ResizeObserver(resize).observe(surface);
    function checkVisibility(){const r=surface.getBoundingClientRect();visible=r.bottom>-70&&r.top<innerHeight+70;if(visible)start();else if(tween){cancelAnimationFrame(tween);tween=0;}}
    window.addEventListener('scroll',checkVisibility,{passive:true});
    window.addEventListener('resize',checkVisibility,{passive:true});
    window.addEventListener('beibei:entered',checkVisibility);
    new IntersectionObserver(checkVisibility,{rootMargin:'70px'}).observe(surface);
    window.addEventListener('beibei:settings',()=>{if(app.reduced){gpu?.dispose();gpu=null;strength=0;root.dataset.renderer='static';}resize();syncPlay();start();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(tween);tween=0;}else start();});
    root.addEventListener('click',e=>{if(e.target.closest('[data-flex-step]'))start();});
    surface.addEventListener('pointerdown',()=>start());
    for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(name,()=>start());
    syncPlay();
    root._flexState=()=>({pos,goal,vel,auto:canAuto(),autoOn});
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();gpu=null;root.dataset.renderer='static';unavailable=true;});
    canvas.addEventListener('webglcontextrestored',()=>{unavailable=false;start();});
    resize();checkVisibility();
  }
  function renderEngine(canvas,items,app,wake){
    const s=window.BeibeiFlexShaders,gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false});
    if(!s||!gl)throw Error('需要 WebGL2');
    let alive=true,dpr=1,w=1,h=1;
    const textures=[], programs=[], buffers=[], layouts=[];
    function program(v,f,verts){
      const p=gl.createProgram();programs.push(p);
      for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error(msg);}gl.attachShader(p,sh);gl.deleteShader(sh);}
      gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      const a=gl.createVertexArray();layouts.push(a);gl.bindVertexArray(a);const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
      const loc=gl.getAttribLocation(p,'position');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      const uniforms={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const u=gl.getActiveUniform(p,i);uniforms[u.name]=gl.getUniformLocation(p,u.name);}return {p,a,uniforms};
    }
    function use(p){gl.useProgram(p.p);gl.bindVertexArray(p.a);}
    function vec(p,key,...v){const loc=p.uniforms[key];if(loc==null)return;if(v.length===1)gl.uniform1f(loc,v[0]);else gl['uniform'+v.length+'fv'](loc,v);}
    function texture(){const t=gl.createTexture();textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
    function bind(p,key,t){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.uniforms[key],0);}
    const card=program(s.cardVertex,s.cardFragment,[-.5,-.5,.5,-.5,-.5,.5,.5,.5]),lens=program(s.lensVertex,s.lensFragment,[-1,-1,3,-1,-1,3]);
    const target=texture(),fb=gl.createFramebuffer();
    function upload(t,img){gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);}
    const tones=[['#8b715e','#47352d'],['#a38971','#55473e'],['#756359','#302620'],['#ad9275','#5a4033'],['#8e806f','#44382e']];
    const slots=items.map((item,i)=>{
      const t=texture(),c=document.createElement('canvas');c.width=300;c.height=400;const ctx=c.getContext('2d');
      const [a,b]=tones[i%tones.length];const g=ctx.createLinearGradient(0,0,300,400);g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.fillRect(0,0,300,400);
      ctx.strokeStyle='#eae5dc79';ctx.strokeRect(22,22,256,356);ctx.strokeRect(45,48,210,248);ctx.fillStyle='#eae5dc';ctx.font='72px Georgia';ctx.textAlign='center';ctx.fillText(String(i+1).padStart(2,'0'),150,197);ctx.font='12px sans-serif';ctx.fillText('照片待加入',150,339);upload(t,c);
      const slot={t,w:300,h:400};if(item.src){const im=new Image();im.decoding='async';im.onload=()=>{if(!alive)return;upload(t,im);slot.w=im.naturalWidth;slot.h=im.naturalHeight;wake();};im.src=app.asset(item.src);}return slot;
    });
    function resize(width,height){w=width;h=height;dpr=Math.min(devicePixelRatio||1,app.quality==='high'?2:1.35,Math.sqrt(2100000/(w*h)));
      canvas.width=Math.max(2,Math.round(w*dpr));canvas.height=Math.max(2,Math.round(h*dpr));gl.bindTexture(gl.TEXTURE_2D,target);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('画廊缓冲不完整');gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
    function draw(m,at,energy,strength){
      gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);use(card);
      vec(card,'uResolution',w,h);vec(card,'uDpr',dpr);vec(card,'uRadius',3);vec(card,'uReady',1);vec(card,'uAlpha',1);vec(card,'uPlaceholder',.4,.31,.25);
      const scale=1-.12*energy,draws=[];
      for(let i=0;i<slots.length;i++){const rel=wrap(m.centers[i]-at,m.loop);for(let k=-2;k<=2;k++){if(slots.length===1&&k!==0)continue;const x=rel+k*m.loop;if(Math.abs(x)<w/2+m.widths[i])draws.push({i,x});}}
      draws.sort((a,b)=>Math.abs(b.x)-Math.abs(a.x));
      draws.forEach(({i,x})=>{const slot=slots[i];bind(card,'tMap',slot.t);vec(card,'uRect',w/2+x,h/2,m.widths[i]*scale+2,m.h*scale+2);vec(card,'uSize',m.widths[i]*scale,m.h*scale);vec(card,'uImage',slot.w,slot.h);vec(card,'uShift',clamp(x/(w*.75),-1,1));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);});
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.BLEND);use(lens);bind(lens,'tScene',target);gl.generateMipmap(gl.TEXTURE_2D);const halfW=.39*w,halfH=.59*w,reach=.32*(halfW+halfH)*.5;
      vec(lens,'uResolution',w,h);vec(lens,'uDpr',dpr);vec(lens,'uCenter',w/2,h/2);vec(lens,'uHalf',halfW,halfH);vec(lens,'uAngle',62*Math.PI/180);vec(lens,'uExponent',2);vec(lens,'uInner',reach);vec(lens,'uOuter',reach*1.6);vec(lens,'uFlow',.32*(halfW+halfH)*.45);vec(lens,'uCurl',0);vec(lens,'uDispersion',.027);vec(lens,'uStrength',strength);vec(lens,'uSceneAlpha',1);gl.drawArrays(gl.TRIANGLES,0,3);
    }
    return { resize,draw,dispose(){alive=false;textures.forEach(t=>gl.deleteTexture(t));programs.forEach(p=>gl.deleteProgram(p));buffers.forEach(b=>gl.deleteBuffer(b));layouts.forEach(a=>gl.deleteVertexArray(a));gl.deleteFramebuffer(fb);} };
  }
  window.BeibeiFlexCarousel={mount};
})();
