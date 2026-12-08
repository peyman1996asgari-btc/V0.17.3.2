/* FOXPIPO v0.17.3.2 — live content loader (banners + articles), works WITHOUT any build step
   file: js/ui/content-loader.js   works with: content/content.js (built by tools/build-content.py, optional now), content/banners, content/articles
   WHY: before 0.17.3.2 a new banner/article only appeared after content/content.js was rebuilt (a script or a GitHub workflow). Workflows are NOT
   copied by a ZIP import, so uploading an article often showed nothing. Now the page reads the files itself, every time it opens:
   1) items already known from content.js get their .txt text RE-READ  -> edit the text file, reload, done (no rebuild)
   2) NUMBER-ONLY slots are discovered automatically:   content/articles/07.txt (+ 07.jpg|png|webp|svg|avif)   content/banners/05.txt (+ 05.<image>)
      the name goes inside the txt:  name=session   (banners: also feature=session -> default button)
   Images are replaced by uploading a file with the SAME name. If a file cannot be read (offline, file://) the built-in content.js copy is used. */
FP.contentLoader=(function(){
  const EXT=['webp','jpg','jpeg','png','svg','avif'];
  function parse(text){
    const g={},secs={};let sec=null,body=null;
    String(text).replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').split('\n').forEach(raw=>{
      const s=raw.trim(),h=s.match(/^\[(\w+)\]$/);
      if(body!==null){if(!h){body.push(raw);return}body=null}
      if(!s||s[0]==='#')return;
      if(h){sec=h[1].toLowerCase();secs[sec]=secs[sec]||{};return}
      const m=s.match(/^([A-Za-z_]+)\s*=\s*(.*)$/);if(!m)return;
      const k=m[1].toLowerCase(),v=m[2].trim();
      if(k==='body'&&sec){body=v?[v]:[];secs[sec]._body=body;return}
      (sec?secs[sec]:g)[k]=v;
    });
    Object.keys(secs).forEach(k=>{if(secs[k]._body){secs[k].body=secs[k]._body.join('\n').replace(/^\n+|\n+$/g,'');delete secs[k]._body}});
    return{g,secs};
  }
  async function getText(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error(r.status);if(/html/i.test(r.headers.get('content-type')||''))throw new Error('html');return r.text()}
  const imgOk=u=>new Promise(res=>{const i=new Image();i.onload=()=>res(true);i.onerror=()=>res(false);i.src=u});
  async function findImage(base){for(const e of EXT){if(await imgOk(base+'.'+e))return base+'.'+e}return null}
  function apply(o,p,kind){
    Object.keys(p.secs).forEach(L=>o[L]=p.secs[L]);
    if(kind==='banner'){if(p.g.feature)o.feature=p.g.feature.toLowerCase();if(p.g.position)o.position=p.g.position;if(p.g.link)o.link=p.g.link}
    else if(p.g.date!==undefined)o.date=p.g.date;
  }
  async function kind(k,C){
    const list=C[k+'s'],dir='content/'+k+'s/',isB=k==='banner',have=new Set(list.map(x=>x.n)),log=[];
    await Promise.all(list.filter(x=>x.txt).map(async it=>{try{apply(it,parse(await getText(it.txt)),k);log.push('re-read '+it.txt)}catch(e){}}));   // 1) fresh text of known items
    let miss=0;
    for(let n=1;n<=80&&miss<6;n++){                                                                                                        // 2) number-only slots
      if(have.has(n)){miss=0;continue}
      const nn=String(n).padStart(2,'0');let p;
      try{p=parse(await getText(dir+nn+'.txt'))}catch(e){miss++;continue}
      miss=0;
      const img=p.g.image?dir+p.g.image:await findImage(dir+nn);
      if(isB&&!img){log.push('SKIPPED '+dir+nn+'.txt: no image '+nn+'.<jpg|png|webp|svg|avif>');continue}
      const o={n,name:p.g.name||nn};if(img)o.image=img;
      if(isB){o.feature=(p.g.feature||o.name.split('_')[0]).toLowerCase();o.position=p.g.position||'50% 20%'}
      apply(o,p,k);list.push(o);have.add(n);log.push('found '+dir+nn+'.txt');
    }
    list.sort((a,b)=>a.n-b.n);return log;
  }
  let busy=false;
  async function refresh(){
    if(busy||location.protocol==='file:')return;busy=true;
    try{
      FP.content=FP.content||{banners:[],articles:[]};
      const logs=(await Promise.all([kind('banner',FP.content),kind('article',FP.content)])).flat();
      if(FP.mode&&FP.mode.dev)console.info('[FOXPIPO content]',logs.length?logs.join(' | '):'nothing new');
      if(typeof renderBanner==='function'){renderBanner();scheduleBanner()}
      if(typeof renderArticles==='function'){renderArticles();if(typeof refreshArticleView==='function')refreshArticleView()}
    }catch(e){console.warn('content loader:',e)}finally{busy=false}
  }
  return{refresh,parse};
})();

FP.mod('js/ui/content-loader.js');
