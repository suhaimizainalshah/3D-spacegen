"""Walkthrough video (T4.3): renders the viewer's tour frame by frame in headless Chromium, in batches
that each finish inside a 300 s command limit, then joins them with ffmpeg.
Usage: python3 tools/film.py dist/x.html work/film --fps 12 [--batch 0 --batches 3] | --join out.mp4 | --preview"""
import asyncio,sys,os,argparse,subprocess,glob
from playwright.async_api import async_playwright
a=argparse.ArgumentParser();a.add_argument('page');a.add_argument('out');a.add_argument('--fps',type=int,default=12);a.add_argument('--batch',type=int,default=0);a.add_argument('--batches',type=int,default=1)
a.add_argument('--join');a.add_argument('--preview',action='store_true');a.add_argument('--w',type=int,default=1280);a.add_argument('--h',type=int,default=720);o=a.parse_args()
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def render():
    os.makedirs(o.out,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(args=ARGS);pg=await b.new_page(viewport={'width':o.w,'height':o.h})
        await pg.goto('file://'+os.path.abspath(o.page));await pg.wait_for_function('window.sg&&sg.ready',timeout=60000)
        await pg.evaluate("sg.setMode('tour')");await pg.add_style_tag(content="#modes,#tools,#block,#film div{display:none!important}#film{bottom:28px!important}")
        n=10 if o.preview else round((await pg.evaluate('sg.tourLength()'))*o.fps);lo,hi=(0,n) if o.preview else (o.batch*n//o.batches,(o.batch+1)*n//o.batches)
        for i in range(lo,hi):
            await pg.evaluate(f'sg.tour({i/max(1,n-1)})');await pg.wait_for_timeout(30);await pg.screenshot(path=f'{o.out}/{i:05d}.jpg',type='jpeg',quality=88)
        await b.close();print(f'frames {lo}-{hi-1} of {n}')
if o.join:
    subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate',str(o.fps),'-i',f'{o.out}/%05d.jpg','-vf',f'minterpolate=fps={o.fps*2}:mi_mode=blend,format=yuv420p','-c:v','libx264','-crf','20','-movflags','+faststart',o.join],check=True);print('wrote',o.join)
else: asyncio.run(render())
