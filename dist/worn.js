import * as T from './lib/three.module.min.js'
import {brush} from './pigment.js'
import {dyes,skinColor} from './lineage.js'

// Gloves belong to the chosen body pattern. Isolated hand studies can
// still request a bare hand without putting a glove into inventory.
export function glovesFor(gear){
 if(gear&&'gloves' in gear)return gear.gloves
 return ({ghost:'tac',bastion:'bracer',winter:'fang',eclipse:'fist',ion:'tac',heavy:'bracer',reeds:'fang'})[gear?.vest]||'gloves'
}
export function clothColor(g,identity){
 return g?.vest&&g.vest!=='vest'?tints[g.vest]:dyes[identity?.coat]??dyes[1]
}
export const tints={
 vest:0x343e49,scout:0x7c6040,heavy:0x586062,ghost:0x35423d,eclipse:0x34303e,winter:0x784637,bastion:0x353937,ion:0xb4beaf,reeds:0x55654a,
 gloves:0x514433,tac:0x303934,bracer:0x665948,fist:0x4b4654,fang:0x8a633e,
}
export const bareSkin=0xc58d67
export const panels={
 // Knuckle shell, welt, specular, gloss.
 gloves:[0x322b25,0xb0956e,0x24211c,13],
 tac:[0x191f21,0x667465,0x1e2221,28],
 bracer:[0x8d918b,0xc8a568,0x5e666a,44],
 fist:[0x31293c,0xd5a551,0x464151,30],
 fang:[0x291e18,0xd8b277,0x35271c,19]
}

// Material-space texture on the animated finger UVs. Avoid screen-space
// noise and keep the suede, moulded rubber and exposed skin distinct.
const swatches=new Map()
function swatch(id){
 if(swatches.has(id))return swatches.get(id)
 const n=32,tile=new Uint8Array(4*n*n)
 const rubber=id==='tac',metal=id==='bracer'||id==='fist'
 let seed=36215
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(x+n*y)
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const grain=seed>>>28
  const fold=Math.sin(.589*x+Math.sin(.39*y))+.7*Math.sin(.98*y+.59*x)
  const level=!id?226+grain+(fold>1.39?7:fold< -1.38?-18:0):
   rubber?((x&3)<2&&(y&3)<2?240:165)+grain:
   metal?194+grain*2+((x+2*y)%16===0?29:0):
   187+grain*2+Math.round(fold*1.5)*14
  tile[i]=Math.min(255,level+(!id&&fold< -1?12:0))
  tile[i+1]=tile[i+2]=Math.min(255,level)
  tile[i+3]=255
 }
 const map=new T.DataTexture(tile,n,n)
 map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapLinearFilter
 map.generateMipmaps=true;map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
 swatches.set(id,map)
 return map
}

function luma(c,i){return c.getX(i)*.25+c.getY(i)*.65+c.getZ(i)*.1}
// Remove the original green dye in linear space, retaining the occlusion
// baked into folds, stitched edging and wrist bindings.
export function clothShade(g){
 const src=g.attributes.color
 const dst=new T.BufferAttribute(new Float32Array(src.count*3),3)
 for(let i=0;i<src.count;i++){
  const a=Math.min(3.1,.12+24*luma(src,i))
  dst.setXYZ(i,a,a,a)
 }
 g.setAttribute('color',dst)
}

// The packed meshes use different vertex splits for each pose, with common
// triangle runs for the floating overlays. Keep the continuous palm, five
// digits, thumb web and finger bridges when the player removes the gloves.
function gloveLayers(g){
 const part=new Uint8Array(g.attributes.position.count),idx=g.index.array
 const span=(start,end,layer)=>{for(let t=3*start;t<3*end;t++)part[idx[t]]=layer}
 switch(idx.length/3){
  case 1198: // Firearm right
   span(936,1034,2)
   // falls through
  case 964:
   span(92,300,1);span(772,800,1)
   break
  case 1132: // Blade right
   span(1020,1072,2);span(108,332,1)
   break
  case 1076:
   span(964,1016,2);span(108,332,1)
   break
 }
 return part
}

export function makeWardrobe(mats){
 const gloves=mats.gloves=new T.MeshPhongMaterial({vertexColors:true})
 const coat=mats.sleeve=brush(mats[2].clone(),'cloth')
 const plate=mats.plate=brush(mats[2].clone(),'cloth')
 const pieces=[]
 let style,colors,lastCoat,lastPlate,lastTone
 function update(gear,identity){
  const dye=clothColor(gear,identity),armor=tints[gear?.vest]??dye
  if(lastCoat!==dye){lastCoat=dye;coat.color.setHex(dye)}
  if(lastPlate!==armor){lastPlate=armor;plate.color.setHex(armor)}
  const key=glovesFor(gear)
  const id=Object.hasOwn(panels,key)?key:null
  const tone=skinColor(identity)??bareSkin
  if(style===id&&(id||lastTone===tone))return
  style=id;lastTone=tone
  const [shell,thread,specular,shininess]=panels[id]||[tone,tone,0x16110e,10]
  colors=[tints[id]??tone,shell,thread].map(c=>new T.Color(c))
  gloves.map=swatch(id);gloves.specular.setHex(specular);gloves.shininess=shininess
  for(const paint of pieces)paint()
 }
 function bind(g,layer=gloveLayers(g)){
  // Partition once so changes only adjust the draw count and vertex paint.
  // Leave the source index and all morph target arrays intact for other rigs.
  const index=g.index.array,order=new index.constructor(index.length)
  let count=0
  for(let i=0;i<index.length;i+=3)if(!layer[index[i]]){order[count++]=index[i];order[count++]=index[i+1];order[count++]=index[i+2]}
  let end=count
  for(let i=0;i<index.length;i+=3)if(layer[index[i]]){order[end++]=index[i];order[end++]=index[i+1];order[end++]=index[i+2]}
  g.setIndex(new T.BufferAttribute(order,1))
  const src=g.attributes.color,shade=new Float32Array(src.count)
  for(let i=0;i<src.count;i++)shade[i]=Math.min(1.6,Math.sqrt(luma(src,i)*(layer[i]===1?45:layer[i]===2?7:22)))
  const dst=new T.BufferAttribute(new Float32Array(src.count*3),3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('color',dst)
  function paint(){
   g.setDrawRange(0,style?order.length:count)
   for(let i=0;i<shade.length;i++){
    const c=colors[layer[i]],v=style?shade[i]:.76+.26*shade[i]
    dst.setXYZ(i,c.r*v,c.g*v,c.b*v)
   }
   dst.needsUpdate=true
  }
  paint();pieces.push(paint)
 }
 update()
 return {bind,update}
}
