/* FOXPIPO v0.17.2 — fox clips that live inside their own page (education, journal)
   file: js/effects/page-fox.js   config: config/fox.config.js -> cubes.items.<page>.inPage / pageWidth / space
   The clip plays once when the page opens, in a zero-height slot (.fox-slot) so the fox stands on top of the next element
   (education: above the back button, journal: above the first card). Room is reserved only while the clip plays and is
   released when it ends, so it never covers content or buttons. Needs a web server (not file://). */
async function pageFox(v){
  const C=FP.config.fox.cubes,it=C.items&&C.items[v];
  if(!it||!it.inPage||!FP.config.app.flags.cubeClips||typeof FoxPlayer==='undefined'||location.protocol==='file:')return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const root=$('view-'+v);if(!root)return;
  let host=root.querySelector('.fox-slot');
  if(!host){host=document.createElement('div');host.className='fox-slot';
    const anchor=v==='edu'?root.querySelector('[data-nav=home]'):null;
    if(anchor)anchor.parentNode.insertBefore(host,anchor);else root.insertBefore(host,root.firstChild)}
  host.querySelectorAll('canvas,video').forEach(x=>x.remove());host.style.marginTop='0px';
  const c=Object.assign({},C.defaults,it),url=C.dir+c.file;
  if(!(await FoxPlayer.probe(url))||root.hidden)return;
  const W=Math.min(root.clientWidth,360)*(c.pageWidth||.5);
  host.style.marginTop=(c.space||150)+'px';
  const h=FoxPlayer.play({url,host,widthPx:W,centerX:host.clientWidth/2,ledge:c.ledge,key:c.key,rate:c.rate,
    onend:()=>{host.style.marginTop='0px'},onfail:()=>{host.style.marginTop='0px'}});
  if(!h)host.style.marginTop='0px';
}

FP.mod('js/effects/page-fox.js');
