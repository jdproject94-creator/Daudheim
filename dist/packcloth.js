import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'
import {badge} from './uniforms.js'
const cache=new Map()
export function packCloth(id,k,dye,accent){
 const key=id+k
 if(cache.has(key))return cache.get(key)
 const p=makeAtlas(96),{rect,line,pixel}=p,hide=0x45392c,tar=0x211e1b,raw=0x867255
 const shade=(c,g)=>new T.Color(c).multiplyScalar(g).getHex()
 const cloak=id==='bracken'||id==='loden'
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const warp=.41*x+.87*Math.sin(y*.17+x*.14),n=Math.sin(x*95+y*716)*.12
  const v=.77+.21*Math.sin(warp)+.11*Math.cos(2*warp)+n+.14*Math.cos(.26*y+.33*Math.sin(x*.4))
  pixel(x,y,shade(dye,v*(1-.33*Math.abs(x-48)/48)))
 }
 if(cloak){
  for(let x=0;x<96;x+=3){
   const end=51+x*53%43
   line(x,2,x-4,end,shade(dye,.45));line(x+1,2,x-3,end,shade(dye,1.37))
   if(id==='bracken')for(let y=10;y<91;y+=12)line(x,y,x-6,y+16,shade(x%2?dye:raw,.41+.35*Math.abs(Math.cos(x*y))))
  }
  line(0,78,46,89,accent);line(46,89,95,78,accent)
 }else{
  for(let x=0;x<96;x++){
   const y=30+Math.round(6*Math.sin(x*Math.PI/96))
   line(x,y,x,y+4,tar);pixel(x,y-1,raw)
   if(x%3)pixel(x,y-3,shade(raw,1.32))
  }
  for(let x of [16,72]){
   rect(x-2,0,12,91,tar);rect(x,0,8,90,hide);rect(x+1,2,1,84,raw)
   for(let y=8;y<89;y+=6)pixel(x+4,y,tar)
   rect(x-2,36,12,12,0x978772);rect(x,38,8,8,tar);rect(x+3,38,2,7,raw)
   for(let y=54;y<86;y+=8){rect(x+9,y,14,4,tar);rect(x+9,y,13,1,raw)}
  }
 }
 rect(38,8,20,20,tar);badge(p,k,41,11,14,accent)
 const mat=new T.MeshLambertMaterial({map:p.texture(),vertexColors:true,flatShading:true})
 mat.color.setScalar(1.38);cache.set(key,mat);return mat
}
