// Builds one self-contained HTML viewer from a fixture folder holding scene.json (+ media/).
import fs from 'fs'; import path from 'path';import {fileURLToPath} from 'url';
const cfg0=(()=>{try{return JSON.parse(fs.readFileSync(new URL('../spacegen.config.json',import.meta.url),'utf8'))}catch{return{}}})();
const dir=(process.argv[2]&&!process.argv[2].startsWith('--'))?process.argv[2]:(cfg0.fixture||'examples/demo-one-bed'), share=process.argv.includes('--shareable'), root=path.dirname(fileURLToPath(import.meta.url))+'/..';
const S=JSON.parse(fs.readFileSync(`${dir}/scene.json`,'utf8')); const media={};
const cfgFile=`${root}/spacegen.config.json`,cfg=fs.existsSync(cfgFile)?JSON.parse(fs.readFileSync(cfgFile,'utf8')):{};
const want360=process.argv.includes('--no-360')?false:process.argv.includes('--with-360')?true:cfg.include360!==false;
const withPanos=process.argv.includes('--with-panos')&&want360;
const hadPanos=(S.panos||[]).length>0;if(!want360&&!share)S.panos=[];
if(share){delete S.meta.privacy;S.meta.subtitle='A home, rebuilt from photos';if(!withPanos)S.panos=[];S.sources=S.sources.map(s=>({id:s.id,kind:s.kind,...(s.kind==='pano'&&withPanos?{file:s.file}:{})}))}
for(const p of S.panos||[]){const s=S.sources.find(x=>x.id===p.src);if(share){const o=`${dir}/${s.file}`,rd=`${dir}/${path.dirname(s.file)}/redacted/${path.basename(s.file)}`;if(fs.existsSync(o)&&fs.existsSync(rd)&&fs.statSync(o).mtimeMs>fs.statSync(rd).mtimeMs)console.warn(`  warning: ${path.basename(rd)} is older than its original; re-run tools/redact.py before sharing`)}const f=share?`${dir}/${path.dirname(s.file)}/redacted/${path.basename(s.file)}`:`${dir}/${s.file}`;if(!fs.existsSync(f)){console.warn(`  skipping 360 ${p.id}: ${path.relative(root,f)} not found${share?' (run tools/redact.py to make face-blurred copies)':''}`);continue}media[p.src]='data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64')}
for(const t of S.textures||[]){const f=`${dir}/${t.file}`;if(fs.existsSync(f))media['tex:'+t.id]='data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64')}
const r=f=>fs.readFileSync(`${root}/${f}`,'utf8'), esc=s=>s.replace(/</g,'\\u003c');
const search=`An interactive 3D model of ${share?'a home':S.meta.name}, generated from a floor plan and photos, with an orbiting cutaway model, a labelled floor plan, a first-person walk${S.panos?.length?' and 360-degree photos':''}. Tap any object to see what it is and how confident the estimate is. Also a virtual tour, dollhouse view or digital twin.`;
let h=r('viewer/index.html');
const put=(k,v)=>{h=h.split(k).join(v)};
put('/*TITLE*/',(share?'A home':S.meta.name)+', in three dimensions');put('/*SEARCH*/',search);put('/*CSS*/',r('viewer/style.css'));
put('/*THREE*/',r('node_modules/three/build/three.min.js'));S.panos=(S.panos||[]).filter(p=>media[p.src]);put('/*SCENE*/',esc(JSON.stringify(S)));put('/*MEDIA*/',JSON.stringify(media));put('/*APP*/',r('viewer/app.js'));
fs.mkdirSync(`${root}/dist`,{recursive:true});const slug=S.meta.name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
const out=`${root}/dist/${share?(S.panos.length?'shareable-360':'shareable'):slug+(hadPanos&&!S.panos.length?'-no360':'')}.html`;fs.writeFileSync(out,h);console.log(`built ${path.relative(root,out)} ${(h.length/1e6).toFixed(1)} MB`+(share?` (no address; ${S.panos.length?'360s with faces blurred':'no 360s'})`:''));
