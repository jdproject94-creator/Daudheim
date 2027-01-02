import * as T from './lib/three.module.min.js'
import {operativeFabric} from './operative-textile.js'
import {paintLegs} from './operative-legs.js'
import {paintArms} from './operative-arms.js'
let fabric,surface
const edge=0x232c38
export function researchCloth(){
 if(!fabric)fabric=operativeFabric(p=>{
  paintLegs(p,true);paintArms(p,true)
  const {data,rect,line,pixel}=p
  for(let y=208;y<256;y++)for(let x=0;x<64;x++){
   const i=(y*256+x)*4,v=(data[i]+data[i+1]+data[i+2])/3
   data[i]=v*.87;data[i+1]=v*.96;data[i+2]=v*1.09
  }
  for(let y=201;y<244;y++)for(let x=144;x<208;x++){
   const i=(y*256+x)*4
   data[i]+=7;data[i+1]+=14;data[i+2]+=13
  }
  rect(144,200,32,10,0x363f49)
  rect(144,209,32,11,0xbfc4c3)
  line(144,220,175,220,edge)
  rect(176,244,32,3,0xbec4bf);rect(176,247,32,1,edge)
  // Distinct slate twill: layered broad folds, compact stitching and
  // irregular dye accents. All values are linear atlas texels.
  for(let y=202;y<244;y++)for(let x=144;x<208;x++){
   const i=(y*256+x)*4,t=x%32
   const pale=y<221&&x<176,amp=pale?.09:.22
   const fold=Math.sin(t*.43+y*.26)+.38*Math.cos(t*.22-y*.71)
   const weave=((x+2*y)%4<2?1:-1)*.035
   const shade=1+amp*fold+weave+.06*Math.sin((x>>1)*31+(y>>1)*17)
   for(let k=0;k<3;k++)data[i+k]=Math.max(0,Math.min(255,data[i+k]*shade))
  }
  for(const x of [148,180]){
   line(x,223,x,241,0x273c50)
   for(let y=223;y<241;y+=3)pixel(x+1,y,0x788a96)
  }
  // Slate knee/leg fabric: retain pockets, boots and knee reinforcements.
  for(let y=208;y<256;y++)for(let x=0;x<64;x++){
   const i=(y*256+x)*4,fold=.14*Math.sin(x*.31-y*.54)+.07*Math.cos(x*.82+y*.67)
   for(let k=0;k<3;k++)data[i+k]=Math.max(0,Math.min(255,data[i+k]*(1+fold)))
  }
  // Bound sleeve pocket below the Institute patch and a reinforced cuff.
  const seam=0x738794,tab=0xb57c3b
  line(145,209,174,209,0x788793)
  line(152,226,167,224,edge)
  line(152,227,167,225,seam)
  line(152,226,153,237,edge)
  line(153,237,167,236,edge)
  rect(164,225,2,4,tab)
  for(let x=154;x<166;x+=3)pixel(x,236,seam)
  for(const y of [214,233,242]){
   line(177,y,206,y,edge)
   for(let x=178;x<206;x+=3)pixel(x,y+1,seam)
  }
  rect(186,239,10,3,edge)
  rect(187,239,7,1,seam)
  line(33,213,46,213,edge)
  for(let x=34;x<46;x+=3)pixel(x,212,seam)
  rect(43,212,2,3,tab)
 })
 return fabric
}
// One shared sRGB sheet baked from the panel master. The Node wardrobe
// harness only needs the UVs and material bindings.
export function equipment(){
 if(surface)return surface
 const map=typeof Image==='undefined'?new T.Texture():new T.TextureLoader().load(new URL('./mimir/expedition.png?v=deep-pool',import.meta.url).href)
 map.colorSpace=T.SRGBColorSpace
 map.flipY=false
 map.magFilter=map.minFilter=T.NearestFilter
 map.generateMipmaps=false
 surface=new T.MeshLambertMaterial({map,flatShading:true,vertexColors:true,side:T.DoubleSide,alphaTest:.38})
 return surface
}
