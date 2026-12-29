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
  // Bent blades. Keep the stem dark where the rosette folds into itself.
  if(tile<4||tile===15){
   const hay=tile===3||tile===15
   for(let j=0;j<(hay?15:31);j++){
    const p=[olive,straw,sedge,straw][tile]||straw
    const x=R(17,47),dx=R(4,60)-x,h=R(18,hay?49:61)-abs(dx)*.28
    const bend=R(-6,6),light=R(-1.3,1.1),broad=tile===2||j%3===0
    let u=x,v=61
    for(let i=1;i<=h;i++){
     const t=i/h,a=x+dx*t*t+bend*sin(t*PI),b=61-i
     const k=light+t*4.6+roll()*.65
     stroke(u,v,a,b,p,k,t<.78&&broad?3:t<.86?2:1)
     u=a;v=b
    }
    if((hay&&j%2===0)||(tile===1&&j%7===0)){
     for(let n=0;n<10;n++){
      const a=u+dx*.012*n,b=v-n
      stroke(a,b,a+(n%2?1:-1)*(1.9-.13*n),b-R(1,4),p,3+roll()*3)
      dot(a,b,p,2)
     }
    }
   }
  }else if(tile<8){
   const p=[sedge,copper,olive,wax][tile-4]
   const mid=y=>31+sin(y*.094)*1.6
   for(let y=60;y>=4;y--){
    const f=(61-y)/58,x=mid(y)
    stroke(x,y,mid(y-1),y-1,p,1+4*f,2)
    if(y>51)continue
    for(const side of [-1,1]){
     const width=sin(f*PI)**.78*(tile===6?22:27)
     if(tile<6){
      if(y%4!==0)continue
      const reach=width*R(.8,1.12),sweep=R(5,11)
      for(let j=1;j<=reach;j++){
       const a=x+side*j,b=y-j/reach*sweep+sin(j*.39)*.6+side
       const k=1.1+2.4*f+roll()+j/reach
       dot(a,b+1,p,k-1);dot(a,b,p,k)
       if(j%4!==0&&j<reach-1)dot(a,b-1,p,k+1)
       if(j%4===1)dot(a,b-2,p,k+1)
      }
     }else{
      const n=width*(tile===6?.91+.09*sin(y*.56):.71+.19*sin(y*1.32))
      for(let j=1;j<n;j++){
       const vein=(y+floor(j*.6))%8
       const tone=1.3+f*1.9+side*.55+(vein===0?1.4:vein<3?-.4:0)
       dot(x+side*j,y,p,tone+roll()+(j>n-2?.84:0))
      }
     }
    }
   }
  }else if(tile<=10){
   const flower=tile===10,p=flower?olive:wood
   for(let j=-3;j<=3;j++){
    const x=31+R(-4,4),u=32+j*7.5+R(-3,3),v=9+abs(j)*4+R(-4,6)
    let a=x,b=61
    for(let i=1;i<=6;i++){
     const t=i/6,c=x+(u-x)*t+R(-2,2),d=61+(v-61)*t
     stroke(a,b,c,d,p,1+3*t,i<4?2:1)
     const s=i%2?1:-1
     stroke(c,d,c+s*R(3,8),d-5,p,3)
     if(!flower&&i>2)for(let k=-2;k<=2;k++)
      stroke(c+s*2,d-2,c+s*6+k,d-6+abs(k),olive,R(1,4))
     a=c;b=d
    }
    if(flower)for(let k=-5;k<=5;k++){
     const y=b-5+abs(k)*.46
     stroke(a,b,a+k,y,straw,3)
     dot(a+k,y-1,straw,R(4,7));dot(a+k,y-2,straw,6)
    }
    if(tile===9)for(let k=0;k<4;k++){
     const x=a+R(-5,5),y=b+R(-1,5)
     for(let i=-1;i<=1;i++)stroke(x+i,y-1,x+i,y+1,red,3-i)
     dot(x-1,y-1,red,6);dot(x,y+1,red,1)
    }
   }
  }else if(tile<=13){
   for(let j=-1;j<=1;j++){
    const x=32+j*15+R(-3,3),y=10+abs(j)*R(5,17)
    stroke(32+j*6,61,x+2,31,olive,2,2);stroke(x+2,31,x,y,olive,4,2)
    for(let i=0;i<4;i++)stroke(32+j*6,60,x+(i%2?9:-9),R(26,51),olive,2+i*.5,2)
    if(tile===11){
     stroke(x,y+9,x,y-5,straw,5)
     for(let i=-2;i<=2;i++)stroke(x+i,y-2+abs(i),x+i,y+9-abs(i),wood,3-i)
     for(let i=0;i<18;i++)dot(x+R(-2,2),y+R(-1,9),straw,R(1,5))
    }else{
     const p=tile===12?red:blue
     for(let i=0;i<36;i++){
      const a=i*PI/18,r=tile===12?5+1.6*cos(a*5):R(3,7)
      stroke(x,y,x+r*sin(a),y+r*cos(a)*.76,p,3.7-1.6*cos(a)+roll(),2)
     }
     stroke(x-1,y,x+1,y,p,0,2);dot(x,y-1,straw,5)
    }
   }
  }else{
   for(let y=-29;y<=29;y++)for(let x=-29;x<=29;x++){
    const a=Math.atan2(x,y),r=hypot(x,y),edge=28+sin(a*7)+cos(a*3)
    if(r>edge||abs(a)<.21&&y>1)continue
    const vein=abs(sin(a*7+.05*sin(r*.5)))*r
    dot(32+x,32+y,r>edge-2&&roll()<.32?straw:wax,2.3+roll()*1.5-x*.029+(vein<1.35?1.4:0)+(r>edge-1?1:0))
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
