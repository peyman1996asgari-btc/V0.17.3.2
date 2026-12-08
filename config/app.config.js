/* FOXPIPO — application settings (version + feature switches)
   file: config/app.config.js
   Change a flag to true/false to switch a whole feature on or off. */
FP.version='0.17.3.2';
FP.build='2026-12-08';
FP.config.app={
  developer:'bitpey',
  flags:{
    hero3d:false,       // v0.17.3: 3D gold-ingot stage is OFF (replaced by the live price ticker). Set true to bring it back (js/effects/hero3d.js)
    splash:true,        // app-opening video (js/effects/splash.js)
    menuEffects:true,   // fox clips when the menu is flicked (js/effects/menu-cubes.js)
    cubeClips:true,     // fox clip when a menu cube is tapped
    aurora:false,        // optional aurora glow layer (css/aurora.css). OFF = site background colour untouched
    particles:true      // interactive particle network (js/effects/particles.js); fewer nodes on weak devices / reduced motion
  }
};

/* ---- v0.17.3 runtime modes (URL keys) ----
   ?fx=old      legacy render (old particles + old hero glass + 3D scene) for side-by-side comparison on a phone
   ?dev         developer mode (hidden test menu items, perf readout, experimental 30 FPS switch); ?dev=0 turns it off
   ?fps30=1|0   (with ?dev) experimental 30 FPS particles.  Make it the default for everybody: set fps30Default:true below
   ?q=0..3      (with ?dev) force the particle quality level and stop auto-quality (for measuring) */
FP.config.app.fps30Default=false;       // true = 30 FPS particles for everyone (after phone testing)
FP.config.app.articlesOnHome=true;
FP.config.app.features={                // banner file name -> default button  (docs: content system). name = text after NN- (up to the first _)
  session:{view:'sess',cta:{fa:'ورود به سشن',en:'Enter session',ar:'دخول الجلسة'}},
  lab:{view:'lab',scroll:'c_s_t1',cta:{fa:'ورود به آزمایشگاه معاملات',en:'Open Trading Lab',ar:'فتح مختبر التداول'}},
  journal:{view:'journal',cta:{fa:'ورود به ژورنال',en:'Open journal',ar:'فتح السجل'}},
  education:{view:'edu',cta:{fa:'ورود به آموزش',en:'Open education',ar:'فتح التعليم'}},
  chart:{view:'lchart',cta:{fa:'ورود به نمودار زنده',en:'Open live chart',ar:'فتح الرسم الحي'}},
  collab:{view:'collab',cta:{fa:'ورود به همکاری',en:'Open collaboration',ar:'فتح التعاون'}},
  strategy:{view:'strat',cta:{fa:'ورود به استراتژی',en:'Open strategy',ar:'فتح الاستراتيجية'}},
  article:{view:'calc',scroll:'homeArticles',cta:{fa:'خواندن مقاله',en:'Read article',ar:'قراءة المقال'}}
};
FP.mode=(function(){
  const q=location.search,has=k=>new RegExp('[?&]'+k+'(=|&|$)').test(q),val=k=>{const m=q.match(new RegExp('[?&]'+k+'=([^&]*)'));return m?decodeURIComponent(m[1]):null};
  let dev=false,fps=null;
  try{dev=has('dev')?val('dev')!=='0':localStorage.getItem('fp_dev')==='1';
      fps=val('fps30');if(dev&&fps===null){fps=localStorage.getItem('fp_fps30')}}catch(e){}
  const o={old:val('fx')==='old',dev:dev,q:null,fps30:FP.config.app.fps30Default};
  if(dev&&fps!==null&&fps!=='')o.fps30=(fps==='1'||fps==='true');
  const qq=val('q');if(dev&&qq!==null&&/^[0-3]$/.test(qq))o.q=+qq;
  if(o.old)document.documentElement.classList.add('fx-old');
  return o;
})();

FP.mod('config/app.config.js');
