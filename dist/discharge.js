import * as T from './lib/three.module.min.js'

// All lengths here are metres. Crossed, feathered strips retain a narrow
// profile side-on. Their root stays at the crown as the flame collapses.
function lightMesh(build){
 const pos=[],color=[],index=[]
 function strip(angle,rows){
  const c=Math.cos(angle),s=Math.sin(angle)
  const base=pos.length/3
  for(const [z,x,y,r,g,b,a,width] of rows){
   for(const k of [-1,0,1]){
    pos.push(x+k*c*width,y+k*s*width,z)
    color.push(r,g,b,k?0:a)
   }
  }
  for(let j=base;j<base+3*(rows.length-1);j+=3){
   for(const k of [j,j+1])index.push(k,k+1,k+3,k+1,k+4,k+3)
  }
 }
 build(strip)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,4))
 g.setIndex(index)
 return g
}
const flame=lightMesh(strip=>{
 for(const angle of [0,1.57,2.35]){
  strip(angle,[[0,0,0,1,.84,.51,.7,.009],[.034,0,0,1,.91,.68,.74,.024],
   [.102,0,0,1,.49,.1,.34,.038],[.176,.002,.003,1,.22,.032,.12,.021],[.237,0,0,1,.08,.01,0,.002]])
 }
 // Uneven sheets of hot gas and a few short incandescent streaks.
 for(let i=0;i<9;i++){
  const a=i*2.4,c=Math.cos(a),s=Math.sin(a),r=.022+.027*(i%4)/3,z=.108+.142*((i*5)%9)/8
  strip(a+1.12,[[.009,0,0,1,.64,.23,.35,.006],[.053,.41*r*c,.41*r*s,1,.42,.08,.38,.018],
   [z*.71,r*c,r*s,1,.17,.024,.15,.011],[z,1.24*r*c,1.24*r*s,1,.08,.008,0,.001]])
  if(i%2===0)strip(a,[[z,r*c,r*s,1,.26,.06,0,.001],[z+.026,1.11*r*c,1.11*r*s,1,.49,.13,.85,.002],[z+.034,1.15*r*c,1.15*r*s,1,.24,.03,0,.001]])
 }
})
const streak=lightMesh(strip=>{
 for(const a of [0,Math.PI/2])strip(a,[
  [0,0,0,1,.23,.025,0,.07],[.55,0,0,1,.4,.055,.37,.52],
  [.91,0,0,1,.72,.32,.92,1],[1,0,0,1,.86,.56,.04,.08]])
})
const additive=opacity=>new T.MeshBasicMaterial({vertexColors:true,transparent:true,
 depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,opacity})
const levels=[.08,.18,.31,.52,.78,1].map(additive)
export function muzzleJet(socket){
 const jet=new T.Mesh(flame,levels[5])
 jet.name='Powder jet';jet.visible=false
 socket.add(jet)
 return jet
}
// HUD weapons face -Z and use centimetres. World weapons face +Z.
// Never rescale the socket itself (also used for cover, rain and smoke).
export function ignite(jet,age,phase,size=1,port=false,quiet=false){
 const life=quiet?.024:.044
 jet.visible=age>=0&&age<life
 if(!jet.visible){
  jet.rotation.z=0;jet.scale.setScalar(1);jet.material=levels[5]
  return false
 }
 const fade=1-age/life
 jet.material=levels[quiet?Math.floor(fade*2):Math.round(fade*5)]
 jet.rotation.z=port?phase*.12:phase*5
 const width=size*(.71+.29*fade)
 jet.scale.set(width*(port?1.72:1),width*(port?.75:1),size*(.84+.18*Math.sin(phase*7))*(.45+.55*fade))
 return true
}
export function fieldFlash(socket,age,phase=0){
 if(age>=.044&&!socket.visible&&!socket.children[0].visible)return
 const quiet=socket.parent.userData.rifle==='val'
 socket.visible=ignite(socket.children[0],age,phase,1,false,quiet)
}
// A streak represents the last few milliseconds of travel. Once emitted,
// it is independent of recoil. Both ends stop at the first solid surface.
const forward=new T.Vector3(0,0,1)
export function tracerPool(scene,count=24){
 const pool=Array.from({length:count},()=>{
  const mesh=new T.Mesh(streak,levels[4])
  mesh.name='Tracer';mesh.visible=false;scene.add(mesh)
  return {mesh,start:new T.Vector3(),axis:new T.Vector3()}
 })
 let cursor=0
 function sample(b,age){
  const head=Math.min(b.stop,b.speed*(age+.003))
  const tail=Math.max(0,b.speed*(age-.001))
  const o=b.mesh
  o.visible=head-tail>.005
  if(!o.visible)return
  o.position.copy(b.start).addScaledVector(b.axis,tail)
  o.scale.set(b.width,b.width,head-tail)
 }
 function emit(origin,direction,stop,speed,width=.032,now){
  if(!(stop>.01&&speed>0)||!direction.lengthSq())return
  const b=pool[cursor++%count]
  b.start.copy(origin);b.axis.copy(direction).normalize()
  b.stop=stop;b.speed=speed;b.age=0;b.width=width;b.born=now
  b.mesh.quaternion.setFromUnitVectors(forward,b.axis)
  sample(b,0)
  return b.mesh
 }
 function advance(dt,now){
  // Tor watchmen fire before the patrol tick, road crews afterwards.
  for(const b of pool)if(b.mesh.visible&&(now===undefined||now!==b.born)){
   b.age+=dt
   sample(b,b.age)
  }
 }
 function clear(){for(const b of pool)b.mesh.visible=false}
 return {advance,emit,clear}
}

// The hands have a narrower camera. Reproject the actual fitted tip (including
// inertia and attachments) at the same depth into the world camera.
export function projectedTip(out,muzzle,eye,cam){
 muzzle.getWorldPosition(out)
 eye.worldToLocal(out)
 const a=eye.projectionMatrix.elements,b=cam.projectionMatrix.elements
 out.x*=a[0]/b[0];out.y*=a[5]/b[5]
 return cam.localToWorld(out)
}

// Observe the player's swept round. Only its first segment starts on the
// HUD barrel. Subsequent samples follow the actual drag and gravity arc.
export function playerTrail(scene){
 const mesh=new T.Mesh(streak,levels[2])
 mesh.name='Outgoing tracer';mesh.visible=false;scene.add(mesh)
 const tail=new T.Vector3(),head=new T.Vector3(),axis=new T.Vector3()
 let tracked,first=false,pending=false
 function start(group){tracked=group;first=true}
 function sweep(ray,d,velocity,group){
  if(!tracked||tracked!==group)return
  ray.at(d,head)
  tail.copy(head).addScaledVector(ray.direction,-Math.min(d,velocity.length()*.003))
  pending=true
 }
 function draw(muzzle,eye,cam,fieldMuzzle){
  mesh.visible=false
  if(!pending)return
  pending=false
  if(first){
   first=false
   if(fieldMuzzle)fieldMuzzle.getWorldPosition(tail)
   else projectedTip(tail,muzzle,eye,cam)
   // A hit between the camera and the gun must never leave a backward streak.
   if(head.distanceToSquared(cam.position)<=tail.distanceToSquared(cam.position))return
  }
  axis.subVectors(head,tail)
  const d=axis.length()
  if(d<.03)return
  mesh.position.copy(tail)
  mesh.quaternion.setFromUnitVectors(forward,axis.normalize())
  mesh.scale.set(.009,.009,Math.min(d,2.6))
  mesh.visible=true
 }
 function clear(){tracked=null;pending=first=mesh.visible=false}
 return {start,sweep,draw,clear}
}
