// Use the same monotonic clock for the input pulse and the painted frame.
// Slot taps may begin and end between frames, even when the item did not change.
export function beltVisibility(){
 let owner,previous,last=-Infinity
 return function visibility(p,nowMs,selecting=false,pinned=false,pickedAt=-Infinity,aiming=false){
  const held=p.consume?.item||p.tool||p.gear?.[p.gun]||p.gun
  if(owner!==p){owner=p;last=-Infinity}
  else if(held!==previous)last=nowMs
  previous=held
  last=Math.max(last,pickedAt)
  if(pinned)return 'pinned'
  if(aiming||p.ads>.02||p.opticZoom>.02)return 'aim'
  return selecting||nowMs-last<1650?'open':'quiet'
 }
}
