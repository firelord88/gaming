import {MeshoptSimplifier as S} from 'meshoptimizer';import fs from 'fs';await S.ready;
const R=(process.env.PH_DIR||'source/polyhaven/')+'mod/',P={korean_public_payphone_01:3500,metal_trash_can:1800,WetFloorSign_01:228,security_camera_01:1200,Television_01:1918,plastic_crate_01:1800,cardboard_box_01:500,boombox:2200,korean_fire_extinguisher_01:1200,metal_office_desk:2200,industrial_wall_lamp:1200,book_encyclopedia_set_01:2500};
const T={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},N={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};const out={};
for(const id in P){const g=JSON.parse(fs.readFileSync(R+id+'/'+id+'.gltf')),b=g.buffers.map(x=>fs.readFileSync(R+id+'/'+x.uri));
const acc=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],n=N[a.type],C=T[a.componentType],o=(v.byteOffset||0)+(a.byteOffset||0),st=v.byteStride||n*C.BYTES_PER_ELEMENT,B=b[v.buffer],r=new Float64Array(a.count*n);const dv=new DataView(B.buffer,B.byteOffset);for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){const p=o+k*st+c*C.BYTES_PER_ELEMENT;r[k*n+c]=C===Float32Array?dv.getFloat32(p,true):C===Uint16Array?dv.getUint16(p,true):C===Uint32Array?dv.getUint32(p,true):B[p]}return r};
let tot=0;const parts=[];const walk=(ni,par)=>{const n=g.nodes[ni];const t=n.translation||[0,0,0],q=n.rotation||[0,0,0,1],s=n.scale||[1,1,1];const rot=v=>{const[x,y,z,w]=q,u=[y*v[2]-z*v[1]+w*v[0],z*v[0]-x*v[2]+w*v[1],x*v[1]-y*v[0]+w*v[2]];return[v[0]+2*(y*u[2]-z*u[1]),v[1]+2*(z*u[0]-x*u[2]),v[2]+2*(x*u[1]-y*u[0])]};
const f=(v,d)=>{let r=rot(v.map((e,i)=>d?e/s[i]:e*s[i]));if(!d)r=r.map((e,i)=>e+t[i]);return par(r,d)};
if(n.mesh!=null)for(const p of g.meshes[n.mesh].primitives){const pos=acc(p.attributes.POSITION),no=acc(p.attributes.NORMAL),uv=acc(p.attributes.TEXCOORD_0),ix=Uint32Array.from(acc(p.indices));for(let i=0;i<pos.length;i+=3){const a=f([pos[i],pos[i+1],pos[i+2]]);pos.set(a,i);const m=f([no[i],no[i+1],no[i+2]],1),l=Math.hypot(...m)||1;no.set(m.map(e=>e/l),i)}tot+=ix.length/3;parts.push({pos,no,uv,ix,mat:p.material||0})}
(n.children||[]).forEach(c=>walk(c,f))};g.scenes[g.scene||0].nodes.forEach(n=>walk(n,v=>v));
const by={};for(const p of parts){const k=g.materials[p.mat].name;(by[k]=by[k]||[]).push(p)}
out[id]=Object.keys(by).map(k=>{const ps=by[k],pos=[],no=[],uv=[],ix=[];for(const p of ps){const o=pos.length/3;for(const e of p.pos)pos.push(e);for(const e of p.no)no.push(e);for(const e of p.uv)uv.push(e);for(const e of p.ix)ix.push(e+o)}
const n=ix.length/3,want=Math.max(12,Math.floor(P[id]*n/tot))*3;let I=Uint32Array.from(ix);if(want<I.length){[I]=S.simplifyWithAttributes(I,Float32Array.from(pos),3,Float32Array.from(no),3,[.3,.3,.3],null,want,1);if(I.length>want*1.5)[I]=S.simplifySloppy(I,Float32Array.from(pos),3,null,want,1)}
const m=new Map(),p2=[],n2=[],u2=[],J=[];for(const v of I){if(!m.has(v)){m.set(v,m.size);p2.push(pos[v*3],pos[v*3+1],pos[v*3+2]);n2.push(no[v*3],no[v*3+1],no[v*3+2]);u2.push(uv[v*2],uv[v*2+1])}J.push(m.get(v))}
const M=g.materials.find(x=>x.name===k),pb=M.pbrMetallicRoughness||{},im=t=>t&&g.images[g.textures[t.index].source].uri;
const lo=[0,1,2].map(c=>{let q=1e9;for(let i=c;i<p2.length;i+=3)q=Math.min(q,p2[i]);return q});let sz=0;p2.forEach((e,i)=>sz=Math.max(sz,e-lo[i%3]));const hi=[0,1,2].map(c=>{let q=-1e9;for(let i=c;i<p2.length;i+=3)q=Math.max(q,p2[i]);return +q.toFixed(3)});
const b64=a=>Buffer.from(a.buffer).toString('base64');
console.log(id,k,n,'->',J.length/3,lo.map(x=>+x.toFixed(3)),hi,M.alphaMode||'');
return{lo,s:sz,p:b64(Uint16Array.from(p2,(e,i)=>Math.round((e-lo[i%3])/sz*65535))),n:b64(Int8Array.from(n2,e=>Math.round(e*127))),u:b64(Float32Array.from(u2)),i:b64(Uint16Array.from(J)),d:im(pb.baseColorTexture),nm:im(M.normalTexture),arm:im(pb.metallicRoughnessTexture)}})}
fs.writeFileSync('props.json',JSON.stringify(out));
