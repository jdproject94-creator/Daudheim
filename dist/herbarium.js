// 16 original 64 px cutouts. Work in discrete ink ramps, with a shaded
// underside, broken sunward edge and a small gap between adjacent prints.
import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
const {sin,cos,abs,floor,round,min,max,hypot,PI}=Math
const olive=[0x201f17,0x393a24,0x555932,0x747947,0x98995c,0xbeb17a,0xddc690]
const sedge=[0x171e19,0x283327,0x414e32,0x586a43,0x7c8952,0xa4a569,0xc7bf86]
const straw=[0x251912,0x483222,0x6c4830,0x90623b,0xad824e,0xceab70,0xe8ce94]
const copper=[0x261912,0x4b291b,0x783e20,0x9e5528,0xc17a3f,0xd99855,0xefbe79]
const wood=[0x171411,0x302219,0x48382a,0x71543d,0x927259,0xb0956b,0xcbb17f]
const red=[0x230e0f,0x451317,0x711e1b,0x962923,0xb74230,0xd55b37,0xe19553]
const blue=[0x18192a,0x2c2943,0x393957,0x514e80,0x706da3,0x958fc0,0xc2bdda]
const wax=[0x141915,0x212f25,0x304732,0x496040,0x6d7848,0x87915c,0xb9b87f]

export function herbarium(){
 const pixels=new Uint8Array(256*256*4)
 for(let tile=0;tile<16;tile++){
  const roll=rng(389721+tile*135791)
  const R=(a,b)=>a+roll()*(b-a)
  function dot(x,y,p,k){
   x=round(x);y=round(y)
   if(x<2||x>61||y<2||y>61)return
   const i=((tile%4)*64+x+(floor(tile/4)*64+63-y)*256)*4
   const ink=p[min(6,max(0,floor(k)))]
   pixels[i]=ink>>16;pixels[i+1]=ink>>8;pixels[i+2]=ink;pixels[i+3]=255
  }
  function stroke(x,y,u,v,p,t,w=1){
   const n=max(1,Math.ceil(max(abs(x-u),abs(y-v))))
   for(let j=0;j<=n;j++){
    const s=j/n,a=x+s*(u-x),b=y+s*(v-y)
    dot(a,b,p,t)
    if(w>1)dot(a+1,b,p,t-1)
    if(w>2)dot(a-1,b,p,t+1)
   }
  }
  // A folded leaf has a darker underside, a midrib and a torn or rolled lip.
  function blade(x,y,u,v,w,curl,p,k,teeth=0){
   const dx=u-x,dy=v-y,len=max(1,hypot(dx,dy)),nx=-dy/len,ny=dx/len
   for(let j=0;j<=len*1.5;j++){
    const t=j/(len*1.5),bow=sin(PI*t),d=curl*bow
    const width=w*bow**.72*(1-teeth*(j%6<2?1:0))
    const light=k+1.65*t+.6*bow
    for(let i=-floor(width);i<=width;i++){
     const lip=i===-floor(width)&&width>2
     dot(x+t*dx+nx*(d+i),y+t*dy+ny*(d+i),p,light+(lip?.9:i<0?.26:i===0&&width>1?1.2:-.93))
    }
   }
  }
  function bud(x,y,p,k){
   stroke(x-1,y,x+1,y,p,k,2);dot(x,y-1,p,k+1);dot(x-1,y,p,k+2)
  }
  // Moss cushions and spent leaf sheaths keep the foot dark.
  function foot(x,y){
   for(let j=0;j<23;j++){
    const u=x+R(-11,11),v=y-R(0,4)*(1-abs(x-u)/12)
    stroke(u-1,v,u+1,v,wax,R(.7,2.5),2)
    if(j%4===0)dot(u,v-1,olive,4)
   }
  }
  if(tile<4||tile===15){
   const rye=tile===3||tile===15,dry=tile===1||rye,wet=tile===2
   const p=dry?straw:wet?sedge:olive
   for(let j=0;j<3;j++){
    const base=20+j*11+R(-3,3)
    for(let n=0;n<(rye?4:8);n++){
     const side=n%2?1:-1,x=base+R(-3,3),rise=R(16,wet?57:46)*(n<2?.58:1)
     const reach=side*R(4,24),y=61-rise
     blade(x,61,x+reach,y,(wet?2.65:1.65)*R(.64,1.14),-side*R(1,8),n===1?straw:p,R(.9,2.35))
     if(n<2)stroke(x+reach,y,x+reach+side*6,y+6,p,3)
    }
    if(!wet){
     const x=base+R(-9,9),y=R(5,20),lean=tile===15?-1:1
     stroke(base,61,x-lean*3,32,p,2,2)
     stroke(x-lean*3,32,x,y+11,p,3)
     for(let n=0;n<11;n++){
      const a=x-lean*n*.23,b=y+n,sign=n%2?1:-1
      if(rye){
       stroke(a,b,a+2*sign,b-3,straw,sign>0?3:5,2)
       stroke(a+2*sign,b-3,a+3*sign+lean,b-6,straw,4)
      }else{
       stroke(a,b,a,b+1,p,3)
       if(n%3===1)stroke(a,b,a+sign*R(1,5),b-3,dry?straw:olive,4)
      }
     }
    }
   }
   foot(31,60)
  }else if(tile<=5){
   const old=tile===5,p=old?copper:sedge
   const spine=y=>32+sin((61-y)*.077)*(old?-3:2)
   for(let j=0;j<11;j++)for(const s of [-1,1]){
    const y=54-j*4.43+s*.62,x=spine(y),w=(old?27:24)*(old?1-.078*j:sin((j+4)*PI/15)**1.3)*R(.82,1.09)
    const tip=x+s*w,top=y-3-w*(old?.29:.4)
    blade(x,y,tip,top,old?2.27:1.96,s*1.6,p,1+j*.084+(s<0?.48:0),.4)
    // Secondary divisions on each pinna.
    for(let k=1;k<w/3.6;k++){
     const u=x+s*k*3.46,v=y+(top-y)*k*3.46/w+1
     stroke(u,v,u+s*2,v-2,p,k%2?3:4)
     stroke(u,v,u+s*2,v+1,p,2)
    }
   }
   blade(spine(13),13,spine(3),3,2.6,1,p,3,.35)
   for(let y=61;y>3;y--)stroke(spine(y),y,spine(y-1),y-1,old?straw:olive,2+(61-y)*.052,y>38?2:1)
  }else if(tile<=7){
   const p=tile===6?wax:olive
   stroke(32,61,31,42,p,3,3)
   for(let y=48;y>=4;y--){
    const t=(48-y)/44,x=31+sin(4*t)*4
    const w=(21+2*sin(y*.78))*sin(PI*t)**.6*(1.26-.63*t)
    for(let i=-floor(w);i<=w;i++){
     if(w<.01)continue
     if(tile===7&&hypot(i+13,y-26)<3)continue
     const vein=(y+floor(abs(i)*.61))%8===0
     dot(x+i,y,p,2.3+t*1.55+(i<0?.67:0)+(vein?.86:0)+(abs(i)<1?1.62:0)-.6*abs(i)/w)
    }
   }
   foot(32,60)
  }else if(tile<=9){
   const fruit=tile===8
   for(const dir of [-1,1]){
    let x=32,y=61
    for(let j=0;j<8;j++){
     const a=x+dir*R(-2,6),b=y-R(5,8)
     stroke(x,y,a,b,wood,2+j*.2,j<4?3:2)
     const s=j%2?1:-1,u=a+s*R(6,15),v=b-R(1,7)
     stroke(a,b,u,v,wood,3)
     stroke(a,b,a-3*s,b-3,straw,3)
     if(j>0){
      for(let k=0;k<4;k++)blade(u,v,u+R(-8,8),v+R(-8,4),3.2,.6,k===1?olive:wax,R(1,3))
      if(fruit&&j%3===1){bud(u,v+2,red,4);bud(u+3,v+3,red,3)}
     }
     x=a;y=b
    }
   }
   foot(32,60)
  }else if(tile===11){
   for(const side of [-1,1]){
    const x=32+side*R(5,12),y=R(4,17)
    stroke(32,61,x,y,sedge,3,2)
    stroke(x,y,x,y+12,wood,2,3)
    stroke(x-1,y+1,x-1,y+9,straw,3)
    stroke(x,y,x,y-5,straw,5)
    for(let j=0;j<5;j++)blade(32,61,x+side*R(-18,18),R(12,49),1.9,side*R(-6,6),sedge,R(1,2.5))
   }
  }else if(tile!==14){
   const white=[0x302820,0x5d4933,0x8c7453,0xb09768,0xc4b586,0xddd0a4,0xf1e4c4]
   for(const s of [-1,1]){
    const x=32+s*R(5,17),y=s<0?R(9,16):R(18,28)
    stroke(32,61,x,36,sedge,2,2);stroke(x,36,x,y,olive,3)
    for(let j=0;j<6;j++){
     const u=x+(32-x)*j/7,v=34+j*4
     blade(u,v,u+(j%2?1:-1)*R(7,15),v-8,1.65,2,sedge,2,.4)
    }
    if(tile===10)for(let i=-3;i<=3;i++){
     const b=y+abs(i)*.74
     stroke(x,y+9,x+i*3,b,olive,3)
     bud(x+i*3,b,white,3+i%2);bud(x+i*3+1,b-2,white,4)
    }else{
     const poppy=tile===12
     for(let j=0;j<(poppy?6:12);j++){
      const a=j*2.4
      blade(x,y,x+8*cos(a),y+6*sin(a)-2,poppy?4:2,1,poppy?red:blue,2+j%3)
     }
     bud(x,y,poppy?red:blue,0);dot(x-1,y-1,straw,5)
    }
   }
  }else{
   for(let y=-30;y<=30;y++)for(let x=-30;x<=30;x++){
    const a=Math.atan2(x,-y),r=hypot(x,y),edge=28+sin(a*5)+1.6*sin(a*3)
    if(r>edge||abs(a)<.12||hypot(x-18,y-17)<4)continue
    const vein=abs(sin(a*6+.14*sin(.3*r)))*r<2.4
    dot(x+32,y+32,r>edge-1?olive:wax,2.20+r*.048-.025*x+(vein?.87:0)+.38*sin(a*12)+.23*cos(x*.82+y*.34))
   }
  }
 }
 // Bleed pigment under the transparent fringe to protect the first mip.
 for(let i=256*4;i<pixels.length-256*4;i+=4)if(!pixels[i+3]){
  for(const j of [i-4,i+4,i-1024,i+1024])if(pixels[j+3]){
   pixels[i]=pixels[j];pixels[i+1]=pixels[j+1];pixels[i+2]=pixels[j+2];break
  }
 }
 const map=new T.DataTexture(pixels,256,256)
 map.name='Dornwald • pressed flora'
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter
 map.minFilter=T.NearestMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 return map
}
