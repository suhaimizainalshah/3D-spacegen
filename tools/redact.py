"""Privacy (T4.2): blur faces in photos and 360s before sharing. Haar cascade on the image and on
horizontally shifted copies (so faces split by a 360 seam are still found). Lists what it blurred.
Usage: python3 tools/redact.py in.jpg out.jpg"""
import sys,os,cv2,numpy as np
C=cv2.CascadeClassifier(os.path.join(os.path.dirname(__file__),'models','haarcascade_frontalface_default.xml'))
def faces(img):
    h,w=img.shape[:2];k=1600/w;sm=cv2.resize(img,None,fx=k,fy=k);g=cv2.equalizeHist(cv2.cvtColor(sm,cv2.COLOR_BGR2GRAY));out=[]
    for shift in (0,sm.shape[1]//2):
        r=C.detectMultiScale(np.roll(g,shift,axis=1),1.08,6,minSize=(28,28))
        for x,y,fw,fh in (r if len(r) else []):out.append((((x-shift)%sm.shape[1])/k,y/k,fw/k,fh/k))
    return out
def main(src,dst):
    img=cv2.imread(src);h,w=img.shape[:2];fs=faces(img)
    for x,y,fw,fh in fs:
        pad=.6;x0,y0=int(x-fw*pad),int(max(0,y-fw*pad));x1,y1=int(x+fw*(1+pad)),int(min(h,y+fh*(1+pad*1.6)))
        for a,b in ((max(0,x0),min(w,x1)),)+(((x0%w),w),) if x0<0 else ((max(0,x0),min(w,x1)),):
            if b>a:img[y0:y1,a:b]=cv2.GaussianBlur(img[y0:y1,a:b],(0,0),max(8,fw/4))
    cv2.imwrite(dst,img,[cv2.IMWRITE_JPEG_QUALITY,88]);print(f'{os.path.basename(src)}: blurred {len(fs)} face region(s)');return len(fs)
if __name__=='__main__':main(*sys.argv[1:3])
