import {makeAtlas} from './psx-paint.js'
import {finish} from './falkenrot.js'
import {emberSmoke} from './ember-smoke.js'
import * as T from './lib/three.module.min.js'
import {place,motionTrack,s,pulse} from './hand-motion.js'
import {burnTime,packSize} from './smoking.js'

// Camera centimetres. Local +Y runs from the filter to the ember.
const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,9)
const paints=new Map()
function part(parent,color,x,y,z,w,h,d,shape=cube){
 if(!color.isMaterial&&!paints.has(color))paints.set(color,new T.MeshPhongMaterial({color,shininess:5,flatShading:true}))
 const mesh=new T.Mesh(shape,color.isMaterial?color:paints.get(color))
 parent.add(mesh);mesh.position.set(x,y,z);mesh.scale.set(w,h,d)
 return mesh
}
function group(root,name){
 const g=new T.Group();g.name=name;root.add(g);return g
}
const paper=0xd8cdb1,foil=0x918775,ink=0x272a25,rust=0x792f24,filter=0xbb7941
// Shared linear, point-sampled paint. Break the coal into pockets so
// the dark crust stays dark even at the peak of a draw.
function grain(kind){
 const a=makeAtlas(64)
 let seed=371
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const n=rand(),band=Math.sin(.49*x+1.4*Math.sin(.35*y))+.7*Math.cos(.68*y+.7*x)
  let c
  if(kind==='paper')c=x===18?0xb6a786:y%7===0?0xcbbfa5:
   n<.06?0xb9ae96:n<.26?0xccc1a9:n>.78?0xe6dcc3:paper
  if(kind==='filter')c=n<.13?0x9b6031:n>.87?0xe7b978:n>.67?0xd39a59:filter
  if(kind==='ash')c=band+n<-.38?0x352f2a:n<.27?0x615952:n>.8?0xc3bdb1:band>.6?0xa49f94:0x8a8379
  if(kind==='coal'){
   const heat=n+.45*band-.018*Math.abs(y-32)
   c=heat<-.18?0x2d211a:heat<.16?0x732615:heat<.57?0xd44810:heat<.93?0xfc8523:0xffda78
  }
  a.pixel(x,y,c)
 }
 const map=a.texture(true)
 return new T.MeshPhongMaterial({map,flatShading:true,shininess:2,
  emissiveMap:kind==='coal'?map:null})
}
const cork=grain('filter'),wrapPaper=grain('paper'),cinder=grain('coal'),flake=grain('ash')
const ashTube=tube.clone()
const rim=ashTube.attributes.position
for(let i=0;i<rim.count;i++){
 if(rim.getY(i)<0)continue
 const angle=Math.atan2(rim.getZ(i),rim.getX(i))
 rim.setY(i,.5+.16*Math.sin(angle*4)+.09*Math.cos(angle*3))
}
ashTube.computeVertexNormals()
export function cigarette(parent){
 const stick=group(parent,'Cigarette')
 part(stick,cork,0,1,0,.395,2,.395,tube)
 part(stick,0xd2ac65,0,1.74,0,.404,.095,.404,tube)
 const body=part(stick,wrapPaper,0,5,0,.39,6,.39,tube)
 const ash=part(stick,flake,0,8,0,.39,.24,.39,ashTube)
 const coal=part(stick,cinder,0,8,0,.402,.21,.402,tube)
 coal.material=coal.material.clone()
 function burn(f,t){
  const length=6.2-5.85*f
  body.scale.y=length;body.position.y=2+length*.5
  coal.position.y=2+length;coal.visible=ash.visible=f>=0
  ash.scale.y=.12+.48*((Math.min(f,.9999)*8)%1)
  ash.position.y=coal.position.y+.07+ash.scale.y*.5
  coal.material.emissive.setHex(0xffbb75).multiplyScalar(.28+1.6*pulse(0,.9,1.2,2.3,t%7))
 }
 burn(-.001,0)
 return {stick,burn,coal}
}
function pack(parent){
 const box=group(parent,'Falkenrot • 20')
 finish(part(box,paper,0,-.8,0,5.65,7.55,2.35),'paper')
 part(box,ink,0,3,0,5.43,.12,2.15)
 const lid=place(group(box,'Hinged lid'),0,3,-1.2)
 finish(part(lid,rust,0,1.05,1.2,5.74,2.12,2.49),'lid')
 const tips=[]
 for(let i=0;i<20;i++)tips.push(part(box,cork,(i%7-3)*.756,3.34,(Math.floor(i/7)-1)*.72,.354,.67,.354,tube))
 return {box,lid,tips}
}
const carry=motionTrack([[0,-9.24,-7.25,-22.8,-.095,.19,.235],[.16,-6,-7,-27,.31,.13,-.08],[.32,-6,-7,-27,.31,.13,-.08],[.52,-14,-31,-21,.02,.3,-.44],[1,-15,-36,-21,.02,.3,-.44]])
const pull=motionTrack([[.3,-4.51,4,-23,-2.83,.13,.08],[.387,-2.6,3.3,-22,-2.42,.22,-.14],[.45,-.3,-.4,-17.8,-1.85,.36,-.12],[.505,-.21,-3.7,-10.5,-1.48,.42,-.05],[.55,-.8,-5.6,-5,-1.41,.44,0]])
const strike=motionTrack([[.62,11,-30,-20,0,.28,.19],[.65,5.4,-11,-21,.09,.24,-.08],[.691,-2.2,-6.7,-19,.2,.17,-.09],[.73,-4.1,-9.05,-14.7,.09,.12,-.04],[.769,-4.25,-10.9,-12.3,.03,.14,.03],[.799,-4.25,-11,-12.3,.01,.16,.03],[.857,2,-8.8,-19,.12,.26,.03],[1,15,-30,-17,.2,.36,-.1]])
// Grip the filter before clearing the lips. The release tangent is
// shared by the fingertip follow-through and the departing ember.
const remove=motionTrack([
 [.34,-.8,-3.72,-5,-1.41,.44,0],[.46,3.8,-4.24,-13,-1.78,.32,.16],
 [.55,7.3,-4.1,-18,-2.24,.18,.28],[.62,9.35,-6.25,-15.9,-2.51,-.14,.53],
 [.68,5.8,-2.8,-22,-2.06,.24,.02],[.723,1.32,-.45,-28,-1.4,.65,-.48],
 [.78,.75,-2.3,-29,-1.21,.74,-.57],[.89,8,-12,-23,-.9,.52,-.13],[1,15,-31,-18,-.44,.25,0]])
function discard(stick,hand,u,burn){
 const reach=s(.11,.325,u)
 remove(stick,Math.max(.34,u))
 hand.visible=reach>0
 hand.position.set(0,1.18,0).applyQuaternion(stick.quaternion).add(stick.position)
 hand.position.x+=13*(1-reach)
 hand.position.y-=17*(1-reach)
 hand.position.z-=8*(1-reach)
 hand.rotation.set(.54-.32*s(.33,.61,u),.7-.55*s(.33,.61,u),-.38+.5*s(.33,.61,u),'YXZ')
 const cock=pulse(.48,.61,.62,.69,u)
 hand.rotation.z+=.33*cock-.88*pulse(.665,.731,.756,.916,u)
 hand.rotation.x+=.21*cock-.28*pulse(.68,.737,.75,.89,u)
 hand.open(1-pulse(.25,.323,.671,.709,u))
 if(u>=.68){
  const t=(u-.68)*1.66
  place(stick,5.8-68*t,-2.8+57*t-490*t*t,-22-110*t,-2.06+26*t,.24+4*t,.02-13*t)
 }
 stick.visible=true
 burn(1,90)
}
export function smokingRig(root,mats,wrap,pinch,packGrip){
 const {box,lid,tips}=pack(root),left=packGrip(box,mats)
 const target=new T.Object3D()
 const right=pinch(root,mats,.4),{stick,burn}=cigarette(root)
 const light=group(root,'Petrol lighter')
 finish(part(light,0x897554,0,0,0,3.5,5,1.61),'steel')
 part(light,0x21252a,0,-2.27,0,3.55,.25,1.63)
 const chimney=finish(part(light,foil,-.18,3.38,0,2.56,1.92,1.36),'chimney')
 chimney.name='Brushed vented chimney'
 part(light,0xe2e5db,-.18,4.34,0,2.58,.06,1.37)
 part(light,0x141619,-.18,4.38,0,2.32,.04,1.18)
 part(light,0x544131,-.4,4.52,0,.16,.35,.16,tube)
 part(light,0x38393d,1.25,3.96,0,.62,1.31,.62,tube).rotation.x=1.57
 part(light,0xb2b5b4,1.25,3.96,.68,.29,.07,.29,tube).rotation.x=1.57
 const cap=place(group(light,'Hinged steel cap'),-1.75,2.53,0)
 finish(part(cap,0x776549,1.75,1.13,0,3.53,2.26,1.64),'cap')
 part(light,0x41474a,-1.74,2.52,0,.29,1.71,.29,tube).rotation.x=1.57
 const flame=place(group(light,'Wick flame'),-.4,4.52,0)
 // Nested uneven lofts share the wick. The tip bends more than the base.
 const layers=[[.57,2.62,0xff8421,.52],[.35,1.98,0xffdf85,.94],[.21,.97,0xfff9cd,1],[.24,.48,0x80acff,.78]].map(([r,h,color,opacity],i)=>{
  const geo=new T.LatheGeometry([[.27,0],[.78,.13],[1,.32],[.67,.57],[.32,.78],[.02,1]].map(([x,y])=>new T.Vector2(x*r,y*h)),7)
  const o=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}))
  o.renderOrder=2+i;flame.add(o)
  return o
 })
 const grip=place(wrap(light,mats,1.83,1),0,-1.41,0)
 return ({consume,cigarettes=20,drop=0,bob,step,time})=>{
  const u=consume.phase,using=consume.source==='lighter'
  if(consume.discard){
   carry(box,1);light.visible=false
   discard(stick,right,u,burn)
   return [left,right]
  }
  burn(-.001,0)
  carry(box,u);box.position.y-=drop;box.position.x+=bob*.31;box.position.y+=step*.18
  lid.rotation.x=-1.98*s(.07,.21,u)
  const n=(cigarettes-1+packSize)%packSize+1
  tips.forEach((v,i)=>v.visible=i<n-(u>.238?1:0))
  const pick=tips[n-1]
  if(u<.39){
   stick.position.copy(pick.position);stick.position.y+=1.35+6.25*s(.238,.32,u)
   stick.position.applyQuaternion(box.quaternion).add(box.position)
   stick.rotation.copy(box.rotation);stick.rotation.x-=Math.PI
   stick.rotation.z*=-1
   if(u>=.3){
    const a=s(.3,.39,u)
    pull(target,u)
    stick.position.lerp(target.position,a)
    stick.quaternion.slerp(target.quaternion,a)
   }
  }else pull(stick,u)
  stick.visible=u>=.238&&u<.78
  // Anchor the fingers just below the filter until it seats at the lips.
  // Rotate the forearm down and away from the camera as the elbow folds.
  const reach=s(.055,.228,u),fold=s(.31,.55,u),release=s(.55,.58,u),away=s(.556,.622,u)
  const handoff=u>.62
  right.visible=!handoff
  right.position.set(0,1.18,0).applyQuaternion(stick.quaternion).add(stick.position)
  right.position.y-=25*(1-reach)+21*away
  right.position.x+=16*(1-reach)+2.3*release+9*away
  right.position.z-=8*away
  right.rotation.set(.18+.36*fold,.12+.58*fold,-.14-.24*fold,'YXZ')
  right.open(1-reach+release)
  cap.rotation.z=2.48*pulse(.63,.658,.825,.858,u)-.17*pulse(.657,.67,.68,.695,u)
  light.visible=using&&handoff
  strike(light,Math.max(.62,u))
  flame.visible=u>=.708&&u<.817
  flame.scale.y=pulse(.706,.722,.802,.818,u)*(1+.067*Math.sin(time*53)+.05*Math.sin(time*81))
  for(const [i,o] of layers.entries())o.rotation.z=(.26*Math.sin(time*23)+.1*Math.sin(time*42)-.09)/(1+i)
  chimney.material.emissive.setRGB(.22,.065,.008).multiplyScalar(flame.visible?flame.scale.y:0)
  return [left,light.visible?grip:right]
 }
}
export function mouthRig(eye){
 const holder=group(eye,'Smoking • mouth')
 holder.scale.setScalar(.01);holder.visible=false
 const {stick,burn,coal}=cigarette(holder)
 const smoke=emberSmoke(holder)
 let cheek=0
 return (left,ads,dt,weapon)=>{
  holder.visible=left>0
  if(!holder.visible){cheek=0;return}
  const age=burnTime-left,f=age/burnTime
  // Swing left before the stock reaches the cheek. The filter stays
  // near the lips while the longer paper sweeps clear of the receiver.
  // The bow's lower limb occupies this space even at rest. Short
  // cigarettes need more lateral travel as the pivot arm shrinks.
  const bow=weapon==='bow'
  const target=bow?1:s(0,.93,ads*(2-ads))
  cheek+=(target-cheek)*(dt==null?1:1-Math.exp(-dt*(weapon==='discard'?42:target>cheek?17:10)))
  const height=-5.6+1.88*s(30,burnTime,age)+.09*Math.sin(age*2)*(1-f)
  const short=s(.35,1,f)
  const offset=bow?1.54+.87*short:1.29+.98*short
  const lift=bow ? .79-.33*short : .46
  place(stick,-.8-offset*cheek,height+lift*cheek,-5,-1.41,.44+.35*cheek,0)
  burn(f,age)
  smoke(stick,coal,age,cheek)
 }
}
