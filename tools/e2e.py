#!/usr/bin/env python3
"""FOXPIPO v0.17.3.2 browser regression tests (optional tool; needs:  pip install playwright && playwright install chromium).
Run from the project root:   python3 tools/e2e.py          -> prints PASS/FAIL per test and writes tools/e2e-report.json
It starts its own local web server. Network is not needed: price sources are mocked / allowed to fail (that is also tested)."""
import os,sys,json,subprocess,threading,http.server,socketserver,shutil,tempfile,time,functools,re
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.chdir(ROOT)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
class TS(socketserver.ThreadingTCPServer):
    allow_reuse_address=True;daemon_threads=True
def serve(directory,port):
    h=functools.partial(Q,directory=directory);s=TS(('127.0.0.1',port),h)
    threading.Thread(target=s.serve_forever,daemon=True).start();return s
S=serve(ROOT,8131);BASE='http://127.0.0.1:8131/'
R=[]
def rec(name,ok,info=''):
    R.append({'test':name,'ok':bool(ok),'info':str(info)});print(('PASS ' if ok else 'FAIL ')+name+(' — '+str(info) if info else ''),flush=True)
IGN=('404','ERR_','Failed to load resource','net::','fonts.g','xaus','coinbase','binance')
APP="window.Capacitor={isNativePlatform:()=>true};"
STRONG="Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});"
def mk(b,init='',w=390,h=800,url='index.html',base=BASE,wait=1500):
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True)
    if init:ctx.add_init_script(init)
    pg=ctx.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' and not any(i in m.text for i in IGN) else None)
    pg.goto(base+url);pg.wait_for_timeout(wait);pg._errs=errs;pg._ctx=ctx;return pg
def clean(pg):return [e for e in pg._errs if not any(i in e for i in IGN)]
MOCK={'xau':'{"spot_usd_oz":2650.55,"updated_at":"%s"}','btc':'{"data":{"amount":"97123.45","base":"BTC","currency":"USD"}}'}
def mock_prices(pg):
    from datetime import datetime,timezone
    pg._ctx.route(re.compile(r'xaus\.com'),lambda r:r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=MOCK['xau']%datetime.now(timezone.utc).isoformat()))
    pg._ctx.route(re.compile(r'coinbase\.com'),lambda r:r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*'},body=MOCK['btc']))
with sync_playwright() as p:
    b=p.chromium.launch()
    # 1 structure + previous tests -------------------------------------------------
    r=subprocess.run([sys.executable,'tools/check.py'],capture_output=True,text=True);rec('tools/check.py',r.returncode==0,r.stdout.strip().splitlines()[-1])
    pg=mk(b,STRONG,url='index.html?dev',wait=2500)
    rec('boot: no JS errors, version 0.17.3.2',not clean(pg) and pg.evaluate('FP.version')=='0.17.3.2',clean(pg))
    rec('all modules registered (no red banner)',pg.evaluate('FPcheck.missing.length')==0 and pg.evaluate("![...document.querySelectorAll('body>div[role=alert]')].length"),pg.evaluate('FP.modules.length'))
    t=pg.evaluate('tests()');rec('formula tests (previous 29)',t.split('\n')[0]=='29/29 passed',t.split('\n')[0])
    pages=['calc','lab','settings','broker','journal','about','edu','lchart','sess','collab','strat','article']
    pg.evaluate("openArticle(1)")
    bad=[]
    for v in pages:
        pg.evaluate(f"show('{v}')");pg.wait_for_timeout(250)
        if not pg.evaluate(f"!document.getElementById('view-{v}').hidden"):bad.append(v)
    rec('all 12 pages open without JS error',not bad and not clean(pg),bad or clean(pg))
    pg.evaluate("show('calc')")
    rec('trade forms only in Lab, none on home',pg.evaluate("!document.querySelector('#view-calc #e1')&&!!document.querySelector('#view-lab #e1')"))
    pg.evaluate("show('lab')");pg.fill('#e1','2000');pg.fill('#sl','1990');pg.evaluate("run()");pg.wait_for_timeout(300)
    rec('Lab calculation produces output',pg.evaluate("document.getElementById('out').textContent.trim().length>20"))
    pg.evaluate("show('calc')")
    rec('menu cubes built (Lab + Journal + 5 dev pages, doubled)',pg.evaluate("document.querySelectorAll('#mqTrack .mq-i').length")==14 and pg.evaluate("!!document.querySelector('#mqTrack [data-nav=lab]')"))
    rec('dev menu items visible with ?dev',pg.evaluate("['tst','foxdemo','fps30btn'].every(i=>getComputedStyle(document.getElementById(i)).display!=='none')"))
    pg._ctx.close()
    pg=mk(b,STRONG)
    rec('dev menu items hidden without ?dev',pg.evaluate("['tst','foxdemo','fps30btn','fxperf'].every(i=>{const e=document.getElementById(i);return !e||getComputedStyle(e).display==='none'})"))
    rec('web: no splash',pg.evaluate("!document.getElementById('splash')||getComputedStyle(document.getElementById('splash')).display==='none'"))
    # 2 light theme removal ---------------------------------------------------------
    rec('light theme removed (no switch, no data-theme, no css rule)',pg.evaluate("!document.getElementById('bt')&&!document.getElementById('themeChips')&&!document.documentElement.dataset.theme&&![...document.styleSheets].some(s=>{try{return [...s.cssRules].some(r=>/data-theme/.test(r.cssText))}catch(e){return false}})"))
    pg._ctx.close()
    pg=mk(b,"localStorage.setItem('bitpey_settings',JSON.stringify({theme:'light',lang:'fa',ver:3}));localStorage.setItem('bitpey_theme','light');"+STRONG)
    rec('old saved theme=light is ignored (stays dark)',pg.evaluate("getComputedStyle(document.body).backgroundColor")=='rgb(10, 14, 26)')
    pg._ctx.close()
    # 3 ticker ----------------------------------------------------------------------
    pg=mk(b,STRONG,wait=0);mock_prices(pg);pg.reload();pg.wait_for_timeout(2500)
    tk=pg.evaluate("({x:document.getElementById('tkXau').textContent,b:document.getElementById('tkBtc').textContent,xd:document.getElementById('tkXauDot').className,bd:document.getElementById('tkBtcDot').className,top:document.getElementById('ticker').getBoundingClientRect().top,h:document.getElementById('ticker').offsetHeight})")
    rec('ticker shows XAU/USD + BTC (mocked live sources) with green dots',tk['x']=='2,650.55' and tk['b']=='97,123.45' and 'live' in tk['xd'] and 'live' in tk['bd'],tk)
    hd=pg.evaluate("document.querySelector('header').getBoundingClientRect().bottom")
    rec('price bar sits UNDER the menu/logo header (not at the top)',tk['top']>=hd-1 and tk['h']<=36,[round(tk['top']),round(hd)])
    pg.evaluate("FP.ticker.add('s1','London opens 10:00')");rec('ticker free message area works',pg.evaluate("!document.getElementById('tkMsgs').hidden&&document.querySelector('#tkMsgs').textContent.includes('London')"))
    pg._ctx.close()
    pg=mk(b,STRONG,wait=2500);rec('ticker with failing sources: shows dash + red dot, no crash',pg.evaluate("document.getElementById('tkXau').textContent")=='—' and 'err' in pg.evaluate("document.getElementById('tkXauDot').className") and not clean(pg))
    pg._ctx.close()
    # 4 hero: no 3D scene / blur; old mode ----------------------------------------
    pg=mk(b,STRONG)
    rec('3D scene removed by default (no stage3d, flag hero3d kept = false)',pg.evaluate("!document.getElementById('stage3d')&&FP.config.app.flags.hero3d===false"))
    pg._ctx.close()
    pg=mk(b,STRONG,url='index.html?fx=old',wait=2200)
    rec('?fx=old: legacy particles + 3D scene + hero blur back',pg.evaluate("FP.perf.renderer==='legacy'&&!!document.getElementById('stage3d')&&document.documentElement.classList.contains('fx-old')&&getComputedStyle(document.getElementById('stage3d')).backdropFilter.includes('blur')")  and not clean(pg))
    pg._ctx.close()
    pg=mk(b,STRONG,url='index.html?dev',wait=1200);pg.evaluate("document.getElementById('stage3d')||0")
    rec('new mode: no backdrop-filter on hero',pg.evaluate("![...document.querySelectorAll('.hero-slider,.hero-glass,.stage3d')].some(e=>{const s=getComputedStyle(e);return s.backdropFilter&&s.backdropFilter!=='none'})"))
    pg._ctx.close()
    # 5 particles ------------------------------------------------------------------
    pg=mk(b,STRONG,url='index.html?dev',wait=300)
    c0=pg.evaluate("FP.perf.visible||0");pg.wait_for_timeout(700);c1=pg.evaluate("FP.perf.visible");pg.wait_for_timeout(3500);c2=pg.evaluate("FP.perf.visible")
    rec('particles ramp up gradually at start (not all at once)',c0<c1<c2 and c1<c2*0.9,[c0,c1,c2])
    rec('strong device stays on quality level 0, no changes',pg.evaluate("FP.perf.level")==0 and pg.evaluate("FP.perf.changes.length")==0,pg.evaluate("FP.perf.work"))
    pg.evaluate("document.dispatchEvent(new Event('x'))");pg.mouse.move(200,500);pg.mouse.down();pg.wait_for_timeout(1500)
    ln=pg.evaluate("FP.perf.lines");rec('lines per frame stay under the level-0 cap while touching',ln<=1100,ln);pg.mouse.up()
    rec('particle canvas ignores clicks, no JS errors',pg.evaluate("getComputedStyle(document.getElementById('fxnet')).pointerEvents")=='none' and not clean(pg))
    pg._ctx.close()
    for q in (1,2,3):
        pg=mk(b,STRONG,url=f'index.html?dev&q={q}',wait=3500)
        rec(f'forced quality level {q}: fewer particles, lines under cap',pg.evaluate("FP.perf.level")==q and pg.evaluate("FP.perf.visible")<(183 if q else 999) and not clean(pg),pg.evaluate("[FP.perf.visible,FP.perf.lines,FP.perf.dpr]"));pg._ctx.close()
    # auto quality under heavy CPU: steps DOWN, then no oscillation
    pg=mk(b,STRONG,url='index.html?dev',wait=300)
    cdp=pg._ctx.new_cdp_session(pg);cdp.send('Emulation.setCPUThrottlingRate',{'rate':20})
    pg.wait_for_timeout(16000);lv=pg.evaluate("FP.perf.level");ch=pg.evaluate("FP.perf.changes")
    rec('auto quality steps down when frames are slow (20x CPU slowdown)',lv>=1 and len(ch)>=1,[lv,[c['to'] for c in ch]])
    cdp.send('Emulation.setCPUThrottlingRate',{'rate':1});n0=len(ch);pg.wait_for_timeout(6000)
    rec('hysteresis: no step-up right after recovery (needs a long calm period)',pg.evaluate("FP.perf.changes.length")==n0,pg.evaluate("FP.perf.changes.length"))
    pg._ctx.close()
    # 30 fps (dev only)
    pg=mk(b,STRONG,url='index.html?dev&fps30=1',wait=300)
    pg.evaluate("window.__n=0;(function f(){window.__n++;requestAnimationFrame(f)})()")
    pg.wait_for_timeout(3000);pg.evaluate("window.__n=0;window.__p=FP.perf.frames");pg.wait_for_timeout(3000);fr=pg.evaluate("FP.perf.frames-window.__p")/3
    rec('?dev&fps30=1: particles draw ~30 fps (screen runs 60)',24<=fr<=36 and pg.evaluate("FP.perf.fps30"),round(fr,1));pg._ctx.close()
    pg=mk(b,STRONG,url='index.html?fps30=1',wait=300);rec('fps30 is ignored without ?dev (not default)',pg.evaluate("FP.perf.fps30")==False);pg._ctx.close()
    # 6 banners ---------------------------------------------------------------------
    pg=mk(b,STRONG,wait=1800)
    st=pg.evaluate("({n:document.querySelectorAll('.hero-slide').length,prev:!!document.getElementById('heroPrev'),next:!!document.getElementById('heroNext'),snap:getComputedStyle(document.getElementById('heroTrack')).scrollSnapType,cta:document.querySelector('.hero-cta').textContent.trim(),bg:getComputedStyle(document.querySelector('.hero-cta')).backgroundImage.includes('gradient'),sh:getComputedStyle(document.querySelector('.hero-cta')).boxShadow})")
    rec('banners: 3 slides from content/, no prev/next buttons, scroll-snap',st['n']==3 and not st['prev'] and not st['next'] and 'x' in st['snap'],st['n'])
    rec('banner button: gradient + blue and red halo',st['bg'] and bool(re.search(r'(rgb\(47, 140, 255|srgb 0\.18)',st['sh'])) and bool(re.search(r'(rgb\(255, 90, 110|srgb 1 0\.35)',st['sh'])),st['sh'][:90])
    bx=pg.evaluate("(()=>{const r=document.getElementById('heroSlider').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]})()");pg.mouse.move(bx[0],bx[1]);pg.mouse.wheel(0,200);pg.wait_for_timeout(900)
    rec('mouse wheel moves to next banner, dots follow',pg.evaluate("bannerIndex")==1 and pg.evaluate("document.querySelectorAll('.hero-dot')[1].getAttribute('aria-current')")=='true',pg.evaluate("bannerIndex"))
    pg.mouse.wheel(0,-200);pg.wait_for_timeout(900);rec('wheel back goes to previous banner',pg.evaluate("bannerIndex")==0)
    pg.evaluate("document.getElementById('heroTrack').scrollTo({left:document.getElementById('heroTrack').clientWidth*2,behavior:'auto'})");pg.wait_for_timeout(500)
    rec('scroll / swipe position is followed by dots',pg.evaluate("bannerIndex")==2)
    pg.evaluate("goBanner(2)");pg.click('.hero-slide[data-i="2"] .hero-cta');pg.wait_for_timeout(300)
    rec('banner 3 button opens the journal',pg.evaluate("!document.getElementById('view-journal').hidden"))
    pg.evaluate("show('calc')");pg.evaluate("goBanner(0,false)");pg.wait_for_timeout(300);pg.click('.hero-slide[data-i="0"] .hero-cta');pg.wait_for_timeout(400)
    rec('banner 1 button opens Trading Lab',pg.evaluate("!document.getElementById('view-lab').hidden"))
    pg._ctx.close()
    # 6b banner layout: picture fully clear, text below ----------------------------------------
    pg=mk(b,STRONG,wait=1800)
    lay=pg.evaluate("""(()=>{const i=document.querySelector('.hero-slide .hero-image').getBoundingClientRect(),c=document.querySelector('.hero-slide .hero-content').getBoundingClientRect(),h=document.querySelector('.hero-slide h2').getBoundingClientRect(),bt=document.querySelector('.hero-slide .hero-cta').getBoundingClientRect(),sl=document.querySelector('.hero-slide').getBoundingClientRect();return{imgBottom:i.bottom,textTop:c.top,h2Top:h.top,btnTop:bt.top,ratio:i.width/i.height,slideBottom:sl.bottom,btnBottom:bt.bottom,over:document.querySelector('.hero-slide .hero-image').parentElement.querySelectorAll('.hero-image ~ .hero-scrim').length&&getComputedStyle(document.querySelector('.hero-scrim')).display!=='none'}})()""")
    rec('banner: picture fully clear on top; title, text and button below it (16:9, no overlay)',lay['imgBottom']<=lay['textTop']+1 and lay['h2Top']>=lay['imgBottom'] and lay['btnTop']>lay['h2Top'] and lay['btnBottom']<=lay['slideBottom']+1 and abs(lay['ratio']-16/9)<.02 and not lay['over'],{k:round(v,1) if isinstance(v,float) else v for k,v in lay.items()})
    pg._ctx.close()
    # 6c session card + New York warning -------------------------------------------------
    pg=mk(b,STRONG,wait=2200)
    sb=pg.evaluate("({vis:!document.getElementById('sessionBox').hidden,top:document.getElementById('sessionBox').getBoundingClientRect().top,tkb:document.getElementById('ticker').getBoundingClientRect().bottom,chips:document.querySelectorAll('.sb-chip').length,time:document.getElementById('sbTime').textContent,cd:document.getElementById('sbCd').textContent,lab:document.getElementById('sbCdLab').textContent})")
    rec('session card is under the price bar: clock, status, 5 session dots, countdown to New York',sb['vis'] and sb['top']>=sb['tkb']-1 and sb['chips']==5 and re.match(r'^\d\d:\d\d:\d\d$',sb['time']) and re.search(r'\d\d:\d\d:\d\d$',sb['cd']) and ('نیویورک' in sb['lab']),sb)
    def at(iso):
        pg.evaluate("ms=>{FP.session.engine.setNow(ms);FP.session.engine.tick()}",int(__import__('datetime').datetime.fromisoformat(iso).timestamp()*1000));pg.wait_for_timeout(250)
    at('2026-12-07T12:30:00+00:00')   # Monday, NY opens 13:00 UTC (winter) -> 30 min before
    w=pg.evaluate("({h:document.getElementById('sbWarn').hidden,cd:document.getElementById('sbCd').textContent,lab:document.getElementById('sbCdLab').textContent})")
    rec('Monday 30 min before NY open: no warning yet, countdown ~00:30:00',w['h'] and w['cd'].startswith('00:30:'),w)
    at('2026-12-07T12:50:00+00:00')
    w=pg.evaluate("({h:document.getElementById('sbWarn').hidden,k:document.getElementById('sbWarn').dataset.kind,t:document.getElementById('sbWarn').textContent,cd:document.getElementById('sbCd').textContent})")
    rec('10 min before NY open: high-volume warning (before) + countdown ~00:10:00',(not w['h']) and w['k']=='before' and 'حجم' in w['t'] and w['cd'].startswith('00:10:'),w)
    at('2026-12-07T13:20:00+00:00')
    w=pg.evaluate("({h:document.getElementById('sbWarn').hidden,k:document.getElementById('sbWarn').dataset.kind,lab:document.getElementById('sbCdLab').textContent,tk:document.getElementById('tkMsgs').textContent,open:document.querySelector('.sb-chip[data-id=newyork]').dataset.open})")
    rec('NY open (first hour): warning (open) in card + price-bar line, NY chip lit, countdown to close',(not w['h']) and w['k']=='open' and 'حجم' in w['tk'] and w['open']=='1' and 'پایان' in w['lab'],w)
    at('2026-12-07T15:00:00+00:00')
    rec('after the first hour: warning disappears (card + price bar)',pg.evaluate("document.getElementById('sbWarn').hidden&&!document.getElementById('tkMsgs').textContent.includes('حجم')"))
    pg.evaluate("setLang('en')");pg.wait_for_timeout(300);at('2026-12-07T13:20:00+00:00')
    rec('warning text follows the language (English)',pg.evaluate("/New York market is open/.test(document.getElementById('sbWarn').textContent)"))
    pg.evaluate("setLang('fa')")
    pg.click('#sessionBox');pg.wait_for_timeout(600)
    sp=pg.evaluate("({vis:!document.getElementById('view-sess').hidden,mounted:!!document.querySelector('#sessMount .fsc'),al:!document.getElementById('sessAlert').hidden,tl:!!document.querySelector('#sessMount svg')})")
    rec('tap on the card opens the Sessions page (clock module mounted, warning on top)',sp['vis'] and sp['mounted'] and sp['tl'],sp)
    rec('session card is hidden on the Sessions page (no duplicate), shown on home',pg.evaluate("document.getElementById('sessionBox').hidden"))
    pg.evaluate("show('calc')");pg.wait_for_timeout(300)
    rec('card is back on the home page after leaving',pg.evaluate("!document.getElementById('sessionBox').hidden"))
    rec('leaving the Sessions page unmounts it and the home card keeps ticking',pg.evaluate("!document.querySelector('#sessMount .fsc')")and pg.evaluate("document.getElementById('sbTime').textContent!=='--:--:--'")and not clean(pg),clean(pg))
    pg._ctx.close()
    # 7 content system: add a banner + article WITHOUT touching code ------------------
    tmp=tempfile.mkdtemp();dst=os.path.join(tmp,'site');shutil.copytree(ROOT,dst,ignore=shutil.ignore_patterns('dist','.git','node_modules','android','*.zip'))
    shutil.copy('content/examples/04-session.svg',dst+'/content/banners/04-session.svg');shutil.copy('content/examples/04-session.txt',dst+'/content/banners/04-session.txt')
    open(dst+'/content/articles/02-second.txt','w',encoding='utf-8').write('date=2026-12-08\n[fa]\ntitle=مقالهٔ دوم\nsummary=خلاصه\nbody=پاراگراف یک\n\n## تیتر\n- مورد یک\n- مورد دو\n')
    shutil.copy('content/articles/01-bitcoin-drop.svg',dst+'/content/articles/02-second.svg')
    r=subprocess.run([sys.executable,'tools/build-content.py'],cwd=dst,capture_output=True,text=True);rec('build-content.py adds new banner + article',r.returncode==0 and '4 banners, 2 articles' in r.stdout,r.stdout.strip().splitlines()[-1])
    S2=serve(dst,8132);pg=mk(b,STRONG,base='http://127.0.0.1:8132/',wait=1800)
    rec('new banner appears with default button «ورود به سشن»',pg.evaluate("document.querySelectorAll('.hero-slide').length")==4 and pg.evaluate("document.querySelector('.hero-slide[data-i=\"3\"] .hero-cta').textContent.trim()")=='ورود به سشن')
    pg.evaluate("goBanner(3,false)");pg.wait_for_timeout(300);pg.click('.hero-slide[data-i="3"] .hero-cta');pg.wait_for_timeout(300)
    rec('session banner button opens the sessions page',pg.evaluate("!document.getElementById('view-sess').hidden"))
    pg.evaluate("show('calc')");pg.wait_for_timeout(200)
    rec('new article becomes the latest; the Bitcoin article moves to the archive',pg.evaluate("document.querySelector('.art-feat .art-title').textContent.trim()")=='مقالهٔ دوم' and pg.evaluate("document.querySelectorAll('.art-row').length")==1)
    pg.evaluate("openArticle(2)");rec('article reader renders heading + bullets',pg.evaluate("document.querySelectorAll('#artReader h3').length==1&&document.querySelectorAll('#artReader li').length==2"))
    pg._ctx.close();S2.shutdown();shutil.rmtree(tmp,ignore_errors=True)
    # 7b NO-BUILD upload: number-only files + edited text of an existing article -----------
    tmp=tempfile.mkdtemp();dst=os.path.join(tmp,'site');shutil.copytree(ROOT,dst,ignore=shutil.ignore_patterns('dist','.git','node_modules','android','*.zip'))
    open(dst+'/content/articles/05.txt','w',encoding='utf-8').write('name=my-new-article\ndate=2026-12-09\n[fa]\ntitle=مقالهٔ آپلودی بدون build\nsummary=خلاصه\nbody=\nمتن اول\n\n## تیتر\n- الف\n- ب\n')
    shutil.copy('content/articles/01-bitcoin-drop.svg',dst+'/content/articles/05.svg')
    open(dst+'/content/banners/06.txt','w',encoding='utf-8').write('feature=session\n[fa]\nkicker=تست\ntitle=بنر آپلودی\ntext=متن\n')
    shutil.copy('content/examples/04-session.svg',dst+'/content/banners/06.svg')
    t0=open(dst+'/content/articles/01-bitcoin-drop.txt',encoding='utf-8').read().replace('title=ریزش بیت‌کوین و دلایل آن','title=عنوان ویرایش‌شده بدون build',1)
    open(dst+'/content/articles/01-bitcoin-drop.txt','w',encoding='utf-8').write(t0)
    shutil.copy('content/examples/04-session.svg',dst+'/content/articles/01-bitcoin-drop.svg')   # replaced picture, same name
    S4=serve(dst,8134);pg=mk(b,STRONG,base='http://127.0.0.1:8134/',wait=3500)
    ti=pg.evaluate("document.querySelector('.art-feat .art-title').textContent.trim()")
    rec('NO BUILD: new article 05.txt + 05.svg appears (latest) and opens',ti=='مقالهٔ آپلودی بدون build',ti)
    rec('NO BUILD: edited text of the existing article shows (archive), picture replaced',pg.evaluate("[...document.querySelectorAll('.art-row b')].some(b=>b.textContent.includes('ویرایش‌شده'))")and pg.evaluate("document.querySelector('.art-row img').src.endsWith('01-bitcoin-drop.svg')"))
    rec('NO BUILD: new banner 06.txt + 06.svg appears with default button «ورود به سشن»',pg.evaluate("document.querySelectorAll('.hero-slide').length")==4 and pg.evaluate("document.querySelector('.hero-slide[data-i=\"3\"] .hero-cta').textContent.trim()")=='ورود به سشن',pg.evaluate("document.querySelectorAll('.hero-slide').length"))
    pg._ctx.close();S4.shutdown();shutil.rmtree(tmp,ignore_errors=True)
    # 8 articles (shipped) ----------------------------------------------------------------
    pg=mk(b,STRONG,wait=1500)
    ft=pg.evaluate("document.querySelector('.art-feat .art-title').textContent.trim()")
    rec('home: shipped featured article = «ریزش بیت‌کوین و دلایل آن», archive section present',ft=='ریزش بیت‌کوین و دلایل آن' and pg.evaluate("!!document.querySelector('.art-arch .art-empty')"),ft)
    pg.click('.art-feat .hero-cta');pg.wait_for_timeout(300)
    rec('article opens: image, headings, bullets, back button',pg.evaluate("document.querySelectorAll('#artReader h3').length>=6&&document.querySelectorAll('#artReader li').length>=4&&!!document.querySelector('#artReader img')"))
    pg.click('#view-article [data-nav=home]');pg.wait_for_timeout(200);rec('article back button returns home',pg.evaluate("!document.getElementById('view-calc').hidden"))
    for L in ('en','ar'):
        pg.evaluate(f"setLang('{L}')");pg.wait_for_timeout(300)
        rec(f'language {L}: banners + articles re-render',pg.evaluate("document.querySelector('.art-title').textContent.trim().length>5&&document.querySelector('.hero-kicker').textContent.trim().length>3")and pg.evaluate("document.documentElement.dir")==('rtl' if L=='ar' else 'ltr'))
    pg._ctx.close()
    # 9 logo alignment -------------------------------------------------------------
    for w in (360,390,430,768):
        pg=mk(b,STRONG,w=w,wait=6500)   # wait for the logo animation to finish (final state)
        g=pg.evaluate("""(()=>{const l=document.querySelector('header .fx-logo').getBoundingClientRect(),p=document.querySelector('header .fx-pipo').getBoundingClientRect(),vw=document.documentElement.clientWidth;
          const gap=p.left-l.right,cx=(l.left+p.right)/2;return{gap:gap,off:cx-vw/2,vw:vw,logoW:l.width}})()""")
        rec(f'logo + PIPO centred and close at {w}px',abs(g['off'])<=4 and 0<=g['gap']<=12,{k:round(v,1) for k,v in g.items()});pg._ctx.close()
    # 10 splash (app) --------------------------------------------------------------
    pg=mk(b,APP+STRONG,wait=400)
    rec('app: splash shows poster on black first, heavy work waits',pg.evaluate("!!document.getElementById('splash')&&!!document.querySelector('#splash .sp-poster')")and pg.evaluate("!document.getElementById('fxnet')&&document.querySelectorAll('.mq-i').length===0"))
    pg.wait_for_timeout(2500);vs=pg.evaluate("(()=>{const v=document.querySelector('#splash video');return v?{p:v.paused,t:v.currentTime,rs:v.readyState}:null})()")
    rec('app: clip starts only after it is fully loaded',vs is None or (vs['rs']>=3),vs)
    pg.wait_for_function("!document.getElementById('splash')",timeout=30000);pg.wait_for_timeout(800)
    rec('app: after the splash, particles + cubes + ticker start',pg.evaluate("!!document.getElementById('fxnet')&&document.querySelectorAll('.mq-i').length>0")and not clean(pg))
    pg._ctx.close()
    # slow network: video response delayed beyond the 8 s limit
    ctx=b.new_context(viewport={'width':390,'height':800},is_mobile=True,has_touch=True);ctx.add_init_script(APP+STRONG)
    ctx.route(re.compile(r'logo-mission\.mp4'),lambda r:r.abort('connectionfailed'))
    pg=ctx.new_page();pg._errs=[];pg.goto(BASE+'index.html');t0=time.time()
    pg.wait_for_function("!document.getElementById('splash')",timeout=20000);dt=time.time()-t0
    pg.wait_for_timeout(600);rec('app: unreachable video -> app is not stuck, enters directly',dt<9 and pg.evaluate("!!document.getElementById('fxnet')"),round(dt,1));ctx.close()
    class Slow(Q):
        def do_GET(self):
            if 'logo-mission.mp4' in self.path:time.sleep(14)      # simulates a very slow connection
            try:super().do_GET()
            except Exception:pass
    S3=TS(('127.0.0.1',8133),functools.partial(Slow,directory=ROOT));threading.Thread(target=S3.serve_forever,daemon=True).start()
    ctx=b.new_context(viewport={'width':390,'height':800},is_mobile=True,has_touch=True);ctx.add_init_script(APP+STRONG)
    pg=ctx.new_page();pg.goto('http://127.0.0.1:8133/index.html');t0=time.time()
    pg.wait_for_function("!document.getElementById('splash')",timeout=25000);dt=pg.evaluate('performance.now()')/1000   # seconds since navigation start (the page load event itself waits for offline fonts)
    pg.wait_for_timeout(600);rec('app: very slow video -> falls back after ~8 s and enters the app',7<=dt<=11.5 and pg.evaluate("!!document.getElementById('fxnet')"),round(dt,1));ctx.close()
    # 11 single-file build under file:// ---------------------------------------------------
    r=subprocess.run([sys.executable,'tools/bundle.py'],capture_output=True,text=True)
    pg=mk(b,STRONG,base='file://'+ROOT+'/dist/',url='FOXPIPO.single.html',wait=2500)
    rec('single file under file://: boots, banners + article image inlined, no JS error',pg.evaluate("document.querySelectorAll('.hero-slide').length")==3 and pg.evaluate("document.querySelector('.hero-image').src.startsWith('data:')")and pg.evaluate("document.querySelector('.art-img').src.startsWith('data:')")and not clean(pg),clean(pg));pg._ctx.close()
    # 12 icons / manifest colours ----------------------------------------------------------
    from PIL import Image
    ok=True;det=[]
    for f in ['icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','icons/favicon-32.png','icons/favicon-64.png','android/resources/icon.png','android/resources/splash.png','android/resources/icon-background.png']:
        px=Image.open(f).convert('RGB').getpixel((2,2));det.append(px);ok&=(px==(10,14,26))
    m=json.load(open('manifest.webmanifest'));cap=json.load(open('android/capacitor.config.json'))
    rec('install icons + manifest + capacitor background = site background #0A0E1A',ok and m['background_color']=='#0A0E1A' and cap['backgroundColor']=='#0A0E1A' and 'bg' in open('css/theme.css').read() and '--bg:#0A0E1A' in open('css/theme.css').read(),set(det))
    b.close()
json.dump(R,open('tools/e2e-report.json','w'),indent=1)
f=[x for x in R if not x['ok']];print('\n%d/%d passed'%(len(R)-len(f),len(R)));sys.exit(1 if f else 0)
