import {lodgePathDistance,lodgeLocal,lodgeSite} from './hunt-layout.js'
import {roadDistance} from './wayprint.js'
import {biome,frozenHost,smooth} from './biomes.js'
import {bridgeAt} from './hydrology.js'
import * as T from './lib/three.module.min.js'
import {rng,verge,inTor,places} from './sector.js'
import {bed,dryBed,meadow,mineral,underCanopy,waterline} from './terrain.js'
const {floor,sin,cos,abs,min,max}=Math
const size=12,key=(i,j)=>i+j*2048
const sites=places.filter(p=>p.site)

export function bank(x,z,y){
 if(y<waterline-.34||y>waterline+.155||inTor(x,z,2)||verge(x,z)<3.9||bridgeAt(x,z,3)||frozenHost(x,z))return false
 // Zero elevation also describes the town, roads and dry valleys.
 // Require standing water or a wet neighbour on the actual height field.
 return y<waterline||min(bed(x-2,z),bed(x+2,z),bed(x,z-2),bed(x,z+2))<waterline
}

export function groundCover(root,plants,rooms,walls,town){
 const {range,batch}=plants
 const blocks=new Map(),garden=new Map()
 function index(map,i,j,b){
  const id=key(i,j)
  if(!map.has(id))map.set(id,[])
  map.get(id).push(b)
 }
 for(const b of [...rooms,...walls]){
  if(!Number.isFinite(b.w+b.d+b.x+b.z)||b.trunk)continue
  const w=b.w*.5+.39,d=b.d*.5+.39
  for(let i=floor((b.x-w)/size);i<=floor((b.x+w)/size);i++)
   for(let j=floor((b.z-d)/size);j<=floor((b.z+d)/size);j++)
    index(blocks,i,j,{x:b.x,z:b.z,w,d})
 }
 for(const p of town)index(garden,floor(p.x/size),floor(p.z/size),p)
 const streams={}
 for(const id of Object.keys(plants.shapes)){
  if(id==='lily'||id==='reed')continue
  const limit=['grass','bent','rye'].includes(id)?2048:512
  streams[id]={id,limit,pages:[batch(root,id,'Understory • '+id,limit)]}
 }
 function tile(i,j){
  const id=key(i,j),r=rng(Math.imul(i,73856093)^Math.imul(j,19349663)^0x6a2c97e1)
  const obstacles=blocks.get(id),groups={}
  const cx=i*size+6,cz=j*size+6
  const belt=biome(cx,cz)
  const clearings=sites.filter(b=>abs(cx-b.x)<25&&abs(cz-b.z)<25)
  let low=Infinity,high=-Infinity
  function plant(type,x,z,a,w,h){
   const y=bed(x,z)
   if(Math.abs(x-lodgeSite.x)<7&&Math.abs(z-lodgeSite.z)<7){
    const p=lodgeLocal(lodgeSite,x,z)
    if(Math.abs(p.x)<4.1&&Math.abs(p.z)<3.4)return
   }
   if(lodgePathDistance(x,z)<.73||bridgeAt(x,z,3)||frozenHost(x,z)||(x*x+z*z>210**2&&roadDistance(x,z)<3.2)||verge(x,z)<3.3||y<waterline-.34||y<waterline&&type!=='sedge')return
   if(obstacles?.some(b=>abs(x-b.x)<b.w&&abs(z-b.z)<b.d))return
   // Shear only the root plane, keeping the shoots upright on a grade.
   const dx=bed(x+.5,z)-bed(x-.5,z),dz=bed(x,z+.5)-bed(x,z-.5)
   if(dx*dx+dz*dz>.84)return
   const u=w*cos(a),v=w*sin(a)
   const group=groups[type]??=[]
   group.push(u,u*dx-v*dz,-v,0, 0,h,0,0, v,v*dx+u*dz,u,0, x,y-.018,z,1)
   low=min(low,y);high=max(high,y)
  }
  for(const p of garden.get(id)||[])plant(p.type,p.x,p.z,p.a,p.w,p.h)
  // All rolls belong to a world cell. Each stand favours one species,
  // with smaller satellite plants on the edges and bare seams in between.
  for(let k=0;k<36;k++){
   const x=i*size+2*(k%6+r()),z=j*size+2*((k/6|0)+r())
   if(inTor(x,z,2)||abs(x)<12&&abs(z+112)<20||verge(x,z)<3.95)continue
   if(clearings.some(b=>abs(x-b.x)<19&&abs(z-b.z)<19))continue
   const y=bed(x,z),rock=mineral(x,z)
   if(y<waterline-.34||rock>125)continue
   const wet=bank(x,z,y)
   if(!wet&&y<waterline)continue
   const field=meadow(x,z)/255,shade=underCanopy(x,z)
   const swath=.5+.26*sin(x*.27+z*.09+sin(z*.31))+.23*cos(z*.53-x*.14)
   const density=wet?.8:min(.97,.16+.85*swath+.45*shade+.23*field)*(1-rock/143)
   const exposed=1-belt.s*smooth(574,906,belt.r)-belt.n*smooth(684,1056,belt.r)-belt.e*smooth(901,1418,belt.r)
   if(r()>density*exposed||dryBed(x,z)>.38)continue
   const brown=sin(x*.085-z*.16)+.4*cos(x*.56)>.17
   const herb=brown||belt.s>.38?'bent':'grass'
   const crop=field>.18&&r()<field
   const pick=r()
   let type=wet?'sedge':crop?(pick<.045?'poppy':pick<.094?'cornflower':'rye'):
    pick<.042?'thorn':pick<.12?'dock':pick<.18&&shade<.24?'yarrow':
    pick<.22+.52*shade?(brown?'bracken':'fern'):herb
   const oldGrowth=belt.w*smooth(.08,.42,shade)
   if(!wet&&!crop&&pick<.57*oldGrowth)type=brown?'bracken':'fern'
   if(!wet&&pick<belt.e*.26)type='thorn'
   if(!wet&&pick<belt.s*.66)type=brown?'bent':'thorn'
   const count=1+floor(r()*(wet?2:crop?5:3)+1.4*swath+shade)
   const spread=.45+r()*1.57
   for(let l=0;l<count;l++){
    const u=x+(r()-.5)*spread,v=z+(r()-.5)*spread
    if(verge(u,v)<3.46||inTor(u,v,1)||wet&&!bank(u,v,bed(u,v)))continue
    const kind=l===0?type:wet?'sedge':crop&&r()<.78?'rye':herb
    const growth=(1+(kind==='fern'||kind==='bracken'?.65*oldGrowth:0))*(1-.46*belt.s-.43*belt.n-.45*belt.e)
    const s=growth*(.56+r()*.72)*(.76+.41*swath)*(l&&kind!==type?.71:1)
    const wide=kind==='grass'||kind==='bent'||kind==='rye'
    // Exposed plants hug the heath. The western floor carries wider fans.
    // Shape only the existing stand, retaining every seed and root position.
    const low=1-.17*belt.e-.12*belt.n-.14*belt.s
    const span=1+.09*oldGrowth-.13*belt.s+.05*belt.e
    plant(kind,u,v,r()*6.283,s*(.87+.32*r())*(wide?1.32:1)*span,s*low)
    // Short straggling tufts connect larger plants without hiding the soil.
    if(!l&&!wet&&!crop&&swath>.32){
     const a=r()*6.283
     plant(herb,u+.35*cos(a),v+.35*sin(a),a,.64+.36*r(),.32+.25*r())
    }
   }
  }
  const parts=Object.entries(groups).map(([name,values])=>[streams[name],new Float32Array(values)])
  return {parts,i,j,cx,cz,y:parts.length?(low+high)*.5:0,radius:parts.length?Math.hypot(8.5,(high-low)*.5)+2.6:0}
 }
 // Keep a moving cache of fixed tiles. Upload contiguous transforms only
 // for visible tiles. Overflow opens another reusable draw, never drops a row.
 const cache=new Map(),bounds=new T.Sphere()
 let oldI,oldJ
 return function stream(x,z,planes,turn){
  const X=floor(x/size),Z=floor(z/size)
  if(X!==oldI||Z!==oldJ){
   oldI=X;oldJ=Z
   const span=Math.ceil(range/size)+1
   for(const [id,{i,j}] of cache){
    if((i-X)**2+(j-Z)**2>(range/size+1.5)**2)cache.delete(id)
   }
   for(let i=X-span;i<=X+span;i++)for(let j=Z-span;j<=Z+span;j++){
    if((i-X)**2+(j-Z)**2>(range/size+1.5)**2)continue
    if(!cache.has(key(i,j)))cache.set(key(i,j),tile(i,j))
   }
  }
  for(const s of Object.values(streams)){
   s.page=0
   for(const m of s.pages)m.count=0
  }
  for(const t of cache.values()){
   if(!t.parts.length)continue
   const d=Math.hypot(t.cx-x,t.cz-z)
   if(d>range+12)continue
   bounds.center.set(t.cx,t.y,t.cz)
   bounds.radius=t.radius+4+turn*(d+10)
   if(!planes.intersectsSphere(bounds))continue
   for(const [s,data] of t.parts){
    let m=s.pages[s.page]
    for(let start=0;start<data.length;){
     if(m.count===s.limit)m=s.pages[++s.page]??=batch(root,s.id,'Understory • '+s.id,s.limit)
     const end=min(data.length,start+(s.limit-m.count)*16)
     m.instanceMatrix.array.set(start===0&&end===data.length?data:data.subarray(start,end),m.count*16)
     m.count+=(end-start)/16
     start=end
    }
   }
  }
  for(const s of Object.values(streams))for(const m of s.pages){
   m.visible=m.count>0
   if(!m.visible)continue
   m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16)
   m.instanceMatrix.needsUpdate=true
  }
 }
}
