// Hardware is printed on a single shared plate. One hinged shell and
// one recessed pan, including the inside that's exposed after looting.
import * as T from './lib/three.module.min.js'
import {brush} from './pigment.js'
import {rng} from './sector.js'
const {min,max,abs,floor}=Math
let kit
function plate(){
 const data=new Uint8Array(128*128*4),r=rng(85811)
 const black=0x232622,iron=0x393d35,edge=0x89816a,brass=0xb39358
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const j=(y*128+x)*4,u=min(x,127-x),v=y<52?y:y>=112?y-112:y-52
  let c=0x69694d
  if(y<52){
   if(v<5||v>45||u<5)c=iron
   else if(v===5||v===45||u===5)c=edge
   else if(u>26&&v>7&&v<42)c=v===41?black:v===8?edge:0x57593d
   if(u>15&&u<22)c=u===16?edge:iron
   if(u>=14&&u<=23&&v>33){
    c=v===34||u===23?black:v===35||u===14?edge:brass
    if(u>=17&&u<=20&&v>37&&v<46)c=black
   }
   if(u>=44&&v>23&&v<30)c=v===29?edge:black
   if(u>=43&&u<=47&&v>21&&v<32)c=v===26?brass:iron
   if(u>50&&v>11&&v<20){
    c=0xb4aa88
    if(v>=14&&v<=17&&u%3&&x%7!==0)c=black
   }
  }else if(y<112){
   const l=min(v,59-v)
   if(u<5||l<4)c=iron
   else if(u<6||l===4)c=edge
   else if(u>=15&&u<=21)c=u===15?edge:iron
   else if(u>25&&l>8){
    const d=(u-26)%12
    c=d===0?edge:d===7?black:d<7?0x717158:0x50513b
   }
  }else{
   if(v<5||u<5||u>=15&&u<=21)c=iron
   if(v===5||v===14)c=edge
   if(u>=14&&u<=23&&v<10)c=u>15&&u<22&&v<8?black:brass
  }
  const seam=c===edge||c===iron
  if(seam&&r()<.18)c=0x79472d
  const wear=(r()-.5)*19+(r()<.03?24:0)-max(0,7-u)*2
  for(let i=0;i<3;i++)data[j+i]=min(255,max(0,floor((c>>(16-8*i)&255)+wear)))
  data[j+3]=255
 }
 const map=new T.DataTexture(data,128,128)
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 return brush(new T.MeshLambertMaterial({map,vertexColors:true,flatShading:true}),'prop')
}
function shell(lid){
 const p=[],uv=[],colors=[],ix=[]
 const ring=(w,d,y,k=.045)=>[[-w+k,y,d],[w-k,y,d],[w,y,d-k],[w,y,-d+k],[w-k,y,-d],[-w+k,y,-d],[-w,y,-d+k],[-w,y,d-k]]
 function vert([x,y,z],u,v,k){
  p.push(x,y,z+(lid?.27:0));uv.push((u+.5)/128,(v+.5)/128);colors.push(k,k,k)
 }
 function band(lo,hi,v,V,shade,lit){
  for(let i=0;i<8;i++){
   const j=(i+1)%8,a=p.length/3
   const u=i%2?0:i%4?28:0,U=i%2?4:i%4?99:127
   vert(lo[i],u,v,shade);vert(lo[j],U,v,shade)
   vert(hi[j],U,V,lit);vert(hi[i],u,V,lit)
   ix.push(a,a+1,a+2,a,a+2,a+3)
  }
 }
 function cap(loop,back,k){
  const a=p.length/3
  for(const pt of loop)vert(pt,63.5+pt[0]*134,81.5+pt[2]*108,k)
  for(let j=1;j<=6;j++)ix.push(a,a+(back?j+1:j),a+(back?j:j+1))
 }
 if(lid){
  const lo=ring(.472,.27,.001),rim=ring(.472,.27,.081),top=ring(.45,.25,.101)
  band(lo,rim,112,126,.64,.98);band(rim,top,126,127,1.12,1.2)
  cap(top,false,1);cap(lo,true,.47)
 }else{
  const lo=ring(.452,.25,.009),rim=ring(.467,.268,.38)
  const inner=ring(.441,.242,.38),floor=ring(.429,.23,.102)
  band(lo,rim,0,51,.64,1);band(rim,inner,0,4,1.21,.82)
  band(inner,floor,44,7,.51,.18);cap(floor,false,.25)
 }
 const g=new T.BufferGeometry()
 for(const [name,array,n] of [['position',p,3],['uv',uv,2],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(array,n))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}
export function caseModel(scene){
 kit??={paint:plate(),pan:shell(false),lid:shell(true)}
 const obj=new T.Group(),lid=new T.Mesh(kit.lid,kit.paint)
 obj.userData.coldPrintProtected=true
 lid.position.set(0,.38,-.27)
 obj.add(new T.Mesh(kit.pan,kit.paint),lid);scene.add(obj);obj.visible=false
 return {obj,lid}
}
