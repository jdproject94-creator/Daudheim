import * as T from './lib/three.module.min.js'

// Addresses use the centres of pixels, from the upper left. The offline
// exporter and Node tests consume the very same linear RGBA bytes.
export function makeAtlas(size){
 const data=new Uint8Array(4*size*size),ink=new T.Color()
 let previous=-1,r,g,b
 const pixel=(x,y,color)=>{
  x=Math.round(x);y=Math.round(y)
  if(x<0||y<0||x>=size||y>=size)return
  const o=4*(x+size*y)
  if(color==null){data[o+3]=0;return}
  if(previous!==color){
   previous=color
   ink.setHex(color)
   r=Math.round(255*ink.r);g=Math.round(255*ink.g);b=Math.round(255*ink.b)
  }
  data[o]=r;data[o+1]=g;data[o+2]=b;data[o+3]=255
 }
 function rect(x,y,w,h,c){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)pixel(x+i,y+j,c)
 }
 function line(x,y,x1,y1,c){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x),Math.abs(y1-y))))
  for(let i=0;i<=n;i++)pixel(x+(x1-x)*i/n,y+(y1-y)*i/n,c)
 }
 function texture(keepPixels=false){
  let map
  if(!keepPixels&&typeof globalThis.document?.createElement==='function'){
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=size
   const ctx=canvas.getContext('2d'),frame=ctx.createImageData(size,size)
   ctx.imageSmoothingEnabled=false
   frame.data.set(data);ctx.putImageData(frame,0,0)
   map=new T.CanvasTexture(canvas)
  }else map=new T.DataTexture(data,size,size)
  map.flipY=false
  map.magFilter=map.minFilter=T.NearestFilter
  map.generateMipmaps=false;map.needsUpdate=true
  return map
 }
 return {data,pixel,line,rect,texture}
}

// Single objective. The bezel, LCD, tape slot and fasteners share the face.
export function paintRecorder({rect,pixel,line},x,y,loaded=true){
 const R=(u,v,w,h,c)=>rect(x+u,y+v,w,h,c)
 R(0,0,32,32,0x212529)
 for(let j=0;j<32;j++)for(let i=0;i<32;i++){
  const u=i-15,v=j-18,d=Math.hypot(u,v),lit=u+v<0
  let c=(i*37+j*73)%9<3?0x353a3b:0x2e3233
  if(d<10)c=d>9?0x121517:d>7.9?((i+j)%3?0x272b2b:0x414447):
    d>6.45?(lit?0x666963:0x414441):d>5.4?0x111417:
    d>3.32?(lit?0x263e49:0x193139):0x09131c
  pixel(x+i,y+j,c)
 }
 R(11,14,3,1,0x92b1b3);R(11,15,1,1,0x5b818e);R(18,21,2,1,0x427076)
 R(8,4,16,4,0x101415);R(19,5,3,2,loaded?0x99472d:0x352a26)
 for(let i=10;i<=16;i+=2)R(i,5,1,2,0x43494c)
 R(9,29,13,2,0x111414);if(loaded)R(11,29,7,1,0xb27e40)
 for(const a of [4,26])for(const b of [9,25])line(x+a,y+b,x+a+1,y+b,0x777a70)
}
