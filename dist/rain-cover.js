import * as T from './lib/three.module.min.js'
import {sceneryGeometry} from './scenery.js'
import {ground} from './terrain.js'

// The window moves in integral metres, so its sample centres always hit the
// same world lattice. Rasterise fixed roofs once at bind time. A sparse tile
// atlas only costs memory where there is shelter. The shader still receives
// one 256² Float32 window and the CPU and GPU share exact sample positions.
export function rainCover(scene,U,skip){
 const N=256,S=6,side=64,empty=-10000
 const heights=new Float32Array(N*N),origin=new T.Vector2(1e5,1e5)
 const tex=new T.DataTexture(heights,N,N,T.RedFormat,T.FloatType)
 U.rainTop={value:tex};U.rainCorner={value:origin}
 const tiles=new Map(),key=(x,z)=>x*4096+z
 const box=new T.Box3(),a=new T.Vector3(),b=a.clone(),c=a.clone()
 function collect(o){
  if(skip.includes(o)||o.isCamera||o.isLight)return
  if(o.isMesh&&!o.isSkinnedMesh&&(!o.isInstancedMesh||o.userData.staticProps)&&!o.material.transparent&&!o.material.isShaderMaterial){
   const geom=sceneryGeometry(o)
   if(!geom.boundingBox)geom.computeBoundingBox()
   box.copy(geom.boundingBox).applyMatrix4(o.matrixWorld)
   const l=box.min,h=box.max
   if(h.x-l.x>.21&&h.z-l.z>.21&&h.x-l.x<400&&h.z-l.z<400)project(o,geom)
  }
  for(const child of o.children)collect(child)
 }
 function bind(){
  tiles.clear();origin.set(1e5,1e5)
  scene.updateMatrixWorld(true)
  collect(scene)
 }
 function project(o,geo){
  const verts=geo.attributes.position,idx=geo.userData.offlineIndex??geo.index?.array
  const read=(p,i)=>{p.fromBufferAttribute(verts,idx?idx[i]:i).applyMatrix4(o.matrixWorld)
   p.x=p.x*S-.5;p.z=p.z*S-.5}
  let lastKey=Infinity,tile
  for(let i=0,n=idx?idx.length:verts.count;i<n;i+=3){
   read(a,i);read(b,i+1);read(c,i+2)
   const x0=Math.ceil(Math.min(a.x,b.x,c.x)),x1=Math.floor(Math.max(a.x,b.x,c.x))
   const z0=Math.ceil(Math.min(a.z,b.z,c.z)),z1=Math.floor(Math.max(a.z,b.z,c.z))
   if(x1<x0||z1<z0)continue
   b.sub(a);c.sub(a)
   const det=b.x*c.z-c.x*b.z
   if(Math.abs(det)<.18)continue
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
    const u=((x-a.x)*c.z-(z-a.z)*c.x)/det,v=((z-a.z)*b.x-(x-a.x)*b.z)/det
    if(u>=-.001&&v>=-.001&&u+v<=1.001){
     const k=key(Math.floor(x/side),Math.floor(z/side))
     if(k!==lastKey){
      lastKey=k;tile=tiles.get(k)
      if(!tile){tile=new Float32Array(side*side).fill(empty);tiles.set(k,tile)}
     }
     const j=(z&(side-1))*side+(x&(side-1))
     tile[j]=Math.max(tile[j],a.y+u*b.y+v*c.y)
    }
   }
  }
 }
 function update(p){
  if(Math.abs(p.x-origin.x-N/(2*S))<7&&Math.abs(p.z-origin.y-N/(2*S))<7)return
  const ox=Math.round(p.x)*S-N/2,oz=Math.round(p.z)*S-N/2
  origin.set(ox/S,oz/S);heights.fill(empty)
  for(let z=Math.floor(oz/side)*side;z<oz+N;z+=side)
  for(let x=Math.floor(ox/side)*side;x<ox+N;x+=side){
   const tile=tiles.get(key(x/side,z/side))
   if(!tile)continue
   const left=Math.max(ox,x),right=Math.min(ox+N,x+side),end=Math.min(oz+N,z+side)
   for(let row=Math.max(oz,z);row<end;row++){
    let src=(row-z)*side+left-x,dst=(row-oz)*N+left-ox
    for(let i=left;i<right;i++)heights[dst++]=tile[src++]
   }
  }
  tex.needsUpdate=true
 }
 function at(x,z){
  const i=Math.floor((x-origin.x)*S),j=Math.floor((z-origin.y)*S)
  return i<0||j<0||i>=N||j>=N?empty:heights[j*N+i]
 }
 // The moving rain texture can be stale in dry weather. Thermal shade
 // samples the same fixed roof tiles without moving or uploading it.
 function staticAt(x,z){
  const i=Math.floor(x*S),j=Math.floor(z*S)
  const tile=tiles.get(key(Math.floor(i/side),Math.floor(j/side)))
  return tile?tile[(j&(side-1))*side+(i&(side-1))]:empty
 }
 return {bind,at,staticAt,update,covered:p=>at(p.x,p.z)>Math.max(p.y,ground(p.x,p.z)+.75)}
}
