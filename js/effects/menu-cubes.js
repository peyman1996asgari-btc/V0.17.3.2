/* FOXPIPO — animated 3D menu (cubes), touch physics, fox effects
   file: js/effects/menu-cubes.js
   - cubes spin; the menu drifts left->right and follows your finger with inertia
   - a quick flick = turbo spin + a fox clip (fox/menu/effect-N.mp4) that peeks over the menu and stops it
   - tapping a cube plays its clip (fox/cubes/<name>.mp4, if the file exists), then opens the page
   Tuning: config/fox.config.js */
const MQ=[['lab','calculator','nav_lab','--pri'],['journal','book','nav_journal','--ok'],...Object.entries(DEVV).map(([v,[i,k,c]])=>[v,i,k,c==='--ok'?'--warn':c==='--warn'?'--bad':c==='--bad'?'--tx':c==='--tx'?'--gold':'--gold'])];
MQ.splice(4,0,['sess','clock3','nav_sess','--bad']);   // v0.17.3.2: Sessions is a real page now (no longer in DEVV) but keeps its cube, same place and colour
/* v0.17.3: the cubes are built by buildMenuCubes(), called from boot AFTER the opening clip (heavy DOM work must not compete with the video) */
function buildMenuCubes(){
  const tk=$('mqTrack');if(!tk||tk.childElementCount)return;
  tk.innerHTML=[0,1].map(d=>MQ.map(([v,i,k,c])=>`<button class="mq-i" data-nav="${v}" style="--c:var(${c})"${d?' aria-hidden="true" tabindex="-1"':''}><span class="mq-c">${[1,2,3,4,5,6].map(n=>`<b class="f${n}">${ic(i)}</b>`).join('')}</span><span data-k="${k}"></span></button>`).join('')).join('');
  tk.querySelectorAll('[data-k]').forEach(e=>e.textContent=t(e.dataset.k));
}

function initMenuEffects(){
  const mq=$('mq'),tk=$('mqTrack'),stage=$('mqStage'),layer=$('foxLayer');
  if(!mq||!tk||!stage||!layer||reducedMotion.matches)return;
  const CF=FP.config.fox,TB=CF.turbo,F=FP.config.app.flags;
  let x=0,vx=0,half=0,drag=false,down=false,sx=0,x0=0,moved=0,lt=0,lx=0,lv=0,last=performance.now(),suppress=false;
  let foxBusy=false,seqT0=0,seqDir=1,fx=null,effects=[],effIdx=Math.floor(Math.random()*4),TL={spin:3e3,decay:4.4e3,brake:4.8e3,hold:6.2e3};
  let cubeFx=null,cubeTimer=0,cubeGo=null;const cubeOk={};

  /* ---- discover clips just by their file names ---- */
  async function discover(){
    if(location.protocol==='file:')return;           // videos need a web server (localhost / HTTPS)
    const E=CF.menuEffects;effects=[];
    for(let n=1;n<=E.maxProbe;n++){
      const url=E.dir+E.file(n);
      if(!(await FoxPlayer.probe(url)))break;
      const o=Object.assign({},E.defaults,E.overrides[n]||{});
      o.timeline=Object.assign({},E.defaults.timeline,(E.overrides[n]||{}).timeline||{});
      effects.push({n,url,cfg:o});FoxPlayer.preload(url);
    }
    const C=CF.cubes;
    for(const id of Object.keys(C.items)){if(C.items[id].inPage)continue;cubeOk[id]=await FoxPlayer.probe(C.dir+C.items[id].file);if(cubeOk[id])FoxPlayer.preload(C.dir+C.items[id].file)}
  }
  discover();

  /* ---- fox effect on the menu ---- */
  function pickEffect(){
    const E=CF.menuEffects;if(!effects.length)return null;
    if(E.order==='random')return effects[Math.floor(Math.random()*effects.length)];
    return effects[(effIdx++)%effects.length];
  }
  function stopEffect(ms){if(fx){fx.stop(ms||250)}fx=null;foxBusy=false;seqT0=-1e9}
  function startEffect(dir,force){
    if(!F.menuEffects||foxBusy)return false;
    const e=pickEffect();if(!e)return false;
    const c=e.cfg,s=stage.getBoundingClientRect();
    const h=FoxPlayer.play({url:e.url,host:layer,widthPx:s.width*c.width,centerX:s.width*c.x,ledge:c.ledge,key:c.key,rate:c.rate,
      onend:()=>{foxBusy=false;fx=null},onfail:()=>{foxBusy=false;fx=null}});
    if(!h)return false;
    fx=h;foxBusy=true;seqT0=performance.now();seqDir=dir;
    const T=c.timeline;TL={spin:T.spin*1e3,decay:T.decay*1e3,brake:T.brake*1e3,hold:T.hold*1e3};
    setTimeout(()=>{if(foxBusy){mq.classList.add('catch');setTimeout(()=>mq.classList.remove('catch'),480)}},Math.max(0,TL.decay));
    return true;
  }

  /* ---- cube clips ---- */
  function cubeGoNow(){clearTimeout(cubeTimer);if(cubeGo){const g=cubeGo;cubeGo=null;if(cubeFx){cubeFx.stop(250)}cubeFx=null;g()}}
  function playCube(btn,id){
    const C=CF.cubes,c=Object.assign({},C.defaults,C.items[id]);
    const s=stage.getBoundingClientRect(),r=btn.getBoundingClientRect();
    const W=s.width*c.width,cx=Math.max(W*.3,Math.min(s.width-W*.3,r.left+r.width/2-s.left));
    const go=()=>show(id==='home'?'calc':id);
    cubeFx=FoxPlayer.play({url:C.dir+c.file,host:layer,widthPx:W,centerX:cx,ledge:c.ledge,key:c.key,rate:c.rate,
      onend:()=>{cubeFx=null},onfail:()=>{cubeFx=null;cubeGoNow()}});
    if(!cubeFx){go();return}
    cubeGo=go;cubeTimer=setTimeout(cubeGoNow,c.goAt*1000);
  }
  FP.hooks.show=v=>{cubeGo=null;clearTimeout(cubeTimer);if(cubeFx){cubeFx.stop(120);cubeFx=null}if(foxBusy)stopEffect(120)};

  /* ---- touch / flick ---- */
  const measure=()=>{half=tk.scrollWidth/2},wrap=()=>{if(half>0)x=((x%half)+half)%half-half};
  mq.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    down=true;drag=false;sx=e.clientX;x0=x;moved=0;lx=e.clientX;lt=performance.now();lv=0;suppress=false;vx=0;
    if(foxBusy)stopEffect(250);                       // touching the menu takes control back; the fox leaves
  });
  mq.addEventListener('pointermove',e=>{
    if(!down)return;const dx=e.clientX-sx;moved=Math.max(moved,Math.abs(dx));
    if(!drag&&moved>TB.dragStart){drag=true;mq.classList.add('drag');try{mq.setPointerCapture(e.pointerId)}catch(_){}}
    if(drag){const n=performance.now(),dt=Math.max(1,n-lt);lv=lv*.35+((e.clientX-lx)/dt*1000)*.65;lx=e.clientX;lt=n;x=x0+dx;wrap();tk.style.transform=`translateX(${x}px)`}
  });
  const end=()=>{
    if(!down)return;down=false;
    if(drag){suppress=true;if(performance.now()-lt>140)lv=0;vx=Math.max(-TB.maxV,Math.min(TB.maxV,lv*TB.gain));setTimeout(()=>suppress=false,60);if(Math.abs(vx)>=TB.flickMin)startEffect(Math.sign(vx))}
    drag=false;mq.classList.remove('drag');
  };
  mq.addEventListener('pointerup',end);mq.addEventListener('pointercancel',end);mq.addEventListener('lostpointercapture',end);
  mq.addEventListener('click',e=>{                     // capture: runs before the page-open handler
    if(suppress||moved>TB.dragStart){e.stopPropagation();e.preventDefault();return}
    const b=e.target.closest('.mq-i');if(!b||!F.cubeClips)return;
    const id=b.dataset.nav;
    if(cubeGo){e.stopPropagation();e.preventDefault();cubeGoNow();return}      // second tap = open now
    if(cubeOk[id]){e.stopPropagation();e.preventDefault();playCube(b,id)}
  },true);

  /* ---- physics ---- */
  function frame(n){
    const dt=Math.min(.05,(n-last)/1000);last=n;
    if(mq.offsetParent!==null&&!document.hidden){
      if(!half)measure();
      if(!down){
        const st=foxBusy?(fx&&fx.started?fx.time()*1000:0):1e9;
        if(st<TL.spin)vx+=(TB.speed*seqDir-vx)*Math.min(1,dt*5);                          // turbo spin
        else if(st<TL.decay)vx+=(1500*seqDir-vx)*Math.min(1,dt*1.6);                      // winding down as the fox gets worried
        else if(st<TL.brake)vx*=Math.exp(-dt*14);                                         // the fox stops the menu
        else if(st<TL.hold)vx*=Math.exp(-dt*20);                                          // held
        else vx+=(TB.drift-vx)*Math.min(1,dt*(Math.abs(vx)>600?1.5:2.2));                 // released: back to the slow drift
        x+=vx*dt;wrap();tk.style.transform=`translateX(${x}px)`;
        mq.style.setProperty('--sp',Math.min(1,Math.abs(vx)/4500).toFixed(3));
        const fast=Math.abs(vx)>1800;if(fast!==mq.classList.contains('spin'))mq.classList.toggle('spin',fast);mq.classList.toggle('rev',vx<0);
      }
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize',()=>{half=0});
  requestAnimationFrame(frame);

  /* ---- drawer button "Test fox": plays an effect without a flick, and says why if it cannot ---- */
  $('foxdemo').addEventListener('click',()=>{
    closeMenu();show('calc');
    setTimeout(()=>{mq.scrollIntoView({block:'center'});setTimeout(async()=>{
      if(location.protocol==='file:'){toast(t('fox_file'),'bad');return}
      if(!effects.length)await discover();
      if(!effects.length||!startEffect(1,true))toast(t('fox_noclip'),'bad');else vx=TB.speed;
    },450)},250);
  });
}

FP.mod('js/effects/menu-cubes.js');
