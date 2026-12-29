import * as T from './lib/three.module.min.js'

// The viewmodel has its own projection and no world transform. Re-express
// world light vectors in that space, using the same slot fades as terrain.
export function viewLighting(hands,cam,{U,hemi,sun,torch,slots,muzzle},shelter){
 const sky=new T.HemisphereLight(),key=new T.DirectionalLight(),flash=new T.DirectionalLight()
 const lamps=slots.map(()=>new T.PointLight(0xffffff,0,0,2))
 hands.add(sky,key,flash,...lamps)
 const inverse=new T.Quaternion(),grip=new T.Vector3(.09,-.19,-.44)
 const copper=new T.Color(0xffad73),wine=new T.Color(0xab3c31)
 let exposure=1,room=0,last
 return function update(t,inside){
  const dt=t-last,k=dt>=0&&dt<.5?1-Math.exp(-dt*8):1
  last=t
  const p=cam.position
  if(!inside)shelter.update(p)
  exposure+=((inside?.055:shelter.covered(p)?.19:1)-exposure)*k
  room+=((inside?1:0)-room)*k
  inverse.copy(cam.quaternion).invert()
  sky.position.set(0,1,0).applyQuaternion(inverse)
  sky.color.copy(hemi.color).lerp(copper,room*.31).lerp(wine,U.blod.value*.18*exposure)
  sky.groundColor.copy(hemi.groundColor).lerp(copper,room*.21)
  sky.intensity=.31+room*.25+hemi.intensity*(.59+.56*exposure)+Math.min(.35,torch.intensity*.022)
  key.position.copy(U.skyKey.value).applyQuaternion(inverse)
  key.color.copy(sun.color)
  key.intensity=sun.intensity*(.1+exposure*1.09)
  let warm=0
  for(let i=0;i<lamps.length;i++){
   const lamp=lamps[i],rgb=U.practicalLight.value[i],slot=slots[i]
   if(!rgb.w){lamp.intensity=0;continue}
   const delta=lamp.position.copy(U.reflectionLamps.value[i]).sub(p).applyQuaternion(inverse).sub(grip)
   const d=delta.length(),r=Math.max(1.68,d)
   const cutoff=Math.max(0,1-(d/slot.distance)**4)
   const energy=rgb.w*cutoff*cutoff/(.66+Math.pow(d,slot.decay))
   // Keep a finite emitting area even if the camera passes the wick.
   if(d<.001)delta.set(0,r,0)
   else delta.multiplyScalar(r/d)
   delta.add(grip)
   lamp.color.setRGB(rgb.x,rgb.y,rgb.z)
   lamp.intensity=r*r*energy/(1+energy*.29)
   warm+=Math.max(0,rgb.x-rgb.z)*energy
  }
  sky.groundColor.lerp(copper,.42*warm/(warm+1.7))
  flash.position.copy(muzzle.position).sub(p).applyQuaternion(inverse).sub(grip)
  flash.color.copy(muzzle.color)
  flash.intensity=muzzle.intensity*.49/(1+flash.position.lengthSq())
 }
}
