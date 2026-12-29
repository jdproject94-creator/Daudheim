// Shared pixel artwork for ration labels, tin linings and edible surfaces.
import * as T from './lib/three.module.min.js'
const {max,floor,round,abs}=Math
export function random(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function sheet(w,h){
 const data=new Uint8ClampedArray(w*h*4)
 function put(x,y,c,f=1){
  if(x<0||x>=w||y<0||y>=h)return
  const i=4*(y*w+x)
  data[i]=(c>>16)*f;data[i+1]=(c>>8&255)*f;data[i+2]=(c&255)*f;data[i+3]=255
 }
 function stain(x,y,f){
  const i=4*(y*w+x)
  for(let j=i;j<i+3;j++)data[j]*=f
 }
 function rect(x,y,width,height,c){
  for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)put(i,j,c)
 }
 function line(x,y,X,Y,c,width=1){
  const n=max(1,abs(x-X),abs(y-Y))
  for(let i=0;i<=n;i++){
   const u=round(x+(X-x)*i/n),v=round(y+(Y-y)*i/n)
   if(width===1)put(u,v,c)
   else rect(u,v,width,width,c)
  }
 }
 function texture(){
  const map=new T.DataTexture(new Uint8Array(data.buffer),w,h)
  map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapLinearFilter
  map.generateMipmaps=true;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
  return map
 }
 return {data,put,stain,rect,line,texture}
}


// Five-column capitals. Letterpress has a heavier I and a narrower W.
const letters={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
 E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
 I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',
 N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',R:'1e11111e141211',
 S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',W:'1111111515150a',
 Y:'11110a04040404',Z:'1f01020408101f','-':'0000001f000000','.':'00000000000606',
 0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',
 4:'02060a121f0202',5:'1f101e0101011e',6:'0e10101e11110e',7:'1f010204080808',
 8:'0e11110e11110e',9:'0e11110f01010e'
}
const press={...letters,5:'1f10101e01011e',I:'1f04040404041f',W:'11111115151b11'}
export function print(s,text,cx,y,w,h,c,bold=0,foil=false){
 const font=foil?letters:press
 let x=cx-floor(((text.length*6-1)*w+(foil?0:bold))/2)
 for(const ch of text){
  const glyph=font[ch]
  if(glyph)for(let row=0;row<7;row++){
   const bits=parseInt(glyph.slice(2*row,2*row+2),16)
   for(let j=0;j<5;j++)if(bits&(16>>j))s.rect(x+j*w,y+row*h,w+bold,h,c)
  }
  x+=6*w
 }
}
