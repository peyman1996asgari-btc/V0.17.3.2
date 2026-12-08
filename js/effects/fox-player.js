/* FOXPIPO — green-screen video player (WebGL, live chroma key)
   file: js/effects/fox-player.js
   Plays a normal green-screen mp4 as a transparent animation. Nothing has to be pre-processed:
   drop the mp4 in the right folder (see config/fox.config.js) and it works.
   The animation is attached to a host element (the fox layer on top of the menu), so it moves
   WITH the page when the user scrolls and never drifts away from the menu. */
const FoxPlayer=(function(){
  const vids={},busy={};
  const VS='attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS='precision mediump float;varying vec2 u;uniform sampler2D t;uniform vec2 k;void main(){vec3 c=texture2D(t,u).rgb;float g=c.g-max(c.r,c.b);float a=1.-smoothstep(k.x,k.y,g);c.g=min(c.g,max(c.r,c.b)+.03);gl_FragColor=vec4(c*a,a);}';
  function probe(url){return fetch(url,{method:'HEAD',cache:'no-store'}).then(r=>r.ok).catch(()=>false)}
  function getVideo(url){
    let v=vids[url];
    if(!v){v=document.createElement('video');v.muted=v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.src=url;vids[url]=v;v.load()}
    return v;
  }
  function preload(url){getVideo(url)}
  function mkLayer(v,key){
    const cv=document.createElement('canvas');cv.width=v.videoWidth;cv.height=v.videoHeight;
    const gl=cv.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false});if(!gl)return null;
    const sh=(ty,q)=>{const o=gl.createShader(ty);gl.shaderSource(o,q);gl.compileShader(o);return o},pr=gl.createProgram();
    gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
    const bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
    gl.uniform2f(gl.getUniformLocation(pr,'k'),key.lo,key.hi);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(([a,b])=>gl.texParameteri(gl.TEXTURE_2D,a,b));
    gl.viewport(0,0,cv.width,cv.height);
    return{cv,
      draw(){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)},
      dispose(){const e=gl.getExtension('WEBGL_lose_context');if(e)e.loseContext();cv.remove()}};
  }
  /* o: {url, host, widthPx, centerX, ledge, key, rate, onend, onfail}
     ledge = position (0..1 from the top of the video) of the wall edge; it is placed on the top of the host (= top edge of the menu) */
  function play(o){
    if(busy[o.url])return null;busy[o.url]=1;
    const v=getVideo(o.url),h={v,started:false,done:false,time:()=>v.currentTime};let L=null,raf=0,fin=false,stopping=false;
    const key=Object.assign({lo:.06,hi:.20},o.key||{});
    const cleanup=()=>{if(fin)return;fin=true;h.done=true;cancelAnimationFrame(raf);v.onended=null;try{v.pause()}catch(e){}if(L)L.dispose();busy[o.url]=0};
    const fail=()=>{cleanup();if(o.onfail)o.onfail()};
    const loop=()=>{if(fin)return;if(v.readyState>=2){try{L.draw()}catch(e){}}raf=requestAnimationFrame(loop)};
    const start=()=>{
      if(fin)return;
      const W=o.widthPx,H=W*v.videoHeight/v.videoWidth;
      L=mkLayer(v,key);if(!L){fail();return}
      L.cv.style.cssText=`position:absolute;pointer-events:none;width:${W}px;height:${H}px;left:${o.centerX-W/2}px;top:${-o.ledge*H}px;opacity:0`;
      o.host.appendChild(L.cv);
      v.currentTime=0;v.playbackRate=o.rate||1;
      v.onended=()=>{h.stop(180)};
      const p=v.play();if(p&&p.catch)p.catch(fail);
      L.cv.animate([{opacity:0},{opacity:1}],{duration:160,fill:'forwards'});
      h.started=true;loop();
    };
    h.stop=(ms=200)=>{
      if(fin||stopping)return;stopping=true;
      if(L){L.cv.animate([{opacity:getComputedStyle(L.cv).opacity},{opacity:0}],{duration:ms,fill:'forwards'})}
      const cb=o.onend;setTimeout(()=>{cleanup();if(cb)cb()},ms);
    };
    v.onerror=fail;
    if(v.readyState>=1&&v.videoWidth)start();else v.addEventListener('loadedmetadata',start,{once:true});
    return h;
  }
  return{probe,preload,play};
})();

FP.mod('js/effects/fox-player.js');
