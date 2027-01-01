// Mimir's orthographic FT-12 survey. Metres east and south, north up.
// The background has no knowledge of people, targets or visited cells.
import {LIMIT,ease} from './sector.js'
import {bed,waterline,dryBed,underCanopy,meadow,mineral,surveyCrowns} from './terrain.js'
import {biome,frozenHost} from './biomes.js'
import {finishSteps} from './loading-steps.js'

const {min,max,floor,ceil,sqrt}=Math
let raster
function* relief(){
 // Sample the centre of every two-metre terrain cell. Only the colour
 // sheet survives loading. Contours use the original mesh at draw time.
 const n=LIMIT,sheet=document.createElement('canvas')
 sheet.width=sheet.height=n
 const ctx=sheet.getContext('2d'),im=ctx.createImageData(n,n),out=im.data
 const heights=new Float32Array(n*n)
 for(let i=0;i<n;i++){
  if(!(i%32))yield i/(4*n)
  for(let j=0;j<n;j++)heights[i*n+j]=bed(2*j+1-LIMIT,2*i+1-LIMIT)
 }
 const swatches=Array.from({length:ceil(n/6)},()=>({}))
 for(let i=0;i<n;i++){
  if(!(i%12))yield .25+.75*i/n
  const z=i*2+1-LIMIT
  for(let j=0;j<n;j++){
   const k=i*n+j,x=j*2+1-LIMIT,h=heights[k],b=swatches[floor(j/6)]
   if(!(i%6||j%6))biome(x+5,z+5,b)
   const grain=((Math.imul(k^k>>>7,0x9e3779b1)>>>24)-127)*.064
   const q=k*4
   out[q+3]=255
   if(h<waterline){
    const shoal=ease(-1.85,waterline,h)
    out[q]=19+18*shoal+grain*.22
    out[q+1]=61+50*shoal+grain*.35
    out[q+2]=82+50*shoal+grain*.4
    continue
   }
   // A low north-west sun. Combine the local normal with a 24 m
   // baseline to keep folded slopes legible even in the world view.
   const l=min(6,j),r=min(6,n-1-j),u=min(6,i),d=min(6,n-1-i)
   const dx=(heights[k+(r?1:0)]-heights[k-(l?1:0)])*.33+(heights[k+r]-heights[k-l])*.064
   const dz=(heights[k+(d?n:0)]-heights[k-(u?n:0)])*.33+(heights[k+d*n]-heights[k-u*n])*.064
   const sun=(.48+dx*.55+dz*.68)/sqrt(1+dx*dx+dz*dz)
   const stone=ease(9,36,h),grass=meadow(x,z)/255,pan=dryBed(x,z)*b.s
   const grove=underCanopy(x,z),rock=mineral(x,z)/255
   const ice=frozenHost(x,z)?1:0
   const light=max(-62,(sun-.48)*84)+grain+min(16,h*.75)+rock*8
   out[q]=87+light+48*stone+33*grass+43*b.n+18*b.e+29*b.s+8*b.w+30*pan-41*grove+23*ice
   out[q+1]=97+light+32*stone+17*grass+48*b.n+3*b.e-17*b.s+7*b.w+32*pan-28*grove+40*ice
   out[q+2]=70+light*.86+44*stone+5*grass+78*b.n+18*b.e-6*b.s-11*b.w+19*pan-18*grove+42*ice
  }
 }
 ctx.putImageData(im,0,0)
 return raster=sheet
}
export async function prepareChart(progress){
 if(raster)return
 const type=document.fonts?.load('500 14px IM').catch(()=>{})
 let deadline=performance.now()+24
 for(const fraction of relief()){
  if(performance.now()<deadline)continue
  await progress(fraction)
  deadline=performance.now()+24
 }
 await type
}

// Each line segment intersects the same triangle diagonal used by bed().
// Half-open edge intervals assign a vertex to only one side of a contour.
export function contourInterval(s){return s<.38?0:s<1?5:s<3?2:1}
function contours(c,s,left,right,top,bottom){
 const step=contourInterval(s)
 if(!step)return
 const west=max(-LIMIT,2*floor(left/2)),east=min(LIMIT,2*ceil(right/2))
 const north=max(-LIMIT,2*floor(top/2)),south=min(LIMIT,2*ceil(bottom/2))
 if(east<=west||south<=north)return
 const width=(east-west)/2+1
 let row=new Float32Array(width),next=new Float32Array(width)
 const lines=[[],[],[]]
 function slice(x,z,stride,a,b,d){
  const lo=min(a,b,d),hi=max(a,b,d)
  if(hi<waterline)return
  for(let h=lo<waterline?waterline:max(step,(floor(lo/step)+1)*step);h<=hi;h=h<0?step:h+step){
   const list=lines[h<0?2:h%(step*5)?0:1]
   if((a<h)!==(b<h))list.push(x+stride*(h-a)/(b-a),z)
   if((a<h)!==(d<h))list.push(x,z+stride*(h-a)/(d-a))
   if((b<h)!==(d<h)){
    const t=(h-b)/(d-b)
    list.push(x+stride*(1-t),z+stride*t)
   }
  }
 }
 for(let j=0;j<width;j++)row[j]=bed(west+j*2,north)
 for(let z=north;z<south;z+=2){
  next[0]=bed(west,z+2)
  for(let j=1;j<width;j++){
   const x=west+2*j
   next[j]=bed(x,z+2)
   const low=min(row[j-1],row[j],next[j-1],next[j])
   const high=max(row[j-1],row[j],next[j-1],next[j])
   if(low<waterline?high<waterline:high<max(step,(floor(low/step)+1)*step))continue
   slice(x-2,z,2,row[j-1],row[j],next[j-1])
   slice(x,z+2,-2,next[j],next[j-1],row[j])
  }
  const tmp=row;row=next;next=tmp
 }
 c.lineCap='round'
 for(const [kind,path] of lines.entries()){
  c.beginPath()
  for(let i=0;i<path.length;i+=4){c.moveTo(path[i],path[i+1]);c.lineTo(path[i+2],path[i+3])}
  c.lineWidth=[.74,1.12,1.18][kind]/s
  c.strokeStyle=['#251e1668','#221910a1','#b7dfcea8'][kind]
  c.stroke()
 }
}
function crowns(c,s,left,right,top,bottom){
 if(s<1.15)return
 // Displaced crown shadows follow the hillshade. Use real tree positions
 // and crown sizes, including gaps at roads, clearings and burnt stands.
 for(let pass=0;pass<3;pass++){
  c.beginPath()
  surveyCrowns(left-6,right+6,top-6,bottom+6,(x,z,a)=>{
   const t=pass===0?1.22:pass===1?0:-.46
   const r=a*(pass===0?2.12:pass===1?1.77:.98)
   const u=x+t*a,v=z+t*a
   if(s<3){
    c.moveTo(u+r,v)
    c.arc(u,v,r,0,Math.PI*2)
   }else{
    // Broken branch tips resolve only at the two closest scales.
    const seed=(x*271+z*653)|0
    for(let k=0;k<16;k++){
     const theta=k*Math.PI/8
     const reach=r*((k%2?.62:.89)+.28*((seed>>>(k+pass))&7)/7)
     const px=u+Math.cos(theta)*reach,pz=v+Math.sin(theta)*reach
     if(!k)c.moveTo(px,pz)
     else c.lineTo(px,pz)
    }
    c.closePath()
   }
  })
  c.fillStyle=['#101a1a70','#192f28a8','#8a99585e'][pass];c.fill()
 }
}
export function drawTerrain(c,s,left,right,top,bottom){
 c.save()
 c.imageSmoothingEnabled=true
 c.imageSmoothingQuality='medium'
 c.drawImage(raster??finishSteps(relief()),-LIMIT,-LIMIT,LIMIT*2,LIMIT*2)
 crowns(c,s,left,right,top,bottom)
 contours(c,s,left,right,top,bottom)
 c.restore()
}
