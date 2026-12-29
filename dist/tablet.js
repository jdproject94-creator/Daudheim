import * as T from './lib/three.module.min.js'
import {playerRig} from './player-rig.js'
import {equipmentHand} from './field-arms.js'
import {ease} from './sector.js'
const {sin,cos,max}=Math
// Recessed maker's plate on the actual lower bezel. Use a compact mask so
// the imprint survives the field renderer's 360-line projection.
function nameplate(shell){
 const plate=document.createElement('canvas')
 plate.width=384;plate.height=38
 const c=plate.getContext('2d')
 c.fillStyle='#1b211f';c.fillRect(0,0,384,38)
 c.fillStyle='#b6b393';c.fillRect(7,5,96,28)
 c.font='bold 26px monospace'
 c.fillStyle='#191d1c';c.fillText('MIMIR',16,29)
 c.fillStyle='#d8d5ba';c.fillText('MUNINN FT-12',123,29)
 c.fillStyle='#bc8146'
 for(let i=0;i<3;i++)c.fillRect(337+i*13,9,7,20)
 const map=new T.CanvasTexture(plate)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const badge=new T.Mesh(new T.PlaneGeometry(9.7,.96),new T.MeshBasicMaterial({map}))
 badge.name='Mimir · Muninn FT-12'
 badge.position.set(-6.4,-8.26,1.19)
 shell.add(badge)
}
// The viewer plays the training broadcast. In the field the same case
// carries the interactive terminal, with a separate paused grip.
export function fieldTablet(unit,mats,{kit,group}){
 const root=group(unit,'Muninn FT-12'),shell=group(root,'Terminal housing'),k=kit(shell,mats)
 root.visible=false
 const arms=playerRig(mats,root,unit.isScene?unit:mats),palms=[]
 const rubber=0x121717,olive=0x44483d,steel=0x575c5b
 k.box(0,0,-.23,30.9,18.6,2.35,rubber,.73,1)
 k.box(0,0,.63,29.85,17.91,1.05,olive,.42)
 k.box(0,0,.94,26.54,15.28,.59,rubber,.22,1)
 for(const s of [-1,1]){
  for(const v of [-1,1]){
   k.box(14.22*s,7.92*v,.02,3.07,3.33,2.7,rubber,.45,1)
   k.rod(14.28*s,7.88*v,1.31,.39,.18,steel)
   k.rod(14.28*s,7.88*v,1.398,.197,.04,0x141815,1,6)
  }
  for(let i=0;i<14;i++)k.box(15.15*s,-5.59+i*.87,0,.95,.41,2.31,0x242525,.12,1)
  k.box(14.1*s,4.44,1.13,.37,2.74,.22,rubber,.09,1)
  for(let i=0;i<7;i++)k.box(14.1*s,3.46+i*.32,1.23,.29,.11,.14,0xe27736,.032)
  const palm=group(root,s<0?'Left terminal grip':'Right terminal grip')
  equipmentHand(palm,mats,[
   [s*18,-7.13,1.09,2.62,2.72],[s*18,-6.12,.12,3.02,2.8],
   [s*17.45,-4.31,.04,3.51,2.36],[s*17.18,-2.34,-.39,3.8,2.04],
   [s*17.05,-1.23,-1.18,3.73,1.42],[s*16.37,-.96,-1.74,3.35,1.01]
  ],[0,s,0],digit=>{
   for(let i=0;i<4;i++){
    let y=1.8-i*1.8
    digit([[17,y-.26,.45],[16.73,y,-.76],[15.95,y,-2],[14.5,y,-2.52],[13.2,y,-2.48],[12.65,y,-2.4],[12.4,y,-2.32]].map(([x,y,z])=>[x*s,y,z]),.92)
   }
   digit.thumb([[17.4,-3.2,1.17],[16.38,-2.39,1.88],[15.2,-1.27,2.33],[14.01,-.1,2.42],[13.63,1.17,2.26],[13.64,1.96,2.21],[13.65,2.31,2.28]].map(([x,y,z])=>[x*s,y,z]),1.14,[s,0,0])
  },false)
  palms.push({palm,s,limb:s<0?arms.left:arms.right,
   axis:new T.Vector3(s*7,-17,19).normalize(),socket:new T.Vector3(s*18,-6.12,.12)})
 }
 for(let i=0;i<17;i++)k.box((i-8)*.38,8.25,1.169,.22,.61,.07,rubber,.03,1)
 k.rod(-11.83,8.26,1.17,.182,.12,0xff8936,3)
 k.rod(-11.08,8.26,1.17,.136,.12,0x88efbf,3)
 k.box(9.8,-8.25,1.18,4.6,.82,.17,rubber,.12,1)
 for(let i=0;i<3;i++)k.box(8.32+i*1.48,-8.25,1.32,1.31,.67,.25,i===2?0xb26636:steel,.11,1)
 for(const s of [-1,1])k.box(s*10,9.28,.1,2.7,.36,1.24,rubber,.12)
 k.finish()
 nameplate(shell)
 const forward=new T.Vector3(0,0,1),shoulder=new T.Vector3(),guide=new T.Vector3()
 function hold(inset=0,raising=false){
  if(raising)root.updateWorldMatrix(true,false)
  for(const {palm,s,limb,axis,socket} of palms){
   palm.position.x=-s*inset
   limb.mount(root)
   limb.cuff.position.copy(socket).add(palm.position)
   if(raising){
    // Fix shoulder and elbow guides in eye space while the wrists travel
    // with the grip. The cuffs and leather flex independently of the case.
    root.worldToLocal(shoulder.set(s*19,-18,6))
    root.worldToLocal(guide.set(s*24,-24,-4))
    limb.solve(guide,shoulder,0,axis)
   }else{
    limb.cuff.quaternion.setFromUnitVectors(forward,axis)
    limb.solve.follow()
   }
   limb.bind(palm,!raising)
  }
 }
 if(unit.isScene)return reader(unit,root,shell,hold)
 const can=document.createElement('canvas');can.width=1024;can.height=576
 const c=can.getContext('2d'),texture=new T.CanvasTexture(can)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
 const face=new T.Mesh(new T.PlaneGeometry(25.6,14.4),new T.MeshBasicMaterial({map:texture,toneMapped:false}))
 face.position.z=1.261;root.add(face)
 const amber='#ffae56',white='#f7f6e5',mint='#aff1de',mono='IM,monospace'
 let last=-1
 // The full 1024-wide terminal is projected into a roughly 470 px window
 // by the low-resolution game. Keep lines short, heavy and high contrast.
 function notice(t){
  const frame=Math.min(15,Math.floor(max(0,t-6.36)*19))
  if(frame===last)return
  last=frame
  function text(m,x,y,size,color,width=960,face='800 '+size+'px BC,Impact,sans-serif'){
   c.font=face;c.fillStyle=color;c.fillText(m,x,y,width)
  }
  function type(m,x,y,size,color,width){
   text(m,x,y,size,color,width,'500 '+size+'px '+mono)
  }
  function line(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  const bg=c.createLinearGradient(0,0,900,590)
  bg.addColorStop(0,'#243c3d');bg.addColorStop(1,'#091419')
  line(0,0,1024,576,bg)
  for(let i=0;i<1024;i+=32){line(i,0,1,576,'#92dbba0b');line(0,i,1024,1,'#92dbba0b')}
  line(0,0,1024,5,amber)
  text('FIELD OPERATIVE',38,67,52,white,508)
  type('THE TOR',790,63,34,mint,195)
  line(32,92,960,58,amber)
  text('MIMIR    /    MUNINN FT-12',51,135,43,'#141918',852)
  for(let i=0;i<3;i++)line(928+i*17,124-i*8,9,10+i*8,'#141918')
  for(const [i,key,hint] of [
   [0,'M','Map, journal and contracts'],
   [1,'F','Talk, trade or search'],
   [2,'Y','Scan for artifacts']
  ]){
   const y=224+i*105
   line(43,y-51,72,72,'#111d21')
   text(key,59,y,49,amber,46)
   text(hint,149,y,50,white,810)
  }
  line(32,488,960,2,'#80b2a4')
  text('Find work at camps and trading posts.',35,552,51,white,956)
  for(let i=0;i<576;i+=4)line(0,i,1024,1,'#0000001f')
  if(frame<15){
   const scan=Math.round(576*frame/15)
   line(0,scan,1024,576-scan,'#081314de')
   line(0,scan,1024,3,mint)
  }
  texture.needsUpdate=true
 }
 function pose(t,ratio=16/9){
  const up=ease(6,7.15,t),down=ease(13.95,15,t),carry=1-up+down
  const seat=ease(6.75,7.11,t)*(1-ease(7.11,7.51,t))
  const s=Math.min(1,ratio/.96),distance=max(21.6,25*s/ratio)
  root.scale.setScalar(s)
  root.position.set(s*(.106*sin(t*1.49)+4.3*(1-up)-2.8*down),-.27+.084*cos(t*2.04)+.38*seat-carry*35,-distance+.09*sin(t*1.93)-3.2*carry)
  root.rotation.set(-.064+.008*sin(t*1.68)-.68*carry+.054*seat,.014*cos(t)-.28*(1-up)+.22*down,.008*sin(1.82*t)-.27*(1-up)+.31*down,'YXZ')
  hold()
  notice(t)
 }
 return {root,pose}
}

// Centimetres at the glass. Rotate the chassis on end for a phone and
// move both grips to the short edges. Never stretch the hands themselves.
export function tabletFit(w,h){
 const tall=h>w,side=tall?14.4:25.6,long=tall?25.6:14.4
 const ratio=T.MathUtils.clamp(w/h,tall?.50:1.12,tall?.92:1.85)
 const width=Math.round(Math.min(w*(tall?.81:.718),h*ratio*(tall?.79:.724)))
 const height=Math.round(width/ratio),scale=width/side
 return {width,height,tall,scale,stretch:height/(scale*long)}
}

function reader(scene,root,shell,hold){
 const camera=new T.PerspectiveCamera(46,1,.5,160)
 const key=new T.DirectionalLight(0xffe6be,2.25)
 key.position.set(-4,7,5)
 scene.add(key,new T.HemisphereLight(0xcadddf,0x879591,1.85))
 const glow=new T.PointLight(0xa0ffe4,66,24)
 glow.position.set(0,0,8);root.add(glow)
 const offset=new T.Vector3()
 // A second view of the frozen equipment lets it lower without advancing a
 // reload, a treatment or the simulation. Never move the gameplay camera.
 const lower=new T.PerspectiveCamera()
 let fit,host,draw,held,elapsed,last,frame,focal
 const stowMs=185,liftMs=530
 function layout(){
  fit=tabletFit(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  focal=innerHeight*camera.projectionMatrix.elements[5]/2
  shell.rotation.z=fit.tall?Math.PI/2:0
  shell.scale.set(fit.tall?fit.stretch:1,fit.tall?1:fit.stretch,1)
  host.style.setProperty('--glass-w',fit.width+'px')
  host.style.setProperty('--glass-h',fit.height+'px')
 }
 function stow(u){
  const down=ease(0,1,u)
  lower.position.set(-.07*down,.40*down,.018*down)
  lower.rotation.set(.62*down,-.10*down,.21*down,'YXZ')
  draw(held.parent,lower)
 }
 function pose(u){
  const {scale}=fit
  // The elbows bring the lower edge up first, then the wrists roll the
  // glass level. Brake before the stop, with a small damped follow-through.
  const carry=1-ease(-.08,.81,u),turn=1-ease(.03,.88,u)
  const brake=ease(.44,.77,u)*(1-ease(.77,1,u))
  const arc=sin(Math.PI*u)**2
  const x=-4.7*carry-1.34*arc+.11*brake
  const y=-(fit.tall?36:27)*carry+.39*brake
  const z=-5.5*carry-3.1*arc+.22*brake
  const pitch=-.78*turn+.041*brake,yaw=.28*turn-.036*arc,roll=.28*turn-.055*arc-.014*brake
  root.rotation.set(pitch,yaw,roll,'YXZ')
  root.position.set(x,y,z-focal/scale).sub(offset.set(0,0,1.261).applyQuaternion(root.quaternion))
  hold(fit.tall?5.89:0,true)
  // Transform the accessible controls with the very same projection as
  // the glass. At rest remove the transform for exact map picking.
  host.style.setProperty('--glass-pose',u===1?'none':
   `perspective(${focal}px) translate3d(${x*scale}px,${-y*scale}px,${z*scale}px) rotateY(${yaw}rad) rotateX(${-pitch}rad) rotateZ(${-roll}rad)`)
  host.classList.toggle('raising',u<1)
  draw(scene,camera)
 }
 function tick(now){
  // Discard time lost to the first chart bake, tab suspension or a slow
  // graphics submission instead of snapping straight to the raised pose.
  elapsed+=Math.max(0,Math.min(40,now-last));last=now
  if(elapsed<0)stow(1+elapsed/stowMs)
  else pose(Math.min(1,elapsed/liftMs))
  if(elapsed<liftMs)frame=requestAnimationFrame(tick)
 }
 function open(overlay,render,eye){
  host=overlay;draw=render;root.visible=true
  host.classList.add('handheld')
  layout()
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){pose(1);return}
  held=eye
  elapsed=held?-stowMs:0
  if(held){
   lower.projectionMatrix.copy(held.projectionMatrix)
   lower.projectionMatrixInverse.copy(held.projectionMatrixInverse)
   lower.near=held.near;lower.far=held.far
   lower.userData=held.userData
   host.classList.add('raising')
   host.style.setProperty('--glass-pose','translateY(150vh)')
   stow(0)
  }else pose(0)
  frame=requestAnimationFrame(now=>{last=now;frame=requestAnimationFrame(tick)})
 }
 function resize(){
  cancelAnimationFrame(frame)
  layout();pose(1)
 }
 function close(){
  cancelAnimationFrame(frame)
  host.classList.remove('handheld','raising')
  for(const key of ['--glass-w','--glass-h','--glass-pose'])host.style.removeProperty(key)
  host=draw=held=null;root.visible=false
 }
 return {root,open,resize,close,get active(){return !!host}}
}
