import * as T from './lib/three.module.min.js'

// One stream for the entire spark / spray pool. No scene traversal or
// material change per particle. Only the live prefix is drawn and uploaded.
export function impactPool(scene,ground,capacity=54){
 const mesh=new T.InstancedMesh(new T.BoxGeometry(.038,.038,.105),new T.MeshBasicMaterial(),capacity)
 const colors=[0x681614,0x962522,0xffba63,0xcdab89,0x49392c,0x655443].map(c=>new T.Color(c))
 mesh.name='Impact fragments';mesh.frustumCulled=false;mesh.count=0;mesh.visible=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.setColorAt(0,colors[0]);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const slots=Array.from({length:capacity},()=>({o:new T.Object3D(),v:new T.Vector3(),life:0,tint:0}))
 let cursor=0
 function burst(at,dir,blood,critical){
  const rand=Math.random
  for(let i=0;i<(blood?critical?25:17:9);i++){
   const s=slots[cursor++%capacity],o=s.o
   s.tint=(blood?0:2)+i%2;s.life=.16+rand()*.3;o.position.copy(at)
   s.v.set(rand()*3-1.5,rand()*2.7-.38,rand()*3-1.5).addScaledVector(dir,blood?1.9:-1.32)
   o.rotation.set(rand()*3,rand()*3,rand()*3)
   o.scale.setScalar(.23+rand()*(blood?1.3:.6));o.scale.z*=blood?1.28:2.25
   o.updateMatrix()
  }
 }
 // A pair of hooves throws a few dark clods behind the animal.
 // Stick to free slots so a landing never erases a weapon impact.
 function earth(x,z,dx,dz){
  let n=0
  for(const s of slots)if(s.life<=0){
   const o=s.o,side=(n%2?1:-1)*(.14+.14*Math.random()),kick=.48+Math.random()
   const u=x+side*dz,v=z-side*dx
   s.life=.17+.13*Math.random();s.tint=4+n%2
   o.position.set(u,ground(u,v)+.037,v)
   s.v.set(side*dz*3-kick*dx,.55+.93*Math.random(),-side*dx*3-kick*dz)
   o.rotation.set(n*.9,n*.6,n*.42)
   o.scale.set(.47,.56,.24).multiplyScalar(.76+Math.random())
   o.updateMatrix()
   if(++n===8)break
  }
 }
 function advance(dt){
  for(const s of slots)if(s.life>0){
   const p=s.o.position
   s.life-=dt;p.addScaledVector(s.v,dt);s.v.y-=8*dt
   if(s.life>0&&p.y>ground(p.x,p.z))s.o.matrix.setPosition(p)
   else s.life=0
  }
 }
 function upload(){
  let n=0
  for(const s of slots)if(s.life>0){
   mesh.setMatrixAt(n,s.o.matrix);mesh.setColorAt(n++,colors[s.tint])
  }
  mesh.count=n;mesh.visible=n>0
  if(n){
   const a=mesh.instanceMatrix,b=mesh.instanceColor
   a.clearUpdateRanges();b.clearUpdateRanges();a.addUpdateRange(0,n*16);b.addUpdateRange(0,n*3)
   a.needsUpdate=b.needsUpdate=true
  }
 }
 function reset(){for(const s of slots)s.life=0;cursor=0;upload()}
 return {burst,earth,advance,upload,reset}
}
