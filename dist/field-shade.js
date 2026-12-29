import {bed,ground} from './terrain.js'

// The same 32 m tree cells as physics, even when the camera faces away.
// Use the inner, foliage-bearing part of each species' crown. A sparse
// twig, a bare snag (type 5), or the trunk alone is not useful shade.
const centre=[9,12,9.3,11.4,11.4],radius=[2.5,2.6,2.25,2.65,3]
const aspect=[.41,.65,.45,.58,.62]
const range=32
function crown(dx,dy,dz,size,type,sun){
 if(type===5)return false
 // Compress the vertical axis so the ellipsoid becomes a sphere.
 const k=aspect[type],y=(dy+centre[type]*size)*k,sy=sun.y*k
 const t=Math.min(range,Math.max(0,(dx*sun.x+y*sy+dz*sun.z)/(sun.x**2+sy**2+sun.z**2)))
 return (dx-t*sun.x)**2+(y-t*sy)**2+(dz-t*sun.z)**2<(radius[type]*size)**2
}
function shadow(land,x,y,z,sun){
 // Static roofs and walls share the six-samples-per-metre shelter atlas.
 // Read its world tiles directly, leaving the GPU rain window alone.
 const roof=land.shelterMap?.staticAt
 if(roof)for(let i=1;i<=range*6;i++){
  const t=i/6
  if(roof(x+t*sun.x,z+t*sun.z)>y+t*sun.y)return true
 }
 for(let t=1;t<=range;t++){
  if(bed(x+t*sun.x,z+t*sun.z)>y+t*sun.y)return true
 }
 // Planted town trees have individual heights and level foundations.
 if(land.townTrees&&Math.abs(x)<96&&Math.abs(z)<96){
  for(const tree of land.townTrees)
   if(crown(tree.x-x,-y,tree.z-z,tree.h/16,tree.type,sun))return true
 }
 const cells=land.walls?.trees
 if(!cells)return false
 const endX=x+sun.x*range,endZ=z+sun.z*range
 const loX=Math.floor((Math.min(x,endX)-6)/32),hiX=Math.floor((Math.max(x,endX)+6)/32)
 const loZ=Math.floor((Math.min(z,endZ)-6)/32),hiZ=Math.floor((Math.max(z,endZ)+6)/32)
 for(let i=loX;i<=hiX;i++)for(let j=loZ;j<=hiZ;j++){
  const cell=cells.get(i+j*2048)
  if(cell)for(let a=0;a<cell.length;a+=6)
   if(crown(cell[a]-x,cell[a+2]-y,cell[a+1]-z,cell[a+3],cell[a+5],sun))return true
 }
 return false
}

// Thermal exposure advances on the simulation clock. Sample at most every
// sixth of a second during ordinary travel, resampling immediately on a
// jump in position, time, or solar angle. No renderer or save state needed.
const samples=new WeakMap()
export function shadeAt(land,p){
 const sun=land.solar
 if(!sun||sun.y<=0||p.inMessel||p.climate?.light===0)return false
 const {x,z,elapsed}=p,torso=(p.y||0)+1.27-.45*(p.stance||0)
 let last=samples.get(land)
 if(last&&elapsed>=last.time&&elapsed-last.time<1/6&&
   (last.x-x)**2+(last.z-z)**2<1.21&&Math.abs(last.torso-torso)<.32&&
   (sun.x-last.sx)**2+(sun.y-last.sy)**2+(sun.z-last.sz)**2<.0004)return last.shaded
 if(!last){last={};samples.set(land,last)}
 last.x=x;last.z=z;last.torso=torso;last.time=elapsed
 last.sx=sun.x;last.sy=sun.y;last.sz=sun.z
 last.shaded=shadow(land,x,ground(x,z)+torso,z,sun)
 return last.shaded
}
