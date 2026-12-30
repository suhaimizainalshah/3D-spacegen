"""Dual-fisheye -> equirectangular. Finds each lens circle from the black border and
searches lens field of view by minimising disagreement in the overlap band.
Usage: python3 tools/fisheye.py in.jpg out.jpg [--width 4096] [--fov 210|auto  (auto is unreliable in small rooms: parallax from near objects dominates the seam score)]"""
import sys, argparse, numpy as np, cv2
def circles(img):
    h,w=img.shape[:2]; out=[]
    for x0 in (0,w//2):
        g=cv2.cvtColor(img[:,x0:x0+w//2],cv2.COLOR_BGR2GRAY); m=g>18
        ys,xs=np.nonzero(m); 
        # robust extent: 0.2/99.8 percentiles ignore stray bright pixels
        l,r=np.percentile(xs,[.2,99.8]); t,b=np.percentile(ys,[.2,99.8])
        out.append(((l+r)/2+x0,(t+b)/2,((r-l)+(b-t))/4))
    return out
def maps(W,H,c,fov,back):
    lon=(np.arange(W)+.5)/W*2*np.pi-np.pi; lat=np.pi/2-(np.arange(H)+.5)/H*np.pi
    lon,lat=np.meshgrid(lon,lat); x=np.cos(lat)*np.sin(lon); y=np.sin(lat); z=np.cos(lat)*np.cos(lon)
    if back: x,z=-x,-z
    th=np.arccos(np.clip(z,-1,1)); ph=np.arctan2(y,x); r=th/(np.radians(fov)/2)*c[2]
    return (c[0]+r*np.cos(ph)).astype(np.float32),(c[1]-r*np.sin(ph)).astype(np.float32),th
def render(img,W,fov,cs):
    H=W//2; out=[];ths=[]
    for i,back in ((0,False),(1,True)):
        mx,my,th=maps(W,H,cs[i],fov,back); out.append(cv2.remap(img,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)); ths.append(th)
    return out,ths
def score(img,fov,cs):
    (f,b),(tf,tb)=render(img,512,fov,cs); band=(np.abs(tf-np.pi/2)<np.radians(4))
    return float(np.abs(f.astype(float)-b.astype(float))[band].mean())
def main():
    a=argparse.ArgumentParser(); a.add_argument('src'); a.add_argument('dst'); a.add_argument('--width',type=int,default=4096); a.add_argument('--fov',default='210'); o=a.parse_args()
    img=cv2.imread(o.src); cs=circles(img); small=cv2.resize(img,(img.shape[1]//4,img.shape[0]//4),interpolation=cv2.INTER_AREA); css=[(x/4,y/4,r/4) for x,y,r in cs]
    if o.fov=='auto':
        coarse=min(range(184,241,4),key=lambda f:score(small,f,css)); fov=min(np.arange(coarse-4,coarse+4.1,.5),key=lambda f:score(small,f,css))
    else: fov=float(o.fov)
    (f,b),(tf,tb)=render(img,o.width,fov,cs)
    band=np.abs(tf-np.pi/2)<np.radians(4); ok=band&(f.sum(2)>30)&(b.sum(2)>30)
    gain=(f[ok].astype(float).mean(0)+1)/(b[ok].astype(float).mean(0)+1); b=np.clip(b*np.sqrt(gain),0,255); f=np.clip(f/np.sqrt(gain),0,255)  # meet exposures halfway
    w=np.clip((tb-tf)/np.radians(6)+.5,0,1)[...,None]   # 6-degree feathered seam
    eq=(f*w+b*(1-w)).astype(np.uint8); cv2.imwrite(o.dst,eq,[cv2.IMWRITE_JPEG_QUALITY,88])
    print(f'{o.src}: circles {[tuple(round(v) for v in c) for c in cs]} fov {fov:.1f} seam {score(small,fov,css):.1f}')
if __name__=='__main__': main()
