// Distances in metres. Lift is applied during the swing, never to a planted sole.
export const stairClearance=.11
export const standDimensions={foot:5.88,landing:1.56,width:1.45}
const {abs,floor,min,max,cos,sin}=Math

// Local +Z follows the flight axis. 'dir' is the sign of the uphill run.
// Renderers read this same descriptor when building treads and landings.
export function stairFlight({x=0,edge,dir=-1,width,run,count,top,yaw=0,base,deck,rise,apron=0,deckWidth=width,surface='stone'}){
 if(top==null&&Number.isFinite(base)&&Number.isFinite(rise)&&rise>0){
  top=i=>base+(i+1)*rise
  deck??=base+count*rise
 }
 if(!Number.isFinite(x+edge+yaw+run+width+deckWidth+apron)||!(run>0&&width>0&&Number.isInteger(count)&&count>0)||
    abs(dir)!==1||deckWidth<=0||apron<0||typeof top!=='function')throw new TypeError('Invalid stair profile')
 const c=cos(yaw),s=sin(yaw)
 return {x,edge,dir,width,run,count,top,base,deck,yaw,c,s,apron,deckWidth,surface,
  centerAt:i=>edge+dir*run*(i+.5),
  worldAt(i,across=0){
   const dz=dir*run*(i+.5)
   return {x:x+c*across+s*dz,y:top(i),z:edge+c*dz-s*across}
  }}
}
export const south=stairFlight({edge:-32,width:3.725,run:.4,count:100,top:i=>{
 const j=i%25,y=floor(i/25)*4
 return j<20?y+(j+1)*.2+.016:y+4.014
}})
export const north=stairFlight({edge:-128,dir:1,width:2.82,run:.4,count:100,top:i=>{
 const j=i%25,y=floor(i/25)*4
 return j<5?y+.012:y+(j-4)*.2+.014
}})
export function timberFlight({x,y,z,blind,height}){
 const {foot,landing,width}=standDimensions
 const count=blind?14:11,run=(foot-landing)/count,rise=height/count
 return stairFlight({surface:'wood',x,edge:z+foot,width:.6565,run,count,base:y,deck:y+height,
  apron:2*landing,deckWidth:width,top:i=>y+(i+.5)*rise+.001})
}

function locate(f,x,z,baseY){
 const dx=x-f.x,dz=z-f.edge,across=dx*f.c-dz*f.s
 if(abs(across)>max(f.width,f.deckWidth))return null
 const u=(dz*f.c+dx*f.s)*f.dir/f.run
 if(u< -1.2/f.run||u>f.count+max(1.2,f.apron)/f.run||abs(across)>(u<f.count?f.width:f.deckWidth))return null
 // Look up elevated surfaces only at the actor's own level.
 if(f.deck!=null&&f.base!=null&&baseY!=null){
  const bed=f.base+(f.deck-f.base)*max(0,min(1,u/f.count))
  if(abs(baseY-bed)>.3)return null
 }
 const index=floor(u+1e-9),phase=max(0,u-index)
 const distance=max(0,-u,u-f.count)*f.run
 const y=index>=0&&index<f.count?f.top(index):index>=f.count?f.deck:null
 return {flight:f,index,phase,distance,center:f.centerAt(index),run:f.run,y}
}

// Build the registry once per world. Custom steps, curbs and platforms register
// here when authored. No per-foot scene raycasts or global mutable site list.
export function stairProfile(sites=[]){
 const flights=[south,north,...sites.map(site=>site.flight??timberFlight(site))]
 function footStairs(x,z,baseY){
  let closest=null
  for(let i=0;i<flights.length;i++){
   const hit=locate(flights[i],x,z,baseY)
   if(!hit)continue
   // A flight takes priority over a neighbouring approach or landing.
   if(hit.index>=0&&hit.index<hit.flight.count)return hit
   if(!closest||hit.distance<closest.distance)closest=hit
  }
  return closest
 }
 footStairs.register=description=>{
  const f=stairFlight(description)
  flights.push(f)
  return f
 }
 return footStairs
}
export const torStairs=stairProfile()
