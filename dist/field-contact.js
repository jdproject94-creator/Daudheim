import {ground} from './terrain.js'

// A non-blocking crossing on the same clipped ray used for damage. The
// endpoint may be a nearer actor or concrete, including a dock above water.
export function waterContact(water,lists,splash){
 const states=new WeakMap()
 function sweep({origin,direction},length){
  if(Math.abs(direction.y)<1e-7)return
  const level=water.uniforms.uWaterLevel.value,d=(level-origin.y)/direction.y
  if(d<=0||d>length)return
  const x=origin.x+d*direction.x,z=origin.z+d*direction.z
  if(ground(x,z)<level-.004){
   water.ripple(x,z,1.2)
   if(direction.y<0)splash?.(x,level,z,direction)
  }
 }
 function update(t,eye){
  const level=water.uniforms.uWaterLevel.value
  for(const list of lists)for(const actor of list){
   const root=actor.root??actor.model?.root
   if(!root?.visible||actor.active===false||actor.hp<=0||actor.death>0||actor.type==='pike')continue
   const pos=root.position,dx=pos.x-eye.x,dz=pos.z-eye.z
   if(dx*dx+dz*dz>52*52||pos.y>level+.1)continue
   const dog=actor.type==='dog',surge=dog?actor.body?.position.z||0:0
   const x=pos.x+Math.sin(root.rotation.y)*surge,z=pos.z+Math.cos(root.rotation.y)*surge
   let prev=states.get(actor)
   if(!prev){prev={x,z,t,at:t,travel:0};states.set(actor,prev)}
   const step=Math.hypot(x-prev.x,z-prev.z)
   if(step>2.5||t<prev.t||t-prev.t>.42){prev.travel=0;prev.at=t}
   else prev.travel+=step
   prev.t=t;prev.x=x;prev.z=z
   if(prev.travel<(dog?.44:.69)||t-prev.at<.16)continue
   if(dog&&actor.attack>.24&&actor.attack<.695)continue
   prev.at=t;prev.travel=0
   if(ground(x,z)<level-.012)water.ripple(x,z,dog?.59:.81)
  }
 }
 return {sweep,update}
}
