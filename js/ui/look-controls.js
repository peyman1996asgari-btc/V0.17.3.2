/* FOXPIPO — language chips in Settings
   file: js/ui/look-controls.js */
function syncLook(){document.querySelectorAll('#langChips .chip').forEach(b=>b.classList.toggle('on',b.dataset.lang===lang));}
$('langChips').addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(b&&b.dataset.lang!==lang)setLang(b.dataset.lang)});
$('riskGoSettings').onclick=()=>{show('settings');setTimeout(()=>{const c=$('dailyRiskHeading');if(c)c.scrollIntoView({behavior:'smooth',block:'start'})},60)};

FP.mod('js/ui/look-controls.js');
