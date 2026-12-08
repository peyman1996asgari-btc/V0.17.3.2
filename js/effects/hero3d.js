/* FOXPIPO — 3D first screen: gold ingot stage (CSS 3D, no libraries)
   file: js/effects/hero3d.js   (styles: css/hero3d.css, switch: FP.config.app.flags.hero3d)
   Drag/touch the stage to spin the ingot (it keeps its momentum). The tag shows the live XAU/USD price.
   To change the look: edit css/hero3d.css. To remove it: set the flag to false. */
function initHero3D(){
  const host=$('view-calc');if(!host||$('stage3d'))return;
  const bars=[[-190,34,-120,.0],[-150,56,-90,.4],[-110,40,-140,.9],[-70,72,-100,.2],[70,64,-110,.6],[110,44,-140,1.1],[150,78,-90,.3],[190,50,-120,.8],[0,30,-170,.5]];
  const candles=bars.map(([x,h,z,d],i)=>`<div class="s3-c ${i%3===1?'dn':'up'}" style="--x:${x}px;--h:${h}px;--z:${z}px"><i style="--d:${(2.4+d).toFixed(1)}s;animation-delay:-${d}s"></i></div>`).join('');
  host.insertAdjacentHTML('afterbegin',`<section class="stage3d" id="stage3d" aria-hidden="true">
    <div class="s3-glow"></div>
    <div class="s3-persp"><div class="s3-scene" id="s3Scene">
      <div class="s3-floor"></div>
      ${candles}
      <div class="s3-ingot" id="s3Ingot">
        <div class="f fr"><b>FOXPIPO</b><small>XAU · 999.9</small></div><div class="f bk"><b>FOXPIPO</b><small>XAU · 999.9</small></div>
        <div class="f lf"></div><div class="f rt"></div><div class="f tp"><b>Au</b></div><div class="f bt"></div>
      </div>
    </div></div>
    <div class="s3-tag"><span>XAU/USD</span><b id="s3Px">—</b></div>
  </section>`);
  const st=$('stage3d'),sc=$('s3Scene'),ing=$('s3Ingot'),px=$('s3Px'),still=reducedMotion.matches;
  let ry=-28,vy=still?0:14,drag=false,lx=0,lt=0,last=performance.now(),vis=true,tiltX=-12,tiltY=0,tgtY=0;
  new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(st);
  st.addEventListener('pointerdown',e=>{drag=true;lx=e.clientX;lt=performance.now();vy=0;try{st.setPointerCapture(e.pointerId)}catch(_){}});
  st.addEventListener('pointermove',e=>{
    const r=st.getBoundingClientRect();tgtY=((e.clientX-r.left)/r.width-.5)*14;
    if(!drag)return;const n=performance.now(),dx=e.clientX-lx,dt=Math.max(1,n-lt);ry+=dx*.6;vy=vy*.5+(dx*.6/dt*1000)*.5;lx=e.clientX;lt=n;
  });
  const up=()=>{drag=false;if(Math.abs(vy)<10)vy=still?0:14};
  st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);st.addEventListener('pointerleave',()=>{tgtY=0});
  function frame(n){
    const dt=Math.min(.05,(n-last)/1000);last=n;
    if(vis&&!document.hidden&&$('view-calc').offsetParent!==null){
      if(!drag){ry+=vy*dt;vy+=((still?0:14)-vy)*Math.min(1,dt*1.2)}                 // momentum, then slow idle spin
      tiltY+=(tgtY-tiltY)*Math.min(1,dt*4);
      ing.style.transform=`translateY(-4px) rotateY(${ry}deg)`;
      sc.style.transform=`translateY(6px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const price=()=>{const el=$('lpPrice'),v=el?parseFloat(String(el.textContent).replace(/,/g,'')):NaN,p=isFinite(v)?v:num('px');px.textContent=isFinite(p)&&p>0?f(p,2):'—'};
  price();setInterval(price,1000);
}

FP.mod('js/effects/hero3d.js');
