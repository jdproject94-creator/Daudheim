import {brush,blockMap} from './pigment.js'
import * as T from './lib/three.module.min.js'
import {group,kit} from './weapon.js'

// The cot and the case share an axis. The hinges are against the bed.
export function footlocker(root,land,bed,tex,room){
 const chest=group(root,'Draugr lodging • personal footlocker')
 chest.position.set(bed.position.x,.068,bed.position.z-1.48)
 chest.rotation.y=Math.PI;chest.scale.setScalar(.01)
 const loc=land.locker={x:room.doorX-chest.position.z,z:room.z+chest.position.x}
 land.walls.push({...loc,w:.55,d:1.09,h:.53,y:0})
 land.shadow(loc.x,loc.z,1.06,1.72).position.y=.064
 let seed=1068741
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const patina=tex(384,384,(g,w,h)=>{
  g.fillStyle='#e6e2d9';g.fillRect(0,0,w,h)
  for(let j=0;j<8300;j++){
   const x=rand()*w,y=rand()*h
   g.fillStyle=j%4?'#1f1d1c28':'#fff3d981'
   g.fillRect(x,y,.5+rand()*2,.5+rand()*2)
   if(j%51)continue
   g.beginPath();g.moveTo(x,y);g.lineTo(x+rand()*80,y+(rand()-.5)*22);g.strokeStyle='#3425174c';g.lineWidth=.6;g.stroke()
  }
 })
 patina.wrapS=patina.wrapT=T.RepeatWrapping
 blockMap(patina,64,64,206,1.47)
 const mats=[brush(new T.MeshPhongMaterial({map:patina,vertexColors:true,specular:0x443c33,shininess:29}),'hide')]
 mats.push(mats[0])
 const k=kit(chest,mats),dark=0x222624,steel=0x555550,edge=0x928a75,green=0x606545,brass=0xc49c62
 const b=(...v)=>k.box(...v)
 b(0,19,0,107,36,53,green,1.45)
 b(0,3.1,0,108,3.4,54,dark,.74)
 b(0,36,0,108,3,54,dark,.58)
 b(0,40.1,0,108,5.7,54,0x71724c,1.05)
 for(const x of [-1,1]){
  for(const z of [-1,1]){
   b(x*51.3,20,z*24.95,5.8,37,4.93,steel,.46)
   for(const h of [5,40]){
    b(x*49,h,z*24.3,11,7.75,6.38,steel,1)
    b(x*50,h,z*22.7,8.98,7.78,9.83,steel,.54)
    for(const dx of [47,51])k.rod(x*dx,h,z*27.72,.54,.48,edge)
   }
  }
  for(const a of [13,32])b(x*a,19.5,26.74,3.1,23,.9,0x555b3a,.42)
  for(const a of [13,23,33])b(x*a,43.3,0,5.66,1.23,39,0x666d47,.47)
  b(x*39.1,43.5,0,4.19,1.63,53.7,steel,.39)
  b(x*39.1,21.4,26.98,4.24,41,1.57,steel,.32)
  for(let j=0;j<5;j++)k.rod(x*39.1,7+6*j,27.84,.44,.29,edge)
  b(x*39,33.6,28.09,7.6,11.65,1.45,dark,.49)
  b(x*39,34,29.07,4.55,8,1.33,edge,.34)
  k.pin([x*39-3,34,30],[x*39+3,34,30],.76,brass)
  b(x*39,30.2,30,3.3,4,.9,steel,.18)
  b(x*54,23,0,1.14,11,22,dark,.5)
  k.hose([[x*54,25,-8],[x*57,20,-8],[x*57,20,8],[x*54,25,8]],[1.2,1.1,1.1,1.2],edge)
  b(x*10.1,23,27.75,5.3,7,1.9,steel,.49)
  k.rod(x*10.1,24.5,28.8,.92,1.01,brass)
 }
 k.hose([[-10,23,28],[-10,17,32],[-8,16,32],[8,16,32],[10,17,32],[10,23,28]],[1,1.12,1.2,1.2,1.12,1],dark)
 k.pin([-7.5,16,32],[7.5,16,32],1.48,0x704c34)
 b(0,35.9,27.73,7.45,9.2,1.89,steel,.49)
 b(0,35.9,29,3.4,4.8,.84,dark,.33)
 b(0,43.1,0,17,.66,33,0x505435,.28)
 k.finish()
 const ink=tex(512,192,(g,w,h)=>{
  g.fillStyle='#d3c798';g.fillRect(6,12,98,85);g.fillStyle='#353629'
  g.beginPath();g.moveTo(17,84);g.lineTo(51,25);g.lineTo(70,56);g.lineTo(60,71);g.lineTo(51,56);g.lineTo(35,84);g.fill()
  g.fillRect(52,73,39,11)
  g.fillStyle='#dfd8b4';g.font='bold 100px monospace';g.fillText('FIELD KIT',125,93,366)
  g.fillRect(7,116,486,5)
  g.font='bold 36px monospace';g.fillText('07   /   THE TOR  42',14,167)
  for(let j=0;j<2400;j++)g.clearRect(rand()*512,rand()*192,rand()*5,rand()*2)
 })
 const label=new T.Mesh(new T.PlaneGeometry(34,12.7),new T.MeshLambertMaterial({map:ink,transparent:true,opacity:.88,depthWrite:false}))
 label.position.set(0,44.08,0);label.rotation.x=-Math.PI/2;chest.add(label)
 const label2=label.clone();label2.rotation.x=0;label2.scale.setScalar(.49);label2.position.set(-24,20,27.44);chest.add(label2)
}
