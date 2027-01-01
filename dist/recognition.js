import {sceneryGeometry} from './scenery.js'
import {bountyRole} from './bounties.js'
import {postureDrop} from './posture.js'
import {searchHeight} from './search-pose.js'
import {idRange} from './ranging.js'
import * as T from './lib/three.module.min.js'
import {clamp} from './movement.js'
import {overheadRecognition} from './overhead-contact.js'
const {max,min,abs}=Math

// Collision deliberately leaves cloth, stall backs and signboards walkable.
// Retain only broad, opaque scenery triangles for sight. Index them once by
// site and batches of adjacent faces. Actor meshes and the forest never enter
// this index. Local coordinates also work for Switchback's travelling camp.
function scenerySight(scene){
 const byRoot=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const edge=new T.Vector3(),side=new T.Vector3(),normal=new T.Vector3()
 const inverse=new T.Matrix4(),ray=new T.Ray(),hit=new T.Vector3()
 const segment=new T.Box3(),end=new T.Vector3()
 scene.traverse(o=>{
  if(!o.isMesh||(!o.userData.staticProps&&o.name!=='Village • masonry and utility lines')||o.material.transparent||o.material.alphaTest&&o.material.name!=='Faded standards')return
  for(let node=o.parent;node;node=node.parent)if(node.userData.contact)return
  const geo=sceneryGeometry(o),xyz=geo.attributes.position.array,index=geo.userData.offlineIndex??geo.index.array
  const faces=[],chunks=[]
  let bounds
  for(let i=0;i<index.length;i+=3){
   a.fromArray(xyz,index[i]*3);b.fromArray(xyz,index[i+1]*3);c.fromArray(xyz,index[i+2]*3)
   // Ignore loose wiring, bars and tripod legs so IDs don't flicker.
   edge.subVectors(b,a);side.subVectors(c,a)
   const longest=max(edge.lengthSq(),side.lengthSq(),c.distanceToSquared(b))
   if(o.material.name!=='Faded standards'&&(normal.crossVectors(edge,side).lengthSq()<.005*longest||longest<.04))continue
   if(faces.length%16===0){bounds=new T.Box3();chunks.push(bounds)}
   bounds.expandByPoint(a).expandByPoint(b).expandByPoint(c)
   faces.push(i)
  }
  if(!faces.length)return
  let site=byRoot.get(o.parent)
  if(!site){site={root:o.parent,bounds:new T.Box3(),parts:[]};byRoot.set(o.parent,site)}
  site.bounds.union(geo.boundingBox)
  site.parts.push({o,xyz,index,chunks,box:geo.boundingBox,faces:new Uint32Array(faces)})
 })
 const sites=[...byRoot.values()]
 return (view,distance)=>{
  for(const {root,bounds,parts} of sites){
   let node=root
   while(node?.visible)node=node.parent
   if(node)continue
   root.updateWorldMatrix(true,false)
   ray.copy(view).applyMatrix4(inverse.copy(root.matrixWorld).invert())
   segment.makeEmpty().expandByPoint(ray.origin).expandByPoint(ray.at(distance,end))
   if(!segment.intersectsBox(bounds))continue
   for(const {o,xyz,index,chunks,faces,box} of parts){
    if((!o.visible&&!o.userData.staticProps)||!segment.intersectsBox(box))continue
    for(let j=0;j<chunks.length;j++){
     if(!segment.intersectsBox(chunks[j])||!ray.intersectsBox(chunks[j]))continue
     for(let n=j*16;n<min(faces.length,(j+1)*16);n++){
      const i=faces[n]
      a.fromArray(xyz,index[i]*3);b.fromArray(xyz,index[i+1]*3);c.fromArray(xyz,index[i+2]*3)
      if(!ray.intersectTriangle(a,b,c,false,hit))continue
      const d=hit.distanceToSquared(ray.origin)
      if(d>.002&&d<distance*distance)return true
     }
    }
   }
  }
  return false
 }
}

// Use the view ray against a narrow standing capsule. Only do an occlusion
// trace after the camera and angular tests pass, never raycast the forest.
export function recognition(scene,phys,cam,actors,fields=[]){
 const staff=[],registry={},screened=scenerySight(scene)
 scene.traverse(o=>{
  const c=o.userData.contact
  if(!c)return
  staff.push(o)
  if(c.place&&!registry[c.place])registry[c.place]=c
 })
 let subject=null
 const overhead=overheadRecognition(staff,actors,fields,phys,screened)
 function identifyOverhead(p,view,pointer,canSee,aiming=false){
  if(p.opening||p.skin||p.scene||p.consume){subject=p.contact=p.interactionContact=null;overhead.reset();return}
  const limit=idRange(0,scene.fog?.density||p.climate?.fog||.011)
  const {subject:who,label,interaction}=overhead.pick(p,view,pointer,cam.position,limit,canSee,aiming)
  subject=who
  if(label?.actor?.record)label.role=bountyRole(label.role,label.actor.record)
  if(interaction?.actor?.record)interaction.role=bountyRole(interaction.role,interaction.actor.record)
  p.contact=label
  p.interactionContact=interaction
 }
 const v=new T.Vector3(),ray=new T.Ray()
 function identify(p,aim){
  overhead.reset()
  p.interactionContact=null
  subject=null
  const zoom=clamp(p.viewZoom??p.opticZoom??0,0,1)
  if(p.opening||p.skin||p.scene){p.contact=null;return}
  const density=scene.fog?.density||((p.climate?.fog||.011)/(1+2.2*zoom))
  const limit=min((cam.far||Infinity)-2,idRange(zoom,density))
  let best=limit,label=null
  if(aim&&aim!==cam)ray.direction.set(0,0,-1).applyQuaternion(aim.quaternion)
  else cam.getWorldDirection(ray.direction)
  ray.origin.copy(cam.position)
  const f=ray.direction,h=f.x*f.x+f.z*f.z
  function consider(at,c,m,node){
   const dx=at.x-ray.origin.x,dz=at.z-ray.origin.z,along=(dx*f.x+dz*f.z)/max(.002,h)
   if(along<=0||along>=best&&!(m?.arrival&&label?.arrival&&Math.abs(best-along)<.2))return
   const rise=ray.origin.y+along*f.y-at.y
   const drop=postureDrop(m?.duck,m?.walk)+.43*(m?.rest||0)+searchHeight(m?.searchProgress)
   const edge=clamp(rise,.19,c.seated?.799:1.58-drop)
   // Ease aiming over a few distant pixels. A magnified reticle can
   // resolve shoulders more precisely, so its angular allowance narrows.
   const radius=.277+min(.155,along*.0085)+min(.241,max(0,along-32)*.0028)*(1-.84*zoom)
   if((rise-edge)**2+(dx-along*f.x)**2+(dz-along*f.z)**2>radius*radius)return
   if(rise<-.08||rise>(c.seated?1.018:1.98-drop))return
   best=along
   subject=m||node
   label={...c,range:Math.round(along),distance:Math.hypot(dx,dz),actor:m}
  }
  for(const obj of staff){
   if(obj.userData.contact.asleep)continue
   let link=obj
   while(link?.visible)link=link.parent
   if(link)continue
   obj.getWorldPosition(v)
   v.y+=obj.userData.contact.seatLift||0
   consider(v,obj.userData.contact,undefined,obj)
  }
  function find(m){
   if(!m.active||m.hp<=0||!m.root.visible||abs(p.x-m.x)>limit+1||abs(p.z-m.z)>limit+1)return
   if(m.drone){
    // Full 3D distance matters when the craft is nearly overhead.
    const d=v.subVectors(m.root.position,ray.origin).dot(f)
    if(d>.1&&d<best&&v.addScaledVector(f,-d).lengthSq()<(.52+min(.32,d*.009))**2){
     best=d;label={...m.info,drone:true,range:Math.round(d),distance:d,actor:m}
    }
    return
   }
   if(!m.human)return
   consider(m.root.position,m.info||{name:m.name||(m.elite?'Votary':'Rifleman'),faction:m.faction,role:m.elite?'Shrine guard':'Outlaw',hostile:true},m)
  }
  for(const m of actors)find(m)
  if(zoom&&p.scouts)for(const m of p.scouts)find(m)
  // A wall before the nearest candidate blocks every farther one.
  // Pay for just one terrain and scenery trace per frame.
  if(label){
   // Seated figures own a small collision box. Stop the ray at their near side.
   const margin=label.seated?.52:label.name==='Emil'?.41:.33
   if(phys.trace(ray,best)<best-margin||best>.4&&screened(ray,best-.4))label=null
  }
  let nearest=label?best:Math.min(74,limit),under=null
  for(const field of fields){
   const c=field.core
   if(!c||Math.abs(c.x-p.x)>nearest+8||Math.abs(c.z-p.z)>nearest+8)continue
   const d=((c.x-ray.origin.x)*f.x+(c.z-ray.origin.z)*f.z)/Math.max(.001,f.x*f.x+f.z*f.z)
   if(d<.25||d>nearest)continue
   const y=ray.origin.y+d*f.y-c.y
   const dist2=(ray.origin.x+d*f.x-c.x)**2+(ray.origin.z+d*f.z-c.z)**2
   if(y<-.25||y>c.height||dist2>(.74*c.radius+.14)**2)continue
   nearest=d;under=c
  }
  if(under&&!label?.drone&&phys.trace(ray,nearest)>=nearest-.36&&!screened(ray,nearest-.37)){
   label={name:under.name,faction:'Wunder',undr:true,role:under.hint,range:Math.round(nearest),reach:under.peak.toFixed(1),moving:!!under.drift}
  }
  if(label?.actor?.record)label.role=bountyRole(label.role,label.actor.record)
  p.contact=label
 }
 return {identify,identifyOverhead,registry,staff,screened,get subject(){return subject}}
}
