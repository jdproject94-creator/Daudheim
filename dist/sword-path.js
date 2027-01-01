import {commit,contact} from './sword-timing.js'

// Camera-space front fist (cm), bearing, elevation, edge roll (degrees).
// Gather close to centre before committing. Drive the hands before the
// point, then let the point carry past the hands while braking the hilt.
// Each pose also keys both arms (left then right) in degrees:
// wrist deviation, flexion, forearm rotation and elbow flexion.
// Interpolate inside these limits, including on a checked blow.
const rest=[0,5,-20,-49,27,57,-60,  0,-19,-63,85,  -4,5,-39,74],
 gather=[commit,7,-16,-44,26,53,-61,  -7,-10,-62,95,  -11,13,-44,82]
const home=[1,...rest.slice(1)]
const descending=[
 rest,
 gather,
 [0.245,30,-6,-38,61,40,-43,  -21,-6,-80,77,  -18,24,-49,85],
 [0.36,38,-4,-32,75,32,-28,  -27,-7,-80,66,  -19,27,-56,90],
 [0.47,40,-5,-31,81,27,-20,  -27,-11,-80,64,  -17,26,-57,94],
 [0.525,36,-6,-35,76,27,-20,  -27,-7,-80,70,  -15,23,-56,91],
 [0.568,21,-9,-50,48,26,-32,  -27,7,-80,76,  -15,19,-59,71],
 [contact,-4,-14,-61,3,8,-45,  -27,32,-80,62,  -27,18,-73,34],
 [0.653,-25,-19,-50,-24,8,-69,  -27,32,-65,98,  -27,13,-79,23],
 [0.72,-35,-22,-36,-43,6,-71,  -27,32,-53,131,  -27,6,-80,18],
 [0.8,-28,-22,-38,-40,12,-69,  -25,28,-41,131,  -27,3,-80,26],
 [0.893,-10,-20,-49,-11,38,-65,  -12,8,-47,103,  -15,-2,-62,51],
 [0.962,4,-19,-49,21,54,-54,  -1,-11,-55,87,  -5,-2,-48,69],
 home
]
const returning=[
 rest,
 gather,
 [0.255,-26,-13,-36,-32,30,-69,  -22,18,-47,131,  -24,11,-66,49],
 [0.36,-31,-13,-35,-44,20,-70,  -27,31,-40,131,  -27,7,-80,34],
 [0.48,-33,-15,-34,-46,15,-71,  -27,32,-42,131,  -27,6,-80,27],
 [0.54,-30,-16,-39,-41,12,-73,  -27,32,-45,128,  -27,8,-80,25],
 [0.576,-14,-17,-54,-23,13,-69,  -27,32,-50,94,  -27,10,-80,32],
 [contact,9,-14,-61,-4,7,-65,  -27,32,-61,60,  -27,15,-80,30],
 [0.66,35,-12,-46,40,16,-48,  -27,21,-80,61,  -26,26,-74,63],
 [0.72,38,-10,-32,73,19,-19,  -27,2,-80,70,  -19,26,-62,93],
 [0.795,35,-12,-31,79,20,-19,  -27,-7,-80,75,  -16,22,-53,100],
 [0.89,19,-18,-43,56,33,-42,  -17,-12,-80,83,  -10,15,-40,85],
 [0.967,6,-20,-47,30,54,-56,  -2,-20,-62,85,  -4,6,-40,77],
 home
]
// Drive from low left through the right shoulder. Align the positive X
// edge with the cross-blade component of travel through the target.
const rising=[
 rest,
 gather,
 [0.26,-22,-17,-37,-25,23,-70,  -21,19,-53,131,  -24,16,-66,50],
 [0.38,-27,-19,-36,-35,12,-78,  -26,30,-54,131,  -27,15,-79,32],
 [0.494,-29,-22,-38,-42,2,-66,  -27,32,-45,131,  -27,8,-80,23],
 [0.551,-24,-23,-45,-35,0,-49,  -27,32,-38,112,  -27,6,-80,25],
 [contact,-5,-15,-61,-2,10,-39,  -27,32,-75,59,  -27,13,-80,35],
 [0.66,19,-8,-56,27,22,-44,  -27,23,-80,66,  -20,19,-80,50],
 [0.734,33,-2,-43,50,32,-47,  -27,12,-80,70,  -13,26,-79,63],
 [0.8,32,-3,-40,53,36,-46,  -24,6,-80,72,  -12,27,-73,71],
 [0.88,16,-14,-46,39,47,-51,  -10,-7,-69,84,  -7,15,-56,77],
 [0.965,5,-19,-48,22,55,-53,  0,-14,-53,84,  -3,3,-53,75],
 home
]
// The pommel leads the lift. Turn the edge down before the drop.
const overhead=[
 rest,
 gather,
 [0.26,17,0,-46,25,73,-88,  -4,-31,-71,75,  -4,21,-48,66],
 [0.38,17,19,-38,15,95,-102,  -10,-32,-68,76,  2,22,-58,59],
 [0.494,15,29,-40,8,106,-105,  -16,-32,-69,73,  10,18,-64,49],
 [0.551,9,21,-49,2,77,-106,  -20,-20,-74,75,  -2,20,-78,41],
 [contact,3,-12,-62,-1,8,-106,  -27,21,-80,72,  -27,25,-80,23],
 [0.66,1,-23,-57,-2,-10,-106,  -27,32,-80,78,  -27,31,-80,26],
 [0.734,-2,-26,-52,-4,-16,-103,  -27,32,-80,85,  -27,32,-80,25],
 [0.8,-1,-24,-49,-3,-10,-100,  -24,32,-80,97,  -27,32,-80,29],
 [0.88,8,-21,-48,8,29,-82,  -11,8,-74,96,  -18,22,-61,64],
 [0.965,6,-20,-49,23,54,-61,  1,-14,-64,86,  -4,7,-47,74],
 home
]
const thrust=[
 rest,
 gather,
 [0.26,25,-23,-36,3,14,-96,  -5,5,-40,85,  -27,25,-80,92],
 [0.35,26,-23,-31,-11,9,-103,  12,4,-31,82,  -27,20,-80,109],
 [0.448,27,-23,-30,-12,9,-102,  15,6,-33,80,  -27,16,-80,108],
 [0.522,25,-21,-42,-11,8,-104,  9,13,-50,76,  -27,9,-80,74],
 [contact,17,-14,-62,-7,5,-95,  -5,25,-75,62,  -27,-2,-80,16],
 [0.655,17,-15,-62,-5,6,-95,  -7,26,-78,65,  -27,-1,-80,15],
 [0.718,17,-16,-60,-6,6,-98,  -6,23,-75,66,  -27,-2,-80,15],
 [0.81,20,-19,-50,-7,10,-99,  -4,18,-62,77,  -27,2,-80,32],
 [0.9,12,-21,-47,10,32,-69,  -6,9,-62,88,  -18,7,-62,60],
 [0.976,5,-19,-48,27,56,-52,  3,-13,-59,87,  -4,1,-46,74],
 home
]
// Close the guard by drawing both fists in and turning the point
// across the camera, leaving a sight line over the crossguard.
const block=[
 rest,
 [0.4,10,-12,-47,-12,37,-95,  -6,-12,-34,76,  -26,-3,-62,44],
 [0.76,16,1,-43,-39,4,-151,  15,-32,-26,67,  -27,-27,-80,27],
 [0.92,14,3,-40,-50,-13,-167,  15,-32,-35,88,  -27,-32,-80,40],
 [1,13,2,-41,-50,-13,-167,  15,-32,-37,89,  -27,-32,-80,38]
]
const cuts=[descending,returning,rising,overhead]
// Time-aware cubic interpolation. Stop at extrema, preserving impact speed
// through the centre key instead of easing to rest on every contact.
function slope(a,b,c,i){
 // Carry the lift into every branch at the same velocity.
 if(b===gather)return i===2?24:i===3?30:0
 if(!a||!c)return 0
 const l=(b[i]-a[i])/(b[0]-a[0]),r=(c[i]-b[i])/(c[0]-b[0])
 return l*r>0?2*l*r/(l+r):0
}
function sample(keys,u,out){
 let k=1
 while(k+1<keys.length&&keys[k][0]<u)k++
 const a=keys[k-1],b=keys[k],dt=b[0]-a[0],t=Math.min(1,Math.max(0,(u-a[0])/dt))
 for(let i=1;i<b.length;i++){
  out[i]=a[i]+(b[i]-a[i])*t*t*(3-2*t)+dt*t*(1-t)*((1-t)*slope(keys[k-2],a,b,i)-t*slope(a,b,keys[k+1],i))
 }
}

export {rest,block,cuts,thrust,sample}
export const guardOffset=8.7
// Trace the working edge 95 cm above the guard. Sample on the attack
// clock so slow frames visit the same points as fast ones.
const rad=Math.PI/180
export const sweeps=cuts.map(keys=>{
 const a=[],length=guardOffset+95
 return Array.from({length:15},(_,i)=>{
  const phase=contact+(i-6)*.005
  sample(keys,phase,a)
  const yaw=a[4]*rad,pitch=a[5]*rad,flat=length*Math.cos(pitch)
  return {phase,x:a[1]+flat*Math.sin(yaw),y:a[2]+length*Math.sin(pitch),z:a[3]-flat*Math.cos(yaw)}
 })
})
