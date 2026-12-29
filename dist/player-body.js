import {shoulderCamera} from './shoulder-camera.js'
import {bindPlayerLook} from './field-look.js'
import {playerHands} from './player-carry.js'
import {torStairs} from './stair-profile.js'
import * as T from './lib/three.module.min.js'
import {patrolModel} from './patrol.js'
import {playerTravel} from './patrol-motion.js'
import {base} from './rig.js'

// Share one travel rig between the always-on first-person shadow and the
// optional shoulder view. The gameplay eye never moves for a draw.
export function playerBody(scene,cam,phys,ground,stands,footStairs=torStairs,illumination=null,shoulder=true){
 const boom=shoulderCamera(cam,phys)
 // The inventory mannequin opts out of locomotion. The field rig takes
 // the same articulated legs, shoulder and magazine tracks as a patrol.
 const m={controlled:true,poseNear:true,footStairs,phase:0,death:0,id:0,walk:0,stride:0}
 let body,last,previous,gun,look,hands,lowerAt=0
 let active=false,aiming=false
 function available(p,indoors){
  return !(indoors&&!indoors.cameraCeiling||p.hp<=0||p.opening||p.scene||p.fall||
   p.swap||p.inMessel||p.skin||p.consume||p.tool||p.afloat||p.floatY||p.opticZoom)
 }
 function frame(p,t,view,indoors,enabled=shoulder,aimDepth,orbit){
  view.copy(cam,false)
  view.position.opticZoom=cam.position.opticZoom
  active=enabled&&available(p,indoors)
  aiming=active&&!orbit?.yaw&&!orbit?.pitch
  if(active)boom.fit(p,t,view,aimDepth,orbit)
  else{boom.reset();view.updateMatrixWorld(true)}
  return active
 }
 // A screen-door fade keeps front/back faces depth-tested and leaves
 // the shadow, attachment materials and other humans fully opaque.
 const faded=new WeakMap(),changed=[],coverage={value:1}
 function fade(source){
  if(Array.isArray(source))return source.map(fade)
  if(faded.has(source))return faded.get(source)
  const mat=source.clone()
  const key=source.customProgramCacheKey(),before=source.onBeforeCompile
  mat.customProgramCacheKey=()=>key+'-shoulder'
  mat.onBeforeCompile=function(s,renderer){
   before.call(this,s,renderer)
   s.uniforms.bodyCoverage=coverage
   s.fragmentShader='uniform float bodyCoverage;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    vec2 pixel=floor(gl_FragCoord.xy);
    if(fract(dot(pixel,vec2(.754877666,.569840296)))>=bodyCoverage)discard;
   `)
  }
  faded.set(source,mat)
  return mat
 }
 function soften(o){
  if(!o.material)return
  changed.push(o,o.material)
  o.material=fade(o.material)
 }
 function draw(p,t,print,eye,view){
  if(!active)return false
  if(last!==p||previous!==t)update(p,t)
  try{
   coverage.value=boom.opacity
   m.root.visible=coverage.value>0
   if(m.root.visible&&coverage.value<1)m.root.traverseVisible(soften)
   print.draw(scene,view,null,eye,p.climate.light,body.flash)
   return true
  }finally{
   for(let i=0;i<changed.length;i+=2)changed[i].material=changed[i+1]
   changed.length=0
   m.root.visible=false
  }
 }
 function update(p,t,cover){
  if(p.hp<=0||p.inMessel||p.fall){
   illumination?.playerRig(null)
   last=null
   return
  }
  if(!body){
   body=patrolModel(3)
   look=bindPlayerLook(body)
   m.root=body.root;m.root.visible=false
   gun=m.root.getObjectByName('weapon')
   scene.add(m.root)
  }
  if(look(p)||last!==p)illumination?.playerRig(m.root)
  const x=m.x,z=m.z,rifle=p.consume||p.tool||p.skin?null:base(p.gear[p.gun])
  gun.visible=rifle==='val'||rifle==='stk47'||rifle==='pm'
  if(!gun.visible)hands??=playerHands(gun)
  m.handPose=hands?.(p,rifle)
  if(last!==p||t<previous||!gun.visible||m.rifle!==rifle)lowerAt=0
  m.rifle=gun.visible?rifle:undefined;m.optic=rifle==='stk47'?p.mounts?.[p.gear[p.gun]]?.optic:undefined
  m.x=p.x;m.z=p.z;m.facing=cam.rotation.y+Math.PI
  m.root.position.set(p.x,ground(p.x,p.z)+(p.y||p.floatY||0),p.z)
  m.root.rotation.y=m.facing
  m.duck=p.stance||0
  // Keep the soles local to the airborne body. The raised observation
  // decks and their stair flights have a real support even when y > 0.
  m.footGround=p.vy||p.y>0&&Math.abs((stands?.floor(p)||0)-p.y)>.001?null:ground
  if(last!==p||t<previous||t-previous>.25||Math.hypot(m.x-x,m.z-z)>2){
   m.id++;m.stride=0;m.walk=p.gait||0;m.travelX=m.travelZ=m.run=0
  }else playerTravel(m,x,z,t-previous,p.sprint||0)
  last=p;previous=t
  // The shadow and shoulder camera share one carry. Hold the sight line
  // between rounds, then ease the stock down after the last shot.
  if(gun.visible&&(p.kick>0||p.reload))lowerAt=t+.26
  const follow=1-T.MathUtils.smoothstep(t,lowerAt,lowerAt+.32)
  m.ready=gun.visible?Math.max(p.ads||0,lowerAt?follow*(1-(p.sprint||0)):0):0
  // The clearance check uses the unraised bore. Let the visible hands
  // follow its result without feeding the tucked stock back into the probe.
  m.brace=gun.visible&&cover&&!p.reload?Math.max(cover.lift,cover.blocked?1:0):0
  m.peek=p.lean||0
  m.focus=aiming&&!boom.aim.blocked&&!m.brace&&m.ready>.01?boom.target:null
  m.pitch=-cam.rotation.x;m.recoil=gun.visible?p.kick||0:0;m.hit=Math.min(1,p.hurt||0)
  m.shotAge=(1-m.recoil)/8.4
  m.partialReload=p.mag?.[p.gear[p.gun]]>0
  m.reloadProgress=p.reload&&p.reloadTime?1-p.reload/p.reloadTime:0
  body.pose(m,t)
 }
 return {frame,draw,update,available,aim:boom.aim}
}
