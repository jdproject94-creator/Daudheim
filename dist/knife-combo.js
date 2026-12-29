// Choose once on commitment, never during rendering. Three cutting planes
// and two thrust entries give consecutive attacks of the same type room
// to differ. Track the next cutting side independently of thrust selection.
const strokes=[
 {plane:'level',roll:0},
 {plane:'descending',roll:-.47},
 {plane:'rising',roll:.26},
 {plane:'direct',roll:.05,reverse:true},
 {plane:'low',roll:-.21,reverse:true}
]
export const lightDuration=.55,recoverySpan=.34
export function lightAttacks(random=Math.random){
 let last,run=0,changes=0,nextDirection=-1
 let pending
 function choose(){
  // Discourage a long run of one family and break a mechanical ABAB loop.
  const choices=strokes.filter(s=>{
   if(!last)return true
   if(s===last)return false
   const same=s.reverse===last.reverse
   return same?run<2:changes<3
  })
  const pick=choices[Math.floor(random()*choices.length)]
  const same=last&&pick.reverse===last.reverse
  run=same?run+1:1
  changes=!last||same?0:changes+1
  last=pick
  // Start on the weapon side. The next cut comes back from the side
  // reached by this one. A thrust neither consumes nor resets the side.
  const direction=pick.reverse?0:nextDirection
  if(direction)nextDirection=-direction
  return {plane:pick.plane,reverse:!!pick.reverse,direction,duration:lightDuration,
   roll:(direction||1)*(pick.roll+(random()-.5)*.12),tempo:(random()-.5)*.048}
 }
 // Preview the next trajectory without committing a hit or skipping the
 // selected move when the player lets go.
 function next(){
  const stroke=pending||choose()
  pending=null
  return stroke
 }
 next.peek=()=>pending??=choose()
 return next
}

// One small record spans both attacks. Never retain a chain of past moves.
export function joinLights(a,b,start=.55){
 return {fromPoint:a.reverse,toPoint:b.reverse,fromRoll:a.roll||0,toRoll:b.roll||0,
  fromInward:a.direction===-1,toInward:b.direction===-1,
  blocked:a.impact===1,start,release:null}
}

export function prepareLight(blade,held,draw){
 if(blade.heavy)return
 if(held&&!blade.outgoing&&blade.phase>=.55&&blade.phase<.87){
  blade.outgoing=joinLights(blade,draw.peek(),blade.phase)
 }else if(!held&&blade.outgoing&&blade.outgoing.release==null){
  blade.outgoing.release=blade.phase
 }
}

// Carry the fractional frame across the boundary instead of sampling an
// empty weapon state between attacks. Only a live input authorizes a hit.
export function continueLight(blade,held,draw){
 if(!held||blade.heavy||blade.phase<1)return null
 return {...draw(),phase:blade.phase-1,incoming:blade.outgoing}
}

// Vary preparation and recovery while leaving the impact frame, the
// contact-window velocity and the input cadence alone.
export function lightPhase(u,tempo){
 if(!tempo)return u
 const t=u<.43?u/.43:(u-.43)/.57
 return u+tempo*Math.sin(Math.PI*t)**2
}
