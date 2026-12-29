import * as T from './lib/three.module.min.js'
import {guest} from './raben-guests.js'
import {campLight} from './hearth.js'
import {butchery} from './butchery.js'
import {rng} from './sector.js'
import {messRoom} from './feast-fittings.js'

const {PI,cos,sin,hypot}=Math,H=PI/2
const V=(...p)=>new T.Vector3(...p)
const iron=0x353a39,oak=0x60432f,pine=0x90603b,soot=0x231d19,bone=0xdfca95,clay=0x84402c
const names=['Gesa Dorn','Reiner Vogt','Henning Mertens','Ute Hausmann','Otto Haas','Klara Kern']
const sides=[-1,1],seatY=.522,top=.806
// In the Tor the facade faces east. Local x runs north along the street.
export function dinner(root,position,facing){
 const diners=[]
 for(const side of sides){
  for(const [s,z] of [[1,1.68],[-1,2.64],[1,3.72]]){
   const point=position(side*(4.31+.958*s),seatY,z)
   const i=diners.length
   const diner=guest([2,4,6,9,4,6][i],point.x,point.y,point.z,facing-side*s*H,null,names[i])
   root.add(diner.root)
   diners.push(diner)
  }
 }
 return (t,camera)=>{
  for(const {root,pose} of diners){
   root.visible=!camera||hypot(root.position.x-camera.x,root.position.z-camera.z)<19
   if(root.visible)pose(t)
  }
 }
}

export function feastHall(k,review){
 const {root,local,world,wall,cameraPanel,cameraBounds,box,beam,pipe,rect,surface,flat,plaque,wood,metal,shade,spill,lit,brick,plaster,ink,uv,print,lights,h,facing}=k
 const r=rng(23099)
 k.isolate(()=>messRoom(k))
 const shadow=(x,z,w,d,y=.07)=>flat(x,y,z,w,d,0x150f0c,shade)
 const solid=(x,y,z,w,H,d,color,mat)=>{
  box(x,y+H/2,z,w,H,d,color,mat)
  wall(x,y,z,w,H,d)
 }
 function vessel(x,y,z,rows,m,facets=6){
  for(let i=1;i<rows.length;i++){
   const [a,w]=rows[i-1],[b,v,c]=rows[i]
   pipe(V(x,y+a,z),V(x,y+b,z),w,c,m,8,v,facets)
  }
 }
 function stew(x,y,z,radius){
  const corner=i=>V(x+radius*cos(i*PI/4),y,z+radius*sin(i*PI/4))
  for(let i=0;i<8;i++){
   const v=[V(x,y,z),corner(i+1),corner(i)]
   // The village surface writer assigns rectangular UVs. A quadrant
   // from the stew print on each facet keeps the soup out of the rim.
   const [u,t,w,h]=uv.stew
   surface(v,0xffffff,ink,u+.34*r()*w,t+.34*r()*h,w*.65,h*.65)
  }
 }
 function bowl(x,z){
  shadow(x,z,.37,.37,top+.004)
  vessel(x,top+.001,z,[[0,.083],[.066,.126,0x765643],[.079,.13,bone],[.072,.119,clay]],metal,8)
  stew(x,top+.071,z,.119)
 }
 function mug(x,y,z){
  vessel(x,y,z,[[0,.052],[.112,.058,0x58716c],[.121,.06,bone],[.122,0,0x332319]],metal)
 }
 function lamp(x,y,z){
  cameraBounds(x,y+.116,z,.328,.428,.328)
  vessel(x,y,z,[[0,.065],[.12,.083,0x343933],[.19,.164,0x36504a],[.33,.058,iron],[h-y,.019,iron]],metal)
  pipe(V(x,y-.083,z),V(x,y+.05,z),.071,0xffdc9b,lit,6)
  pipe(V(x,y-.084,z),V(x,y-.098,z),.071,0xffe9bf,lit,6,0)
  lights.push({...world(x,y-.13,z),color:0xffc081,power:3.68,radius:6.5,private:true})
  flat(x,.072,z,4.23,4.11,0x87481f,spill)
 }
 function trestle(x,z,length,width,y,seat=false){
  const n=seat?2:5
  wall(x,0,z,width,y,length)
  shadow(x,z,width+.64,length+.61)
  for(let i=0;i<n;i++)box(x+width*((i+.5)/n-.5),y-.041,z,width/n-.006,.082,length+(i%2?.032:0),
   [0x784930,0x583d31,0x845836,0x744426,0x71503b][i],wood)
  for(const sign of sides){
   const end=z+sign*(length/2-.23)
   box(x,y-.125,end,width,.094,.123,oak,wood)
   for(const f of sides)beam(V(x+f*.43*width,.056,end),V(x+f*.24*width,y-.125,end),.093,.097,oak,wood)
  }
  box(x,y*.55,z,.093,.085,length-.32,0x72513e,wood)
 }
 for(const s of sides){
  const x=s*4.31,z=2.74
  trestle(x,z,4.53,1.04,top)
  rect(V(x,top+.002,z),V(0,0,-4.52),V(-.318,0,0),0xffffff,ink,...uv.cloth)
  for(const a of sides){
   trestle(x+a*.958,z,3.88,.376,seatY,true)
   for(const p of a===1?[1.68,3.72]:[2.64,4.1]){
    const u=x+a*s*.31
    bowl(u,p-s*a*.107)
    mug(u,top+.003,p-s*a*.364)
   }
  }
  wall(x+s*.958,0,1.68,.61,1.36,.66)
  wall(x-s*.958,0,2.64,.61,1.36,.66)
  wall(x+s*.958,0,3.72,.61,1.36,.66)
  for(const dz of [-.94,.94])lamp(x,2.29,z+dz)
  // The corked flask and weight of the serving jug hold down the cloth.
  vessel(x,top,z,[[0,.098],[.18,.111,0x4a685f],[.23,.052,0x45554d],[.289,.049,0x2e4335],[.298,0,soot]],metal)
  for(const j of [-1,1]){
   cameraBounds(x,top+.195,z+j*1.62,.126,.39,.126)
   vessel(x,top,z+j*1.62,[[0,.063],[.23,.063,0x3b4132],[.29,.024,0x465443],[.376,.023,0x394130],[.39,0,oak]],metal)
  }
 }
 const feed=review?null:dinner(root,world,facing)
 // Open the old partition into the service aisle. Keep the load bearing header.
 const divide=(x,z,w,d)=>solid(x,.055,z,w,h-.055,d,0x52392d,wood)
 cameraPanel(-.32,2.954,-1.75,.135,1.432,5.5,iron)
 divide(-3.51,-1.75,.135,5.5)
 divide(-1.915,-4.46,3.19,.127)
 divide(-.86,.99,1.08,.124)
 divide(-3.16,.99,.7,.124)
 cameraPanel(-2.106,2.91,.99,1.42,1.5,.12,oak,wood)
 plaque('MEATS',-2.106,2.43,1.104,1.16,.272,'#55271e')
 lamp(-2.49,2.23,-2.48)
 // Clerk counter, sightline to the kitchen and an open service door.
 solid(.98,.055,.135,2.47,.919,.608,0x524031,wood)
 cameraPanel(.98,1.016,.135,2.61,.086,.68,pine,wood)
 shadow(1.08,.135,3.51,1.46)
 for(const x of [-.17,2.12]){
  box(x,1.85,.37,.133,3.61,.143,iron,metal)
  wall(x,0,.37,.133,h,.143)
 }
 plaque('METZGER',1.076,2.397,.464,2.63,.48,'#252e2e','HUNTS   /   PROVISIONS','#ffdf9f')
 lamp(1.08,2.98,.85)
 mug(.06,1.061,.21)
 bowlStation()
 function bowlStation(){
  cameraBounds(1.91,1.156,.06,.262,.19,.262)
  for(let i=0;i<5;i++)vessel(1.91,1.061+.027*i,.06,[[0,.087],[.081,.131,0x728485],[.0811,0,iron]],metal)
  print('menu',2.116,1.62,.485,.697,.786)
  // Keep the body off the menu post while preserving the service aisle.
  cameraBounds(2.12,1.62,.44,.39,.83,.068,true)
  cameraPanel(2.116,1.62,.44,.764,.83,.068,soot,wood)
 }
 solid(.976,.055,-1.71,2.46,.944,.115,oak,wood)
 cameraPanel(.976,2.967,-1.71,2.46,1.397,.115,0x614533,wood)
 cameraPanel(.976,1.015,-1.71,2.52,.062,.313,pine,wood)
 divide(2.49,-1.71,.566,.135)
 divide(5.43,-1.71,3,.135)
 cameraPanel(3.356,2.927,-1.71,1.167,1.49,.135,oak,wood)
 plaque('KITCHEN',3.354,2.353,-1.59,1.062,.264,'#55271e')
 // Iron kettle on a brick range. Smoke and heat reuse the hearth shader.
 const cx=.72,cz=-3.96
 local(cx,cz,0,()=>{
  shadow(0,0,2.34,2.6)
  wall(0,0,0,1.42,1.34,1.34)
  box(0,.152,0,1.42,.186,1.34,0x643e30,brick)
  for(const s of sides)box(s*.607,.485,0,.21,.5,1.34,0x9b755b,brick)
  box(0,.483,-.55,1.185,.48,.219,soot,brick)
  box(0,.743,0,1.493,.086,1.44,iron,metal)
  vessel(0,.786,0,[[0,.303],[.144,.434,0x262323],[.481,.421,0x3b3935],[.516,.438,0xa57c44],[.503,.402,iron]],metal,8)
  stew(0,1.289,0,.402)
  for(const s of sides)box(.49*s,1.206,0,.18,.079,.095,iron,metal)
  pipe(V(.13,1.282,.134),V(.361,1.714,.165),.024,oak,wood)
  cameraBounds(0,2.45,0,1.736,.694,1.736)
  cameraBounds(0,(h+2.792)/2,0,.522,h-2.792,.522)
  vessel(0,2.103,0,[[0,.868],[.167,.864,iron],[.689,.261,0x474440],[h-2.103,.261,iron]],metal)
  const flame=campLight({name:'Feast Hall'},null,2)
  flame.position.copy(world(0,-.137,.262))
  root.add(flame)
  lights.push({...world(0,.64,.79),color:0xff994a,power:3.55,heat:true,private:true,radius:4})
 })
 lamp(2.97,2.64,-3.34)
 // Crates, a weathered prep block and two tiers of tins and stoneware.
 solid(3.67,.056,-5.388,4.81,.814,.876,0x67513f,wood)
 cameraPanel(3.67,.924,-5.388,4.93,.108,.981,pine,wood)
 for(const y of [1.418,1.923]){
  cameraPanel(2.57,y,-5.793,2.79,.067,.396,oak,wood)
  for(let j=0;j<10;j++){
   const x=1.45+.242*j
   vessel(x,y+.034,-5.744,[[0,.093],[.177,.103,j%3?0x896d4b:0x696055],[.216,.061,bone],[.219,0,0x5b3929]],metal,5)
  }
 }
 box(3.54,1.004,-5.32,.916,.052,.52,oak,wood)
 cameraBounds(3.54,1.099,-5.32,.916,.14,.52)
 for(let i=0;i<6;i++){
  const x=3.309+.225*(i%3),z=-5.421+.202*(i%2)
  vessel(x,1.03,z,[[0,.064],[.064,.098,0x8d5127],[.139,.043,i%2?pine:clay],[.145,0,0xad8e46]],plaster)
 }
 for(const [x,z,count] of [[5.98,-2.32,2],[5.98,-3.14,1],[-5.92,-5.37,3],[-5.9,-4.49,1],[-4.84,-5.37,2]]){
  shadow(x,z,1.45,1.22)
  wall(x,0,z,1,count*.548,.767)
  for(let j=0;j<count;j++){
   const y=.329+j*.548
   box(x,y,z,1,.546,.763,j%2?0x756349:0x645337,wood)
   print('crate',x,y,z+.386,.582,.257,0,0xc5b69e)
  }
 }
 k.isolate(()=>butchery(k,shadow))
 const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,5,3),new T.MeshLambertMaterial({color:0xe4a360}),14)
 bubbles.name='Hunter’s stew'
 // The soup moves within the kettle. Its fixed bounds spare a draw behind the eye.
 root.add(bubbles)
 const center=world(cx,1.286,cz)
 bubbles.userData.center=center.toArray()
 bubbles.boundingSphere=new T.Sphere(center,.42)
 const cook=simmer(bubbles)
 return (t,cam)=>{feed?.(t,cam);cook(t,cam)}
}
export function simmer(bubbles){
 const frame=new T.Matrix4(),center=V(...bubbles.userData.center)
 return (t,cam)=>{
  bubbles.visible=!cam||hypot(cam.x-center.x,cam.z-center.z)<13
  if(!bubbles.visible)return
  for(let i=0;i<bubbles.count;i++){
   const age=(i*.753+t*(1.06+(i%4)*.17))%1,a=i*2.4,rad=.358*Math.sqrt((i+.16)/14)
   const size=.036*sin(PI*age)
   frame.makeScale(size,size,size)
   frame.setPosition(center.x+rad*cos(a),center.y+.005*age,center.z+rad*sin(a))
   bubbles.setMatrixAt(i,frame)
  }
  bubbles.instanceMatrix.needsUpdate=true
 }
}
