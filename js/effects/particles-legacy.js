/* FOXPIPO v0.17.3 — LEGACY particle renderer, kept byte-for-byte as in v0.17.2 for side-by-side comparison.
   Activated only with  ?fx=old  (see js/effects/particles.js). DO NOT EDIT — this is the comparison reference.
   original header follows:
   FOXPIPO v0.17.2 — interactive particle network ("Particles v7")
   file: js/effects/particles.js   styles: css/aurora.css (#fxnet)   switches: config/app.config.js -> flags.particles / flags.aurora
   - Transparent canvas on top of the site background: the site background colour is NOT changed or tinted.
   - Type A: blue / turquoise / emerald ambient particles, some links are thicker.
   - Type B: fox-logo colours (red -> blue); press or touch -> they gather into a fox shape, release -> they disperse.
   - The canvas ignores clicks (pointer-events:none), is paused in hidden tabs, uses fewer nodes on weak devices and with reduced motion. */
function initParticlesLegacy(){
  const F=FP.config.app.flags,root=document.documentElement;
  if(F.aurora){root.classList.add('fx-on')}        // optional aurora glow layer (off by default)
  if(!F.particles)return;
  const canvas=document.createElement('canvas');canvas.id='fxnet';canvas.setAttribute('aria-hidden','true');
  document.body.insertBefore(canvas,document.body.firstChild);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  let W=0,H=0;
  const dpr=Math.min(window.devicePixelRatio||1,1.5);
  const weak=(navigator.hardwareConcurrency||4)<=4||(navigator.deviceMemory||4)<=2;
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CFG={
    A:{count:weak?95:145,link:weak?90:110,linkAlpha:.38,repelR:130,repelF:3.4,
       colors:['#0f1c38','#162847','#1e3a5f','#274b7a','#2f5d96','#3b72b5','#4B8DFF','#2563eb','#0e7490','#0891b2','#22d3ee','#38D9E6','#0f766e','#14b8a6','#20C997','#2dd4bf']},
    B:{count:weak?28:38,link:80,linkAlpha:.58,formSpeed:.032,attract:.04,disperseBoost:.85,
       colors:['#FF4B6A','#FF5A7A','#F43F5E','#E11D48','#FB7185','#C026D3','#A855F7','#3B82F6','#2563EB','#1D4ED8','#60A5FA','#22d3ee','#38D9E6']},
    damp:.932
  };
  if(reduce){CFG.A.count=50;CFG.B.count=18;CFG.B.formSpeed=.018}
  let A=[],B=[],formProgress=0,pulse=0,run=true;
  const mouse={x:-9999,y:-9999,active:false};
  const fox=[[-.20,-.62],[-.28,-.48],[-.22,-.36],[-.12,-.40],[.10,-.58],[.20,-.50],[.18,-.38],[.08,-.42],[-.02,-.38],[.12,-.30],[.22,-.16],[.24,-.02],[.16,.10],[.04,.16],[-.10,.12],[-.20,.02],[-.24,-.12],[-.18,-.26],[-.06,.22],[-.18,.34],[-.32,.32],[-.46,.18],[-.54,.02],[-.50,-.12],[-.36,-.14],[-.22,-.06],[.08,.24],[.20,.36],[.34,.34],[.48,.20],[.56,.04],[.52,-.10],[.38,-.12],[.24,-.04],[0,-.20],[-.08,-.12],[.08,-.10],[0,0],[-.14,-.02],[.14,.02]];
  const rand=(a,b)=>a+Math.random()*(b-a);
  function resize(){W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
  function create(){
    A=[];B=[];
    for(let i=0;i<CFG.A.count;i++)A.push({x:Math.random()*W,y:Math.random()*H,vx:rand(-.5,.5),vy:rand(-.5,.5),r:rand(1,2.4),color:CFG.A.colors[i%CFG.A.colors.length],phase:Math.random()*6.2832,energy:.5+Math.random()*.5,thick:Math.random()>.72});
    for(let i=0;i<CFG.B.count;i++){const t=fox[i%fox.length];B.push({x:Math.random()*W,y:Math.random()*H,vx:rand(-.45,.45),vy:rand(-.45,.45),r:rand(1.9,3.5),color:CFG.B.colors[i%CFG.B.colors.length],tx:t[0],ty:t[1],phase:Math.random()*6.2832,glow:.85+Math.random()*.5,trail:[],thick:Math.random()>.55})}
  }
  function update(now){
    const scale=Math.min(W,H)*.40;pulse=.5+.5*Math.sin(now*.0022);
    formProgress+=((mouse.active?1:0)-formProgress)*(mouse.active?.07:.045);
    for(const p of A){
      if(mouse.active){const dx=p.x-mouse.x,dy=p.y-mouse.y,d=Math.hypot(dx,dy)||1;if(d<CFG.A.repelR){const f=(1-d/CFG.A.repelR)*CFG.A.repelF;p.vx+=dx/d*f;p.vy+=dy/d*f}}
      p.vx+=Math.sin(p.phase+now*.00055)*.01*p.energy;p.vy+=Math.cos(p.phase+now*.00048)*.01*p.energy;
      p.vx*=CFG.damp;p.vy*=CFG.damp;p.x+=p.vx;p.y+=p.vy;
      if(p.x<-50)p.x=W+50;if(p.x>W+50)p.x=-50;if(p.y<-50)p.y=H+50;if(p.y>H+50)p.y=-50;
    }
    for(const p of B){
      p.trail.push({x:p.x,y:p.y});if(p.trail.length>5)p.trail.shift();
      if(formProgress>.05){
        const s=CFG.B.formSpeed*formProgress;p.vx+=(mouse.x+p.tx*scale*.88-p.x)*s;p.vy+=(mouse.y+p.ty*scale*.88-p.y)*s;
        if(mouse.active){const dx=mouse.x-p.x,dy=mouse.y-p.y,d=Math.hypot(dx,dy)||1;p.vx+=dx/d*CFG.B.attract*3.2*formProgress;p.vy+=dy/d*CFG.B.attract*3.2*formProgress}
      }else{
        if(formProgress<.15&&formProgress>.01){const dx=p.x-mouse.x,dy=p.y-mouse.y,d=Math.hypot(dx,dy)||1;p.vx+=dx/d*CFG.B.disperseBoost*.15;p.vy+=dy/d*CFG.B.disperseBoost*.15}
        p.vx+=Math.sin(p.phase+now*.0007)*.015;p.vy+=Math.cos(p.phase*1.2+now*.0006)*.015;
      }
      p.vx*=CFG.damp;p.vy*=CFG.damp;p.x+=p.vx;p.y+=p.vy;
      if(p.x<-60)p.x=W+60;if(p.x>W+60)p.x=-60;if(p.y<-60)p.y=H+60;if(p.y>H+60)p.y=-60;
    }
  }
  function links(list,dist,alphaBase){
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      const a=list[i],b=list[j],dx=a.x-b.x,dy=a.y-b.y;if(dx>dist||dx<-dist||dy>dist||dy<-dist)continue;
      const d=Math.hypot(dx,dy);if(d>=dist)continue;
      const th=a.thick||b.thick;ctx.lineWidth=th?1.85:.95;
      ctx.globalAlpha=Math.min(.75,(1-d/dist)*alphaBase*(th?1.25:1)*(.88+.12*pulse));
      const g=ctx.createLinearGradient(a.x,a.y,b.x,b.y);g.addColorStop(0,a.color);g.addColorStop(1,b.color);
      ctx.strokeStyle=g;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
  }
  function draw(){
    ctx.clearRect(0,0,W,H);
    links(A,CFG.A.link,CFG.A.linkAlpha);links(B,CFG.B.link,CFG.B.linkAlpha*(.7+.3*formProgress));
    for(const p of A){ctx.globalAlpha=.84;ctx.fillStyle=p.color;ctx.shadowBlur=6+3*pulse*p.energy;ctx.shadowColor=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r*(.95+.07*pulse),0,6.2832);ctx.fill()}
    for(const p of B){
      if(p.trail.length>2){ctx.globalAlpha=.14;ctx.strokeStyle=p.color;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(p.trail[0].x,p.trail[0].y);for(let i=1;i<p.trail.length;i++)ctx.lineTo(p.trail[i].x,p.trail[i].y);ctx.stroke()}
      ctx.globalAlpha=.95;ctx.fillStyle=p.color;ctx.shadowBlur=18*p.glow*(1+.35*formProgress+.12*pulse);ctx.shadowColor=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r*(.95+.1*formProgress),0,6.2832);ctx.fill();
      ctx.globalAlpha=.55+.2*formProgress;ctx.fillStyle='#fff';ctx.shadowBlur=0;ctx.beginPath();ctx.arc(p.x,p.y,p.r*.28,0,6.2832);ctx.fill();
    }
    if(formProgress>.25&&mouse.active){
      ctx.globalAlpha=.11*formProgress;ctx.strokeStyle='#FF5A7A';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(mouse.x,mouse.y,38+28*formProgress+7*pulse,0,6.2832);ctx.stroke();
      ctx.globalAlpha=.08*formProgress;ctx.strokeStyle='#38D9E6';ctx.beginPath();ctx.arc(mouse.x,mouse.y,54+24*formProgress+5*pulse,0,6.2832);ctx.stroke();
    }
    ctx.shadowBlur=0;ctx.globalAlpha=1;
  }
  function loop(now){if(!run)return;update(now);draw();requestAnimationFrame(loop)}
  function setPos(e){const x=e.clientX!=null?e.clientX:(e.touches&&e.touches[0]&&e.touches[0].clientX),y=e.clientY!=null?e.clientY:(e.touches&&e.touches[0]&&e.touches[0].clientY);if(x==null)return;mouse.x=x;mouse.y=y;mouse.active=true}
  const clear=()=>{mouse.active=false};
  addEventListener('pointermove',setPos,{passive:true});addEventListener('pointerdown',setPos,{passive:true});
  addEventListener('pointerup',clear);addEventListener('pointercancel',clear);addEventListener('pointerleave',clear);
  addEventListener('touchend',clear);addEventListener('touchcancel',clear);
  let lastW=0;addEventListener('resize',()=>{if(innerWidth!==lastW){lastW=innerWidth;resize();create()}else resize()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)run=false;else if(!run){run=true;requestAnimationFrame(loop)}});
  resize();lastW=innerWidth;create();requestAnimationFrame(loop);
}

FP.mod('js/effects/particles-legacy.js');
