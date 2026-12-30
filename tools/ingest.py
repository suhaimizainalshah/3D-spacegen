"""Stage 1 ingest. Fixes orientation, strips ALL metadata (GPS included), classifies each file,
writes prepared/ and manifest.json. Usage: python3 tools/ingest.py <input dir> <out dir>"""
import sys, os, json, hashlib, subprocess, numpy as np
from PIL import Image, ImageOps
VID={'.mp4','.mov','.m4v','.avi','.mkv','.webm'}
def kind(im,name):
    w,h=im.size; a=np.asarray(im.convert('L').resize((256,128) if w>=h else (128,256)),float)
    if abs(w/h-2)<.02:
        q=a.shape[1]//2; corners=[a[:6,:6],a[:6,q-6:q],a[-6:,:6],a[-6:,q-6:q]]
        return 'pano-dual-fisheye' if max(c.mean() for c in corners)<25 else 'pano-equirect'
    rgb=np.asarray(im.convert('RGB').resize((128,128)),float); sat=(rgb.max(2)-rgb.min(2)).mean()
    g=a.ravel(); crisp=((g>225)|(g<70)).mean()        # drawings are mostly paper and ink, photos are mid-tones
    if (sat<14 and crisp>.8) or any(k in name.lower() for k in ('plan','floor-map','floorplan')): return 'plan'
    return 'photo'
def main(src,out):
    os.makedirs(f'{out}/prepared',exist_ok=True); man=[]
    for n in sorted(os.listdir(src)):
        p=f'{src}/{n}'; ext=os.path.splitext(n)[1].lower(); sha=hashlib.sha1(open(p,'rb').read()).hexdigest()[:12]
        if ext in VID: man.append({'id':f'v-{sha[:6]}','file':n,'kind':'video','sha1':sha}); continue
        try: im=Image.open(p)
        except Exception: man.append({'file':n,'kind':'skipped','reason':'not an image or video'}); continue
        gps=34853 in im.getexif(); im=ImageOps.exif_transpose(im).convert('RGB'); k=kind(im,n); i={'photo':'photo','plan':'plan','pano-equirect':'pano','pano-dual-fisheye':'pano'}[k]+'-'+sha[:6]
        if k=='photo': im.thumbnail((2048,2048))
        dst=f'{out}/prepared/{i}.jpg'; im.save(dst,quality=88)          # saved without EXIF: GPS gone
        if k=='pano-dual-fisheye':
            subprocess.run([sys.executable,os.path.join(os.path.dirname(__file__),'fisheye.py'),dst,f'{out}/prepared/{i}-equirect.jpg'],check=True)
        man.append({'id':i,'file':n,'kind':k,'size':list(im.size),'sha1':sha,'hadGPS':gps})
    json.dump(man,open(f'{out}/manifest.json','w'),indent=1)
    from collections import Counter; print(dict(Counter(m['kind'] for m in man)),'| GPS stripped from',sum(m.get('hadGPS',0) for m in man))
if __name__=='__main__': main(*sys.argv[1:3])
