// Schema check plus the rules a schema cannot express. Exit 1 on any error.
import fs from 'fs'; import Ajv from 'ajv/dist/2020.js';
const file=process.argv[2]; const s=JSON.parse(fs.readFileSync(file,'utf8'));
const schema=JSON.parse(fs.readFileSync(new URL('../schema/scene.schema.json',import.meta.url)));
const ajv=new Ajv({allErrors:true,strict:false}); const errs=[],warn=[];
if(!ajv.validate(schema,s)) for(const e of ajv.errors) errs.push(`schema ${e.instancePath} ${e.message}`);
else {
  const src=new Set(s.sources.map(x=>x.id)), rooms=Object.fromEntries(s.rooms.map(r=>[r.id,r]));
  const ids=new Set(); const uniq=(id,k)=>{if(ids.has(id))errs.push(`duplicate id ${id}`);ids.add(id)};
  const inside=([x,z],p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c};
  const area=p=>Math.abs(p.reduce((t,[x,z],i)=>{const[a,b]=p[(i+1)%p.length];return t+x*b-a*z},0))/2;
  const cite=(o,where)=>o.prov.src.forEach(id=>{if(!src.has(id))errs.push(`${where}: cites unknown source "${id}" (no-invention rule)`)});
  for(const r of s.rooms){uniq(r.id);cite(r,`room ${r.id}`);if(area(r.poly)<.5)errs.push(`room ${r.id}: area under 0.5 m²`)}
  const segs=s.rooms.flatMap(r=>r.poly.map((a,i)=>[a,r.poly[(i+1)%r.poly.length]]));
  const near=(p,[a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L));return Math.hypot(a[0]+t*dx-p[0],a[1]+t*dz-p[1])};
  for(const o of s.openings){uniq(o.id);cite(o,`opening ${o.id}`);if(o.head<=o.sill)errs.push(`opening ${o.id}: head not above sill`);
    if(!segs.some(g=>near(o.a,g)<.16&&near(o.b,g)<.16))errs.push(`opening ${o.id}: not on any wall`)}
  for(const o of s.objects){uniq(o.id);cite(o,`object ${o.id}`);const r=rooms[o.room];
    if(!r)errs.push(`object ${o.id}: unknown room ${o.room}`);else if(!inside(o.pos,r.poly))warn.push(`object ${o.id}: centre outside room ${o.room}`);
    if(o.prov.basis==='estimated'&&o.prov.conf===undefined)warn.push(`object ${o.id}: estimated without confidence`)}
  const tx=new Set((s.textures||[]).map(t=>t.id));for(const t of s.textures||[]){uniq(t.id);if(!src.has(t.src))errs.push(`texture ${t.id}: cut from unknown source "${t.src}" (no-invention rule)`)}
  for(const o of s.objects)for(const k of[o.texture,o.params?.top,o.params?.splash,o.params?.throw].filter(Boolean))if(!tx.has(k))errs.push(`object ${o.id}: unknown texture ${k}`);
  for(const r of s.rooms)if(r.floorTexture&&!tx.has(r.floorTexture))errs.push(`room ${r.id}: unknown texture ${r.floorTexture}`);
  for(const p of s.panos||[]){uniq(p.id);if(!src.has(p.src))errs.push(`pano ${p.id}: unknown source`)}
}
warn.forEach(w=>console.log('warn ',w)); errs.forEach(e=>console.log('ERROR',e));
console.log(errs.length?`✗ ${file}: ${errs.length} errors`:`✓ ${file}: valid (${s.rooms.length} rooms, ${s.openings.length} openings, ${s.objects.length} objects, ${warn.length} warnings)`);
process.exit(errs.length?1:0);
