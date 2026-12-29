import * as T from './lib/three.module.min.js'
import {playerRig} from './player-rig.js'
import {equipmentHand} from './field-arms.js'
import {ease} from './sector.js'
const {sin,cos,max}=Math
// A live display on the same first-person rig as the firearms.
export function fieldTablet(unit,mats,{kit,group}){
 const root=group(unit,'Field terminal'),k=kit(root,mats)
 root.visible=false
 const arms=playerRig(mats,root),palms=[]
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
  palms.push({palm,limb:s<0?arms.left:arms.right,
   axis:new T.Vector3(s*7,-17,19).normalize(),socket:new T.Vector3(s*18,-6.12,.12)})
 }
 for(let i=0;i<17;i++)k.box((i-8)*.38,8.25,1.169,.22,.61,.07,rubber,.03,1)
 k.rod(-11.83,8.26,1.17,.182,.12,0xff8936,3)
 k.rod(-11.08,8.26,1.17,.136,.12,0x88efbf,3)
 k.finish()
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
  text('DAUDHEIM    /    FIELD PDA',51,135,43,'#141918',852)
  for(let i=0;i<3;i++)line(928+i*17,124-i*8,9,10+i*8,'#141918')
  for(const [i,key,hint] of [
   [0,'M','Open your map and journal'],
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
 const forward=new T.Vector3(0,0,1)
 function pose(t,ratio=16/9){
  const up=ease(6,7.15,t),down=ease(13.95,15,t),carry=1-up+down
  const seat=ease(6.75,7.11,t)*(1-ease(7.11,7.51,t))
  const s=Math.min(1,ratio/.96),distance=max(21.6,25*s/ratio)
  root.scale.setScalar(s)
  root.position.set(s*(.106*sin(t*1.49)+4.3*(1-up)-2.8*down),-.27+.084*cos(t*2.04)+.38*seat-carry*35,-distance+.09*sin(t*1.93)-3.2*carry)
  root.rotation.set(-.064+.008*sin(t*1.68)-.68*carry+.054*seat,.014*cos(t)-.28*(1-up)+.22*down,.008*sin(1.82*t)-.27*(1-up)+.31*down,'YXZ')
  for(const {palm,limb,axis,socket} of palms){
   limb.mount(root)
   limb.cuff.position.copy(socket)
   limb.cuff.quaternion.setFromUnitVectors(forward,axis)
   limb.solve.follow()
   limb.bind(palm,true)
  }
  notice(t)
 }
 return {root,pose}
}
