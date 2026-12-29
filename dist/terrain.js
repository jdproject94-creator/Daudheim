import {trace,reaches,pools,dryRuns,bridges,bridgeAt,crown} from './hydrology.js'
import {biome,hostMargin} from './biomes.js'
// Dornwald heightfield. Physics, the survey chart, and both terrain meshes
// sample the same two-metre triangles. +Z points south.
import {LIMIT,places,regions,ease,rng} from './sector.js'
import {hill,ascent,descent} from './tor-profile.js'
import {myths} from './myths.js'
const {abs,sin,cos,max,min,floor,ceil,sqrt,hypot,PI}=Math
export const waterline=-.10
const edge=ceil((LIMIT+232)/2)*2,side=edge+1
const heights=new Float32Array(side*side),strata=new Uint8Array(side*side)
// The map, streamed trees, near mesh and distant mesh read the same raster.
// Keep settlement foundations level while contour bands wrap around them.
const field=new Uint8Array(side*side),province=new Uint8Array(side*side)
const index=(x,z)=>((x+edge)>>1)+side*((z+edge)>>1)
const pump=places.find(p=>p.id==='pump')
const relay=places.find(p=>p.id==='radio')
const quarry=places.find(p=>p.id==='quarry')
export const seams=[
 {x:63,z:-1440,r:46,name:'Niflheim Vale',ink:'#a0dae3'},
 {x:872,z:-345,r:70,name:'Bifrost Reach',ink:'#d1abff'},
 {x:-1188,z:866,r:98,name:'Yggdrasil Grove',ink:'#96d976'},
 {x:135,z:1392,r:96,name:'Muspelheim',ink:'#ff7440'},
 {x:-1180,z:-1216,r:148,name:'Hvergelmir',ink:'#78baff'},
 {x:1290,z:1172,r:165,name:'Vigrid Ring',ink:'#f7ba70'}
]
// Stamp only the affected cells. No world-size geometry, textures, or per-frame
// function chains needed when lots of actors converge on a hillside.
function stamp(x,z,w,d,fn){
 const a=max(-edge,ceil((x-w)*.5)*2),b=min(edge,x+w)
 for(let v=max(-edge,ceil((z-d)*.5)*2);v<=min(edge,z+d);v+=2){
  let i=index(a,v)
  for(let u=a;u<=b;u+=2,i++)fn(i,u-x,v-z)
 }
}
function dryPatch(x,z,r,h=0,apron=28){
 const w=r+apron
 stamp(x,z,w,w,(i,u,v)=>{
  const t=ease(r,w,sqrt(u*u+v*v))
  heights[i]=h+(heights[i]-h)*t
  strata[i]*=t;field[i]*=t
 })
}
const wash=new Uint8Array(side*side)
export const dryBed=(x,z)=>wash[index(x,z)]/255||0
function carve(x,z,r,depth,dry=false){
 const reach=r+25
 stamp(x,z,reach,reach,(i,u,v)=>{
  if(u*u+v*v>reach*reach)return
  const d=sqrt(u*u+v*v)-r
  if(dry){
   const f=1-ease(-3,8,d)
   wash[i]=max(wash[i],255*f)
   heights[i]=min(heights[i],.16+max(0,d+4)**2*.026)
  }else{
   const cut=depth*(.91+.09*cos(x*.041-z*.036))+(r>10?.56*ease(.45,.95,sin(x*.024-z*.041)):0)
   // Slow inner shelves and undercut outer bends share one continuous bed.
   const h=d<0?-cut*(1-ease(-min(10,r),0,d)):d*d*.036
   heights[i]=min(h,heights[i])
  }
 })
}
function landforms(){
 const b={}
 for(let z=-edge,i=0;z<=edge;z+=2)for(let x=-edge;x<=edge;x+=2,i++){
  if(x*x+z*z<450**2)continue
  biome(x,z,b)
  if(b.mid<1){
   const h=heights[i],lift=ease(795,1500,b.r)
   const rib=sin(x*.024+z*.016+sin(z*.03)*1.5),fold=cos(z*.029-x*.011+.74*rib)
   // Dipping strata in the east, cut by a long narrow cleft. The west
   // has shallow flood meadows below the old contour terraces.
   const spine=abs(z-170*sin(x*.008)-x*.12+50)
   const east=(h*.84+(13+27*lift)*(1-abs(rib))**2+lift*(11+fold*8))*ease(6,39,spine)
   const steps=(h*.55+lift*(18+8*fold)+5+5*rib)/3
   const west=(floor(steps)+ease(.2,.85,steps%1))*3*ease(835,1420,-x)+h*.18
   const north=h*(.18+.68*lift)+lift*(4+4*fold+7*abs(rib))+2*(1+rib)*lift
   const south=h*(.25+.64*lift)+ease(1070,1500,z)*(13+10*rib+7*fold)+1.15*(1+fold)
   heights[i]=h*b.mid+east*b.e+west*b.w+north*b.n+south*b.s
  }
 }
}
// The old confluence cut a saddle above the north road. Keep the v190
// banks around Wayside Bell, but leave a dry floor. The outer knots set
// the spline tangents only. The usual grade passes ease both ends.
function northApproach(){
 function bank(x,z,r){
  if(hypot(x-93,z+145)>74)return
  const reach=r+19
  stamp(x,z,reach,reach,(i,u,v)=>{
   const f=u*u+v*v
   if(f>reach*reach)return
   const d=max(0,sqrt(f)-r)
   heights[i]=min(heights[i],d*d*.045)
  })
 }
 trace([[[373,-333],[147,-236],[113,-152],[152,-80],[128,-4]],10.6],bank)
 trace([[[-156,-278],[-34,-205],[46,-188],[113,-152]],5.4],bank)
}
function channels(){
 northApproach()
 // Carve the dry beds first. No water plane is exposed across the salt pan.
 for(const run of dryRuns)trace(run,(x,z,r,h)=>carve(x,z,r,h,true))
 stamp(36,861,174,105,(i,x,z)=>{
  const d=sqrt((x/146)**2+(z/79)**2)+.041*cos(.087*x+z*.041)+.047*sin(.063*z)
  if(d>1.24)return
  heights[i]=min(heights[i],.15+max(0,d-.88)**2*46)
  wash[i]=max(wash[i],255*(1-ease(.88,1.08,d)))
 })
 for(const run of reaches)trace(run,carve)
 for(const b of pools)lake(...b)
 for(const b of bridges){
  const r=b.half+28
  stamp(b.x,b.z,r,r,(i,u,v)=>{
   const along=abs(b.ew?u:v),side=abs(b.ew?v:u)
   const d=max(side-b.width-3,along-b.half-5)
   if(d>16)return
   const f=ease(0,16,d)
   const h=along>b.half-4?0:min(0,heights[i])
   heights[i]=h+(heights[i]-h)*f
  })
 }
}
function lake(x,z,rx,rz){
 stamp(x,z,rx*1.2+24,rz*1.2+24,(i,u,v)=>{
  const n=sqrt((u/rx)**2+(v/rz)**2)
  const r=(n-1+.09*sin(u*.09+v*.035)+.04*sin(v*.17)+.048*cos(v*.093-u*.052))*min(rx,rz)
  const h=r<0?-(1-ease(-10,0,r))*(.964+1.13*ease(6,16,-r)+.043*sin(u*.074+v*.055)):r*r*.032
  heights[i]=min(heights[i],h)
 })
}
// Sandstone shoulders run diagonally across the country. The longitudinal
// saddles are interrupted by broader second-order folds and the river cuts.
function shoulders(){
 const roll=rng(983677)
 for(let lane=-6;lane<=6;lane++){
  const bearing=.42+.41*roll(),a=cos(bearing),b=sin(bearing)
  for(let k=-10;k<=10;k++){
   const u=lane*336+63*roll()+65*sin(k*.885),v=k*218+73*roll()
   const x=a*u-b*v,z=b*u+a*v,width=90+roll()*87,depth=180+roll()*148
   const h=(14+roll()*25)*(.66+.34*ease(280,980,hypot(x,z)))
   stamp(x,z,width*a+depth*b,width*b+depth*a,(i,p,q)=>{
    const s=(a*p+b*q)/width,t=(a*q-b*p)/depth,r=s*s+t*t
    if(r>=1)return
    const y=(1-r)**2*h
    heights[i]=max(y,heights[i])+.12*min(y,heights[i])
   })
  }
 }
}
// Narrow strips of harvested rye between beech copses. The village has
// two strips of its own so the transition is visible right at the gates.
function meadows(){
 const roll=rng(13074)
 function fieldStrip(x,z,w,d,angle){
  const a=cos(angle),b=sin(angle)
  stamp(x,z,w*abs(a)+d*abs(b)+4,d*abs(a)+w*abs(b)+4,(i,u,v)=>{
   const p=a*u+b*v,q=a*v-b*u
   const r=max(abs(p)-w,abs(q)-d)
   if(r>=4||heights[i]<0)return
   const mask=1-ease(-7,3,r+1.3*sin(q*.15)+.7*cos(p*.29))
   field[i]=max(field[i],252*mask)
  })
 }
 for(let z=-1590;z<=1680;z+=152)for(let x=-1570;x<=1720;x+=193){
  if(roll()<.24)continue
  const a=roll()<.68?.26:-.89
  const u=x+roll()*154,v=z+roll()*128
  fieldStrip(u,v,49+roll()*59,24+roll()*28,a)
  if(roll()<.36)fieldStrip(u-76*sin(a),v+76*cos(a),43+roll()*39,27,a)
 }
 fieldStrip(25,93,73,36,.27)
 fieldStrip(-100,-21,58,46,-.91)
 fieldStrip(87,-82,47,39,.27)
}
function shape(){
 shoulders()
 const R=rng(65413)
 for(let z=-edge;z<edge;z+=111)for(let x=-edge;x<edge;x+=128){
  const a=x+90*R(),b=z+84*R(),w=48+90*R(),d=48+82*R()
  const h=min(w,d)*(.027+.103*R())*ease(25,390,hypot(a,b))
  stamp(a,b,w,d,(i,u,v)=>{
   const r=(u/w)**2+(v/d)**2
   if(r>=1)return
   const y=(1-r)**2*h
   heights[i]=max(y,heights[i])+.11*min(y,heights[i])
  })
 }
 landforms()
 channels()
 meadows()
 for(const [j,{x,z,r}] of seams.entries())stamp(x,z,r+5,r+5,(i,u,v)=>{
  const a=sqrt(u*u+v*v)/r
  if(a>=1.02)return
  province[i]=j+1
  const f=1-ease(.45,.99,a+.06*sin(u*.099+v*.04)+.037*sin(v*.27+u*.23))
  strata[i]=255*f
  field[i]*=1-f
  if(heights[i]>=0){
   // A different profile at every rift. Isolated rings at the volcanic
   // vent, a stepped rim at the spring and veins in the glacial tongue.
   let y=1+.89*sin(19*a+sin(u*.14))
   if(j===0)y=.6+.7*cos(.23*u+.11*v)
   if(j===1)y=1.1+1.1*cos(.18*u-.12*v)
   if(j===2)y=1.6+1.5*sin(13*a+sin(.07*u))
   if(j===3)y=14*(ease(.12,.43,a)-ease(.53,.89,a))+.5*sin(a*42)
   if(j===4)y=5*ease(.24,.32,a)+5*ease(.49,.58,a)
   if(j===5)y=3+2.6*sin(31*a)
   heights[i]=max(0,heights[i]*(1-.53*f)+f*y)
  }
 })
 if(quarry){
  const x=quarry.x+80,z=quarry.z
  stamp(x,z,138,138,(i,u,v)=>{
   const r=sqrt(u*u+v*v)+1.6*sin(u*.13-v*.067)+.72*cos(v*.149+u*.116)
   const arc=ease(-52,-19,u)
   const h=-.873+.873*ease(21,34,r)+arc*(3.15*ease(34,42,r)+3.8*ease(47,56,r)+4.6*ease(62,74,r))
   const f=ease(77,130,r)
   heights[i]=h*(1-f)+f*heights[i]
  })
 }
 const ruins=regions().ruins
 for(const {x,z} of ruins)dryPatch(x,z,17,0,hypot(x,z)<235?32:20)
 for(const site of myths)dryPatch(site.x,site.z,site.radius+3,0,34)
 dryPatch(0,0,76,0,39)
 dryPatch(0,-78,61,0,25)
 for(const p of places){
  if(p===relay||p===pump)continue
  dryPatch(p.x,p.z,p===quarry?27:p.kind==='camp'?17:37,0,p===quarry?15:47)
 }
 if(relay)dryPatch(relay.x,relay.z,38,20,55)
 if(pump){
  const {x,z}=pump
  dryPatch(x,z,37,0,14)
  lake(x+79,z+22,71,77)
  lake(x+37,z+1,30,44)
  stamp(x,z,65,44,(i,u,v)=>{
   const k=ease(2.9,8,u)*(1-ease(22,40,abs(v)))
   if(u>=-36&&u<=2.9&&abs(v)<23)heights[i]=0
   else if(u>2.9)heights[i]=min(heights[i],-.87*k)
  })
  for(const r of ruins)if(hypot(r.x-x,r.z-z)<180)dryPatch(r.x,r.z,17,0,10)
  // The lake shore runs under Eisenwall's tent and fire ring.
  for(const c of places)if(c.kind==='camp'&&hypot(c.x-x,c.z-z)<180)dryPatch(c.x,c.z,15,0,13)
 }
 // Ice is firm ground rather than a water mesh with a changed colour.
 stamp(-86,-1320,240,158,(i,u,v)=>{
  const d=hostMargin(u-86,v-1320)
  heights[i]=min(heights[i],.08+.018*min(0,d)**2)
 })
 // Erode any sudden steps where a river cut crosses a high ridge. Two
 // monotone scans bound the grade without modifying the lake or road level.
 const grade=1.10
 for(let i=side+1;i<heights.length;i++)
  heights[i]=min(heights[i],grade+min(heights[i-1],heights[i-side]))
 for(let i=heights.length-side-2;i>=0;i--)
  heights[i]=min(heights[i],grade+min(heights[i+1],heights[i+side]))
 // The Tor is a deliberate engineered earthwork. Its treads sit above
 // the final eroded heightfield, with the original beds at both approaches.
 stamp(0,-82,44,50,(i,u,v)=>{heights[i]=hill(u,v-82,heights[i])})
}
shape()

// Matched to the terrain index order (NW, SW, NE) and (NE, SW, SE).
export function bed(x,z){
 const u=(x+edge)*.5,v=(z+edge)*.5,a=floor(u),b=floor(v)
 if(a<0||a>=side-1||b<0||b>=side-1)return 0
 const i=a+b*side,dx=u-a,dz=v-b
 return dx+dz<=1
   ?heights[i]*(1-dx-dz)+heights[i+1]*dx+heights[i+side]*dz
   :heights[i+side+1]*(dx+dz-1)+heights[i+1]*(1-dz)+heights[i+side]*(1-dx)
}
// A triangle never exceeds its highest corner. Account for the pump
// platform and defer to exact tests where the Tor stairs replace the bed.
export function groundCeiling(x,z,r){
 if(bridgeAt(x,z,r)||abs(x)<4+r&&z+r>=-126&&z-r<=-32||r>12)return Infinity
 const a=floor((x-r+edge)*.5),b=floor((z-r+edge)*.5)
 const c=ceil((x+r+edge)*.5),d=ceil((z+r+edge)*.5)
 if(a<0||b<0||c>=side-1||d>=side-1)return Infinity
 let ceiling=0
 for(let j=b;j<=d;j++)for(let i=a+j*side,end=c+j*side;i<=end;i++)ceiling=max(ceiling,heights[i])
 return ceiling+1e-7
}
// Highest point of one terrain triangle inside a rectangle. The two
// coordinates share a budget of 1. Spend it first on the steeper uphill edge.
function triangleTop(a,b,c,x0,x1,z0,z1){
 if(x0+z0>1)return -Infinity
 if(b>=c){
  if(b>a)x0=min(x1,1-z0)
  if(c>a)z0=min(z1,1-x0)
 }else{
  if(c>a)z0=min(z1,1-x0)
  if(b>a)x0=min(x1,1-z0)
 }
 return a+(b-a)*x0+(c-a)*z0
}
// Tight version for the camera when the coarse cell ceiling is too high.
// Include the water and pump surface, bridge decks and both stair profiles.
export function groundPatchCeiling(x,z,r){
 let high=0
 const b=bridgeAt(x,z,r)
 if(b)high=max(high,crown(b,max(0,abs(b.ew?x-b.x:z-b.z)-r)))
 if(abs(x)<=2.91+r&&z+r>=-126&&z-r<=-88)high=max(high,descent(min(-88,z+r)))
 if(abs(x)<=3.96+r&&z+r>=-70&&z-r<=-32)high=max(high,ascent(max(-70,z-r)))
 const left=(x-r+edge)*.5,right=(x+r+edge)*.5,top=(z-r+edge)*.5,bottom=(z+r+edge)*.5
 for(let j=max(0,floor(top));j<=bottom&&j<side-1;j++)
 for(let i=max(0,floor(left));i<=right&&i<side-1;i++){
  const k=i+j*side,ne=heights[k+1],sw=heights[k+side]
  const x0=max(0,left-i),x1=min(1,right-i),z0=max(0,top-j),z1=min(1,bottom-j)
  high=max(high,triangleTop(heights[k],ne,sw,x0,x1,z0,z1),
   triangleTop(heights[k+side+1],sw,ne,1-x1,1-x0,1-z1,1-z0))
 }
 return high
}
export function ground(x,z){
 const b=bridgeAt(x,z)
 if(b)return crown(b,b.ew?x-b.x:z-b.z)
 if(z<=-88&&z>=-126&&abs(x)<2.91)return descent(z)
 if(z<=-32&&z>=-70&&abs(x)<3.96)return ascent(z)
 if(pump&&abs(x-pump.x-8)<8){
  const u=x-pump.x,v=abs(z-pump.z)
  if((u<=14&&v<=1.2)||(abs(u-12)<=1.2&&v<=8))return 0
 }
 return bed(x,z)
}
// Register once, after the final map positions are known and before the
// landscape bakes the tree transforms, cover, collisions and distant tiles.
export const clearings=[]
const foundations=regions().ruins
export function levelSite(x,z,r,apron=13){
 // Where two foundations meet, keep their shared grade at road level.
 const shared=foundations.some(p=>hypot(p.x-x,p.z-z)<r+apron+10)
 dryPatch(x,z,r,shared?0:max(0,bed(x,z)),apron)
 clearings.push({x,z,r})
}
export const water=(x,z)=>max(0,waterline-ground(x,z))
export const meadow=(x,z)=>field[index(x,z)]||0
export const mineral=(x,z)=>strata[index(x,z)]||0
// A single signed surface weight carries either the mineral bloom or the
// canopy occlusion. The shade follows steep banks without floating decals.
const canopy=new Uint8Array(side*side)
export const underCanopy=(x,z)=>(canopy[index(x,z)]||0)/255
export function canopyShade(x,z,size){
 const a=2*floor(x*.5),b=2*floor(z*.5),r2=12*size*size
 for(let v=b-2;v<=b+4;v+=2){
  let i=index(a-2,v)
  for(let u=a-2;u<=a+4;u+=2,i++){
   const f=1-((x-u)**2+(z-v)**2)/r2
   if(f>0)canopy[i]=max(canopy[i],f*255)
  }
 }
}
export function sample(x,z,target,topo,offset,cover){
 const i=index(x,z)
 target[offset]=x;target[offset+1]=heights[i]-.006;target[offset+2]=z
 topo[offset]=(heights[i-1]-heights[i+1])*.25;topo[offset+1]=(heights[i-side]-heights[i+side])*.25
 topo[offset+2]=(strata[i]||-canopy[i])/255
 if(cover){
  const k=offset/3*2
  cover[k]=field[i];cover[k+1]=province[i]
 }
}

let treeSurvey=null
export function surveyTrees(fn){treeSurvey=fn}
export function mapRelief(c,left,right,top,bottom,s){
 c.save()
 left=max(left,-LIMIT);right=min(right,LIMIT)
 top=max(top,-LIMIT);bottom=min(bottom,LIMIT)
 // Short scanline runs keep the full-sector view cheap on a low-end tablet.
 const jump=max(2,2*ceil(.86/s)),palette=['','#a5925822','#c4ad682e','#cab26844','#dabe7455','#dabe746b','#236679','#154557','#a18a4b69',...seams.map(o=>o.ink+'89')]
 for(let z=floor(top/jump)*jump;z<bottom;z+=jump){
  let start=left,ink=0
  for(let x=floor(left/jump)*jump;x<right+jump;x+=jump){
   const i=index(x,z),y=heights[i]
   const tone=x>=right?0:y<-.53?7:y<waterline?6:strata[i]>80?8+province[i]:field[i]>122?8:max(0,min(5,floor(y*.165)))
   if(tone===ink)continue
   if(ink){c.fillStyle=palette[ink];c.fillRect(start,z,x-start+.13/s,jump+.13/s)}
   start=x;ink=tone
  }
 }
 if(s>.86&&treeSurvey){
  c.beginPath()
  treeSurvey(left,right,top,bottom,(x,z,a)=>{
   const r=a*1.73
   c.moveTo(x+r,z);c.arc(x,z,r,0,PI*2)
  })
  c.fillStyle='#132929ba';c.fill()
  if(s>1.2){
   c.beginPath()
   treeSurvey(left,right,top,bottom,(x,z,a)=>{
    c.moveTo(x+a-.21,z-.33);c.arc(x-.21,z-.33,a,0,PI*2)
   })
   c.fillStyle='#52694f';c.fill()
  }
 }
 c.restore()
}
