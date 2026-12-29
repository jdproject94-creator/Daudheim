// The pose clock is independent of cover duration. Reversals start at the
// current point on the same track, with the same travel time in either direction.
export function advanceDuck(m,lower,dt){
 const step=dt/.65
 const phase=lower?Math.min(1,m.duckPhase+step):Math.max(0,m.duckPhase-step)
 m.duckPhase=phase
 m.duck=phase*phase*(3-2*phase)
}

// Movement is the resolved 0..1 walking blend, not requested steering.
// A tactical cover probe supplies only a duck value and represents a stop.
export function kneeWeight(duck=0,walk=0){
 const w=Math.max(0,Math.min(1,walk/.65))
 return duck*(1-w*w*(3-2*w))
}

export function postureDrop(duck=0,walk=0){
 return .30*duck+.15*kneeWeight(duck,walk)
}
