// Bark printed in trunk-table order. Two samples per axis let thin lifted
// edges and fissures share a pixel before the final cut to the palette.
import * as T from './lib/three.module.min.js'
import {pixelMap} from './woodcut.js'
const {abs,min,max,floor,round}=Math
const bark=[
 [0x211f20,0x342e29,0x483d35,0x5b5144,0x706553,0x887961,0xa49877],
 [0x2d2322,0x46302a,0x593d32,0x77523c,0x936c4e,0xae8460,0xc69f77],
 [0x1c1d20,0x302d2b,0x403d38,0x55524a,0x686658,0x817d67,0xa19a7c],
 [0x241f21,0x403a36,0x696456,0x938d7b,0xb7b3a0,0xd0cbb4,0xe3dec7],
 [0x282424,0x3d3834,0x514b45,0x696158,0x807668,0x978d7c,0xb1a58c],
 [0x211f23,0x383437,0x56504a,0x716d60,0x8c887a,0xaaa390,0xc9c2af]
]
const lichen=[0x1c211e,0x2e3227,0x434631,0x55583e,0x737355,0x8d9072,0xaaa688]
export const BARK_WIDTH=128,BARK_HEIGHT=384
const W=2*(BARK_WIDTH-1),H=2*BARK_HEIGHT

const wrap=(x,y)=>(x+W)%W+W*((y+H)%H)
const sat=x=>max(0,min(1,x))
function palette(inks){
 return Array.from({length:13},(_,i)=>{
  const a=inks[i>>1],b=inks[(i+1)>>1]
  return [16,8,0].map(s=>((a>>s&255)+(b>>s&255))>>1)
 })
}
// Periodic value fields. Distort the grain later, around healed wounds.
function grain(out,cols,rows,rnd){
 const cells=new Float32Array(cols*rows)
 for(let i=0;i<cells.length;i++)cells[i]=rnd(2)-1
 const line=new Float32Array(cols+1),u=new Uint16Array(W),frac=new Float32Array(W)
 for(let x=0;x<W;x++){u[x]=x*cols/W;frac[x]=x*cols/W-u[x]}
 for(let y=0;y<H;y++)paintLine(y)
 function paintLine(y){
  const v=y*rows/H,a=floor(v),k=v-a,b=(a+1)%rows
  for(let i=0;i<cols;i++)line[i]=(1-k)*cells[a*cols+i]+k*cells[b*cols+i]
  line[cols]=line[0]
  for(let x=0;x<W;x++){
   const i=u[x]
   out[x+y*W]=line[i]+frac[x]*(line[i+1]-line[i])
  }
 }
}
function print(strip,t,layers){
 let seed=32727+9973*t
 const rnd=n=>n*(((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const paper=t===3||t===5,beech=t===4,pine=t===1
 const {drift,chips,tooth,stain,grainMap,fiber,rise,height,tone}=layers
 grain(grainMap,paper?11:pine?13:21,paper?143:pine?21:t===2?12:26,rnd)
 grain(fiber,paper?25:55,paper?331:pine?74:31,rnd)
 grain(rise,6,9,rnd)
 grain(drift,11,28,rnd)
 grain(chips,40,119,rnd)
 grain(tooth,107,270,rnd)
 grain(stain,12,33,rnd)
 height.fill(0);tone.fill(0)
 const warm=palette(bark[t]),cool=palette(lichen)
 sockets(layers,paper,beech,rnd)
 if(paper||beech)marks(layers,paper,rnd)
 ridges(layers,paper,beech)
 for(let y=0;y<H;y+=2)light(layers,strip,t,warm,cool,paper,y)
}
function sockets({drift,chips,tooth,tone,height},paper,beech,rnd){
 // Bend fibres away from old branch sockets. Build a raised compression
 // ridge around the darker weathered centre of the socket.
 for(let j=0;j<(beech?10:7);j++){
  const x=floor(rnd(W)),y=floor(rnd(H)),w=6+rnd(12),h=w*(paper?.61:beech?.62:1.47),tilt=rnd(.5)-.25
  const limit=min(43,Math.ceil(2.46*w)),tall=min(55,Math.ceil(2.5*h+abs(tilt)*limit))
  for(let dy=-tall;dy<=tall;dy++)for(let dx=-limit;dx<=limit;dx++){
   const i=wrap(x+dx,y+dy),a=dx/w,b=(dy+dx*tilt)/h
   const d=a*a+b*b+.27*chips[i]+.14*tooth[i]
   drift[i]-=a*max(0,1.42-.34*d)
   if(beech||paper){
    const lip=b+1.07-.62*abs(a)+.17*chips[i]+.14*tooth[i]
    tone[i]+=sat(1.3-abs(a)*.53)*(sat(1-abs(lip+.25)*4)-2*sat(1-abs(lip)*4))
   }
   if(d>=1.6)continue
   const ring=sat(1-2.8*abs(d-.95))
   tone[i]+=d<.4?-(paper?2.8:1.48)+chips[i]+tooth[i]:ring*.48-1.9*sat(1-abs(d-.54)*5)
   height[i]=ring*1.4-1.6*sat(1-abs(d-.47)*3)
  }
 }
}
function marks({chips,tooth,tone,height},paper,rnd){
 // Deposited layers of paper bark peel at the horizontal lenticels.
 // Beech retains short, shallow tension marks instead.
 for(let j=0;j<(paper?310:115);j++){
  const x=floor(rnd(W)),y=floor(rnd(H)),w=3+floor(rnd(paper?30:16))
  const span=1+rnd(2)+(paper&&j%5===0?rnd(6):0),tilt=rnd(.31)-.155
  for(let dx=-w;dx<=w;dx++){
   const s=wrap(x+dx,y),lip=round(tilt*dx+chips[s]*1.8+tooth[s]),depth=round(span*(1-dx*dx/(w*w))+.82*tooth[s])
   for(let dy=0;dy<depth;dy++){
    const i=wrap(x+dx,y+lip+dy)
    tone[i]-=(paper?3.2:1.45)*(.74+.32*tooth[i])
    height[i]-=1.3
    if(!dy)tone[wrap(x+dx,y+lip-1)]+=.85
   }
  }
 }
}
function ridges(layers,paper,beech){
 const base=paper?4.65:beech?3.53:3.2,shadow=paper?1.54:0
 const wear=paper?4:0,surface=paper?0:beech?.17:1
 for(let y=0;y<H;y++)ridgeLine(layers,base,shadow,wear,surface,y)
}
function ridgeLine({drift,chips,tooth,stain,grainMap,fiber,rise,height,tone},base,shadow,wear,surface,y){
 for(let x=0;x<W;x++){
  const i=x+y*W,m=chips[i],dust=tooth[i]
  const dx=rise[i]*9+drift[i]*4+m*1.35+dust*.69
  const u=floor(x+dx+.5),v=floor(y+4*stain[i]+1.4*m+dust+.5)
  const s=(u<0?u+W:u>=W?u-W:u)+W*(v<0?v+H:v>=H?v-H:v)
  const g=grainMap[s],f=fiber[s],split=abs(g+.29*f+.11*m+.062*dust)
  const crack=sat(1-5.8*split),flake=sat(1-7*abs(f+.33*dust))
  const dark=sat(.44-rise[i]+stain[i]*.55),rough=surface+sat((dark+.36*m-.79)*wear)
  tone[i]+=base+.46*rise[i]+.45*stain[i]+.46*g+.33*f+.33*m+.41*dust
       +rough*(.48*g-2.37*crack-.91*flake-.4*dark-shadow)
  height[i]+=.39*m+.25*dust+.33*f+rough*(min(1,3.5*split)*1.9-.82*flake+f*.69)
 }
}
function light({stain,drift,chips,tooth,tone,height},strip,t,warm,cool,paper,y){
 // Bake directional light into the relief, reserving olive flecks for
 // islands of damp bark. Resolve 2x2 footprints to thirteen ink steps.
 for(let x=0;x<W;x+=2){
  const i=x+y*W
  const lit=tone[i]+tone[i+1]+tone[i+W]+tone[i+W+1]+
    2.84*(height[i+W+1]-height[i])+.81*(height[i+1]-height[i+W])
  const moss=.67*stain[i]-.6*drift[i]+.39*chips[i]+.28*tooth[i]
  const ink=moss>(paper?.94:.71)?cool:warm
  const rgb=ink[max(0,min(12,round(lit*.5)))]
  const p=4*(BARK_WIDTH*t+x/2+y/2*BARK_WIDTH*6)
  strip[p]=rgb[0];strip[p+1]=rgb[1];strip[p+2]=rgb[2];strip[p+3]=255
  if(x===0)strip.copyWithin(p+(BARK_WIDTH-1)*4,p,p+4)
 }
}
function carve(){
 const canvas=document.createElement('canvas')
 canvas.width=6*BARK_WIDTH;canvas.height=BARK_HEIGHT
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(canvas.width,canvas.height)
 const layers={}
 for(const k of ['drift','chips','tooth','stain','grainMap','fiber','rise','height','tone'])layers[k]=new Float32Array(W*H)
 for(let t=0;t<6;t++)print(im.data,t,layers)
 ctx.putImageData(im,0,0)
 return canvas
}
// The model viewer and the field can share the same immutable print.
// Keep texture ownership separate so one view may be disposed safely.
let sheet
export function barkMap(){
 const tex=pixelMap(sheet??=carve())
 tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.NearestFilter;tex.generateMipmaps=false
 return tex
}
