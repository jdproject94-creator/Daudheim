// A shared 256-square finish sheet. Two independent steel faces, an unrolled
// grip, then fittings. Fixed texels stay on the metal at every viewing angle.
import {DataTexture,NearestFilter,SRGBColorSpace} from './lib/three.module.min.js'
let sheet
export function finish(){
 if(sheet)return sheet
 const data=new Uint8Array(256*256*4)
 let seed=500
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const hash=(x,y)=>((Math.imul(x,123417)^Math.imul(y,823451)^Math.imul(x*y,53719))>>>5&255)/255-.5
 const grain=(x,y)=>hash(x>>2,y>>2)*17+hash(x>>4,y>>3)*18+hash(x,y)*14
 const put=(x,y,v,cool=0)=>{
  const i=(y*256+x)*4
  v=Math.min(250,Math.max(60,Math.round(v/4)*4))
  data[i]=v-cool;data[i+1]=v;data[i+2]=Math.min(255,v+cool);data[i+3]=255
 }
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const tooth=grain(x,y),dither=((x^y)&1)?3:-3
  if(y<128){
   const z=((y&63)-32)/12,along=x/13
   const brushing=hash(x>>4,y)*17+hash(x>>2,y)*8
   const shadow=48*Math.exp(-Math.max(0,along-.53)*1.75)
   const edge=z<-.65,channel=z>.4&&z<1.12&&x>50&&x<157
   const wear=edge?12*hash((x+Math.floor(4*z))>>1,y>>4):0
   const patch=hash(x>>3,(y+(x>>2))>>3)
   put(x,y,202+tooth+brushing+dither+wear-shadow+patch*21+
    (edge?12-16*(z+2):channel?-18:6*z),patch>0?3:0)
  }else if(y<208){
   const u=(x-5)/16-7.5,v=y-128
   const rib=(u+5)/1.48,local=rib-Math.floor(rib)
   const groove=u>=-5&&u<3.9?Math.min(1,Math.min(local,1-local)*8):1
   const rub=Math.max(0,1-Math.abs(u+.45)/5)*Math.max(0,Math.cos((v-19)*Math.PI/20))
   put(x,y,146+groove*47+tooth*1.4+rub*32+dither+hash(x,v)*22)
  }else{
   const z=(y-232)/6
   const valley=Math.max(0,1-Math.abs(z)/2.2)
   put(x,y,202+tooth*1.3+hash(x>>2,y)*14-27*valley+dither)
  }
 }
 // Broken honing tracks, short scuffs across the flats and bright rub points.
 function score(x,y,dx,dy,level){
  const steps=Math.max(Math.abs(dx),Math.abs(dy))
  for(let i=0;i<=steps;i++){
   const a=Math.round(x+dx*i/steps),b=Math.round(y+dy*i/steps)
   if(a<0||a>255||b<0||b>255||rand()<.18)continue
   put(a,b,level+rand()*12)
  }
 }
 for(const side of [0,64]){
  for(let i=0;i<69;i++)score(15+rand()*217,side+9+rand()*46,2+Math.floor(rand()*15),rand()<.7?0:1,i%4?224:148)
  for(let i=0;i<17;i++)score(35+rand()*169,side+16+rand()*28,2+Math.floor(rand()*6),2+Math.floor(rand()*6),i%3?230:141)
  for(let i=0;i<24;i++)score(25+rand()*169,side+4+rand()*3,1+Math.floor(rand()*6),0,246)
 }
 for(let i=0;i<140;i++)score(rand()*245,130+rand()*73,1,1+Math.floor(rand()*3),i%4?215:143)
 for(let i=0;i<80;i++)score(rand()*244,211+rand()*39,1+Math.floor(rand()*6),rand()<.6?0:2,i%3?229:133)
 sheet=new DataTexture(data,256,256)
 sheet.name='FM-500 • steel, polymer and hardware'
 sheet.colorSpace=SRGBColorSpace
 sheet.magFilter=sheet.minFilter=NearestFilter
 sheet.generateMipmaps=false;sheet.flipY=false;sheet.needsUpdate=true
 return sheet
}
