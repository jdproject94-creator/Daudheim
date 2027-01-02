import {paintedLength} from './m01-hair.mjs'
import * as T from './lib/three.module.min.js'
import {castAhead} from './cast-ahead.js'
import {person} from './appearance.js'
import {points,faces,indices,uv} from './m01-mesh.js'
import {fitPoint} from './shape-fit.mjs'
import {pool,m01Map,m01HeadMap,headUV} from './m01-look.mjs'

// Geometry is independent of dye. Keep the dressing room from retaining
// every discarded randomisation or evicting full body maps while browsing.
const cuts=new Map(),heads=new Map(),bodies=new Map()
function shared(cache,key,limit,build,release){
 const value=cache.get(key)
 if(value){
  cache.delete(key);cache.set(key,value)
  return value
 }
 if(cache.size>=limit){
  const first=cache.keys().next().value
  release(cache.get(first));cache.delete(first)
 }
 const next=build()
 cache.set(key,next)
 return next
}
const profile=p=>p.skin!=null&&p.seed!=null?p:person({...p,player:p.player??true})
function skinKey(p,headOnly=true,asleep=false,nightshirt=false){
 return [p.gender,p.face,p.skin,p.toneIndex,p.eyes,p.color,p.hair,p.beard,p.mustache,
  asleep,nightshirt,!headOnly&&!!p.gloves].join('/')
}
let ahead
export function prepareHeads(stats){
 if(typeof Worker==='undefined')return
 ahead??=castAhead(heads,stats)
 if(!ahead)return
 // Forecast profiles are immutable and replaced on reassignment.
 const entries=[],keys=new WeakMap()
 return profiles=>{
  entries.length=0
  for(const profile of profiles){
   let entry=keys.get(profile)
   if(!entry){entry={key:skinKey(profile),profile};keys.set(profile,entry)}
   if(!heads.has(entry.key))entries.push(entry)
  }
  ahead.plan(entries)
 }
}
export function castSkin(source,{headOnly=false,asleep=false,nightshirt=false}={}){
 const p=profile(source)
 const key=skinKey(p,headOnly,asleep,nightshirt)
 return shared(headOnly?heads:bodies,key,headOnly?96:8,()=>{
  const spec={...p,asleep,nightshirt}
  const map=headOnly?m01HeadMap(spec,ahead?.take(key)):m01Map(spec)
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,flatShading:!headOnly,side:T.DoubleSide})
  mat.userData.shared=true
  return mat
 },m=>{m.map.dispose();m.dispose()})
}

// M01's paint islands duplicate each corner. Compute a plane from both
// diagonals, then share part of its normal across the original cage. Keep
// the ear folds, jaw underside and collar on their own shading boundaries.
function facialPlanes(g){
 const {position,normal}=g.attributes
 const first=832,end=1072
 const shared=new Map(),planes=[]
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(let q=first;q<end;q++){
  const v=(q-first)*4
  a.fromBufferAttribute(position,v+2).sub(c.fromBufferAttribute(position,v))
  b.fromBufferAttribute(position,v+3).sub(c.fromBufferAttribute(position,v+1))
  const plane=new T.Vector3().crossVectors(a,b).normalize()
  planes.push(plane)
  for(const id of faces[q]){
   if(!shared.has(id))shared.set(id,new T.Vector3())
   shared.get(id).add(plane)
  }
 }
 for(const n of shared.values())n.normalize()
 for(let q=first;q<end;q++){
  const plane=planes[q-first]
  for(let j=0;j<4;j++){
   const v=(q-first)*4+j
   const n=shared.get(faces[q][j])
   // Preserve a harder break under the nose and at the closed lips.
   a.copy(plane).lerp(n,plane.dot(n)<.82?.28:.58).normalize()
   normal.setXYZ(v,a.x,a.y,a.z)
  }
 }
}

const EYE=1.661,DEPTH=.012
// Bare M01 crown and chin relative to the shared eye pivot.
export function headLimits({gender=0,face=1}){
 const height=i=>fitPoint(...points[i],gender,face)[1]-EYE
 return {crown:height(1100),chin:height(1094)}
}
// A rigid head rotates about the existing eye joint. The free collar and
// the M01 torso both meet its lower perimeter at bind points 178..189.
function cut(shape,covered,part){
 const pos=[],tex=[],colors=[],ix=[],vertices=new Map()
 function point(i){
  if(vertices.has(i))return vertices.get(i)
  let [x,y,z]=fitPoint(...points[i],shape.gender,shape.face)
  if(part==='socket'){
   // The shirt carries this separate neck when the head turns or leans.
   // Continue inside the skull to prevent light leaking under the jaw.
   // Seat the lower ring inside the shoulders, including narrower work
   // and patrol coats. Only the clothed neck needs this allowance.
   if(i<154){x*=.77;z*=.77;y-=.023}
   if(i>=178){
    x*=.855;z=z*.86-.005;y=1.609
   }
   y-=.94
  }else{
   if(covered){
    // Ease the outer rim in under hats. Fade to zero at the lobe
    // and at the welded temple, leaving the forehead and jaw alone.
    if(i>=1102){
     const rim=Math.min(1,Math.max(0,(Math.abs(x)-.082)/.006))
     x-=Math.sign(x)*.002*rim*Math.min(1,Math.max(0,(y-1.639)/.016))
    }
    // Compress the crown above the brow.
    const w=Math.min(1,Math.max(0,(y-1.672)/.08))
    x*=1-.116*w;y-=.018*w;z*=1-.14*w
   }
   y-=EYE;z-=DEPTH
  }
  const xyz=[x,y,z]
  vertices.set(i,xyz)
  return xyz
 }
 function patch(lo,hi){
  for(let q=lo;q<hi;q++){
   const offset=pos.length/3
   for(let c=0;c<4;c++){
    const [u,v]=uv[q][c]
    pos.push(...point(faces[q][c]))
    tex.push(...headUV(u,1-v))
    colors.push(1,1,1)
   }
   for(const k of indices[q])ix.push(offset+k)
  }
 }
 if(part!=='socket')patch(832,faces.length)
 if(part!=='head')patch(136,172)
 const g=new T.BufferGeometry()
 for(const [key,data,n] of [['position',pos,3],['uv',tex,2],['color',colors,3]])
  g.setAttribute(key,new T.Float32BufferAttribute(data,n))
 g.setIndex(ix);g.computeVertexNormals()
 if(part!=='socket')facialPlanes(g)
 g.name='M01 '+part
 Object.assign(g.userData,{shared:true,rig:'RIG_BASE_M01_SPEC',face:shape.face,gender:shape.gender,covered})
 return g
}
function geometry(p,covered,part){
 const shape=pool.fromProfile(p)
 const key=[shape.gender,shape.face,covered,part].join('/')
 return shared(cuts,key,80,()=>cut(shape,covered,part),g=>g.dispose())
}
export function neckSocket(p){return geometry(p,false,'socket')}
export function castHead(source,{covered=false,masked=false,asleep=false,neck=true}={}){
 if(masked)return new T.Group()
 const p=profile(source)
 const g=geometry(p,covered,neck?'head+neck':'head')
 const face=new T.Mesh(g,castSkin(p,{headOnly:true,asleep}))
 face.name='Visage'
 if(!covered&&!asleep){
  const length=paintedLength(pool.fromProfile(p))
  if(length){length.position.set(0,-EYE,-DEPTH);face.add(length)}
 }
 return face
}
