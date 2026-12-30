"""End-to-end test of Spacegen Studio in headless Chromium: draws rooms, adds doors and furniture,
opens 3D, checks the exported scene validates. Writes screenshots and a contact sheet.
Usage: python3 tools/test_studio.py [site/index.html] [work/studio-shots] [--mobile]"""
import asyncio,sys,os,json,subprocess
from playwright.async_api import async_playwright
from PIL import Image
page_path=sys.argv[1] if len(sys.argv)>1 and not sys.argv[1].startswith('--') else 'site/index.html'
out=sys.argv[2] if len(sys.argv)>2 and not sys.argv[2].startswith('--') else 'work/studio-shots';mobile='--mobile' in sys.argv
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def main():
    os.makedirs(out,exist_ok=True);shots=[];errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(args=ARGS);ctx=await b.new_context(viewport={'width':390,'height':800} if mobile else {'width':1360,'height':820},has_touch=mobile)
        pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        async def shot(n):
            f=f'{out}/{"m-" if mobile else ""}{len(shots):02d}-{n}.png';await pg.screenshot(path=f);shots.append(f)
        await pg.goto('file://'+os.path.abspath(page_path));await pg.wait_for_function('window.studio');await pg.wait_for_timeout(300)
        await shot('empty')
        box=await pg.locator('#plan').bounding_box()
        async def drag(x0,y0,x1,y1):
            await pg.mouse.move(box['x']+x0,box['y']+y0);await pg.mouse.down();await pg.mouse.move(box['x']+(x0+x1)/2,box['y']+(y0+y1)/2);await pg.mouse.move(box['x']+x1,box['y']+y1);await pg.mouse.up()
        await pg.click('text=Draw a room')
        W,H=box['width'],box['height'];cx,cy=W/2,H/2;f=min(1,W/560,H/420)
        await drag(cx-230*f,cy-170*f,cx+20*f,cy+130*f);await pg.wait_for_timeout(150);await shot('room-drawn')
        await pg.keyboard.press('Escape');await pg.keyboard.press('r');await drag(cx+27*f,cy-170*f,cx+190*f,cy-10*f);await pg.keyboard.press('Escape');await pg.keyboard.press('r');await drag(cx+27*f,cy-3*f,cx+190*f,cy+130*f);await pg.keyboard.press('Escape')
        await pg.evaluate("studio.fit()");s=await pg.evaluate("studio.scene");print('rooms',len(s['rooms']))
        # doors: click on walls through the API-free path (real clicks at wall midpoints)
        await pg.evaluate("studio.setStep('doors')")
        mids=await pg.evaluate("""(()=>{const S=studio.scene,b=document.querySelector('#plan').getBoundingClientRect();const vb=document.querySelector('#plan g').getAttribute('transform').match(/translate\\(([^ ]+) ([^)]+)\\) scale\\(([^)]+)\\)/).slice(1).map(Number);
          const s=([x,z])=>[vb[0]+x*vb[2],vb[1]+z*vb[2]];const r0=S.rooms[0].poly,r1=S.rooms[1].poly,r2=S.rooms[2].poly;
          const mid=(a,b)=>s([(a[0]+b[0])/2,(a[1]+b[1])/2]);return {win:mid(r0[0],r0[1]),door1:mid(r0[2],r0[3]),door2:mid(r1[2],r1[3]),win2:mid(r1[0],r1[1]),gap:mid(r2[3],r2[0])}})()""")
        await pg.keyboard.press('d');await pg.mouse.click(box['x']+mids['door1'][0],box['y']+mids['door1'][1])
        await pg.keyboard.press('d');await pg.mouse.click(box['x']+mids['door2'][0],box['y']+mids['door2'][1])
        await pg.keyboard.press('w');await pg.mouse.click(box['x']+mids['win'][0],box['y']+mids['win'][1])
        await pg.keyboard.press('w');await pg.mouse.click(box['x']+mids['win2'][0],box['y']+mids['win2'][1])
        await pg.keyboard.press('g');await pg.mouse.click(box['x']+mids['gap'][0],box['y']+mids['gap'][1])
        await pg.keyboard.press('Escape');await shot('doors')
        await pg.evaluate("studio.setStep('furniture')");await pg.evaluate("studio.select('room',studio.scene.rooms[0].id)")
        for name in ['Sofa','Coffee table','Rug','Television','Armchair']:
            await pg.click(f'.item:has-text("{name}")')
        await pg.evaluate("studio.select('room',studio.scene.rooms[1].id)")
        for name in ['Double bed','Wardrobe']:await pg.click(f'.item:has-text("{name}")')
        await pg.evaluate("studio.select('room',studio.scene.rooms[2].id)")
        for name in ['Bath','Toilet','Basin']:await pg.click(f'.item:has-text("{name}")')
        await shot('furniture')
        await pg.evaluate("studio.setStep('view')");await pg.wait_for_timeout(5000);await shot('3d')
        s=await pg.evaluate("studio.scene");json.dump(s,open(f'{out}/scene.json','w'));open(f'{out}/exported.html','w').write(await pg.evaluate('studio.exportPage()'))
        await b.close()
    v=subprocess.run(['node','tools/validate.mjs',f'{out}/scene.json'],capture_output=True,text=True);print(v.stdout.strip().splitlines()[-1])
    print('page errors:',errs or 'none')
    ims=[Image.open(f).convert('RGB') for f in shots];w,h=ims[0].size;s=.42 if not mobile else .5;cols=3 if not mobile else 6
    sheet=Image.new('RGB',(int(w*s)*cols,int(h*s)*((len(ims)+cols-1)//cols)),'white')
    for i,im in enumerate(ims):sheet.paste(im.resize((int(w*s),int(h*s))),(i%cols*int(w*s),i//cols*int(h*s)))
    sheet.save(f'{out}/{"m-" if mobile else ""}sheet.jpg',quality=78)
asyncio.run(main())
