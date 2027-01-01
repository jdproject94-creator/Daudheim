import {BARK_WIDTH,BARK_HEIGHT} from './cambium.js'
// Density follows the perimeter of the actual polygon, not a smooth cylinder.
// Wrap full stems at the seam. On a small taper use a narrower cut of bark.
const repeat=1.8
const girth=(r,n)=>2*n*r*Math.sin(Math.PI/n)
export function barkU(tile,f,r,n,phase,stem=false){
 const span=stem?1:Math.min(1,girth(r,n)/repeat)
 const u=span*f+(1-span)*phase
 return (tile+(.5+(BARK_WIDTH-1)*u)/BARK_WIDTH)/6
}
export function barkStep(length,r0,r1,n,stem=false){
 const width=girth((r0+r1)*.5,n)
 const metres=stem?Math.max(.48,width):Math.max(repeat,width)
 return Math.hypot(length,r1-r0)*(BARK_WIDTH-1)/(BARK_HEIGHT*metres)
}
