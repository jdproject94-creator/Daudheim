import {strike} from './blitz.js'
import {wunderNames} from './wunder-names.js'
// Immutable survey anchors stay in f.x/z. The active footprint is f.core.
// Position and pulse are functions of the saved play clock, even after sleep.
import {rng,safe,places,LIMIT,ease,torWunderClearance} from './sector.js'
import {ground,waterline} from './terrain.js'
const {sin,cos,max,min,abs,PI}=Math
const profiles=[
 // name              reach damage lift travel  rate   glow      smoke      advice
 [wunderNames[0], 5.8,15,0, 5.2,   1.32,0x80c4ff,0x7093a9,'Keep clear of the blue arcs.'],
 [wunderNames[1], 5.2,10,0, 5.8,    .72,0xff741e,0x563627,'Step back from the embers.'],
 [wunderNames[2], 6.4,21,3.72,6.8,    .49,0xb7a1ff,0x534b60,'Back away when the stones rise.'],
 [wunderNames[3], 4.9,16,0,   8.4, 1.58,0x80ffe4,0x5c989a,'Wait for the blue-green haze to pass.'],
 [wunderNames[4], 6.2,11,0,   7.7,  .59,0xbcd85e,0x9fba5a,'Stay clear of the moving mist.'],
 [wunderNames[5], 5.9,13,4.4, 8.8,  .43,0xf9dcaa,0x786451,'Give the funnel room to pass.'],
 [wunderNames[6], 6.5,20,0, 6.2,   1.13,0xb5beff,0x655578,'Move clear before the needles drop.'],
 [wunderNames[7], 7.4,22,4.8, 5.8,    .38,0xd6efff,0x949292,'Cross after the debris falls.']
].map(([name,radius,damage,impulse,drift,pitch,color,haze,hint])=>({name,radius,damage,impulse,drift,pitch,color,haze,hint}))

// Sculpt height, lobes, indentation, turn rate, metres per sculpt unit.
// Only the visible crown is scaled. The orbit, pulse and dangerous ground
// remain in world metres. The footprint is measured
// from the live core, never from the (possibly distant) survey pin.
// Patrol frequency is independent of the pulse clock. Keep enough time to
// read a warning before the needles fall or the debris surges.
const stride=[.64,.47,.54,.83,.49,.68,.61,.46]
const forms=[
 [28,6,.175,.055,.40],[21,3,.123,0,.41],[26,2,.112,-.16,.44],
 [24,2,.24,.26,.375],[19,5,.108,.046,.34],[32,3,.16,-.48,.40],
 [26,8,.126,.034,.43],[29,1,0,0,.39]
]
export function boundary(c,a,r=c.radius){
 return r*(1-c.indent*(1-Math.cos(c.lobes*(a-c.angle))))
}
export function clearance(c,x,z){
 const dx=x-c.x,dz=z-c.z
 return Math.hypot(dx,dz)-boundary(c,Math.atan2(dz,dx))
}
// Respect the existing village, bunkers, post perimeters and pilgrimage
// route even where the old pin cannot accommodate a full-sized Wunder.
function room(x,z){
 let r=min(LIMIT-max(abs(x),abs(z)),max(abs(x)-42,z-52,-98-z),
           max(z+45,Math.hypot(x,z+121)-111))
 for(const p of places)r=min(r,Math.hypot(p.x-x,p.z-z)-p.radius)
 return r-.65
}
export const surface=(x,z)=>max(waterline,ground(x,z))
// A closed path with analytic velocity. Slow turns alternate with long,
// accelerating passes. The detector and the wake can sample any past time.
function route(f,a,out,rate){
 const r=f.offset?.56*f.drift:f.drift
 const u=sin(a)*r,v=(.34*sin(2*a+.38)+.12*cos(a))*r+f.offset
 out.x=f.x+u*f.tx-v*f.tz;out.z=f.z+v*f.tx+u*f.tz
 if(rate!==undefined){
  const du=cos(a)*r*rate,dv=(.68*cos(2*a+.38)-.12*sin(a))*r*rate
  out.vx=du*f.tx-dv*f.tz;out.vz=dv*f.tx+du*f.tz
 }
 return out
}
export function position(f,time,out,velocity=true){
 if(!f.drift){out.x=f.x;out.z=f.z;out.vx=out.vz=0;return out}
 const q=f.phase+time*f.stride,b=3*q+f.phase*.83
 const a=q+.245*sin(2*q)+.079*sin(b)
 return route(f,a,out,velocity?f.stride*(1+.49*cos(2*q)+.237*cos(b)):undefined)
}
export function advance(f,time){
 const c=f.core
 position(f,time,c)
 c.y=surface(c.x,c.z)
 c.angle=f.phase+time*c.turn
 if(c.kind===0){
  const hit=strike(c,time,c.blitz??={})
  // Keep the foot of the bolt inside even the moving notches of the field.
  const span=Math.hypot(hit.dx,hit.dz)
  const reach=.93*boundary(c,Math.atan2(hit.dz,hit.dx))
  if(span>reach){hit.dx*=reach/span;hit.dz*=reach/span}
  hit.yGround=surface(c.x+hit.dx,c.z+hit.dz)
 }
 const profile=profiles[c.kind]
 if(c.kind>=6){
  const u=(time*f.speed*.51+f.phase)%1
  c.beat=u
  c.pulse=ease(.47,.65,u)*(1-ease(.8,.98,u))
  c.warn=ease(.16,.44,u)*(1-ease(.47,.65,u))
  c.radius=1.35+c.pulse*(c.peak-1.35)
  c.damage=Math.round(6+c.pulse*(profile.damage-6))
  c.impulse=profile.impulse*c.pulse
 }
 return c
}
export function survey(land,phys){
 const point={}
 function passable(f,steps){
  for(let j=0;j<steps;j++){
   const {x,z}=route(f,j*2*PI/steps,point)
   if(max(abs(x),abs(z))>=LIMIT-2||safe(x,z)||land.indoors?.(x,z)||phys?.blocked(x,z,.42))return false
  }
  return true
 }
 land.fields.forEach((f,key)=>{
  const seed=Math.imul(key+1,0x9e3779b1)^0x5f3759df
  const rand=rng(seed)
  // Preserve the three original survey identities and the western Webb.
  const roll=f.variant+3*(key<3?0:key===3?1:Math.floor(rand()*3))
  // Preserve the seeded survey sequence, artifact family and key at every
  // anchor. Retired heat rolls become Kiln, the last pulse is Rekrut.
  const kind=roll===7?1:roll===8?7:roll
  const profile=profiles[kind]
  f.name=f.phenomenon=profile.name;f.offset=0
  f.phase=rand()*PI*2;f.speed=(.78+.39*rand())*([.53,.23,.36][f.variant])
  f.stride=stride[kind]*(.9+.18*rand())
  f.drift=profile.drift
  const [height,lobes,indent,turn,crownScale]=forms[kind]
  const space=f.torBoundaryPrevious?min(room(f.x,f.z),Math.hypot(f.x,f.z)-torWunderClearance):room(f.x,f.z),peak=min(profile.radius,space-.78)
  f.drift=min(f.drift,max(0,space-peak)/1.32)
  f.core={...profile,x:f.x,z:f.z,variant:f.variant,kind,pulse:1,beat:0,key,
   height:height*crownScale,crownScale,lobes,indent,turn,peak,radius:peak,warn:0,drift:f.drift,vx:0,vz:0}
  // Prefer routes that miss structures and tree trunks. Retain the same
  // origin and id even if a new prop forces a shorter orbit.
  if(f.drift){
   let angle=rand()*PI*2,found=false
   // When a trunk sits at the anchor itself, try a tighter off-center
   // pass inside the same safety envelope before shortening the route.
   for(let i=0;i<36;i++,angle+=2.4){
    f.offset=i%12>=4?.69*f.drift:0
    f.tx=cos(angle);f.tz=sin(angle)
    if(passable(f,84)){found=true;break}
    if(i%12===11&&i<35)f.drift*=.7
   }
   // If a trunk or ruin occupies the pin, move a tight circuit radially
   // away from it. The complete route remains inside the surveyed clearance.
   if(!found){
    const limit=min(space-peak,profile.drift*1.2)
    for(let i=0;i<32;i++,angle+=2.4){
     f.tx=cos(angle);f.tz=sin(angle)
     f.offset=limit*(.74-.1*(i%3));f.drift=(limit-f.offset)*1.55
     if(passable(f,56)){found=true;break}
    }
    // Future map edits could obstruct every route. Keep the original
    // pin in that case instead of sending the field through a building.
    if(!found)f.offset=f.drift=0
   }
   f.core.drift=f.drift
  }
  advance(f,0)
  f.reach=peak+f.offset+f.drift*(f.offset?.62:1.11)
  f.bearing=key===0||rng(Math.imul(key+1,0x5bd1e995)^0x9315bfa6)()<.24
 })
}
