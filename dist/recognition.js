import {sceneryGeometry} from './scenery.js'
import {postureDrop} from './posture.js'
import {searchHeight} from './search-pose.js'
import {idRange} from './ranging.js'
import * as T from './lib/three.module.min.js'
import {dist,clamp} from './movement.js'
import {places} from './sector.js'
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
 const v=new T.Vector3(),ray=new T.Ray()
 function identify(p){
  const zoom=clamp(p.viewZoom??p.opticZoom??0,0,1)
  if(p.opening||p.skin||p.scene){p.contact=null;return}
  const density=scene.fog?.density||((p.climate?.fog||.011)/(1+2.2*zoom))
  const limit=min((cam.far||Infinity)-2,idRange(zoom,density))
  let best=limit,label=null
  cam.getWorldDirection(ray.direction);ray.origin.copy(cam.position)
  const f=ray.direction,h=f.x*f.x+f.z*f.z
  function consider(at,c,m){
   const dx=at.x-ray.origin.x,dz=at.z-ray.origin.z,along=(dx*f.x+dz*f.z)/max(.002,h)
   if(along<=0||along>=best)return
   const rise=ray.origin.y+along*f.y-at.y
   const drop=postureDrop(m?.duck,m?.walk)+.43*(m?.rest||0)+searchHeight(m?.searchProgress)
   const edge=clamp(rise,.19,c.seated?.799:1.58-drop)
   // Ease aiming over a few distant pixels. A magnified reticle can
   // resolve shoulders more precisely, so its angular allowance narrows.
   const radius=.277+min(.155,along*.0085)+min(.241,max(0,along-32)*.0028)*(1-.84*zoom)
   if((rise-edge)**2+(dx-along*f.x)**2+(dz-along*f.z)**2>radius*radius)return
   if(rise<-.08||rise>(c.seated?1.018:1.98-drop))return
   best=along
   label={...c,range:Math.round(along),distance:Math.hypot(dx,dz),actor:m}
  }
  for(const obj of staff){
   let link=obj
   while(link?.visible)link=link.parent
   if(link)continue
   obj.getWorldPosition(v)
   v.y+=obj.userData.contact.seatLift||0
   consider(v,obj.userData.contact)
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
  p.contact=label
 }
 return {identify,registry,staff}
}

// Thoughts are silent. Remember recently used observations and their own
// cooldowns so loading a checkpoint or taking two steps never repeats a line.
export function think(p){
 if(p.opening||p.scene||!p.hp)return
 const t=p.elapsed,log=p.inner??={last:t-42,seen:{},next:t+6}
 if(p.thought&&p.thought.until<=t)p.thought=null
 if(p.skin||p.ads>.3||p.thought||t<log.next)return
 log.next=t+.47
 const say=(id,text,delay=1250)=>{
  if(t<(log.seen[id]||0))return false
  log.seen[id]=t+delay;log.last=t;log.next=t+51
  p.thought={id,text,until:t+6.4}
  return true
 }
 if(p.emission&&!p.emission.sheltered){say('front','Emission warning. I need to get inside or reach a campfire.',885);return}
 if(p.hazard){say('core',p.hazard.hint||'I’m too close. I need to back off.');return}
 if(p.hp<33){say('blood',p.kit?'I’m hurt. I should use my medical kit.':'No medical kits left. I can heal by crouching next to a campfire.',390);return}
 if(p.alert>.4){if(p.lit)say('light','My flashlight’s giving me away.',600);return}
 if(p.thirst<24||p.hunger<20||p.sleep<17){
  if(p.thirst<24)say('thirst',p.water?'I need a drink. I’ve got water in my pack.':'I’m out of water. I need to find a trader.',460)
  else if(p.hunger<20)say('food','I need something to eat.',530)
  else say('tired','I’m exhausted. I need to find a bed.',600)
  return
 }
 if(!p.locker?.length&&t<110&&(p.focus?.what==='bed'||p.focus?.what==='locker')&&say('locker','I can leave spare gear in the footlocker.'))return
 if(p.find&&say('find',p.cacheState?.luchs?.surface===p.find.key?(p.cacheState.luchs.mission?.phase==='retrieve'?'If I grab that artifact first, the drone will fire on me.':'I can pick that one up by hand.'):'There it is. I’d better keep Echo on till I’ve got it.'))return
 if(p.afloat>.48&&say('channel','I can’t feel the bottom. I’ll watch for pike when I reach the shallows.'))return
 if(p.nearHeat&&p.hp<p.maxHP&&say('hearth','I can heal here if I crouch by the fire and stay still.',490))return
 if(p.job?.done>=p.job?.count&&say('cull','That’s the last one Metzger wanted. Time to get paid.',700))return
 if(p.focus?.what==='drop'&&!p.focus.obj.human&&say('skin','I can still get something useful off this one.'))return
 if(p.life?.squads?.some(s=>s.hp>0&&s.ally&&dist(s,p)<14)&&say('crew','Friendly patrol. I can stop and trade.'))return
 if(!p.scanning&&[...p.known].some(o=>o.core&&dist(o,p)<20)&&say('echo','There’s a Wunder nearby. I should turn on my Echo detector.'))return
 const place=places.find(a=>dist(a,p)<a.radius)
 const lines={
  hall:'Skadi’s Mill. Yrsa buys hunting trophies here.',
  spire:'I can sell artifacts to Mimir here.',
  depot:'If my armor needs repairs, I can take it to stall 04.',
  pump:'I’ll stay out of the water. There could be pike in the shallows.',
  train:'I should check for courier work while I’m here.',
  radio:'Heimdall Relay. I’ll check whether they need supplies.',
  quarry:'Steinbruch. Other Field Operatives work here.',
  green:'Idunn’s Garden. I should check my food supply.',
  haven:'The Trossmen pay well for hides.'
 }
 if(lines[place?.id]&&say(place.id,lines[place.id],7200))return
 if(p.climate.fog>.04&&say('mist','Thick fog. I need to watch for Fog Lurkers.'))return
 if(!p.lit&&p.climate.light<.08&&say('dusk','I’ll leave my light off till I know who’s out here.'))return
 if(p.climate.rain>.4)say('rain','By the time I get home I’ll be pouring water out of my boots.')
}
