/* FOXPIPO v0.17.3 — interactive particle network ("Particles v7", performance patch)
   file: js/effects/particles.js   styles: css/aurora.css (#fxnet)   switches: config/app.config.js -> flags.particles / flags.aurora
   Look is unchanged from v0.17.2 (same shapes, colours, fox shape, pulse). What changed is the COST of drawing it:
   - gradual start: particles are added step by step after launch (no big first-frame spike)
   - type A (ambient) glow = pre-rendered sprite instead of shadowBlur; type B (logo-colour, fox shape) keeps shadowBlur at full quality
   - links: no per-line gradient (line takes the colour of its first particle), lines are batched per colour, and a hard cap
     (maxLines) limits lines per frame so touching the screen can never explode the line count
   - Auto Quality, 4 levels (0 full .. 3 minimum). A strong phone stays on level 0. Only when the frame cost is above a
     threshold for a while it steps DOWN one level; stepping back UP needs a long calm period (cooldown / hysteresis)
   - optional 30 FPS mode (experimental, only through ?dev, see config/app.config.js -> FP.mode)
   - ?fx=old  uses js/effects/particles-legacy.js (the exact v0.17.2 renderer) for side-by-side comparison
   The canvas ignores clicks (pointer-events:none), is paused in hidden tabs, fewer nodes on weak devices / reduced motion. */
function initParticles(){
  const F=FP.config.app.flags,root=document.documentElement;
  if(F.aurora){root.classList.add('fx-on')}        // optional aurora glow layer (off by default)
  if(!F.particles)return;
  if(FP.mode&&FP.mode.old&&typeof initParticlesLegacy==='function'){FP.perf.renderer='legacy';return initParticlesLegacy()}
  const canvas=document.createElement('canvas');canvas.id='fxnet';canvas.setAttribute('aria-hidden','true');
  document.body.insertBefore(canvas,document.body.firstChild);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const MODE=FP.mode||{},fps30=!!MODE.fps30,frameMs=fps30?1000/30:1000/60;
  let W=0,H=0;
  const baseDpr=Math.min(window.devicePixelRatio||1,1.5);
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
  /* quality levels: share of particles, cap of lines per frame, canvas resolution factor, glow mode */
  const LV=[
    {pa:1,   pb:1,   lines:1100,res:1,   bGlow:'blur',trail:true },   // 0 full — same look as v0.17.2
    {pa:.86, pb:.9,  lines:760,res:1,   bGlow:'blur',trail:true },   // 1 a few percent fewer particles / lines
    {pa:.5,  pb:.6,  lines:340,res:.67, bGlow:'sprite',trail:true },   // 2 about half the particles, lower resolution
    {pa:.24, pb:.32, lines:120,res:.5,  bGlow:'sprite',trail:false}   // 3 minimum
  ];
  const AQ={windowMs:1200,minFrames:5,downMs:9,downDt:1.5,upMs:4,upCalm:9000,downCool:2200,graceMs:2500,maxUpCool:60000};
  let level=MODE.q!=null?MODE.q:0,auto=MODE.q==null,upCool=AQ.upCalm,lastChange=performance.now(),calmSince=0;
  const P=FP.perf;P.renderer='v0.17.3';P.level=level;P.fps30=fps30;P.work=0;P.dt=0;P.frames=0;P.lines=0;P.visible=0;P.changes=[];

  let A=[],B=[],formProgress=0,pulse=0,run=true,visA=0,visB=0,targetA=0,targetB=0,rampTimer=0,startedAt=0;
  const mouse={x:-9999,y:-9999,active:false};
  const fox=[[-.20,-.62],[-.28,-.48],[-.22,-.36],[-.12,-.40],[.10,-.58],[.20,-.50],[.18,-.38],[.08,-.42],[-.02,-.38],[.12,-.30],[.22,-.16],[.24,-.02],[.16,.10],[.04,.16],[-.10,.12],[-.20,.02],[-.24,-.12],[-.18,-.26],[-.06,.22],[-.18,.34],[-.32,.32],[-.46,.18],[-.54,.02],[-.50,-.12],[-.36,-.14],[-.22,-.06],[.08,.24],[.20,.36],[.34,.34],[.48,.20],[.56,.04],[.52,-.10],[.38,-.12],[.24,-.04],[0,-.20],[-.08,-.12],[.08,-.10],[0,0],[-.14,-.02],[.14,.02]];
  const rand=(a,b)=>a+Math.random()*(b-a);

  /* ---- pre-rendered glow sprites (one per colour, drawn with drawImage) ---- */
  const SP=64,CORE=14;                       // sprite size, core radius inside the sprite (px)
  const sprites={};
  function sprite(color){
    if(sprites[color])return sprites[color];
    const c=document.createElement('canvas');c.width=c.height=SP;const g=c.getContext('2d');
    g.shadowColor=color;g.shadowBlur=15;g.fillStyle=color;g.beginPath();g.arc(SP/2,SP/2,CORE,0,6.2832);g.fill();   // halo baked once
    g.shadowBlur=0;g.beginPath();g.arc(SP/2,SP/2,CORE,0,6.2832);g.fill();
    return sprites[color]=c;
  }
  const colorIdx={};[...CFG.A.colors,...CFG.B.colors].forEach(c=>{if(!(c in colorIdx))colorIdx[c]=Object.keys(colorIdx).length});

  function applyRes(){
    const d=Math.max(.5,baseDpr*LV[level].res);
    canvas.width=Math.max(1,Math.round(W*d));canvas.height=Math.max(1,Math.round(H*d));ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    P.dpr=+d.toFixed(2);
  }
  function resize(){W=innerWidth;H=innerHeight;applyRes()}
  function create(){
    A=[];B=[];
    for(let i=0;i<CFG.A.count;i++)A.push({x:Math.random()*W,y:Math.random()*H,vx:rand(-.5,.5),vy:rand(-.5,.5),r:rand(1,2.4),color:CFG.A.colors[i%CFG.A.colors.length],ci:0,phase:Math.random()*6.2832,energy:.5+Math.random()*.5,thick:Math.random()>.72,born:0});
    for(let i=0;i<CFG.B.count;i++){const t=fox[i%fox.length];B.push({x:Math.random()*W,y:Math.random()*H,vx:rand(-.45,.45),vy:rand(-.45,.45),r:rand(1.9,3.5),color:CFG.B.colors[i%CFG.B.colors.length],ci:0,tx:t[0],ty:t[1],phase:Math.random()*6.2832,glow:.85+Math.random()*.5,trail:[],thick:Math.random()>.55,born:0})}
    A.forEach(p=>{p.ci=colorIdx[p.color];sprite(p.color)});B.forEach(p=>{p.ci=colorIdx[p.color];sprite(p.color)});
  }
  function setTargets(){targetA=Math.round(A.length*LV[level].pa);targetB=Math.round(B.length*LV[level].pb);if(visA>targetA)visA=targetA;if(visB>targetB)visB=targetB}
  /* gradual start / gradual step: add a few particles every ~110 ms until the target of the current level is reached */
  function ramp(){
    clearTimeout(rampTimer);
    const stepA=Math.max(2,Math.ceil(A.length/22)),stepB=Math.max(1,Math.ceil(B.length/22));
    (function tick(){
      const now=performance.now();
      if(visA<targetA){const n=Math.min(targetA,visA+stepA);for(let i=visA;i<n;i++)A[i].born=now;visA=n}
      if(visB<targetB){const n=Math.min(targetB,visB+stepB);for(let i=visB;i<n;i++)B[i].born=now;visB=n}
      if(visA<targetA||visB<targetB)rampTimer=setTimeout(tick,110);
    })();
  }

  /* ---- Auto Quality ---- */
  const win={w:0,d:0,n:0,t0:0};
  function setLevel(n,why){
    n=Math.max(0,Math.min(3,n));if(n===level)return;const prev=level;level=n;P.level=level;
    P.changes.push({t:Math.round(performance.now()),from:prev,to:level,why:why,work:+P.work.toFixed(2),dt:+P.dt.toFixed(1)});if(P.changes.length>30)P.changes.shift();
    if(level>prev){upCool=Math.min(AQ.maxUpCool,upCool*1.6)}                       // went down: wait longer before the next step up
    lastChange=performance.now();calmSince=0;win.w=win.d=win.n=win.t0=0;
    root.classList.toggle('q-low',level>=2);root.dataset.q=level;
    applyRes();setTargets();ramp();
    if(MODE.dev)console.info('[FOXPIPO particles] quality',prev,'->',level,why,'work(ms)',P.work.toFixed(2),'dt(ms)',P.dt.toFixed(1));
  }
  function judge(now,work,dt){
    P.work=P.work?P.work*.9+work*.1:work;P.dt=P.dt?P.dt*.9+dt*.1:dt;P.frames++;
    if(!auto||now-startedAt<AQ.graceMs+2800||now-lastChange<AQ.downCool)return;     // ignore the start-up ramp and the moment right after a change
    win.w+=work;win.d+=dt;win.n++;if(!win.t0)win.t0=now;
    if(now-win.t0<AQ.windowMs||win.n<AQ.minFrames)return;                // judge about once per 1.2 s (time based, so a very slow device is judged as fast as a quick one)
    const aw=win.w/win.n,ad=win.d/win.n;win.w=win.d=win.n=win.t0=0;
    const slowWork=aw>AQ.downMs*(fps30?1.6:1),slowDt=ad>frameMs*AQ.downDt;
    if((slowWork||slowDt)&&level<3){setLevel(level+1,slowWork?'work '+aw.toFixed(1)+'ms':'frame '+ad.toFixed(1)+'ms');return}
    const calm=aw<AQ.upMs*(fps30?1.6:1)&&ad<frameMs*1.25;
    if(calm){if(!calmSince)calmSince=now;if(level>0&&now-calmSince>=upCool&&now-lastChange>=upCool)setLevel(level-1,'calm '+aw.toFixed(1)+'ms')}else calmSince=0;
  }

  /* ---- simulation (time-based so 30 FPS / 120 Hz move at the same speed; at 60 FPS k = 1 = identical to v0.17.2) ---- */
  function update(now,k){
    const scale=Math.min(W,H)*.40,dk=Math.pow(CFG.damp,k);pulse=.5+.5*Math.sin(now*.0022);
    formProgress+=((mouse.active?1:0)-formProgress)*(1-Math.pow(1-(mouse.active?.07:.045),k));
    for(let i=0;i<visA;i++){const p=A[i];
      if(mouse.active){const dx=p.x-mouse.x,dy=p.y-mouse.y,d=Math.hypot(dx,dy)||1;if(d<CFG.A.repelR){const f=(1-d/CFG.A.repelR)*CFG.A.repelF*k;p.vx+=dx/d*f;p.vy+=dy/d*f}}
      p.vx+=Math.sin(p.phase+now*.00055)*.01*p.energy*k;p.vy+=Math.cos(p.phase+now*.00048)*.01*p.energy*k;
      p.vx*=dk;p.vy*=dk;p.x+=p.vx*k;p.y+=p.vy*k;
      if(p.x<-50)p.x=W+50;if(p.x>W+50)p.x=-50;if(p.y<-50)p.y=H+50;if(p.y>H+50)p.y=-50;
    }
    const trail=LV[level].trail;
    for(let i=0;i<visB;i++){const p=B[i];
      if(trail){p.trail.push({x:p.x,y:p.y});if(p.trail.length>5)p.trail.shift()}else if(p.trail.length)p.trail.length=0;
      if(formProgress>.05){
        const s=CFG.B.formSpeed*formProgress*k;p.vx+=(mouse.x+p.tx*scale*.88-p.x)*s;p.vy+=(mouse.y+p.ty*scale*.88-p.y)*s;
        if(mouse.active){const dx=mouse.x-p.x,dy=mouse.y-p.y,d=Math.hypot(dx,dy)||1;p.vx+=dx/d*CFG.B.attract*3.2*formProgress*k;p.vy+=dy/d*CFG.B.attract*3.2*formProgress*k}
      }else{
        if(formProgress<.15&&formProgress>.01){const dx=p.x-mouse.x,dy=p.y-mouse.y,d=Math.hypot(dx,dy)||1;p.vx+=dx/d*CFG.B.disperseBoost*.15*k;p.vy+=dy/d*CFG.B.disperseBoost*.15*k}
        p.vx+=Math.sin(p.phase+now*.0007)*.015*k;p.vy+=Math.cos(p.phase*1.2+now*.0006)*.015*k;
      }
      p.vx*=dk;p.vy*=dk;p.x+=p.vx*k;p.y+=p.vy*k;
      if(p.x<-60)p.x=W+60;if(p.x>W+60)p.x=-60;if(p.y<-60)p.y=H+60;if(p.y>H+60)p.y=-60;
    }
  }

  /* ---- links: batched per (colour, alpha step, thickness); cap per frame; rotating start so the cap is fair ---- */
  const buckets=new Map();let frameNo=0;
  function collectLinks(list,n,dist,alphaBase,cap,used){
    if(n<2)return used;
    const off=frameNo%n;
    for(let ii=0;ii<n;ii++){
      const i=(ii+off)%n,a=list[i];
      for(let j=i+1;j<n;j++){                                           // each pair once; the start index i rotates every frame so the cap is fair
        if(used>=cap)return used;
        const b=list[j],dx=a.x-b.x,dy=a.y-b.y;if(dx>dist||dx<-dist||dy>dist||dy<-dist)continue;
        const d=Math.hypot(dx,dy);if(d>=dist)continue;
        const th=a.thick||b.thick,al=Math.min(.75,(1-d/dist)*alphaBase*(th?1.25:1)*(.88+.12*pulse));
        const step=Math.min(5,Math.max(0,Math.round(al/.15)));          // alpha quantised to 6 steps => few state changes
        const key=a.ci*16+step*2+(th?1:0);
        let bk=buckets.get(key);if(!bk){bk={color:a.color,alpha:step*.15||.05,w:th?1.85:.95,s:[]};buckets.set(key,bk)}
        bk.s.push(a.x,a.y,b.x,b.y);used++;
      }
    }
    return used;
  }
  function flushLinks(){
    for(const bk of buckets.values()){
      if(bk.s.length){ctx.globalAlpha=bk.alpha;ctx.lineWidth=bk.w;ctx.strokeStyle=bk.color;ctx.beginPath();const s=bk.s;for(let i=0;i<s.length;i+=4){ctx.moveTo(s[i],s[i+1]);ctx.lineTo(s[i+2],s[i+3])}ctx.stroke();bk.s.length=0}
    }
  }
  function drawLinks(){
    const L=LV[level];let used=0;
    used=collectLinks(A,visA,CFG.A.link,CFG.A.linkAlpha,L.lines,used);
    used=collectLinks(B,visB,CFG.B.link,CFG.B.linkAlpha*(.7+.3*formProgress),L.lines,used);
    P.lines=used;flushLinks();
  }

  function draw(now){
    ctx.clearRect(0,0,W,H);
    drawLinks();
    const bSprite=LV[level].bGlow==='sprite';
    for(let i=0;i<visA;i++){const p=A[i],fade=Math.min(1,(now-p.born)/500);
      const r=p.r*(.95+.07*pulse),sz=(SP/CORE)*r;                    // sprite: halo grows/shrinks with the pulse like shadowBlur 6..9 did
      ctx.globalAlpha=.84*fade;ctx.drawImage(sprite(p.color),p.x-sz/2,p.y-sz/2,sz,sz);
    }
    for(let i=0;i<visB;i++){const p=B[i],fade=Math.min(1,(now-p.born)/500);
      if(p.trail.length>2){ctx.globalAlpha=.14*fade;ctx.strokeStyle=p.color;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(p.trail[0].x,p.trail[0].y);for(let t=1;t<p.trail.length;t++)ctx.lineTo(p.trail[t].x,p.trail[t].y);ctx.stroke()}
      const r=p.r*(.95+.1*formProgress);
      if(bSprite){const gs=(1+.35*formProgress+.12*pulse)*p.glow,sz=(SP/CORE)*r*(1+.55*gs);ctx.globalAlpha=.95*fade;ctx.drawImage(sprite(p.color),p.x-sz/2,p.y-sz/2,sz,sz)}
      else{ctx.globalAlpha=.95*fade;ctx.fillStyle=p.color;ctx.shadowBlur=18*p.glow*(1+.35*formProgress+.12*pulse);ctx.shadowColor=p.color;ctx.beginPath();ctx.arc(p.x,p.y,r,0,6.2832);ctx.fill()}
      ctx.globalAlpha=(.55+.2*formProgress)*fade;ctx.fillStyle='#fff';ctx.shadowBlur=0;ctx.beginPath();ctx.arc(p.x,p.y,p.r*.28,0,6.2832);ctx.fill();
    }
    if(formProgress>.25&&mouse.active){
      ctx.globalAlpha=.11*formProgress;ctx.strokeStyle='#FF5A7A';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(mouse.x,mouse.y,38+28*formProgress+7*pulse,0,6.2832);ctx.stroke();
      ctx.globalAlpha=.08*formProgress;ctx.strokeStyle='#38D9E6';ctx.beginPath();ctx.arc(mouse.x,mouse.y,54+24*formProgress+5*pulse,0,6.2832);ctx.stroke();
    }
    ctx.shadowBlur=0;ctx.globalAlpha=1;
  }

  let lastT=0,lastDraw=0;
  function loop(now){
    if(!run)return;
    requestAnimationFrame(loop);
    if(fps30&&now-lastDraw<frameMs-3)return;                       // experimental 30 FPS: skip every other frame
    const dt=lastT?now-lastT:16.7;lastT=now;lastDraw=now;
    const k=Math.max(.4,Math.min(3,dt/16.667)),t0=performance.now();
    frameNo++;update(now,k);draw(now);
    const work=performance.now()-t0;P.visible=visA+visB;
    judge(now,work,Math.min(dt,120));
  }
  function setPos(e){const x=e.clientX!=null?e.clientX:(e.touches&&e.touches[0]&&e.touches[0].clientX),y=e.clientY!=null?e.clientY:(e.touches&&e.touches[0]&&e.touches[0].clientY);if(x==null)return;mouse.x=x;mouse.y=y;mouse.active=true}
  const clear=()=>{mouse.active=false};
  addEventListener('pointermove',setPos,{passive:true});addEventListener('pointerdown',setPos,{passive:true});
  addEventListener('pointerup',clear);addEventListener('pointercancel',clear);addEventListener('pointerleave',clear);
  addEventListener('touchend',clear);addEventListener('touchcancel',clear);
  let lastW=0;addEventListener('resize',()=>{if(innerWidth!==lastW){lastW=innerWidth;resize();create();setTargets();visA=visB=0;ramp()}else resize()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)run=false;else if(!run){run=true;lastT=0;win.w=win.d=win.n=win.t0=0;lastChange=performance.now();requestAnimationFrame(loop)}});
  /* dev only: tiny readout (level / ms) so a phone test can be judged by eye */
  if(MODE.dev){const o=document.createElement('div');o.id='fxperf';o.setAttribute('aria-hidden','true');document.body.appendChild(o);
    setInterval(()=>{o.textContent='Q'+level+(auto?'a':'f')+' · '+P.work.toFixed(1)+'ms · '+Math.round(1000/Math.max(1,P.dt))+'fps · '+P.visible+'p · '+P.lines+'l'+(fps30?' · 30fps':'')},500)}
  root.classList.toggle('q-low',level>=2);root.dataset.q=level;
  resize();lastW=innerWidth;create();setTargets();visA=visB=0;startedAt=performance.now();ramp();requestAnimationFrame(loop);
  P.setLevel=n=>{auto=false;setLevel(n,'manual')};P.setAuto=v=>{auto=!!v};
}

FP.mod('js/effects/particles.js');
