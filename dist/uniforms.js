// A cut carries its own pattern, insignia and silhouette. The same islands
// serve the posted, seated, walking and first-person equipment variants.
import * as T from './lib/three.module.min.js'
import {workShirt,paintWorkShirt} from './work-shirt.js'
import {batch} from './body-mesh.js'
import {operativeFabric,panelUV,fieldWear} from './operative-textile.js'
import {paintTorso,operativeTorso,sheet,backpack,radioPackFit} from './operative-torso.js'
import {paintLegs,operativeLegs} from './operative-legs.js'
import {paintArms,operativeSleeves} from './operative-arms.js'
import {paintHead,operativeHead} from './operative-head.js'
import {insignia} from './allegiances.js'
import {mountRecorder} from './field-hardware.js'
import {fieldFinish} from './field-finish.js'
import {dyes} from './lineage.js'

const leather=0x312b26
// Cloth, trim, plate, shoulder cut, crest, carrier depth.
const patterns={
 rogue:[0x534b40,0xbd513d,0x383332,'short',0,.92],
 toll:[0x343738,0xf3bb38,0x262c32,null,1,1.09],
 choir:[0x57405a,0xe4be69,0x8e867d,'field',2,1.03],
 lab:[0xbbbbaa,0xdf7823,0x266375,'short',5,1.05],
 winter:[0x784637,0xdeb887,0x493d32,'fur',6,1.02],
 hounds:[0xc2cbcc,0xe3e5de,0x53534c,null,7,.96],
 watch:[0x565f51,0xbc8a4d,0x3e4139,'short',8,1],
 scout:[0x7c6040,0xc79855,0x56412d,null,4,.88],
 heavy:[0x586062,0x9b683b,0x494c4e,'short',1,1.09],
 ghost:[0x35423d,0x849484,0x303837,'field',0,.94],
 eclipse:[0x34303e,0xceab53,0x64596a,'field',2,1.1],
 bastion:[0x353937,0xcf9736,0x292a28,null,1,1.14],
 ion:[0xb4beaf,0xf58332,0x23697d,'short',5,1.04],
 reeds:[0x55654a,0x8b8c66,0x465138,'fur',4,.93],
 shirt:[0x47515b,0x394046,0x454d52,null,8,.84]
}
export const uniforms=['rogue','toll','choir','vest','tross','lab','winter','hounds','watch']
const fabrics=new Map(),tailoring=new Map(),packets=new Map(),heads=new Map()
const tone=(c,k)=>new T.Color(c).multiplyScalar(k).getHex()
export function badge(p,k,x,y,w,ink){
 const line=(a,b,c,d)=>p.line(x+a*w,y+b*w,x+c*w,y+d*w,ink)
 if(k===9){
  for(const i of [.1,.37,.64])for(let j=0;j<3;j++)line(i+j/w,.77,i+.2+j/w,.22)
 }else if(k===6){
  for(const u of [.19,.5,.81])line(u,.1,u,.9)
  line(.19,.1,.81,.62);line(.19,.62,.81,.1)
 }else if(k===8){
  line(.5,.1,.5,.9);line(.1,.5,.9,.5)
 }else for(const path of insignia[k]||[]){
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
   let inside=false
   for(let a=0,b=path.length-2;a<path.length;b=a,a+=2){
    const u=100*(i+.5)/w,v=100*(j+.5)/w
    if((path[a+1]>v)!==(path[b+1]>v)&&u<path[a]+(path[b]-path[a])*(v-path[a+1])/(path[b+1]-path[a+1]))inside=!inside
   }
   if(inside)p.pixel(x+i,y+j,ink)
  }
 }
}
// Non-Operative cuts share the same panels before dyeing. Neither the
// finished texture nor the next coat may share writable bytes with them.
let plainPanels
function paint(p,key,team){
 const [fabricColor,edgeColor,plate,cut,crest]=patterns[key]??[dyes[key],0xec7623,0x303942,'field',3]
 const k=team?.[0]??crest,cloth=team?.[1]??fabricColor,trim=team?.[2]??edgeColor
 if(k!==3&&plainPanels)p.data.set(plainPanels)
 else{
  paintLegs(p,k===3);paintTorso(p,k===3);paintHead(p,k===3);paintArms(p,k===3)
  if(k!==3)plainPanels=p.data.slice()
 }
 const {data,rect,line}=p,base=new T.Color(cloth)
 // Work directly on linear atlas bytes. Preserve glass, laces, leather,
 // receiver and radio. Dye only the fabric islands, never the entire mesh.
 for(let y=128;y<256;y++)for(let x=0;x<(k===3?256:208);x++){
  const dome=x<32&&y<151
  if(!(dome||y>=208&&x<64||x>=64&&x<128&&y>=202||x>=144&&y>=200))continue
  const i=(y*256+x)*4,r=data[i],g=data[i+1],b=data[i+2]
  if(b-r>=3&&g>r){
   // Preserve the relative value of every slate fold and avoid tinting glass.
   if(key===0&&k===3){
    data[i]=Math.round(r*.45);data[i+1]=Math.round(g*.48);data[i+2]=Math.round(b*.52)
    continue
   }
   const shade=Math.min(1.85,(.24*r+.68*g+.08*b)/26)
   data[i]=Math.min(255,255*base.r*shade)
   data[i+1]=Math.min(255,255*base.g*shade)
   data[i+2]=Math.min(255,255*base.b*shade)
  }else if(r>b*2&&r>80)p.pixel(x,y,trim)
 }
 if(key==='shirt')return paintWorkShirt(p,cloth,k,tone)
 if(k===3)return fieldWear(data)
 const edge=tone(plate,1.68),shade=tone(plate,.45)
 rect(64,170,32,32,shade);rect(65,171,30,29,plate)
 rect(66,171,28,1,edge);rect(66,199,28,1,shade)
 for(let i=0;i<4;i++)rect(67,175+i*6,26,2,shade)
 rect(69,173,22,23,0x171b1e)
 badge(p,k,70,174,20,trim)
 if(k===4){
  rect(145,228,31,9,shade);rect(145,230,31,3,trim)
  rect(151,206,17,17,plate);badge(p,k,152,207,15,trim)
 }else{
  // Carry the uniform dye through the carrier without flattening painted webbing.
  for(let y=128;y<170;y++)for(let x=62;x<106;x++){
   const n=4*(256*y+x),v=(data[n]+data[n+1]+data[n+2])/3
   const wash=Math.min(1.38,v*.052)
   for(const [j,c] of [base.r,base.g,base.b].entries())data[n+j]=Math.min(255,.45*data[n+j]+.55*255*c*wash)
  }
  // Sew the front of each carrier around the badge recess. Stay inside
  // the visible breast UVs, away from the backpack and recorder islands.
  const dark=tone(cloth,.23),lit=tone(cloth,1.43),rim=tone(trim,.66)
  for(const s of [-1,1]){
   const x=84+12*s
   if(k===1||k===6){
    for(let j=0;j<5;j++){
     const y=132+5*j
     line(x-6,y,x+6,y,dark)
     line(x-5,y+1,x+5,y+1,k===6?rim:lit)
     for(const t of [-3,3])p.pixel(x+t,y+2,trim)
    }
   }else if(k===5||k===9){
    rect(x-3,129,7,25,dark);rect(x-2,129,5,24,lit)
    for(const y of [136,145,148])rect(x-2,y,5,2,k===5?trim:dark)
   }else if(k===2||k===7||k===8||k===0&&s<0){
    const edge=k===0?16:k===7?12:8
    for(let i=-3;i<=3;i++){
     const c=Math.abs(i)===3?dark:Math.abs(i)===2?rim:k===7?trim:cloth
     line(x+i,130,x+i+s*5,143,c)
     line(x+i+s*5,143,x+i+s*(5-edge),164,c)
    }
    for(let j=0;j<5;j++)p.pixel(x+s*5,141+j,trim)
   }
  }
 }
 rect(1,142,9,2,trim)
 rect(3,172,18,10,tone(trim,.29));rect(4,173,16,6,trim);line(5,173,13,173,0xffecca)
 if(k===2||k===7){
  // Enamel faceplate, with the lower half of the crest on the respirator.
  rect(32,128,22,24,plate);badge(p,k,34,132,18,trim)
 }
 for(let x=64;x<128;x++){
  const hem=223+Math.floor(2*Math.sin(x*.47))
  if(cut==='fur'){
   const y0=205+(x*7%10)
   line(x,y0,x-2,hem+3,tone(x%5?cloth:trim,.51+.28*Math.sin(x*7)))
   line(x,hem,x,229,null)
  }else if(x%9<6)line(x,hem,x,hem+2,trim)
 }
 if(k===5)for(const y of [212,240])rect(177,y,30,6,plate)

}
export function dyed(key,k,dye,trim){
 const id=key+'/'+k
 if(!fabrics.has(id))fabrics.set(id,operativeFabric(p=>paint(p,key,[k,dye,trim])))
 return fabrics.get(id)
}
export function fabric(key='vest'){
 if(typeof key==='number'&&(key===1||!dyes[key]))key='vest'
 if(!fabrics.has(key)){
  const m=key==='vest'||typeof key==='number'?operativeFabric(null,p=>fieldFinish(p,key==='vest'?1:key)):operativeFabric(p=>paint(p,key))
  m.name='Uniform / '+key
  fabrics.set(key,m)
 }
 return fabrics.get(key)
}
export function pattern(key){
 const p=patterns[key]
 return {bulk:p?.[5]??1,mantle:p?p[3]:'field',badgeType:key==='vest'?'field':key==='shirt'||key==='hounds'?'flat':p&&key!=='lab'?'patch':'camera'}
}
export function uniformChest(key='vest',separate=false,ribs=1){
 const id=key+'/'+separate+'/'+ribs
 if(!tailoring.has(id)){
  const kit=batch(fabric(key),8),joint=kit.part(kit.root,'torso')
  const options=pattern(key)
  if(separate&&key==='vest')options.badgeType='flat'
  options.packType=null;options.ribs=ribs
  if(key==='shirt')workShirt(kit,joint)
  else operativeTorso(kit,joint,options)
  kit.finish(panelUV)
  if(key==='shirt'){
   // The unarmoured cut has no rigid plates or belt hardware. Let the
   // cloth solver deform the full shirt, including the painted seams.
   const shirt=joint.children[0].geometry
   shirt.userData.loft=[0,shirt.attributes.position.count]
  }
  if(separate&&key==='vest')mountRecorder(joint,0,.377,.194)
  tailoring.set(id,joint)
 }
 return tailoring.get(id).clone()
}
export function respiratorFabric(dye=1){
 const id='respirator/'+dye
 if(!fabrics.has(id)){
  const m=operativeFabric(p=>{
   paintHead(p,false)
   const base=new T.Color(dyes[dye]??dyes[1])
   for(let y=128;y<151;y++)for(let x=0;x<32;x++){
    const i=4*(y*256+x),v=Math.min(1.45,.18+(p.data[i+2]+p.data[i+1])/62)
    p.pixel(x,y,base.clone().multiplyScalar(v).getHex())
   }
   for(let y=152;y<=167;y++)for(let x=0;x<32;x++){
    const crease=Math.sin(.71*y+.27*x)+.45*Math.cos(.82*x-.3*y)
    p.pixel(x,y,crease<-.7?0x1b202c:crease>.76?0x2e3749:0x242c3c)
   }
   p.rect(0,149,32,1,0x424b58)
   p.rect(0,150,32,2,0x191f29)
   p.rect(0,152,32,2,0x131924)
   p.rect(0,160,32,1,0x1a202c)
   // Keep the issued aqua glass and paint a narrow sky catch above it.
   p.line(6,173,13,173,0xc8f3f5)
   p.line(12,174,10,176,0x99e8ec)
   p.line(17,174,18,174,0x9fe6ea)
   p.rect(1,141,10,5,0x1c222b);p.rect(2,142,8,2,0x51534b)
   p.rect(26,143,2,2,0x4a4e51)
  })
  m.name='Field respirator / '+dye
  fabrics.set(id,m)
 }
 return fabrics.get(id)
}
export function serviceHelmet(key='vest',optics=true){
 const id=key+'/'+optics
 if(!heads.has(id)){
  const kit=batch(optics==='respirator'?respiratorFabric():fabric(key),8),joint=kit.part(kit.root,'mask')
  operativeHead(kit,joint,optics)
  kit.finish(panelUV)
  const mesh=joint.children[0]
  mesh.userData.nvg=!!optics
  heads.set(id,mesh)
 }
 return heads.get(id).clone()
}
export function fieldPack(id,issued=false){
 if(!id)return
 const patrol=issued&&id==='pack',key=patrol?'field-radio':id
 if(!packets.has(key)){
  const kit=batch(fabric(),8),joint=kit.part(kit.root,'Backpack')
  if(id==='pack'){
   const radio=sheet('Patrol pack')
   backpack(radio,false);radio.sew(kit,joint,patrol?radioPackFit:null)
  }else{
   const [w,h,d,c]={
    saga:[.184,.45,.113,0xb08c62],cache:[.187,.49,.121,0x969c75],
    sling:[.131,.32,.087,0x9f6d50],reliquary:[.176,.49,.123,0x897692],
    bracken:[.218,.491,.096,0x61704c],loden:[.224,.508,.079,0x756356]
   }[id]
   const cloak=id==='bracken'||id==='loden'
   const rows=[[0,.67,.65],[.08,.94,.91],[.32,1,.98],[.52,.99,1],[.8,.95,.97],[.92,cloak?.71:.86,.87],[1,.59,.59]]
   kit.drape(joint,0xffffff,rows.map(([t,r,q])=>[.535-h*(1-t),r*w*.9,q*d*.82,0,-.187-d*.7,.01]),.83,8,null,null,
    {uv:(j,i)=>[48+(i-4)*16,93-15*j]})
   if(id==='saga'||id==='cache')kit.drape(joint,leather,[[-.164,.04,.04],[.164,.04,.04]],1,8,
    new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2),new T.Vector3(0,.516,-.253))
   joint.rotation.z=id==='sling'?.24:0
   joint.position.x=id==='sling'?.083:0
   joint.userData.tone=c
  }
  kit.finish(panelUV)
  const mesh=joint.children[0]
  if(patrol){
   const a=mesh.geometry.attributes.uv
   for(let i=0;i<a.count;i++){
    const x=a.getX(i)*256-.5,y=a.getY(i)*256-.5
    if(x>=106&&x<=131&&y<=169)a.setXY(i,(145.5+y-128)/256,(176.5+(x-106)*22/25)/256)
    if(x>=134&&y>=176)a.setXY(i,(190.5+Math.floor((y-176)*.8))/256,(176.5+x-134)/256)
   }
  }
  if(id!=='pack'){
   const a=mesh.geometry.attributes.uv
   for(let i=0;i<a.count;i++)a.setXY(i,Math.max(.008,Math.min(.99,a.getX(i)*256/96)),Math.max(.008,Math.min(.99,a.getY(i)*256/96)))
  }
  mesh.name='Backpack / '+id
  if(joint.userData.tone){
   mesh.material=mesh.material.clone()
   mesh.material.onBeforeCompile=fabric().onBeforeCompile
   mesh.material.color.setHex(joint.userData.tone).multiplyScalar(4.2)
  }
  packets.set(key,joint)
 }
 return packets.get(key).clone()
}
let clothes
export function seatedParts(){
 if(!clothes){
  const kit=batch(fabric(),8),hips=kit.part(kit.root,'trousers')
  operativeLegs(kit,hips,{split:true})
  for(const s of [-1,1])operativeSleeves(kit,kit.part(kit.root,'arm'+s),kit.part(kit.root,'fore'+s),s)
  clothes=kit.finish(panelUV)
 }
 return clothes.clone()
}

// Posted vendors hold a slate or an axe instead of the patrol rifle.
export function dressStation(top,head,key){
 const coat=uniformChest(key,true)
 coat.position.y=.916
 coat.scale.set(1.1,1,1.07)
 top.add(coat)
 head.add(serviceHelmet(key,key==='vest'))
}
const down=new T.Vector3(0,-1,0)
export function workSleeve(top,key,s,elbow,wrist){
 if(!clothes)seatedParts()
 const shoulder=new T.Vector3(s*.245,1.37,0)
 for(const [part,a,b,len] of [['arm',shoulder,elbow,.326],['fore',elbow,wrist,.286]]){
  const piece=clothes.getObjectByName(part+s).clone()
  const dir=b.clone().sub(a)
  piece.scale.y=dir.length()/len
  piece.position.copy(a)
  piece.quaternion.setFromUnitVectors(down,dir.normalize())
  piece.children[0].material=fabric(key)
  top.add(piece)
 }
}
