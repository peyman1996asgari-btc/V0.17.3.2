/* FOXPIPO — applyLang (translate the whole UI). v0.17.3: the light theme and its toggle were removed (dark only)
   file: js/ui/look.js */
/* ===== language ===== */
function applyLang(){
  document.documentElement.lang=lang;document.documentElement.dir=isRtl()?'rtl':'ltr';
  document.querySelectorAll('[data-k]').forEach(e=>e.textContent=t(e.dataset.k));
  document.querySelectorAll('[data-h]').forEach(e=>e.textContent=t('h_'+e.dataset.h));
  paintIcons();
  {const b=$('pxFetch');if(b){b.setAttribute('aria-label',t('px_refresh'));b.title=t('px_refresh')}}
  syncLook();
  renderComingSoon();
  renderBanner();
  scheduleBanner();
  if(typeof renderSessionBox==='function')renderSessionBox();
  if(typeof renderArticles==='function'){renderArticles();refreshArticleView()}
  syncJournalFormMode();
  if(!$('view-journal').hidden)renderJournal();
  run();
  refreshGoldStatus();
  paintIcons();
}

FP.mod('js/ui/look.js');
