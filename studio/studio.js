// Spacegen Studio: draw rooms, add doors and windows, place furniture, see it in 3D, download it.
// Writes scene.json v1 directly, so everything made here works with the rest of Spacegen.
(()=>{
const $=s=>document.querySelector(s),EMB=window.SPACEGEN_EMBED||{},STORE='spacegen-studio:v1',NS='http://www.w3.org/2000/svg';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const r2=n=>Math.round(n*100)/100,fmt=n=>(Math.round(n*100)/100).toFixed(2);
// ---------- furniture library: [group, type, name, [width, height, depth], extras]
const LIB=[
 ['Living','sofa','Sofa',[2,.85,.9],{colour:'#5f6b73'}],['Living','armchair','Armchair',[.8,.8,.8],{colour:'#8d9a7c'}],['Living','table','Coffee table',[1,.42,.55],{colour:'#b98a52'}],
 ['Living','tv','Television',[.9,.52,.05],{elev:1.15,layer:'fixture'}],['Living','rug','Rug',[1.6,.01,2.3],{colour:'#c9b9a0'}],['Living','cabinet','Bookcase',[.8,1.8,.3],{colour:'#e9e5dc'}],
 ['Bedroom','bed','Double bed',[1.4,.45,2],{colour:'#7a5a3c',colour2:'#b7c4b0'}],['Bedroom','bed','Single bed',[.9,.45,2],{colour:'#7a5a3c',colour2:'#b7c4b0'}],
 ['Bedroom','wardrobe','Wardrobe',[1,2.1,.6],{colour:'#f1efe9'}],['Bedroom','drawers','Chest of drawers',[.8,.8,.45],{colour:'#c9a46a'}],
 ['Work and dining','desk','Desk',[1.2,.75,.6],{colour:'#c9a46a'}],['Work and dining','chair','Chair',[.45,.85,.45],{colour:'#c9a46a'}],
 ['Work and dining','table','Dining table',[1.2,.75,.8],{colour:'#c9a46a'}],['Work and dining','stool','Stool',[.38,.7,.38],{colour:'#2a2a2a'}],
 ['Kitchen','kitchen','Kitchen units',[1.8,.9,.6],{layer:'fixture',colour:'#e8e4da',colour2:'#a7794a'}],['Kitchen','shelf','Wall shelf',[.8,.03,.25],{elev:1.5,colour:'#c9a46a'}],
 ['Bathroom','bath','Bath',[1.7,.55,.72],{layer:'fixture'}],['Bathroom','wc','Toilet',[.38,.8,.6],{layer:'fixture'}],['Bathroom','basin','Basin',[.5,.85,.4],{layer:'fixture'}],
 ['Bathroom','towelrail','Towel rail',[.45,.9,.05],{layer:'fixture',elev:.3}],
 ['Things','frame','Picture',[.6,.45,.02],{elev:1.4,layer:'belongings',colour:'#b8c2cf'}],['Things','curtain','Curtain',[1.2,2.3,.08],{colour:'#d8d2c4'}],
 ['Things','box','Plant',[.4,.9,.4],{layer:'belongings',colour:'#5f7f4f'}],['Things','clothes','Coats on hooks',[.9,1.25,.34],{elev:.55,layer:'belongings',colour:'#4d5a6b'}],
 ['Things','rack','Shoe rack',[.6,.5,.3],{layer:'belongings',colour:'#e8e4da'}],['Things','suitcase','Suitcase',[.45,.72,.28],{layer:'belongings',colour:'#1f2c4f'}],
 ['Things','box','Box',[.4,.4,.4],{layer:'belongings',colour:'#c8b89a'}]];
// top-down plan symbols, drawn in the object's own metres, front edge at +d/2
function glyph(t,w,d){const W=w/2,D=d/2,L=(x1,y1,x2,y2)=>`M${x1} ${y1}L${x2} ${y2}`,R=(x,y,a,b)=>`M${x} ${y}h${a}v${b}h${-a}z`;
 switch(t){case 'bed':return R(-W+.06,-D+.08,w/2-.1,.3)+R(.04,-D+.08,w/2-.1,.3)+L(-W,-D+.5,W,-D+.62);
 case 'sofa':return R(-W,-D,w,.22)+R(-W,-D,.18,d)+R(W-.18,-D,.18,d)+L(0,-D+.22,0,D);
 case 'armchair':return R(-W,-D,w,.18)+R(-W,-D,.14,d)+R(W-.14,-D,.14,d);
 case 'bath':return `M${-W+.1} ${-D+.1}h${w-.35}a.15 .15 0 0 1 .15 .15v${d-.5}a.15 .15 0 0 1-.15 .15h${-(w-.35)}z`;
 case 'wc':return R(-W,-D,w,.17)+`M${-W+.04} ${-D+.22}a${W-.04} ${(d-.22)/2} 0 1 0 ${w-.08} 0z`;
 case 'basin':return `M${-W+.05} ${-D+.08}a${W-.05} ${D-.1} 0 1 0 ${w-.1} 0z`;
 case 'kitchen':{let s=R(-W+.15,-D+.1,.5,.38);const n=Math.max(1,Math.round(w/.6));for(let i=1;i<n;i++)s+=L(-W+i*w/n,-D+.04,-W+i*w/n,D);return s+`M${W-.35} ${-D+.3}m-.1 0a.1 .1 0 1 0 .2 0a.1 .1 0 1 0-.2 0`}
 case 'wardrobe':case 'cabinet':return L(-W,-D,W,D)+L(-W,D,W,-D);
 case 'drawers':return L(-W,-D+d/3,W,-D+d/3)+L(-W,-D+2*d/3,W,-D+2*d/3);
 case 'desk':case 'table':return R(-W+.05,-D+.05,w-.1,d-.1);
 case 'chair':case 'stool':return R(-W+.04,-D+.04,w-.08,d-.08);
 case 'rug':return R(-W+.08,-D+.08,w-.16,d-.16);
 case 'curtain':{let s=`M${-W} 0`;for(let x=-W;x<W;x+=.1)s+=`q.025 ${-D*.9} .05 0t.05 0`;return s}
 case 'clothes':{let s='';for(let x=-W+.1;x<W;x+=.12)s+=L(x,-D+.03,x,D-.03);return s}
 case 'towelrail':return L(-W,0,W,0);case 'tv':return L(-W*.7,0,W*.7,0);
 default:return ''}}
// ---------- state
const PROV=()=>({basis:'confirmed',src:['you'],conf:1});
const blank=()=>({spacegen:'1.0',meta:{name:'My space',height:2.5,scale:{basis:'confirmed',plusMinus:.05,note:'Drawn in Spacegen Studio. Sizes are as you entered them.'}},sources:[{id:'you',kind:'person',note:'Drawn in Spacegen Studio'}],rooms:[],openings:[],objects:[]});
let S=blank(),sel=null,step='rooms',tool='select',hist=[],fut=[],under=null,view={cx:4,cz:3,k:70},dirty3d=true,saveState='';
const svg=$('#plan');let VW=800,VH=600;
function load(){try{const j=JSON.parse(localStorage.getItem(STORE)||'null');if(j&&j.scene&&j.scene.rooms){S=j.scene;under=j.under||null;if(j.view)view=j.view;step=j.step||'rooms';saveState='Saved in this browser';return}}catch(e){}}
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(STORE,JSON.stringify({scene:S,under,view,step}));saveState='Saved in this browser'}catch(e){saveState=under?'Not saved: the floor plan image is too big for this browser':'Not saved: this browser blocks storage'}$('#saved').textContent=saveState},250)}
function begin(){hist.push(JSON.stringify(S));if(hist.length>150)hist.shift();fut=[];dirty3d=true}
function changed(full=true){save();dirty3d=true;draw();if(full)inspect();btns()}
function undo(){if(!hist.length)return;fut.push(JSON.stringify(S));S=JSON.parse(hist.pop());fix();changed()}
function redo(){if(!fut.length)return;hist.push(JSON.stringify(S));S=JSON.parse(fut.pop());fix();changed()}
function fix(){if(sel&&!find(sel))sel=null;$('#name').value=S.meta.name}
function btns(){$('#undo').disabled=!hist.length;$('#redo').disabled=!fut.length}
const list=k=>({room:S.rooms,opening:S.openings,object:S.objects}[k]);
const find=s=>s&&list(s.k).find(x=>x.id===s.id);
function uid(base){const ids=new Set([...S.rooms,...S.openings,...S.objects].map(x=>x.id));let b=base.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'item',i=1,id=b;while(ids.has(id))id=`${b}-${++i}`;return id}
// ---------- geometry
const area=p=>Math.abs(p.reduce((t,[x,z],i)=>{const[a,b]=p[(i+1)%p.length];return t+x*b-a*z},0))/2;
const inside=([x,z],p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c};
const centroid=p=>{let x=0,z=0,a=0;p.forEach(([x0,z0],i)=>{const[x1,z1]=p[(i+1)%p.length],f=x0*z1-x1*z0;a+=f;x+=(x0+x1)*f;z+=(z0+z1)*f});return a?[x/(3*a),z/(3*a)]:p[0]};
const proj=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L));return{t,pt:[a[0]+t*dx,a[1]+t*dz],d:Math.hypot(a[0]+t*dx-p[0],a[1]+t*dz-p[1]),L:Math.sqrt(L)}};
const edges=()=>S.rooms.flatMap(r=>r.poly.map((a,i)=>({r,i,a,b:r.poly[(i+1)%r.poly.length]})));
function nearestEdge(p,max){let best=null;for(const e of edges()){const q=proj(p,e.a,e.b);if(q.d<max&&(!best||q.d<best.q.d))best={...e,q}}return best}
const inwardN=(r,i)=>{const a=r.poly[i],b=r.poly[(i+1)%r.poly.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/L,(b[0]-a[0])/L],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];return inside([m[0]+n[0]*.05,m[1]+n[1]*.05],r.poly)?n:[-n[0],-n[1]]};
const roomAt=p=>S.rooms.filter(r=>inside(p,r.poly)).sort((a,b)=>area(a.poly)-area(b.poly))[0];
// ---------- view transform
const W2S=([x,z])=>[(x-view.cx)*view.k+VW/2,(z-view.cz)*view.k+VH/2];
const S2W=(sx,sy)=>[(sx-VW/2)/view.k+view.cx,(sy-VH/2)/view.k+view.cz];
function evW(e){const b=svg.getBoundingClientRect();return S2W(e.clientX-b.left,e.clientY-b.top)}
function snap(p,alt,from){if(alt)return p;const tol=12/view.k;for(const r of S.rooms)for(const v of r.poly)if(Math.hypot(v[0]-p[0],v[1]-p[1])<tol)return[v[0],v[1]];
 let q=[Math.round(p[0]*20)/20,Math.round(p[1]*20)/20];if(from){const dx=q[0]-from[0],dz=q[1]-from[1];if(Math.abs(dz)<Math.abs(dx)*.12)q[1]=from[1];else if(Math.abs(dx)<Math.abs(dz)*.12)q[0]=from[0]}return q}
function fit(){const pts=S.rooms.flatMap(r=>r.poly);if(under)pts.push([0,0],[under.w*under.mpp,under.h*under.mpp]);if(!pts.length){view={cx:4,cz:3,k:70};return}
 const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs)||4,h=Math.max(...zs)-Math.min(...zs)||4;
 view={cx:(Math.max(...xs)+Math.min(...xs))/2,cz:(Math.max(...zs)+Math.min(...zs))/2,k:Math.max(15,Math.min(220,Math.min((VW-90)/w,(VH-110)/h)))}}
// ---------- drawing the plan
let draft=null,hover=null,calib=null;
function draw(){const k=view.k,g=`translate(${VW/2-view.cx*k} ${VH/2-view.cz*k}) scale(${k})`,px=n=>n/k;let o='';
 const minor=k>55?.1:k>25?.5:1;
 o+=`<defs><pattern id="gm" width="${minor}" height="${minor}" patternUnits="userSpaceOnUse"><path d="M${minor} 0H0V${minor}" stroke="var(--hair)" stroke-width="${px(1)}" fill="none"/></pattern>
  <pattern id="gM" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="url(#gm)"/><path d="M1 0H0V1" stroke="var(--rule)" stroke-opacity=".55" stroke-width="${px(1)}" fill="none"/></pattern></defs><g transform="${g}">`;
 const[x0,z0]=S2W(0,0),[x1,z1]=S2W(VW,VH);o+=`<rect x="${x0}" y="${z0}" width="${x1-x0}" height="${z1-z0}" fill="url(#gM)" data-k="bg"/>`;
 if(under)o+=`<image href="${under.src}" x="0" y="0" width="${under.w*under.mpp}" height="${under.h*under.mpp}" opacity="${under.opacity}" preserveAspectRatio="none" pointer-events="none"/>`;
 for(const r of S.rooms){const on=sel&&sel.k==='room'&&sel.id===r.id;o+=`<polygon points="${r.poly.map(p=>p.join(',')).join(' ')}" fill="${on?'var(--blue-wash)':'var(--room)'}" fill-opacity="${under?.72:1}" stroke="${on?'var(--blue)':'var(--ink)'}" stroke-width="${px(on?3:2.5)}" stroke-linejoin="miter" data-k="room" data-id="${r.id}" style="cursor:${tool==='select'?'move':'inherit'}"/>`}
 const order=o=>o.type==='rug'?0:(o.elev||0)>.5?2:1;for(const ob of [...S.objects].sort((a,b)=>order(a)-order(b))){const on=sel&&sel.k==='object'&&sel.id===ob.id,[w,,d]=ob.size,lay=ob.layer;
  o+=`<g transform="translate(${ob.pos[0]} ${ob.pos[1]}) rotate(${-(ob.rot||0)})" data-k="object" data-id="${ob.id}" style="cursor:move">
   <rect x="${-w/2}" y="${-d/2}" width="${w}" height="${d}" fill="${lay==='fixture'?'var(--fix)':'var(--room)'}" stroke="${on?'var(--blue)':'var(--ink)'}" stroke-width="${px(on?2:1.2)}" ${lay==='belongings'?`stroke-dasharray="${px(4)} ${px(3)}"`:''}/>
   <path d="${glyph(ob.type,w,d)}" stroke="${on?'var(--blue)':'var(--ink)'}" stroke-width="${px(1)}" fill="none" pointer-events="none"/>
   <path d="M${-w/2} ${d/2}H${w/2}" stroke="${on?'var(--blue)':'var(--ink)'}" stroke-width="${px(on?3.5:2.6)}" pointer-events="none"/></g>`;
  if(Math.min(w,d)*k>46&&!on)o+=`<text x="${ob.pos[0]}" y="${ob.pos[1]}" font-size="${px(11)}" text-anchor="middle" dominant-baseline="middle" fill-opacity=".75" pointer-events="none">${esc(ob.name)}</text>`}
 for(const op of S.openings)o+=opening(op,sel&&sel.k==='opening'&&sel.id===op.id,px);
 for(const r of S.rooms){const[cx,cz]=centroid(r.poly);o+=`<text x="${cx}" y="${cz-px(7)}" font-size="${px(13)}" font-weight="500" text-anchor="middle" pointer-events="none">${esc(r.name)}</text><text x="${cx}" y="${cz+px(10)}" font-size="${px(11.5)}" text-anchor="middle" fill="var(--soft)" pointer-events="none">${area(r.poly).toFixed(1)} m²</text>`}
 const sr=sel&&sel.k==='room'&&find(sel);if(sr){o+=dims(sr.poly,true,px);sr.poly.forEach((v,i)=>o+=`<rect x="${v[0]-px(6)}" y="${v[1]-px(6)}" width="${px(12)}" height="${px(12)}" fill="var(--paper)" stroke="var(--blue)" stroke-width="${px(2)}" data-k="vertex" data-id="${sr.id}" data-i="${i}" style="cursor:grab"/>`)}
 const so=sel&&sel.k==='object'&&find(sel);if(so){const t=(so.rot||0)*Math.PI/180,fx=Math.sin(t),fz=Math.cos(t),hx=so.pos[0]+fx*(so.size[2]/2+px(26)),hz=so.pos[1]+fz*(so.size[2]/2+px(26));
  o+=`<line x1="${so.pos[0]+fx*so.size[2]/2}" y1="${so.pos[1]+fz*so.size[2]/2}" x2="${hx}" y2="${hz}" stroke="var(--blue)" stroke-width="${px(1.5)}"/><circle cx="${hx}" cy="${hz}" r="${px(7)}" fill="var(--paper)" stroke="var(--blue)" stroke-width="${px(2)}" data-k="rotate" data-id="${so.id}" style="cursor:grab"><title>Drag to turn</title></circle>`;
  o+=`<text x="${so.pos[0]}" y="${so.pos[1]}" font-size="${px(11.5)}" text-anchor="middle" dominant-baseline="middle" fill="var(--blue)" pointer-events="none">${fmt(so.size[0])} × ${fmt(so.size[2])}</text>`}
 if(draft&&draft.type==='rect'&&draft.b){const[a,b]=[draft.a,draft.b],p=[[a[0],a[1]],[b[0],a[1]],[b[0],b[1]],[a[0],b[1]]];o+=`<polygon points="${p.map(q=>q.join(',')).join(' ')}" fill="var(--blue-wash)" stroke="var(--blue)" stroke-width="${px(2)}"/>`+dims(p,false,px)}
 if(draft&&draft.type==='poly'){const p=draft.pts.concat(draft.cur?[draft.cur]:[]);o+=`<polyline points="${p.map(q=>q.join(',')).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="${px(2)}"/>`;
  draft.pts.forEach((v,i)=>o+=`<circle cx="${v[0]}" cy="${v[1]}" r="${px(i?4:7)}" fill="${i?'var(--blue)':'var(--paper)'}" stroke="var(--blue)" stroke-width="${px(2)}"/>`);
  if(draft.cur&&draft.pts.length){const a=draft.pts[draft.pts.length-1],b=draft.cur;o+=label((a[0]+b[0])/2,(a[1]+b[1])/2,fmt(Math.hypot(b[0]-a[0],b[1]-a[1]))+' m',px)}}
 if(hover&&hover.ghost)o+=hover.ghost;
 if(calib){calib.pts.forEach(v=>o+=`<circle cx="${v[0]}" cy="${v[1]}" r="${px(5)}" fill="var(--amber)"/>`);if(calib.pts.length===2)o+=`<line x1="${calib.pts[0][0]}" y1="${calib.pts[0][1]}" x2="${calib.pts[1][0]}" y2="${calib.pts[1][1]}" stroke="var(--amber)" stroke-width="${px(2)}" stroke-dasharray="${px(6)} ${px(4)}"/>`}
 svg.innerHTML=o+'</g>';
 const m=[.5,1,2,5,10].find(v=>v*k>=60)||10;$('#scalebar i').style.width=m*k+'px';$('#scalebar span').textContent=m+' m';
 $('#empty').hidden=!!(S.rooms.length||under||draft||step==='view'||tool!=='select');if(!$('#empty').hidden)startPanel()}
function label(x,z,t,px){return `<g pointer-events="none"><rect x="${x-px(24)}" y="${z-px(9)}" width="${px(48)}" height="${px(18)}" fill="var(--paper)" stroke="var(--blue)" stroke-width="${px(1)}"/><text x="${x}" y="${z}" font-size="${px(11.5)}" text-anchor="middle" dominant-baseline="middle" fill="var(--blue)">${t}</text></g>`}
// architectural dimension strings outside each wall
function dims(p,closed,px){let o='';const ccw=p.reduce((t,[x,z],i)=>{const[a,b]=p[(i+1)%p.length];return t+x*b-a*z},0)>0;
 p.forEach((a,i)=>{if(!closed&&false)return;const b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)return;let n=[(b[1]-a[1])/L,-(b[0]-a[0])/L];if(!ccw)n=[-n[0],-n[1]];
  const off=px(22),A=[a[0]+n[0]*off,a[1]+n[1]*off],B=[b[0]+n[0]*off,b[1]+n[1]*off],t=px(5),m=[(A[0]+B[0])/2,(A[1]+B[1])/2];let ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<-90)ang+=180;
  o+=`<g pointer-events="none" stroke="var(--blue)" stroke-width="${px(1)}"><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/><line x1="${A[0]-n[0]*t*2}" y1="${A[1]-n[1]*t*2}" x2="${A[0]+n[0]*t}" y2="${A[1]+n[1]*t}"/><line x1="${B[0]-n[0]*t*2}" y1="${B[1]-n[1]*t*2}" x2="${B[0]+n[0]*t}" y2="${B[1]+n[1]*t}"/></g>
   <g transform="translate(${m[0]} ${m[1]}) rotate(${ang})" pointer-events="none"><rect x="${-px(20)}" y="${-px(8)}" width="${px(40)}" height="${px(16)}" fill="var(--film)"/><text font-size="${px(11.5)}" text-anchor="middle" dominant-baseline="middle" fill="var(--blue)">${fmt(L)}</text></g>`});return o}
function opening(op,on,px){const[a,b]=[op.a,op.b],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=[(b[0]-a[0])/L,(b[1]-a[1])/L],c=on?'var(--blue)':'var(--ink)';
 let o=`<g data-k="opening" data-id="${op.id}" style="cursor:ew-resize"><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--film)" stroke-width="${px(7)}"/><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="transparent" stroke-width="${px(16)}"/>`;
 const tick=(p)=>`<line x1="${p[0]-u[1]*px(6)}" y1="${p[1]+u[0]*px(6)}" x2="${p[0]+u[1]*px(6)}" y2="${p[1]-u[0]*px(6)}" stroke="${c}" stroke-width="${px(2)}"/>`;
 o+=tick(a)+tick(b);
 if(op.type==='window'){for(const s of[-1,0,1])o+=`<line x1="${a[0]-u[1]*px(4)*s}" y1="${a[1]+u[0]*px(4)*s}" x2="${b[0]-u[1]*px(4)*s}" y2="${b[1]+u[0]*px(4)*s}" stroke="var(--blue)" stroke-width="${px(2)}"/>`;const m=[(a[0]+b[0])/2-u[1]*px(15),(a[1]+b[1])/2+u[0]*px(15)];o+=`<text x="${m[0]}" y="${m[1]}" font-size="${px(11)}" text-anchor="middle" dominant-baseline="middle" fill="var(--blue)">Window</text>`}
 else if(op.type!=='opening'){const rm=roomAt([(a[0]+b[0])/2-u[1]*.3,(a[1]+b[1])/2+u[0]*.3]),sg=rm?1:-1,n=[-u[1]*sg,u[0]*sg],h=op.swing==='right'?b:a,f=op.swing==='right'?a:b,tip=[h[0]+n[0]*L,h[1]+n[1]*L],sweep=(op.swing==='right')===(sg>0)?0:1;
  o+=`<line x1="${h[0]}" y1="${h[1]}" x2="${tip[0]}" y2="${tip[1]}" stroke="${c}" stroke-width="${px(1.8)}"/><path d="M${tip[0]} ${tip[1]}A${L} ${L} 0 0 ${sweep} ${f[0]} ${f[1]}" stroke="${c}" stroke-width="${px(1)}" stroke-dasharray="${px(3)} ${px(3)}" fill="none"/>`;
  if(op.type==='front-door'){const m=[(a[0]+b[0])/2-n[0]*px(16),(a[1]+b[1])/2-n[1]*px(16)];o+=`<text x="${m[0]}" y="${m[1]}" font-size="${px(11)}" text-anchor="middle" dominant-baseline="middle" fill="${c}">Entrance</text>`}}
 return o+'</g>'}
// ---------- tools
const ICON={select:'<path d="M5 3l14 8-6 1.5L10 19z"/>',rect:'<rect x="4" y="6" width="16" height="12"/>',poly:'<path d="M4 18V8l7-4 9 5v9z"/><circle cx="4" cy="18" r="1.3"/>',
 door:'<path d="M4 20h4M16 20h4M8 20V8a12 12 0 0 1 12 12"/>',window:'<path d="M3 10h18M3 14h18M3 12h18M3 9v6M21 9v6"/>',gap:'<path d="M3 12h5M16 12h5M8 9v6M16 9v6"/>',
 plan:'<path d="M3 8h8V3M3 3h18v18H3zM11 21v-7h10"/>',calib:'<path d="M4 18 18 4M4 18l3 1M4 18l1-3M18 4l-3-1M18 4l-1 3"/>'};
const TOOLS={rooms:[['select','Select and move','V'],['rect','Rectangle room','R'],['poly','Room of any shape','P']],doors:[['select','Select and move','V'],['door','Door','D'],['window','Window','W'],['gap','Gap or archway','G']],furniture:[['select','Select and move','V']],view:[]};
const TIPS={select:'Drag a room, corner, door or piece of furniture to move it. Drag empty space to pan.',rect:'Drag to draw a room. Sizes snap to 5 cm.',poly:'Click each corner. Click the first corner to finish, or press Esc to cancel.',
 door:'Click on a wall to add a door.',window:'Click on a wall to add a window.',gap:'Click on a wall to add a gap or archway.',calib:'Click two points on the floor plan that you know the distance between.'};
function setTool(t){tool=t;draft=null;hover=null;if(t!=='calib')calib=null;renderTools();tip(TIPS[t]||'');draw()}
function tip(t){$('#tip').textContent=t}
function renderTools(){const T=$('#tools');let h=TOOLS[step].map(([t,n,k])=>`<button class="tool" data-tool="${t}" aria-pressed="${tool===t}"><svg viewBox="0 0 24 24">${ICON[t]}</svg>${n}<kbd>${k}</kbd></button>`).join('');
 if(step==='rooms')h+=`<button class="tool" data-act="plan"><svg viewBox="0 0 24 24">${ICON.plan}</svg>${under?'Replace floor plan':'Trace a floor plan'}</button>`;
 if(step==='furniture'){h+=`<input class="search" id="q" type="search" placeholder="Find furniture" aria-label="Find furniture">`;let g='';h+='<div id="pal">';
  LIB.forEach((it,i)=>{if(it[0]!==g){g=it[0];h+=(i?'</div>':'')+`<p class="group">${g}</p><div class="palette">`}const[w,,d]=it[3],s=Math.max(w,d);
   h+=`<button class="item" data-lib="${i}" title="Add ${it[2].toLowerCase()}"><svg viewBox="${-s/2-.08} ${-s/2-.08} ${s+.16} ${s+.16}" preserveAspectRatio="xMidYMid meet"><rect x="${-w/2}" y="${-d/2}" width="${w}" height="${d}" stroke-width="${s/40}"/><path d="${glyph(it[1],w,d)}" stroke-width="${s/55}"/><path d="M${-w/2} ${d/2}H${w/2}" stroke-width="${s/22}"/></svg>${it[2]}</button>`});h+='</div></div>'}
 T.innerHTML=h;const q=$('#q');if(q)q.oninput=()=>{const v=q.value.toLowerCase();document.querySelectorAll('.item').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(v));document.querySelectorAll('#pal .group').forEach(g=>{g.hidden=![...g.nextElementSibling.children].some(b=>!b.hidden)})}}
$('#tools').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.tool)setTool(b.dataset.tool);else if(b.dataset.act==='plan')$('#planFile').click();else if(b.dataset.lib)addFurniture(LIB[+b.dataset.lib])});
// ---------- steps
function setStep(s){step=s;document.querySelectorAll('#steps button').forEach(b=>b.setAttribute('aria-current',b.dataset.step===s?'step':'false'));
 const done={rooms:S.rooms.length>0,doors:S.openings.length>0,furniture:S.objects.length>0};document.querySelectorAll('#steps button').forEach(b=>b.classList.toggle('done',!!done[b.dataset.step]&&b.dataset.step!==s));
 sel=null;setTool(s==='view'?'none':'select');const v=s==='view';svg.hidden=v;$('#preview').hidden=!v;$('#scalebar').hidden=v;$('#zoom').hidden=v;if(v){tip('');preview()}save();inspect()}
document.querySelectorAll('#steps button').forEach(b=>b.onclick=()=>setStep(b.dataset.step));
// ---------- actions
function addRoom(poly,name){begin();const n=S.rooms.length+1,id=uid('room');const r={id,name:name||(n===1?'Main room':`Room ${n}`),poly:poly.map(p=>[r2(p[0]),r2(p[1])]),height:S.meta.height||2.5,floor:'wood',wallColour:'#ece8de',prov:PROV()};S.rooms.push(r);sel={k:'room',id};changed()}
function addOpening(type,e){const w=type==='window'?1.2:type==='gap'?.9:.8;const p=e.q.pt,u=[(e.b[0]-e.a[0])/e.q.L,(e.b[1]-e.a[1])/e.q.L],t=Math.max(w/2,Math.min(e.q.L-w/2,e.q.t*e.q.L));
 if(e.q.L<w+.05){tip('That wall is too short for this. Make the room bigger or pick a longer wall.');return}
 begin();const a=[r2(e.a[0]+u[0]*(t-w/2)),r2(e.a[1]+u[1]*(t-w/2))],b=[r2(e.a[0]+u[0]*(t+w/2)),r2(e.a[1]+u[1]*(t+w/2))],id=uid(type==='gap'?'gap':type);
 const op={id,type:type==='gap'?'opening':type,a,b,sill:type==='window'?.85:0,head:type==='window'?2.1:2.03,prov:PROV()};if(type==='door')op.swing='left';
 if(type==='door'&&!S.openings.some(o=>o.type==='front-door')&&!S.openings.some(o=>o.type==='door'))op.type='front-door';
 S.openings.push(op);sel={k:'opening',id};changed()}
function addFurniture(it){const[g,type,name,size,ex]=it;const r=(sel&&sel.k==='room'&&find(sel))||(sel&&sel.k==='object'&&S.rooms.find(x=>x.id===find(sel).room))||S.rooms[0];
 if(!r){tip('Draw a room first, then add furniture to it.');return}begin();const c=centroid(r.poly),id=uid(name);
 const o={id,type,name,room:r.id,pos:[r2(c[0]),r2(c[1])],size:[...size],layer:ex.layer||'furniture',prov:PROV()};if(ex.elev)o.elev=ex.elev;if(ex.colour)o.colour=ex.colour;if(ex.colour2)o.colour2=ex.colour2;
 S.objects.push(o);sel={k:'object',id};if(ex.elev||['tv','frame','curtain','kitchen','wardrobe','bath','wc','basin','towelrail','shelf','clothes','cabinet','bed','sofa','drawers','desk'].includes(type))againstWall(o,false);changed()}
function againstWall(o,record=true){const e=nearestEdge(o.pos,50);if(!e)return;if(record)begin();const n=inwardN(e.r,e.i),q=e.q.pt;
 // keep it on the wall even near corners
 const u=[(e.b[0]-e.a[0])/e.q.L,(e.b[1]-e.a[1])/e.q.L],w=o.size[0];let t=Math.max(w/2,Math.min(e.q.L-w/2,e.q.t*e.q.L));if(e.q.L<w)t=e.q.L/2;
 const base=[e.a[0]+u[0]*t,e.a[1]+u[1]*t],gap=o.type==='curtain'?.06:.01;o.pos=[r2(base[0]+n[0]*(o.size[2]/2+gap)),r2(base[1]+n[1]*(o.size[2]/2+gap))];
 o.rot=Math.round(Math.atan2(n[0],n[1])*180/Math.PI);o.room=e.r.id;if(record)changed()}
function del(){const it=find(sel);if(!it)return;begin();const L=list(sel.k);L.splice(L.indexOf(it),1);if(sel.k==='room'){S.objects=S.objects.filter(o=>o.room!==it.id)}sel=null;changed()}
function dup(){const it=find(sel);if(!it||sel.k==='opening')return;begin();const c=JSON.parse(JSON.stringify(it));c.id=uid(it.name||it.id);
 if(sel.k==='object'){c.pos=[r2(c.pos[0]+.3),r2(c.pos[1]+.3)];S.objects.push(c)}else{c.poly=c.poly.map(p=>[r2(p[0]+.5),r2(p[1]+.5)]);c.name=it.name+' copy';S.rooms.push(c)}sel={k:sel.k,id:c.id};changed()}
function turn(deg){const o=find(sel);if(!o||sel.k!=='object')return;begin();o.rot=(((o.rot||0)+deg)%360+540)%360-180;changed()}
// ---------- pointer interaction
const ptr=new Map();let drag=null,pinch=null;
svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);
 if(ptr.size===2){const[a,b]=[...ptr.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),k:view.k,c:[(a[0]+b[0])/2,(a[1]+b[1])/2]};drag=null;draft&&draft.type==='rect'&&(draft=null);return}
 const w=evW(e),t=e.target,kind=t.closest('[data-k]')?.dataset.k,id=t.closest('[data-k]')?.dataset.id;
 if(tool==='rect'){draft={type:'rect',a:snap(w,e.altKey)};return}
 if(tool==='poly'){const p=snap(w,e.altKey,draft?.pts?.at(-1));if(!draft)draft={type:'poly',pts:[p]};else{const f=draft.pts[0];if(draft.pts.length>2&&Math.hypot(p[0]-f[0],p[1]-f[1])<14/view.k){const pts=draft.pts;draft=null;addRoom(pts);setTool('select');return}const l=draft.pts.at(-1);if(Math.hypot(p[0]-l[0],p[1]-l[1])>.04)draft.pts.push(p)}draw();return}
 if(['door','window','gap'].includes(tool)){const ed=nearestEdge(w,24/view.k);if(ed)addOpening(tool,ed);else tip('Click closer to a wall.');return}
 if(tool==='calib'){calib.pts.push(w);if(calib.pts.length===2){setTool('select');calib.ready=true;inspect()}draw();return}
 if(kind==='vertex'){const r=S.rooms.find(x=>x.id===id),i=+t.dataset.i;begin();drag={type:'vertex',r,i,att:attached(r)};return}
 if(kind==='rotate'){begin();drag={type:'rotate',o:find({k:'object',id})};return}
 if(kind==='object'&&tool==='select'){sel={k:'object',id};const o=find(sel);begin();drag={type:'object',o,off:[w[0]-o.pos[0],w[1]-o.pos[1]],moved:false};draw();inspect();return}
 if(kind==='opening'&&tool==='select'){sel={k:'opening',id};const o=find(sel),ed=nearestEdge([(o.a[0]+o.b[0])/2,(o.a[1]+o.b[1])/2],.2);begin();drag={type:'opening',o,ed,moved:false};draw();inspect();return}
 if(kind==='room'&&tool==='select'){if(!(sel&&sel.id===id)){sel={k:'room',id};draw();inspect()}const r=find(sel);begin();drag={type:'room',r,start:w,orig:JSON.stringify([r.poly,S.objects.filter(o=>o.room===r.id).map(o=>o.pos),attached(r).map(x=>[x.o.a,x.o.b])]),objs:S.objects.filter(o=>o.room===r.id),ops:attached(r),moved:false};return}
 if(sel){sel=null;draw();inspect()}drag={type:'pan',sx:e.clientX,sy:e.clientY,cx:view.cx,cz:view.cz}});
svg.addEventListener('pointermove',e=>{if(ptr.has(e.pointerId))ptr.set(e.pointerId,[e.clientX,e.clientY]);
 if(pinch&&ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);zoomAt(pinch.c[0],pinch.c[1],pinch.k*d/pinch.d/view.k);return}
 const w=evW(e);
 if(tool==='rect'&&draft){draft.b=snap(w,e.altKey);draw();return}
 if(tool==='poly'&&draft){draft.cur=snap(w,e.altKey,draft.pts.at(-1));draw();return}
 if(['door','window','gap'].includes(tool)){const ed=nearestEdge(w,24/view.k);hover=ed?{ghost:`<line x1="${ed.q.pt[0]-((ed.b[0]-ed.a[0])/ed.q.L)*.4}" y1="${ed.q.pt[1]-((ed.b[1]-ed.a[1])/ed.q.L)*.4}" x2="${ed.q.pt[0]+((ed.b[0]-ed.a[0])/ed.q.L)*.4}" y2="${ed.q.pt[1]+((ed.b[1]-ed.a[1])/ed.q.L)*.4}" stroke="var(--blue)" stroke-width="${6/view.k}" stroke-opacity=".5"/>`}:null;draw();return}
 if(!drag)return;
 if(drag.type==='pan'){view.cx=drag.cx-(e.clientX-drag.sx)/view.k;view.cz=drag.cz-(e.clientY-drag.sy)/view.k;draw();return}
 if(drag.type==='vertex'){const p=snap(w,e.altKey);drag.r.poly[drag.i]=p;reattach(drag.att);changed(false);return}
 if(drag.type==='object'){drag.moved=true;let p=[w[0]-drag.off[0],w[1]-drag.off[1]];if(!e.altKey)p=[Math.round(p[0]*20)/20,Math.round(p[1]*20)/20];drag.o.pos=p;changed(false);return}
 if(drag.type==='rotate'){const o=drag.o;let a=Math.atan2(w[0]-o.pos[0],w[1]-o.pos[1])*180/Math.PI;if(!e.shiftKey&&!e.altKey)a=Math.round(a/15)*15;o.rot=Math.round(a);changed(false);inspectSoft();return}
 if(drag.type==='opening'&&drag.ed){drag.moved=true;const o=drag.o,ed=drag.ed,L=Math.hypot(o.b[0]-o.a[0],o.b[1]-o.a[1]),q=proj(w,ed.a,ed.b),u=[(ed.b[0]-ed.a[0])/q.L,(ed.b[1]-ed.a[1])/q.L];let t=Math.max(L/2,Math.min(q.L-L/2,q.t*q.L));if(!e.altKey)t=Math.round(t*20)/20;
  o.a=[r2(ed.a[0]+u[0]*(t-L/2)),r2(ed.a[1]+u[1]*(t-L/2))];o.b=[r2(ed.a[0]+u[0]*(t+L/2)),r2(ed.a[1]+u[1]*(t+L/2))];changed(false);return}
 if(drag.type==='room'){const[P,O,A]=JSON.parse(drag.orig);let dx=w[0]-drag.start[0],dz=w[1]-drag.start[1];if(!e.altKey){dx=Math.round(dx*20)/20;dz=Math.round(dz*20)/20}if(Math.abs(dx)+Math.abs(dz)>0)drag.moved=true;
  drag.r.poly=P.map(p=>[r2(p[0]+dx),r2(p[1]+dz)]);drag.objs.forEach((o,i)=>o.pos=[r2(O[i][0]+dx),r2(O[i][1]+dz)]);drag.ops.forEach((x,i)=>{x.o.a=[r2(A[i][0][0]+dx),r2(A[i][0][1]+dz)];x.o.b=[r2(A[i][1][0]+dx),r2(A[i][1][1]+dz)]});changed(false)}});
const end=e=>{ptr.delete(e.pointerId);if(ptr.size<2)pinch=null;
 if(tool==='rect'&&draft){const{a,b}=draft;draft=null;if(b&&Math.abs(b[0]-a[0])>=.5&&Math.abs(b[1]-a[1])>=.5){const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]);addRoom([[x0,z0],[x1,z0],[x1,z1],[x0,z1]]);setTool('select')}else{draw();tip('Drag further: rooms need to be at least 50 cm each way.')}return}
 if(drag){if(drag.type==='object'){if(drag.moved){const r=roomAt(drag.o.pos);if(r)drag.o.room=r.id}else hist.pop()}
  if((drag.type==='room'||drag.type==='opening')&&!drag.moved)hist.pop();if(drag.type!=='pan'){changed()}drag=null}};
svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
svg.addEventListener('dblclick',e=>{if(tool==='poly'&&draft&&draft.pts.length>2){const pts=draft.pts;draft=null;addRoom(pts);setTool('select');return}
 const r=sel&&sel.k==='room'&&find(sel);if(!r)return;const w=evW(e);let best=null;r.poly.forEach((a,i)=>{const q=proj(w,a,r.poly[(i+1)%r.poly.length]);if(q.d<16/view.k&&(!best||q.d<best.q.d))best={i,q}});
 if(best){begin();r.poly.splice(best.i+1,0,snap(best.q.pt,e.altKey));changed();tip('Corner added. Drag it to reshape the room.')}});
svg.addEventListener('wheel',e=>{e.preventDefault();const b=svg.getBoundingClientRect();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)))},{passive:false});
function zoomAt(cx,cy,f){const b=svg.getBoundingClientRect(),before=S2W(cx-b.left,cy-b.top);view.k=Math.max(12,Math.min(400,view.k*f));const after=S2W(cx-b.left,cy-b.top);view.cx+=before[0]-after[0];view.cz+=before[1]-after[1];draw();save()}
$('#zoom').onclick=e=>{const z=e.target.closest('button')?.dataset.z;if(!z)return;if(z==='fit')fit();else{const b=svg.getBoundingClientRect();zoomAt(b.left+b.width/2,b.top+b.height/2,z==='in'?1.25:.8)}draw();save()};
// doors stay on their wall while a corner moves
function attached(r){return S.openings.map(o=>{for(let i=0;i<r.poly.length;i++){const a=r.poly[i],b=r.poly[(i+1)%r.poly.length],qa=proj(o.a,a,b),qb=proj(o.b,a,b);if(qa.d<.17&&qb.d<.17)return{o,r,i,ta:qa.t,tb:qb.t}}return null}).filter(Boolean)}
function reattach(att){for(const x of att){const a=x.r.poly[x.i],b=x.r.poly[(x.i+1)%x.r.poly.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,w=Math.hypot(x.o.b[0]-x.o.a[0],x.o.b[1]-x.o.a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],m=Math.max(w/2,Math.min(L-w/2,(x.ta+x.tb)/2*L));
 x.o.a=[r2(a[0]+u[0]*(m-w/2)),r2(a[1]+u[1]*(m-w/2))];x.o.b=[r2(a[0]+u[0]*(m+w/2)),r2(a[1]+u[1]*(m+w/2))]}}
// ---------- keyboard
addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea')||$('#help').open)return;const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
 if(mod&&k==='z'){e.preventDefault();e.shiftKey?redo():undo();return}if(mod&&k==='y'){e.preventDefault();redo();return}if(mod&&k==='d'){e.preventDefault();dup();return}
 if(k==='escape'){if(draft){draft=null;draw()}else if(tool!=='select'&&step!=='view')setTool('select');else{sel=null;draw();inspect()}return}
 if(k==='enter'&&draft&&draft.type==='poly'&&draft.pts.length>2){const pts=draft.pts;draft=null;addRoom(pts);setTool('select');return}
 if(k==='backspace'&&draft&&draft.type==='poly'){draft.pts.pop();if(!draft.pts.length)draft=null;draw();return}
 if((k==='delete'||k==='backspace')&&sel){e.preventDefault();del();return}
 if(k==='q'||k==='e'){turn((k==='e'?1:-1)*(e.shiftKey?15:90));return}if(k==='a'&&sel?.k==='object'){againstWall(find(sel));return}if(k==='?'){$('#help').showModal();return}
 const map={v:'select',r:'rect',p:'poly',d:'door',w:'window',g:'gap'},stepOf={rect:'rooms',poly:'rooms',door:'doors',window:'doors',gap:'doors'};
 if(map[k]&&!mod){if(stepOf[map[k]]&&step!==stepOf[map[k]])setStep(stepOf[map[k]]);if(step!=='view')setTool(map[k])}});
// ---------- inspector
const I=$('#inspector');
const num=(label,key,val,u='m',step=.01,min=0)=>`<label class="f"><span>${label}</span><span class="unit" data-u="${u}"><input type="number" inputmode="decimal" step="${step}" min="${min}" data-key="${key}" value="${val}"></span></label>`;
const sel_=(label,key,val,opts)=>`<label class="f"><span>${label}</span><select data-key="${key}">${opts.map(([v,n])=>`<option value="${v}"${v===val?' selected':''}>${n}</option>`).join('')}</select></label>`;
const col=(label,key,val)=>`<label class="f"><span>${label}</span><input type="color" data-key="${key}" value="${val}"></label>`;
const isRect=p=>p.length===4&&p.every((a,i)=>{const b=p[(i+1)%4];return Math.abs(a[0]-b[0])<1e-6||Math.abs(a[1]-b[1])<1e-6});
function inspect(){I.classList.toggle('idle',!sel&&step!=='view'&&!(calib&&calib.ready));const it=find(sel);let h='';
 if(calib&&calib.ready){const[a,b]=calib.pts,d=Math.hypot(b[0]-a[0],b[1]-a[1]);h=`<h2>Set the plan’s scale</h2><p class="sub">The two points are ${fmt(d)} m apart on the plan as it is now.</p>${num('Real distance','calib',fmt(d))}<div class="btns"><button class="btn primary" data-act="calib-ok">Apply scale</button><button class="btn quiet" data-act="calib-x">Cancel</button></div><p class="note">Tip: measure the longest wall you can, wall to wall.</p>`}
 else if(sel&&sel.k==='room'&&it){const rect=isRect(it.poly),xs=it.poly.map(p=>p[0]),zs=it.poly.map(p=>p[1]);
  h=`<h2>${esc(it.name)}</h2><p class="sub">${area(it.poly).toFixed(1)} m² floor, ${it.poly.length} walls</p><label class="f" style="grid-template-columns:1fr"><input data-key="name" value="${esc(it.name)}" aria-label="Room name"></label>`+
  (rect?num('Width','w',fmt(Math.max(...xs)-Math.min(...xs)))+num('Depth','d',fmt(Math.max(...zs)-Math.min(...zs))):`<p class="note">Drag the corners to reshape. Double-click a wall to add a corner.</p>`)+
  num('Ceiling height','height',fmt(it.height||S.meta.height||2.5))+sel_('Floor','floor',it.floor,[['wood','Wood'],['carpet','Carpet'],['tile','Tiles'],['vinyl','Vinyl'],['concrete','Concrete']])+
  col('Wall colour','wallColour',it.wallColour||'#ece8de')+col('Floor colour','floorColour',it.floorColour||({carpet:'#a3937c',tile:'#ddd6c8',wood:'#b38b5d',vinyl:'#c9c2b4',concrete:'#a9a9a4'}[it.floor]))+
  `<label class="f" style="grid-template-columns:1fr"><span>Note shown when someone taps the room</span><input data-key="note" value="${esc(it.note||'')}" placeholder="Optional"></label>`+
  `<div class="btns"><button class="btn quiet" data-act="dup">Duplicate</button><button class="btn danger" data-act="del">Delete room</button></div>`}
 else if(sel&&sel.k==='opening'&&it){const w=Math.hypot(it.b[0]-it.a[0],it.b[1]-it.a[1]),T={door:'Door','front-door':'Front door',window:'Window',opening:'Gap'};
  h=`<h2>${T[it.type]}</h2><p class="sub">Drag it along the wall to move it.</p><div class="seg" role="group" aria-label="Type">${Object.entries(T).map(([v,n])=>`<button data-type="${v}" aria-pressed="${it.type===v}">${n}</button>`).join('')}</div>`+
  num('Width','width',fmt(w))+(it.type==='window'?num('Bottom of window','sill',fmt(it.sill))+num('Top of window','head',fmt(it.head)):num('Height','head',fmt(it.head)))+
  (it.type==='door'||it.type==='front-door'?sel_('Hinges on','swing',it.swing||'left',[['left','Left'],['right','Right']]):'')+
  (it.type==='front-door'?'<p class="note">The walk and the tour start here.</p>':'')+`<div class="btns"><button class="btn danger" data-act="del">Delete</button></div>`}
 else if(sel&&sel.k==='object'&&it){h=`<h2>${esc(it.name)}</h2><p class="sub">In ${esc(S.rooms.find(r=>r.id===it.room)?.name||'no room')}</p><label class="f" style="grid-template-columns:1fr"><input data-key="name" value="${esc(it.name)}" aria-label="Name"></label>`+
  num('Width','size.0',fmt(it.size[0]))+num('Depth','size.2',fmt(it.size[2]))+num('Height','size.1',fmt(it.size[1]))+num('Raised from floor','elev',fmt(it.elev||0))+num('Turned','rot',Math.round(it.rot||0),'°',15,-180)+
  col('Colour','colour',it.colour||'#cfc8b8')+sel_('Kind','layer',it.layer,[['furniture','Furniture'],['fixture','Built in'],['belongings','Belongings']])+
  `<p class="note">Belongings can be hidden in the 3D view with one switch.</p><div class="btns"><button class="btn" data-act="wall">Against wall</button><button class="btn quiet" data-act="turn">Turn 90°</button><button class="btn quiet" data-act="dup">Duplicate</button><button class="btn danger" data-act="del">Delete</button></div>`}
 else if(step==='view'){const c=checks();h=`<h2>Your space in 3D</h2><p class="sub">Drag to look around. Try Walk and Tour at the top of the view.</p>`+
  (c.length?`<ul class="checks">${c.map(x=>`<li>${esc(x.t)}${x.s?` <button data-goto="${x.s.k}:${x.s.id}">Show</button>`:''}</li>`).join('')}</ul>`:`<ul class="checks"><li class="ok">Everything checks out.</li></ul>`)+
  `<hr class="rule"><h2>Keep it</h2><p class="sub">The page works offline and opens in any browser. The scene file reopens here to keep editing.</p><div class="btns"><button class="btn primary" data-act="dl-html">Download page</button><button class="btn" data-act="dl-json">Download scene file</button><button class="btn quiet" data-act="copy">Copy scene file</button></div><p class="msg" id="msg"></p>`+
  `<hr class="rule"><p class="note">Sharing a page of your home shows its layout and anything you named or placed in it. Leave out what you would not want strangers to know.</p>`}
 else{const g={rooms:S.rooms.length?'Select a room to change its name, size and colours. Draw more rooms next to it for a whole home.':'Draw your first room, or trace over a floor plan image.',
  doors:'Choose Door, Window or Gap, then click on a wall. The first door you add becomes the front door.',furniture:'Pick something from the list. It goes into the selected room, against the nearest wall where that makes sense.'}[step];
  h=`<h2>${{rooms:'Rooms',doors:'Doors and windows',furniture:'Furniture'}[step]}</h2><p>${g}</p>`;
  if(step==='rooms'){h+=num('Ceiling height for new rooms','meta.height',fmt(S.meta.height||2.5));if(under)h+=`<hr class="rule"><h2>Floor plan image</h2><label class="f"><span>See-through</span><input type="range" min=".1" max="1" step=".05" data-key="under.opacity" value="${under.opacity}"></label><div class="btns"><button class="btn" data-act="calib">Set the scale</button><button class="btn danger" data-act="unplan">Remove image</button></div><p class="note">The image stays in this browser and is never put in your downloads.</p>`}
  h+=`<hr class="rule"><div class="btns"><button class="btn quiet" data-act="new">Start again</button></div>`}
 if(sel)h='<button class="done" data-act="done">Done</button>'+h;I.innerHTML=h}
function inspectSoft(){const o=find(sel);const i=I.querySelector('[data-key="rot"]');if(o&&i)i.value=Math.round(o.rot||0)}
let editing=false;
I.addEventListener('input',e=>{const el=e.target,key=el.dataset.key;if(!key)return;if(key==='calib')return;
 if(key==='under.opacity'){under.opacity=+el.value;draw();save();return}
 if(!editing){begin();editing=true}const it=find(sel),v=el.type==='number'?parseFloat(el.value):el.value;if(el.type==='number'&&!isFinite(v))return;
 if(key==='meta.height'){S.meta.height=v}
 else if(sel?.k==='room'){if(key==='w'||key==='d'){const xs=it.poly.map(p=>p[0]),zs=it.poly.map(p=>p[1]),x0=Math.min(...xs),z0=Math.min(...zs),W=key==='w'?Math.max(.5,v):Math.max(...xs)-x0,D=key==='d'?Math.max(.5,v):Math.max(...zs)-z0,att=attached(it);
   it.poly=[[x0,z0],[r2(x0+W),z0],[r2(x0+W),r2(z0+D)],[x0,r2(z0+D)]];reattach(att)}else it[key]=v;if(key==='floor'){delete it.floorColour}}
 else if(sel?.k==='opening'){if(key==='width'){const m=[(it.a[0]+it.b[0])/2,(it.a[1]+it.b[1])/2],L=Math.hypot(it.b[0]-it.a[0],it.b[1]-it.a[1])||1,u=[(it.b[0]-it.a[0])/L,(it.b[1]-it.a[1])/L],w=Math.max(.3,v)/2;it.a=[r2(m[0]-u[0]*w),r2(m[1]-u[1]*w)];it.b=[r2(m[0]+u[0]*w),r2(m[1]+u[1]*w)]}else it[key]=v}
 else if(sel?.k==='object'){if(key.startsWith('size.'))it.size[+key[5]]=Math.max(.01,v);else if(key==='elev'){if(v>0)it.elev=v;else delete it.elev}else it[key]=v}
 changed(false);if(key==='name'||key==='layer'||key==='floor'){const h=I.querySelector('h2');if(h&&key==='name')h.textContent=v}});
I.addEventListener('change',e=>{editing=false;if(['floor','layer','swing'].includes(e.target.dataset.key))inspect()});
I.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.act;
 if(b.dataset.type){const o=find(sel);begin();o.type=b.dataset.type;if(o.type==='window'){o.sill=o.sill||.85;o.head=Math.min(o.head,2.1)}else{o.sill=0;if(o.type!=='opening')o.swing=o.swing||'left'}if(o.type==='front-door')S.openings.forEach(x=>{if(x!==o&&x.type==='front-door')x.type='door'});changed();return}
 if(b.dataset.goto){const[k,id]=b.dataset.goto.split(':');setStep(k==='room'?'rooms':k==='opening'?'doors':'furniture');sel={k,id};draw();inspect();return}
 if(a==='done'){sel=null;draw();inspect();return}
 if(a==='del')del();else if(a==='dup')dup();else if(a==='wall')againstWall(find(sel));else if(a==='turn')turn(90);
 else if(a==='calib'){calib={pts:[]};setTool('calib')}else if(a==='calib-x'){calib=null;inspect();draw()}
 else if(a==='calib-ok'){const v=parseFloat(I.querySelector('[data-key="calib"]').value),[p,q]=calib.pts,d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(v>0&&d>0){under.mpp*=v/d;calib=null;fit();draw();save();inspect();tip('Scale set. Draw rooms over the plan.')}}
 else if(a==='unplan'){under=null;draw();save();inspect();renderTools()}
 else if(a==='new'){if(b.dataset.sure){begin();S=blank();under=null;sel=null;$('#name').value=S.meta.name;changed();setStep('rooms');tip('Started again. Undo brings your last space back.')}else{b.dataset.sure=1;b.textContent='Click again to clear everything';b.classList.add('danger')}}
 else if(a==='dl-html')download(`${slug()}.html`,page(false),'text/html');else if(a==='dl-json')download(`${slug()}.scene.json`,JSON.stringify(clean(),null,1),'application/json');
 else if(a==='copy')copy()});
// ---------- checks before 3D and download
function checks(){const c=[];if(!S.rooms.length)c.push({t:'There are no rooms yet. Draw one in step 1.'});
 for(const r of S.rooms)if(area(r.poly)<.5)c.push({t:`${r.name} is smaller than half a square metre.`,s:{k:'room',id:r.id}});
 const E=edges();for(const o of S.openings){const ok=E.some(e=>proj(o.a,e.a,e.b).d<.17&&proj(o.b,e.a,e.b).d<.17);if(!ok)c.push({t:`A ${o.type==='window'?'window':'door'} is no longer on a wall.`,s:{k:'opening',id:o.id}})}
 for(const o of S.objects){const r=S.rooms.find(x=>x.id===o.room);if(!r||!inside(o.pos,r.poly)){const r2_=roomAt(o.pos);if(r2_)o.room=r2_.id;else c.push({t:`${o.name} is outside every room.`,s:{k:'object',id:o.id}})}}
 if(S.rooms.length&&!S.openings.some(o=>o.type==='front-door'))c.push({t:'Add a front door so the walk and tour start at the entrance.'});return c}
// ---------- export: the same single-file page that tools/build.mjs makes
const slug=()=>(S.meta.name||'space').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'space';
function clean(){const s=JSON.parse(JSON.stringify(S));s.meta.name=$('#name').value.trim()||'My space';s.panos=[];return s}
function page(preview){const s=clean(),put=(h,k,v)=>h.split(k).join(v);let h=EMB.template||'';
 h=put(h,'/*TITLE*/',esc(s.meta.name)+', in three dimensions');h=put(h,'/*SEARCH*/',`An interactive 3D model of ${esc(s.meta.name)}, made with Spacegen Studio: an orbiting cutaway, a labelled floor plan, a first-person walk and a tour.`);
 h=put(h,'/*CSS*/',EMB.css||'');h=put(h,'/*THREE*/',EMB.three||'');h=put(h,'/*SCENE*/',JSON.stringify(s).replace(/</g,'\\u003c'));h=put(h,'/*MEDIA*/','{}');
 h=put(h,'/*APP*/',(preview?'window.SPACEGEN_PREVIEW=1;':'')+(EMB.app||''));return h}
let lastPreview='';function preview(){const f=$('#preview');checks();const sig=JSON.stringify(S);if(sig!==lastPreview||!f.srcdoc){lastPreview=sig;f.srcdoc=page(true)}}
// When the Studio runs inside a host that mediates file saves (such as a claude.ai artifact), use that; otherwise a normal download link.
let saver=null;try{if(window.claude&&typeof window.claude.use==='function')window.claude.use('downloads').then(d=>{saver=d}).catch(()=>{})}catch(e){}
async function download(name,text,type){const msg=$('#msg');if(saver){try{await saver.save({filename:name,data:text});if(msg)msg.textContent=`Saved ${name}.`}catch(e){if(msg)msg.textContent=e&&e.code==='declined'?'Download cancelled.':'This view cannot save files. Use Copy scene file instead.'}return}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);if(msg)msg.textContent=`Downloading ${name}. If nothing appears, use Copy scene file instead.`}catch(e){if(msg)msg.textContent='This browser blocked the download. Use Copy scene file instead.'}}
async function copy(){const msg=$('#msg'),t=JSON.stringify(clean(),null,1);try{await navigator.clipboard.writeText(t);msg.textContent='Copied. Paste it into a text file and save it as something.scene.json.'}catch(e){msg.textContent='This browser blocked copying. Use Download scene file instead.'}}
// ---------- open a scene file or a Spacegen page; trace a floor plan image
$('#openBtn').onclick=()=>$('#openFile').click();
$('#openFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const t=await f.text();let j=null;
 try{if(/^\s*</.test(t)){const m=t.match(/window\.SCENE=(\{[\s\S]*?\});window\.MEDIA=/);if(m)j=JSON.parse(m[1])}else j=JSON.parse(t)}catch(err){}
 if(!j||!Array.isArray(j.rooms)){tip(`${f.name} is not a Spacegen scene file or page.`);return}
 begin();S=j;S.sources=S.sources||[];if(!S.sources.some(s=>s.id==='you'))S.sources.push({id:'you',kind:'person',note:'Edited in Spacegen Studio'});S.openings=S.openings||[];S.objects=S.objects||[];delete S.panos;delete S.textures;
 S.objects.forEach(o=>{delete o.texture;if(o.params){delete o.params.top;delete o.params.splash;delete o.params.throw}});S.rooms.forEach(r=>delete r.floorTexture);
 sel=null;$('#name').value=S.meta.name;fit();changed();setStep('rooms');tip(`Opened ${f.name}.`)};
$('#planFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const img=new Image();img.onload=()=>{const s=Math.min(1,2000/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  under={src:c.toDataURL('image/jpeg',.82),w:c.width,h:c.height,mpp:12/c.width,opacity:.55};if(step!=='rooms')setStep('rooms');fit();draw();save();renderTools();inspect();calib={pts:[]};setTool('calib');tip('Now set the scale: click two points on the plan that you know the distance between.');URL.revokeObjectURL(img.src)};
 img.onerror=()=>tip(`${f.name} could not be opened as an image.`);img.src=URL.createObjectURL(f)};
// ---------- empty state: a clear first move
const TEMPLATES=EMB.templates||{};
function startPanel(){const E=$('#empty');if(E.dataset.on)return;E.dataset.on=1;E.innerHTML=`<div class="start"><h1>Make a 3D model of your space</h1><p>Start with a floor plan, a ready-made layout, or a blank room. Add doors and furniture, then walk through it in 3D. Everything stays in this browser, nothing is uploaded to a server.</p>
 <button class="opt primary" data-start="plan"><svg viewBox="0 0 24 24">${ICON.plan}</svg><span><b>Upload a floor plan</b><small>Photo, screenshot or scan. You will trace the walls and set the scale with one known measurement.</small></span></button>
 <div class="opt" style="cursor:default"><svg viewBox="0 0 24 24">${ICON.poly}</svg><span><b>Start from a layout</b><small>Pick the closest shape, then drag walls and furniture to match your home.</small></span></div>
 <div class="tpl">${Object.entries(TEMPLATES).map(([k,v])=>`<button data-tpl="${k}">${esc(v.label)}</button>`).join('')}</div>
 <button class="opt" data-start="rect"><svg viewBox="0 0 24 24">${ICON.rect}</svg><span><b>Draw from scratch</b><small>Drag out a rectangle room, then add more rooms beside it.</small></span></button>
 <p class="hint">Already have a Spacegen scene file? Use <b>Open file</b> at the top right. You can also drag a floor plan image onto this panel.</p></div>`;
 E.ondragover=e=>{e.preventDefault();E.classList.add('drag')};E.ondragleave=()=>E.classList.remove('drag');
 E.ondrop=e=>{e.preventDefault();E.classList.remove('drag');const f=e.dataTransfer.files[0];if(f&&f.type.startsWith('image/')){const dt=new DataTransfer();dt.items.add(f);$('#planFile').files=dt.files;$('#planFile').dispatchEvent(new Event('change'))}else tip('Drop a floor plan image, such as a photo or screenshot.')};
 E.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.start==='rect'){setStep('rooms');setTool('rect')}else if(b.dataset.start==='plan')$('#planFile').click();
  else if(b.dataset.tpl){begin();const t=JSON.parse(JSON.stringify(TEMPLATES[b.dataset.tpl].scene));const P=PROV();for(const x of[...t.rooms,...t.openings,...t.objects])x.prov=P;t.sources=[{id:'you',kind:'person',note:'Started from a Spacegen example'}];t.meta.name='My space';delete t.meta.subtitle;
   t.meta.scale={basis:'confirmed',plusMinus:.05,note:'Drawn in Spacegen Studio. Sizes are as you entered them.'};S=t;$('#name').value=S.meta.name;fit();changed();setStep('rooms');tip('Layout loaded. Select any room or object to change it, then use Doors and windows, Furniture and See it in 3D.')}}}
// ---------- wiring
$('#name').addEventListener('input',e=>{S.meta.name=e.target.value;save();dirty3d=true});
$('#undo').onclick=undo;$('#redo').onclick=redo;$('#helpBtn').onclick=()=>$('#help').showModal();
new ResizeObserver(()=>document.documentElement.style.setProperty('--railh',($('#rail').offsetHeight||0)+'px')).observe($('#rail'));
new ResizeObserver(()=>{const b=svg.getBoundingClientRect();VW=b.width||800;VH=b.height||600;svg.setAttribute('viewBox',`0 0 ${VW} ${VH}`);draw()}).observe($('#stage'));
load();$('#name').value=S.meta.name;$('#saved').textContent=saveState;setStep(step);if(!S.rooms.length&&!under)tip('');btns();
window.studio={exportPage:()=>page(false),get scene(){return S},setStep,setTool,addFurniture:i=>addFurniture(LIB[i]),lib:LIB,select:(k,id)=>{sel={k,id};draw();inspect()},fit:()=>{fit();draw()}};
})();
