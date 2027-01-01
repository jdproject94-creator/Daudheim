import * as T from './lib/three.module.min.js'

// Fixed paint seed, independent of the quarry layout and the crew clock.
export function messelFinish(canvasMap){
 let seed=971
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>8)/16777216
 function paint(size,tile,draw){
  const map=canvasMap(size,size,g=>{
   function rect(x,y,w,h,c,a=1){
    g.globalAlpha=a;g.fillStyle=c
    g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))
   }
   function grit(n,len,alpha){
    for(let i=0;i<n;i++)rect(rand()*size,rand()*size,1+rand()*len,1,i%3?'#151718':'#ffffde',rand()*alpha)
   }
   draw(rect,grit)
  },true)
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
  mat.userData.tile=tile
  return mat
 }
 const black='#161a1e',white='#fff9dc'
 const concrete=paint(128,4,(r,grit)=>{
  r(0,0,128,128,'#dedad0')
  for(let i=0;i<360;i++)r(rand()*128,rand()*128,rand()*10,rand()*39,i%3?'#554b41':white,rand()*.15)
  for(let x=0;x<128;x+=64)for(let y=0;y<128;y+=32){
   r(x,y,64,32,black,.12*rand());r(x,y,64,1,black,.52);r(x,y+1,64,1,white,.5)
   r(x,y,1,32,black,.4)
   for(const u of [7,56])for(const v of [6,25]){
    r(x+u,y+v,2,3,white,.55);r(x+u,y+v,2,2,black,.75)
    r(x+u,y+v,1,rand()*14,'#5a3520',.33)
   }
  }
  grit(4100,1,.27)
 })
 const plate=paint(128,0,(r,grit)=>{
  r(0,0,128,128,'#dfdedb')
  for(let i=0;i<9;i++){
   r(i,i,128-2*i,128-2*i,white,.06)
   r(0,127-i,128,1,'#563420',.51-i*.05)
   r(0,i,128,1,black,.53-i*.06)
  }
  for(let i=0;i<160;i++){
   const x=rand()*128,y=rand()*126
   r(x,y,rand()*4,rand()*33,'#693821',rand()*.28)
   r(x,y,rand()*4,1,black,.29)
  }
  for(const x of [4,62,121])for(const y of [5,120]){
   r(x,y,4,4,black,.95);r(x,y,3,2,white,.78)
  }
  grit(3200,2,.34)
 })
 const tread=paint(128,2.5,(r,grit)=>{
  r(0,0,128,128,'#aaaead')
  for(let y=0;y<128;y+=8)for(let x=0;x<128;x+=8){
   const s=(x+y)%16?1:-1
   for(let i=-2;i<=2;i++){
    r(x+i+4,y+i*s+4,2,2,black,.56)
    r(x+i+4,y+i*s+3,2,1,white,.74)
   }
  }
  for(const y of [0,64]){
   r(0,y,128,2,black);r(0,y+2,128,1,white,.6)
   for(let x=4;x<128;x+=24){r(x,y+4,4,4,black);r(x,y+4,3,2,white)}
  }
  grit(3500,3,.32)
 })
 const glass=paint(64,0,(r,grit)=>{
  r(0,0,64,64,'#303738')
  for(let y=0;y<48;y++)r(0,y,64,1,'#cbe0e3',Math.min(.85,.18+y*.021))
  for(let x=0;x<64;x++){
   const y=28+Math.sin(x*.24)*5+rand()*7
   r(x,y,1,48-y,'#172326',.87)
   r(x,0,1,rand()*62,white,rand()*.12)
   r(x,49,1,1,white,.23)
  }
  for(let j=0;j<4;j++)r(j*16+2,37,10,24,black,.62)
  r(0,3,64,2,black,.7);r(0,59,64,2,white,.3);grit(350,1,.22)
 })
 const asphalt=paint(256,12,(r,grit)=>{
  r(0,0,256,256,'#aaa9a5')
  for(let i=0;i<900;i++){
   const x=rand()*256,y=rand()*256,w=rand()*39
   for(const u of [x,x-256])r(u,y,w,rand()*7,i%2?'#647079':'#dae9ee',.23)
  }
  for(let i=0;i<43;i++){
   const x=rand()*256,y=rand()*256
   for(let j=0;j<16;j++)for(const u of [x,x-256])r(u+rand()*12,(y+rand()*9)%256,rand()*24,1,'#dceeff',.38)
  }
  grit(21500,1,.27)
 })
 const spill=paint(128,0,r=>{
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const a=Math.max(0,1-Math.hypot(x-64,y-64)/64)
   if(a)r(x,y,1,1,white,a*a*(.15+rand()**4*.85))
  }
 })
 const light=new T.MeshBasicMaterial({map:spill.map,transparent:true,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 return {concrete,plate,tread,asphalt,glass,light}
}
