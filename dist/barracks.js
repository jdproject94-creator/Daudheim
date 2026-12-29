import {person} from './appearance.js'
import {dressFace,kitFor} from './wardrobe.js'
import {settle} from './bunk-pose.js'
import {bareBody} from './human-frame.js'
import * as T from './lib/three.module.min.js'

const V=(...a)=>new T.Vector3(...a)
const iron=0x465254,edge=0x879495,soot=0x27292a,bone=0xddd0ae,ochre=0xc6893d
// Sleep in the same unarmoured mesh used by the character rig. The
// mattress runs along X. The pillow supports the head independently.
function sleeper(i){
 const root=new T.Group(),body=new T.Group(),head=new T.Group(),chest=new T.Group()
 const row={name:'Bunk '+i,group:'Barracks',team:3,gender:i%2,asleep:true,sample:true,neck:false}
 const p=person(row)
 body.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,0,-1),V(-1,0,0),V(0,1,0)))
 body.position.set(.914,0,0)
 root.add(body)
 body.add(chest,head)
 root.userData.kit=kitFor(3,0,0,0)
 dressFace(head,row,root.userData.kit)
 root.name='Field Operative • asleep'
 const rest=settle(i,p,head),mesh=bareBody(p,true,rest)
 chest.add(mesh)
 return {root,breathe:rest.bind(mesh)}
}

export function barracks({root,x,z,facing,front,world,local,wall,box,rect,flat,pipe,halo,lit,shade,spill,wood,metal,plaster,lights,canvas}){
 const sleepers=[]
 const signs=canvas(512,256,g=>{
  g.fillStyle='#1c3538';g.fillRect(0,0,512,256)
  g.strokeStyle='#cf9854';g.lineWidth=3;g.strokeRect(6,6,500,116)
  g.textAlign='center';g.fillStyle='#f0deb2';g.font='bold 22px monospace'
  g.fillText('SOUTH WATCH   /   FIELD OPERATIVES',256,36)
  g.font='bold 68px serif';g.fillText('BARRACKS',256,101)
  g.fillStyle='#cbb996';g.fillRect(0,128,256,128);g.fillStyle='#302f2c'
  g.font='bold 18px monospace';g.fillText('NIGHT WATCH  /  TOR',128,151)
  g.font='bold 15px monospace'
  ;['22–02    KELLER    WEST','02–06    LENZ      EAST','06–10    FISCHER   GATE'].forEach((s,i)=>g.fillText(s,128,177+23*i))
  g.font='bold 32px monospace';g.fillStyle='#d6c6a3'
  for(let n=0;n<8;n++)g.fillText('0'+(n+1),288+64*(n%4),169+64*Math.floor(n/4))
 },false)
 const ink=new T.MeshLambertMaterial({map:signs,vertexColors:true,side:T.DoubleSide})
 const label=(x,y,z,w,h,u,v,a,b)=>rect(V(x,y,z),V(w,0,0),V(0,h,0),0xffffff,ink,u,v,a,b)
 box(0,3.16,front+.208,2.93,.705,.124,soot,wood)
 label(0,3.16,front+.274,2.86,.66,0,.5,1,.5)
 const shadow=(x,z,w,d)=>flat(x,.071,z,w,d,0x181616,shade)
 const bedspread=(x,y,z,c)=>{
  box(x,y+.032,z,.67,.064,.862,c,plaster)
  for(const u of [-.263,-.197,.26])box(x+u,y+.065,z,.029,.006,.863,bone)
  for(const s of [-1,1])box(x,y-.032,z+s*.426,.67,.153,.02,c,plaster)
 }
 bedspread(-2.58,.629,-3.64,0x536961)
 // Two pairs of bunks flank a clear central aisle. Ladder rails meet
 // the foot of each bunk, with the kit chests tucked under the slats.
 for(const s of [-1,1])for(const row of [0,1]){
  const bx=3.01*s,bz=row?2.31:-.824
  local(bx,bz,s===1?Math.PI:0,()=>{
   wall(0,0,0,2.2,2.065,1.02)
   shadow(0,0,2.8,1.61)
   for(const j of [-1,1]){
    for(const k of [-1,1])box(j*1.025,1.079,k*.468,.054,2.048,.054,iron,metal)
    for(const y of [.816,1.953,2.075])box(j*1.025,y,0,.038,.037,.94,edge,metal)
    box(1.077,.904,j*.19,.04,1.69,.042,iron,metal)
   }
   for(let k=0;k<5;k++)box(1.078,.299+k*.296,0,.037,.033,.39,edge,metal)
   for(const level of [0,1]){
    const y=.56+1.115*level
    box(0,y-.173,0,2.083,.074,.96,iron,metal)
    box(0,y-.069,0,2.008,.138,.908,0xaaa792,plaster)
    box(-.77,y+.05,0,.35,.1,.599,bone,plaster)
    if(level===((s>0?1:0)^row)){
     const p=sleeper(sleepers.length)
     p.root.position.copy(world(0,y,0));p.root.rotation.y=facing+(s>0?Math.PI:0)
     root.add(p.root);sleepers.push(p)
    }else bedspread(.417,y,0,row?0x546359:0x44515d)
    if(level)for(const k of [-1,1])box(-.293,y+.266,k*.468,1.47,.04,.036,iron,metal)
   }
   box(.17,.189,0,1.09,.248,.737,0x525944,metal)
   for(const k of [-1,1])box(.17+.39*k,.195,0,.048,.261,.756,soot)
   box(.17,.302,0,1.124,.057,.751,0x68715b,metal)
   for(const k of [-1,1])box(.17,.212,k*.385,.218,.038,.029,edge)
  })
  for(const k of [-1,1])local(bx-.66*s+k*.106,bz+.687,k*.13,()=>{
   box(0,.105,0,.145,.092,.298,soot)
   box(0,.219,-.067,.133,.22,.151,0x594637,plaster)
   for(let j=0;j<3;j++)box(0,.171+.039*j,.011,.096,.012,.009,0xb09c76)
  })
 }
 // Eight vented steel lockers with ceramic number plates.
 wall(0,0,-4.074,3.55,2.026,.718)
 shadow(0,-4,4.19,1.67)
 for(let k=0;k<8;k++){
  const u=(k-3.5)*.438
  box(u,1.046,-4.074,.434,1.958,.668,iron,metal)
  box(u,1.068,-3.721,.399,1.854,.049,k%3?0x56645b:0x556465,metal)
  for(const y of [.253,1.82])for(let j=0;j<3;j++)box(u,y-.052*j,-3.69,.248,.023,.024,soot)
  box(u+.141,1.076,-3.67,.029,.16,.06,edge,metal)
  label(u,1.544,-3.691,.165,.144,(4+k%4)/8,k<4?.25:0,.125,.25)
 }
 box(-.78,2.201,-4.086,1.09,.349,.529,0x725646,wood)
 for(const k of [-1,1])box(-.78+.4*k,2.201,-4.086,.055,.361,.543,iron)
 for(let k=0;k<3;k++)box(.728,2.08+k*.109,-4.047,.688,.103,.421,k===1?0x727660:bone,plaster)
 // Night duty roster above the existing mess table. Enamel mug, field
 // notebook and charging station with its battery indicators still on.
 local(4.358,-3.87,-Math.PI/2,()=>{
  box(0,1.688,0,1.139,.64,.083,0x705236,wood)
  label(0,1.688,.045,1.05,.546,0,0,.5,.5)
 })
 box(2.392,.881,-3.91,.342,.088,.249,iron,metal)
 for(let j=0;j<3;j++){
  box(2.283+.109*j,1.001,-3.92,.089,.179,.11,soot)
  box(2.283+.109*j,1.047,-3.863,.046,.015,.01,j===2?0xff9333:0x84ce8f,lit)
 }
 pipe(V(3.804,.838,-3.461),V(3.804,.962,-3.461),.069,bone,metal,8)
 pipe(V(3.804,.957,-3.461),V(3.804,.958,-3.461),.067,soot,metal,8,0)
 for(const y of [.875,.938])box(3.893,y,-3.461,.057,.012,.012,bone)
 box(3.916,.906,-3.461,.012,.068,.012,bone)
 local(3.403,-3.48,.18,()=>{
  box(0,.856,0,.221,.036,.165,bone)
  box(0,.875,0,.233,.006,.175,0x59402d)
 })
 flat(0,.073,.53,1.82,6.86,0x4f3b32,plaster)
 for(const k of [-1,1]){
  for(const u of [.748,.819])flat(k*u,.074,.53,.026,6.853,0xb79465)
  for(let j=0;j<4;j++)flat(0,.075,.53+k*(2.899+.094*j),1.49,.034,j===1?bone:ochre)
 }
 box(0,2.761,.53,.043,.72,.043,iron)
 box(0,2.42,.53,.316,.113,1.445,iron,metal)
 box(0,2.344,.53,.274,.046,1.389,0xffdc8e,lit)
 halo(0,2.288,.53,1.56,0xffbe76,.31)
 lights.push({...world(0,2.235,.53),color:0xffc181,power:3.45,radius:6.6})
 flat(0,.078,.53,4.08,5.4,0x743919,spill)
 return (t,cam)=>{
  const near=!cam||(cam.x-x)**2+(cam.z-z)**2<32**2
  for(const p of sleepers){
   p.root.visible=near
   if(near)p.breathe(t)
  }
 }
}
