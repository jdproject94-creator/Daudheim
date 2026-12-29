import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
import {winterHunt} from './winter-hunt.js'

const black='#12181a',teal='#243232',bone='#e5c995',brass='#b67a44',red='#722e24'
export function hallPrint({canvas,rect}){
 const uv={},r=rng(5714),W=768,H=512
 const map=canvas(W,H,g=>{
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x|0,y|0,Math.ceil(w),Math.ceil(h))}
  const text=(s,x,y,size,c=bone,w=160,font='monospace')=>{
   g.font='bold '+size+'px '+font;g.fillStyle=c;g.textAlign='center';g.fillText(s,x,y,w)
  }
  function cut(c,...p){
   g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
   g.fill()
  }
  function nail(x,y){
   fill(black,x-2,y-1,5,5);fill('#756458',x-2,y-2,4,4);fill('#e7b773',x-1,y-2,3,1)
  }
  function border(w,h,c=brass){
   g.lineWidth=2;g.strokeStyle=c;g.strokeRect(4,4,w-8,h-8)
   for(const x of [9,w-10])for(const y of [9,h-10])nail(x,y)
  }
  function tile(name,x,y,w,h,fn){
   uv[name]=[(x+.5)/W,1-(y+h-.5)/H,(w-1)/W,(h-1)/H]
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
   fill(black,0,0,w,h);fn(w,h)
   for(let i=0;i<w*h*.106;i++)fill(i%4?'#110e1244':'#efc1904c',w*r(),h*r(),r()**6*5+1,1)
   for(let i=0;i<30;i++)fill('#180e0f17',w*r(),0,1+r()*3,h*r())
   g.restore()
  }
  tile('hunt',0,0,384,160,()=>winterHunt(g))
  // Two cuts of the same carved die, a split brow and a pair of worn tusks.
  tile('boar',388,0,156,160,(w,h)=>{
   fill(teal,4,4,w-8,h-8);border(w,h)
   cut('#b07d4b',78,6,148,34,137,114,78,154,19,114,8,34)
   cut(red,78,10,144,36,133,112,78,149,23,112,12,36)
   for(let i=0;i<2;i++){
    g.save()
    if(i){g.translate(w,0);g.scale(-1,1)}
    cut(black,79,18,64,25,63,20,47,43,24,28,31,60,41,62,26,86,43,80,40,94,64,123,79,128)
    cut(bone,76,30,54,50,32,39,39,53,53,57,42,73,65,89,69,77,57,61,70,54)
    cut(brass,76,39,68,57,71,79,75,91,59,62)
    cut(black,44,58,68,68,64,75,51,70)
    fill('#ffb74f',55,65,5,3)
    cut(bone,61,113,45,107,34,92,31,76,41,89,53,95,59,92,64,105)
    cut(brass,57,110,41,100,37,91,51,100)
    cut(bone,79,90,65,88,61,101,66,110,79,114)
    cut(black,71,94,66,96,69,105,73,102)
    cut(brass,76,119,64,116,77,133)
    g.restore()
   }
  })
  tile('cuts',548,0,216,160,(w,h)=>{
   fill('#b39769',0,0,w,h);border(w,h,'#533d2d')
   text('WILDSCHWEIN',108,30,19,'#40261b',167,'serif')
   cut('#563027',26,81,38,73,44,55,52,61,74,44,117,40,167,48,181,63,182,91,169,118,159,119,160,91,137,91,114,98,85,94,76,120,66,120,65,92,35,94)
   cut('#973f2c',70,52,94,46,85,93,66,90)
   cut('#85402c',96,46,130,44,137,88,97,94,87,92)
   cut('#87492f',135,44,164,51,176,67,162,88,142,87)
   for(const [x,y,n] of [[78,76,'I'],[114,73,'II'],[156,71,'III']])text(n,x,y,13)
   fill(bone,48,73,4,3);fill('#593a28',24,127,168,1)
   text('I   II   III     /     KG',108,142,11,'#3f3223')
  })
  tile('counter',0,164,320,132,(w,h)=>{
   for(let i=0;i<13;i++){
    const x=i*25
    fill(i%2?'#433127':'#392922',x,0,24,h)
    for(let j=0;j<80;j++)fill(j%4?'#0c0f1644':'#ab693934',x+r()*24,r()*h,1,5+31*r())
   }
   for(const y of [6,109]){
    fill(teal,0,y,w,16);fill('#876849',0,y,w,1)
    for(let i=0;i<12;i++)nail(6+i*28,y+8)
   }
   for(const x of [6,274]){
    fill('#211e1b',x,27,40,76);fill('#64452b',x+1,28,37,1)
    for(let i=0;i<5;i++)fill('#0f1213',x+5,36+i*13,30,6)
   }
   for(let s=0;s<2;s++)for(let j=0;j<7;j++){
    const x=55+s*165+j*6
    cut('#97714d',x,54,x+4,50,x+4,75,x,81)
   }
  })
  tile('menu',324,164,146,164,(w,h)=>{
   fill('#232927',1,1,w-2,h-2);border(w,h)
   text('TODAY',73,30,19,bone,100,'serif');fill(brass,20,39,106,1)
   for(const [i,s] of ['OAT PORRIDGE','HUNTER’S STEW','ROAST GAME','COFFEE'].entries())text(s,73,59+i*22,14,'#d1c6a8',115)
   cut('#b17b67',21,106,122,94,121,97,20,109)
   text('07  /  18',73,145,12,brass)
  })
  tile('pantry',474,164,290,164,(w,h)=>{
   for(let j=0;j<3;j++){
    const y=53+j*54
    for(let x=7;x<267;){
     const v=15+(r()*10|0),a=20+(r()*19|0)
     const c=['#74432e','#6a6745','#485656','#6c382a'][r()*4|0]
     fill(c,x,y-a,v,a);fill(c,x+2,y-a-4,v-4,5)
     fill('#886843',x+1,y-a-6,v-2,4);fill('#d2b078',x+2,y-a-6,v-5,1)
     fill('#bf995f',x,y-a*.7,v,a*.39);fill('#633a28',x+3,y-a*.56,v-6,2)
     fill('#140f1377',x+v-5,y-a,5,a);fill('#ffd98a9c',x+2,y-a,2,a-4)
     x+=v+2+r()*4
    }
    fill('#604330',0,y-2,w,5);fill('#ba8952',0,y-2,w,1)
   }
  })
  tile('cloth',0,300,312,64,(w,h)=>{
   fill('#57211e',0,0,w,h)
   for(let j=0;j<h;j+=2)fill('#150d1249',0,j,w,1)
   for(const y of [5,10,53,58])fill('#b68850',0,y,w,2)
   for(let x=0;x<w;x+=24){
    cut('#bb8d52',x,32,x+12,14,x+24,32,x+12,50)
    cut('#1c2527',x+4,32,x+12,21,x+20,32,x+12,43)
    fill('#ad703b',x+10,29,4,6)
   }
  })
  tile('rack',0,370,310,138,(w,h)=>{
   fill('#433228',0,0,w,h);border(w,h,'#1c1b19')
   for(let x=0;x<w;x+=22)fill('#160e11a0',x,0,2,h)
   text('FIELD KITS     /     RETURN',155,26,16,'#cea565',240)
   for(let i=0;i<8;i++){
    const x=29+i*36
    fill('#1b2020',x-15,35,31,91);nail(x,62)
    text('0'+(i+1),x,51,13,brass)
    if([1,4,5].includes(i))continue
    cut('#886743',x,63,x-7,92,x+7,92);cut(black,x,67,x-4,87,x+4,87)
    fill('#b6945f',x-9,87,18,25);fill('#6c4a33',x-6,91,12,2)
    text(['G.D.','','H.M.','O.H.','','','U.H.','K.K.'][i],x,103,7,black,15)
   }
  })
  tile('stew',318,332,108,108,(w,h)=>{
   fill('#6c3119',0,0,w,h)
   for(let i=0;i<480;i++){
    const x=r()*w,y=r()*h,a=r()*10
    fill('#401710',x,y,a+1,a*.71);fill(['#ce792e','#893217','#bab071','#786029'][i%4],x,y,a,a*.52)
    fill('#fff9ae81',x,y,a*.8,1)
   }
  })
  tile('crate',432,332,180,81,(w,h)=>{
   fill('#b39b70',0,0,w,h);border(w,h,'#674330')
   text('TOR   /   R–17',90,36,18,black,150)
   text('SALT   •   25 KG',90,60,15,red)
  })
  tile('tally',616,332,142,176,(w,h)=>{
   fill('#bfa574',0,0,w,h);fill(red,7,8,128,24)
   text('METZGER',71,26,16);nail(70,7)
   text('IN     KG     OUT',71,48,12,black)
   for(const x of [49,93])fill('#6b5141',x,51,1,117)
   for(let i=0;i<8;i++){
    const y=54+i*14
    fill('#7c6b4e',9,y,122,1)
    for(let j=0;j<3;j++){
     if(i===7&&j>0)continue
     const x=13+j*44
     for(let k=0;k<8;k++)cut('#47332a',x+k*3,y+9,x+4+k*3,y+3+r()*6,x+2+k*3,y+10)
    }
    if(i%3===0)fill(red,8,y+7,122,1)
   }
  })
  tile('tag',432,418,72,28,(w,h)=>{
   fill('#af864e',0,0,w,h);nail(5,12)
   text('05  R.V.',40,19,12,black,55)
  })
  tile('brass',318,448,290,60,(w,h)=>{
   fill('#ab7946',0,0,w,h);border(w,h,'#352422')
   text('WINTERJAGD',145,39,26,'#31211b',220,'serif')
  })
 },false)
 map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false
 const ink=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide})
 ink.name='Feast Hall • painted details'
 function print(id,x,y,z,w,h,angle=0,tint=0xffffff){
  rect(new T.Vector3(x,y,z),new T.Vector3(w*Math.cos(angle),0,-w*Math.sin(angle)),new T.Vector3(0,h,0),tint,ink,...uv[id])
 }
 return {ink,print,uv}
}
