// Repeating, hand-sized 128 texel swatches. Coordinates wrap at both
// edges. This generator uses neither the building nor the foliage RNG.
import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
const {min,max,round,floor,sin,cos,abs}=Math
const clamp=x=>min(255,max(0,round(x)))
function swatch(kind,paint,linear=false){
 const r=rng(734+kind.charCodeAt(1)*31+kind.length),size=128
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x*Math.PI/64,v=y*Math.PI/64
  const stain=sin(u*3+cos(v*4))*.45+sin(u*7-v*4+cos(u*3+v*8))*.21+cos(v*3+u)*.34
  const salt=(r()-.5)*23
  let l=216+salt+21*stain,R=0,G=0,B=0
  if(kind==='oak'||kind==='fir'){
   const n=sin(u*2+v*4)+.54*sin(u*6+v*11)
   const knot=Math.max(0,1-((x-74)**2/113+(y-53)**2/24))
   const grain=y+.9*n+knot*4
   const cut=sin(grain*Math.PI*.75+.3*cos(u+v))
   l+=cut*13-(cut<-.78?24:0)-knot*54+cos(v*12)*5
   if(y%32===0)l-=49
   if(y%32===1)l+=17
   if(kind==='fir'){l-=16;R=-9;B=12}
   else{R=-3;G=3;B=12}
  }else if(kind==='iron'||kind==='tin'){
   const rust=stain+.24*cos(u*11+v*.8+sin(17*u))+.13*sin(37*u)+salt/75
   if(rust>.48){R=6;G=-51;B=-83;l-=rust*42}
   else{R=-10;B=3;l+=sin(17*u+v*.13)*5}
   if(kind==='tin'){
    const a=x%16
    l+=a<3?18:a<5?-39:a<7?-21:0
    if(y===5||y===65)l-=42
    if((y-7)%60===0&&a===1)l-=78
   }
  }else if(kind==='stone'||kind==='shake'){
   const roof=kind==='shake',height=roof?16:21
   const row=floor(y/height),w=roof?16:32
   const xx=(x+row*w/2)%w,yy=y%height
   const rough=floor(1.1*stain+salt*.048),edge=yy+rough
   l+=sin(floor((x+row*w/2)/w)% (128/w)*14.53+row*7)*21
   if(xx<1||edge<=0||!roof&&xx+(yy<4?yy:6)<3||!roof&&xx>w-2&&yy<3)l-=92
   else if(xx===1||edge===1)l+=21
   if(yy>height-4)l-=(yy-height+5)*11
   if(roof){l+=cos(17*u+row+v*.4)*9;R=-16;G=6;B=9}
   if(stain+salt*.014>.49&&(edge<7||xx<7)){l-=44;R=-27;G=4;B=-39}
  }else if(kind==='hide'){
   l+=sin(32*u)*sin(32*v)*12
   const seam=min(x,127-x,y,127-y)
   if(seam<=4)l-=55
   if(seam===7&&(x+y)%7<4)l+=44
   if(seam===9)l-=21
   R=7;G=-5;B=-18
  }else{
   const hair=sin(v*3+cos(7*u)+u*.25)
   l+=10+9*cos(u*14+sin(v*2))+(stain<-.45?-26:0)
   if(hair<-.988&&stain<0)l-=35
   R=-10;B=7
  }
  if(linear)l=199+(l-213)*1.27
  paint(x,y,clamp(l+R),clamp(l+G),clamp(l+B))
 }
}
export function oldSurfaces(canvas,sources){
 const result=new Map()
 for(const [kind,material] of Object.entries(sources)){
  const map=canvas(128,128,g=>{
   const im=g.createImageData(128,128)
   swatch(kind,(x,y,r,b,c)=>{
    const i=(x+y*128)*4,p=im.data;p[i]=r;p[i+1]=b;p[i+2]=c;p[i+3]=255
   })
   g.putImageData(im,0,0)
  })
  map.magFilter=map.minFilter=T.NearestFilter;map.anisotropy=1;map.generateMipmaps=false
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,flatShading:true,vertexColors:true})
  m.userData.density=material.userData.density
  m.name='Old town • '+kind;result.set(material,m)
 }
 return result
}
let oxide
export function weatheredIron(){
 if(oxide)return oxide
 const p=new Uint8Array(128*128*4)
 swatch('iron',(x,y,r,g,b)=>{
  const i=(x+y*128)*4
  p[i]=r;p[i+1]=g;p[i+2]=b;p[i+3]=255
 },true)
 oxide=new T.DataTexture(p,128,128)
 oxide.wrapS=oxide.wrapT=T.RepeatWrapping
 oxide.needsUpdate=true
 return oxide
}
export function salvageAtlas(){
 const p=new Uint8Array(256*256*4)
 ;['iron','hide','oak','stone'].forEach((kind,k)=>swatch(kind,(x,y,r,g,b)=>{
  const i=((x+128*(k&1))+(y+128*(k>>1))*256)*4
  p[i]=r;p[i+1]=g;p[i+2]=b;p[i+3]=255
 },true))
 // The recorder face sits outside the hide swatch used by the satchels.
 for(let y=0;y<16;y++)for(let x=0;x<20;x++){
  const i=4*(236+x+256*y),edge=min(y,15-y,x,19-x)
  const c=!edge?0x333734:edge===1?0x797c71:y===12&&x===15?0xe99549:
   x>=4&&x<=14&&y>=5&&y<=11&&y%3===2?0xb1b69f:0x1c211f
  p[i]=c>>16;p[i+1]=c>>8&255;p[i+2]=c&255
 }
 const m=new T.DataTexture(p,256,256)
 m.minFilter=m.magFilter=T.NearestFilter;m.needsUpdate=true
 return m
}
