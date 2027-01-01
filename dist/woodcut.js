// Draw the twigs at three samples per axis before cutting the pixel atlas.
// The root of a spray is at left centre (needles) or bottom centre (leaves).
import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
const {sin,cos,floor,round,abs,min,max,PI}=Math
export const SPRAY=144,CUTS=3,GUTTER=3
const leaves=[
 [0x121b1e,0x1e2b2a,0x2a3b34,0x395045,0x516353,0x6e7961,0x919573],
 [0x191f20,0x29312a,0x384437,0x4c5941,0x66704c,0x808458,0xa6a36b],
 [0x14191e,0x1b2729,0x293935,0x3a4c45,0x4c6159,0x68796a,0x929b7f],
 [0x28241f,0x3e3b28,0x5b5631,0x7b7039,0x998645,0xb49a51,0xd7b870],
 [0x251e20,0x412621,0x5e3325,0x80412b,0x9f5530,0xba703c,0xe09d5a],
 [0x231f20,0x372f2a,0x493e34,0x64584a,0x82745e,0x998c72,0xb0a284]
]
export function pixelMap(canvas){
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapLinearFilter
 return map
}

const samples=3,edge=SPRAY*samples
function cut(pixels,t,row){
 const random=rng(52103+t*713+row*1373),r=(a,b)=>a+(b-a)*random()
 const colour=k=>leaves[t][max(0,min(6,floor(k)))]
 const twig=[0x24211e,0x392e24,0x534333,0x776046,0x998565]
 function stroke(x,y,u,v,width,c){
  // Leave space for the ends of needles and the highest twigs.
  if(t>=3){
   x=72+(x-72)*.73;u=72+(u-72)*.73
   y=141+(y-141)*.74;v=141+(v-141)*.74
  }else{
   x=3+(x-3)*.84;u=3+(u-3)*.84
   y=72+(y-72)*.81;v=72+(v-72)*.81
  }
  x*=samples;y*=samples;u*=samples;v*=samples
  const n=max(1,Math.ceil(max(abs(x-u),abs(y-v)))),dx=(u-x)/n,dy=(v-y)/n
  const size=max(1,round(width*samples))
  for(let k=0;k<=n;k++,x+=dx,y+=dy){
   const a=round(x-size*.5),b=round(y-size*.5)
   if(a<0||a+size>=edge||b<0||b+size>=edge)continue
   for(let j=b;j<b+size;j++)for(let i=a;i<a+size;i++)pixels[i+edge*j]=c
  }
 }
 function branch(x,y,u,v,w){
  stroke(x,y,u,v,w,twig[1])
  stroke(x,y-w*.32,u,v-w*.32,w*.41,twig[w>1?3:2])
 }
 if(t<3){
  // Laterals alternate along the rachis. Short shoots carry the needles,
  // leaving more of the old wood exposed on the broken fir and pine.
  const pine=t===1,broken=t===2,phase=r(0,6),tip=pine?-16:broken?5:r(-8,11)
  const spine=f=>72+tip*f+(row===1?-1:1)*sin(PI*f)*(6+3*cos(7*f+phase))
  for(let i=0;i<22;i++)branch(3+5.9*i,spine(i/22),3+5.9*(i+1),spine((i+1)/22),3.1-.103*i)
  function brush(x,y,a,len,light){
   const c=cos(a),s=sin(a)
   stroke(x,y,x+c*len,y+s*len,1.35,colour(light-.8))
   const n=pine?11:10
   for(let k=0;k<n;k++){
    const f=k/n,angle=a+(k%2?1:-1)*r(.3,1.1)
    const l=(pine?10:6.7)*r(.68,1.22)*(1-.43*f)
    const b=x+c*f*len,d=y+s*f*len
    stroke(b,d,b+l*cos(angle),d+l*sin(angle),r(.54,1.32),colour(light+r(-1.24,1.13)+.73*f))
   }
  }
  for(let j=0;j<30;j++){
   const f=(j+r(.3,.86))/31,side=j%2?1:-1,x=3+129.8*f,y=spine(f)
   const dry=broken?random()<.29:f<(pine?.29:.086)&&random()<.71
   const span=(.39+.61*sin(f*3.12))*r(.54,1.06)
   const dx=min(132-x,(pine?49:32)*span),dy=side*span*(pine?37:side>0?55:44)
   const elbow=(row===2?5:-6)*sin(j*.92+phase)
   const light=1.44+(side<0?.87:.11)+r(-.49,.49)+.31*cos(j*1.43)
   let px=x,py=y
   for(let i=1;i<=9;i++){
    const q=i/9,u=x+dx*q+elbow*sin(PI*q),v=y+dy*q+(pine?8:-6)*sin(PI*q)
    branch(px,py,u,v,1.7-1.09*q)
    if(!dry&&q>(pine?.48:.11)){
     const a=Math.atan2(v-py,u-px)+(i%2?.8:-.8)*side
     brush(u,v,a,r(9,18)*(1-.4*q),light+1.48*q)
     if(i===9||i%3===0)brush(u,v,a-.64*side,r(7,13),light+1.8*q)
    }
    px=u;py=v
   }
  }
  brush(123,spine(.91),-.16,23,4.3)
  return
 }

 const birch=t===3,bare=t===5
 function leaf(x,y,angle,len,k){
  const a=cos(angle),b=sin(angle),width=len*(birch?.41:.34)
  const lit=colour(k+.87),shade=colour(k-.45),rib=colour(k+1.52),rim=colour(k-1.14)
  for(let j=0;j<2*len;j++){
   const f=j/(2*len),w=width*(birch?min(1,f*4)*(1-f**1.33):sin(PI*f)**.75)
   const u=x+a*j*.5,v=y+b*j*.5
   stroke(u-w*b,v+w*a,u,v,.55,shade)
   stroke(u,v,u+w*b,v-w*a,.55,lit)
   if(j%3)stroke(u-w*b,v+w*a,u-w*b,v+w*a,.41,rim)
  }
  stroke(x,y,x+len*a*.73,y+len*b*.73,.43,rib)
 }
 // Irregular forks with paired leaf stems. Keep bare terminal twigs legible
 // against the sky. Each cut has its own branching and gaps in the crown.
 function twiglet(x,y,a,len,tone){
  const bend=r(-.43,.43),count=bare?4:6
  for(let i=0;i<count;i++){
   const side=i%2?1:-1,f=(i+1)/count
   a+=bend/count+r(-.17,.17)
   const u=max(-6,min(150,x+len/count*cos(a))),v=max(-26,min(125,y+len/count*sin(a)))
   branch(x,y,u,v,1.13-.61*f)
   const out=a+side*r(.59,1.3)
   if(bare){
    if(random()<.66)branch(u,v,u+9*cos(out),v+9*sin(out),.58)
   }else if(random()>.09){
    const s=birch?r(5.5,10):r(7,12)
    leaf(u,v,out,s,tone+r(-.77,.62)+.66*f)
    if(i===count-1)leaf(u,v,a,s*.96,tone+1)
   }
   x=u;y=v
  }
 }
 let x=72,y=141
 const tilt=r(-.13,.13)
 for(let j=0;j<11;j++){
  const u=x+tilt*10+r(-5,5),v=y-r(9,12),sign=j%2?-1:1
  branch(x,y,u,v,3.8-.26*j)
  x=u;y=v
  const reach=(.34+.66*sin((j+1)*.26))*r(35,54)
  let a=u,b=v,ang=-PI/2+sign*r(.61,1.47)
  const light=1.61+.13*j+r(-.58,.64)
  for(let i=1;i<=5;i++){
   const d=reach/5
   ang-=sign*r(-.18,.32)
   const p=a+d*cos(ang),q=max(-10,b+d*sin(ang))
   branch(a,b,p,q,2.18-.28*i)
   const turn=ang+sign*(i%2?-1:1)*r(.44,1.27)
   const dir=birch&&i%2===0?PI/2-sign*r(-.17,.55):turn
   twiglet(p,q,dir,r(14,29),light+.14*i)
   if(i===5)twiglet(p,q,ang,r(14,22),light+.84)
   a=p;b=q
  }
 }
 twiglet(x,y,-1.51,16,4)
}
let sheet
export function sprayMap(){
 if(sheet)return pixelMap(sheet)
 const tile=document.createElement('canvas')
 tile.width=6*SPRAY;tile.height=CUTS*SPRAY
 const ctx=tile.getContext('2d'),im=ctx.createImageData(tile.width,tile.height),d=im.data
 const pixels=new Uint32Array(edge*edge)
 for(let row=0;row<CUTS;row++)for(let t=0;t<6;t++){
  pixels.fill(0)
  cut(pixels,t,row)
  // Average only painted samples. A hard coverage cut keeps the transparent
  // silhouettes crisp, without halos or subpixel noise in the distance.
  for(let y=GUTTER;y<SPRAY-GUTTER;y++)for(let x=GUTTER;x<SPRAY-GUTTER;x++){
   let n=0,R=0,G=0,B=0
   for(let j=0;j<samples;j++)for(let i=0;i<samples;i++){
    const c=pixels[x*samples+i+(y*samples+j)*edge]
    if(c){R+=c>>16;G+=c>>8&255;B+=c&255;n++}
   }
   if(n<3)continue
   const p=4*(t*SPRAY+x+(row*SPRAY+y)*tile.width)
   d[p]=round(R/n/4)*4;d[p+1]=round(G/n/4)*4;d[p+2]=round(B/n/4)*4;d[p+3]=255
  }
 }
 ctx.putImageData(im,0,0)
 sheet=tile
 return pixelMap(tile)
}
