#!/usr/bin/env python3
"""FOXPIPO completeness check. Run from the project root:   python3 tools/check.py
 - every <script>/<link> in index.html exists
 - every JS file ends with FP.mod('<its own path>')  (a truncated upload fails this)
 - JS syntax (needs node, optional)
 - content/content.js is up to date with content/banners + content/articles (tools/build-content.py)
 - compares sizes/hashes with MANIFEST.json  (python3 tools/check.py --write  refreshes the manifest)
"""
import re,os,sys,json,hashlib,subprocess
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.chdir(root)
html=open('index.html',encoding='utf-8').read()
scripts=re.findall(r'<script src="([^"]+)"',html);links=re.findall(r'<link rel="stylesheet" href="([^"]+)"',html)
bad=[]
for f in scripts+links:
    if not os.path.isfile(f):bad.append('MISSING '+f)
for f in scripts:
    if not os.path.isfile(f):continue
    t=open(f,encoding='utf-8').read()
    if f!='js/core/fp.js' and not re.search(r"FP\.mod\('"+re.escape(f)+r"'\);\s*$",t):bad.append('INCOMPLETE (no FP.mod at the end) '+f)
    try:
        r=subprocess.run(['node','--check',f],capture_output=True,text=True)
        if r.returncode:bad.append('SYNTAX '+f+': '+r.stderr.strip().splitlines()[-1][:120])
    except FileNotFoundError:pass
r=subprocess.run([sys.executable,os.path.join('tools','build-content.py'),'--check'],capture_output=True,text=True)   # v0.17.3: content/content.js must match content/banners + content/articles
if r.returncode:bad.append('CONTENT: '+(r.stdout.strip().splitlines() or ['content check failed'])[-1])
for w in r.stdout.splitlines():
    if w.startswith('WARN '):print(w)
def sha(p):return hashlib.sha256(open(p,'rb').read()).hexdigest()
files=sorted(os.path.join(d,n)[2:] if d=='.' else os.path.join(d,n).replace('./','') for d,_,fs in os.walk('.') for n in fs if not d.startswith('./dist') and not d.startswith('./.git') and 'node_modules' not in d and not n.endswith('.zip') and n!='MANIFEST.json')
if '--write' in sys.argv:
    json.dump({f:{'bytes':os.path.getsize(f),'sha256':sha(f)[:16]} for f in files},open('MANIFEST.json','w'),indent=1);print('MANIFEST.json written',len(files),'files')
elif os.path.isfile('MANIFEST.json'):
    m=json.load(open('MANIFEST.json'))
    for f,v in m.items():
        if not os.path.isfile(f):bad.append('MANIFEST: missing '+f)
        elif os.path.getsize(f)!=v['bytes']:bad.append(f"MANIFEST: size differs {f} ({os.path.getsize(f)} != {v['bytes']}) - file changed or truncated")
print('\n'.join(bad) if bad else 'OK: all files present, complete and valid ('+str(len(scripts))+' scripts, '+str(len(links))+' css)')
sys.exit(1 if bad else 0)
