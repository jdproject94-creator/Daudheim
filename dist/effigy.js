import {fitActor} from './ward-carrier.js'
import {bindPlayerLook} from './field-look.js'
import {prepareCast} from './identities.js'
import {inkPortrait} from './portrait-ink.js'
import {figurePreview} from './figure-preview.js'
import {easel,woodcut} from './likeness.js'
import {kbpStatic} from './kbp-model.js'
import {patrolModel} from './patrol.js'
import {base} from './rig.js'

let frame,figure,turn=-.32,stamp='',ticket=0,last=0
function release(){
 if(!figure)return
 figure.dispose?.()
 figure=null
}
export function hideFigure(){
 cancelAnimationFrame(frame);ticket++;stamp='';release()
}
function bodyFor(p,open){
 const equipped=p.gear[p.gun]
 const gun=base(equipped)==='wardbore'?equipped:p.gear.val||p.gear.second||p.gear.pm,id=base(gun)
 const b=patrolModel(3,id),chest=b.root.getObjectByName('torso')
 const weapon=chest.getObjectByName('weapon')
 const native=id==='val'||id==='stk47'||id==='pm'
 const m={playerBody:true,phase:0,hit:0,walk:0,duck:0,pitch:0,ready:0,recoil:0,death:0,stride:0,poseNear:true,
  rifle:native?id:null,optic:p.mounts?.[gun]?.optic}
 bindPlayerLook(b)({identity:p.identity,hoodDown:p.hoodDown,gear:open?{...p.gear,hood:null}:p.gear})
 // The radio mast projects through the hair in close-up at some angles.
 if(open)chest.getObjectByName('Backpack')?.removeFromParent()
 const fitted=id==='wardbore'&&!open?fitActor(b):null
 const animate=fitted?t=>fitted({equip:1,ads:0,walk:0,kick:0,r:0,shot:2},t,0):t=>b.pose(m,t)
 animate(0)
 if(!native){
  for(const piece of weapon.children)if(piece.isMesh)piece.visible=false
  if(!gun)weapon.visible=false
 }
 return {...b,base,primary:gun,chest,weapon,native:native||!!fitted,lower:b.root.getObjectByName('hips'),animate}
}
export function hudPrint(p){
 const b=bodyFor(p,true)
 try{return woodcut(b.head,'Merc')}finally{b.dispose()}
}
export async function showFigure(canvas,p,creating=false,close=false,unmask=false,view=null){
 if(!canvas)return
 cancelAnimationFrame(frame)
 close=close||unmask
 const token=++ticket
 const key=JSON.stringify([p.identity,p.gear,p.gun,p.mounts,p.hoodDown,creating,unmask,view])
 await prepareCast()
 if(token!==ticket||!canvas.isConnected)return
 if(!figure||key!==stamp){
  if(!figure)turn=-.32
  release();stamp=key
  const b=figure=bodyFor(p,unmask||view==='portrait')
  const add=async(id,pos,angles,parent)=>{
   if(!id)return
   const {carriedGun}=await import('./inspect-arms.js')
   const prop=await carriedGun(b.base(id),p.mounts?.[id])
   if(!prop||figure!==b)return
   prop.rotation.set(...angles);prop.position.set(...pos);parent.add(prop)
  }
  const gun=b.primary
  if(b.base(gun)==='bow')add(gun,[-.083,-.055,.268],[0,0,0],b.weapon)
  else if(!b.native)add(gun,[-.083,0,gun===p.gear.pm?.365:.48],[0,0,0],b.weapon)
  const spare=gun===p.gear.second?p.gear.val:p.gear.second
  if(spare&&b.base(spare)==='bow')add(spare,[-.14,.316,-.348],[1.57,.64,0],b.chest)
  else if(spare)add(spare,[-.18,.305,-.358],[.03,.074,-1.15],b.chest)
  if(p.gear.pm!==gun&&b.base(p.gear.pm)==='pm'){
   const pistol=kbpStatic(b.lower.getObjectByName('thigh-1'))
   pistol.scale.setScalar(.01)
   pistol.rotation.set(-Math.PI/2,0,0)
   pistol.position.set(-.137,-.089,-.046)
  }else if(p.gear.pm!==gun)add(p.gear.pm,[-.254,-.093,.064],[0,1.51,-1.426],b.lower)
 }
 const b=figure
 let drag=null
 canvas.onpointerdown=e=>{drag=[e.clientX,turn];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag)turn=drag[1]-(e.clientX-drag[0])*.016}
 canvas.onlostpointercapture=()=>drag=null
 canvas.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn+=e.key==='ArrowRight'?-.33:.33}}
 function paint(t){
  if(!canvas.isConnected||token!==ticket)return
  frame=requestAnimationFrame(paint)
  if(!drag&&t-last<47)return
  last=t
  const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight)
  if(!aspect)return
  const {height:h,ink}=figurePreview({creating,close,cssHeight:canvas.clientHeight,dpr:globalThis.devicePixelRatio})
  const w=Math.max(1,Math.round(h*aspect))
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const time=t*.001
  b.animate(time)
  easel()(b.root,close?1.598:.927,close?Math.max(.583,.406/aspect):Math.max(2.25,1.08/aspect),canvas,turn,close?.08:.14,close)
  if(ink){
   const g=canvas.getContext('2d'),image=g.getImageData(0,0,w,h)
   inkPortrait(image,'Merc',true)
   g.putImageData(image,0,0)
  }
 }
 paint(performance.now()+50)
}

export function turnBy(x){turn+=x}
