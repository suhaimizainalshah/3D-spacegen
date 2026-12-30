"""Privacy check (deterministic, never deletes anything). Run before every push: `npm run privacy`.
FAILS if a file git would commit has GPS location data or looks like a 360 photo, or if a shareable
build contains the address, or if any committed text file contains a term listed in the git-ignored private/terms.txt. WARNS about personal photos and the address in files that will be committed."""
import os,sys,json,fnmatch,glob
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pats=[l.strip() for l in open(os.path.join(ROOT,'.gitignore')) if l.strip() and not l.startswith('#')]
def ignored(rel):
    parts=rel.split('/')
    for p in pats:
        q=p.strip('/') if p.startswith('/') else p.rstrip('/')
        if '/' in q:                                   # anchored path pattern, e.g. fixtures/*/private
            if any(fnmatch.fnmatch('/'.join(parts[:i]),q) for i in range(1,len(parts)+1)):return True
        elif any(fnmatch.fnmatch(x,q) for x in parts):return True
    return False
fails,warns,committed=[],[],[]
for d,_,fs in os.walk(ROOT):
    for f in fs:
        rel=os.path.relpath(os.path.join(d,f),ROOT).replace(os.sep,'/')
        if not ignored(rel):committed.append(rel)
photos=[]
for rel in committed:
    if not rel.lower().endswith(('.jpg','.jpeg','.png','.webp')):continue
    try:im=Image.open(os.path.join(ROOT,rel))
    except Exception:continue
    if 34853 in im.getexif():fails.append(f'{rel}: contains GPS location data (run tools/ingest.py, which strips it)')
    w,h=im.size
    if w>=2000 and abs(w/h-2)<.03:fails.append(f'{rel}: looks like a 360 photo outside a private/ folder')
    if '/photos' in rel or '/prepared/' in rel or rel.lower().endswith(('.jpg','.jpeg')) and 'examples/' in rel:photos.append(rel)
if photos:warns.append(f'{len(photos)} personal photos will be committed (e.g. {photos[0]}). This repository is public: move them into a private/ folder unless you mean to publish them.')
for sc in glob.glob(os.path.join(ROOT,'examples/*/scene.json'))+glob.glob(os.path.join(ROOT,'fixtures/*/scene.json')):
    s=json.load(open(sc));addr=(s.get('meta',{}).get('privacy') or {}).get('address')
    if not addr:continue
    rel=os.path.relpath(sc,ROOT)
    if rel.replace(os.sep,'/') in committed:warns.append(f'{rel}: holds the address "{addr}", so the repository will too.')
    for b in glob.glob(os.path.join(ROOT,'dist/shareable*.html')):
        if addr in open(b,encoding='utf8').read():fails.append(f'{os.path.relpath(b,ROOT)}: shareable build contains the address')
tf=os.path.join(ROOT,'private','terms.txt')
terms=[l.strip() for l in open(tf,encoding='utf8') if l.strip() and not l.startswith('#')] if os.path.exists(tf) else []
for rel in committed:
    if rel.lower().endswith(('.jpg','.jpeg','.png','.webp','.mp4','.onnx','.pyc')) or rel=='private/terms.txt':continue
    try:txt=open(os.path.join(ROOT,rel),encoding='utf8').read()
    except Exception:continue
    for t in terms:
        if t in txt:fails.append(f'{rel}: contains "{t}" from private/terms.txt')
for b in glob.glob(os.path.join(ROOT,'dist/shareable*.html')):
    txt=open(b,encoding='utf8').read()
    for t in terms:
        if t in txt:fails.append(f'{os.path.relpath(b,ROOT)}: shareable build contains "{t}"')
if not terms:warns.append('no private/terms.txt: add words that must never be committed (an address, a surname) to enable that check')
priv=[os.path.relpath(p,ROOT) for p in glob.glob(os.path.join(ROOT,'**/private/**/*'),recursive=True) if os.path.isfile(p)]
print(f'Privacy check: {len(committed)} files would be committed; {len(priv)} files kept out of git in private/ folders; {len(terms)} protected terms.')
for w in warns:print('  warn ',w)
for f in fails:print('  FAIL ',f)
print('✓ nothing private would be committed' if not fails else f'✗ {len(fails)} problem(s): nothing was changed or deleted; fix and re-run')
sys.exit(1 if fails else 0)
