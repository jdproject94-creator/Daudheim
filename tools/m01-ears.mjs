// Actual staged wardrobe, data textures and meshes. Run node tools/m01-ears.mjs --dense
import * as T from '../dist/lib/three.module.min.js'
import {dressFace,kitFor,sealed} from '../dist/wardrobe.js'
import {faces} from '../dist/m01-mesh.js'
import {auditFactory} from './m01-surface.mjs'
import assert from 'node:assert/strict'
const density=process.argv.includes("--dense")?36:6
const V=(...v)=>new T.Vector3(...v),mm=n=>Math.round(n*1e4)/10
const isEar=q=>q>=1084&&q<1112
const weld=new Map(),cases=new Map(),e=new T.Ray(),s=V(),h=V(),i=V(),dirs=[-1,1].map(sign=>V(sign,0,0))
function tris(mesh){
 const {index,attributes:{position}}=mesh.geometry,pts=Array.from({length:position.count},(_,i)=>V().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld))
 const tri=[]
 for(let k=0;k<(index?.count??position.count);k+=3){
  const ids=[k,k+1,k+2].map(j=>index?index.getX(j):j),q=824+Math.floor(k/6),vs=ids.map(j=>pts[j])
  tri.push({vs,q,ids,box:new T.Box3().setFromPoints(vs)})
 }
 return {pts,tri}
}
function cross(a,b){
 for(let j=0;j<3;j++){
  const p=a[j],n=a[(j+1)%3];s.subVectors(n,p)
  const dist=s.length()
  e.set(p,s.normalize())
  if(e.intersectTriangle(...b,false,h)&&h.distanceTo(p)>1e-6&&h.distanceTo(p)<dist-1e-6)return true
 }
 return false
}
function check(head,gear){
 assert.equal(head.geometry.userData.rig,'RIG_BASE_M01_SPEC')
 const {pts,tri}=tris(head),ear=tri.filter(t=>isEar(t.q))
 const {uv}=head.geometry.attributes,{data,width}=head.material.map.image
 if(!weld.has(head.geometry)){
  const a=auditFactory(T,[pts],[tri.map(t=>t.ids)]),result=a.sample([pts])
  const vmap=new Map()
  let gap=0,blank=0
  for(let j=0;j<pts.length;j++){
   const q=824+Math.floor(j/4),id=faces[q][j%4]
   if(vmap.has(id))gap=Math.max(gap,vmap.get(id).distanceTo(pts[j]))
   vmap.set(id,pts[j])
   if(!isEar(q))continue
   const idPix=4*(Math.floor(uv.getX(j)*width)+width*Math.floor(uv.getY(j)*width))
   if(data[idPix+3]!==255||!data[idPix]&&!data[idPix+1]&&!data[idPix+2])blank++
  }
  const extent=Math.max(...ear.flatMap(t=>t.vs.map(p=>Math.abs(p.x))))
  const temple=Math.max(...Array.from(vmap,([k,p])=>k>=1102||p.y<-.048||p.y>.005?0:Math.abs(p.x)))
  weld.set(head.geometry,{gap:mm(gap),blank,reach:mm(extent),overhang:mm(extent-temple),bad:a.counts.nonManifold,holes:a.counts.boundaries-12,zero:result.zero,cross:result.crossings})
 }
 const hats=[]
 if(gear)gear.traverseVisible(m=>{if(m.isMesh)hats.push(...tris(m).tri)})
 const bx=new T.Box3().setFromPoints(ear.flatMap(t=>t.vs))
 const local=hats.filter(g=>bx.intersectsBox(g.box))
 let exposed=0,behind=0,covered=0,samples=0,crossings=0,maxProtrude=0,nearest=Infinity
 for(const t of ear){
  const [a,b,c]=t.vs
  for(const g of local)if(t.box.intersectsBox(g.box)&&(cross(t.vs,g.vs)||cross(g.vs,t.vs)))crossings++
  // Shoot horizontally from outside the skull. An ear in front of a
  // lateral gear panel protrudes. Bare skin with no panel is exposed.
  for(let j=0;j<density;j++)for(let k=0;k<density-j;k++){
   const u=(j+.25)/density,v=(k+.25)/density
   i.copy(a).multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(c,v)
   const sign=Math.sign(i.x),radial=Math.abs(i.x)
   e.set(s.copy(i).setX(sign*.24),dirs[sign>0?0:1])
   let outer=-Infinity
   for(const g of hats)if(i.y>=g.box.min.y&&i.y<=g.box.max.y&&i.z>=g.box.min.z&&i.z<=g.box.max.z&&e.intersectTriangle(...g.vs,false,h)&&h.x*sign>.064)outer=Math.max(outer,h.x*sign)
   if(!Number.isFinite(outer))exposed++
   else if(outer<radial-.0001){behind++;maxProtrude=Math.max(maxProtrude,radial-outer)}
   else{covered++;nearest=Math.min(nearest,outer-radial)}
   samples++
  }
 }
 return {crossings,out:mm(maxProtrude),through:behind,covered,open:exposed,nearest:nearest===Infinity?'—':mm(nearest)}
}
let omitted=0,total=0
const kits=new Map([['bare',kitFor(3,1,0,0)]])
for(let k=0;k<11;k++)for(let j=1;j<=3;j++){
 const kit=kitFor(k,1,j,0)
 if(!kits.has(kit.helmet))kits.set(kit.helmet,kit)
}
for(const [name,kit] of kits)for(let gender=0;gender<2;gender++)for(let face=0;face<8;face++){
 const root=new T.Group()
 dressFace(root,{gender,face,neck:false,player:true,name:'M01 review'},kit);root.updateMatrixWorld(true)
 const head=root.getObjectByName('Visage'),gear=root.children.find(o=>o.userData.slot==='helmet')
 total++
 if(sealed(kit.helmet)){assert(!head&&gear);omitted++;continue}
 const r=check(head,gear)
 const key=name+' '+(gender?'F':'M'),old=cases.get(key)
 if(!old||r.out>old.out||r.out===old.out&&r.crossings>old.crossings)cases.set(key,r)
}
const worst={}
for(const r of weld.values())for(const [k,v] of Object.entries(r))worst[k]=Math.max(worst[k]??0,v)
console.log({total,omitted,headShapes:weld.size,worst})
console.log('Worst per 8 face shapes. Out and nearest in mm. Through, covered, open are surface samples, not pixels. Crossings include inside-panel contact.')
console.table(Object.fromEntries(cases))
if(worst.gap||worst.blank||worst.bad||worst.holes||worst.zero||worst.cross||[...cases.values()].some(c=>c.through>0))process.exitCode=1
