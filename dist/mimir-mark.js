// Registration in the 291 × 210 field of the supplied isolated insignia.
// The same paths are used by the full-size SVGs, decal bake and canvas signs.
const outline='M0 105C37 62 91 31 145.5 31S254 62 291 105C254 148 200 179 145.5 179S37 148 0 105ZM10 105C47 65 96 39 145.5 39S244 65 281 105C244 145 195 171 145.5 171S47 145 10 105Z'
const eclipse='M149 70A35 35 0 1 0 149 140C114 129 114 81 149 70Z'
const pupil='M145.5 62a43 43 0 1 0 0 86a43 43 0 1 0 0-86Z'
const ring='M145.5 21.5a83.5 83.5 0 1 0 0 167a83.5 83.5 0 1 0 0-167ZM145.5 29.5a75.5 75.5 0 1 0 0 151a75.5 75.5 0 1 0 0-151Z'
const arcs='M78.5 37A95 95 0 0 1 212.5 37L206 37A91.5 91.5 0 0 0 85 37ZM78.5 173A95 95 0 0 0 212.5 173H206A91.5 91.5 0 0 1 85 173ZM143.5 0h4v24h-4ZM143.5 186h4v24h-4Z'
const aperture='M4 105C41 64 94 35 145.5 35S250 64 287 105C250 146 197 175 145.5 175S41 146 4 105Z'
export function artwork(ink='#10203b',silver='#93a4b4'){
 const dial=Array.from({length:32},(_,i)=>{
  const r=i*Math.PI/16,d=i%4?1.22:2
  return [[68,-d],[68,d],[i%4?60:52,d],[i%4?60:52,-d]].map(([x,y],k)=>
   (k?'L':'M')+(145.5+x*Math.cos(r)-y*Math.sin(r)).toFixed(2)+' '+(105+x*Math.sin(r)+y*Math.cos(r)).toFixed(2)).join('')+'Z'
 }).join('')
 return [[arcs,silver],[ring+dial,silver,aperture],[outline,ink],[pupil+eclipse,ink],...(silver===ink?[]:[[eclipse,silver]])]
}
export function drawEye(ctx,ink,silver=ink){
 ctx.save();ctx.translate(0,14);ctx.scale(100/291,100/291)
 for(const [d,c,mask] of artwork(ink,silver)){
  ctx.save()
  if(mask)ctx.clip(new Path2D(mask))
  ctx.fillStyle=c;ctx.fill(new Path2D(d),'evenodd');ctx.restore()
 }
 ctx.restore()
}
