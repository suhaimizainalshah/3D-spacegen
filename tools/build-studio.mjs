// Builds site/index.html (Spacegen Studio, one self-contained file) and site/demo.html (the demo flat).
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {execFileSync} from 'child_process';
const root=path.dirname(fileURLToPath(import.meta.url))+'/..',r=f=>fs.readFileSync(`${root}/${f}`,'utf8');
const P={basis:'confirmed',src:['demo'],conf:1};
const room=(id,name,poly,floor,extra={})=>({id,name,poly,height:2.5,floor,wallColour:'#ece8de',prov:P,...extra});
const op=(id,type,a,b,extra={})=>({id,type,a,b,sill:type==='window'?.85:0,head:type==='window'?2.1:2.03,prov:P,...extra});
const ob=(id,type,name,roomId,pos,size,layer,extra={})=>({id,type,name,room:roomId,pos,size,layer,prov:P,...extra});
const base=name=>({spacegen:'1.0',meta:{name,height:2.5,scale:{basis:'confirmed',plusMinus:.05,note:'Example'}},sources:[{id:'demo',kind:'model'}]});
const studioFlat={...base('Studio flat'),
 rooms:[room('main','Main room',[[0,0],[5.2,0],[5.2,4.2],[0,4.2]],'wood',{floorColour:'#b38b5d'}),room('bathroom','Bathroom',[[5.3,0],[7.1,0],[7.1,2.1],[5.3,2.1]],'tile',{wall:'tile',wallColour:'#dfe3e0',floorColour:'#d9d6cf'}),room('hall','Hall',[[5.3,2.2],[7.1,2.2],[7.1,4.2],[5.3,4.2]],'wood',{floorColour:'#b38b5d'})],
 openings:[op('win','window',[1.2,0],[4,0]),op('arch','opening',[5.25,2.7],[5.25,3.6]),op('door-bath','door',[5.6,2.15],[6.35,2.15],{swing:'left'}),op('front-door','front-door',[6.1,4.2],[7,4.2],{swing:'right'})],
 objects:[ob('bed','bed','Double bed','main',[4.45,1.05],[1.4,.45,2],'furniture',{rot:-90,colour:'#7a5a3c',colour2:'#b7c4b0'}),ob('sofa','sofa','Sofa','main',[.46,2.4],[1.8,.85,.9],'furniture',{rot:90,colour:'#5f6b73'}),
  ob('kitchen','kitchen','Kitchen units','main',[1.5,3.9],[2.4,.9,.6],'fixture',{rot:180,colour:'#e8e4da',colour2:'#a7794a'}),ob('table','table','Table','main',[2.4,1.6],[.8,.75,.8],'furniture',{colour:'#c9a46a'}),
  ob('wardrobe','wardrobe','Wardrobe','main',[4.6,3.9],[1,2.1,.6],'furniture',{rot:180,colour:'#f1efe9'}),ob('bath','bath','Bath','bathroom',[6.2,.37],[1.7,.55,.72],'fixture'),ob('wc','wc','Toilet','bathroom',[6.8,1.5],[.38,.8,.6],'fixture',{rot:-90}),ob('basin','basin','Basin','bathroom',[5.52,1.4],[.5,.85,.4],'fixture',{rot:90})]};
const single={...base('Single room'),rooms:[room('room','Room',[[0,0],[4,0],[4,3.5],[0,3.5]],'carpet',{floorColour:'#a59a88'})],openings:[op('win','window',[1,0],[3,0]),op('front-door','front-door',[.3,3.5],[1.1,3.5],{swing:'left'})],objects:[]};
const demo=JSON.parse(r('examples/demo-one-bed/scene.json'));
const embed={template:r('viewer/index.html'),css:r('viewer/style.css'),app:r('viewer/app.js'),three:r('node_modules/three/build/three.min.js'),
 templates:{one:{label:'One-bedroom flat',scene:demo},studio:{label:'Studio flat',scene:studioFlat},room:{label:'Single room',scene:single}}};
const safe=JSON.stringify(embed).replace(/<\//g,'<\\/').replace(/<!--/g,'<\\!--');
let h=r('studio/index.html');const put=(k,v)=>{h=h.split(k).join(v)};put('/*STUDIO_CSS*/',r('studio/studio.css'));put('/*EMBED*/',safe);put('/*STUDIO_JS*/',r('studio/studio.js'));
fs.mkdirSync(`${root}/site`,{recursive:true});fs.writeFileSync(`${root}/site/index.html`,h);
execFileSync('node',[`${root}/tools/build.mjs`,'examples/demo-one-bed'],{stdio:'pipe'});fs.copyFileSync(`${root}/dist/demo-flat.html`,`${root}/site/demo.html`);
console.log(`built site/index.html ${(h.length/1e6).toFixed(1)} MB (Studio) and site/demo.html`);
