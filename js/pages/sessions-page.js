/* FOXPIPO v0.17.3.2 — Sessions page (real page, replaces "under development")
   file: js/pages/sessions-page.js   module: session-clock/ (see session-clock/README.md)   settings + texts: config/sessions.config.js
   The module is mounted into #sessMount when the page opens and removed when you leave (no timers run while it is hidden). It uses the same
   engine as the home-page card, so the time zone / market view you choose here is used there too. The New York warning shows at the top. */
(function(){
  let inst=null;
  function alertBox(){
    const box=$('sessAlert');if(!box)return;const a=FP.session.lastAlert||(FP.session.engine&&FP.sessionAlerts.current(FP.session.engine.getSnapshot()));
    box.hidden=!a;if(a){box.textContent=a.text;box.dataset.kind=a.kind}
  }
  function enter(){
    if(typeof FoxSession==='undefined'||!FP.session.engine||inst)return;
    inst=FoxSession.mount('#sessMount',{engine:FP.session.engine,glass:false});
    inst.on('tick',alertBox);alertBox();
  }
  function leave(){
    if(!inst)return;try{inst.unmount()}catch(e){}inst=null;
    if(FP.session.engine)FP.session.engine.start(1000);           // unmount stops the shared engine: restart it for the home card
    SBX.rebuild();
  }
  FP.hooks.afterShow=v=>{SBX.setVisible(v==='calc');if(v==='sess')enter();else leave()};     // router.js calls this after every page switch (separate from the cube hook)
})();

FP.mod('js/pages/sessions-page.js');
