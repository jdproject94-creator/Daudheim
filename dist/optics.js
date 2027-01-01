import {equipFieldGun} from './stk-carry.js'
import {issueFor,roadTeam} from './field-issue.js'
import {workProgress,takingCover} from './mimir-work.js'
import {dutySpeed} from './mimir-duty.js'
import {distantCut} from './m01-tailor.js'
import {postureDrop,kneeWeight} from './posture.js'
import {liveRange,idRange} from './ranging.js'
import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {locate,banners,roles,roadKey,roadRole} from './roadlife.js'
import {friendly,callsign,postLifetime} from './allegiances.js'
import {bountyRole} from './bounties.js'
const {sin,cos,abs,min,max,hypot,PI}=Math

// Distant patrol uniforms. A pack, helmet profile, respirator, armband and
// rifle remain legible at 6x. The five joint meshes share their geometry
// across each faction. Close models retain their real joints for hit tests.
const cloth=[
 [0x73403a,0xe83c2e,0x3b4549,0x655539],[0x292b2f,0xefba45,0x33342e,0x463b30],
 [0x302e37,0x78c4d7,0x31323c,0x343137],[0x35425b,0xbab9a9,0x303d54,0x414239],
 [0x92633e,0xf1be5a,0x4a4a43,0x83633c],[0x546c80,0xc9ccc7,0x34393f,0x514f49],
 [0x59483b,0xf7c579,0x443c37,0x734234],
 [0xbac5c6,0xdddccb,0xb1bbbc,0x57574f]
]
const material=new T.MeshLambertMaterial({vertexColors:true})
const cache=[]
function silhouette(team){
 const [coat,band,pants,pack]=cloth[team],dark=0x272720
 const box=new T.BoxGeometry(),oval=new T.SphereGeometry(1,7,5)
 const m=new T.Matrix4(),q=new T.Quaternion(),angles=new T.Euler(),v=new T.Vector3(),color=new T.Color()
 const xyz=[],colors=[],ix=[]
 function add(shape,c,x,y,z,w,h,d,ax=0,ay=0,az=0){
  q.setFromEuler(angles.set(ax,ay,az))
  m.makeRotationFromQuaternion(q).scale(v.set(w,h,d)).setPosition(x,y,z)
  const start=xyz.length/3,a=shape.attributes.position
  color.setHex(c)
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i).applyMatrix4(m)
   xyz.push(v.x,v.y,v.z)
   colors.push(color.r,color.g,color.b)
  }
  for(const i of shape.index.array)ix.push(start+i)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  xyz.length=colors.length=ix.length=0
  return g
 }
 // Keep the original five draw calls. Use the same fitted widths as the
 // close rig, omitting small folds, equipment seams and the free fingers.
 function garment(c,rows){
  const base=xyz.length/3
  color.setHex(c)
  rows.forEach(([y,width,depth],row)=>{
   const start=base+8*row
   for(let i=0;i<8;i++){
    xyz.push(width*sin(i*PI/4),y,depth*cos(i*PI/4))
    colors.push(color.r,color.g,color.b)
    const a=start+i,b=start+(i+1)%8
    if(row)ix.push(a-8,b-8,b,a-8,b,a)
    if(i&&i<7){
     if(!row)ix.push(start,b,a)
     if(row===rows.length-1)ix.push(start,a,b)
    }
   }
  })
 }
 garment(coat,distantCut.coat)
 if(team===5){
  add(box,band,0,.457,0,.38,.116,.253)
  add(box,pack,0,.319,-.185,.32,.39,.19)
  add(box,dark,0,.136,.004,.355,.067,.274)
  add(oval,0xb08a75,0,.721,.05,.09,.133,.106)
  add(oval,0xe0ddd1,0,.809,.047,.111,.082,.135)
  add(box,0x334352,0,.77,.072,.2,.026,.22)
  add(box,band,0,.802,.181,.063,.035,.024)
  add(box,band,0,.34,.15,.175,.113,.05)
  add(box,dark,-.035,.34,.18,.09,.065,.01)
  for(const s of [-1,1])add(box,pack,s*.104,.43,.135,.034,.217,.025,0,0,-s*.35)
 }else{
 add(box,dark,0,.29,.066,.338,.38,.25)
 add(box,pack,0,.386,-.174,.354,.49,.229,-.05)
 add(box,0x373933,0,.04,.012,.389,.105,.282)
 add(oval,coat,0,.728,.068,distantCut.head,.156,distantCut.profile)
 add(oval,team===2?0x94a5a0:team===5||team===7?coat:dark,0,.805,.059,.143,.117,.157)
 }
 if(team===7){
  // Keep the wolf's paired eye sockets and sloping muzzle at scope LOD.
  add(oval,coat,0,.556,0,.192,.085,.16)
  add(oval,dark,0,.712,.16,.105,.119,.045)
  add(oval,band,0,.757,.186,.094,.076,.048)
  for(const s of [-1,1])add(oval,0x15191b,s*.05,.75,.217,.039,.025,.018,0,0,s*.34)
  add(oval,band,0,.707,.234,.044,.036,.083,.65)
  add(oval,dark,0,.677,.296,.018,.015,.01,.4)
 }else if(team!==5){
  add(box,team===2?band:dark,0,.746,.178,.202,.055,.045)
  if(!friendly(team)||team===5)add(oval,dark,0,.665,.188,.075,.077,.083)
 }
 if(team===6)add(oval,0x847057,0,.513,.012,.332,.12,.18)
 for(const s of [-1,1]){
  add(oval,coat,s*.237,.398,.112,distantCut.upper,.204,.088,-.46)
  if(team===3)add(box,pack,s*.306,.402,.11,.022,.111,.093,-.46)
  else if(team!==7&&team!==5)add(box,band,s*.236,.401,.112,.171,.05,.171,-.46)
  // Build the sleeve between elbow and grip once per silhouette. The
  // rear wrist is higher when the muzzle points down across the vest.
  const hx=-.008+s*.128,hy=.266-s*.053,hz=.297
  const dx=hx-s*.237,dy=hy-.225,dz=hz-.193,length=hypot(dx,dy,dz)
  add(oval,coat,hx-dx/2,hy-dy/2,hz-dz/2,distantCut.fore,.081,length/2+.038,-Math.atan2(dy,dz),Math.asin(dx/length))
  add(oval,dark,hx,hy,hz,.061,.06,.067)
  if(team!==5)add(box,pack,s*.096,.251,.206,.132,.187,.08)
 }
 // Match the near rig across the change in detail.
 const barrel=(c,x,y,z,w,h,d)=>{
  angles.set(.43,1.40,-.21,'YXZ').reorder('XYZ')
  add(box,c,x,y,z,w,h,d,angles.x,angles.y,angles.z)
 }
 if(team!==7){
  // The KBP-9 has no shoulder stock or long fore-end at scope distance.
  if(team===5)barrel(dark,.068,.296,.28,.06,.076,.225)
  else{
   barrel(dark,.02,.296,.28,.078,.096,.66)
   barrel(0x161915,.423,.109,.35,.046,.047,.25)
  }
  add(box,dark,.032,.194,.289,.061,.179,.079,.091,0,0,-.3)
 }
 const body=finish()
 garment(pants,distantCut.thigh)
 add(box,pack,0,-.205,0,.199,.126,.168)
 const thigh=finish()
 garment(pants,distantCut.shin)
 add(box,0x191a18,0,-.335,.01,.146,.164,.17)
 add(box,0x1b1c19,0,-.407,.052,.155,.1,.256)
 const shin=finish()
 box.dispose();oval.dispose()
 return {body,thigh,shin}
}
function rig(team){
 const kit=cache[team]??=silhouette(team)
 const root=new T.Group(),body=new T.Mesh(kit.body,material),legs=[]
 root.name='Distant road patrol';root.add(body)
 if(team===7){
  // The same receiver, magazine and texture as the field patrol.
  const weapon=new T.Group(),socket=new T.Group()
  weapon.name='weapon';socket.name='magazine';weapon.add(socket)
  equipFieldGun(weapon)(issueFor(0,team))
  weapon.rotation.set(.43,1.40,-.21,'YXZ')
  weapon.position.set(-.111,.284,.297).sub(new T.Vector3(-.083,-.012,.285).applyQuaternion(weapon.quaternion))
  body.add(weapon)
 }
 for(const side of [-1,1]){
  const hip=new T.Mesh(kit.thigh,material),knee=new T.Mesh(kit.shin,material)
  hip.position.set(side*.099,0,0);knee.position.y=-.43
  body.add(hip);hip.add(knee);legs.push({hip,knee,side})
 }
 return {root,body,legs,team}
}
// A distant boot is part of the shin mesh. Pitch the lower leg around the
// leading toe of the box, keeping the load-bearing leg near ground level.
function animate(m,t,phase,walk,duck=0,seat=0,bearing=1){
 const sway=sin(phase)*walk*bearing,lean=.018*walk+.19*duck
 const y=.89+.035*abs(sway)*(1-.5*duck)+.003*sin(t*2.4+phase)-postureDrop(duck,walk)-.42*seat
 m.body.position.y=y
 m.body.rotation.set(lean,.092*sway,-.035*sway)
 const planted=kneeWeight(1,walk),bend=Math.sqrt(duck),blend=min(1,duck*8)
 for(const {hip,knee,side} of m.legs){
  const swing=side*sway,air=max(0,side*cos(phase))*walk
  hip.rotation.x=-.096+.54*swing-1.39*seat
  knee.rotation.x=.19+.71*air+1.31*seat
  if(!duck)continue
  const height=y-.056*air
  let thigh,shin
  if(side>0){
   // Lead boot stays flat as the other knee comes down.
   shin=.09+(1-planted)*bend*(1.04-.24*swing)
   thigh=-Math.acos(max(-1,min(1,(height-.457*cos(shin)-.18*sin(shin))/.43)))
  }else{
   thigh=-.096+bend*(.696*planted-(1-planted)*(.904+.24*swing))
   const h=height-.43*cos(thigh)
   // The lowest vertex changes from the sole to the toe cap past 90°.
   shin=h<.18?.467+Math.acos(max(-1,h/.4)):.375+Math.acos(min(1,h/.491))
  }
  hip.rotation.x+=blend*(thigh-lean-hip.rotation.x)
  knee.rotation.x+=blend*(shin-thigh-knee.rotation.x)
 }
}

// Close formations keep their original hit rig regardless of visibility.
// Further out, display five cheap meshes per actor instead of all the webbing,
// masks, and weapon parts. Use the full model again when magnified or killed.
function detail(m,zoom,p,t){
 if(!m.model)return
 const dx=m.x-p.x,dz=m.z-p.z
 const full=m.searchProgress>0||m.hp<=0||m.recoil>.08||dx*dx+dz*dz<(76+125*zoom)**2
 m.model.root.visible=full
 if(m.lite&&m.lite.team!==m.team){
  m.root.remove(m.lite.root);m.lite=null
 }
 if(!full){
  const a=m.lite??=rig(m.team)
  if(!a.root.parent)m.root.add(a.root)
  if(m.travelX||m.travelZ){
   const along=sin(m.facing)*m.travelX+cos(m.facing)*m.travelZ
   if(abs(along)>.18)a.bearing=Math.sign(along)
  }
  animate(a,t,m.stride,m.walk,m.duck,m.rest,a.bearing)
 }
 if(m.lite)m.lite.root.visible=!full
}

// Beyond projectile range, draw a read-only view of the same records. No
// AI, health rolls, respawns or mission updates are triggered by zooming.
export function scouting(scene,land,cam,actors=[],posts=[],hostiles){
 const pool=new Map(),active=[],live=new Set(),position={},bounds=new T.Sphere()
 const cone=new T.Frustum(),projection=new T.Matrix4(),vacancies=new Map()
 bounds.radius=1.53
 let range,time,elapsed,x0,z0
 function draw(s,i,id,x,z,heading,speed,hp,name,role,guard=false){
  const d=hypot(x-x0,z-z0)
  if(d<liveRange-10||d>range)return
  bounds.center.set(x,ground(x,z)+.91,z)
  if(!cone.intersectsSphere(bounds))return
  let m=pool.get(id)
  const team=roadTeam(s,i)
  if(m&&m.team!==team){
   m.root.removeFromParent();m.shadow.removeFromParent();m=null
  }
  if(!m){
   const faction=banners[team],ally=friendly(team)
   m={...rig(team),team,shadow:land.shadow(0,0,1.27,.94),human:true,guard,ally,index:i,key:id,elite:team===2,faction,
    info:{faction,role,hostile:!ally},last:-Infinity,phase:pool.size*1.43}
   scene.add(m.root)
   pool.set(id,m)
  }
  const dt=time-m.last,blend=dt>0&&dt<.25&&hypot(x-m.x,z-m.z)<4?min(1,dt*18):1
  m.x=blend===1?x:m.x+(x-m.x)*blend
  m.z=blend===1?z:m.z+(z-m.z)*blend
  // Match the identity seed used by the original rig on either side
  // of the transition. A fixed post is not a numbered route member.
  m.last=time;m.s=typeof id==='string'?null:s;m.info.name=m.name=name;m.info.role=role;m.hp=hp
  m.active=m.root.visible=true
  m.root.position.set(m.x,ground(m.x,m.z),m.z)
  m.shadow.visible=d<188&&m.root.position.y>-.06
  if(m.shadow.visible)m.shadow.position.set(m.x,m.root.position.y+.025,m.z)
  m.root.rotation.y=heading
  const progress=s.combat>elapsed?0:workProgress(s,i)
  m.duck=takingCover(s,i)?1:min(1,progress*4,(1-progress)*4)
  m.walk=min(1,speed*.72)
  m.rest=s.seats&&hypot(s.seats[i].x-x,s.seats[i].z-z)<.11?1:0
  m.searchProgress=progress
  animate(m,time,time*6.45+m.phase,m.walk,m.duck,m.rest)
  active.push(m)
 }
 return (p,t)=>{
  for(const m of active)m.active=m.root.visible=m.shadow.visible=false
  active.length=0
  p.scouts=active
  const zoom=p.viewZoom??p.opticZoom??0
  live.clear()
  for(const m of actors)if(m.active&&m.s){
   detail(m,zoom,p,t)
   live.add(m.guard?-1-m.s.id:roadKey(m.s,m.index))
  }
  if(hostiles)for(const m of hostiles.list)if(m.active){
   detail(m,zoom,p,t)
   live.add(m.id)
  }
  if(!zoom||p.opening||p.scene||!p.life?.squads)return
  range=min(cam.far-8,idRange(zoom,scene.fog?.density)+30)
  if(range<liveRange-10)return
  time=t;elapsed=p.elapsed;x0=p.x;z0=p.z
  cam.updateMatrixWorld()
  cone.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const s of p.life.squads){
   if(!s.hp||abs(s.x-x0)>range+18||abs(s.z-z0)>range+18)continue
   for(let i=0;i<s.members.length;i++){
    const q=s.members[i],id=roadKey(s,i)
    if(!q.hp||q.crossedAt!=null||live.has(id))continue
    locate(s,i,position)
    const heading=position.angle,speed=s.sortie?.rest||s.order?.until||s.wait||s.brake||s.mimir&&s.combat>elapsed?0:
     s.mimir?dutySpeed(s):s.team===5?1.12:s.ally?1.46:1.54
    // Remote movement advances in batches. Carry the visible stride through
    // the outstanding fraction without changing the authoritative route.
    const travel=min(1.36,s.bank||0)*speed
    draw(s,i,id,position.x+sin(heading)*travel,position.z+cos(heading)*travel,heading,speed,q.hp,q.name,
     bountyRole(roadRole(s,i),q))
   }
  }
  for(const s of posts){
   if(live.has(-1-s.id)||abs(s.x-x0)>range+28||abs(s.z-z0)>range+28)continue
   const q=p.life.watch?.[s.id]
   if(q&&!q.hp&&p.elapsed<q.due)continue
   const a=q?.hp&&p.elapsed-q.at<55?q:s
   draw(s,s.index,s.id,a.x,a.z,a.facing??s.angle,0,q?.hp||1,s.name,s.camp?'Lookout':'Gate sentry',true)
  }
  if(!hostiles||!p.factions)return
  for(const home of hostiles.hideouts){
   if(p.life?.bases?.[home.id]?.taken)continue
   if((abs(home.x-x0)>range+52||abs(home.z-z0)>range+52)&&!p.life.runners?.some(r=>r.home===home.id))continue
   for(let i=0;i<home.count;i++){
    const id=home.id+'-'+i
    if(live.has(id))continue
    let q=p.factions.states[id]
    if(q&&!q.hp&&p.elapsed<q.until)continue
    if(!q?.hp||q.born==null&&p.elapsed-q.last>postLifetime(home.team)){
     if(!vacancies.has(id))vacancies.set(id,hostiles.spot(home,i))
     q=vacancies.get(id)
    }
    if(!q)continue
    const elite=home.team===2
    draw(home,i,id,q.x,q.z,q.facing??(home.seats?Math.atan2(home.x-q.x,home.z-q.z):Math.atan2(q.x-home.x,q.z-home.z)),q.trip?2.36:0,q.hp||1,callsign(home,i),bountyRole(roles[home.team],q))
   }
  }
 }
}
