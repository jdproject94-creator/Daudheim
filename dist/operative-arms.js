import {Float32BufferAttribute} from './lib/three.module.min.js'
import {inkAt} from './allegiances.js'
import {pattern} from './m01-patterns.mjs'
import {sleeveCut} from './m01-tailor.js'
// The first loft of each joint remains the deforming cloth. The mirrored
// half-wrap puts the long seam along the inner forearm on either side.
export function operativeSleeves(kit,a,b,s,service=false,player=false){
 // The moving shoulder exposes the last ring as the rifle comes up.
 // Close it with the same deforming rim. Bow its UVs across the cloth
 // island so the cap triangles sample a patch instead of a single line.
 const crown=[201,202,204,206,207,206,204,202]
 const panel=(x,v,caps)=>({caps,tailor:g=>pattern(g,x===145?'arm':'fore'),uv:(row,side)=>{
  const y=player&&caps==='top'&&row===v.length-1?crown[side]:v[row]
  return [x+Math.abs((side+4+2*s)%8-4)*7.5,y]
 }})
 kit.drape(a,0xffffff,sleeveCut([
  [-.374,.04,.041,0,0,.01],[-.309,.07,.074,0,-.004,.022],
  [-.224,.079,.082,0,0,.017],[-.134,.083,.086],[-.039,.086,.088],
  service?[.033,.055,.056,-.017*s,0,.009]:[.036,.051,.054]
 ],[null,[383,.016,.019],[367,.021,.024],[359,.016,.009],[343,.012,.005],null]),.96,8,null,null,panel(145,[254,245,235,222,209,201],service||player?'top':'none'))
 if(!b)return
 kit.drape(b,0xffffff,sleeveCut([
  [-.305,.046,.047,0,0,.01],[-.253,.058,.06,0,0,.01],[-.21,.066,.069],
  [-.105,.073,.078],[-.018,.07,.072],[.059,.039,.04]
 ],[[423,.014,.012],[415,.022,.021],[407,.014,.014],[399,.014,.015],[391,.016,.016],null]),.96,8,null,null,panel(177,[254,247,240,225,211,201],'bottom'))
}

export function paintArms({rect,line,pixel},field=false){
 const shadow=0x131920,iron=0x3c4754,steel=0x778795,dark=0x242c36,metal=0x526377
 const blue=0x455c74,naval=0x28384b,sky=0x526b81,pale=0x71879c
 rect(144,176,112,80,dark)
 // Irregular stepped dye and angular folds stamped into the sleeve islands.
 rect(144,200,64,56,blue)
 for(let j=0;j<16;j++)for(let i=0;i<20;i++){
  const x=145+3*i+(j%3),y=201+j*3,k=(i*53+j*41+i*j*7)%13
  if(k<5)rect(x,y,3,3,k<2?0x394e65:sky)
  if(k===10)rect(x,y+1,2,1,0x688096)
 }
 for(const x of [145,177]){
  line(x+2,201,x+2,254,naval);line(x+3,206,x+3,252,sky)
  line(x+6,216,x+21,221,naval);line(x+9,216,x+21,220,pale)
  line(x+10,233,x+26,229,naval);line(x+12,233,x+23,229,pale)
 }
 rect(144,229,32,10,naval);rect(144,230,32,7,pale)
 rect(144,230,32,1,0x92a8b5);rect(144,236,32,1,sky)
 for(let x=145;x<176;x+=3)pixel(x,235,blue)
 rect(151,240,19,12,dark);rect(152,241,17,9,metal);rect(153,242,15,8,iron)
 for(const y of [244,247])rect(155,y,11,1,dark)
 rect(176,239,32,16,naval);rect(176,240,32,3,sky);rect(176,245,32,10,dark)
 rect(176,247,32,4,shadow);rect(187,246,10,6,metal);rect(189,247,6,4,dark)
 if(field){
  for(let y=201;y<244;y++)for(let x=144;x<208;x++){
   const t=x%32,fold=Math.sin(t*.36+y*.19)+Math.cos(y*.61+t*.22)*.55+.25*Math.sin(37*x+62*y)
   pixel(x,y,[0x232c40,0x2b374e,0x35435d,0x404f68,0x495872][Math.round(2+fold)])
  }
  for(const x of [145,177])line(x+3,202,x+3,243,0x20283c)
  // Spare pixels between the radio trim and sleeve print. This small
  // bellows pouch shares the webbing and fastener colours of the vest.
  rect(209,186,31,15,0x24251f)
  rect(211,188,27,11,0x3c3e33)
  rect(212,188,25,4,0x535448)
  rect(212,189,25,1,0x606052)
  rect(212,192,25,1,0x20221e)
  for(const x of [213,233]){
   rect(x,193,2,5,0x292c25);rect(x+1,193,1,4,0x494b3e)
  }
  rect(222,188,5,10,0x292b25);rect(223,188,3,9,0x434637)
  rect(220,192,9,3,0x181b19);rect(222,193,5,1,0x68685a)
  // Shield ink occupies the spare stock island on the Field atlas.
  rect(209,201,47,55,0x34425a)
  rect(215,213,35,30,0x1b202a)
  rect(216,214,33,28,0x485364)
  rect(217,215,31,26,0x303434)
  for(let y=0;y<24;y++)for(let x=0;x<29;x++)
   if(inkAt(3,(x+.5)*100/29,(y+.5)*100/24))pixel(218+x,216+y,0xc3c1b3)
  // Reduced version of the player jacket rib knit and turned hem.
  rect(176,244,32,12,0x182333)
  rect(176,245,32,1,0x35465b)
  for(let x=176;x<208;x++){
   rect(x,247,1,7,[0x212429,0x2e3237,0x34383c,0x292d32][x%4])
   if(x%4<2){pixel(x,248,0x414448);pixel(x,249,0x242629);pixel(x,253,0x414448)}
  }
  rect(176,254,32,1,0x17191c)
  // Bias-cut reinforcement shares the elbow fold and cannot detach.
  rect(144,244,32,12,0x283146)
  for(let y=0;y<13;y++){
   const w=7-Math.max(0,Math.abs(y-6)-3)
   rect(160-w,241+y,w*2,1,y===0||y===12?0x1c232e:0x2c3238)
   if(y%2===0)pixel(161-w,241+y,0x484b4a)
  }
 }
 if(field)return
 // Upper rail and stamped receiver with safety lever and selector stamps.
 rect(145,178,83,22,iron);rect(145,180,83,3,shadow)
 for(let x=146;x<226;x+=2)rect(x,181,1,2,metal)
 rect(146,184,80,1,steel);rect(145,195,83,5,dark)
 rect(153,186,23,5,shadow);rect(155,187,12,3,metal);rect(155,187,12,1,steel)
 line(160,194,153,192,shadow);line(160,193,153,191,metal)
 for(const x of [151,163,172,180,184]){rect(x,193,2,2,shadow);pixel(x,193,steel)}
 rect(185,183,3,15,dark);rect(218,183,4,14,shadow)
 for(let i=0;i<8;i++){
  const x=188+4*i
  rect(x,185,3,1,steel);rect(x,186,3,3,shadow);rect(x,192,2,4,dark);rect(x,192,1,3,metal)
 }
 // Stock, pistol grip, sight glass, feed-box ribs and orange tape.
 rect(209,203,23,15,shadow);rect(212,203,20,5,metal);rect(212,204,20,1,steel)
 rect(209,219,23,2,iron);rect(209,221,23,4,shadow)
 for(let y=204;y<221;y+=3)rect(234,y,7,1,iron)
 rect(243,203,13,19,shadow);rect(244,204,10,1,steel)
 rect(245,206,8,8,0x213646);rect(246,207,6,3,0x558396);pixel(251,207,0x82bed5)
 rect(211,226,19,29,iron)
 for(const x of [214,217,220,223]){
  line(x,227,x+2,241,shadow);line(x+2,241,x+6,253,shadow);line(x+1,227,x+3,241,metal)
 }
 rect(211,246,19,4,0xf98025);rect(211,246,19,1,0xf8a14c);rect(211,251,19,4,shadow)
 rect(232,226,9,29,iron);rect(232,228,9,18,dark)
 for(const y of [228,231,242,245])rect(232,y,9,1,shadow)
 rect(242,227,13,13,iron);rect(244,229,9,9,shadow);rect(246,231,5,5,0x090b0c)
}

// The shield lives on the actual pair of outer cloth panels. Split only
// the UV seam. Original and duplicated positions follow identical folds.
const printed=new WeakMap()
export function printSleeve(source,s){
 if(printed.has(source))return printed.get(source)
 const g=source.clone(),p=g.attributes.position
 const index=g.index.array,split=new Map(),copy=[]
 for(let i=0;i<index.length;i+=3){
  if(![0,1,2].every(j=>p.getX(index[i+j])*s>.025&&p.getY(index[i+j])<-.02&&p.getY(index[i+j])>-.26))continue
  for(let j=i;j<i+3;j++){
   const old=index[j]
   if(!split.has(old)){split.set(old,p.count+copy.length);copy.push(old)}
   index[j]=split.get(old)
  }
 }
 for(const [name,a] of Object.entries(g.attributes)){
  const values=[...a.array]
  for(const i of copy){
   if(name==='uv'){
    const z=p.getZ(i)*s,y=p.getY(i)
    const u=Math.max(209,Math.min(255,232-z*338))
    const v=Math.max(202,Math.min(255,228-(y+.134)*274))
    values.push((u+.5)/256,v/256)
   }else values.push(...a.array.slice(i*a.itemSize,(i+1)*a.itemSize))
  }
  g.setAttribute(name,new Float32BufferAttribute(values,a.itemSize))
 }
 g.userData.loft=[0,p.count+copy.length]
 g.userData.shield=true
 printed.set(source,g)
 return g
}
