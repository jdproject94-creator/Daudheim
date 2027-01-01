// A low resolution landscape for the metalwork. Fixed seed, no runtime effects.
import sharp from 'sharp'
const width=384,height=128,buf=Buffer.alloc(width*height*3)
let seed=2047
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function pixel(x,y,color){
 x=Math.floor(x);y=Math.floor(y)
 if(x<0||y<0||x>=width||y>=height)return
 const grain=rand()*8+((x^y)&1)*3-5
 for(let i=0;i<3;i++)buf[(y*width+x)*3+i]=Math.max(0,Math.min(255,Math.round((color[i]+grain)/5)*5))
}
function rect(x,y,w,h,color){
 for(let u=x;u<x+w;u++)for(let v=y;v<y+h;v++)pixel(u,v,color)
}
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const d=Math.hypot(x-306,y-36),flare=160*Math.exp(-Math.abs(d-13)/1.8)+59*Math.exp(-Math.abs(d-13)/18)
 const sky=13+y*.8+6*Math.sin(x*.02+y*.62)+4*Math.sin(x*.09+y*1.2)
 pixel(x,y,d<12?[15,14,14]:[sky+flare,sky+6+flare*.5,sky+5+flare*.17])
}
function pine(x,y,h,c){
 rect(x,y-h,h>50?2:1,h,c)
 for(let k=2;k<h*.91;k+=1+rand()*2){
  for(const dir of [-1,1]){
   const length=(rand()*.13+.09)*k
   for(let j=0;j<length;j++)rect(x+dir*j,y-h+k+j*.54,1,1+rand()*h*.046,c)
  }
 }
}
for(let layer=0;layer<4;layer++){
 const tone=[60,44,29,10][layer],c=[tone,tone+3,tone+3],tree=[9,17,35,72][layer]
 let drift=0
 for(let x=0;x<width;x++){
  drift=drift*.94+rand()*2-1
  const y=63+layer*17+drift+7*Math.sin(x*.049+layer)+9*Math.cos(x*.031+layer)
  rect(x,y,1,height-y,c)
  if(rand()<.65/(layer+1))pine(x,y,tree*(.16+.9*rand()),c)
 }
 if(layer===1){
  for(let x=253;x<279;x++){
   const top=12+Math.abs(x-266)*3.5+rand()*4
   rect(x,top,1,97-top,x<267?[30,32,34]:[49,49,44])
  }
  for(let i=0;i<3;i++)rect(261+5*i,57,2,8,[14,16,16])
  rect(271,59,1,4,[239,132,48])
 }
}
for(let i=0;i<56;i++)pixel(rand()*width,76+rand()*52,[140+100*rand(),64,26])
await sharp(buf,{raw:{width,height,channels:3}}).png().toFile('dist/ash-border.png')
