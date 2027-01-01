// First-person bindings are in centimetres. A single 256 px sheet holds
// both sleeves, the padded glove back, palm and five articulated digits.
import * as T from './lib/three.module.min.js'
import {remember,bindMitten,paintGloves} from './mitten.js'
import {across,depth} from './glove-profile.js'
import {m01Sleeve} from './m01-sleeve.js'
import {makeAtlas} from './psx-paint.js'
import {glovesFor,clothColor,makeWardrobe,tints,panels,bareSkin} from './worn.js'
import {dyes,skinColor} from './lineage.js'
const {PI,cos,sin,max,min,abs,floor}=Math
const V=(...p)=>new T.Vector3(...p),clamp=n=>min(1,max(0,n))
// Clustered, limited-value leather grain. Use the same texel scale on
// the thumb and binding. Patterns are stable through all arm poses.
function hideTone(x,y){
 const speck=(a,b)=>((Math.imul(a,17431)^Math.imul(b,43253)^Math.imul(a*b,2371))>>>3)&15
 const bed=speck(x>>3,y>>3),rub=speck(x>>1,y>>1),tooth=speck(x,y)
 const dark=bed<4?-3:bed>11?3:0
 return dark+(rub<4?-4:rub>11?4:0)+(tooth===0?-6:tooth===15?5:0)
}
function leather(tone,warmth=3){
 const n=Math.round(tone)
 return (n+warmth)*65536+n*256+n-2-warmth
}
let pattern
function atlas(){
 if(pattern)return pattern
 const {rect:r,line:l,pixel:p,data}=makeAtlas(256)
 let seed=77611
 const draw=n=>floor((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296*n)
 // Overlapping, differently scaled cells avoid a repeating tiled checker.
 const haze=Array.from({length:8*16},()=>draw(4))
 const patch=Array.from({length:16*32},()=>draw(5))
 const blue=[0x2c3b4b,0x334254,0x394a5d,0x3e5064,0x44586d,0x4b6178,0x526980]
 for(let y=0;y<128;y+=3)for(let x=0;x<256;x+=3){
  const dye=haze[(x>>4)+(y>>4)*16]+patch[(x>>3)+(y>>3)*32]+draw(3)
  r(x,y,3,3,blue[min(6,max(0,dye-1))])
 }
 // Same slate panels as the full-body garment. Place the highlights on
 // the leading edges of the tucks, with broken threads along the seams.
 for(let x=0;x<160;x++)for(let y=18;y<126;y++){
  const u=(x+21)%40,section=floor((x+21)/40)
  const k=(x*79+y*31+x*y*7)%151
  let shade=.92+(k<8?-.19:k>143?.13:0)
  for(const fold of [28,49,92]){
   const distance=y-fold+Math.round((section%2?1:-1)*(u-8)*.21)
   const strength=(1-u/40)*(fold===92?.73:1)
   if(distance>=-2&&distance<1)shade-=.52*strength
   if(distance===1||distance===2)shade+=.57*strength
   if(distance===3)shade+=.17*strength
  }
  const offset=4*(x+256*y)
  for(let i=0;i<3;i++)data[offset+i]=Math.max(2,Math.round(data[offset+i]*shade))
 }
 // The folded knit inside the rolled cuff is darker than the shell.
 for(let y=0;y<16;y++)for(let x=0;x<160;x++){
  const rib=[0x212429,0x2e3237,0x34383c,0x292d32][x%4]
  p(x,y,y<2?0x17191c:rib)
 }
 // Rolled cuff, inset top stitching, dart and upper sleeve pocket.
 for(const y of [0,15,17]){
  r(0,y,160,1,0x182333)
  r(0,y+1,160,1,0x35465b)
 }
 for(let x=0;x<160;x+=4)for(const y of [3,13]){
  r(x,y,2,1,0x242629);r(x,y-1,2,1,0x414448)
 }
 for(const x of [19,59,99,139]){
  l(x,18,x,103,0x29394a);l(x+1,18,x+1,103,0x53687d)
  for(let y=21;y<96;y+=4)l(x-1,y,x-1,y+1,0x2b3b4a)
 }
 r(163,4,1,78,0x182735);r(209,4,1,78,0x283946)
 r(163,81,47,2,0x233341);r(164,80,45,1,0x748597)
 r(162,25,49,2,0x182531);r(163,24,47,1,0x65798b)
 for(let x=164;x<209;x+=3)for(const y of [22,78])p(x,y,0x25303b)
 // Waxed leather, worn to a cooler grey at the folds. Keep thread close
 // in value to the hide so a single nearest-filtered texel cannot flash.
 const crease=0x292829,welt=0x373638,lip=0x4c4a46,thread=0x59554d
 r(0,128,256,128,0x3b3b3a)
 function stitch(x,y,u,v,color=thread){
  const n=max(1,abs(u-x),abs(v-y))
  for(let i=1;i<n;i+=5){
   p(x+(u-x)*i/n,y+(v-y)*i/n,color)
   p(x+(u-x)*(i+1)/n,y+(v-y)*(i+1)/n,0x4c4a45)
  }
 }
 // Bound palm and back panels. Stop the binding short of the thumb
 // saddle, where both halves roll around a tight corner of the mesh.
 for(const base of [0,96]){
  for(let i=0;i<96;i++){
   const d=min(i,95-i),h=181+floor(((i-47)/15)**2)
   if(d<5)r(base+i,128,1,128,d<2?0x343333:0x393736)
   if(d>12){
    p(base+i,h,crease);p(base+i,h+1,lip)
    if(i%5===1||i%5===2)p(base+i,h-2,0x544f48)
   }
  }
  // Radiused leather heel pad. A rolled edge and dark inset stitching
  // separate it from the woven strip inside the cuff.
  for(let y=192;y<240;y++){
   const cut=max(0,205-y,y-229)
   const x=base+19+cut,w=58-2*cut
   r(x,y,w,1,crease)
   if(y>192&&y<239)r(x+1,y,w-2,1,lip)
   if(y>194&&y<237)r(x+3,y,w-6,1,y<199?0x454543:0x414142)
  }
  stitch(base+33,197,base+62,197)
  for(const u of [24,71])stitch(base+u,206,base+u,227)
  r(base,239,96,17,0x302f2e);r(base,241,96,9,0x3b3935)
  stitch(base+7,243,base+87,243,0x514e45)
  // The slim side panel turns into a compressed fold at the finger web.
  for(let i=0;i<2;i++){
   const x=base+(i?85:10),sign=i?-1:1
   for(let j=0;j<43;j++){
    const u=x+sign*Math.round(1.6*sin(j*.14))
    p(u,190+j,0x302f2f)
    p(u+sign,190+j,0x454543)
    if(j%6<2)p(u+3*sign,190+j,0x55524b)
   }
  }
  // Oblique compression creases under the thumb and around the heel.
  for(const [x,y,w] of [[9,213,13],[11,217,7],[69,199,12],[74,204,8],[48,231,14]]){
   l(base+x,y,base+x+w,y-4,0x333231)
   l(base+x+2,y+1,base+x+w-2,y-2,0x474541)
  }
 }
 for(let y=137;y<=175;y++){
  const inset=max(0,146-y,y-166)
  r(7+inset,y,82-inset*2,1,crease)
  if(y>138&&y<174)r(9+inset,y,78-inset*2,1,lip)
  if(y>140&&y<172)r(11+inset,y,74-inset*2,1,welt)
 }
 for(let j=0;j<4;j++){
  const x=12+18*j
  r(x,145,17,22,0x2e2e30);r(x,143,17,17,0x454648)
  r(x+1,144,14,2,0x555658);r(x+2,146,7,13,0x4b4c4e)
  l(x+1,161,x+15,161,0x3a3939)
 }
 stitch(16,176,79,176)
 for(const x of [111,137,163]){
  r(x,141,21,32,welt);r(x+2,142,18,28,0x45433f);r(x+3,142,15,1,lip)
  stitch(x+4,167,x+17,167)
 }
 for(const x of [192,224]){
  r(x,128,2,128,0x343333)
  for(const y of [152,185,222,247]){
   r(x+2,y,30,2,welt);r(x+2,y+2,30,1,crease);r(x+3,y-1,29,1,lip)
  }
  stitch(x+4,134,x+4,238)
  l(x+6,133,x+13,130,lip);l(x+10,179,x+22,177,lip)
  r(x+7,196,19,25,crease);r(x+8,197,17,22,lip)
  r(x+10,199,13,18,0x424244);r(x+11,199,11,1,0x515153)
 }
 // One piece of leather sweeps around the ball of the thumb. The
 // welt turns back towards the web instead of cutting across the joint.
 for(let y=86;y<=126;y++){
  const v=(y-108)/13
  const seam=181+4.5*v*v+2.9*v,fold=239-3*v*v
  for(let x=161;x<256;x++){
   const d=x-seam,ridge=y-108-.14*(x-188)
   const rub=x>208&&y>97&&y<112?1:0
   const m=hideTone(x,y)*.86+rub
   let value=d<0?58:57
   if(abs(d)<.75)value=47
   else if(d>0&&d<2)value=y%5<2?66:60
   else if(d<-1&&d>-3)value=62
   if(abs(v)<.9&&abs(x-fold)<1)value=49
   if(abs(v)<.5&&abs(x-fold-1.7)<.6)value=68
   if(y>96&&y<112&&abs(x-217+v*6)<.66)value=50
   if(x>186&&x<212){
    if(abs(ridge)<.7)value=50
    if(abs(ridge+1)<.44)value=65
   }
   // The perimeter rolls away into shadow, with a burnished crest.
   const shade=value+m-(y<96?6:0)
   p(x,y,leather(shade,1))
  }
 }
 // Bake a coarse mottled dye and fine broken grain into the same atlas.
 // The grain remains attached to the leather through every morph.
 const mottling=Array.from({length:32*32},()=>draw(5)-2)
 for(let y=86;y<256;y++)for(let x=y<128?161:0;x<256;x++){
  const coarse=mottling[(x>>3)+32*(y>>3)]
  const grain=draw(3)-1
  const shade=coarse*.65+grain+(draw(29)===0?2:0)
  const k=4*(256*y+x)
  for(let c=0;c<3;c++)data[k+c]=max(3,Math.round(data[k+c]+shade))
 }
 for(let x=161;x<=255;x++){
  // Match the two edges of the thumb UV island at the hidden seam.
  const a=4*(87*256+x),b=4*(125*256+x)
  data.copyWithin(b,a,a+4)
 }
 pattern=new T.DataTexture(data,256,256)
 pattern.magFilter=pattern.minFilter=T.NearestFilter;pattern.generateMipmaps=false
 pattern.name='Field jacket and glove • 256';pattern.needsUpdate=true
 return pattern
}

let hide
function mittenAtlas(){
 if(!hide){
  const {pixel,data}=makeAtlas(256)
  paintGloves(pixel)
  hide=new T.DataTexture(data,256,256)
  hide.magFilter=hide.minFilter=T.NearestFilter;hide.generateMipmaps=false
  hide.name='B.8 field leather';hide.needsUpdate=true
 }
 return hide
}
const wardrobes=new WeakMap()
function clothSet(mats){
 const previous=wardrobes.get(mats)
 if(previous)return previous
 const make=()=>new T.MeshPhongMaterial({vertexColors:true,map:atlas(),flatShading:true,specular:0x121519,shininess:11})
 const coat=make(),glove=make()
 const skin=make()
 skin.map=wristGrain()
 skin.color.setHex(bareSkin)
 skin.specular.setHex(0x0d0907)
 const binding=make()
 binding.map=strapLeather()
 const leather=glove.clone()
 leather.flatShading=false
 const mitten=leather.clone()
 mitten.map=mittenAtlas()
 mitten.side=T.DoubleSide
 const set={coat,glove,skin,binding,leather,mitten,gender:0,sleeves:[]}
 wardrobes.set(mats,set)
 if(mats.sleeve)wardrobes.set(mats.sleeve,set)
 wardrobes.set(coat,set)
 return set
}
export function fieldWardrobe(mats){
 const old=makeWardrobe(mats),{coat,glove}=clothSet(mats)
 // Weather deposits bind to the live jacket material.
 mats.sleeve=coat
 let style,dye
 const tint=(color,hex,ref)=>{
  const base=new T.Color(ref)
  color.setHex(hex)
  color.setRGB(color.r/base.r,color.g/base.g,color.b/base.b)
 }
 function update(gear,identity){
  old.update(gear,identity)
  const set=clothSet(mats),gender=identity?.gender===1?1:0
  if(set.gender!==gender){
   set.gender=gender
   for(const {mesh,left,upper} of set.sleeves)mesh.geometry=sleeveShape(left,upper,gender)
  }
  const tone=skinColor(identity)??bareSkin
  clothSet(mats).skin.color.setHex(tone)
  const color=clothColor(gear,identity)
  if(color!==dye){dye=color;tint(coat.color,color,dyes[1])}
  const key=glovesFor(gear),id=Object.hasOwn(panels,key)?key:null
  const finish=id??tone
  if(style===finish)return
  style=finish
  if(id){
   glove.map=atlas()
   tint(glove.color,tints[id],tints.gloves)
   glove.specular.setHex(panels[id][2]);glove.shininess=panels[id][3]
  }else{
   glove.map=null;glove.color.setHex(tone);glove.specular.setHex(0x181210);glove.shininess=9
  }
  const {binding,leather}=clothSet(mats)
  leather.color.copy(glove.color)
  leather.map=glove.map
  leather.specular.copy(glove.specular).multiplyScalar(id ? .52 : 1)
  leather.shininess=glove.shininess
  leather.needsUpdate=true
  const {mitten}=clothSet(mats)
  mitten.map=id?mittenAtlas():null
  mitten.color.copy(leather.color)
  mitten.specular.copy(leather.specular)
  mitten.shininess=leather.shininess
  mitten.needsUpdate=true
  binding.color.copy(glove.color)
  binding.map=id?strapLeather():null
  binding.needsUpdate=glove.needsUpdate=true
 }
 update()
 return {bind:old.bind,update}
}

// Every profile is cut with its own UV seam and joined to the preceding
// section. Only the exposed ends are capped. The palm and its five digits
// share a single indexed draw, including on moving frames.
function surface(closeRoots=false){
 const p=[],idx=[],uv=[],colors=[],parts=[]
 function loft(count,rows,profile,cap=true){
  const start=p.length/3
  parts.push(Array.from({length:rows},(_,j)=>Array.from({length:count+1},(_,i)=>start+j*(count+1)+i)))
  for(let j=0;j<rows;j++)for(let i=0;i<=count;i++){
   const [point,x,y,shade=1]=profile(j,i,i%count*PI*2/count)
   p.push(...point);uv.push((x+.5)/256,(y+.5)/256);colors.push(shade,shade,shade)
   const v=p.length/3-1
   if(i&&j)idx.push(v-count-2,v-count-1,v-1,v-1,v-count-1,v)
  }
  if(cap){
   const a=start,b=start+(count+1)*(rows-1)
   for(let i=1;i<count-1;i++){
    if(closeRoots||cap!=='tip')idx.push(a,a+i+1,a+i)
    idx.push(b,b+i,b+i+1)
   }
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  remember(g,parts,obj.thumb)
  return g
 }
 const obj={loft,finish,parts}
 return obj
}

function clothGeometry(left,upper,gender){
 const mesh=surface(),side=left?-1:1
 m01Sleeve(mesh,left,upper,gender)
 // Only the upper arm carries a pocket. The forearm ends in plain cloth.
 if(!upper)return mesh.finish()
 const piece=[[10.6,5.25,2,2,81],[11.4,7.11,2.82,3.22,79],[21.8,7.61,2.91,3.28,26],[22,8.02,2.94,3.27,25],[26.2,7.59,2.78,3,4],[26.8,6.51,2.08,2.3,4]]
 mesh.loft(6,piece.length,(j,i,t)=>{
  const [z,x,w,h,y]=piece[j]
  return [[side*x+.5*w*cos(t),h*sin(t),z],186+23*sin(t),y,.85+.09*cos(t)*side]
 })
 return mesh.finish()
}
const sleeves=[]
function sleeveShape(left,upper,gender=0){
 const id=gender*4+(upper?2:0)+(left?1:0)
 if(!sleeves[id]){
  const geometry=clothGeometry(left,upper,gender)
  geometry.userData.rig='RIG_BASE_M01_SPEC'
  geometry.userData.gender=gender
  sleeves[id]=geometry
 }
 return sleeves[id]
}
function jacket(material,left,upper){
 const set=wardrobes.get(material)
 const mesh=new T.Mesh(sleeveShape(left,upper,set?.gender),material)
 set?.sleeves.push({mesh,left,upper})
 mesh.frustumCulled=false
 return mesh
}
function group(root,name){
 const g=new T.Group()
 root.add(g);g.name=name
 return g
}
// Separate the skin from the jacket dye and leather tint.
let skinMap,wristMesh,weltMesh
let strapMap
function strapLeather(){
 if(strapMap)return strapMap
 const {data,pixel}=makeAtlas(128)
 // A full turn of hide, two folded edges and recessed saddle stitches.
 for(let x=0;x<128;x++)for(let y=0;y<32;y++){
  const edge=min(y,31-y)
  const u=x%127
  // The turned edge picks up light while the channel stays dark.
  const thread=edge===6&&(u%5)<3
  const value=edge<2?33:edge===2?76:edge===3?68:edge===4?43:
   thread?76:edge===7&&u%5<3?50:60
  const scuff=y>10&&y<20&&(u+floor(y*.6))%43===0?5:0
  pixel(x,y,leather(value+.82*hideTone(u,y)+scuff))
 }
 strapMap=new T.DataTexture(data.subarray(0,128*32*4),128,32)
 strapMap.magFilter=strapMap.minFilter=T.NearestFilter
 strapMap.needsUpdate=true
 return strapMap
}
function gloveWelt(){
 if(weltMesh)return weltMesh
 const mesh=surface()
 // Turn the inner lip into the heel so the leather stays closed as
 // the palm pivots. A slight bias keeps the hem parallel to the knit.
 const rows=[
  [-6.29,1.74,.36,0],[-6.75,3.12,.53,1],[-6.70,3.55,.73,2],
  [-6.57,3.73,.96,3],[-6.41,3.72,.84,5],[-5.67,3.71,.98,10],
  [-4.21,3.70,.98,22],[-3.78,3.65,.85,26],[-3.58,3.70,1,28],
  [-3.35,3.65,.87,29],[-3.2,3.53,.61,30],[-3.17,2.93,.39,31]]
 mesh.loft(16,rows.length,(j,i,t)=>{
  const [z,r,shade,v]=rows[j],radius=r-.15*sin(4*t)**2
  return [[radius*cos(t),.95*radius*sin(t),z+.044*cos(t)],.5+i*15.875,v*8+3.5,shade]
 })
 return weltMesh=mesh.finish()
}
function wristGrain(){
 if(skinMap)return skinMap
 const {data,pixel}=makeAtlas(64)
 for(let x=0;x<64;x++)for(let y=0;y<64;y++){
  const grain=sin(x*21.2+y*43.9)*sin(x*12.86-y*1.43)
  const crease=abs(y-28-5*sin(x*.21)-2*cos(x*.35))<2
  const light=238+floor(6*grain+4*cos(x*.6+y*.22)-(crease?14:0))
  pixel(x,y,light*65536+(light-3)*256+light-6)
 }
 skinMap=new T.DataTexture(data,64,64)
 skinMap.magFilter=skinMap.minFilter=T.NearestFilter
 skinMap.needsUpdate=true
 return skinMap
}
function wristBridge(){
 if(wristMesh)return wristMesh
 const mesh=surface()
 // Recess the skin beneath both turned edges. The end rings hide
 // under the knit and the heel through the support hand's roll.
 const rings=[[-4.2,2.59,.29],[-3.8,3.23,.31],[-3.46,3.40,.43],[-3.31,3.42,.57],[-3.16,3.37,.43],[-2.94,3.33,.31],[-2.44,2.92,.29]]
 mesh.loft(16,rings.length,(j,i,t)=>{
  const [z,r,shade]=rings[j]
  return [[(r-.13*sin(4*t)**2)*cos(t),.95*(r-.13*sin(4*t)**2)*sin(t),z],i*15.875,j*42,shade*(.89+.11*sin(t))]
 },false)
 return wristMesh=mesh.finish()
}
export function sleeve(root,mats,left){
 const arm=group(root,'Field jacket'),mesh=jacket(clothSet(mats).coat,left,false)
 mesh.name=left?'Left jacket sleeve':'Right jacket sleeve';arm.add(mesh)
 const skin=new T.Mesh(wristBridge(),clothSet(mats).skin)
 skin.name='Support wrist'
 const welt=new T.Mesh(gloveWelt(),clothSet(mats).binding)
 welt.name='Glove binding'
 // The lip ends at -1.07 cm. Leave a narrow strip of wrist between
 // the rolled leather and the knit, with both edges tucked inside.
 welt.scale.set(.772,.772,.48);welt.position.z=.025
 skin.scale.set(.76,.76,.8);skin.position.z=1.43
 arm.add(welt,skin)
 arm.userData.side=left?-1:1
 arm.binding=welt
 return arm
}
export function upperSleeve(elbow,coat,name='Upper jacket sleeve'){
 const material=wardrobes.get(coat.material)?.coat??coat.material
 const cuff=elbow.parent?.parent
 const mesh=jacket(material,cuff?.name==='CuffL'||cuff?.userData.side===-1,true)
 mesh.name=name;elbow.add(mesh)
 return mesh
}

// Sweep a single shell from the wrist to the finger roots. Transport the
// transverse axis down the chain to keep the stitching on the same side
// of a joint when the tip hooks back towards the palm.
// Resting palm contours from heel to knuckles, in cm. Cup the index
// side under the thumb and round off the outer edge below the rail.
// Tuck, rise, bevel, back slope, drop, thumb web, forward offset.
const cradle=[
 [1.84,1.04,.56,1.90,1.24,1.29,1.38],
 [1.68,.86,-.09,.78,.54,.37,.24],
 [.65,.31,0,.21,.16,0,0],
 [0,0,0,.14,0,0,0]
]
const fingerPadding=[0,0,0,.15,.28,.34,.26,.06]
// Narrow the wrist across the palm and flatten it more through the back
// of the hand. Keep socket centres, finger pads and knuckle breadth fixed.
// A broad rifle glove must tuck inside the octagonal hem. Keep smaller
// equipment grips at their authored width instead of scaling every hand.
const cuffWidth=[2.35,2.70,3.26,Infinity],cuffDepth=[2.32,2.43,2.94,Infinity]
const heelWidth=[.84,.84,.915,.97],heelDepth=[.79,.80,.88,.955]
// Keep one continuous cut of leather around the thumb on both hands.
const thumbAlong=[162,170,182,203,219,232,244,254]
const thumbAround=[87,90,94,98,109,120,125]
function sweep(mesh,rows,wide,finger=false,brace=false){
 if(!finger)rows=rows.map((row,i)=>i<heelWidth.length?
  [row[0],row[1],row[2],min(row[3]*heelWidth[i],cuffWidth[i]),min(row[4]*heelDepth[i],cuffDepth[i])]:row)
 const thumb=brace&&finger&&wide===X
 const points=rows.map(r=>V(...r.slice(0,3)))
 const frame=V(...wide),sections=points.map((p,j)=>{
  const tangent=V().subVectors(points[min(j+1,rows.length-1)],points[max(0,j-1)]).normalize()
  if(brace&&!finger)frame.lerp(V(...Z),j>=3?1:clamp((j-1)*.36))
  if(abs(frame.dot(tangent))>.999)frame.set(...(abs(tangent.x)<.9?X:Y))
  frame.addScaledVector(tangent,-frame.dot(tangent)).normalize()
  const thick=V().crossVectors(tangent,frame).normalize()
  return [frame.clone(),thick]
 })
 // Keep the authored palm sections in the construction object only.
 // Glove keys are baked once. No closest-point work runs in the frame loop.
 if(!finger)mesh.palm={rows,points,sections}
 mesh.loft(finger?6:8,rows.length,(j,i,t)=>{
  const [u,v]=sections[j],[,,,w,h]=rows[j]
  // The first rings sit inside the octagonal sleeve. Use a rounded
  // section there and ease back into the flatter leather on the palm.
  const a=cos(t),b=sin(t),flat=finger?1:clamp((j-1)/2)
  const x=T.MathUtils.lerp(a,across(a),flat),y=T.MathUtils.lerp(b,depth(b),flat)
  // Thin leather over the metacarpals. The raised pad ends before
  // the finger web, tapering down to the individual knuckle height.
  const t0=j/(rows.length-1),back=max(0,b)
  const pad=finger?(brace&&wide===Z?fingerPadding[j]:0):
   (.18+.16*Math.sin(t0*PI))*min(1,j/2)*(1-.76*clamp((t0-.75)*4))
  const width=finger?1:1.077-.071*clamp(t0*1.7)
  const thickness=finger?1:1.055-back*.148*min(1,t0*2.2)
  const position=points[j].clone().addScaledVector(u,x*w*width)
   .addScaledVector(v,y*h*thickness+back*pad)
  if(brace&&!finger&&j>=4){
   const [tuck,rise,bevel,back,drop,web,advance]=cradle[j-4]
   const near=max(0,-x),far=max(0,x),inner=max(0,-b),edge=1-abs(b)
   position.x+=near*(tuck+inner*web)
   position.y+=near*(rise+edge*bevel)-far*(inner*back+edge*drop)
   position.z-=near*advance
  }
  // Shape the heel within the binding. Its outer corners must sit
  // under the leather even when the forearm turns inwards.
  if(brace&&!finger&&j===3)position.lerp(points[j],.158)
  const fraction=j/(rows.length-1)
  if(thumb)
   return [position.toArray(),thumbAlong[j],thumbAround[i],(.96+.04*b)*(.84+.16*clamp(j/2))]
  const texX=finger?(i<=3?192+15.5*(1-x):224+15.5*(1+x)):
   (i<=4?47.5*(1-x):96+47.5*(1+x))
  return [position.toArray(),texX,254-124*fraction,(.94+.09*b)*(finger?.76+.24*clamp(j/2):.59+.41*clamp((j-1)/2))]
 },'tip')
}
function digit(mesh,path,r,wide,volume,brace=false,thumb=false){
 const tip=path.length-1
 const {points,sections,rows}=mesh.palm
 // Seat each open root inside the nearest palm cross section. Keep the
 // next joint near the skin and leave the contact chain free to curl.
 const root=V(...path[0]),next=V(...path[1])
 let j=1
 for(let k=2;k<points.length;k++)if(root.distanceToSquared(points[k])<root.distanceToSquared(points[j]))j=k
 const [u,v]=sections[j],delta=root.clone().sub(points[j])
 const w=rows[j][3],h=rows[j][4]
 const anchor=points[j].clone().addScaledVector(u,T.MathUtils.clamp(delta.dot(u),-.736*w,.736*w))
  .addScaledVector(v,T.MathUtils.clamp(delta.dot(v),-.41*h,.41*h))
 const amount=anchor.distanceTo(root)
 if(amount>1.8)anchor.lerp(root,1-1.8/amount)
 root.lerp(anchor,.79)
 next.lerp(root,.09)
 sweep(mesh,path.map((p,i)=>{
  let q=i===0?root.toArray():i===1?next.toArray():p
  const distal=clamp((i/tip-.48)*2)
  // Thumb pads taper more quickly than the finger chains. On the rifle
  // cradle leave the inner contact edge and reduce the raised outer side.
  const taper=thumb?(brace?.962-.02*distal:.908-.097*distal):1-.036*distal
  if(thumb&&i>2){
   const end=V(...p).lerp(V(...path[i-1]),distal*(brace?.16:.23))
   q=end.toArray()
  }
  const width=r*(volume?.[i]??1)*taper*(i===tip?.57:[1.20,1.103,1,.966,.99,.96,.85][i])
  return [...q,width,i===tip?.86*width:width*(i<2?1.12:1.075)]
 }),wide,true,brace)
}
function thumb(mesh,path,r,wide,volume,brace=false){
 mesh.thumb=mesh.parts.length
 digit(mesh,path,r,wide,volume,brace,true)
}
// For poses that need a different contact path but use the same glove atlas.
export function gloveShape(rows,wide,digits){
 // A closed glove at each pose key keeps the knuckle, pinky and thumb
 // roots opaque as the web stretches during a grip change.
 const mesh=surface(true)
 sweep(mesh,rows,wide)
 for(const args of digits.slice(0,4))digit(mesh,...args)
 thumb(mesh,...digits[4])
 const g=mesh.finish(),{uv,color}=g.attributes
 for(let j=0;j<8;j++)for(let i=0;i<=6;i++){
  const k=thumbRoot+j*7+i
  uv.setXY(k,(thumbAlong[j]+.5)/256,(thumbAround[i]+.5)/256)
  const light=.84+.14*clamp(j/2)
  color.setXYZ(k,light,light,light)
 }
 return g
}
const talonSocket=V(4.716,-9.251,7.35)
const wardSocket=V(4.716,-8.251,10.35)
const rightSocket=V(4.716,-9.251,5.651),postSocket=V(-5.423,-1.82,4.213)
const rifleSocket=V(-9.17,-6.31,7.54),pistolSocket=V(-5.359,-9.213,4.15)
const stkSocket=V(4.67,-11.64,8.54),magSocket=V(-6.91,-2.46,7.85),boltSocket=V(-7.48,-4.35,7.82)
const Y=[0,1,0],Z=[0,0,1],X=[1,0,0]
function firing(stk,reach=0,press=0,talon=false,ward=false){
 const g=surface(),h=stk?-3.26:0
 const socket=ward?wardSocket:stk?stkSocket:talon?talonSocket:rightSocket
 // Keep the heel behind the palm even on the deeper rifle backstraps.
 const u=stk?2.48:talon?1.42:0,back=ward?3:0,flank=ward?.55:0,lift=ward?1.3:0
 sweep(g,[
  [socket.x+.86,socket.y-.44,socket.z+1.47,2.99,2.81],
  [socket.x,socket.y,socket.z,3.48,3.21],
  [4.11+flank,-8.63+h+lift,(stk?6.75:talon?6.13:4.94)+back,3.82,2.89],
  [3.71+flank,-7.98+h+lift,3.26+u+back,4.22,2.22],
  [3.45+flank,-7.82+h+lift,2.12+u+back,4.38,2.05],
  [3.18+flank,-7.88+h+lift,.84+u*.7+back,4.06,1.9],
  [3.02+flank,-7.92+h+lift,-.07+u*.47+back,3.89,1.66],
  [2.64+flank,-7.98+h+lift,-.65+u*.47+back,3.52,1.23]
 ],Y)
 const base=4.03
 if(ward){
  // Bring the palm up to the stock wrist. Keep a short thumb bend along
  // the near crown instead of reaching across the width of the stock.
  thumb(g,[[4,-3.44,7.14],[3.7,-2.24,6.74],[3.3,-.94,6.24],
   [2.7,.01,5.54],[2.2,.66,4.84],[1.7,1.36,4.14],
   [1.45,1.61,3.49],[1.5,1.41,2.94]],1.36,Y)
 }else if(stk){
  // The saddle folds over the top of the raked grip. Give the pad a
  // separate pitch from the heel, with the tip clear of the trigger.
  thumb(g,[[3.62,-9.84,6.45],[2.52,-8.91,6.13],[.87,-8.28,5.84],
   [-1.14+reach,-7.78,5.43],[-2.59+2*reach,-7.31,4.22],
   [-2.89+2.58*reach,-7.12,2.51],[-2.82+2.7*reach,-7.43,.69],
   [-2.56+2.72*reach,-7.82,-.16]],1.49,Y)
 }else if(talon){
  // Fold the firing thumb around the backstrap below the selector.
  thumb(g,[[3.45,-6.9,5.58],[2.32,-6.11,5.09],[.69,-5.32,4.82],
   [-1.16,-4.9,4.33],[-2.43,-4.6,3.58],[-2.85,-4.52,2.21],
   [-2.86,-4.74,.47],[-2.57,-5.05,-.64]],1.36,Y)
 }else thumb(g,[[3.42,-6.43+h,base+.81],[2.34,-5.84+h,base+.52],[.61,-5.26+h,base+.14],
  [-1.11+reach,-4.94+h,base-.24],[-2.18+2*reach,-4.34+h,base-1.36],
  [-2.36+2.58*reach,-4.19+h,base-3.02],[-2.24+2.7*reach,-4+h,base-4.46],
  [-2.09+2.72*reach,-3.89+h,base-5.18]],1.31,Y)
 // The StK guard is below the receiver. Put the fingertip through the
 // opening and curl it against the forward face of the moving trigger.
 const y=ward?-6.3:stk?-7.78:-4.46,z=(ward?-3.92:stk?-4.66:-4.16)+press*.42-reach*.73
 digit(g,[[3.17,y-.78,ward?4.3:stk?1.78:1],[3.21,y-.57,ward?1.9:-.54],[2.96,y-.13,ward?-1.6:-2.08],
  [2.28,y+.07,z+.54],[1.26,y+.13,z-.02],[.18,y+.06,z],
  [-.73,y-.01,z+.19],[-1.43,y-.05,z+.69]],.88,Y)
 for(let i=0;i<3;i++){
  const y=(stk?-10.12:-7.14)-i*(stk?1.94:1.8)
  const z=stk?.16+i*.91:-1.16+i*.43
  if(ward){
   // Follow the leading face of the sloped wooden neck with the three
   // joined pads. Their return lies against the far side of the stock.
   const front=4.35+i*1.64
   digit(g,[[3.65,y,7.04+i*.49],[3.28,y,front+1.26],[2.6,y,front-.32],
    [.92,y,front-1.08],[-.76,y,front-1.13],[-2.38,y-.06,front-.61],
    [-2.8,y-.11,front+1.03],[-2.77,y-.17,front+2.77]],1.109-i*.052,Y)
  }else if(stk){
   const heel=[3.36,3.19,2.59][i]
   digit(g,[[3.21,y,z+2.04],[2.74,y,z+.49],[2.16,y,z-.68],
    [.69,y,z-1.18-reach*.6],[-.91,y,z-1.16-reach*.52],
    [-2.24,y-.04,z-.47-reach*.7],[-2.62,y-.14,z+heel*.4-reach*1.11],
    [-2.43,y-.22,z+heel-reach*1.6]],1.09-i*.059,Y)
  }else if(talon){
   // Tuck each pad around the scalloped leading edge of the raked grip.
   const front=[-1.79,-1.06,-.30][i]
   digit(g,[[3.1,y,2.04+i*.49],[2.71,y,front+1.26],[2.12,y,front-.32],
    [.79,y,front-1.08],[-.76,y,front-1.13],[-2.08,y-.06,front-.61],
    [-2.62,y-.11,front+1.03],[-2.58,y-.17,front+2.77]],1.109-i*.052,Y)
  }else digit(g,[[2.97,y,z+1.65],[2.53,y,z+.45],[1.96,y,z-.59],[.63,y,z-1.07-reach*.6],
   [-.67,y,z-1.03-reach*.52],[-1.86,y,z-.47-reach*.7],[-2.29,y,z+.51-reach*1.11],
   [-2.31,y,z+1.43-reach*1.6]],1.047-i*.067,Y)
 }
 return g.finish()
}

const supportHeel=V(-7.98,-8.52,7.77)
// Keep the wrist behind the palm and seat the knuckles underneath
// the fore-end. The distal pads turn up only along its lower edge.
function foreEnd(stk,talon){
 const g=surface()
 sweep(g,stk?[
  [-9.15,-9.27,9.26,3.08,2.86],[...supportHeel.toArray(),3.25,3.02],
  [-6.84,-7.54,6.08,2.95,2.46],[-5.65,-6.45,4.15,3.7,2.35],
  [-4.38,-5.72,2.33,4.5,2.33],[-3.02,-5.41,.82,4.26,1.83],
  [-1.59,-5.31,.08,4.32,1.5],[-.48,-5.16,-.27,3.99,1.28]
 ]:[[-10.36,-7.32,9.44,3.06,2.97],[...rifleSocket.toArray(),3.46,3.18],
  [-8.19,-5.62,5.89,3.38,2.82],[-6.83,-4.91,3.72,3.84,2.54],
  [-5.39,-4.46,1.44,4.43,2.43],[-3.71,-4.58,.26,4.72,1.96],
  [-2.14,-4.69,-.28,4.36,1.72],[-1.17,-4.68,-.59,3.87,1.44]],Z,false,stk)
 // The thumb is on the near side of the fore-end, the four other
 // digits pass under the stock, curling up on the far side.
 for(let i=0;i<4;i++){
  const d=stk?-3.35+2.02*i:-4.25+2.4*i,dy=[.19,.33,-.09,-1.09][i]
  const y=stk?-4.75-[.05,0,.06,.31][i]:-3.91
  const tip=[-1.24,-.95,-1.32,-2.15][i],x=(talon?3.42:3.72)-.045*i
  digit(g,stk?[
   [-1.44,y-.45,d+.26],[-.32,y-.47,d+.17],[.91,y-.28,d+.07],
   [1.96,y-.19,d],[3.04,y+.27,d-.13],[x,-3.58-.12*i,d-.27],
   [x,tip-.89,d-.38],[x-(i===3?.54:.31),tip,d-.5]
  ]:[[-2.4,y-.63,d+.33],[-.86,y-.26,d+.04],[.55,y-.11,d],
   [2.21,y+.12,d-.09],[4.11,y+1.72,d-.24],[4.74,-.48+dy,d-.34],
   [4.58,1.52+dy,d-.42],[3.39,2.31+dy,d-.53]],1.28-i*.056,Z,null,stk)
 }
 // The thumb starts within the palm and rests alongside the near
 // bevel. Use the same joint spacing on either guard, with just the
 // pad angle adjusted for the narrower round fore-end.
 if(stk)sweep(g,[
  [-5.12,-6.22,3.36,1.07,1.31],[-5.19,-5.51,2.69,1.52,1.75],
  [-5.08,-4.84,1.87,1.61,1.74],[-4.78,-4.02,1.17,1.51,1.54],
  [-4.37,-3.18,.48,1.26,1.33],[-3.99,-2.57,-.43,1.09,1.14],
  [talon?-3.09:-3.55,-2.12,-1.56,1.01,1.06],
  [talon?-2.935:-3.23,-1.81,-2.48,.65,.75]
 ],X,true,true)
 else thumb(g,[[-7.47,-4.09,5.03],[-6.92,-3.23,4.15],[-6.11,-1.42,2.45],
  [-5.35,.02,.46],[-4.51,1.19,-1.5],[-3.97,2.03,-3.3],
  [-3.43,2.45,-4.42],[-2.75,2.48,-5.18]],1.64,X)
 return g.finish()
}

// Vertical grips, a loose magazine and the exposed bolt have different
// wrist offsets. Build corresponding topology for a continuous release.
function vertical(kind,stk=false){
 const g=surface(),pm=kind==='pm',open=kind==='open',mag=open||kind==='mag'||kind==='paddle',hook=kind==='hook'
 const socket=pm?pistolSocket:mag?magSocket:hook?boltSocket:postSocket
 const y=pm?-8.63:hook?-1.15:0
 const shift=pm?-1.08:hook?-2.44:0
 const x=shift-3.08
 // Hold the magazine by both flanks. The bolt pose closes the index
 // over the knob, leaving the thumb clear of its return path.
 const working=hook||mag
 sweep(g,working?[
  [socket.x-.86,socket.y-.7,socket.z+1.5,3.28,3.03],
  [...socket.toArray(),3.78,3.37],[x-2.64,y-1.46,5.15,4.08,2.87],
  [x-1.53,y-.77,3.14,4.36,2.35],[x-1.02,y-.32,1.69,4.59,2.08],
  [x-.67,y-.1,.32,4.7,1.96],[x-.47,y,-.78,4.62,1.72],[x-.38,y,-1.51,4.09,1.49]
 ]:[[socket.x-.86,socket.y-.16,socket.z+1.24,2.61,2.45],
  [...socket.toArray(),3.04,2.66],[x-.98,y-1.24,3.51,3.21,2.39],
  [x-.46,y-.41,2.46,3.82,1.94],[x-.12,y-.16,1.52,4.08,1.82],
  [x,y-.05,.39,4.18,1.88],[x,y,-.64,4.06,1.64],[x,y,-1.18,3.71,1.43]],[0,-1,0])
 for(let i=0;i<4;i++){
  const a=y+2.92-1.94*i
  const d=mag?[-3.24,-3.64,-4.21,-4.92][i]:pm?-4.24+i*.54:hook?(i===0?-1.73:-2.14):-2.76
  const b=hook?-2.06:pm?2.24:open?4:2.48
  if(stk&&hook&&i===0){
   // Wrap the index around the front of the knob. Curve the pad
   // underneath it, towards the thumb on the opposite side.
   digit(g,[[x-.39,a,.29],[x+.02,a+.32,-.93],[x+.86,1.76,-1.68],
    [x+2.16,1.39,-1.96],[x+3.63,.86,-1.85],[-.82,.19,-1.73],
    [.12,-.46,-1.51],[.36,-1.08,-1.02]],1.035,Y)
   continue
  }
  if(hook&&i===0){
   digit(g,[[x-.39,a,.29],[x-.04,a,-.93],[x+.65,a-.17,d],
    [x+1.9,a-.48,d-.4],[x+3.3,a-.79,d-.28],[-.91,.66,-1.47],
    [-.18,.3,-1.46],[.15,.07,-1.19]],1.08,Y)
   continue
  }
  digit(g,[[x-.14,a,.43],[x+.05,a,-.84],[x+.42,a,d+.83],
   [x+1.57,a,d],[x+3.03,a,d-.1],[b-.61,a,d+.27],
   [b,a,d+1.32],[b-.19,a,d+2.37]],1.028-.055*i,Y)
 }
 const d=pm?-5.3:-1.4
 if(open)thumb(g,[[-5.41,-.86,4.86],[-4.53,.64,4.13],[-3.55,1.95,3.58],
  [-2.91,3.15,4.03],[-2.23,3.81,4.85],[-1.62,4.07,6.08],
  [-1.28,4.10,7.46],[-.81,4.01,8.2]],1.41,X,[1.41,1.47,1.22])
 else if(kind==='paddle')thumb(g,[[-5.41,-.86,4.86],[-4.53,.64,4.13],[-3.55,1.95,3.58],
  [-2.83,3.13,4.13],[-2.12,4.05,5.21],[-1.13,4.29,5.89],
  [-.35,4.39,5.81],[.56,4.58,5.44]],1.41,X,[1.41,1.47,1.22])
 else if(mag)thumb(g,[[-5.41,-.86,4.86],[-4.53,.64,4.13],[-3.55,1.95,3.58],
  [-2.76,3.15,4.03],[-1.14,3.81,4.85],[.26,4.07,4.79],
  [1.35,4.10,4.47],[1.92,4.01,3.76]],1.41,X,[1.41,1.47,1.22])
 else if(stk&&hook)thumb(g,[[-6.94,-1.2,4.48],[-6.03,.25,3.77],[-5.1,1.35,3.14],
  [-4.16,2.03,2.54],[-3.17,2.28,1.98],[-1.97,1.49,1.25],
  [-.83,1.13,.85],[.14,.76,.71]],1.34,X,[1.38,1.36,1.15,1,.91,.89,.79,.85])
 else if(hook)thumb(g,[[-6.98,-1.68,4.74],[-6.13,.05,3.84],[-5.35,1.65,3.15],
  [-4.6,2.72,2.28],[-3.91,3.09,1.21],[-3.15,3.1,.18],
  [-2.38,2.97,-.63],[-1.93,2.68,-.93]],1.38,X,[1.38,1.38,1.23])
 else thumb(g,[[x-.12,y+.31,2.16],[x+.34,y+1.48,2.37],[x+.75,y+2.45,2.56],
  [x+.86,y+3.25,2.47],[x+.81,y+3.86,2.12],[x+1.21,y+4.39,d*.51+1.13],
  [x+1.63,y+4.76,d+.58],[x+1.91,y+4.88,d]],1.13,X)
 return g.finish()
}

// Each ring has duplicate vertices at its texture cut. Average the
// lighting there before storing the pose keys, including the end rings.
// Keep the wrist and digit caps from pulling the shading down the sides.
function gloveNormals(g,thumbFirst){
 const {normal,position}=g.attributes
 const n=V(),u=V(),center=V()
 for(let start=0;start<position.count;){
  const sides=start===0?8:6,step=sides+1
  for(let row=0;row<8;row++){
   const a=start+row*step,b=a+sides
   n.fromBufferAttribute(normal,a).add(u.fromBufferAttribute(normal,b)).normalize()
   normal.setXYZ(a,n.x,n.y,n.z)
   normal.setXYZ(b,n.x,n.y,n.z)
   center.setScalar(0)
   for(let i=a;i<b;i++)center.add(u.fromBufferAttribute(position,i))
   center.divideScalar(sides)
   for(let i=a;i<=b;i++){
    const radial=u.fromBufferAttribute(position,i).sub(center).normalize()
    n.fromBufferAttribute(normal,i).lerp(radial,row===0||row===7?.68:.32).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
   }
  }
  start+=step*8
 }
 // The two leather panels overlap at the thumb web. Blend the normals
 // of neighbouring surfaces only where they face the same way. Work
 // in the local pose so release and rack never inherit the ready angle.
 const q=V(),sum=V()
 for(let j=0;j<3;j++)for(let i=0;i<6;i++){
  const a=(thumbFirst?indexRoot:thumbRoot)+j*7+i
  center.fromBufferAttribute(position,a)
  n.fromBufferAttribute(normal,a)
  sum.copy(n)
  for(let b=18;b<indexRoot;b++){
   if(b%9===8)continue
   const d=center.distanceToSquared(q.fromBufferAttribute(position,b))
   if(d>=4)continue
   u.fromBufferAttribute(normal,b)
   sum.addScaledVector(u,(1-.25*d)*max(0,n.dot(u))*(1-.34*j))
  }
  sum.normalize()
  normal.setXYZ(a,sum.x,sum.y,sum.z)
  if(!i)normal.setXYZ(a+6,sum.x,sum.y,sum.z)
 }
}
// Animate only changed attributes and retain independent buffers for every
// grip. All shape keys are wrist-relative so the moving cuff follows them.
export function morph(hand,mats,base,poses,socket,targets,grip){
 // The rifle trigger mesh lays out its thumb first. All other grips
 // put the thumb after the four fingers. Tools supply their own profiles.
 if(grip&&grip!=='equipment')for(const key of [base,...poses])gloveNormals(key,grip==='trigger')
 const kit=clothSet(mats)
 const modern=grip==='pistol'||grip==='equipment'||grip==='support'||grip==='trigger'
 const mesh=new T.Mesh(base,modern?kit.mitten:grip?kit.leather:kit.glove)
 mesh.frustumCulled=false;mesh.name='Padded field glove';hand.add(mesh)
 const rest=socket.clone()
 const channels=['position','normal'].map(key=>{
  const attr=base.attributes[key].setUsage(T.DynamicDrawUsage)
  return {attr,src:attr.array.slice(),keys:poses.map(g=>g.attributes[key].array)}
 })
 const support=grip==='support'
 const pistol=grip==='pistol'&&hand.name.startsWith('Left')
 const join=modern?bindMitten(mesh,undefined,!pistol):null
 const offset=V(),knuckle=V(),tmp=V()
 // Carry the cuff with the heel instead of stretching the palm between
 // the wrist key and the prop. Leave the thumb and contact rows fixed.
 function update(mag=0,hook=0,slap=0,post=0){
  if(support||pistol){
   const {position:p}=base.attributes
   knuckle.setScalar(0)
   for(let k=63;k<71;k++)knuckle.add(tmp.fromBufferAttribute(p,k))
   knuckle.multiplyScalar(.125)
   offset.subVectors(socket,knuckle).setLength(support?10.12:7.25).add(knuckle).sub(socket)
   socket.add(offset)
   for(let i=0;i<54;i++){
    const w=1-T.MathUtils.smoothstep(Math.floor(i/9),1,support?4:6)
    tmp.fromBufferAttribute(p,i).addScaledVector(offset,w)
    p.setXYZ(i,tmp.x,tmp.y,tmp.z)
   }
  }
  if(support&&!hand.userData.rockingMag){
   // Open around the outer edge of the fore-end before the palm moves
   // away. The magazine needs the opposite curl, about its front lip.
   const smooth=T.MathUtils.smoothstep,release=mag+hook+slap+post
   const off=smooth(release,0,.075)*(1-smooth(release,.13,.35))
   const lift=smooth(1-mag,0,.095)*(1-smooth(1-mag,.11,.25))
   const p=base.attributes.position
   if(off||lift)for(let j=2;j<8;j++){
    const t=(j-1)/6
    for(let f=0;f<5;f++)for(let k=0;k<7;k++){
     const i=72+56*f+7*j+k
     if(f===4){
      p.setX(i,p.getX(i)-off*t)
      p.setZ(i,p.getZ(i)+lift*t*2.95)
      p.setY(i,p.getY(i)-.49*lift*t)
     }else{
      p.setX(i,p.getX(i)+off*t*3.7)
      p.setY(i,p.getY(i)-off*t*.85)
      p.setZ(i,p.getZ(i)-lift*t*t*4.6)
     }
    }
   }
  }
  join?.()
 }
 update()
 let a=0,b=0,c=0,e=0
 return (u=0,v=0,w=0,h=0,refresh=false)=>{
  u=clamp(u);v=min(clamp(v),1-u);w=min(clamp(w),1-u-v)
  h=min(clamp(h),max(0,1-u-v-w))
  if(a===u&&b===v&&c===w&&e===h&&!refresh)return
  a=u;b=v;c=w;e=h
  const d=1-u-v-w-h
  socket.copy(rest).multiplyScalar(d)
  if(u)socket.addScaledVector(targets[0],u)
  if(v)socket.addScaledVector(targets[1],v)
  if(w)socket.addScaledVector(targets[2],w)
  if(h)socket.addScaledVector(targets[3],h)
  for(const {attr,src,keys} of channels){
   const dst=attr.array
   for(let i=0;i<src.length;i++)dst[i]=src[i]*d+(u?keys[0][i]*u:0)+(v?keys[1][i]*v:0)+(w?keys[2][i]*w:0)+(h?keys[3][i]*h:0)
   attr.needsUpdate=true
  }
  update(u,v,w,h)
 }
}
export function triggerHand(root,mats,pm=false,stk=false,talon=false,ward=false){
 const hand=group(root,'Right • trigger grip'),wrist=(ward?wardSocket:stk?stkSocket:talon?talonSocket:rightSocket).clone()
 if(talon)hand.position.set(0,-.31,-.14)
 if(pm){hand.position.set(-.09,.708,-.42);hand.scale.set(.966,.92,.925)}
 // The firing hand stays fixed relative to the grip. Follow its heel
 // toward the elbow even when a reload turns the rifle across the body.
 if(stk||talon)hand.userData.wristAxis=V(.37,-.42,1).normalize()
 wrist.multiply(hand.scale).add(hand.position)
 const set=morph(hand,mats,firing(stk,0,0,talon,ward),[firing(stk,1,0,talon,ward),firing(stk,0,1,talon,ward)],wrist,[wrist.clone(),wrist.clone()],(stk||talon)&&'trigger')
 hand.userData.tension=u=>set(u)
 hand.userData.press=u=>set(0,u)
 return wrist
}
// The palm plane faces down at contact. Continue the same eight rings
// into each extended digit, so the glove can open without a mesh swap.
const slapWrist=V(-8.18,1.27,6.2)
export const palmAxis=V(.781,0,-.625).normalize(),palmRoll=PI*.74
function openPalm(){
 const g=surface(),across=[-.625,0,-.781]
 sweep(g,[
  [-9.56,1.06,7.36,3.08,2.97],[...slapWrist.toArray(),3.58,3.09],
  [-6.38,1.4,4.78,3.85,2.61],[-4.7,1.55,3.47,4.01,2.21],
  [-2.95,1.55,2.23,4.37,2.131],[-1.46,1.44,1.03,4.32,1.58],
  [-.27,1.37,.24,4.21,1.43],[.34,1.37,-.19,3.88,1.19]
 ],across)
 // Fan from the knuckle line. The middle finger leads, the pinky curls in.
 for(let i=0;i<4;i++){
  const offset=3.12-2.08*i,length=[8.38,8.95,8.21,6.79][i]
  const path=[0,.15,.32,.47,.61,.77,.91,1].map(t=>{
   const u=t*length-.42,v=offset*(1+t*.17)
   return [.781*u+.625*v,1.46+t*(.48-i*.11)-t*t*(1.15+i*.26),-.625*u+.781*v]
  })
  digit(g,path,1.082-.047*i,[0,-1,0])
 }
 thumb(g,[[-6.43,1.51,5.04],[-4.8,1.36,5.8],[-3.16,1.13,6.07],
  [-1.66,.94,6.34],[-.25,.89,6.36],[1.1,.93,6.10],[2.24,.98,5.64],[3,1.03,5.12]],1.42,[0,0,-1],[1.3,1.38,1.23])
 // Author the open shape in a frame common to both the vertical
 // magazine grip and the underhand cradle. Rotate around the wrist,
 // so the forearm solver never sees a discontinuity.
 return g.finish().translate(-slapWrist.x,-slapWrist.y,-slapWrist.z)
  .applyQuaternion(new T.Quaternion().setFromAxisAngle(palmAxis,-palmRoll))
  .translate(...slapWrist.toArray())
}
// Eight six-sided rings per digit, seven vertices including the UV seam.
// Fit the authored pads once in weapon space. Leave the Talon and other
// grips alone, as their guard thickness and magazine taper are different.
const indexRoot=72,thumbRoot=indexRoot+4*56
function fitStkPads(grip,[mag,,open,paddle]){
 const fore=grip.attributes.position
 const curl=[.105,.11,.154,.16]
 const boxes=[mag,open,paddle]
 for(let i=14;i<56;i++){
  const thumb=thumbRoot+i,ring=i/7|0
  for(const pose of boxes){
   const p=pose.attributes.position
   const reach=(pose===paddle?.456:.319)*min(1,(ring-1)/4)
   const pad=ring===5?.13:ring===6?.067:0
   p.setY(thumb,p.getY(thumb)-reach-pad)
   if(ring===4||ring===5)p.setZ(thumb,p.getZ(thumb)+(ring===4?.18:.06))
  }
  for(let finger=0;finger<4;finger++){
   const j=indexRoot+finger*56+i
   if(ring<=3)fore.setY(j,fore.getY(j)-.08)
   if(ring>=5)open.attributes.position.setZ(j,open.attributes.position.getZ(j)-.48*(ring-4))
   if(ring<=5)for(const {attributes:{position:p}} of boxes)p.setZ(j,p.getZ(j)-curl[finger])
  }
 }
}

// Place the four open digit rings inside the knuckle line of every key.
// Follow the palm cross-sections rather than a particular weapon's axes.
function seatKnuckles(g,rest){
 const p=g.attributes.position,center=V(),q=V(),base=V()
 for(let i=0;i<8;i++){
  center.addScaledVector(q.fromBufferAttribute(p,6*9+i),.75/8)
  center.addScaledVector(q.fromBufferAttribute(p,5*9+i),.25/8)
 }
 for(let f=0;f<4;f++){
  const start=indexRoot+56*f
  base.copy(center).lerp(q.fromBufferAttribute(p,6*9+(f<2?4:0)),f===0||f===3?.57:.2)
  for(let i=0;i<7;i++){
   q.fromBufferAttribute(p,start+i).lerp(base,.48)
   p.setXYZ(start+i,q.x,q.y,q.z)
   if(!rest)continue
   const joint=start+7+i
   q.fromBufferAttribute(p,joint).lerp(base,[.10,.046,.045,.064][f])
   const lift=[.14,.28,.29,.14,.04,.04,.14][i]
   p.setXYZ(joint,q.x,q.y+lift,q.z+(.072-f*.05))
   q.fromBufferAttribute(p,joint+7)
   p.setXYZ(joint+7,q.x,q.y+.48*lift,q.z)
  }
 }
 if(rest){
  // A continuous lower pad across the web, with compressed side seams.
  for(let finger=0;finger<4;finger++){
   const first=indexRoot+56*finger
   for(let j=0;j<3;j++)for(let i=0;i<7;i++){
    const a=first+j*7+i
    const light=[.93,1,.98][j]+(i===1||i===2?.03:0)
    g.attributes.color.setXYZ(a,light,light,light)
    g.attributes.uv.setY(a,[253.5,244.5,220.5][j]/256)
   }
  }
  // Carry the knuckle pad smoothly out to the finger bases.
  for(let i=0;i<9;i++){
   const j=63+i
   q.fromBufferAttribute(p,j)
   // Leave the roll of leather unprinted past the padded knuckles.
   g.attributes.uv.setY(j,132.5/256)
   p.setXYZ(j,q.x+.51,q.y+[.09,.04,.18,.05,.12,.02,.02,.02,.09][i],q.z+[.11,.08,.08,-.09,-.14,-.08,.06,.08,.11][i])
  }
 }
 g.computeVertexNormals()
}

export function supportHand(root,mats,pm=false,stk=false,talon=false){
 const hand=group(root,'Left • support hand'),wrist=(pm?pistolSocket:stk?supportHeel:rifleSocket).clone(),socket=wrist.clone()
 hand.userData.rockingMag=stk&&!talon
 if(!pm)hand.position.z=stk?-34:-22.33
 const grip=pm?vertical('pm'):foreEnd(stk,talon)
 // Offset the whole resting pose. Do not scale the glove to the rail.
 // Magazine, handle and attachment poses retain their own sockets.
 if(stk){
  const height=talon?.96:.39,depth=talon?0:6.62
  grip.translate(0,height,depth)
  wrist.y+=height
  wrist.z+=depth
  socket.copy(wrist)
 }
 // Read the heel-to-palm direction from the same rings as the current
 // shape key. The forearm must follow the hand as it rolls off the rail.
 const axis=V(),local=V(),point=V(),p=grip.attributes.position
 let revision=-1
 function wristAxis(){
  if(revision!==p.version){
   revision=p.version
   local.setScalar(0)
   for(let i=0;i<8;i++)local.add(point.fromBufferAttribute(p,4*9+i))
   local.multiplyScalar(-1/8).add(socket).normalize()
  }
  return axis.copy(local).applyQuaternion(hand.quaternion)
 }
 const isStk=stk&&!talon
 const poses=pm?[]:[vertical('mag',isStk),vertical('hook',isStk),vertical(isStk?'open':'post',isStk)]
 const targets=[magSocket,boltSocket,isStk?magSocket:postSocket]
 if(talon){
  // The Talon magazine has a wider leading rib than the generic grip.
  // Follow its taper from the index to the little finger.
  const pos=poses[0].attributes.position
  for(let f=0;f<4;f++)for(let j=1;j<8;j++)for(let k=0;k<7;k++){
   const i=72+56*f+7*j+k
   pos.setZ(i,pos.getZ(i)-[0,.22,.65,.95,1,.72,.20,0][j])
   pos.setX(i,pos.getX(i)+[0,0,-.12,-.07,.04,.25,.33,.21][j])
  }
  for(let i=331;i<352;i++)pos.setZ(i,pos.getZ(i)+.22)
  poses[0].computeVertexNormals()
 }
 if(talon){poses.splice(2,0,openPalm());targets.splice(2,0,slapWrist)}
 else if(stk){poses.push(vertical('paddle',true));targets.push(magSocket)}
 if(isStk)fitStkPads(grip,poses)
 if(stk)for(const key of [grip,...poses])seatKnuckles(key,key===grip)
 const set=morph(hand,mats,grip,poses,socket,targets,stk&&'support')
 if(stk)wrist.copy(socket)
 if(!pm){
  hand.userData.wrap=w=>set(0,0,w)
  let lastSpread=0,lastRide=0,lastTap=0
  hand.userData.grasp=(mag,bolt,open=0,post=0,spread=0,ride=0,tap=0)=>{
   hand.userData.release=clamp(mag+bolt+open+post)
   const version=p.version
   set(mag,bolt,open,post,spread!==lastSpread||ride!==lastRide||tap!==lastTap)
   lastSpread=spread;lastRide=ride;lastTap=tap
   if(!isStk||version===p.version)return
   // Let the little finger flex over the curved front rib as the
   // wrist taps the magazine home without changing its path.
   if(tap)for(let i=14;i<56;i++){
    const j=indexRoot+3*56+i
    p.setY(j,p.getY(j)+.24*tap*min(1,((i/7|0)-1)/3))
   }
   // Uncurl the outer pads over the rib as the magazine seats.
   if(tap)for(let i=indexRoot+56;i<thumbRoot;i++){
    const row=Math.floor((i-indexRoot)%56/7)
    if(row>=4)p.setX(i,p.getX(i)+.11*tap*(row-3)/4)
   }
   if(ride)for(let i=14;i<56;i++){
    const j=thumbRoot+i
    p.setY(j,p.getY(j)+ride*((i/7|0)-1)/6)
   }
   // Open the pinch before passing over the knob. Drop the index away
   // just before the release, so the returning cap clears the glove.
   if(spread)for(let i=14;i<56;i++){
    const bend=spread*((i/7|0)-1)/6
    p.setZ(thumbRoot+i,p.getZ(thumbRoot+i)+bend*1.96)
    p.setZ(indexRoot+i,p.getZ(indexRoot+i)-bend*.71)
    p.setX(indexRoot+i,p.getX(indexRoot+i)-bend*1.83)
    p.setY(indexRoot+i,p.getY(indexRoot+i)-bend*.43)
   }
   // Lift the pads off the fore-end before the glove slides underneath.
   // Only the outer four rings move, fading to zero at each knuckle.
   const travel=mag+bolt+open+post
   const peel=T.MathUtils.smoothstep(travel,0,.015)*(1-T.MathUtils.smoothstep(travel,.09,.17))
   if(peel)for(let digit=0;digit<5;digit++){
    const delta=digit===4?-1.18:1.2
    for(let i=28;i<56;i++){
     const v=indexRoot+56*digit+i
     p.setX(v,p.getX(v)+delta*peel*((i/7|0)-3)*.36)
    }
   }
  }
 }
 return {hand,base:hand.position.clone(),wrist,socket,wristAxis}
}

// Tool and knife grips use the same sweep as the rifle. Each prop supplies
// only a palm profile and five digit paths, in its own contact frame.
// Additional keys let one digit actuate a control while the grip stays seated.
// A static grip (false) and the usual closed/open pair (true) still work.
export function equipmentHand(hand,mats,rows,axis,draw,keyCount=1){
 function pose(open){
  const g=surface()
  sweep(g,rows,axis)
  const finger=(path,r,wide=axis)=>digit(g,path,r,wide)
  finger.thumb=(path,r,wide=axis,volume)=>thumb(g,path,r,wide,volume)
  draw?.(finger,open)
  return g.finish()
 }
 if(!keyCount){
  const mesh=new T.Mesh(pose(0),clothSet(mats).mitten)
  mesh.name='Padded field glove';hand.add(mesh)
  bindMitten(mesh)?.()
  return mesh
 }
 const origin=V()
 const keys=Array.from({length:keyCount},(_,i)=>pose(i+1))
 return morph(hand,mats,pose(0),keys,origin,keys.map(()=>origin.clone()),'equipment')
}

// The packed rigs have split cap vertices. Keep their original offsets for
// the glove editor, but submit only the palm and the five continuous tubes.
// Values are exclusive ranges in forge/gloves.bin and the two knife meshes.
function shells(count){
 switch(count){
  case 817:return [54,198,438,760,817]
  case 614:return [59,211,439,558,614]
  case 825:return [59,300,539,631,688]
  case 804:return [60,301,540,602,660]
  default:throw Error('Unsupported hand layout '+count)
 }
}
// The exporter splits vertices along UV islands and at end caps. Recover
// the loops once, so the rest hand and every relative key use the same seam.
function gloveLoops(uv,lo,hi,transposed=false){
 const along=transposed?'getX':'getY',across=transposed?'getY':'getX',loops=[]
 for(let i=lo;i<hi;){
  let j=i
  const corners=[]
  while(j<hi&&uv[along](j)===uv[along](i)){
   if(j===i||uv[across](j)!==uv[across](j-1))corners.push(j)
   j++
  }
  loops.push({i,j,corners})
  i=j
 }
 return loops
}
export function fitGlove(g){
 const uv=g.attributes.uv,support=uv.count===614,left=support||uv.count===804
 const [start,first,end,thumb,last]=shells(uv.count),blade=last<uv.count
 const palm=gloveLoops(uv,0,start),digits=gloveLoops(uv,first,end,blade),saddle=gloveLoops(uv,thumb,last,blade)
 // Retire the blunt end cap. The penultimate row now flows into the
 // metacarpal heads. Each finger has six corners, with #0 on the back.
 const rim=palm.at(-2).corners
 const roots=[0,9,18,27].map(i=>{
  const [a,b,c,d,e,f]=digits[i].corners
  return left?[a,f,e,d,c,b]:[a,b,c,d,e,f]
 })
 const weld=Uint16Array.from({length:uv.count},(_,i)=>i)
 // Strip duplicated cap normals at the four open bases.
 for(const {i,j,corners} of digits.filter((_,i)=>i%9===0)){
  for(let k=i;k<j;k++)weld[k]=corners.findLast(v=>v<=k)
 }
 const pairs=[]
 for(let i=1;i<4;i++)for(const j of [1,2]){
  const a=roots[i-1][j],b=roots[i][6-j]
  pairs.push([a,b])
  for(let k=b;weld[k]===b;k++)weld[k]=a
 }
 const faces=g.index.array,index=[]
 const keep=i=>i<palm.at(-1).i||i>=first&&i<end||i>=thumb&&i<last
 for(let i=0;i<faces.length;i+=3){
  const a=faces[i],b=faces[i+1],c=faces[i+2]
  if(!keep(a)||!keep(b)||!keep(c))continue
  if(a<palm[0].j&&b<palm[0].j&&c<palm[0].j)continue
  if(a>=first&&a<end){
   const base=blade?'getX':'getY'
   if(uv[base](a)===uv[base](first)&&uv[base](b)===uv[base](first)&&uv[base](c)===uv[base](first))continue
  }
  index.push(weld[a],weld[b],weld[c])
 }
 // Eight palm corners to eighteen points around the joined knuckles.
 // The spare trim island gives this seam its own UVs without stretching
 // the palm print across the digit atlas or adding another draw.
 const edge=[roots[0][5],...roots.flatMap(row=>[row[0],row[1]]),roots[3][2],
  ...roots.slice().reverse().flatMap(row=>[row[3],row[4]])]
 const sectors=[0,1,4,7,8,10,13,16,18]
 const triangle=(a,b,c)=>left?index.push(c,b,a):index.push(a,b,c)
 for(let k=0;k<8;k++){
  const u=rim[k],v=rim[(k+1)%8],lo=sectors[k],hi=sectors[k+1],mid=Math.floor((lo+hi)/2)
  triangle(u,v,start+mid)
  for(let j=lo;j<hi;j++)triangle(j<mid?u:v,start+(j+1)%18,start+j)
 }
 g.setIndex(index)
 const c=V(),p=V(),q=V()
 function center(src,ids){
  c.setScalar(0)
  for(const i of ids)c.add(p.fromBufferAttribute(src,i))
  return c.divideScalar(ids.length)
 }
 function fit(src){
  const dst=src.clone()
  function put(i,v){dst.setXYZ(i,v.x,v.y,v.z)}
  // Taper each loop about its own centre so the wrist solver and
  // knuckle contacts keep their authored positions in every pose.
  for(let row=0;row<palm.length-1;row++){
   const {i,j,corners}=palm[row]
   center(src,corners)
   const width=[1.035,1.053,1.055,1.025,1.01,1][row]*(heelWidth[row]??1)
   const depth=[1.035,1.01,.92,.88,.88,.89][row]*(heelDepth[row]??1)
   for(let k=i;k<j;k++){
    const side=corners.findLastIndex(n=>n<=k)
    const scale=side%4===0?width:side%2===0?depth:.5*(depth+width)
    put(k,p.fromBufferAttribute(src,k).sub(c).multiplyScalar(scale).add(c))
   }
  }
  const finger=[1,1.045,1.055,1.07,1.11,1.09,1.08,1.07,1]
  for(const loops of [digits,saddle]){
   const profile=loops===digits?finger:support?[1.08,1.20,1.13,1.06,1,.95,.93,.92,.92]:[1.04,1.09,1.06,1.04,1,.97,.95,.94,.94]
   loops.forEach(({i,j,corners},row)=>{
    center(src,corners)
    for(let k=i;k<j;k++)put(k,p.fromBufferAttribute(src,k).sub(c).multiplyScalar(profile[row%9]).add(c))
   })
  }
  for(const [a,b] of pairs){
   p.fromBufferAttribute(dst,a).lerp(q.fromBufferAttribute(dst,b),.5)
   put(a,p);put(b,p)
  }
  // Ease the last palm loop toward the web, leaving room to turn the
  // leather over each knuckle even in the Falcon's close brace.
  rim.forEach((i,j)=>put(i,p.fromBufferAttribute(dst,i).lerp(q.fromBufferAttribute(dst,palm.at(-3).corners[j]),.4)))
  edge.forEach((i,j)=>put(start+j,p.fromBufferAttribute(dst,weld[i])))
  return dst
 }
 g.setAttribute('position',fit(g.attributes.position))
 g.morphAttributes.position=g.morphAttributes.position.map(fit)
 if(support)fitSupportThumb(g,thumb,last)
}

function fitSupportThumb(g,start,end){
 const {position:bind,uv}=g.attributes
 const rings=[]
 for(let i=start;i<end;){
  let j=i
  while(j<end&&uv.getY(j)===uv.getY(i))j++
  rings.push([i,j]);i=j
 }
 const centers=rings.map(()=>V()),shift=V(),p=V()
 // Rotate the pistol brace up and around the outside of the index finger.
 const brace=new T.Quaternion().setFromEuler(new T.Euler(.173,0,.143))
 // Restore each absolute key before editing and rebase its delta against
 // the fitted rest shape. All attributes here are private load-time copies.
 function fit(shape){
  for(let r=0;r<rings.length;r++){
   const [i,j]=rings[r],c=centers[r].set(0,0,0)
   let n=0
   for(let k=i;k<j;k++){
    if(k>i&&uv.getX(k)===uv.getX(k-1))continue
    c.add(p.fromBufferAttribute(shape,k));n++
   }
   c.divideScalar(n)
  }
  const [a,,b,,c,,,,d]=centers
  const length=a.distanceTo(b)+b.distanceTo(c)+c.distanceTo(d)
  if(length<=10.47)return
  for(let r=0;r<rings.length;r++){
   const [i,j]=rings[r]
   shift.subVectors(a,centers[r]).multiplyScalar(1-10.47/length)
   for(let k=i;k<j;k++){
    p.fromBufferAttribute(shape,k).add(shift)
    if(shape.name==='Lbrace')p.sub(a).applyQuaternion(brace).add(a)
    shape.setXYZ(k,p.x,p.y,p.z)
   }
  }
 }
 const keys=g.morphAttributes.position
 for(const key of keys)for(let i=start*3;i<end*3;i++)key.array[i]+=bind.array[i]
 fit(bind)
 for(const key of keys){
  fit(key)
  for(let i=start*3;i<end*3;i++)key.array[i]-=bind.array[i]
 }
}
export function dressGlove(mesh,mats){
 const g=mesh.geometry,{uv:source}=g.attributes
 const [start,first,end,thumb,last]=shells(source.count),blade=last<source.count
 const uv=source.clone(),dye=new T.Float32BufferAttribute(new Float32Array(source.count*3),3)
 for(let i=0;i<source.count;i++){
  const u=source.getX(i),v=source.getY(i)
  let x,y,tone=.96
  if(i>=first&&i<end||i>=thumb&&i<last){
   // Preserve the coincident UVs at hard caps. Ring centres are decoded
   // from those duplicates when the fixed-length links are inspected.
   x=193+(blade?v:u)*40;y=250-(1-(blade?u:v))*105
  }else if(i<start){
   x=1+93*(1-abs(1-u));y=129+124*clamp((v-.24)/.76)
  }else if(i<start+18){
   const j=i-start,f=j<=8?j:17-j
   x=1+f*11.65
   y=f%2?133:136
   tone=f%2?.96:.78
  }else if(i<first){
   x=12+17*clamp(u*2.42);y=142+26*clamp((1-v)*2.34)
  }else{
   x=99+90*clamp(u*.73);y=143+105*clamp(v)
   tone=.89
  }
  uv.setXY(i,(x+.5)/256,(y+.5)/256)
  dye.setXYZ(i,tone,tone,tone)
 }
 g.setAttribute('uv',uv);g.setAttribute('color',dye)
 mesh.material=clothSet(mats).glove
 if(blade){
  const rows=(a,b,flip=false)=>gloveLoops(source,a,b,flip).map(row=>row.corners)
  const palm=rows(0,start).slice(0,-1),digits=rows(first,end,true)
  const fingers=Array.from({length:4},(_,i)=>digits.slice(9*i,9*i+9))
  const layout={palm,fingers,thumb:rows(thumb,last,true),knife:{first,end,start,left:source.count===804}}
  mesh.material=clothSet(mats).mitten
  const fit=bindMitten(mesh,layout)
  fit()
  return fit
 }
}
export function dressSleeves(o,mats){
 const {coat}=clothSet(mats)
 for(const suffix of ['L','R']){
  const left=suffix==='L'
  for(const part of ['Sleeve','Coat']){
   const mesh=o[part+suffix]
   if(!mesh)continue
   mesh.geometry=sleeveShape(left,part==='Coat')
   mesh.material=coat
  }
 }
}
