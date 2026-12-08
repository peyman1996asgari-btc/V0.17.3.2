/* FOXPIPO v0.17.3 — app-opening video (fox turns into the logo)
   file: js/effects/splash.js   (styles: css/splash.css, clip + modes: config/fox.config.js -> splash)
   - The clip is NOT started until it is completely loaded (canplaythrough AND the needed range fully buffered). Until then: black screen + the
     poster (first frame). Then it plays in one smooth go.
   - While the clip is loading / playing, heavy start-up work (particles, menu cubes, ticker network) waits: FP.afterSplash(fn) runs fn when the
     splash is over (immediately when there is no splash). This avoids fighting the video for CPU / GPU / network.
   - Slow network (S.loadTimeoutMs, ~8 s): the app is never stuck. If the short part of the clip is already buffered it plays the short version,
     otherwise it enters the app directly. (In the APK the video is inside the package, so it is normally ready at once.)
   - First launch plays the full clip, later launches the short version. Tap = skip. Web (not app): no splash. */
FP.splashActive=false;FP._afterSplash=[];
FP.afterSplash=function(fn){if(FP.splashActive)FP._afterSplash.push(fn);else fn()};
function fpSplashOver(){if(!FP.splashActive&&!FP._afterSplash.length)return;FP.splashActive=false;const q=FP._afterSplash.splice(0);q.forEach(fn=>{try{fn()}catch(e){console.error(e)}});try{document.dispatchEvent(new Event('fp-splash-done'))}catch(e){}}
function initSplash(){
  const el=$('splash');if(!el)return false;
  if(!document.documentElement.classList.contains('app-mode')){el.remove();return false}   // web: no opening clip
  const S=FP.config.fox.splash;
  let seen=false;try{seen=localStorage.getItem('fp_splash_seen')==='1'}catch(e){}
  let mode=seen?S.later:S.first;
  if(mode==='skip'||reducedMotion.matches){el.remove();return false}
  const v=el.querySelector('video');if(!v){el.remove();return false}
  FP.splashActive=true;
  let over=false,started=false,tLoad=0,tSafe=0;
  const finish=()=>{if(over)return;over=true;clearTimeout(tLoad);clearTimeout(tSafe);el.classList.add('off');setTimeout(()=>el.remove(),S.fadeMs+60);
    const b=$('brand');if(b){b.classList.remove('play');void b.offsetWidth;b.classList.add('play')}
    setTimeout(fpSplashOver,Math.min(250,S.fadeMs))};                       // heavy work starts as the splash fades out
  const abort=()=>{if(over)return;over=true;clearTimeout(tLoad);clearTimeout(tSafe);el.remove();fpSplashOver()};
  // black + first-frame picture until the clip is ready
  const pic=document.createElement('img');pic.className='sp-poster';pic.alt='';pic.src=S.poster;el.insertBefore(pic,v);
  v.muted=true;v.playsInline=true;v.preload='auto';v.poster=S.poster;
  el.addEventListener('click',()=>{try{v.pause()}catch(e){}finish()});
  try{localStorage.setItem('fp_splash_seen','1')}catch(e){}
  const t0=()=>mode==='short'?S.short.from:0;
  const need=()=>mode==='short'?S.short.to+.25:Math.max(0,(v.duration||0)-.25);
  function buffered(from,to){const b=v.buffered;for(let i=0;i<b.length;i++){if(b.start(i)<=from+.1&&b.end(i)>=to)return true}return false}
  let canPlay=false;
  function ready(){return canPlay&&isFinite(v.duration)&&v.duration>0&&buffered(t0(),need())}
  function play(){
    if(started||over)return;started=true;clearTimeout(tLoad);
    const a=t0(),b=mode==='short'?S.short.to:0;
    try{if(a)v.currentTime=a}catch(e){}
    v.addEventListener('timeupdate',()=>{if(b&&v.currentTime>=b){v.pause();finish()}});
    v.addEventListener('ended',finish);
    v.addEventListener('playing',()=>{el.classList.add('live')},{once:true});
    const p=v.play();if(p&&p.catch)p.catch(abort);
    tSafe=setTimeout(finish,(mode==='short'?(b-a):(v.duration||12))*1000+3500);
  }
  function check(){if(!started&&!over&&ready())play()}
  v.addEventListener('canplaythrough',()=>{canPlay=true;check()});
  v.addEventListener('progress',check);v.addEventListener('loadeddata',check);
  v.addEventListener('error',abort);
  // slow network: do not hang. Short clip already buffered -> play the short one; otherwise go straight into the app.
  tLoad=setTimeout(()=>{
    if(started||over)return;
    if(mode==='full'&&S.slowFallback!=='skip'&&isFinite(v.duration)&&buffered(S.short.from,S.short.to+.25)){mode='short';canPlay=true;play()}
    else abort();
  },S.loadTimeoutMs||8000);
  v.src=S.file;v.load();
  return true;
}

FP.mod('js/effects/splash.js');
