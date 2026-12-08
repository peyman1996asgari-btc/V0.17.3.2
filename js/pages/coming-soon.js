/* FOXPIPO — coming-soon list on the About page
   file: js/pages/coming-soon.js */
/* ===== Coming Soon list ===== */
function renderComingSoon(){const dict=T[lang]||T.fa;$('csList').innerHTML=(dict.features||[]).map(x=>`<div class="soon-row"><span>${esc(x)}</span><span class="soon"><span class="soon-ic">◷</span> Coming Soon</span></div>`).join('')}

FP.mod('js/pages/coming-soon.js');
