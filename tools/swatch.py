"""Material swatches from the person's own photos: crop, even out lighting, save a small texture.
The viewer mirrors it when tiling, so no seam fixing is needed. Usage:
python3 tools/swatch.py photo.jpg x0 y0 x1 y1 out.jpg"""
import sys,cv2,numpy as np
src,x0,y0,x1,y1,dst=sys.argv[1],*map(int,sys.argv[2:6]),sys.argv[6]
im=cv2.imread(src)[y0:y1,x0:x1].astype(np.float32)
blur=cv2.GaussianBlur(im,(0,0),max(im.shape[:2])/4)+1          # remove the photo's light fall-off
flat=np.clip(im/blur*blur.reshape(-1,3).mean(0),0,255).astype(np.uint8)
s=256/max(flat.shape[:2]);out=cv2.resize(flat,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
cv2.imwrite(dst,out,[cv2.IMWRITE_JPEG_QUALITY,86]);print(dst,out.shape[1],'x',out.shape[0])
