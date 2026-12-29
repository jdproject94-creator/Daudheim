// Normalized reload time drives the held rig, carried rifle and sound crossings.
// Empty reloads include the lock and slap. Attachment/skill modifiers change
// the spacing of events while keeping the recorded pitches natural.
export const talonDuration=2.8,talonTactical=1.68
// Preserve the hand/magazine contacts on the original clock. A partial
// reload enters just before the latch and leaves directly after the seat.
const offset=.5
export const talonTime=(phase,empty)=>empty?phase*talonDuration:offset+phase*talonTactical
const s=(t,a,b)=>{
 const x=Math.min(1,Math.max(0,(t-a)/(b-a)))
 return x*x*(3-2*x)
}
const pulse=(t,a,b,c,d)=>s(t,a,b)*(1-s(t,c,d))
// One animation clock for the gallery, player and carried mesh. The
// recoil of the whole rig outlasts the sliding face on the right side.
export const talonBrassTime=.016
export const talonTravel=age=>pulse(age,0,talonBrassTime,.022,.072)
export const talonStroke=6.4
// Receiver-local pivot for the locking gesture. Rotate the tab and paddle
// as a unit so the inner end stays seated as the glove rolls upward.
export function talonLever(out,lock){
 const a=-.28*lock,c=Math.cos(a),s=Math.sin(a),x=-.88,y=3.19
 out.angle=a;out.c=c;out.s=s
 out.dx=x*(1-c)+y*s
 out.dy=y*(1-c)-x*s
 return out
}
const pull=.24,notch=.53,latch=.84,slide=.87,insert=1.39,seat=1.74,slap=2.215,bolt=2.246,settle=2.68
export const talonCues=[
 [pull,'pull'],[notch,'lock'],[latch,'release'],[slide,'out'],
 [1.57,'in'],[seat,'seat'],[slap,'slap'],[bolt,'bolt'],[settle,'settle']
]
const tacticalCues=talonCues.filter(([at])=>at>=latch&&at<=seat)
 .map(([at,name])=>[at-offset,name])
tacticalCues.push([1.57,'settle'])
// Play the first crossed cue immediately. If a frame covers both the palm
// and bolt (or latch and slide), preserve their spacing on the audio clock.
// Never queue a backlog following a long stall.
export function playTalonReload(before,now,duration,play,empty=true){
 let first
 for(const [seconds,name] of empty?talonCues:tacticalCues){
  const phase=seconds/(empty?talonDuration:talonTactical)
  if(before<phase&&now>=phase){
   first??=phase
   play(name,1,Math.min(.04,(phase-first)*duration))
  }
 }
}
export function talonPose(phase,out={},empty=true){
 const t=talonTime(phase,empty)
 out.rack=empty?pulse(t,pull,.455,bolt,2.318):0
 out.lock=empty?pulse(t,.455,notch,slap,bolt):0
 out.carrier=out.rack
 out.magOut=pulse(t,slide,1.15,insert,seat)
 out.away=pulse(t,1.02,1.235,1.31,1.51)
 out.grasp=pulse(t,.56,latch,1.81,2.09)
 out.hook=empty?pulse(t,.015,pull,.56,latch):0
 out.palm=empty?pulse(t,1.81,2.09,2.34,settle):0
 out.strike=empty?pulse(t,2.10,2.33,settle,2.8):0
 out.brace=empty?pulse(t,0,.265,2.36,talonDuration):pulse(phase,0,.19,.81,1)
 out.tap=pulse(t,1.70,seat,1.78,1.89)
 out.shock=empty?pulse(t,slap,2.259,2.28,2.424):0
 return out
}
export const talonStages=[
 ['Lock',notch],['Strip',.986],['Seat',1.654],['HK slap',slap],['Release',2.34],['Ready',2.79]
].map(([label,t])=>[label,t/talonDuration])

export const tacticalStages=[['Strip',.986],['Seat',1.654],['Ready',2.17]]
 .map(([label,t])=>[label,(t-offset)/talonTactical])
