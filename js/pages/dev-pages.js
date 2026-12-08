/* FOXPIPO — "under development" pages (cube + title). Replace a page by giving it real content
   file: js/pages/dev-pages.js */
Object.assign(ICONS,{cap:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c3 2.5 9 2.5 12 0v-4.5"/><path d="M22 9v6"/>',candles:'<path d="M6 4v3M6 15v4M12 2v4M12 16v6M18 7v3M18 18v3"/><rect x="4" y="7" width="4" height="8" rx="1"/><rect x="10" y="6" width="4" height="10" rx="1"/><rect x="16" y="10" width="4" height="8" rx="1"/>',clock3:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2M3 12h2M19 12h2"/>',group:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><path d="M15 14.2c.6-.2 1.3-.2 2-.2 2.5 0 4 1.9 4 5"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v3M22 12h-3"/>'});
const DEVV={edu:['cap','nav_edu','--gold'],lchart:['candles','nav_live','--ok'],collab:['group','nav_collab','--bad'],strat:['target','nav_strat','--tx']};
function renderDev(v){const [i,k]=DEVV[v];$('view-'+v).innerHTML=`<div class="dev"><div class="cube3d"><div class="cube">${[1,2,3,4,5,6].map(n=>`<span class="f f${n}">${ic(i)}</span>`).join('')}</div></div><h2>${esc(t(k))}</h2><div class="dev-badge">${esc(t('dev_title'))}</div><p class="sub">${esc(t('dev_sub'))}</p>${v==='lchart'?'<div class="fox-react" id="foxReact"></div>':''}<button class="btn gold" data-nav="home">${esc(t('dev_back'))}</button></div>`;if(v==='lchart')playReaction()}
/* v0.17.2: fox reaction clip, anchored above the "back to calculator" button (config/fox.config.js -> cubes.reaction).
   The host is a zero-height box right above the button, so the clip is locked to that spot and never moves the layout. */
async function playReaction(){
  const R=FP.config.fox.cubes.reaction,host=$('foxReact');
  if(!R||!host||typeof FoxPlayer==='undefined'||location.protocol==='file:')return;
  const url=FP.config.fox.cubes.dir+R.file;if(!(await FoxPlayer.probe(url)))return;
  host.style.marginTop=(R.space||0)+'px';   // reserve room only when the clip exists, so the fox never covers the text
  const W=Math.min(host.parentNode.clientWidth,360)*R.width;
  FoxPlayer.play({url,host,widthPx:W,centerX:host.clientWidth/2,ledge:R.ledge,key:R.key,rate:R.rate});
}

FP.mod('js/pages/dev-pages.js');
