import * as T from './lib/three.module.min.js'

// Locations on the gun are centimetres. Once a bead breaks free, its
// motion belongs to the eye scene, independent of recoil or reloading.
export function weaponRain(eye,{receiver,muzzle,finish}){
 const drops=Array.from({length:22},()=>({pos:new T.Vector3()}))
 const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshPhongMaterial({specular:0xaab5c0,shininess:46}),drops.length)
 mesh.frustumCulled=false
 const m=new T.Matrix4(),red=new T.Color(0xb32619),clear=new T.Color(0xbdd4dc),color=new T.Color()
 eye.add(mesh)
 let wet,blood,key
 function reset(){
  if(key)finish?.(0,0,key.split('~')[0])
  wet=blood=0;mesh.visible=false;mesh.count=0
  for(const q of drops)q.life=-1
 }
 function update(dt,id,{rain,blod},covered){
  if(key!==id){reset();key=id}
  if(!id)return
  const feed=covered?0:rain
  wet=Math.max(0,Math.min(1,wet+dt*(feed*1.3-.13)))
  blood+=(Math.min(1,blod*2)-blood)*Math.min(1,dt*feed*2)
  mesh.count=0
  if(!wet){reset();return}
  const model=id.split('~')[0],talon=model==='val',kbp=model==='pm'
  if(talon||kbp||model==='stk47')finish?.(wet,blood,model)
  receiver.updateWorldMatrix(true,false)
  for(const q of drops){
   if(q.life<0){
    if(Math.random()>dt*wet*.85)continue
    const tube=Math.random()<.42
    q.z=tube?muzzle.position.z+Math.random()*5:Math.min(-3,muzzle.position.z*.46)*Math.random()
    q.x=(Math.random()<.5?-1:1)*(tube?.73:2.28)
    q.y=tube?muzzle.position.y-.7:-2.4
    if(kbp){
     // Run down the slide flats, with a second drip under the lamp bezel.
     if(tube){q.x=Math.sign(q.x)*.92;q.y=muzzle.position.z<-16?-.42:-4.96}
     else {q.x=Math.sign(q.x)*1.47;q.y=.43}
    }else if(talon){
     // Follow the lower edge of the shroud and the exposed receiver flats.
     if(tube){q.x*=1.84;q.y=-1.24}
     else {q.x=Math.sign(q.x)*(q.z<-16.5?2.39:1.96);q.y=q.z<-16.5?-1.37:-.4}
    }
    q.life=0;q.release=.26+Math.random()*.58;q.size=.0012+Math.random()*.00155;q.red=blood
   }
   q.life+=dt
   const a=q.life-q.release
   if(a>.33){q.life=-1;continue}
   if(a<=0)eye.worldToLocal(q.pos.set(q.x,q.y-2.6*q.life,q.z).applyMatrix4(receiver.matrixWorld))
   else q.pos.y-=a*dt*6.4
   const w=q.size*Math.min(1,q.life*6,wet*5)
   m.makeScale(w,w*(1.4+Math.max(0,a)*20),w).setPosition(q.pos)
   mesh.setMatrixAt(mesh.count,m)
   mesh.setColorAt(mesh.count++,color.copy(clear).lerp(red,Math.sqrt(q.red)))
  }
  mesh.visible=mesh.count>0
  if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
 reset()
 return {update,reset,mesh}
}
