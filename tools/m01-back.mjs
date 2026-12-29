import {fitting} from '../dist/m01-motion.mjs'
import {kitFor,houses} from '../dist/wardrobe.js'
import * as T from '../dist/lib/three.module.min.js'
// Sample the back panel against the coat in the two padded bands.
const ray=new T.Raycaster(),pt=new T.Vector3(),dir=new T.Vector3()
const results={}
for(const k of houses.keys()){
 const a=fitting(k)
 for(let b=1;b<=3;b++)for(let r=1;r<=3;r++)for(let g=0;g<2;g++){
  const kit=kitFor(k,b,0,r)
  a.wear(kit,g);a.pose('Idle',0)
  const chest=a.root.getObjectByName('torso'),pack=a.root.getObjectByName('Backpack'),coat=chest.children.find(o=>o.isMesh&&!o.name)
  pack.traverse(o=>{if(o.isMesh)o.material.side=T.DoubleSide});coat.material.side=T.DoubleSide
  let delta=-Infinity
  for(let y=.22;y<.49;y+=.03)for(let x=-.09;x<.101;x+=.03){
   const pos=pt.set(x,y,0).applyMatrix4(chest.matrixWorld)
   dir.set(0,0,-1).transformDirection(chest.matrixWorld);ray.set(pos,dir)
   const inner=ray.intersectObject(pack,true)[0]
   if(!inner)continue
   pos.addScaledVector(dir,.45)
   ray.set(pos,dir.negate())
   const wall=ray.intersectObject(coat,false)[0]
   if(wall)delta=Math.max(delta,.45-wall.distance-inner.distance)
  }
  ;(results[kit.pack]??=[]).push([Math.round(delta*1000),k,b,g])
 }
 a.dispose()
}
for(const [k,v] of Object.entries(results)){v.sort((a,b)=>a[0]-b[0]);console.log(k,v.length,v[0],v.at(-1),'gaps',v.filter(a=>a[0]<0).length)}
