"""Screenshot harness (T5.1): software WebGL in headless Chromium. Prints page errors, writes a contact sheet.
Usage: python3 tools/shoot.py dist/flat-66.html work/shots"""
import asyncio, sys, os
from playwright.async_api import async_playwright
from PIL import Image
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
SHOTS=[('model',"sg.setMode('model')"),('model-night',"sg.setNight(true)"),('plan',"sg.setNight(false);sg.setMode('plan')"),
 ('walk-main',"sg.setMode('walk');sg.walkTo(.6,4.2,0.15)"),('walk-sofa',"sg.walkTo(.7,3.3,-1.2)"),('walk-bed',"sg.walkTo(1.2,1.4,3.0)"),('walk-bath',"sg.walkTo(2.7,8.75,3.14)"),('tour',"sg.setMode('tour');sg.tour(.3)"),('pano',"sg.setMode('pano');sg.pano(0)"),
 ('pick',"sg.setMode('model');sg.pick('sofa')")]
async def main(page_path,out,mobile=False):
    os.makedirs(out,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(args=ARGS); vp={'width':390,'height':780} if mobile else {'width':1280,'height':800}
        pg=await b.new_page(viewport=vp,device_scale_factor=1); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:300]))
        await pg.goto('file://'+os.path.abspath(page_path))
        try: await pg.wait_for_function('window.sg&&sg.ready',timeout=60000)
        except Exception: print('not ready; errors:',errs); await b.close(); return
        files=[]
        for name,js in (SHOTS[:4]+SHOTS[-1:] if mobile else SHOTS):
            await pg.evaluate(js); await pg.wait_for_timeout(1800 if 'pano' in name else 700); f=f'{out}/{"m-" if mobile else ""}{name}.png'; await pg.screenshot(path=f); files.append(f)
        await b.close(); print('errors:',errs or 'none')
        ims=[Image.open(f).convert('RGB') for f in files]; w,h=ims[0].size; cols=3 if not mobile else 5; s=.5
        sheet=Image.new('RGB',(int(w*s)*cols,int(h*s)*((len(ims)+cols-1)//cols)),'white')
        for i,im in enumerate(ims): sheet.paste(im.resize((int(w*s),int(h*s))),(i%cols*int(w*s),i//cols*int(h*s)))
        sheet.save(f'{out}/{"m-" if mobile else ""}sheet.jpg',quality=80)
if __name__=='__main__': asyncio.run(main(sys.argv[1],sys.argv[2],'--mobile' in sys.argv))
