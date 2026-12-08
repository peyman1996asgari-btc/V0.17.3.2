/* FOXPIPO v0.17.3 — home banners
   file: js/ui/hero-banner.js   styles: css/hero.css   content: content/banners/ -> content/content.js (tools/build-content.py)
   - Banners come from the files in content/banners (NN-name.<image> + NN-name.txt). Nothing in code has to change to add one.
     If there are none, the 3 built-in banners below are used.
   - The banner "name" (text after NN- up to the first _) decides the DEFAULT button: session -> «ورود به سشن», lab, journal, ... (config/app.config.js -> features)
   - No previous / next buttons: move with scroll or swipe (touch), mouse wheel / trackpad, or arrow keys. At the first / last banner the wheel scrolls the page again.
   - Glass look (translucent panel, light edge) without backdrop-filter, so it costs nothing while particles run. */
const BANNERS={      // built-in fallback (used only when content/banners is empty)
  fa:[
    {kicker:'مدیریت ریسک',title:'اول سرمایه‌ات را حفظ کن؛ بعد به سود فکر کن.',text:'پیش از ورود به هر معامله، حجم، حد ضرر و میزان ریسک خود را دقیق محاسبه کن.',cta:'شروع محاسبه ریسک',action:'calculator',image:HERO_ART.discipline,position:'50% 12%'},
    {kicker:'آموزش و نظم معاملاتی',title:'معامله‌گری حرفه‌ای، با تصمیم‌های حساب‌شده آغاز می‌شود.',text:'با محاسبهٔ دقیق حجم ورود، حد ضرر و نسبت ریسک به بازده، آگاهانه‌تر معامله کن.',cta:'ابزارهای معاملاتی',action:'calculator',image:HERO_ART.analytics,position:'50% 12%'},
    {kicker:'رشد و پیشرفت',title:'هر معامله یک تجربه؛ هر تجربه یک قدم به جلو.',text:'عملکردت را ثبت کن، اشتباهاتت را بشناس و با ژورنال معاملاتی منظم پیشرفت کن.',cta:'مشاهده ژورنال معاملات',action:'journal',image:HERO_ART.growth,position:'50% 12%'}
  ],
  en:[
    {kicker:'RISK MANAGEMENT',title:'Protect your capital before you think about profit.',text:'Before every trade, calculate your position size, stop loss, and risk.',cta:'Calculate risk',action:'calculator',image:HERO_ART.discipline,position:'50% 12%'},
    {kicker:'EDUCATION & DISCIPLINE',title:'Professional trading starts with measured decisions.',text:'Use position size, stop distance, and risk-to-reward to make a more informed plan.',cta:'Trading tools',action:'calculator',image:HERO_ART.analytics,position:'50% 12%'},
    {kicker:'GROWTH & PROGRESS',title:'Every trade is experience. Every lesson moves you forward.',text:'Track your performance, review mistakes, and learn from a consistent trading journal.',cta:'Open trade journal',action:'journal',image:HERO_ART.growth,position:'50% 12%'}
  ]
};
BANNERS.ar=BANNERS.en.map((b,i)=>Object.assign({},b,AR_BANNERS[i]||{}));   // Arabic texts of the built-in banners live in js/i18n/lang.ar.js

/* the list for the current language: content files first, built-ins as fallback */
function bannerList(){
  const C=FP.content&&FP.content.banners;
  if(C&&C.length){
    const FE=FP.config.app.features||{};
    return C.map(b=>{
      const tx=b[lang]||b.fa||b.en||{},fb=b.fa||b.en||{},ft=FE[b.feature]||null;
      return{kicker:tx.kicker||fb.kicker||'',title:tx.title||fb.title||'',text:tx.text||fb.text||'',
        cta:tx.button||fb.button||(ft&&(ft.cta[lang]||ft.cta.fa))||'',
        feature:b.feature,link:b.link||'',image:b.image,position:b.position||'50% 20%'};
    });
  }
  return BANNERS[lang].map(b=>Object.assign({feature:b.action==='journal'?'journal':'lab',link:''},b));
}
let BN=[];
const bannerSrc=i=>(BN[i]||{}).image;
try{localStorage.removeItem('bitpey_banners')}catch(e){}
let bannerIndex=0,manualBannerPause=false,hoverBannerPause=false,autoBannerTimer=null,wheelLock=0,scrollRaf=0,ignoreClickUntil=0;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const bannerSmooth=()=>reducedMotion.matches?'auto':'smooth';
function bannerIsPaused(){return manualBannerPause||hoverBannerPause||document.hidden||reducedMotion.matches||BN.length<2}
function updateBannerHint(){
  $('heroHint').textContent=BN.length<2?'':manualBannerPause?(pick3('چرخش متوقف است؛ دوباره لمس کنید','Paused; tap again to resume',AR_HERO.paused)):reducedMotion.matches?(pick3('چرخش خودکار با تنظیم کاهش حرکت خاموش است','Auto-rotation is off for reduced motion',AR_HERO.reduced)):pick3('برای مکث، روی بنر لمس کنید','Tap the banner to pause',AR_HERO.tap);
}
function syncDots(){document.querySelectorAll('#heroDots .hero-dot').forEach((d,i)=>d.setAttribute('aria-current',String(i===bannerIndex)))}
function renderBanner(){
  BN=bannerList();if(bannerIndex>=BN.length)bannerIndex=0;
  const track=$('heroTrack');
  track.innerHTML=BN.map((b,i)=>`<article class="hero-slide" data-i="${i}" role="group" aria-roledescription="slide" aria-label="${esc(b.kicker)}: ${esc(b.title)}">
      <img class="hero-image" src="${esc(b.image)}" alt="" aria-hidden="true" draggable="false" width="1600" height="900" ${i?'loading="lazy" decoding="async"':'fetchpriority="high"'} style="object-position:${esc(b.position)}" />
      <div class="hero-scrim"></div>
      <div class="hero-content hero-glass" dir="${isRtl()?'rtl':'ltr'}">
        <span class="hero-kicker">${esc(b.kicker)}</span><h2>${esc(b.title)}</h2><p>${esc(b.text)}</p>
        ${b.cta?`<button class="btn hero-cta" type="button" data-i="${i}">${esc(b.cta)}</button>`:''}
      </div></article>`).join('');
  $('heroSlider').setAttribute('aria-label',pick3('بنرهای فاکس‌پیپو','FOXPIPO banners',AR_HERO.aria));
  $('heroDots').innerHTML=BN.length>1?BN.map((_,i)=>`<button class="hero-dot" type="button" data-index="${i}" aria-label="${pick3('نمایش بنر','Show banner',AR_HERO.show)} ${i+1}" aria-current="${i===bannerIndex}"></button>`).join(''):'';
  track.scrollLeft=bannerIndex*track.clientWidth;
  updateBannerHint();
}
function goBanner(i,smooth){
  if(!BN.length)return;i=Math.max(0,Math.min(BN.length-1,i));
  const track=$('heroTrack');ignoreClickUntil=Date.now()+350;
  bannerIndex=i;syncDots();
  track.scrollTo({left:i*track.clientWidth,behavior:smooth===false?'auto':bannerSmooth()});
  scheduleBanner();
}
function scheduleBanner(){
  clearTimeout(autoBannerTimer);
  updateBannerHint();
  if(!bannerIsPaused())autoBannerTimer=setTimeout(()=>goBanner((bannerIndex+1)%BN.length),7000);
}
function bannerAction(i){
  const b=BN[i];if(!b)return;
  const FE=FP.config.app.features||{},ft=FE[b.feature]||null;
  let view=null,scroll=null;
  if(b.link&&VIEWS.includes(b.link)){view=b.link}
  else if(ft){view=ft.view;scroll=ft.scroll}
  else if(b.feature==='journal'){view='journal'}
  else{view='lab';scroll='c_s_t1'}
  show(view);
  if(scroll)setTimeout(()=>{const el=$(scroll);if(el)el.scrollIntoView({behavior:bannerSmooth(),block:'start'})},60);
}
const heroTrack=$('heroTrack'),heroSlider=$('heroSlider');
heroTrack.addEventListener('scroll',()=>{      // the strip is moved by touch / wheel / keys: follow it with the dots
  if(scrollRaf)return;scrollRaf=requestAnimationFrame(()=>{scrollRaf=0;
    const w=heroTrack.clientWidth||1,i=Math.round(heroTrack.scrollLeft/w);
    if(i!==bannerIndex&&i>=0&&i<BN.length){bannerIndex=i;syncDots();scheduleBanner()}
  });
},{passive:true});
heroSlider.addEventListener('wheel',e=>{
  const ax=Math.abs(e.deltaX),ay=Math.abs(e.deltaY),d=ax>ay?e.deltaX:e.deltaY;
  if(Math.abs(d)<4||BN.length<2)return;
  const target=bannerIndex+(d>0?1:-1);
  if(target<0||target>=BN.length)return;           // first / last banner: let the page scroll
  e.preventDefault();
  const n=Date.now();if(n<wheelLock)return;wheelLock=n+520;
  goBanner(target);
},{passive:false});
heroSlider.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();goBanner(bannerIndex+(e.key==='ArrowRight'?1:-1))}
});
$('heroDots').addEventListener('click',e=>{const dot=e.target.closest('[data-index]');if(dot)goBanner(Number(dot.dataset.index))});
$('heroFrame').addEventListener('click',e=>{
  const cta=e.target.closest('.hero-cta');
  if(cta){bannerAction(Number(cta.dataset.i));return}
  if(Date.now()<ignoreClickUntil||e.target.closest('button'))return;
  manualBannerPause=!manualBannerPause;scheduleBanner();
});
$('heroFrame').addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hoverBannerPause=true;scheduleBanner()}});
$('heroFrame').addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hoverBannerPause=false;scheduleBanner()}});
$('heroFrame').addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){clearTimeout(autoBannerTimer)}});
let lastBW=0;addEventListener('resize',()=>{const w=heroTrack.clientWidth;if(w&&w!==lastBW){lastBW=w;heroTrack.scrollLeft=bannerIndex*w}});
document.addEventListener('visibilitychange',scheduleBanner);
reducedMotion.addEventListener?.('change',scheduleBanner);

FP.mod('js/ui/hero-banner.js');
