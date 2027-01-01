import {timberFlight,standDimensions} from './stair-profile.js'
// Raised hunting blinds and open observation platforms. Candidate sites
// hug the forest edge. A stand never needs to remove or remake a tree.
import * as T from './lib/three.module.min.js'
import {batch} from './body-mesh.js'
import {brush} from './pigment.js'
import {ground} from './terrain.js'
import {rng} from './sector.js'
const {abs,PI,min,max,floor}=Math
const ink=brush(new T.MeshLambertMaterial({vertexColors:true}),'prop')
const sides=[-1,1],wood=[0x674832,0x7c5940,0x60432f,0x976c4a,0x775439]
const fir=0x523924,slate=0x454845,rope=0xa18353,orange=0xb25b2f
const {foot,landing,width}=standDimensions
// Surveyed clear patches in the seeded forest. Store only positions, so
// placement doesn't repeat a costly landscape search every time a run loads.
const anchors=[[119,149],[-157,-157],[-96,313],[309,-172],[-359,350],[488,263],
 [-624,-133],[157,-682],[-533,-734],[742,-392],[-781,869],[1186,925],[-1132,-950],[849,-1176]]
function choose(land){
 const found=[],r=rng(672014)
 for(const [i,[x,z]] of anchors.entries()){
  const blind=i%3!==1,seed=floor(r()*10000)
  // Other structures and the forest may change between map revisions.
  if(land.walls.some(w=>abs(x-w.x)<w.w*.5+3&&abs(z+2.1-w.z)<w.d*.5+5.46))continue
  let bad=false
  const cx=floor(x/32),cz=floor(z/32)
  for(let u=cx-1;u<=cx+1;u++)for(let v=cz-1;v<=cz+1;v++){
   const data=land.walls.trees?.get(u+v*2048)
   if(!data)continue
   for(let j=0;j<data.length;j+=6){
    const dx=abs(x-data[j]),dz=data[j+1]-z
    if(dx<2.54&&abs(dz)<2.58||dx<1.98&&dz>=1.25&&dz<7.54)bad=true
   }
  }
  if(!bad)found.push({x,y:ground(x,z+foot),z,blind,height:blind?3.03:2.21,seed})
 }
 return found
}

function model(site,land){
 const {x:X,y:Y,z:Z,blind,height:H}=site,r=rng(site.seed)
 const {part,root,rect,tube,finish}=batch(ink)
 const j=part(root,blind?'Hochsitz • Covered blind':'Ansitz • Watch platform')
 const timber=()=>wood[floor(r()*wood.length)]
 const bed=(x,z)=>ground(x+X,z+Z)-Y
 function wall(x,y,z,w,h,d){
  land.walls.push({impactKind:"wood",x:x+X,z:z+Z,y:y-bed(x,z),w,h,d})
 }
 function beam(a,b,w,c=timber(),d=w){
  const v=new T.Vector3(...a),q=new T.Vector3(...b),l=v.distanceTo(q)
  const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),q.sub(v).normalize()))
  rect(j,c,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,w,l,d,rot.x,rot.y,rot.z)
 }
 function upright(x,z,y,end,w,c){
  rect(j,c,x,(y+end)*.5,z,w,end-y,w)
  wall(x,y,z,w,end-y,w)
 }
 // End grain, lashed posts and mismatched diagonal braces.
 for(const s of sides){
  const x=s*1.24
  for(const t of sides){
   const z=t*1.19,y=bed(x,z)
   upright(x,z,y-.14,H+(blind?2.72-.087*t:1.13),.162,timber())
   rect(j,slate,x,y+.065,z,.257,.249,.257)
   for(const u of [H-.34,H+.86])for(let n=0;n<3;n++)
    rect(j,n===1?fir:rope,x,u+.033*n,z,.178,.031,.182)
   for(const u of [-.24,.83])tube(j,slate,x,H+u,z+t*.123,.027,.091,PI/2)
  }
  beam([x,bed(x,-1.19)+.24,-1.19],[x,H-.22,1.19],.11,wood[3])
  beam([x-s*.09,bed(x,1.19)+.24,1.19],[x-s*.09,H-.22,-1.19],.095,fir)
  beam([x,bed(x,-1.19)+.21,-1.29],[-x,H-.26,-1.29],.095)
  // Short sloped collision sections follow each timber. Sightlines
  // through the triangular gaps under the blind stay open.
  for(let i=0;i<9;i++){
   const f=(i+.5)/9,z=2.38*f-1.19
   wall(x,bed(x,-1.19)*(1-f)+.03+f*(H-.46),z,.105,.414,.268)
   wall(x-s*.09,bed(x,1.19)*(1-f)+.03+f*(H-.46),-z,.095,.414,.268)
   wall(x*(1-2*f),bed(x,-1.19)*(1-f)+.014+f*(H-.47),-1.29,.279,.401,.095)
  }
  rect(j,fir,x,H-.206,0,.156,.232,2.91)
  rect(j,wood[3],x,H+.954,0,.24,.101,2.79)
  wall(x,H-.15,0,.18,1.16,2.65)
  // Narrow worn rails lead into the blind.
  rect(j,timber(),s*.977,H+.91,1.19,.551,.127,.142)
  wall(s*1.099,H-.09,1.197,.49,1.06,.134)
  for(let a=0;a<(blind?6:2);a++){
   const y=H+.067+a*.139+(blind?0:.532)
   rect(j,timber(),x+s*.094,y,0,.074,.127,2.52+r()*.12,0,0,(r()-.5)*.042)
   if(s===-1)rect(j,timber(),0,y,-1.281,2.65+r()*.119,.127,.075,0,0,(r()-.5)*.012)
  }
 }
 rect(j,wood[1],0,H+.934,-1.224,2.65,.127,.271)
 wall(0,H-.089,-1.23,2.61,1.1,.178)
 // Solid deck with a framed underside. Clear space below the deck can
 // be shot through, unlike a solid invisible tower.
 for(let i=0;i<14;i++){
  const z=1.425-.21*i
  rect(j,timber(),0,H-.054,z,2*width+r()*.085,.108,.205)
  for(const s of sides)rect(j,slate,s*1.1,H+.002,z,.023,.009,.024)
 }
 wall(0,H-.138,-.235,width*2,.138,2.58)
 if(blind){
  const tin=r()<.5?0x485657:0x515443
  for(const s of sides){
   rect(j,fir,0,H+2.537-.086*s,s*1.19,3.03,.18,.164)
   for(const z of [-1.19,1.19])
    beam([s*.576,H+2.513-.086*z,z],[s*1.24,H+1.73-.086*z,z],.091)
  }
  for(let i=0;i<14;i++){
   const x=(i-6.5)*.229
   rect(j,i%5?tin:0x644c3e,x,H+2.674,0,.23,.079,3.378+r()*.15,.073)
   rect(j,slate,x+.104,H+2.715,0,.023,.037,3.41,.073)
  }
  for(const s of sides)rect(j,fir,s*1.61,H+2.629,0,.114,.164,3.55,.073)
  // A chalk-cut tally board and abandoned field glass case.
  rect(j,0x332f25,-.735,H+.689,-1.224,.605,.27,.039)
  for(let i=0;i<4;i++)rect(j,0xdbc093,-.871+i*.081,H+.688,-1.195,.017,.179,.013,0,0,-.08)
  rect(j,0xe3ceab,-.749,H+.68,-1.19,.017,.375,.013,0,0,1.22)
  rect(j,0x49432c,1.226,H+1.12,-.33,.183,.227,.391)
  for(const z of [-.45,-.21])rect(j,0x24251e,1.226,H+1.12,z,.196,.237,.046)
 }
 // Stair stringers extend down to separate terrain samples. Tread tops
 // and the smooth walk surface use the same run and landing positions.
 const {count:steps,run:dz,top,centerAt}=site.flight
 for(let i=0;i<steps;i++){
  const z=centerAt(i)-Z,y=top(i)-Y-.001
  rect(j,timber(),0,y-.039,z,1.313,.08,dz-.021)
  if(i%4===0)rect(j,orange,0,y+.002,z+dz*.4,.38,.006,.033)
  // A low blocker stops lateral entry through the upper treads. Allow
  // room for the radius of a player approaching from the foot.
  if(i>2){
   wall(0,-.96,z,1.24,y+.96-.515,dz)
   // Slab offcuts make the space under the upper steps a wood store.
   for(const s of sides){
    const lo=bed(s*.601,z)-.084
    const hi=y-.095
    if(hi>lo)rect(j,i%3?fir:wood[0],s*.601,(hi+lo)*.5,z,.053,hi-lo,dz-.042)
   }
  }
 }
 for(const s of sides){
  const x=s*.663,y=bed(x,foot)
  beam([x,y-.087,foot],[x,H-.127,landing],.117,fir,.176)
  beam([x,y+.91,foot],[x,H+.904,landing],.099,wood[3])
  beam([x,H+.904,landing],[s*.775,H+.904,1.19],.099)
  for(const i of [0,.5,1]){
   const z=foot-(foot-landing)*i,lo=bed(x,z),hi=H*i+.951
   upright(x,z,lo-.118,hi,.104,timber())
   rect(j,orange,x,hi-.155,z,.114,.089,.113)
  }
  for(let i=0;i<7;i++){
   const z=foot-(i+.5)*(foot-landing)/7
   wall(x,-.99,z,.088,H*(i+1)/7+1.85,(foot-landing)/7)
  }
  for(let i=0;i<9;i++){
   const u=s*.275,z=landing+.13,lo=bed(u,z)
   rect(j,i%3?wood[0]:wood[1],u,lo+.11+.192*i,z,.531,.186,.098)
  }
 }
 finish()
 root.position.set(X,Y,Z)
 root.visible=false
 return root
}

export function hunting(scene,land){
 const sites=choose(land)
 for(const o of sites){
  const flight=timberFlight(o)
  o.flight=land.footStairs?.register(flight)??flight
  o.root=model(o,land);scene.add(o.root)
 }
 function floorAt(p){
  for(const o of sites){
   const x=abs(p.x-o.x),z=p.z-o.z
   if(x>1.49||z< -1.56||z>foot||z>landing&&x>.67)continue
   const y=o.y+o.height*min(1,(foot-z)/(foot-landing))-ground(p.x,p.z)
   // Being under the deck or beside the stairs never snaps the player
   // up. Only follow the surface from the last walkable step or above.
   return y>p.y+.221?0:max(0,y)
  }
  return 0
 }
 return {sites,floor:floorAt,update(p){
  const range=178+293*(p.viewZoom||p.opticZoom||0)
  for(const o of sites)o.root.visible=abs(o.x-p.x)<range&&abs(o.z-p.z)<range
 }}
}
