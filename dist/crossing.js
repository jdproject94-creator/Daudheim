import {steps} from './gate-walk.js'
import {monument,gapToStone} from './monument.js'
import {sanctuary} from './tor-profile.js'
import {ground,water} from './terrain.js'
import {warningLeft} from './emission.js'
import {LIMIT,roadX,safe,places} from './sector.js'

const {abs,hypot,max,min,sin,cos}=Math
export const stone={x:sanctuary.x,z:sanctuary.z,w:monument.apron*2,d:monument.apron*2,y:-.25,h:monument.height+.25,name:'Messel Obelisk'}
export function atStone(p){
 const dx=abs(p.x),dz=abs(p.z-(p.inMessel?0:stone.z))
 const gap=gapToStone(dx,dz)
 return {near:gap<3.8,approaching:gap<16,strength:max(0,min(1,(33-gap)/32))}
}
// The survey frame still blocks the four sides. Only commit at the two
// stair mouths, on an inward ground contact, before collision cancels it.
export function entersStone(p,dx,dz,r=.315){
 if(!dz||p.hp<=0||p.opening||p.scene||p.skin||p.consume||p.fall||p.swap||
    p.rim||p.hoist||p.y>0||p.vy)return false
 const x=p.x-stone.x,z=p.z-(p.inMessel?0:stone.z)
 if(z*dz>=0||abs(z)<steps.edge||abs(z+dz)>steps.edge+r+.0001)return false
 const u=max(0,min(1,(abs(z)-steps.edge-r)/abs(dz)))
 return abs(x+dx*u)<=steps.width-r
}
// The pit is a separate cordon. Never query Daudheim's walls, water or AI here.
export function perimeter(walls){
 function blocked(x,z,r=.315){
  if(max(abs(x),abs(z))+r>18)return true
  for(const w of walls)if(abs(x-w.x)<w.w/2+r&&abs(z-w.z)<w.d/2+r)return true
  return false
 }
 return {blocked,move(p,dx,dz,r){
  if(!blocked(p.x+dx,p.z,r))p.x+=dx
  if(!blocked(p.x,p.z+dz,r))p.z+=dz
 }}
}
// A legacy position can now be in the middle of a lake. Start with fine
// steps around the saved feet, then search a wider radius around the original location.
// Accept only firm, unobstructed ground outside a Wunder's full sweep.
function drySpot(q,phys,fields,r=.49,visible=false){
 for(let i=1;i<=1600;i++){
  const d=i<=600?i*.066:39.6+(i-600)*.19
  const x=q.x+cos(i*2.399963)*d,z=q.z+sin(i*2.399963)*d
  if(max(abs(x),abs(z))>LIMIT-1||water(x,z)>0||phys.blocked(x,z,r))continue
  if(visible&&!phys.clear(q,{x,z}))continue
  const y=ground(x,z)
  if(abs(ground(x+1,z)-y)>.48||abs(ground(x-1,z)-y)>.48||
     abs(ground(x,z+1)-y)>.48||abs(ground(x,z-1)-y)>.48)continue
  if(fields.some(f=>abs(f.x-x)<16&&hypot(f.x-x,f.z-z)<(f.reach||f.r||4)+1.3))continue
  return {x,z}
 }
}
export function relocate(p,phys,legacy,fields=[]){
 if(gapToStone(p.x,p.z-stone.z)<.35)Object.assign(p,{x:0,z:stone.z+monument.entry+.4,y:0,yaw:0,pitch:.24})
 const unsafe=legacy&&(water(p.x,p.z)>.03||fields.some(f=>f.previous&&hypot(p.x-f.x,p.z-f.z)<(f.reach||f.r||4)+.5))||fields.some(f=>f.torBoundaryPrevious&&hypot(p.x-f.x,p.z-f.z)<(f.reach||f.r||4)+.5)
 // A fitting newly occupying a saved position can be closer to an
 // exterior wall than to the aisle. Stay on the same side of the wall.
 const world=phys.worldBlocked||phys.blocked
 const fitting=!unsafe&&phys.worldBlocked&&phys.blocked(p.x,p.z,.315,p.y,1.22)&&!world(p.x,p.z,.315,p.y,1.22)
 if(!unsafe&&!fitting&&!world(p.x,p.z,.32,p.y,1.22))return
 const aisle=fitting&&drySpot(p,phys,fields,.32,true)
 Object.assign(p,aisle||drySpot(p,phys,fields)||{x:0,z:-23},{y:0,vy:0})
}
// Stashes keep their IDs and contents. Do not run player-specific recovery
// on the separate Messel floor when a checkpoint was made inside the pit.
export function recoverBanks(p,phys,fields){
 const cache=p.cacheState
 const sites=[p.bivouac,cache?.air,cache?.husk,cache?.after,...(cache?.stashes||[]),
  p.event?.id==='box'&&p.event,...Object.values(p.boltFinds||{})]
 for(const q of sites){
  if(!q||!Number.isFinite(q.x)||!Number.isFinite(q.z))continue
  if(water(q.x,q.z)<=.08&&!phys.blocked(q.x,q.z,.315,0,.61))continue
  const spot=drySpot(q,phys,fields,q===p.bivouac?1.1:.42)
  if(!spot)continue
  if(p.pin&&hypot(p.pin.x-q.x,p.pin.z-q.z)<.1)Object.assign(p.pin,spot)
  Object.assign(q,spot)
 }
}
// A crossing from Earth samples the playable surface, not a list of portals.
// Avoid pitching a player into a lake, an anomaly core or a closed building.
export function landing(p,land,phys,random=Math.random){
 const [lx,lz]=(p.lastLanding||'').split(',').map(Number)
 const avoid=[...land.dens,...land.wildSites,...land.fields,...land.ruins]
 const storm=!!warningLeft(p.elapsed)
 const open=(x,z)=>{
  if(abs(x)>LIMIT-48||abs(z)>LIMIT-48||hypot(x,z)<155||hypot(x-lx,z-lz)<135||safe(x,z)!==storm)return false
  if(land.indoors(x,z)||phys.blocked(x,z,.98)||water(x,z)>.001)return false
  const y=ground(x,z)
  for(const [a,b] of [[1.7,0],[-1.7,0],[0,1.7],[0,-1.7]]){
   if(abs(ground(x+a,z+b)-y)>.5||water(x+a,z+b)>.03||phys.blocked(x+a,z+b,.43))return false
  }
  return !avoid.some(o=>hypot(x-o.x,z-o.z)<max(31,(o.radius||o.r||0)+9))
 }
 // Messel pauses the front. A random exposed landing during the last
 // pulses would give no time to react. Keep the same terrain, collision,
 // hazard and repeat-landing checks, sampling inside guarded outposts.
 if(storm){
  const first=Math.floor(random()*places.length)
  for(let i=0;i<places.length;i++){
   const a=places[(first+i)%places.length]
   if(a.radius<10)continue
   const phase=random()*2*Math.PI
   for(let j=0;j<32;j++){
    const angle=phase+j*2.4,r=a.radius*(.46+.10*(j%4))
    const x=a.x+r*cos(angle),z=a.z+r*sin(angle)
    if(open(x,z))return {x,z}
   }
  }
  return null
 }
 for(let i=0;i<480;i++){
  const z=Math.round((random()*2-1)*(LIMIT-54))
  const x=Math.round(i%2?roadX(z,Math.floor(random()*13)-6)+(random()-.5)*7:(random()*2-1)*(LIMIT-54))
  if(open(x,z))return {x,z}
 }
 // Even a badly congested sector or failing RNG must have a valid landing.
 for(let j=0;j<12;j++)for(let z=-1200;z<1300;z+=29){
  const x=roadX(z,j-6)
  if(open(x,z))return {x:Math.round(x*100)/100,z}
 }
 return null
}

