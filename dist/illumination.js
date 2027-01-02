import {projectedTip} from './discharge.js'
import * as T from './lib/three.module.min.js'
import {heatPulse} from './hearth.js'
import {ease} from './sector.js'
import {shadowCells} from './shadow-cells.js'
import {SUN_EXTENT,SUN_DISTANCE,SUN_NEAR,SUN_FAR} from './shadow-volume.js'

const {min,max,abs,round,exp}=Math
const near=18,far=32,extent=SUN_EXTENT
const vec=()=>new T.Vector3()

// Quantise in the actual orthographic basis. Snapping world X/Z would
// still crawl on the map as soon as the light turns away from north.
export function sunRig(scene,sun,resolution){
 const {camera,mapSize}=sun.shadow
 const key=vec(),right=vec(),up=vec()
 let texel=2*extent/resolution,currentExtent=extent
 Object.assign(camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:SUN_NEAR,far:SUN_FAR})
 camera.updateProjectionMatrix()
 mapSize.set(resolution,resolution)
 Object.assign(sun.shadow,{intensity:.64,bias:-.00026,normalBias:texel*.61,autoUpdate:false})
 scene.add(sun.target)
 sun.castShadow=true
 return (center,direction,halfExtent=extent)=>{
  if(halfExtent!==currentExtent){
   currentExtent=halfExtent;texel=2*halfExtent/resolution
   Object.assign(camera,{left:-halfExtent,right:halfExtent,bottom:-halfExtent,top:halfExtent})
   camera.updateProjectionMatrix();sun.shadow.normalBias=texel*.61
  }
  key.copy(direction).normalize()
  if(abs(key.y)>.9999)right.set(1,0,0)
  else right.set(key.z,0,-key.x).normalize()
  up.crossVectors(key,right).normalize()
  const x=right.dot(center),y=up.dot(center)
  sun.target.position.copy(center)
    .addScaledVector(right,round(x/texel)*texel-x)
    .addScaledVector(up,round(y/texel)*texel-y)
  sun.position.copy(sun.target.position).addScaledVector(key,SUN_DISTANCE)
  sun.shadow.needsUpdate=true
 }
}

// Static housings keep their emissive art. One depth-tested draw gives
// distant practicals a minimum footprint, independent of the light slots.
function halos(scene){
 const n=128,p=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
 const glow=new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage)
 const g=new T.BufferGeometry()
 g.setAttribute('position',p);g.setAttribute('power',glow)
 const size={value:1}
 const m=new T.ShaderMaterial({
  uniforms:{height:size},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float height;
   attribute vec4 power;
   varying vec3 radiance;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    radiance=power.rgb*power.w;
    gl_PointSize=clamp(height*projectionMatrix[1][1]*.61/max(1.,-eye.z),5.,42.);
    // Pull off the fixture by a fixed 10 cm, never a clip-space bias
    // that would bring the farthest lamps through intervening walls.
    eye.xyz*=1.-.1/max(1.,-eye.z);
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying vec3 radiance;
   void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float w=max(0.,1.-dot(q,q));
    gl_FragColor=vec4(radiance*(.72*w*w*w+.28*pow(w,16.)),1.);
   }`
 })
 const points=new T.Points(g,m)
 points.name='Distant lamps';points.frustumCulled=false;points.visible=false
 scene.add(points)
 let count=0
 return {
  add(l,c,k){
   if(count>=n||k<.002)return
   p.setXYZ(count,l.x,l.y,l.z);glow.setXYZW(count,c.r,c.g,c.b,k);count++
  },
  flush(h){
   size.value=h
   if(count){p.needsUpdate=true;glow.needsUpdate=true}
   points.visible=count>0;g.setDrawRange(0,count);count=0
  }
 }
}

function lit(mesh){
 const m=mesh.material
 return mesh.isMesh&&m?.depthWrite&&(!m.transparent||m.alphaTest>0)&&
  (m.isMeshLambertMaterial||m.isMeshStandardMaterial||m.isMeshPhongMaterial||m.isMeshToonMaterial)
}
// Model lamps as diffuse emitters with a finite core. Patch only the
// lit materials in the world, preserving the sway and surface hooks.
const bounded=new WeakSet()
const areaLight=T.ShaderChunk.lights_pars_begin.replace(
 'max( pow( lightDistance, decayExponent ), 0.01 )',
 '(0.53 + pow( lightDistance, decayExponent ))')
function soften(m){
 if(bounded.has(m))return
 bounded.add(m)
 const hook=m.onBeforeCompile,cache=m.customProgramCacheKey()
 m.onBeforeCompile=function(shader,renderer){
  hook.call(this,shader,renderer)
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_pars_begin>',areaLight)
 }
 m.customProgramCacheKey=()=>cache+'-area'
 m.needsUpdate=true
}
function shade(mesh){
 if(lit(mesh)){soften(mesh.material);mesh.castShadow=mesh.receiveShadow=true}
}
// New patrol members can change head, layers or equipment without
// replacing the parent joint. Subscribe only along actor hierarchies.
function attachPart({child}){shadowRig(child)}
function shadowRig(root){
 root?.traverse(o=>{
  shade(o)
  if(!o.isMesh)o.addEventListener('childadded',attachPart)
 })
}

// Carry the same wind into the depth pass. A generic depth shader would
// leave the canopy fixed while its branches move in the colour pass.
function woodland(mesh,materials,soft){
 const m=mesh.material
 if(!mesh.isMesh||!m?.userData.treeSway||!m.depthWrite||m.transparent)return
 if(!/near|town/.test(mesh.name)||soft&&m.isMeshBasicMaterial)return
 let depth=materials.get(m)
 if(!depth){
  depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  depth.defines={...depth.defines,FULL_TREE_SHADOW:1}
  depth.onBeforeCompile=m.userData.treeSway
  materials.set(m,depth)
 }
 mesh.customDepthMaterial=depth
 mesh.castShadow=true
 mesh.receiveShadow=!m.isMeshBasicMaterial
}

// Reuse each map and its matching light-space matrix between renders.
// Rank overdue maps by elapsed simulation time, not a frame modulus. A
// routine lamp refresh can then use a frame between two sun draws. A turn
// of the hand lamp, change of owner, teleport or clock reset takes priority.
function shadowSchedule(cam,sun,spot,torch,soft,aimEye){
 const eye=vec(),key=vec(),bulb=vec(),beam=vec()
 const facing=new T.Quaternion(),pointing=new T.Quaternion()
 const skyHz=soft?18:30,localHz=soft?10:17,beamHz=soft?15:24
 let skyAt=0,localAt=0,beamAt=0,owner,range,lit=false,lastExtent=extent
 return (t,reset,direction,local,overhead=false,center=cam.position,halfExtent=extent)=>{
  const pooled=spot.intensity>.001,hand=torch.intensity>.001
  const skyAge=(t-skyAt)*skyHz,localAge=pooled?(t-localAt)*localHz:0,beamAge=hand?(t-beamAt)*beamHz:0
  // A full redraw is required only for stale projections. Retain the old
  // coordinates and packed depth together when reusing a map.
  let sky=reset||!sun.shadow.map||eye.distanceToSquared(center)>.25||lastExtent!==halfExtent||
    key.distanceToSquared(direction)>.0001||!overhead&&abs(facing.dot(cam.quaternion))<.99
  let pool=!spot.shadow.map||pooled&&(reset||owner!==local||range!==spot.distance||
    bulb.distanceToSquared(spot.position)>.0016)
  let lamp=!torch.shadow.map||hand&&(reset||!lit||beam.distanceToSquared(aimEye.position)>.0025||
    abs(pointing.dot(aimEye.quaternion))<.99999)
  // A moving flashlight gets an independent budget so it can never
  // starve the sky or a fire. Avoid stacking scheduled work with a
  // forced pass, except to stop starvation at low frame rates.
  if(!sky&&!pool){
   if(skyAge>=.9999&&skyAge>=localAge&&skyAge>=(lamp?0:beamAge))sky=true
   else if(localAge>=.9999&&localAge>=(lamp?0:beamAge))pool=true
   else if(beamAge>=.9999)lamp=true
  }else{
   if(skyAge>=2)sky=true
   if(localAge>=2)pool=true
   if(beamAge>=2)lamp=true
  }
  if(sky){skyAt=t;eye.copy(center);lastExtent=halfExtent;key.copy(direction);facing.copy(cam.quaternion)}
  if(pool){localAt=t;bulb.copy(spot.position);range=spot.distance}
  if(lamp){beamAt=t;beam.copy(aimEye.position);pointing.copy(aimEye.quaternion)}
  owner=pooled?local:null;lit=hand
  sun.shadow.needsUpdate=sky
  spot.shadow.needsUpdate=pool
  torch.shadow.needsUpdate=lamp
  return sky||pool||lamp
 }
}

function fixedLights(scene,registry,slots){
 // Keep parent-space lamps alive for their animation clocks but prevent
 // houses leaving visibility from changing NUM_POINT_LIGHTS in shaders.
 const lamps=[]
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.isPointLight||slots.includes(o))return
  const l=o.getWorldPosition(vec())
  l.color=o.color;l.power=o.intensity;l.radius=o.distance;l.decay=o.decay
  l.private=true;o.visible=false
  registry.push(l)
  lamps.push({source:l,lamp:o})
 })
 return lamps
}

function lightSlot(scene,i){
 const lamp=new T.PointLight(0xffa564,0,8.8,1.91)
 lamp.name='Local spill '+i
 scene.add(lamp)
 return lamp
}

function shadowSpot(lamp,res,nearPlane){
 lamp.castShadow=true
 lamp.shadow.mapSize.set(res,res)
 Object.assign(lamp.shadow,{intensity:.68,bias:-.00055,normalBias:.025,autoUpdate:false})
 lamp.shadow.camera.near=nearPlane
 lamp.shadow.camera.updateProjectionMatrix()
}

export function illumination(scene,cam,U,sun,hemi,torch,lights,fields,floor,soft,roomAt,aimEye=cam){
 const slots=Array.from({length:4},(_,i)=>lightSlot(scene,i))
 const muzzle=lightSlot(scene,4)
 muzzle.name='Muzzle flash';muzzle.color.set(0xffb165);muzzle.distance=5.4
 const spot=new T.SpotLight(0xffaa69,0,8,1.19,.81,1.9)
 spot.name='Local shadow spill'
 scene.add(spot,spot.target)
 U.practicalLight={value:slots.map(()=>new T.Vector4(0,0,0,0))}
 U.sunShadowMap={value:null};U.sunShadowSize={value:0}
 U.sunShadowMatrix={value:sun.shadow.matrix}
 U.poolMatrix={value:spot.shadow.matrix};U.torchMatrix={value:torch.shadow.matrix}
 U.poolMap={value:null};U.torchMap={value:null}
 U.poolShare={value:0};U.poolSlot={value:-1}
 U.reflectionLamps??={value:slots.map(vec)}
 const floorMesh=floor?.getObjectByName('Dornwald sandstone uplands')
 if(floorMesh){
  floorMesh.receiveShadow=true
  const before=floorMesh.onBeforeRender
  floorMesh.onBeforeRender=function(){
   before.apply(this,arguments)
   U.sunShadowMap.value=sun.shadow.map?.texture??null
   U.poolMap.value=spot.shadow.map?.texture??null
   U.torchMap.value=torch.shadow.map?.texture??null
   U.sunShadowSize.value=U.sunShadowMap.value?sun.shadow.mapSize.x:0
  }
 }
 const key=vec(),shadeColor=new T.Color(),screen=new T.Vector2()
 const flare=halos(scene)
 const best=[null,null,null,null],rank=new Float64Array(4)
 const owners=[null,null,null,null],exposure=new Float32Array(4)
 const actors=new WeakSet(),arcs=[]
 const schedule=shadowSchedule(cam,sun,spot,torch,soft,aimEye)
 let cellPass,actorLists=[],indoor=[],shadowRenderer,aim,local=null,share=0,previous,playerShadow,coverage
 function source(l){lights.push(l);return l}
 function playerRig(root){playerShadow=root;shadowRig(root)}
 function bind(renderer,lists=[],props=[]){
  if(shadowRenderer)return
  actorLists=lists
  indoor=fixedLights(scene,lights,[...slots,muzzle])
  for(const f of fields){
   const glow=source({x:f.x,y:0,z:f.z,power:0,radius:6,anomaly:true})
   arcs.push({glow,f})
  }
  const cells=shadowCells(scene,soft),canopy=new WeakMap()
  scene.traverse(o=>{
   if(lit(o))soften(o.material)
   if(o.name.startsWith('Dornwald •')&&o.material?.userData.treeSway){
    woodland(o,canopy,soft)
    if(o.castShadow&&!o.isInstancedMesh)cells.bounds(o,1.5)
    return
   }
   if(!lit(o)||o.material.userData.groundFlora)return
   if(o.name.startsWith('Dornwald •')&&!/near|town/.test(o.name))return
   if(cells.include(o))return
   if(o.userData.staticProps)cells.bounds(o)
   if(o.userData.largeStatic&&!o.isInstancedMesh){o.receiveShadow=true;return}
   // Custom water/sky and both levels of the streaming terrain are
   // ShaderMaterials. Distant strips do not enter any real shadow map.
   shade(o)
  })
  const blocks=cells.finish()
  for(const root of props)shadowRig(root)
  sun.name='Sky key';torch.name='Hand lamp'
  aim=sunRig(scene,sun,soft?512:1024)
  shadowSpot(torch,soft?256:512,1.05)
  shadowSpot(spot,soft?192:384,.26)
  cells.cull(sun);cells.cull(spot);cells.cull(torch)
  shadowRenderer=renderer
  attachShadows(blocks)
 }
 // Three replaces its shadow manager when the GL context returns. Reuse
 // the fitted rigs and proxies without adding the fixed lights twice.
 let proxies
 function attachShadows(blocks=proxies){
  proxies=blocks
  previous=undefined
  const map=shadowRenderer.shadowMap
  map.enabled=true;map.type=soft?T.BasicShadowMap:T.PCFSoftShadowMap
  map.autoUpdate=false
  // In r172 both lists use the view camera's layers. The shadow map is
  // rendered *after* the colour list has been built. Reveal the player's
  // posed rig only in this pass, with no invisible first-person draws.
  const original=map.render
  map.render=function(shadows,world,view){
   if(!this.needsUpdate||world!==scene||view!==cam&&!view.userData?.fieldOverhead)
    return original.call(this,shadows,world,view)
   const visible=playerShadow?.visible
   if(playerShadow){
    playerShadow.visible=true
    // First-person meshes were hidden during the camera traversal.
    if(!visible)playerShadow.updateMatrixWorld(true)
   }
   blocks.visible=true
   try{
    cellPass?.(true)
    return original.call(this,shadows,world,view)
   }
   finally{
    if(playerShadow)playerShadow.visible=visible
    cellPass?.(false)
    blocks.visible=false
   }
  }
 }
 function actorLight(player,tip,eye){
  let power=player?.kick>.08?min(1,player.kick)**2*4.1:0,distance=power?0:24*24
  if(power){
   if(tip&&eye){
    projectedTip(muzzle.position,tip,eye,aimEye)
    if(!tip.children[0]?.visible){power=0;distance=24*24}
    else power*=Math.min(1,tip.children[0].scale.x/72)
   }else muzzle.position.set(.145,-.135,-.79).applyQuaternion(aimEye.quaternion).add(aimEye.position)
  }
  for(const list of actorLists)for(const m of list){
   if(m.active===false)continue
   const root=m.model?.root??m.root??m
   if(root?.isObject3D&&!actors.has(root)){shadowRig(root);actors.add(root)}
   if(distance&&m.recoil>.54&&m.model?.flash?.visible){
    const d=(cam.position.x-m.x)**2+(cam.position.z-m.z)**2
    if(d<distance){
     distance=d;power=3.8*Math.min(1,m.model.flash.scale.x)*m.recoil*(1-ease(14*14,24*24,d))
     m.model.flash.getWorldPosition(muzzle.position)
    }
   }
  }
  muzzle.intensity=power
 }
 function update(t,player,tip,eye,overhead=false){
  const origin=cam.position
  const center=overhead&&coverage?.overhead?coverage.center:origin
  const halfExtent=overhead&&coverage?.overhead?coverage.extent:extent
  const dt=t-previous,reset=previous==null||dt<0||dt>.45
  const step=reset?1:1-exp(-max(0,dt)*13)
  previous=t
  if(aim){
   key.copy(U.skyKey.value)
   aim(center,key,halfExtent)
   actorLight(player,tip,eye)
  }
  for(const l of indoor)l.source.power=l.lamp.intensity
  for(const {glow,f} of arcs){
   const c=f.core
   if(!c||!Number.isFinite(c.y)){glow.power=0;continue}
   glow.x=c.x;glow.z=c.z;glow.y=c.y+(c.height?1.58:.81);glow.color=c.color
   if(c.blitz){
    const hit=c.blitz
    glow.x+=hit.dx;glow.z+=hit.dz;glow.y=hit.yGround+1.13
    glow.radius=10.8
    glow.power=1.55+25*hit.flash+7*hit.heat
    continue
   }
   glow.radius=6+(c.radius??0)
   glow.power=c.height?2.45+6.4*c.pulse+3*c.warn:1.3+3.9*c.pulse
  }
  best.fill(null);rank.fill(Infinity)
  const room=roomAt?.(origin.x,origin.z)
  const mist=scene.fog?.density??.018,reach=min(cam.far,2.25/max(.001,mist))
  for(const l of lights){
   const dx=l.x-origin.x,dz=l.z-origin.z
   if(abs(dx)>reach||abs(dz)>reach||l.power===0||l.owner?.visible===false)continue
   const dy=l.y-origin.y,d2=dx*dx+dz*dz+dy*dy
   if(d2>reach*reach)continue
   if(d2>13*13&&!l.private&&!l.anomaly){
    shadeColor.set(l.color??0xffa261)
    flare.add(l,shadeColor,(l.heat?.51:.36)*ease(13*13,24*24,d2)*exp(-d2*mist*mist))
   }
   if(d2>=far*far)continue
   const blocked=!l.window&&roomAt&&room!==roomAt(l.x,l.z)
   const score=(d2+.12)*(owners.includes(l)?.78:1)*(blocked?13:l.window?1.65:1)
   if(score>=rank[3])continue
   let i=3
   while(i&&score<rank[i-1]){rank[i]=rank[i-1];best[i]=best[i-1];i--}
   best[i]=l;rank[i]=score
  }
  if(reset){owners.fill(null);exposure.fill(0);share=0;local=null}
  for(let i=0;i<4;i++){
   if(owners[i]&&!best.includes(owners[i])){
    exposure[i]*=1-step
    if(exposure[i]<.023)owners[i]=null
   }
   if(!owners[i]){
    exposure[i]=0
    for(const candidate of best)if(candidate&&!owners.includes(candidate)){owners[i]=candidate;break}
   }
   const l=owners[i],slot=slots[i],pos=U.reflectionLamps.value[i],color=U.practicalLight.value[i]
   if(!l){slot.intensity=0;pos.set(0,-10000,0);color.set(0,0,0,0);continue}
   const transmission=roomAt&&!l.window&&room!==roomAt(l.x,l.z)?.055:1
   if(best.includes(l))exposure[i]+=(transmission-exposure[i])*step
   const pulse=l.heat?heatPulse(t,l.x,l.z):1
   slot.position.set(l.x,l.y,l.z)
   slot.color.set(l.color??0xffa261)
   if(l.heat)slot.color.g*=.93+.05*pulse
   slot.distance=l.radius||8.9;slot.decay=l.decay??1.89
   const k=1-ease(near*near,far*far,origin.distanceToSquared(slot.position))
   slot.intensity=(l.power??(l.heat?l.camp?4.7:6.2:4.15))*pulse*exposure[i]*k
   pos.copy(slot.position)
   color.set(slot.color.r,slot.color.g,slot.color.b,slot.intensity)
  }
  // Shadows use one focused downlight, never a six-face cube per fire.
  // Hand off the shadow contribution at zero energy. Hysteresis prevents
  // two adjacent fixtures from fighting for the slot as the viewer sways.
  const desired=best[0]
  const next=desired&&local&&owners.includes(local)&&origin.distanceToSquared(local)<rank[0]*1.6+1?local:desired
  const ready=next&&owners.includes(next)
  if(local!==next||!ready){
   share*=1-step
   if(share<.015){share=0;local=ready?next:null}
  }
  if(local&&local===next&&ready)share+=(1-share)*step
  const index=owners.indexOf(local)
  spot.intensity=0
  U.poolSlot.value=index;U.poolShare.value=0
  if(index>=0&&local){
   const donor=slots[index],part=share*.59*(1-ease(9*9,16*16,origin.distanceToSquared(donor.position)))
   spot.position.copy(donor.position);spot.target.position.copy(donor.position)
   spot.position.y+=local.heat?.42:.04
   spot.target.position.y-=1.65;spot.target.position.z+=.02
   spot.color.copy(donor.color);spot.distance=donor.distance
   spot.intensity=donor.intensity*part;donor.intensity-=spot.intensity
   U.poolShare.value=part
  }
  if(shadowRenderer){
   shadowRenderer.shadowMap.needsUpdate=schedule(t,reset,key,local,overhead,center,halfExtent)
   shadowRenderer.getDrawingBufferSize(screen)
  }
  flare.flush(screen.y||480)
 }
 return {sun,hemi,torch,spot,slots,muzzle,U,bind,restore:attachShadows,update,setCoverage(next){coverage=next},playerRig,source,shadowRig,cellShadows(fn){cellPass=fn},get bound(){return !!shadowRenderer}}
}
