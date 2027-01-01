import {roadDistance} from './wayprint.js'
import {bridgeAt} from './hydrology.js'
import {frozenHost} from './biomes.js'
// Contact-time sampling only. Use the movement and terrain data, never a
// renderer raycast, so LOD, indoor visibility and NPC hydration don't matter.
import {ground,meadow,mineral,waterline} from './terrain.js'
import {verge,sites,ease,roadZ} from './sector.js'
import {torStairs} from './stair-profile.js'
import {insideIntake,monument} from './monument.js'
import {sanctuary} from './tor-profile.js'

const {abs,max,sin}=Math
const pump=sites.find(a=>a.id==='pump'),depot=sites.find(a=>a.id==='depot')

function laneDistance(x,z){
 if(x*x+z*z>210*210)return roadDistance(x,z)
 if(z<=-154||z>=-30.9||abs(x)>60)return verge(x,z)
 // The visible central road straightens at the Tor and disappears under
 // the earthworks. Keep the crossroad through the northern approach.
 const bend=1-ease(-154,-126,z)+ease(-34,-32,z)
 const lane=abs(x-.41*sin(.212*z)-bend*ease(52,175,-z)*46*sin(.024*z))
 const bury=7*ease(30.9,33,-z)*(1-ease(89,96,-z))*(1-ease(36,42,abs(x)))
 return (z< -82.5?Math.min(lane,abs(z-roadZ(x,-1))):lane)+bury
}

// platform is the body's current support offset, never its jump height.
export function stepSurface(land,x,z,climate,platform=0,inMessel=false,depth){
 // The painted stone survey pad is present on both sides of the crossing.
 if(max(abs(x),abs(z-(inMessel?0:sanctuary.z)))<monument.entry)return 'stone'
 if(inMessel&&platform>=280&&z> -155)return 'metal'
 if(inMessel)return insideIntake(x,z)?'metal':'gravel'
 if(bridgeAt(x,z))return 'wood'
 if(frozenHost(x,z))return 'powder'
 const room=land?.indoors?.(x,z)
 if(room)return room.surface??'wood'
 const y=ground(x,z)
 const hit=(land?.footStairs??torStairs)(x,z,y+platform)
 if(hit?.y!=null&&hit.index>=0&&hit.distance<=hit.flight.apron)
  return hit.flight.surface
 if(platform>0)return 'wood'
 // Tor thresholds have five planks beyond the room bounds.
 if(abs(x)<24&&abs(z)<32){
  const porch=land?.indoors?.(x+Math.sign(x)*1.07,z)
  if(porch?.ridge&&abs(x-porch.doorX)<1.07&&abs(z-porch.doorZ)<1.04)return 'wood'
 }
 // Timber crosswalk over the Brunnenwerk intake, and the trading yard
 // slab with its single boarded aisle. Dimensions match lodges.js.
 const u=x-pump.x,v=abs(z-pump.z)
 if(u>=2.11&&u<=14&&v<=1.206||abs(u-12)<=1.203&&v<=8.02)return 'wood'
 const dx=abs(x-depot.x),dz=z-depot.z
 if(dx<10.74&&abs(dz)<10.6)return dx<1.52&&abs(dz-4.85)<2.985?'wood':'stone'
 if((depth??(waterline-y))>.012)return 'water'
 if(y<waterline+.08)return 'mud'
 const lane=laneDistance(x,z)
 const wet=max(climate?.rain||0,climate?.damp||0,climate?.puddles||0)
 // A fine dusting leaves the underlying texture audible. A heavy, settled
 // cover muffles open ground, but clears in wind and washes out in rain.
 const powder=wet<.32&&climate?.powder*(1-.5*(climate?.erosion||0))>.46
 if(lane<4.3){
  if(powder)return 'powder'
  if(wet>.42&&(lane>=2.2||abs(lane-1.04+.18*sin(.34*z+.7))<.34))return 'mud'
  return lane<2.2?'gravel':'dirt'
 }
 const sx=ground(x+1,z)-ground(x-1,z),sz=ground(x,z+1)-ground(x,z-1)
 if(sx*sx+sz*sz>.49||mineral(x,z)>=120)return 'stone'
 if(powder)return 'powder'
 if(meadow(x,z)>47)return 'grass'
 return wet>.52?'mud':'dirt'
}
