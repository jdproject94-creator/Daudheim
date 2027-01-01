import {lodgePoint,lodgeLocal} from './hunt-layout.js'
import * as T from './lib/three.module.min.js'
const V=(x,y,z)=>new T.Vector3(x,y,z)
const {PI,cos,sin,abs,min,max}=Math
const width=1.394,depth=.102,N=8,step=width/N,limit=PI*.52

function buildLeaf(k){
 const {pipe,beam,box,surface,wood,metal}=k
 const iron=0x383736,brass=0xc5924b
 const p=width/8
 for(let i=0;i<8;i++){
  const a=p*i,b=a+p-.004,c=[0x82452c,0x995232,0x743f2d,0x954e32,0x8a4a33][i%5]
  box((a+b)/2,1.144,-.085,p-.002,2.152,.072,0x49291e,wood)
  for(const side of [-1,1]){
   const z=-.085+side*.05
   surface([V(a,.07,z),V(a,2.217,z),V(b,2.217,z),V(b,.07,z)],c,wood,.121*i,.034+i*.121,1.76,.114)
   beam(V(a+.005,.082,z),V(a+.005,2.21,z),.013,.011,0xad7450,wood)
  }
 }
 // Wrought strap hinges, pointed ends and clenched studs. The inside
 // diagonal bears on the bottom hinge, supporting the free edge.
 beam(V(.104,.329,-.168),V(1.29,1.935,-.168),.125,.059,0x966747,wood)
 for(const y of [.284,1.973]){
  box(.695,y,-.172,1.326,.141,.069,0x916443,wood)
  box(.426,y,-.025,.955,.093,.028,iron,metal)
  pipe(V(-.009,y-.118,-.001),V(-.009,y+.118,-.001),.044,iron,metal,8)
  for(const s of [-1,1]){
   beam(V(.76,y,-.018),V(.957,y+s*.105,-.018),.043,.029,iron,metal)
   beam(V(.957,y+s*.105,-.018),V(1.123,y,-.018),.037,.027,iron,metal)
  }
  for(let i=0;i<5;i++){
   const x=.099+i*p
   pipe(V(x,y,-.018),V(x,y,.01),.022,brass,metal,6,.009)
   box(x,y,-.213,.031,.031,.018,iron,metal)
  }
 }
 for(const s of [-1,1]){
  const x=1.208,y=1.116,z=-.085+s*.078
  box(x,y,z-s*.018,.136,.296,.025,iron,metal)
  pipe(V(x,y+.061,z-s*.023),V(x,y+.061,z+s*.061),.035,brass,metal,8,.024)
  const ring=i=>V(x+.078*cos(i*PI/6),y-.015+.078*sin(i*PI/6),z+s*.042)
  for(let i=0;i<12;i++)pipe(ring(i),ring(i+1),.013,brass,metal)
 }
}

// A return cord runs over a guide on the latch jamb. As the door swings
// out, the pull rises within reach on the inside of the lodge.
function returnCord(k,zone,x,z){
 const guide=V(x+1.307,2.078,z-.427),end=V(),up=V(0,1,0)
 function line(){
  const g=new T.Group()
  k.pipe(V(0,0,0),up,.012,0xb88c58,k.wood,5)
  k.flush(g,true);zone.add(g);g.position.copy(guide)
  return g
 }
 const span=line(),tail=line(),pull=new T.Group()
 tail.rotation.z=PI
 k.pipe(V(0,-.086,0),V(0,.025,0),.041,0xc79051,k.wood,7,.023)
 k.pipe(V(0,-.093,0),V(0,-.064,0),.044,0x574b3b,k.metal,7)
 k.flush(pull,true);zone.add(pull)
 const guideBlock=new T.Group()
 k.pipe(V(0,0,0),V(.135,.178,0),.026,0x675746,k.metal,6)
 k.pipe(V(0,0,-.03),V(0,0,.03),.051,0x936e45,k.metal,8)
 k.flush(guideBlock,true);zone.add(guideBlock);guideBlock.position.copy(guide)
 return (c,s)=>{
  end.set(x+.47*c+.225*s,guide.y,z+.47*s-.225*c).sub(guide)
  const d=span.scale.y=end.length()
  span.quaternion.setFromUnitVectors(up,end.normalize())
  tail.scale.y=2.235-d
  pull.position.copy(guide);pull.position.y-=tail.scale.y
 }
}

export function lodgeDoor(k,zone,walls,room){
 const x=-.7,z=room.d/2+.241,yaw=room.yaw||0
 const frame=new T.Group();frame.position.set(room.x,0,room.z);frame.rotation.y=yaw;zone.add(frame)
 const root=new T.Group()
 root.position.set(x,0,z);root.name='Forster • oak door';frame.add(root)
 buildLeaf(k)
 k.pipe(V(.47,2.078,-.125),V(.47,2.078,-.226),.027,0x665543,k.metal,6)
 k.flush(root,true)
 const cord=returnCord(k,frame,x,z)
 // Reserve the sweep in the same broad phase used for gates. Eight short
 // oriented sections follow the leaf for movement, sight and projectiles.
 const parts=[]
 for(let i=0;i<N;i++){
  const at=lodgePoint(room,x,z),panel={oriented:{w:step,d:depth}},w={...at,y:.068,w:3.4,h:2.15,d:3.4,panel,
   bindSlide(set){this.slide=set;set(panel.z,panel.d,panel.x,panel.w)}}
  walls.push(w);parts.push(w)
 }
 let resident,amount=0,goal=0,blocked=false
 const angle=t=>limit*t*t*(3-2*t)
 function pose(t){
  amount=t
  const a=angle(t),c=cos(a),s=sin(a)
  root.rotation.y=-a;cord(c,s)
  for(let i=0;i<N;i++){
   const along=(i+.5)*step,{panel,slide}=parts[i]
   Object.assign(panel,lodgePoint(room,x+c*along+s*.085,z+s*along-c*.085))
   const C=cos(yaw-a),S=sin(yaw-a)
   panel.oriented.c=C;panel.oriented.s=S
   panel.w=abs(C)*step+abs(S)*depth;panel.d=abs(S)*step+abs(C)*depth
   slide?.(panel.z,panel.d,panel.x,panel.w)
  }
 }
 function occupied(a,actor){
  const p=lodgeLocal(room,actor.x,actor.z),dx=p.x-x,dz=p.z-z
  if(abs(dx)>2.16||abs(dz)>2.16)return false
  const c=cos(a),s=sin(a),u=c*dx+s*dz,v=c*dz-s*dx+.085
  return (u-min(width,max(0,u)))**2+v*v<.485**2
 }
 function reset(p){
  blocked=false
  goal=(!p.inMessel&&occupied(0,p))?1:0
  pose(goal)
 }
 const point={...lodgePoint(room,x+.7,z),y:1.12}
 function request(next,sound){
  if(next===goal)return
  goal=next;blocked=false
  sound?.cue?.('hallBump',.103,1.39,0,point)
 }
 function update(p,dt,actors,sound){
  if(amount===goal)return
  const next=goal?min(1,amount+dt/.785):max(0,amount-dt/.785)
  const a=angle(next)
  blocked=!p.inMessel&&occupied(a,p)
  if(blocked||resident?.visible&&occupied(a,resident.position)||actors.some(m=>(m.active||m.crossing)&&occupied(a,m)))return
  pose(next)
  if(next===goal)sound?.cue?.(goal?'hallBump':'hallStop',goal?.14:.22,.815,0,point)
 }
 function focus(p,sound){
  const at=lodgeLocal(room,p.x,p.z)
  if(p.inMessel||p.scene||p.opening||p.consume||p.skin||abs(at.z-z)>2.78||abs(at.x-x)>3.4)return
  const a=angle(amount),c=cos(a),s=sin(a),fx=-sin(p.yaw-yaw),fz=-cos(p.yaw-yaw)
  if(blocked){
   p.focus={what:'gate',point:{x:point.x,z:point.z},text:'Step clear of the door  /  Reverse',use(){blocked=false;goal=1-goal}}
   return
  }
  // Aim at either face of the moving leaf, including the inside pull ring.
  for(const u of [.27,.72,1.18]){
   const dx=x+c*u+s*.085-at.x,dz=z+s*u-c*.085-at.z
   const along=dx*fx+dz*fz
   if(along<.12||along>2.52||abs(dx*fz-dz*fx)>.36||abs(p.pitch)>.98)continue
   p.focus={what:'gate',point:{x:point.x,z:point.z},text:(goal?'Close':'Open')+'  /  Lodge door',use(){
    request(1-goal,sound)
   }}
   return
  }
 }
 pose(0)
 return {root,update,focus,reset,request,watch(actor){resident=actor},get amount(){return amount}}
}
