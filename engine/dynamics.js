import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import {MeshBVH} from 'three-mesh-bvh'

const step=1/60,capacity=24,half=14
const vector=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const zero=vector(),identity=new T.Quaternion()
const dimensions={
 rounds:[.005,.018],ammo:[.0057,.039],warsaw:[.005,.039],
 nato:[.0048,.045],long:[.006,.051],shells:[.010,.068]
}
let initialized

// Mirror a small patch of the game's surface only when a new burst needs
// one. Sample the same diagonal as terrain.bed, including the Tor stairs.
function patch(world,walls,ground,x,z){
 const cx=2*Math.round(x/2),cz=2*Math.round(z/2)
 const body=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(cx,0,cz))
 const side=2*half+1,vertices=new Float32Array(side*side*3),triangles=new Uint32Array((side-1)**2*6)
 let k=0
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
  const n=j*side+i,u=i-half,v=j-half
  vertices[n*3]=u;vertices[n*3+1]=ground(cx+u,cz+v);vertices[n*3+2]=v
  if(i===side-1||j===side-1)continue
  triangles[k++]=n;triangles[k++]=n+side;triangles[k++]=n+1
  triangles[k++]=n+1;triangles[k++]=n+side;triangles[k++]=n+side+1
 }
 world.createCollider(RAPIER.ColliderDesc.trimesh(vertices,triangles).setFriction(.79),body)
 const slides=[]
 for(const w of walls){
  if(Math.abs(w.x-cx)>half+w.w*.5||Math.abs(w.z-cz)>half+w.d*.5)continue
  if(!(w.w>0&&w.d>0&&w.h>0))continue
  const {z,d}=w.panel||w
  const box=RAPIER.ColliderDesc.cuboid(w.w*.5,w.h*.5,d*.5)
  const at=vector(w.x-cx,ground(w.x,w.z)+w.y+w.h*.5,z-cz)
  box.setTranslation(at.x,at.y,at.z)
  const collider=world.createCollider(box,body)
  if(w.panel)slides.push({panel:w.panel,collider,at})
 }
 return {body,cx,cz,slides}
}

// A single draw for all calibers. Rim, extractor groove and a hollow mouth
// are turned from one profile, then scaled to the spent case dimensions.
function brass(scene){
 const profile=[[0,-.5],[1.08,-.5],[1.08,-.44],[.89,-.439],[.89,-.39],[1,-.38],[.93,.5],[.77,.5],[.77,.22],[0,.22]]
 const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),10)
 const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),capacity)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 mesh.name='Spent cases'
 mesh.visible=false
 mesh.count=0
 scene.add(mesh)
 return mesh
}

export async function createDynamics(scene,walls,{blade},ground){
 await (initialized??=RAPIER.init())
 const world=new RAPIER.World({x:0,y:-9.81,z:0})
 world.timestep=step
 world.integrationParameters.maxCcdSubsteps=2
 const cases=brass(scene),pool=[],matrix=new T.Matrix4(),color=new T.Color()
 const available=[],pos=vector(),speed=vector(),spin=vector(),right=vector(1,0,0)
 const axis=new T.Quaternion()
 // Inactive brass keeps its Rapier handles, collider, and transform storage.
 for(let i=0;i<capacity;i++){
  const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
   .setCcdEnabled(true).setLinearDamping(.12).setAngularDamping(.54))
  const collider=world.createCollider(RAPIER.ColliderDesc.cylinder(.0195,.0057)
   .setMass(.006).setRestitution(.32).setFriction(.55),body)
  body.setEnabled(false)
  available.push({body,collider,scale:vector(),expires:0,tint:0})
 }
 function release(a){a.body.setEnabled(false);available.push(a)}
 const rotation=new T.Quaternion(),origin=blade.position.clone(),pivot=vector(0,1.05,0)
 const hook=world.createRigidBody(RAPIER.RigidBodyDesc.fixed()
  .setTranslation(origin.x,origin.y+pivot.y,origin.z))
 const sign=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
  .setTranslation(origin.x,origin.y,origin.z).setAngularDamping(.86))
 world.createCollider(RAPIER.ColliderDesc.cuboid(.905,.7275,.0645).setMass(15),sign)
 const joint=world.createImpulseJoint(RAPIER.JointData.revolute(zero,pivot,vector(1,0,0)),hook,sign,true)
 joint.setLimits(-.46,.46)
 // All sign meshes were baked in the same frame. Keep the BVHs in that
 // frame and transform the ray, so motion never requires a rebuild.
 const trees=blade.children.filter(m=>m.isMesh).map(m=>new MeshBVH(m.geometry,{indirect:true}))
 const inverse=new T.Matrix4(),localRay=new T.Ray(),hit=vector(),impulse=vector()
 const seen=new WeakSet()
 let support,clock=0,accumulator=0,cursor=0,serial=0,dirty=false
 function sweep(ray,length,velocity,salvo){
  if(!(length>0)||seen.has(salvo)||ray.origin.distanceToSquared(origin)>(length+2)**2||
     ray.distanceSqToPoint(origin)>4)return false
  blade.updateWorldMatrix(true,false)
  localRay.copy(ray).applyMatrix4(inverse.copy(blade.matrixWorld).invert())
  let nearest
  for(const tree of trees){
   const contact=tree.raycastFirst(localRay,T.DoubleSide,0,nearest?.distance??length)
   if(contact)nearest=contact
  }
  if(!nearest)return false
  if(salvo)seen.add(salvo)
  // One response per salvo, even for buckshot or a sweep split at a face.
  ray.at(nearest.distance,hit)
  impulse.copy(velocity).multiplyScalar(.006).clampLength(0,5)
  sign.applyImpulseAtPoint(impulse,hit,true)
  return true
 }
 function hideOutside(p){
  for(let i=pool.length-1;i>=0;i--){
   const a=pool[i],q=a.body.translation()
   if(a.expires<=clock||Math.abs(q.x-p.x)>half-1||Math.abs(q.z-p.z)>half-1){
    release(a)
    pool[i]=pool[pool.length-1];pool.pop()
    dirty=true
   }
  }
 }
 function eject(cam,gun,offset){
  // A break-action double keeps both cases until its breech is opened.
  if(gun.ammo==='shells'&&gun.cap===2)return
  const p=cam.position
  if(!support||Math.abs(p.x-support.cx)>7||Math.abs(p.z-support.cz)>7){
   if(support)world.removeRigidBody(support.body)
   support=patch(world,walls,ground,p.x,p.z)
   hideOutside(p)
  }
  const a=available.length?available.pop():pool[cursor++%capacity]
  const {body,collider}=a
  const [radius,length]=dimensions[gun.ammo]??dimensions.ammo
  if(offset)pos.copy(offset)
  else pos.set(.085,-.093,-.238)
  pos.applyQuaternion(cam.quaternion).add(p)
  const variation=Math.sin(++serial*2.399963)
  speed.set(1.84+variation*.29,1.29+variation*.21,.37).applyQuaternion(cam.quaternion)
  axis.setFromAxisAngle(right,-Math.PI/2).premultiply(cam.quaternion)
  if(!body.isEnabled()){pool.push(a);body.setEnabled(true)}
  if(a.scale.x!==radius||a.scale.y!==length){
   collider.setRadius(radius);collider.setHalfHeight(length/2)
   collider.setMass(gun.ammo==='shells'?.012:.006)
   body.recomputeMassPropertiesFromColliders()
   a.scale.set(radius,length,radius)
  }
  body.setTranslation(pos,true);body.setRotation(axis,true)
  body.setLinvel(speed,true);body.setAngvel(spin.set(8+variation*4,22,17),true)
  a.expires=clock+6;a.tint=gun.ammo==='shells'?0x962e1a:0xd4a458
  dirty=true
 }
 function sync(){
  blade.position.copy(sign.translation())
  blade.quaternion.copy(sign.rotation())
  if(!dirty&&!pool.length)return
  cases.visible=pool.length>0
  cases.count=pool.length
  for(let i=0;i<pool.length;i++){
   const a=pool[i]
   cases.setMatrixAt(i,matrix.compose(a.body.translation(),rotation.copy(a.body.rotation()),a.scale))
   if(dirty)cases.setColorAt(i,color.setHex(a.tint))
  }
  if(dirty&&cases.instanceColor)cases.instanceColor.needsUpdate=true
  cases.instanceMatrix.needsUpdate=true
  dirty=false
 }
 function update(dt,p){
  if(!(dt>0))return
  const nearby=Math.abs(p.x-origin.x)<29&&Math.abs(p.z-origin.z)<29
  if(!nearby&&!pool.length)return
  const wind=nearby?p.climate?.wind??0:0
  accumulator+=Math.min(dt,step*4)
  if(accumulator<step)return
  // Empty cases follow the same doors as projectiles even when the
  // surrounding patch was built before the gate opened.
  if(support)for(const {panel,collider,at} of support.slides){
   if(at.z===panel.z-support.cz)continue
   at.z=panel.z-support.cz
   collider.setTranslationWrtParent(at)
  }
  while(accumulator>=step){
   accumulator-=step;clock+=step
   if(wind)sign.applyImpulse(impulse.set(0,0,wind*step*(9*Math.sin(clock*2.3)+4*Math.sin(clock*4.71))),true)
   world.step()
  }
  hideOutside(p)
  sync()
 }
 function reset(){
  for(const a of pool)release(a)
  pool.length=0
  if(support){world.removeRigidBody(support.body);support=undefined}
  cursor=clock=serial=accumulator=0
  sign.setTranslation(origin,true);sign.setRotation(identity,true)
  sign.setLinvel(zero,true);sign.setAngvel(zero,true)
  dirty=true;sync()
 }
 function dispose(){
  reset()
  cases.removeFromParent();cases.dispose();cases.geometry.dispose();cases.material.dispose()
  world.free()
 }
 return {sweep,eject,update,reset,dispose}
}
