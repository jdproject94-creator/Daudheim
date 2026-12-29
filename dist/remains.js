import * as T from './lib/three.module.min.js'
import {makeBeast,wornMaterial} from './actors.js'
import {issueFor} from './field-issue.js'
import {patrolModel} from './patrol.js'
import {monsterRig} from './monsterrigs.js'
import {redDeer} from './red-deer.js'
import {makeHollow} from './hollow.js'
import {water,ground} from './terrain.js'
import {dist} from './movement.js'
import {rng} from './sector.js'
import {dressFace} from './wardrobe.js'
import {captureFall,animateFall,recycleFall,fallenKey,fallenLook} from './ragdoll.js'

// Offscreen patrol casualties have no living rig to capture. Give them a
// shared static shell. Local kills use the pose-preserving physical rig.
const types={barrow:'shambler','corpse hound':'dog','stray dog':'dog','wild boar':'boar','horned brute':'brute','marsh pike':'pike','fog lurker':'lurker','swamp behemoth':'behemoth','static hound':'static','zealots':'zealot'}
const library=new Map()
const searchJoints=new Set(['body','torso','head','mask','knee-1','knee1','fore-1','fore1'])
export function warmRemains(team){
 shell({human:true,team,rifle:issueFor(0,team)})
 if(team===3)shell({human:true,team,rifle:'val'})
}
function shell(d){
 const key=(d.name||'').toLowerCase(),type=d.type||types[key]||(d.human?'outlaw':key)
 const team=d.team??(type==='zealot'?2:key==='cinders'?1:0),rifle=d.human?d.rifle||issueFor(0,team):undefined
 const id=d.human?'patrol'+fallenKey({...d,team,rifle}):type+team+'-'+(d.barrow||0)
 if(library.has(id))return library.get(id)
 const model=d.human?patrolModel(team,rifle) :type==='deer'?redDeer():type==='dog'||type==='boar'?makeBeast(type):type==='hollow'?makeHollow(109):monsterRig(type,d.barrow)
 // Settle the same physical constraints once per archetype, then bake
 // its vertex positions. Keep UVs and material groups intact.
 if(d.human){
  const {row,kit}=fallenLook({...d,team})
  model.dress(row,kit)
 }
 model.pose({rifle,optic:d.optic,phase:0,hit:0,time:3,stride:0,walk:0,attack:0,rush:0,leap:0,duck:0,ready:0,recoil:0,pitch:0,rain:0,wind:0},3)
 const drop={type,team,human:d.human,rifle,barrow:d.barrow,x:0,z:0,facing:0}
 captureFall(drop,model)
 const {mesh,advance}=animateFall(drop,{indoors:()=>false})
 advance(3)
 mesh.updateMatrixWorld(true);mesh.skeleton.update()
 const body=mesh.geometry.clone(),pos=body.attributes.position,point=new T.Vector3()
 const origin=new T.Vector3(drop.x,ground(0,0),drop.z)
 for(let i=0;i<pos.count;i++){
  mesh.getVertexPosition(i,point).sub(origin)
  pos.setXYZ(i,point.x,point.y,point.z)
 }
 body.deleteAttribute('skinIndex');body.deleteAttribute('skinWeight')
 body.computeVertexNormals();body.computeBoundingSphere()
 body.userData.searchPoints=mesh.skeleton.bones.filter(b=>searchJoints.has(b.name)).map(b=>b.position.clone().sub(origin))
 const entry={geometry:body,material:mesh.material}
 if(d.human){
  const h=mesh.getObjectByName('mask')
  entry.socket={position:h.position.clone().sub(origin),quaternion:h.quaternion.clone(),scale:h.scale.clone()}
 }
 mesh.skeleton.dispose()
 library.set(id,entry)
 model.dispose?.()
 return entry
}
function stain(){
 const n=128,data=new Uint8Array(4*n*n),r=rng(6928)
 for(let v=0;v<n;v++)for(let u=0;u<n;u++){
  const i=4*(u+v*n),x=(u-64)/64,z=(v-64)/64,dist=Math.hypot(x,z),a=Math.atan2(z,x)
  const patch=dist+.041*Math.sin(17*a)+.112*Math.sin(5*a)+.12*Math.cos(3*a)+.035*Math.sin(x*35+z*46)
  const pool=Math.max(0,Math.min(1,3.5*(.62-patch)))
  data[i]=22;data[i+1]=1;data[i+2]=2;data[i+3]=Math.min(244,pool*(135+78*r())+105*Math.max(0,1-dist*1.23))
 }
 for(let j=0;j<48;j++){
  const x=7+Math.floor(r()*113),y=7+Math.floor(r()*113),radius=1+r()*3
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)if(Math.hypot(a,b)<radius)data[4*(x+a+n*(b+y))+3]=180
 }
 const map=new T.DataTexture(data,n,n);map.magFilter=T.LinearFilter;map.needsUpdate=true
 return new T.MeshBasicMaterial({map,transparent:true,opacity:.84,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
}
export function traces(scene,land,phys){
 const fallen=new WeakSet(),active=new Map()
 const mat=stain(),pool=[],align=new T.Vector3(),up=new T.Vector3(0,1,0),spin=new T.Quaternion()
 const sorted=[]
 const plane=new T.PlaneGeometry(1.58,1.95).rotateX(-Math.PI/2)
 function allocate(){
  const obj=new T.Group(),blood=new T.Mesh(plane,mat),body=new T.Mesh(undefined,wornMaterial)
  const shadow=land.shadow?.(0,0,1.72,2.57)
  if(shadow?.isObject3D){
   obj.add(shadow)
   shadow.position.set(0,.009,0)
   shadow.renderOrder=1
  }
  blood.renderOrder=2
  blood.position.y=.013;obj.add(blood,body);scene.add(obj)
  return {obj,blood,body,shadow}
 }
 function render(p,t,targets){
  for(const m of targets||[]){
   if(!fallen.has(m))continue
   if(m.hp>0||!m.active){fallen.delete(m);continue}
   m.root.visible=false
   if(m.shadow)m.shadow.visible=false
  }
  for(const slot of active.values())slot.mesh.visible=false
  let count=0
  // An older body under the cursor must not get evicted by a firefight
  // further down the road.
  // Preserve a long shot's fall through the whole rifle sweep and its
  // recovery on foot. Unobserved road casualties use a cheaper shell.
  // Leave the nearest-18 allocation cap intact throughout magnification.
  const zoom=p.viewZoom??p.opticZoom??0
  const reach=Math.max(90,Math.min(155+105*zoom,2.19/(scene.fog?.density||.011)))
  const distant=Math.min(reach,90+170*zoom)
  let drops=p.drops
  if(drops.length>18){
   sorted.length=drops.length
   for(let i=0;i<drops.length;i++)sorted[i]=drops[i]
   drops=sorted.sort((a,b)=>dist(p,a)-dist(p,b))
  }
  for(const d of drops){
   if(d.until<=p.elapsed||dist(p,d)>(d.pose?reach:distant))continue
   const age=Math.max(0,p.elapsed-(d.born??-20))
   let physical=active.get(d)
   if(!physical&&d.pose){
    physical=animateFall(d,land,phys,()=>d.human?patrolModel(d.team??0,d.rifle):
     d.type==='deer'?redDeer():d.type==='dog'||d.type==='boar'?makeBeast(d.type):d.type==='hollow'?makeHollow(109):monsterRig(d.type,d.barrow),true)
    if(physical){
     physical.points=physical.mesh.skeleton.bones.filter(b=>searchJoints.has(b.name)).map(b=>b.position)
     active.set(d,physical);scene.add(physical.mesh)
    }
    else {delete d.pose;delete d.motion}
   }
   if(physical){
    physical.mesh.visible=true
    physical.advance?.(age)
    if(!d.motion)physical.advance=null
   }
   const slot=pool[count]??(pool[count]=allocate()),{obj,blood,body,shadow}=slot
   slot.drop=d
   const x=d.x,z=d.z,y=ground(x,z),wet=water(x,z)
   obj.visible=true;obj.position.set(x,y+(land.indoors(x,z)?.055:0),z)
   align.set(ground(x-.5,z)-ground(x+.5,z),1,ground(x,z-.5)-ground(x,z+.5)).normalize()
   obj.quaternion.setFromUnitVectors(up,align).multiply(spin.setFromAxisAngle(up,d.restYaw??d.facing??0))
   const size=d.type==='behemoth'?2.16:d.type==='brute'?1.33:d.type==='dog'?.74:1
   if(shadow?.isObject3D){
    shadow.visible=wet<.04
    shadow.scale.setScalar(size)
   }
   blood.visible=wet<.02&&(!physical||!d.motion||d.bleed!=null)
   if(blood.visible){
    const sx=d.stainX??x,sz=d.stainZ??z
    blood.position.set(sx-x,ground(sx,sz)-y,sz-z).applyQuaternion(spin.copy(obj.quaternion).invert())
    blood.position.y+=.014
    blood.scale.setScalar(size*Math.min(1,.105+.42*Math.sqrt(Math.max(0,age-(d.bleed||0)))))
   }
   if(physical&&wet>.19&&d.type==='pike'&&!d.motion)physical.mesh.position.y=.016*Math.sin(t*2.73+d.x)
   body.visible=!physical
   if(body.visible){
    if(slot.ref!==d){
     const entry=shell(d)
     body.clear()
     if(entry.socket){
      const h=new T.Group(),{row,kit}=fallenLook(d)
      dressFace(h,row,kit)
      h.position.copy(entry.socket.position)
      h.quaternion.copy(entry.socket.quaternion)
      h.scale.copy(entry.socket.scale)
      body.add(h)
     }
     body.geometry=entry.geometry;body.material=entry.material;slot.ref=d
    }
    body.position.y=wet>.19&&d.type==='pike'?wet-.11+.018*Math.sin(3*t):0
    if(wet>.19&&d.type==='pike')obj.rotation.set(0,d.facing||0,0)
   }
   if(++count>=18)break
  }
  sorted.length=0
  for(let i=count;i<pool.length;i++)pool[i].obj.visible=false
  for(const [drop,slot] of active){
   if(slot.mesh.visible)continue
   recycleFall(slot.mesh);active.delete(drop)
  }
 }
 // Select only rendered remains. A fallen rig's bones are already in world
 // space. For a distant patrol casualty, transform the equivalent points on
 // its shared resting pose. The loose weapon is never an interaction point.
 const aim=new T.Ray(),sight=new T.Ray(),point=new T.Vector3(),offset=new T.Vector3()
 render.pick=(p,cam)=>{
  if(cam){
   aim.origin.copy(cam.position);cam.getWorldDirection(aim.direction)
  }else{
   const yaw=p.yaw||0,pitch=p.pitch||0,c=Math.cos(pitch)
   aim.origin.set(p.x,ground(p.x,p.z)+1.67-.59*(p.stance||0)+(p.y||0),p.z)
   aim.direction.set(-Math.sin(yaw)*c,Math.sin(pitch),-Math.cos(yaw)*c)
  }
  sight.origin.copy(aim.origin)
  let best=Infinity,found
  for(const {obj,body,drop:d} of pool){
   if(!obj.visible||!d.list?.length||d.until<=p.elapsed||d.motion&&d.bleed==null||dist(p,d)>4.45)continue
   const physical=active.get(d)
   if(!physical&&!body.visible)continue
   if(!physical)body.updateWorldMatrix(true,false)
   const points=physical?.points||body.geometry.userData.searchPoints
   const radius=d.type==='behemoth'?.85:d.type==='brute'?.55:.4
   // Also include the centre of the ribs between the neck and waist.
   for(let i=-1;i<points.length;i++){
    if(i<0)point.set(d.x,ground(d.x,d.z)+(d.type==='pike'?water(d.x,d.z):.23),d.z)
    else{
     point.copy(points[i])
     if(!physical)point.applyMatrix4(body.matrixWorld)
    }
    offset.subVectors(point,aim.origin)
    const along=aim.direction.dot(offset),depth=offset.length()
    if(along<0||depth>3.15||depth<.001||(p.x-point.x)**2+(p.z-point.z)**2>2.6**2)continue
    const miss=Math.sqrt(Math.max(0,depth*depth-along*along))
    if(miss>radius+.035*along)continue
    const score=miss+.14*along-1.65
    if(score>=best)continue
    sight.direction.copy(offset).multiplyScalar(1/depth)
    if(phys?.trace&&phys.trace(sight,depth)<depth-.1)continue
    best=score;found=d
   }
  }
  return found?{obj:found,score:best}:null
 }
 render.prepare=()=>{
  // Preallocate enough decals for a close engagement and expose the
  // stain texture to the loader even when a new save has no bodies.
  while(pool.length<8){
   const slot=allocate()
   slot.obj.visible=false
   pool.push(slot)
  }
 }
 render.fall=(d,m)=>{
  if(m.type==='shambler')d.barrow=m.variant||0
  if(captureFall(d,m)){
   fallen.add(m);m.root.visible=false
   if(m.shadow)m.shadow.visible=false
  }
 }
 return render
}

export {caseModel} from './field-case.js'
