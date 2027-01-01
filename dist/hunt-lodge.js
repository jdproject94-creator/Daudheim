// A single bay of saddle-notched fir. All four elevations share the same
// courses, including the lintel above the door and both window heads.
import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
const V=(x,y,z)=>new T.Vector3(x,y,z)
const {PI,cos,sin,abs}=Math,both=[-1,1]
const pitch=0x4e392e,oak=0x91674a,amber=0xc1976c,bark=0x745542,iron=0x4b4541
const grain=[0x957453,0xb48a67,0xad825d,0x987356,0x9c765b]

export function lodgeShell(k,room){
 const {local,box,wall,beam,pipe,surface,wood,brick,metal,fire,shingles,shade,flat}=k
 const random=rng(9166),choose=a=>a[Math.floor(random()*a.length)]
 const stud=(x,y,z,r,h,c)=>pipe(V(x,y,z),V(x,y+h,z),r,c,wood,8,r*.95)
 function peg(x,y,z,r=.028){
  pipe(V(x,y,z-.035),V(x,y,z+.017),r,iron,metal)
  box(x,y,z+.019,r*1.34,r*1.34,.009,0x897354,metal)
 }
 // An adze-cut face with bevelled shoulders and a shadow in the chink.
 // Run the grain along the member, wrapping the end onto a lighter cut.
 function log(a,b,y){
  const c=choose(grain),u=random(),v=random(),w=(b-a)*.69
  const section=[[-.106,-.105],[-.15,-.068],[-.15,.059],[-.10,.105],[.1,.105],[.158,.065],[.148,-.06],[.105,-.105]]
  const ends=[a,b].map(x=>section.map(([z,h])=>V(x,y+h,z)))
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   surface([ends[0][i],ends[1][i],ends[1][j],ends[0][j]],i===0||i===6?pitch:i===4||i===2?amber:c,wood,u,v,w,.09)
   for(const e of ends)surface([e[i],e[j],V(e[i].x,y,0)],i%3?0x9f774f:0xb18c65,wood)
  }
 }
 function sash(x){
  local(x,0,0,()=>{
   for(const s of both){
    box(.65*s,1.61,0,.117,1.2,.375,pitch,wood)
    box(0,1.615+s*.525,0,s>0?1.46:1.6,.124,s>0?.36:.446,bark,wood)
    for(const y of [1.16,2.064])peg(.65*s,y,.186)
    for(const j of both){
     box(j*.55,1.61,s*.104,.062,.98,.083,oak,wood)
     box(0,1.615+j*.449,s*.104,1.15,.055,.09,oak,wood)
    }
    box(0,1.615,s*.078,.057,.93,.065,pitch,wood)
    box(0,1.615,s*.078,1.11,.042,.065,pitch,wood)
   }
   // Small amber panes, diamond cames and an iron shutter latch.
   for(const i of both)for(const j of both){
    const cx=i*.275,cy=1.615+j*.223
    k.face(cx,cy,0,.55,.447,i===j?0xc88244:0xe2a15c,fire)
    for(const s of both)for(const t of both)beam(V(cx+s*.269,cy,.009),V(cx,cy+t*.221,.009),.017,.024,iron,metal)
   }
   for(let i=0;i<4;i++)box(-1.17+i*.132,1.616,.194,.13,.992,.055,i%2?0x624337:0x724638,wood)
   for(const y of [1.26,1.974]){
    box(-.96,y,.225,.56,.056,.027,iron,metal)
    for(const x of [-1.15,-.78])peg(x,y,.236,.017)
   }
   k.lights.push({...k.world(0,1.56,.37),power:1.25,color:0xffb364,window:true,radius:3.3,private:true})
  })
 }
 function course(half,door,win,windowX){
  const gaps=[]
  if(door)gaps.push([-.71,.71,0,2.31])
  if(win)gaps.push([windowX-.62,windowX+.62,1.12,2.1])
  gaps.sort((a,b)=>a[0]-b[0])
  let left=-half
  for(const [a,b,l,h] of [...gaps,[half,half,0,2.8]]){
   wall((a+left)/2,0,0,a-left,2.86,.30)
   if(l)wall((a+b)/2,0,0,b-a,l,.28)
   if(h<2.8)wall((a+b)/2,h,0,b-a,2.86-h,.28)
   left=b
  }
  for(let i=0;i<14;i++){
   const y=.101+i*.202,tail=half+.315+.095*random()
   let a=-tail
   for(const [l,r,low,high] of gaps)if(y>low&&y<high){
    log(a,l,y);a=r
   }
   log(a,tail,y)
  }
  // Low stone footing tucked beneath the first timber.
  for(const [a,b] of door?[[-half,-.71],[.71,half]]:[[-half,half]]){
   box((a+b)/2,.05,0,b-a,.23,.348,0x858076,brick)
   for(let x=a;x<b-.06;){
    const w=Math.min(.35+.46*random(),b-x)
    box(x+w/2,.03,.145,w-.017,.18+.084*random(),.12,choose([0x777269,0x69675d,0x9b927d]),brick)
    x+=w
   }
  }
  if(win)sash(windowX)
  if(door){
   for(const s of both){
    box(s*.786,1.19,0,.165,2.38,.446,pitch,wood)
    stud(s*.846,.095,.224,.066,2.139,amber)
    for(const y of [.19,1.98])peg(.835*s,y,.292)
    box(s*.813,.17,.222,.199,.224,.197,bark,wood)
    beam(V(s*.838,1.915,.18),V(s*1.34,2.422,.18),.14,.135,bark,wood)
   }
   box(0,2.34,0,1.946,.24,.47,pitch,wood)
   box(0,2.423,.243,1.86,.039,.048,amber,wood)
   box(0,.043,0,1.45,.052,.51,oak,wood)
  }
 }
 local(0,3,0,()=>course(3.7,true,true,-2.15))
 local(0,-3,PI,()=>course(3.7,false,false))
 local(-3.7,0,-PI/2,()=>course(3,false,true,.95))
 local(3.7,0,PI/2,()=>course(3,false,false))
 flat(0,.027,0,7.4,6,0x251d19,wood)
 for(let i=0;i<22;i++){
  const z=-3+(i+.5)*6/22
  flat(0,.038,z,7.4,6/22-.004,choose([0x82593e,0x72523d,0x89644a,0x755039]),wood)
 }
 flat(0,.04,0,7.45,6.1,0x24150f,shade)
 flat(0,.01,0,9.8,8.63,0x211810,shade)

 const ridge=5.15,slope=.625,roof=x=>ridge-slope*abs(x)
 room.ridge=ridge+.12;room.rise=room.w*.5*slope
 for(const s of both){
  local(0,3*s,s===1?0:PI,()=>{
   // Gable infill behind the king post, with a deep eave above the tools.
   for(let i=-12;i<=12;i++){
    const a=(i-.5)*.298,b=a+.298
    const face=z=>[V(a,2.765,z),V(b,2.765,z),V(b,roof(b)+.054,z),V(a,roof(a)+.054,z)]
    for(const z of [-.09,.09])surface(face(z),choose(grain),wood)
   }
   box(0,2.763,0,8.17,.19,.43,bark,wood)
   box(0,3.933,0,.22,2.273,.345,pitch,wood)
   for(const side of both){
    beam(V(0,2.76,.143),V(2.173*side,3.79,.143),.135,.136,pitch,wood)
    box(1.065*side,3.514,.137,.109,1.51,.128,oak,wood)
    for(const y of [2.824,3.293,4.214])peg(1.065*side,y,.216)
    const end=s===1?.975:.74
    beam(V(side*3.144,2.381,.125),V(side*3.144,3.048,end),.12,.12,bark,wood)
    beam(V(side*3.144,3.054,-.22),V(side*3.144,3.054,end+.065),.16,.147,oak,wood)
    beam(V(side*4.39,2.34,end),V(-side*.595,5.53,end),.236,.174,bark,wood)
    beam(V(side*4.39,2.376,end+.095),V(-side*.595,5.566,end+.095),.045,.053,amber,wood)
    for(let j=0;j<6;j++)peg(side*(.214+.734*j),5.121-.47*j,end+.089)
   }
  })
  // Overlapping courses of shakes and projecting split eave ends.
  const X=(x,z,h=0)=>V(s*x,roof(x)+h,z)
  surface([X(0,-3.7),X(4.355,-3.7),X(4.355,3.937),X(0,3.937)],pitch,wood)
  for(let i=0;i<15;i++){
   const a=i*.29,b=a+.306
   surface([X(a,-3.69,.094),X(b,-3.69,.143),X(b,3.93,.143),X(a,3.93,.094)],choose([0x67564b,0x685749,0x695c53]),shingles,0,i/8,.125,3.48)
   surface([X(b,-3.69,.079),X(b,-3.69,.143),X(b,3.93,.143),X(b,3.93,.079)],pitch,wood)
  }
  for(let i=0;i<10;i++){
   const z=-3.45+i*.79
   beam(X(.018,z,-.084),X(4.388,z,-.084),.151,.128,oak,wood)
  }
  beam(X(4.28,-3.78,-.083),X(4.28,4,-.083),.172,.158,pitch,wood)
 }
 for(const z of [-2.116,0,2.116]){
  box(0,2.75,z,7.52,.182,.165,bark,wood)
  for(const s of both)beam(V(3.598*s,2.165,z),V(2.781*s,2.723,z),.115,.116,oak,wood)
 }
 for(const x of [-2.24,0,2.24])beam(V(x,roof(x)-.107,-3.826),V(x,roof(x)-.107,4.04),.185,.179,bark,wood)
 beam(V(0,5.247,-3.833),V(0,5.247,4.064),.151,.284,oak,wood)
}

// Pierced blackened lanterns hang from the tie and the eave bracket.
// Keep the floor below the central tie clear of the head and weapon rig.
export function lodgeLamps(k){
 const {local,box,beam,pipe,flat,lit,metal,wood}=k
 function lamp(top,y,power){
  const brown=0x7e583b
  pipe(V(0,y+.152,0),V(0,top,0),.011,iron,metal)
  pipe(V(0,y+.093,0),V(0,y+.174,0),.128,iron,metal,8,.04)
  pipe(V(0,y-.105,0),V(0,y+.103,0),.081,0xffd492,lit,8)
  for(const h of [-.119,.084,.153]){
   const r=h>.13?.056:.1
   pipe(V(0,y+h,0),V(0,y+h+.025,0),r,brown,metal,8)
   flat(0,y+h,0,r*1.4,r*1.4,iron,metal)
  }
  for(let i=0;i<6;i++){
   const x=.085*cos(i*PI/3),z=.085*sin(i*PI/3)
   pipe(V(x,y-.105,z),V(x,y+.098,z),.009,iron,metal,5)
  }
  k.lights.push({...k.world(0,y-.143,.012),color:0xffba70,private:true,power,radius:6.6})
 }
 local(0,0,0,()=>lamp(2.68,2.302,6.95))
 local(1.03,3.65,0,()=>{
  box(0,2.451,-.162,.072,.091,.748,pitch,wood)
  beam(V(0,2.188,-.452),V(0,2.43,-.099),.051,.054,oak,wood)
  lamp(2.44,2.111,3.15)
 })
 // A dark iron medallion let into the beam with a pair of antlers carved
 // in pale heartwood. It can be read from the path without a painted sign.
 local(0,3.24,0,()=>{
  for(const s of both){
   const tine=(x,y,a,b,r)=>pipe(V(x*s,3.32+y,0),V(a*s,3.32+b,0),r,amber,wood,7,.009)
   tine(0,0,.41,.18,.055);tine(.366,.168,.734,.495,.044)
   tine(.59,.38,.654,.765,.033);tine(.36,.162,.34,.58,.035)
   tine(.49,.282,.79,.321,.028);tine(.177,.072,.135,.342,.032)
   beam(V(0,3.36,.017),V(.106*s,3.262,.017),.029,.023,amber,wood)
   beam(V(.106*s,3.262,.017),V(0,3.07,.017),.034,.023,amber,wood)
  }
  box(0,3.27,-.061,.19,.391,.079,iron,metal)
 })
}
