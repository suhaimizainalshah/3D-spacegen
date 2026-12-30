"""Stage 2 video keyframes: scene-change candidates, then keep the sharpest per time window.
Usage: python3 tools/keyframes.py video.mp4 outdir [--max 40]"""
import sys, os, glob, subprocess, cv2, argparse
a=argparse.ArgumentParser(); a.add_argument('video'); a.add_argument('out'); a.add_argument('--max',type=int,default=40); o=a.parse_args()
os.makedirs(o.out,exist_ok=True); tmp=f'{o.out}/_c'; os.makedirs(tmp,exist_ok=True)
subprocess.run(['ffmpeg','-loglevel','error','-y','-i',o.video,'-vf',"fps=4,scale='min(1920,iw)':-2",'-q:v','3',f'{tmp}/%05d.jpg'],check=True)
fr=sorted(glob.glob(f'{tmp}/*.jpg')); sharp=lambda f:cv2.Laplacian(cv2.imread(f,0),cv2.CV_64F).var()
step=max(1,len(fr)//o.max); keep=[max(fr[i:i+step],key=sharp) for i in range(0,len(fr),step)][:o.max]
for k,f in enumerate(keep): os.replace(f,f'{o.out}/frame-{k:03d}.jpg')
for f in glob.glob(f'{tmp}/*'): os.remove(f)
os.rmdir(tmp); print(f'{len(keep)} sharp frames from {len(fr)} candidates')
