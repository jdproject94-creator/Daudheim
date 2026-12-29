// Use real time for HUD messages. A new tape credit can reuse the same row
// while its predecessor is fading, so restart just that row's animation.
const hold=7000,fade=450
export const entryLifetime=hold+fade
export function showEntry(node){
 if(!node.animate)return
 for(const animation of node.getAnimations())animation.cancel()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 node.animate([{opacity:1},{opacity:0}],{delay:hold,duration:fade,easing:'ease-out',fill:'forwards'})
}
