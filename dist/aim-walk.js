// Aim Walk Alt 3, sampled at the original 30 Hz. One two-step cycle.
// Fold the transverse channels into roll and eye relief to retain zero.
// Values are in millimetres and milliradians.
const x=[0.0,0.493,1.216,1.938,2.561,3.142,3.642,3.878,3.686,3.248,2.583,1.814,1.045,0.334,-0.017,-0.405,-1.179,-2.026,-2.848,-3.545,-3.945,-4.02,-3.825,-3.348,-2.661,-1.869,-1.078,-0.347]
const y=[0.0,-0.374,-1.074,-1.841,-2.435,-2.996,-3.556,-3.773,-3.349,-2.402,-1.592,-0.737,0.092,0.826,0.915,0.844,-0.056,-1.092,-2.128,-3.043,-3.729,-4.021,-3.742,-3.128,-2.409,-1.613,-0.817,-0.117]
const z=[0.0,0.034,0.068,0.103,0.137,0.171,0.187,0.202,0.193,0.184,0.175,0.166,0.157,0.148,0.139,0.13,0.121,0.112,0.103,0.094,0.085,0.076,0.067,0.055,0.043,0.03,0.018,0.005]
const yaw=[-0.0,-0.707,-1.467,-2.2,-2.829,-3.273,-2.965,-2.278,-1.882,-1.536,-1.221,-0.905,-0.59,-0.284,-0.0,0.756,1.335,1.913,2.409,2.732,2.514,2.002,1.582,1.212,0.958,0.742,0.526,0.311]
const pitch=[-0.0,-0.64,-1.322,-1.984,-2.561,-2.99,-2.911,-2.338,-1.691,-0.363,0.273,0.827,1.319,1.766,1.798,1.546,0.641,-0.398,-1.369,-2.074,-2.011,-1.49,-0.93,-0.435,-0.196,-0.025,0.097,0.191]
const roll=[-0.0,-0.069,-0.139,-0.208,-0.295,-0.412,0.004,-0.958,-7.047,-11.983,-11.587,-9.716,-7.091,-4.431,0.209,-4.669,-7.185,-9.607,-11.268,-11.497,-7.206,-0.415,6.82,11.343,10.359,7.594,4.19,1.29]

function sample(track,i,t){
 const a=track[i],b=track[(i+1)%28]
 const d=(b-track[(i+27)%28])*.5,e=(track[(i+2)%28]-a)*.5
 return a+(b-a)*t*t*(3-2*t)+t*(1-t)*(d*(1-t)-e*t)
}
export function aimWalk(mount,sight,dt,frame,gain,strafe){
 const i=Math.floor(frame),t=frame-i
 const lift=sample(y,i,t)+.8*sample(pitch,i,t)+sample(z,i,t)
 const bank=sample(roll,i,t)+1.5*sample(x,i,t)-sample(yaw,i,t)
 // A centred post alone does not keep the rear of the receiver steady.
 // Cushion short peaks in the clip and limit bank at the cheek weld.
 const response=1-Math.exp(-dt/.055)
 sight.depth+=(gain*.00015*lift-sight.depth)*response
 sight.roll+=(gain*.0002*bank-sight.roll)*response
 mount.position.z+=sight.depth
 mount.rotation.z+=sight.roll-.020*Math.tanh(1.35*strafe)
}
