// The visible overhead operative owns one prop. Keep game-time burn and
// discard eligibility authoritative in smoking.js; this just renders them.
import * as T from './lib/three.module.min.js'
import {cigarette} from './cigarette-rig.js'
import {burnTime,remaining} from './smoking.js'
import {solveArm} from './limb-ik.js'
import {smokingFace} from './smoking-face.js'
import {points} from './m01-mesh.js'
import {fitPoint} from './shape-fit.mjs'
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
const mouthAxis=new T.Quaternion().setFromUnitVectors(Y,Z)
const handAxis=new T.Quaternion().setFromUnitVectors(Y,new T.Vector3(0,.21,1).normalize())
// The actual closed-lip seam of M01, on the operative's right (-X).
// Use the same profile sculpt as the revealed face; zero is the eye pivot.
export function smokingLip(head,target){
 const {gender=0,face=1}=head.userData.appearance||{}
 const [x,y,z]=fitPoint(...points[906],gender,face)
 return head.localToWorld(target.set(x,y-1.661,z-.012+.001))
}

// One small point batch. The glowing coal uses the existing shrinking
// cigarette's actual world position; smoke rises above it in world space.
function tipEffect(scene){
 const count=7,geo=new T.BufferGeometry(),position=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const strength=new T.BufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage)
 const size=new T.BufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',position);geo.setAttribute('strength',strength);geo.setAttribute('pointSize',size)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`
   attribute float strength,pointSize;
   varying float alpha,ember;
   void main(){
    alpha=strength;ember=1.-step(.5,float(gl_VertexID));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_PointSize=pointSize;
   }`,
  fragmentShader:`
   varying float alpha,ember;
   void main(){
    if(alpha<=0.)discard;
    vec2 cell=floor(gl_PointCoord*3.);
    if(ember>.5){
     float core=step(abs(cell.x-1.)+abs(cell.y-1.),.5);
     if(abs(cell.x-1.)+abs(cell.y-1.)>1.)discard;
     gl_FragColor=vec4(mix(vec3(.92,.22,.035),vec3(1.,.68,.24),core),alpha);
    }else{
     vec2 p=gl_PointCoord*2.-1.;
     gl_FragColor=vec4(.63,.65,.62,alpha*(1.-smoothstep(.18,1.,dot(p,p))));
    }
    #include <colorspace_fragment>
   }`})
 const effect=new T.Points(geo,mat)
 effect.name='Overhead cigarette ember and wisp';effect.frustumCulled=false;effect.visible=false;effect.renderOrder=7
 scene.add(effect)
 const tip=new T.Vector3()
 function update(coal,age,t,visible){
  effect.visible=visible
  if(!visible)return
  coal.getWorldPosition(tip)
  position.setXYZ(0,tip.x,tip.y,tip.z)
  strength.setX(0,.76+.15*Math.sin(t*5.3));size.setX(0,2.4)
  for(let i=1;i<count;i++){
   const life=age*.82-(i-1)/(count-1)
   const u=life-Math.floor(life),sway=Math.sin(t*1.8-u*5.+i*.53)
   position.setXYZ(i,tip.x+.022*u*sway,tip.y+.015+.19*u,tip.z+.029*u+.016*u*Math.cos(t*1.45-u*4.))
   strength.setX(i,life<0?0:.23*smooth(.0,.16,u)*(1-smooth(.38,1.,u)))
   size.setX(i,1.5+1.6*u)
  }
  position.needsUpdate=strength.needsUpdate=size.needsUpdate=true
 }
 return {update,hide(){effect.visible=false}}
}
export function isoSmoke(scene){
 let holder,prop,flame,owner,releaseAt=null
 const face=smokingFace()
 const lip=new T.Vector3(),lipQ=new T.Quaternion(),anchor=new T.Vector3(),target=new T.Vector3(),rest=new T.Vector3()
 const cuffPos=new T.Vector3(),gripLocal=new T.Vector3(.01,-.105,.041),offset=new T.Vector3()
 const torsoQ=new T.Quaternion(),handQ=new T.Quaternion(),poseQ=new T.Quaternion(),parentQ=new T.Quaternion(),foreQ=new T.Quaternion()
 const reachQ=new T.Quaternion().setFromEuler(new T.Euler(-2.09,.12,-.25,'XYZ'))
 const awayQ=new T.Quaternion().setFromEuler(new T.Euler(-.91,.35,-.32,'XYZ'))
 const flingQ=new T.Quaternion().setFromEuler(new T.Euler(-1.18,.61,-.64,'XYZ'))
 const pole=new T.Vector3(-.85,-.3,.28),side=new T.Vector3(),flightQ=new T.Quaternion()
 const initial=new T.Vector3(),initialQ=new T.Quaternion()
 function hide(clearFace=true){if(holder)holder.visible=false;flame?.hide();releaseAt=null;owner=null;if(clearFace)face.clear()}
 function ensure(){
  if(holder)return
  holder=new T.Group();holder.name='Overhead smoking prop';holder.scale.setScalar(.01)
  prop=cigarette(holder);flame=tipEffect(scene);holder.userData.stage='hidden'
  scene.add(holder)
 }
 // Elbow and wrist are solved against the actual cuff, after ordinary gait.
 // The filter is anchored between the loose glove's raised fingertips.
 function hand(body,phase,lighting){
  const torso=body.root.getObjectByName('torso'),arm=torso.getObjectByName('arm-1')
  const fore=torso.getObjectByName('fore-1'),cuff=fore.getObjectByName('cuffPivot-1')
  if(!cuff||!arm)return false
  torso.worldToLocal(anchor.copy(lip))
  torso.worldToLocal(rest.copy(cuff.getWorldPosition(cuffPos)))
  const raise=lighting?smooth(.24,.53,phase)*(1-smooth(.55,.81,phase)):
   smooth(.09,.34,phase)*(1-smooth(.76,.99,phase))
  const away=lighting?0:smooth(.34,.65,phase)
  const flick=lighting?0:smooth(.58,.68,phase)*(1-smooth(.68,.88,phase))
  poseQ.copy(reachQ).slerp(awayQ,away).slerp(flingQ,flick)
  foreQ.copy(fore.quaternion).multiply(cuff.quaternion).slerp(poseQ,raise)
  target.copy(anchor).addScaledVector(Z,.012)
  target.lerp(offset.set(-.34,.41,.20),away)
  target.sub(offset.copy(gripLocal).applyQuaternion(foreQ))
  target.lerp(rest,1-raise)
  solveArm(arm,fore,target,pole)
  cuff.quaternion.copy(fore.quaternion).invert().multiply(foreQ)
  cuff.updateWorldMatrix(true,false)
  cuff.localToWorld(anchor.copy(gripLocal))
  cuff.getWorldQuaternion(handQ).multiply(handAxis)
  return true
 }
 function update(p,body,t,visible){
  const consume=p.consume,lighting=consume?.id==='cigarettes',discard=!!consume?.discard
  const left=remaining(p),pending=!!p.flickPending,phase=T.MathUtils.clamp(consume?.phase||0,0,1)
  const presentation=visible&&!!body?.head&&p.hp>0&&!p.scene&&!p.opening&&!p.swap&&!p.skin
  const active=lighting||discard||!!left||pending
  face.step(body,t,active,presentation)
  if(!presentation||!active){hide(!presentation);return false}
  if(lighting&&phase<.24&&!left){hide(false);return false}
  ensure();holder.visible=true
  if(owner!==body){releaseAt=null;owner=body}
  // The lip point uses the shared authored smoking/face rig, not eye space.
  smokingLip(body.head,lip)
  body.head.getWorldQuaternion(lipQ).multiply(mouthAxis)
  const spent=pending||discard,age=spent?burnTime:lighting&&!left?0:burnTime-left
  prop.burn(spent?1:lighting&&!left?-.001:age/burnTime,age)
  let worked=false
  if(discard){
   // Sample the authored release pose once, then detach the single object.
   if(phase>=.68&&releaseAt===null){
    if(hand(body,.68,false)){initial.copy(anchor);initialQ.copy(handQ)}
    else{initial.copy(lip);initialQ.copy(lipQ)}
    body.root.getWorldQuaternion(torsoQ)
    side.set(-.82,.48,.36).applyQuaternion(torsoQ)
    releaseAt=t
   }
   worked=hand(body,phase,false)
   if(phase<.34){holder.position.copy(lip);holder.quaternion.copy(lipQ);holder.userData.stage='mouth'}
   else if(phase<.68){holder.position.copy(anchor);holder.quaternion.copy(lipQ).slerp(handQ,smooth(.34,.51,phase));holder.userData.stage='hand'}
   else{
    const dt=(phase-.68)*1.66
    holder.position.copy(initial).addScaledVector(side,dt)
    holder.position.y-=.5*3.8*dt*dt
    flightQ.setFromAxisAngle(Z,dt*8)
    holder.quaternion.copy(initialQ).multiply(flightQ)
    holder.userData.stage='flick'
   }
  }else{
   releaseAt=null
   if(lighting)worked=hand(body,phase,true)
   if(lighting&&phase<.55&&!left){
    holder.position.copy(anchor);holder.quaternion.copy(handQ).slerp(lipQ,smooth(.43,.55,phase));holder.userData.stage='hand'
   }else{holder.position.copy(lip);holder.quaternion.copy(lipQ);holder.userData.stage='mouth'}
  }
  flame.update(prop.coal,age,t,!!left&&!lighting&&!discard&&!pending)
  return worked
 }
 return {update,hide}
}
