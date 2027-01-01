// Mix the actual canopy, shoreline and room the listener occupies. The
// sound engine owns the stereo loops and interpolates between gain targets.
import {ease,inTor,rng} from './sector.js'
import {biome} from './biomes.js'

const {min,max,floor,exp,sin,cos,PI}=Math
const bankRadii=[1.6,4,7,10,14]
const directions=Array.from({length:10},(_,i)=>[sin(i*PI/5),cos(i*PI/5)])
function shore(x,z,depthAt){
 if(depthAt(x,z)>.012)return 1
 for(const r of bankRadii){
  for(const [a,b] of directions){
   if(depthAt(x+a*r,z+b*r)>.035)return (1-r/17)**1.23
  }
 }
 return 0
}

// forest.js packs six floats per tree into 32 m cells shared with physics.
// Weight trunks by proximity to keep the mix continuous across cell edges.
// When a call is due, choose the canopy closest to a random point in a
// 16–36 m annulus. Never place a caller on empty ground or follow the player.
function woods(x,z,trees,perch,random){
 const radius=perch?36:24
 const angle=perch?random()*PI*2:0,distance=perch?16+20*random():0
 const tx=x+distance*sin(angle),tz=z+distance*cos(angle)
 let density=0,best=Infinity
 for(let i=floor((x-radius)/32);i<=floor((x+radius)/32);i++){
  for(let j=floor((z-radius)/32);j<=floor((z+radius)/32);j++){
   const cell=trees.get(i+j*2048)
   if(!cell)continue
   for(let k=0;k<cell.length;k+=6){
    const u=cell[k],v=cell[k+1],scale=cell[k+3],d2=(u-x)**2+(v-z)**2
    if(d2<24*24)density+=scale*(1-d2/(24*24))
    if(!perch||d2<16*16||d2>36*36||scale<.73)continue
    const diff=(u-tx)**2+(v-tz)**2
    if(diff<best){
     best=diff
     perch.x=u;perch.z=v;perch.y=cell[k+2]+min(8,6.9*scale)
    }
   }
  }
 }
 return ease(1,16,density)
}

const chasing=m=>m.active&&m.hp>0&&m.chase&&m.distance<46
export function habitat(sound,trees,wild,depthAt,random=rng(0x8f042)){
 const mix={forest:0,wind:0,inn:0,rain:0,night:0,water:0}
 let previous,wasPit=false,elapsed=0,clock=0,nextCall=0
 return function update(p,dt,room,covered=false,doors){
  const pit=!!p.inMessel,reset=p!==previous||pit!==wasPit
  elapsed+=dt
  // A short shot can begin and finish between two canopy samples.
  if(p.kick>0){nextCall=max(nextCall,clock+elapsed+8);sound.stopChatter?.()}
  if(!reset&&elapsed<.3)return
  previous=p;wasPit=pit
  // Travel, load and first spawn should establish the new target immediately.
  // A stalled frame can issue at most one call and never a backlog.
  const blend=reset?1:1-exp(-elapsed/.58)
  clock+=elapsed;elapsed=0
  if(reset)nextCall=clock+12+random()*17
  const c=p.climate
  // Crossfade existing stereo beds by exposure to the horizon. Keep the
  // canopy and shoreline measurements local, even in the transition belt.
  const {n,s,w,e,r}=biome(p.x,p.z)
  const exposed=e*.19+n*.24+s*.11
  const life=1-(.97*n+.94*s+.68*w+.74*e)*ease(630,1180,r)
  const rain=pit?.85:c.rain,wind=pit?.66:c.wind+((1-c.wind)*exposed-.085*w*c.wind)*(1-c.rain)
  const day=pit?0:ease(.12,.79,c.light)
  const tension=p.alert>.16||p.hurt>0||p.kick>0||p.emission||p.boss||p.hazard||wild.list.some(chasing)
  const outside=!pit&&!room
  const calm=outside&&life>.25&&day>.72&&!p.opening&&!p.scene&&p.hp>0&&!tension&&!wild.flockNear&&
   !inTor(p.x,p.z,8)&&rain<.24&&c.storm<.12&&c.pale<.48&&c.ashfall<.55
  // Share the existing call clock. Clear daylight replaces a solitary call
  // with a short exchange, never an extra loop on top of a wildlife alarm.
  const chatter=calm&&c.weather==='Clear'&&c.light>.8&&c.rain===0&&c.ashfall===0&&c.pale<.1
  if(!chatter||reset)sound.stopChatter?.()
  if(!calm)nextCall=max(nextCall,clock+8)
  const perch=calm&&clock>=nextCall?{}:null
  const canopy=outside?woods(p.x,p.z,trees,perch,random):0
  const bank=outside?shore(p.x,p.z,depthAt):0
  if(perch){
   if(canopy>.12&&perch.x!==undefined){
    // Ambient calls never touch wildlife.crows, alert AI or trigger flight.
    const level=life*(.13+.07*random())
    if(chatter&&sound.chatter)sound.chatter(perch,level)
    else sound.crow?.(perch,level,.9+.18*random(),false)
    nextCall=clock+(23+40*random())/life
   }else nextCall=clock+6+random()*6
  }
  const clear=pit?0:(1-.83*rain)*(1-.54*c.ashfall)*(1-.72*c.pale)
  const quiet=tension?.54:1
  const forest=p.emission?0:canopy*(.17+.83*day)*clear*quiet*life
  const night=outside&&!p.emission?(1-day)*(.46+.38*canopy+.16*bank)*clear*quiet*life:0
  let inn=!pit&&room?.name==='The Ninth Horn'?quiet:0
  // Hear a little of the bar at its landing. Blend with the actual opening.
  if(doors&&!pit&&!room)for(const door of doors){
   if(door.room.name!=='The Ninth Horn')continue
   const distance=Math.hypot(p.x-door.x,p.z-door.z)
   inn=quiet*(1-ease(.2,5,distance))*(.056+.58*door.amount)
  }
  // A roof damps rain more than wind. Full interiors muffle both.
  // Exposed air loses strength under trees. Leaves move more as the
  // front builds. Retain both recording clocks through gradual changes.
  const air=(.28+.72*wind)*(1-.34*canopy)*(room?.14:covered?.73:1)
  const drops=rain*(room?.28:covered?.46:1)
  mix.forest+=blend*(forest*(.66+.34*wind)-mix.forest)
  mix.wind+=blend*(air-mix.wind)
  mix.inn+=blend*(inn-mix.inn)
  mix.rain+=blend*(drops-mix.rain)
  mix.night+=blend*(night-mix.night)
  mix.water+=blend*(bank*(1-.4*rain)-mix.water)
  sound.habitat?.(mix)
 }
}
