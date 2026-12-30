// Spacegen viewer: builds everything from window.SCENE (scene.json v1). Draws only what the scene says.
(()=>{
let night=false;
const KEY='spacegen-edit:'+window.SCENE.meta.name;try{const e=window.SPACEGEN_PREVIEW?null:localStorage.getItem(KEY);if(e){window.SCENE=JSON.parse(e);window.EDITED=true}}catch(e){}
const S=window.SCENE,MEDIA=window.MEDIA||{},H=S.meta.height,$=q=>document.querySelector(q),V=(x,y,z)=>new THREE.Vector3(x,y,z),D2R=Math.PI/180;
const cv=$('#c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(Math.min(devicePixelRatio,2));
R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),root=new THREE.Group();scene.add(root);
const pcam=new THREE.PerspectiveCamera(45,1,.05,200),ocam=new THREE.OrthographicCamera(-1,1,1,-1,.1,100);let cam=pcam;
// ---------- geometry helpers
const area=p=>Math.abs(p.reduce((t,[x,z],i)=>{const[a,b]=p[(i+1)%p.length];return t+x*b-a*z},0))/2;
const inside=([x,z],p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c};
const centroid=p=>{let x=0,z=0,a=0;p.forEach(([x0,z0],i)=>{const[x1,z1]=p[(i+1)%p.length],f=x0*z1-x1*z0;a+=f;x+=(x0+x1)*f;z+=(z0+z1)*f});return[x/(3*a),z/(3*a)]};
const segDist=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L));return[Math.hypot(a[0]+t*dx-p[0],a[1]+t*dz-p[1]),t]};
const bb=S.rooms.flatMap(r=>r.poly).reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[1e9,1e9,-1e9,-1e9]);
const CX=(bb[0]+bb[2])/2,CZ=(bb[1]+bb[3])/2,SPAN=Math.max(bb[2]-bb[0],bb[3]-bb[1]);
// ---------- procedural textures (no remote images)
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
function tex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t}
const speck=(g,w,h,n,cols,s)=>{for(let i=0;i<n;i++){g.fillStyle=cols[i%cols.length];g.fillRect(rnd()*w,rnd()*h,.6+rnd()*s,.6+rnd()*s)}};
const shade=(hex,f)=>{const c=new THREE.Color(hex);c.offsetHSL(0,0,f);return'#'+c.getHexString()};
const T={
 carpet:c=>tex(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);speck(g,w,h,9000,[shade(c,-.06),shade(c,.05),shade(c,-.02)],1.6)},[3,3]),
 tile:c=>tex(256,256,(g,w,h)=>{g.fillStyle=shade(c,-.12);g.fillRect(0,0,w,h);for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.fillStyle=shade(c,(rnd()-.5)*.04);g.fillRect(x*128+2,y*128+2,124,124);speck(g,124,124,0,[],1)}speck(g,w,h,2500,[shade(c,-.07),shade(c,.04)],2)},[1,1]),
 wood:c=>tex(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);for(let i=0;i<70;i++){g.strokeStyle=shade(c,(rnd()-.5)*.12);g.lineWidth=.5+rnd()*1.5;g.beginPath();const y=rnd()*h;g.moveTo(0,y);g.bezierCurveTo(w*.3,y+rnd()*6-3,w*.6,y+rnd()*6-3,w,y);g.stroke()}},[1,1]),
 paint:c=>tex(128,128,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);speck(g,w,h,1500,[shade(c,-.015),shade(c,.015)],1.2)},[2,2]),
 check:(a,b)=>tex(128,256,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.globalAlpha=.55;g.fillStyle=b;for(let i=0;i<w;i+=32)g.fillRect(i+12,0,3,h);for(let j=0;j<h;j+=32)g.fillRect(0,j+12,w,3)},[1,2]),
 leaf:(a,b)=>tex(256,256,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.fillStyle=b;for(let i=0;i<120;i++){g.beginPath();g.ellipse(rnd()*w,rnd()*h,3+rnd()*5,1.5+rnd()*2,rnd()*3,0,7);g.fill()}},[2,2]),
 map:c=>tex(512,300,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.strokeStyle='#c9a44a';g.lineWidth=1;for(let i=0;i<260;i++){g.beginPath();g.moveTo(rnd()*w,rnd()*h);g.lineTo(rnd()*w,rnd()*h);g.globalAlpha=.25;g.stroke()}g.globalAlpha=1;g.fillStyle='#8fbf6a';for(let i=0;i<9;i++)g.fillRect(rnd()*w,rnd()*h,20+rnd()*40,14+rnd()*24);g.strokeStyle='#4f8fc9';g.lineWidth=9;g.beginPath();g.moveTo(0,h*.75);g.bezierCurveTo(w*.3,h*.4,w*.55,h*.95,w,h*.45);g.stroke()}),
};
const M=(o)=>new THREE.MeshStandardMaterial({roughness:.8,...o}),cache={};
// textures cut from the person's photos; size = metres per tile, so repeats follow real dimensions
const TX=Object.fromEntries((S.textures||[]).map(t=>[t.id,t]));
function photoTex(id,w,h){const t=TX[id],d=MEDIA['tex:'+id];if(!t||!d)return null;const x=new THREE.TextureLoader().load(d,()=>dirty=3);x.colorSpace=THREE.SRGBColorSpace;x.wrapS=x.wrapT=THREE.MirroredRepeatWrapping;x.anisotropy=4;x.repeat.set(Math.max(.2,w/t.size[0]),Math.max(.2,h/t.size[1]));return x}
const pmat=(id,w,h,r=.9,fallback='#cccccc')=>{const x=photoTex(id,w,h);return x?M({color:'#ffffff',map:x,roughness:r}):mat(fallback,r)};
const mat=(c,r=.8,extra)=>{const k=c+r+(extra?JSON.stringify(Object.keys(extra)):'');return extra?M({color:c,roughness:r,...extra}):(cache[k]||(cache[k]=M({color:c,roughness:r})))};
const box=(p,w,h,d,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y+h/2,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const cyl=(p,r1,r2,h,m,x,y,z,s=16)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,s),m);o.position.set(x,y+h/2,z);o.castShadow=true;p.add(o);return o};
const rbox=(p,w,h,d,r,m,x=0,y=0,z=0)=>{const s=new THREE.Shape(),a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,1.5*Math.PI);s.absarc(a,-b,r,1.5*Math.PI,2*Math.PI);
 const g=new THREE.ExtrudeGeometry(s,{depth:d-2*Math.min(r,d/2.2),bevelEnabled:true,bevelSize:Math.min(r,d/2.2),bevelThickness:Math.min(r,d/2.2),bevelSegments:3,curveSegments:5});g.center();const o=new THREE.Mesh(g,m);o.position.set(x,y+h/2,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const white=mat('#f3f1ec',.5),steel=mat('#b8bcbf',.3,{metalness:.8}),dark=mat('#222',.6),porcelain=mat('#f7f7f4',.15);
// ---------- furniture library: origin at floor centre, front faces +z, size [w,h,d]
const LIB={
 box(g,w,h,d,c){box(g,w,h,d,mat(c||'#cfc8b8'))},
 wardrobe(g,w,h,d,c){const m=mat(c||'#f2f0ea',.5);box(g,w,h,d-.02,m,0,0,-.01);const n=Math.max(1,Math.round(w/.5));for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n;box(g,w/n-.012,h-.06,.02,m,x,.03,d/2-.01);cyl(g,.014,.014,.02,white,x+(i%2?-1:1)*(w/n/2-.06),h*.48,d/2+.01,8).rotation.x=Math.PI/2}},
 cabinet(g,w,h,d,c){LIB.wardrobe(g,w,h,d,c)},
 sofa(g,w,h,d,c,o){const m=o.texture?pmat(o.texture,w,d,.95):mat(c||'#6b6f5a',.95),th=o.params?.throw?pmat(o.params.throw,w*.5,d,1):null;rbox(g,w,.42,d,.05,m,0,0,0);rbox(g,w,h-.42,.2,.06,m,0,.42,-d/2+.1);rbox(g,.16,.22,d,.05,m,-w/2+.08,.42,0);rbox(g,.16,.22,d,.05,m,w/2-.08,.42,0);rbox(g,w*.45,.14,d-.26,.05,th||mat(shade(c||'#6b6f5a',.05),.95),-w*.24,.42,.08);rbox(g,w*.45,.14,d-.26,.05,th||mat(shade(c||'#6b6f5a',-.03),.95),w*.24,.42,.08);if(th){const b=rbox(g,w-.3,h-.42+.02,.05,.025,th,0,.42,-d/2+.21);b.rotation.x=-.08}},
 table(g,w,h,d,c){const m=mat(c||'#b98a52',.6,{map:T.wood(c||'#b98a52')});box(g,w,.035,d,m,0,h-.035,0);for(const[x,z]of[[-1,-1],[1,-1],[-1,1],[1,1]])box(g,.04,h-.035,.04,m,x*(w/2-.05),0,z*(d/2-.05))},
 desk(g,w,h,d,c){LIB.table(g,w,h,d,c)},
 drawers(g,w,h,d,c,o){const m=mat(c||'#c9a46a',.6,{map:T.wood(c||'#c9a46a')}),n=o.params?.drawers||4;box(g,w,h,d-.02,m,0,0,-.01);for(let i=0;i<n;i++){const y=.04+i*(h-.06)/n;box(g,w-.03,(h-.06)/n-.012,.02,m,0,y,d/2-.01);box(g,.14,.012,.012,dark,0,y+(h-.06)/n*.75,d/2+.006)}},
 chair(g,w,h,d,c){const m=mat(c||'#b98a52',.6);box(g,w,.04,d,m,0,.44,0);box(g,w,.3,.03,m,0,.52,-d/2+.02);for(const[x,z]of[[-1,-1],[1,-1],[-1,1],[1,1]])cyl(g,.015,.015,.44,m,x*(w/2-.04),0,z*(d/2-.04),6)},
 armchair(g,w,h,d,c,o){const m=o.texture?pmat(o.texture,w,d,1):mat(c||'#7f9386',1);rbox(g,w,.12,d,.04,m,0,.4,0);const b=rbox(g,w,h-.45,.1,.04,m,0,.48,-d/2+.06);b.rotation.x=-.15;for(const[x,z]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const l=cyl(g,.012,.016,.4,mat('#c8a575',.5),x*(w/2-.07),0,z*(d/2-.07),6);l.rotation.set(z*.12,0,-x*.12)}},
 tv(g,w,h,d){box(g,w,h,d,dark);const s=box(g,w-.02,h-.02,.002,mat('#0b0f14',.15),0,.01,d/2+.001);s.castShadow=false},
 bed(g,w,h,d,c,o){const fr=mat(c||'#8a5a32',.55,{map:T.wood(c||'#8a5a32')});box(g,w+.06,.3,d+.06,fr,0,0,0);box(g,w+.06,.75,.06,fr,0,0,-d/2-.03);box(g,w+.06,.42,.06,fr,0,0,d/2+.03);
  rbox(g,w,.2,d,.06,mat('#d9d5d2',.9),0,.3,0);const dv=rbox(g,w+.04,.12,d*.62,.06,mat('#ffffff',.95,{map:T.leaf(o.colour2||'#9fae8c','#f2efe6')}),0,.46,d*.17);dv.rotation.z=.02;
  for(const x of[-w/4,w/4])rbox(g,w/2-.08,.13,.38,.06,mat('#f2ece2',.95),x,.48,-d/2+.26)},
 frame(g,w,h,d,c,o){box(g,w,h,d+.01,dark);const p=box(g,w-.04,h-.04,.002,M({map:/map/i.test(o.name)?T.map(c||'#b9c3a2'):null,color:/map/i.test(o.name)?'#fff':(c||'#c7b49a'),roughness:.7}),0,.02,d/2+.006);p.castShadow=false},
 curtain(g,w,h,d,c,o){const t=o.texture?photoTex(o.texture,w,h):o.colour2?T.check(c,o.colour2):null,m=mat(t?'#ffffff':(c||'#d8cdb9'),.95,t?{map:t,side:THREE.DoubleSide}:{side:THREE.DoubleSide});const n=Math.max(6,Math.round(w*14)),geo=new THREE.PlaneGeometry(w,h,n*4,1),p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)/w*n*Math.PI*2)*.035);geo.computeVertexNormals();const o2=new THREE.Mesh(geo,m);o2.position.y=h/2+(H-h-.08);o2.castShadow=true;g.add(o2);box(g,w+.1,.025,.025,steel,0,H-.1,-.03)},
 rug(g,w,h,d,c,o){const t=o.texture?photoTex(o.texture,w,d):o.colour2?tex(256,256,(x,W,Hh)=>{x.fillStyle=c;x.fillRect(0,0,W,Hh);for(let i=0;i<60;i++){x.fillStyle=o.colour2;x.globalAlpha=.25;x.beginPath();x.ellipse(rnd()*W,rnd()*Hh,10+rnd()*30,6+rnd()*18,rnd()*3,0,7);x.fill()}}):T.carpet(c);t.repeat?.set(1,1);
  const r=box(g,w,.015,d,mat('#ffffff',1,{map:t}),0,.002,0);r.castShadow=false},
 suitcase(g,w,h,d,c){const m=mat(c||'#1f2c4f',.35);rbox(g,w,h,d,.04,m,0,.03,0);for(let i=-2;i<=2;i++)box(g,.012,h-.06,.006,mat(shade(c||'#1f2c4f',-.05),.35),i*w/6,.06,d/2+.003);for(const x of[-1,1])cyl(g,.025,.025,.03,dark,x*(w/2-.05),0,d/2-.05,8).rotation.z=Math.PI/2},
 bear(g,w,h,d,c){const m=mat(c||'#b97a3e',1),s=(r,x,y,z)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),m);o.position.set(x,y,z);o.castShadow=true;g.add(o)};s(w*.42,0,h*.32,0);s(w*.3,0,h*.78,.01);s(w*.1,-w*.22,h*.98,0);s(w*.1,w*.22,h*.98,0);s(w*.13,-w*.38,h*.35,.05);s(w*.13,w*.38,h*.35,.05)},
 clothes(g,w,h,d,c){const cols=[c||'#c86a2e','#2b3348','#6a6f58','#8a7a62'],n=Math.max(2,Math.round(w/.2));for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n,ch=h*(.75+rnd()*.25),geo=new THREE.CylinderGeometry(.09,.2,ch,10,4,true),p=geo.attributes.position;
  for(let k=0;k<p.count;k++){const y=p.getY(k)/ch+.5;p.setZ(k,p.getZ(k)*(.35+.25*y));p.setX(k,p.getX(k)*(1+.15*Math.sin(k)))}geo.computeVertexNormals();const o=new THREE.Mesh(geo,mat(cols[i%4],1,{side:THREE.DoubleSide}));o.position.set(x,h-ch/2,(i%2)*.04);o.castShadow=true;g.add(o)}},
 shelf(g,w,h,d,c){box(g,w,h,d,mat(c||'#d8b98a',.6))},
 stool(g,w,h,d,c){const m=mat(c||'#1d1d1d',.4);cyl(g,w/2,w/2,.06,m,0,h-.06,0,20);cyl(g,.025,.025,h-.06,steel,0,0,0,8);cyl(g,w/2*.8,w/2*.8,.02,m,0,0,0,20)},
 rack(g,w,h,d,c){const m=mat(c||'#ede8dc',.5);for(let y=.05;y<h;y+=h/4)box(g,w,.01,d,m,0,y,0);for(const x of[-1,1])for(const z of[-1,1])box(g,.012,h,.012,m,x*w/2,0,z*d/2)},
 crate(g,w,h,d,c){const m=mat(c||'#6e7175',.9);for(let i=0;i<3;i++){box(g,w,h/3-.012,.012,m,0,i*h/3,d/2);box(g,w,h/3-.012,.012,m,0,i*h/3,-d/2);box(g,.012,h/3-.012,d,m,-w/2,i*h/3,0);box(g,.012,h/3-.012,d,m,w/2,i*h/3,0)}box(g,w,.01,d,m);
  const f=new THREE.Mesh(new THREE.IcosahedronGeometry(.13,1),mat('#d9a7a0',1));f.position.set(0,h+.08,0);f.scale.y=.8;g.add(f)},
 kitchen(g,w,h,d,c,o){const u=mat(c||'#ece3cc',.45),top=o.params?.top?pmat(o.params.top,d,w,.5):mat(o.colour2||'#b9894f',.5,{map:T.wood(o.colour2||'#b9894f')});box(g,w,h-.04,d-.02,u,0,0,-.01);box(g,w+.02,.04,d+.02,top,0,h-.04,0);
  const n=Math.round(w/.6);for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n;box(g,w/n-.012,h-.12,.02,u,x,.08,d/2-.01);box(g,.012,.14,.012,steel,x+w/n/2-.07,h*.55,d/2+.01)}
  box(g,.5,.02,.42,steel,-w/2+.4,h,0);const t=cyl(g,.012,.012,.3,steel,-w/2+.4,h,-d/2+.08,8);box(g,.6,.008,.5,mat('#111',.2),w/2-.4,h,0);
  box(g,w,.7,.32,u,0,1.45,-d/2+.16);box(g,w,.6,.02,o.params?.splash?pmat(o.params.splash,w,.6,.5):mat('#8b7f70',.6),0,h,-d/2+.005)},
 basin(g,w,h,d){cyl(g,.08,.1,h-.15,porcelain,0,0,-d/2+.12,16);rbox(g,w,.16,d,.06,porcelain,0,h-.16,0);cyl(g,.015,.015,.12,steel,0,h,-d/2+.06,8)},
 wc(g,w,h,d){rbox(g,w,.4,d*.7,.12,porcelain,0,0,d*.12);rbox(g,w*.95,.03,d*.68,.12,mat('#fafafa',.3),0,.4,d*.12);rbox(g,w,.4,.17,.03,porcelain,0,.4,-d/2+.085)},
 bath(g,w,h,d,c,o){box(g,w,h,d,mat('#d8ccb4',.6));const rim=rbox(g,w-.06,.04,d-.06,.04,porcelain,0,h-.02,0);
  const gl=new THREE.Mesh(new THREE.PlaneGeometry(.8,1.4),M({color:'#e8f2f2',transparent:true,opacity:.22,roughness:.05,side:THREE.DoubleSide}));gl.position.set(-w/2+.42,h+.7,d/2-.03);g.add(gl);cyl(g,.035,.035,.02,steel,-w/2+.2,1.7,-d/2+.05,12).rotation.x=Math.PI/2},
 towelrail(g,w,h,d){for(const x of[-1,1])cyl(g,.012,.012,h,steel,x*w/2,0,0,8);for(let i=0;i<10;i++){const r=cyl(g,.007,.007,w,steel,0,.05+i*(h-.1)/9,0,6);r.rotation.z=Math.PI/2;r.position.x=0}},
};
// ---------- shell
const items=[],layers={fixture:new THREE.Group(),furniture:new THREE.Group(),belongings:new THREE.Group()};Object.values(layers).forEach(l=>root.add(l));
const shell=new THREE.Group(),ceilings=new THREE.Group(),inkLines=new THREE.Group(),floors=[];root.add(shell,ceilings,inkLines);
const inkMat=new THREE.LineBasicMaterial({color:'#1e2b2a'});
for(const r of S.rooms){
  const h=r.height||H,wc=r.wallColour||'#ece8de',fc=r.floorColour||({carpet:'#a3937c',tile:'#ddd6c8',wood:'#b38b5d',vinyl:'#c9c2b4',concrete:'#a9a9a4'}[r.floor]);
  const wm=M({color:'#fff',map:r.wall==='tile'?T.tile(wc):T.paint(wc),roughness:r.wall==='tile'?.35:.92});
  const s=new THREE.Shape();r.poly.forEach(([x,z],i)=>s[i?'lineTo':'moveTo'](x,-z));
  const ft=r.floorTexture&&photoTex(r.floorTexture,1,1);const fm=M({color:'#fff',map:ft||(r.floor==='tile'?T.tile:r.floor==='wood'?T.wood:T.carpet)(fc),roughness:r.floor==='tile'?.4:.95});
  const fg=new THREE.ShapeGeometry(s);fg.rotateX(-Math.PI/2);const uv=fg.attributes.uv,pp=fg.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,pp.getX(i)/(r.floor==='tile'?.6:1),pp.getZ(i)/(r.floor==='tile'?.6:1));
  const f=new THREE.Mesh(fg,fm);f.receiveShadow=true;f.userData.room=r;shell.add(f);floors.push(f);
  const cg=new THREE.ShapeGeometry(s);cg.rotateX(Math.PI/2);const ce=new THREE.Mesh(cg,M({color:'#f4f3ef',roughness:1}));ce.position.y=h;ceilings.add(ce);
  r.poly.forEach((a,i)=>{const b=r.poly[(i+1)%r.poly.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.01)return;
    const nx=-dz/L,nz=dx/L,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],inward=inside([mid[0]+nx*.03,mid[1]+nz*.03],r.poly);
    const g=new THREE.Group();g.position.set(a[0],0,a[1]);g.rotation.y=Math.atan2(-dz,dx);shell.add(g);
    const cuts=S.openings.map(o=>{const[da,ta]=segDist(o.a,a,b),[db,tb]=segDist(o.b,a,b);return da<.17&&db<.17?{s:Math.min(ta,tb)*L,e:Math.max(ta,tb)*L,o}:null}).filter(Boolean).sort((p,q)=>p.s-q.s);
    const rect=(s0,s1,y0,y1)=>{if(s1-s0<.005||y1-y0<.005)return;const q=new THREE.PlaneGeometry(s1-s0,y1-y0),u=q.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(s0+u.getX(k)*(s1-s0))/1.5,(y0+u.getY(k)*(y1-y0))/1.5);
      const m=new THREE.Mesh(q,wm);m.position.set((s0+s1)/2,(y0+y1)/2,0);if(!inward){m.rotation.y=Math.PI}m.receiveShadow=true;g.add(m)};
    let s0=0;for(const c of cuts){rect(s0,c.s,0,h);rect(c.s,c.e,0,c.o.sill);rect(c.s,c.e,c.o.head,h);s0=c.e}rect(s0,L,0,h);
    if(r.wall!=='tile'){let q=0;for(const c of cuts){if(c.o.sill===0){skirt(g,q,c.s,inward);q=c.e}}skirt(g,q,L,inward)}
    inkLines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(a[0],h,a[1]),V(b[0],h,b[1])]),inkMat));
  });
}
function skirt(g,s0,s1,inward){if(s1-s0<.03)return;const m=box(g,s1-s0,.1,.015,white,(s0+s1)/2,0,inward?.008:-.008);m.castShadow=false}
// openings: windows get glass and a frame; doors get a leaf
const sky=new THREE.Group();root.add(sky);
for(const o of S.openings){const dx=o.b[0]-o.a[0],dz=o.b[1]-o.a[1],L=Math.hypot(dx,dz),g=new THREE.Group();g.position.set((o.a[0]+o.b[0])/2,0,(o.a[1]+o.b[1])/2);g.rotation.y=Math.atan2(-dz,dx);root.add(g);
  if(o.type==='window'){const hh=o.head-o.sill;for(const z of[0])box(g,L,.08,.16,white,0,o.sill-.08,z);box(g,L,.08,.16,white,0,o.head,0);for(const x of[-L/2,-L/6,L/6,L/2])box(g,.07,hh,.12,white,x,o.sill,0);box(g,L,.06,.1,white,0,o.sill+hh*.55,0);
    const gl=new THREE.Mesh(new THREE.PlaneGeometry(L,hh),M({color:'#cfe0ea',transparent:true,opacity:.3,roughness:.05}));gl.position.y=o.sill+hh/2;g.add(gl);
    const bd=new THREE.Mesh(new THREE.PlaneGeometry(L*4,hh*3),new THREE.MeshBasicMaterial({map:skyTex(),side:THREE.DoubleSide}));bd.position.set(0,o.sill+hh/2,0);bd.userData.window=true;
    const n=V(0,0,1).applyAxisAngle(V(0,1,0),g.rotation.y);const test=[g.position.x+n.x*.2,g.position.z+n.z*.2];bd.position.z=S.rooms.some(r=>inside(test,r.poly))?-3:3;g.add(bd);sky.add(g)}
  else if(o.type!=='opening'){const hinge=o.swing==='right'?L/2:-L/2,leaf=new THREE.Group();leaf.position.x=hinge;g.add(leaf);
    box(leaf,L-.02,o.head-.02,.04,mat('#f3f1ec',.45),(hinge<0?1:-1)*(L/2),0,0);if(o.type!=='front-door')leaf.rotation.y=(hinge<0?-1:1)*70*D2R;
    box(g,.05,o.head,.13,white,-L/2-.025,0,0);box(g,.05,o.head,.13,white,L/2+.025,0,0);box(g,L+.1,.05,.13,white,0,o.head,0)}}
function skyTex(){return tex(512,256,(g,w,h)=>{const n=night;const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,n?'#0d1420':'#9cc3e4');gr.addColorStop(1,n?'#2a2a38':'#e3eef4');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<26;i++){const bw=20+rnd()*50,bh=40+rnd()*150,x=rnd()*w;g.fillStyle=n?'#151922':'#a9adb0';g.fillRect(x,h-bh,bw,bh);if(n)for(let y=h-bh+6;y<h;y+=9)for(let k=x+4;k<x+bw-4;k+=8)if(rnd()<.35){g.fillStyle=rnd()<.7?'#f3d48a':'#bcd6ff';g.fillRect(k,y,3,4)}}})}
// objects
const roomOf=Object.fromEntries(S.rooms.map(r=>[r.id,r]));
for(const o of S.objects){const g=new THREE.Group();g.position.set(o.pos[0],o.elev||0,o.pos[1]);g.rotation.y=(o.rot||0)*D2R;const[w,h,d]=o.size;(LIB[o.type]||LIB.box)(g,w,h,d,o.colour,o);
  g.userData.obj=o;g.traverse(m=>{if(m.isMesh)m.userData.pick=g});layers[o.layer].add(g);items.push(g)}
// ---------- lights
const hemi=new THREE.HemisphereLight('#ffffff','#b9ab95',1),sun=new THREE.DirectionalLight('#fff4e2',2.2),amb=new THREE.AmbientLight('#ffffff',.25);scene.add(hemi,sun,amb,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-SPAN,right:SPAN,top:SPAN,bottom:-SPAN,near:.5,far:60});sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;
const win=S.openings.find(o=>o.type==='window');const wc=win?[(win.a[0]+win.b[0])/2,(win.a[1]+win.b[1])/2]:[CX,bb[1]];sun.position.set(wc[0]+4,9,wc[1]+(wc[1]<CZ?-7:7));sun.target.position.set(CX,0,CZ);
const lamps=S.rooms.map(r=>{const[x,z]=centroid(r.poly),l=new THREE.PointLight('#ffd7a0',0,9,1.6);l.position.set(x,(r.height||H)-.25,z);scene.add(l);
  const fx=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.04,24),new THREE.MeshBasicMaterial({color:'#fff6e4'}));fx.position.set(x,(r.height||H)-.02,z);ceilings.add(fx);return l});

function light(){hemi.intensity=night?.18:1.05;sun.intensity=night?0:2.3;amb.intensity=night?.12:.25;lamps.forEach(l=>l.intensity=night?(mode==='model'||mode==='plan'?7:4.5):(mode==='walk'||mode==='tour'?1.6:0));sky.visible=mode==='walk'||mode==='tour';
  scene.background=new THREE.Color(night?getCss('--paper',true):getCss('--paper'));sky.traverse(m=>{if(m.userData.window){m.material.map=skyTex();m.material.needsUpdate=true}});$('#time').textContent=night?'Daylight':'Evening';dirty=3}
function getCss(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim()||'#e9ece6'}
// ---------- modes and controls
let mode='model',dirty=3;const orb={t:V(CX,.4,CZ),r:SPAN*1.7,th:-2.35,ph:.95},walk={p:V(0,1.6,0),yaw:0,pitch:-.05,to:null},pano={yaw:0,pitch:0,fov:75};
const v0=S.views?.model;if(v0){const p=V(...v0.pos),t=V(...v0.target),d=p.clone().sub(t);orb.t.copy(t);orb.r=d.length();orb.th=Math.atan2(d.x,d.z);orb.ph=Math.acos(d.y/orb.r)}
const start=S.openings.find(o=>o.type==='front-door')||S.openings.find(o=>o.type==='door');
if(start){const m=[(start.a[0]+start.b[0])/2,(start.a[1]+start.b[1])/2],dx=start.b[0]-start.a[0],dz=start.b[1]-start.a[1],L=Math.hypot(dx,dz);let n=[-dz/L,dx/L];if(!S.rooms.some(r=>inside([m[0]+n[0]*.4,m[1]+n[1]*.4],r.poly)))n=[-n[0],-n[1]];walk.p.set(m[0]+n[0]*.45,1.6,m[1]+n[1]*.45);walk.yaw=Math.atan2(-n[0],-n[1])}
const panoScene=new THREE.Scene(),sphere=new THREE.Mesh(new THREE.SphereGeometry(50,64,32),new THREE.MeshBasicMaterial({side:THREE.BackSide}));sphere.scale.x=-1;panoScene.add(sphere);
const panos=(S.panos||[]).filter(p=>MEDIA[p.src]);if(!panos.length)$('#panoBtn').hidden=true;let panoI=0;
function setPano(i){panoI=i;const p=panos[i];new THREE.TextureLoader().load(MEDIA[p.src],t=>{t.colorSpace=THREE.SRGBColorSpace;sphere.material.map=t;sphere.material.needsUpdate=true;dirty=3});pano.yaw=(p.yaw||0)*D2R+Math.PI/2;pano.pitch=0;
  [...$('#panos').children].forEach((b,k)=>b.setAttribute('aria-current',k===i));hint(p.caption||'')}
panos.forEach((p,i)=>{const b=document.createElement('button');b.textContent=p.caption||p.id;b.onclick=()=>setPano(i);$('#panos').append(b)});
const HINTS={tour:'',model:'Drag to turn, pinch or scroll to zoom. Tap anything to learn about it.',plan:'Tap a room or object for details.',walk:'Drag to look. Tap the floor to walk there, or use the arrow keys.',pano:'Drag to look around.'};
let hintT;function hint(t){const h=$('#hint');h.textContent=t;h.style.opacity=1;clearTimeout(hintT);hintT=setTimeout(()=>h.style.opacity=0,4500)}
function setMode(m){mode=m;document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));
  cam=m==='plan'?ocam:pcam;ceilings.visible=m==='walk'||m==='tour';inkLines.visible=m!=='walk'&&m!=='tour';$('#panos').hidden=m!=='pano';$('#film').hidden=m!=='tour';$('#hint').hidden=m==='tour';$('#block').hidden=m==='tour'&&innerWidth<641;if(m!=='tour'){playing=false;$('#play').textContent='Play'}$('#labels').hidden=m!=='plan';
  if(m==='pano'&&!panos.length){m='model';mode=m}if(m==='pano'&&panos.length)setPano(panoI);pcam.fov=m==='walk'||m==='tour'?68:45;pcam.updateProjectionMatrix();resize();light();hint(HINTS[m]);closePanel()}
document.querySelectorAll('#modes button').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
$('#time').onclick=()=>{night=!night;light()};$('#stuff').onclick=()=>{layers.belongings.visible=!layers.belongings.visible;$('#stuff').textContent=layers.belongings.visible?'Hide belongings':'Show belongings';dirty=3};
// pointer handling: one finger turns or looks, two fingers zoom, a short tap picks
const pts=new Map();let downAt=null,pinch0=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY,e.button]);downAt=[e.clientX,e.clientY,performance.now()];if(pts.size===2){const[a,b]=[...pts.values()];pinch0=Math.hypot(a[0]-b[0],a[1]-b[1])}});
cv.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const pr=pts.get(e.pointerId),dx=e.clientX-pr[0],dy=e.clientY-pr[1];pts.set(e.pointerId,[e.clientX,e.clientY,pr[2]]);
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);zoom(pinch0/d);pinch0=d;return}
  if(mode==='model'){if(pr[2]===2||e.shiftKey)pan(dx,dy);else{orb.th-=dx*.006;orb.ph=Math.min(1.45,Math.max(.12,orb.ph-dy*.006))}}
  else if(mode==='plan')pan(dx,dy);else if(mode==='walk'){walk.yaw+=dx*.004;walk.pitch=Math.max(-1.2,Math.min(1.2,walk.pitch+dy*.004));walk.to=null}
  else{pano.yaw+=dx*.004*pano.fov/75;pano.pitch=Math.max(-1.4,Math.min(1.4,pano.pitch+dy*.004*pano.fov/75))}dirty=2});
const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(downAt&&Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])<6&&performance.now()-downAt[2]<400&&pts.size===0)tap(e);downAt=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>pts.delete(e.pointerId));cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))},{passive:false});
function zoom(f){if(mode==='model')orb.r=Math.min(SPAN*4,Math.max(1.5,orb.r*f));else if(mode==='plan')planZ=Math.min(3,Math.max(.35,planZ*f));else if(mode==='pano')pano.fov=Math.min(100,Math.max(30,pano.fov*f));dirty=2}
let planZ=1,planC=V(CX,0,CZ);
function pan(dx,dy){if(mode==='plan'){const k=(ocam.right-ocam.left)/cv.clientWidth;planC.x-=dx*k;planC.z-=dy*k}else{const k=orb.r*.0016,c=Math.cos(orb.th),s=Math.sin(orb.th);orb.t.x-=(dx*c-dy*s*Math.cos(orb.ph))*k;orb.t.z-=(-dx*s-dy*c*Math.cos(orb.ph))*k}}
const keys=new Set();addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys.add(e.key);if(e.key==='Escape')closePanel()});addEventListener('keyup',e=>keys.delete(e.key));
const free=(x,z)=>S.rooms.some(r=>inside([x,z],r.poly)&&[0,1,2,3].every(k=>inside([x+Math.cos(k*1.571)*.15,z+Math.sin(k*1.571)*.15],r.poly)))||S.openings.some(o=>o.type!=='window'&&Math.hypot((o.a[0]+o.b[0])/2-x,(o.a[1]+o.b[1])/2-z)<.42);
const blocked=(x,z)=>items.some(g=>{const o=g.userData.obj;if(o.layer==='belongings'||(o.elev||0)>.9||o.size[1]<.3||!g.parent.visible)return false;const c=Math.cos(-(o.rot||0)*D2R),s=Math.sin(-(o.rot||0)*D2R),lx=(x-o.pos[0])*c-(z-o.pos[1])*s,lz=(x-o.pos[0])*s+(z-o.pos[1])*c;return Math.abs(lx)<o.size[0]/2+.12&&Math.abs(lz)<o.size[2]/2+.12});
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function tap(e){const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);if(mode==='pano')return;ray.setFromCamera(ndc,cam);
  const hit=ray.intersectObjects([...items.filter(g=>g.parent.visible),...floors],true)[0];if(!hit)return closePanel();
  if(mode==='walk'&&hit.object.userData.room){walk.to=V(hit.point.x,1.6,hit.point.z);return}
  if(hit.object.userData.pick)showObj(hit.object.userData.pick.userData.obj);else if(hit.object.userData.room)showRoom(hit.object.userData.room)}
// ---------- panel
const el=(t,txt,c)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(c)e.className=c;return e};
const BASIS={measured:'Measured',confirmed:'Confirmed by you',estimated:'Estimated',default:'Default value'};
const srcName=id=>{const s=S.sources.find(x=>x.id===id);return s?(s.kind==='model'?'a drawn model':s.kind==='person'?'you':s.kind==='photo'?'your photo':s.kind==='pano'?'your 360° photo':s.kind==='plan'?'floor plan':s.kind):id};
function provP(p){const kinds=p.src.map(id=>S.sources.find(x=>x.id===id)?.kind);const d=el('p',null,'prov'+(p.basis==='estimated'||p.basis==='default'?'':' ok'));
  if(kinds.every(k=>k==='person'||k==='model')&&p.basis==='confirmed'){d.append(el('b',kinds.includes('person')?'Drawn by you':'Drawn for this example'),document.createTextNode(p.note?'. '+p.note+'.':'.'));return d}
  d.append(el('b',BASIS[p.basis]),document.createTextNode(`${p.conf!=null&&p.conf<1?`, about ${Math.round(p.conf*100)}% confident`:''}. Source: ${[...new Set(p.src.map(srcName))].join(', ')}.${p.note?' '+p.note+'.':''}`));return d}
function panel(...k){$('#panel').classList.remove('wide');$('#pbody').replaceChildren(...k);$('#panel').hidden=false}
function closePanel(){$('#panel').hidden=true}$('#close').onclick=closePanel;
const fmt=n=>n.toFixed(2).replace(/\.?0+$/,'');
function showObj(o){panel(el('h2',o.name),el('p',roomOf[o.room]?.name||'','room'),...(o.note?[el('p',o.note)]:[]),el('p',`About ${fmt(o.size[0])} by ${fmt(o.size[2])} m, ${fmt(o.size[1])} m tall.`),provP(o.prov))}
function showRoom(r){panel(el('h2',r.name),el('p',`${area(r.poly).toFixed(1)} m² floor`,'room'),...(r.note?[el('p',r.note)]:[]),provP(r.prov))}
const total=S.rooms.reduce((t,r)=>t+area(r.poly),0);$('#bName').textContent=S.meta.name;$('#bSub').textContent=S.meta.subtitle||'';$('#bArea').textContent=`${total.toFixed(1)} m², ${S.rooms.length} rooms`;
const sc=S.meta.scale;$('#bScale').textContent=sc.basis==='measured'?'Measured':sc.basis==='confirmed'?'As drawn':`Estimated, ±${Math.round(sc.plusMinus*100)} cm`;
$('#bScale').onclick=()=>panel(el('h2','How big is it really?'),el('p',sc.note),provP({basis:sc.basis,src:['plan']}));
document.title=S.meta.name+', in three dimensions';$('.gen').textContent=S.sources.some(s=>/photo|pano|video/.test(s.kind))?'Generated from a plan and photos with Spacegen':'Made with Spacegen';if(window.SPACEGEN_PREVIEW)$('#edit').hidden=true;
// ---------- scene editor (T4.1): edit the JSON, apply, and the page rebuilds from it
function checkScene(t){let j;try{j=JSON.parse(t)}catch(e){return['That isn’t valid JSON: '+e.message]}const er=[];for(const k of['meta','sources','rooms','openings','objects'])if(!j[k])er.push(`The scene needs a "${k}" section.`);
  if(er.length)return er;const src=new Set(j.sources.map(s=>s.id)),rooms=new Set(j.rooms.map(r=>r.id));
  for(const o of j.objects){if(!rooms.has(o.room))er.push(`${o.id}: no room called "${o.room}".`);if(!o.prov?.src?.every(s=>src.has(s)))er.push(`${o.id}: cites a source that isn’t listed.`);if(!(o.size?.length===3))er.push(`${o.id}: size needs width, height and depth.`)}
  for(const r of j.rooms)if(!(r.poly?.length>=3))er.push(`${r.id}: a room needs at least three corners.`);return er.length?er:j}
$('#edit').onclick=()=>{const ta=el('textarea');ta.value=JSON.stringify(S,null,1);ta.spellcheck=false;ta.setAttribute('aria-label','Scene description');const msg=el('p','','m'),row=el('div',null,'row');
  const ap=el('button','Apply changes'),cp=el('button','Copy scene'),rs=el('button','Undo all edits');
  ap.onclick=()=>{const r=checkScene(ta.value);if(Array.isArray(r)){msg.className='err';msg.textContent=r.slice(0,4).join(' ');return}try{localStorage.setItem(KEY,JSON.stringify(r));location.reload()}catch(e){msg.className='err';msg.textContent='This browser won’t store the edit, so it can’t be applied here.'}};
  cp.onclick=async()=>{try{await navigator.clipboard.writeText(ta.value);msg.className='';msg.textContent='Copied. Paste it into the chat to keep the change.'}catch(e){ta.select();msg.className='';msg.textContent='Selected. Copy it with your keyboard or the share menu.'}};
  rs.onclick=()=>{try{localStorage.removeItem(KEY)}catch(e){}location.reload()};row.append(ap,cp,...(window.EDITED?[rs]:[]));
  panel(el('h2','Edit scene'),el('p','Change sizes, positions or names, then apply. Every object must keep citing a listed source. Edits stay in this browser until you copy them into the chat.'),ta,row,msg);$('#panel').classList.add('wide')};
if(window.EDITED)setTimeout(()=>hint('Showing your edited scene. Undo all edits from Edit scene.'),600);
// plan labels and estimate outlines
const labs=S.rooms.map(r=>{const e=el('div',null,'lab');e.append(el('b',r.name),el('span',`${area(r.poly).toFixed(1)} m²`));$('#labels').append(e);const[x,z]=centroid(r.poly);return{e,p:V(x,.1,z)}});
const dashM=new THREE.LineDashedMaterial({color:'#a86a12',dashSize:.06,gapSize:.05}),outlines=new THREE.Group();root.add(outlines);
for(const o of S.objects){if(o.layer==='belongings'||o.prov.basis!=='estimated'||(o.prov.conf??1)>.55)continue;const[w,,d]=o.size,c=Math.cos((o.rot||0)*D2R),s=Math.sin((o.rot||0)*D2R);
  const pts=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2],[-w/2,-d/2]].map(([x,z])=>V(o.pos[0]+x*c+z*s,H+.02,o.pos[1]-x*s+z*c));const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),dashM);l.computeLineDistances();outlines.add(l)}
// ---------- tour (T3.6): visit every room through its doors; captions come only from scene text
const doorsOf=S.openings.filter(o=>o.type!=='window').map(o=>{const m=[(o.a[0]+o.b[0])/2,(o.a[1]+o.b[1])/2],dx=o.b[0]-o.a[0],dz=o.b[1]-o.a[1],L=Math.hypot(dx,dz),n=[-dz/L,dx/L];
  const side=k=>S.rooms.find(r=>inside([m[0]+n[0]*k,m[1]+n[1]*k],r.poly));return{o,m,n,r1:side(.3),r2:side(-.3)}}).filter(d=>d.r1||d.r2);
function tourPath(){const startD=doorsOf.find(d=>d.o.type==='front-door')||doorsOf[0];if(!startD)return null;const first=startD.r1||startD.r2,seen=new Set(),st=[],sgn=startD.r1?1:-1;
  const stand=(r,from)=>{const c=centroid(r.poly),os=S.objects.filter(o=>o.room===r.id&&o.layer!=='belongings');
    const look=os.length?[os.reduce((t,o)=>t+o.pos[0],0)/os.length,os.reduce((t,o)=>t+o.pos[1],0)/os.length]:c;
    let p=[from[0]+(c[0]-from[0])*.4,from[1]+(c[1]-from[1])*.4];if(!inside(p,r.poly)||blocked(p[0],p[1]))p=c;if(Math.hypot(look[0]-p[0],look[1]-p[1])<1.4){const d=Math.hypot(look[0]-from[0],look[1]-from[1])||1;const q=[from[0]-(look[0]-from[0])/d*.5,from[1]-(look[1]-from[1])/d*.5];p=free(q[0],q[1])&&!blocked(q[0],q[1])?q:from}return{p,look,cap:r.name+(r.note?'. '+r.note:''),dwell:3}};
  const s0=[startD.m[0]+startD.n[0]*.5*sgn,startD.m[1]+startD.n[1]*.5*sgn];st.push({...stand(first,s0),p:s0});
  const visit=(r,from)=>{seen.add(r.id);if(r!==first)st.push(stand(r,from));
    const nb=doorsOf.map(d=>({d,nx:d.r1===r?d.r2:d.r2===r?d.r1:null})).filter(x=>x.nx&&!seen.has(x.nx.id)).sort((x,y)=>area(x.nx.poly)-area(y.nx.poly));
    for(const{d,nx}of nb){if(seen.has(nx.id))continue;st.push({p:d.m,look:centroid(nx.poly),cap:null,door:1});visit(nx,d.m);st.push({p:d.m,look:centroid(r.poly),cap:null,door:1})}};
  visit(first,s0);while(st.length>2&&st[st.length-1].cap===null)st.pop();
  for(let i=0;i<st.length-1;i++)if(st[i].door)st[i].look=st[i+1].dwell?st[i+1].look:st[i+1].p;
  for(let i=st.length-1,next=st[st.length-1].cap;i>=0;i--){if(st[i].cap==null)st[i].cap=next;else next=st[i].cap}   // walking towards a room shows its caption
  const segs=[];let T=0;for(let i=0;i<st.length;i++){if(st[i].dwell){segs.push({a:st[i],b:st[i],t0:T,d:st[i].dwell,cap:st[i].cap});T+=st[i].dwell}
    if(i<st.length-1){const d=Math.max(1.1,Math.hypot(st[i+1].p[0]-st[i].p[0],st[i+1].p[1]-st[i].p[1])/.75);segs.push({a:st[i],b:st[i+1],t0:T,d,cap:st[i+1].cap});T+=d}}
  return{segs,T}}
const TOUR=tourPath();let tourT=0,playing=false;const DUR=TOUR?TOUR.T:1;if(!TOUR)document.querySelector('[data-m="tour"]').hidden=true;
const lp=(a,b,f)=>a+(b-a)*f;
function tourAt(t){const tt=Math.min(.99999,t)*TOUR.T,sg=TOUR.segs.find(x=>tt<x.t0+x.d)||TOUR.segs[TOUR.segs.length-1],f0=(tt-sg.t0)/sg.d,f=f0*f0*(3-2*f0),{a,b}=sg;
  const sway=a===b?Math.sin(f0*Math.PI)*.35:0,lx=lp(a.look[0],b.look[0],f),lz=lp(a.look[1],b.look[1],f),px=lp(a.p[0],b.p[0],f),pz=lp(a.p[1],b.p[1],f);
  pcam.position.set(px,1.55,pz);const ang=Math.atan2(lz-pz,lx-px)+sway*(f0-.5),dist=Math.hypot(lx-px,lz-pz)||1;pcam.lookAt(px+Math.cos(ang)*dist,a===b||b.cap===a.cap?1.0:1.2,pz+Math.sin(ang)*dist);
  if($('#cap').textContent!==sg.cap)$('#cap').textContent=sg.cap;$('#scrub').value=Math.round(t*1000)}
$('#play').onclick=()=>{if(tourT>=1)tourT=0;playing=!playing;$('#play').textContent=playing?'Pause':'Play';dirty=2};
$('#scrub').oninput=e=>{playing=false;$('#play').textContent='Play';tourT=e.target.value/1000;dirty=2};
function nearCull(){const on=mode==='walk'||mode==='tour';for(const g of items){const o=g.userData.obj;if(o.layer!=='belongings')continue;g.visible=!(on&&Math.hypot(o.pos[0]-pcam.position.x,o.pos[1]-pcam.position.z)<Math.max(o.size[0],o.size[2])/2+.8)}}
// ---------- render loop
function resize(){const w=cv.clientWidth,h=cv.clientHeight;R.setSize(w,h,false);pcam.aspect=w/h;pcam.updateProjectionMatrix();dirty=3}addEventListener('resize',resize);
const q=new THREE.Vector3();let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(mode==='walk'){const f=(keys.has('ArrowUp')||keys.has('w'))-(keys.has('ArrowDown')||keys.has('s')),t=(keys.has('ArrowLeft')||keys.has('a'))-(keys.has('ArrowRight')||keys.has('d'));
    if(t){walk.yaw+=t*dt*1.6;walk.to=null;dirty=2}let mv=null;if(f){mv=V(-Math.sin(walk.yaw),0,-Math.cos(walk.yaw)).multiplyScalar(f*dt*1.3);walk.to=null}
    else if(walk.to){const d=walk.to.clone().sub(walk.p);d.y=0;if(d.length()<.05)walk.to=null;else{mv=d.clampLength(0,dt*1.4);const ty=Math.atan2(-d.x,-d.z);walk.yaw+=Math.atan2(Math.sin(ty-walk.yaw),Math.cos(ty-walk.yaw))*Math.min(1,dt*4)}}
    if(mv){for(const[ax,az]of[[mv.x,mv.z],[mv.x,0],[0,mv.z]]){const nx=walk.p.x+ax,nz=walk.p.z+az;if(free(nx,nz)&&!blocked(nx,nz)){walk.p.x=nx;walk.p.z=nz;break}else if(ax&&az)continue;else walk.to=null}dirty=2}}
  if(mode==='tour'&&playing){tourT+=dt/DUR;if(tourT>=1){tourT=1;playing=false;$('#play').textContent='Replay'}dirty=1}
  if(dirty>0){dirty--;
    if(mode==='model'){const rr=orb.r*Math.max(1,.9/pcam.aspect);pcam.position.set(orb.t.x+rr*Math.sin(orb.ph)*Math.sin(orb.th),orb.t.y+rr*Math.cos(orb.ph),orb.t.z+rr*Math.sin(orb.ph)*Math.cos(orb.th));pcam.lookAt(orb.t);R.render(scene,pcam)}
    else if(mode==='plan'){const w=cv.clientWidth,h=cv.clientHeight,a=w/h,half=Math.max((bb[3]-bb[1])/2*1.18,(bb[2]-bb[0])/2*1.18/a)*planZ;Object.assign(ocam,{left:-half*a,right:half*a,top:half,bottom:-half});const oz=w<640?half*.07:0;ocam.position.set(planC.x,30,planC.z+oz);ocam.up.set(0,0,-1);ocam.lookAt(planC.x,0,planC.z+oz);ocam.updateProjectionMatrix();
      ceilings.visible=false;R.render(scene,ocam);labs.forEach(({e,p})=>{q.copy(p).project(ocam);e.style.left=(q.x+1)/2*w+'px';e.style.top=(1-q.y)/2*h+'px'})}
    else if(mode==='tour'){tourAt(tourT);nearCull();R.render(scene,pcam)}
    else if(mode==='walk'){pcam.position.copy(walk.p);nearCull();pcam.rotation.set(walk.pitch*-1,walk.yaw,0,'YXZ');R.render(scene,pcam)}
    else{pcam.fov=pano.fov;pcam.updateProjectionMatrix();pcam.position.set(0,0,0);pcam.rotation.set(-pano.pitch,pano.yaw,0,'YXZ');R.render(panoScene,pcam)}}
  requestAnimationFrame(frame)}
outlines.visible=true;resize();setMode('model');requestAnimationFrame(frame);
// test hook for the screenshot harness
window.sg={tour:t=>{tourT=t;dirty=2},tourLength:()=>DUR,setMode,setNight:n=>{night=n;light()},orbit:(th,ph,r)=>{orb.th=th;orb.ph=ph;if(r)orb.r=r;dirty=3},walkTo:(x,z,yaw)=>{walk.p.set(x,1.6,z);walk.yaw=yaw;walk.pitch=-.08;dirty=3},pano:i=>{if(!panos.length)return;setPano(i);dirty=3},pick:id=>showObj(S.objects.find(o=>o.id===id)),ready:true};
})();
