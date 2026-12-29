// Dornwald 0.75 L. The mouth is the origin and +Y points out of it.
// One unwrapped atlas for the pressed shell, ink and rubber boot.
import * as T from './lib/three.module.min.js'
import {group,kit} from './weapon.js'
import {flaskClosure} from './flask-cap.js'

const {min,max,abs,sin,cos,PI,floor,round}=Math
const size=384,px=16
const clamp=x=>min(1,max(0,x))
function pixels(data,w,h){
 const t=new T.DataTexture(new Uint8Array(data.buffer),w,h)
 t.colorSpace=T.SRGBColorSpace
 t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter
 t.anisotropy=4;t.generateMipmaps=true;t.needsUpdate=true
 return t
}

// Five-column bottle stencil, always rasterised with the same cut and spacing.
const type={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
 E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
 I:'0e04040404040e',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',
 N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',R:'1e11111e141211',
 S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'111111110a0a04',
 W:'1111111515150a',Z:'1f01020408101f','-':'0000001f000000',',':'00000000060604',
 0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',
 4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',
 8:'0e11110e11110e',9:'0e11110f01010e'
}
function paint(){
 const data=new Uint8ClampedArray(size*size*4)
 let seed=4911
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const ink=0x152327,cream=0xddd1ac,rust=0xc8632e,steel=0xa69e85
 function put(x,y,c){
  const i=(y*size+(x+size*1.5)%size)*4
  data[i]=c>>16;data[i+1]=c>>8&255;data[i+2]=c&255;data[i+3]=255
 }
 function rect(x,y,w,h,c){
  for(let b=y;b<y+h;b++)for(let a=x;a<x+w;a++)put(a,b,c)
 }
 function print(text,cx,y,sx,sy,c,bold=0){
  let x=cx-floor((text.length*6-1)*sx/2)
  for(const ch of text){
   const font=type[ch]
   if(font)for(let j=0;j<7;j++){
    const row=parseInt(font.slice(j*2,j*2+2),16)
    for(let i=0;i<5;i++)if(row&(16>>i))rect(x+i*sx,y+j*sy,sx+bold,sy,c)
   }
   x+=6*sx
  }
 }
 // Gunmetal neck, olive enamel and a worn duck-cloth jacket. The
 // exposed aluminium runs along the two pressed edges and the boot.
 for(let y=0;y<size;y++)for(let x=-192;x<192;x++){
  const band=abs(x-37),ax=abs(x)
  let c=y<50?0x777867:y<104?0x455144:y<267?0x585945:y<276?0x292922:0x46534d
  if(y>103&&y<267){
   if((x+y*2+480)%4===0)c=0x69684e
   if((y-2*x+400)%5===0)c=0x404638
   if(ax>69&&ax<119)c=(x+y)%3?0x38362b:0x493e30
   if(band<14||abs(x+60)<6)c=(y%3?0x2d3027:0x464636)
   if(band===14||ax===70||ax===117)c=ink
   if((band===10||ax===73||ax===115)&&y%6<4)c=0xafa17a
   if((y===117||y===248)&&ax%7<5)c=0xada07a
   if(y<112||y>255)c=y%3?0x262a20:0x454231
  }
  if(y>284)c=y<296?0x858278:0x262b23
  if(y===281||y===282||y===53)c=rust
  if(y>72&&y<80&&abs(x+19)<21)c=ax%4?0xac5029:0x86391f
  put(x,y,c)
 }
 // Faded two-pass field stencil. Knock out the broken centre of the
 // droplet, then overprint the two red bars and the issue number.
 const bone=0xd6c89f
 for(let j=-38;j<=38;j++)for(let i=-35;i<=35;i++){
  const x=i-11,y=j+161,r=Math.hypot(i,j-4)
  if(r>30&&r<=34&&abs(i)>2&&abs(j-4)>2)put(x,y,0xb3a888)
  if((j>6?Math.hypot(i,j-6)<16:abs(i)<(j+21)*.60)&&abs(j-3+i*.54)>2.1)put(x,y,bone)
 }
 rect(-40,201,58,2,ink)
 rect(-40,205,58,4,rust)
 print('W 07',-12,215,2,3,bone,1)
 print('0,75 L',-11,238,1,1,0xc0bd98)
 print('DORNWALD',201,158,1,2,bone)
 print('TRINKWASSER',201,182,1,1,bone)
 rect(167,196,66,2,rust)
 for(let x=168;x<230;x+=2)if(rand()<.75)rect(x,204,rand()<.5?2:1,11,ink)
 print('DW-047-26',201,219,1,1,bone)
 // Coloured tarnish collects at the rolled seams. Chips cut through both inks.
 for(let y=0;y<size;y+=3)for(let x=0;x<size;x+=3){
  const blot=sin(.12*x+.27*sin(y*.31))+cos(.14*y+x*.13)+sin(.048*y-.086*x)
  const wet=clamp(.5*blot+.4*rand()),dust=7*blot+16*rand()-11
  for(let v=y;v<y+3;v++)for(let u=x;u<x+3;u++){
   const i=(v*size+u)*4,f=1-wet*.26,n=dust+28*(rand()-.5)
   data[i]=data[i]*f+n+wet*21;data[i+1]=data[i+1]*f+n+wet*6;data[i+2]=data[i+2]*f+n
  }
 }
 const wear=[50,56,65,83,94,104,117,246,255,266,277,285,293]
 for(let i=0;i<2300;i++){
  const x=floor(rand()*384)-192,y=i<1300?floor(43+256*rand()):wear[i%wear.length]+floor(7*rand()-3)
  const bright=rand()<.43,w=1+floor(6*rand()**4),dy=rand()-.52
  for(let j=0;j<w;j++){
   const b=y+round(j*dy)
   const exposed=y<112||y>255
   if(w>3&&exposed)put(x+j,b+1,0x202520)
   put(x+j,b,bright?(exposed?steel:0x7d795e):0x202222)
  }
 }
 return pixels(data,size,size)
}

// Pressed oval flask with flat, slightly crowned faces. End radii are
// independent from the straight section. This keeps a rounded grip even
// where the silhouette is wider than the palm. Rows are depth, half-width,
// half-thickness, shading. The last two rows close the underside.
const profile=[
 [2.7,1.39,1.39,.22],[2.7,2.09,2.09,.8],[2.89,2.35,2.35,.94],
 [3,2.36,2.36,.52],[3.2,2.54,2.47,.62],[3.57,3.44,2.75,1.03],
 [4.41,4.98,3.1,1.02],[5.35,5.94,3.34,.89],[6.33,6.38,3.55,.56],
 [6.49,6.47,3.58,.38],[6.54,6.58,3.73,.76],[6.7,6.73,3.84,1.04],
 [6.95,6.76,3.85,.92],[7.08,6.72,3.79,.55],[7.2,6.79,3.83,.86],
 [7.86,6.87,3.87,1],[15.22,6.87,3.87,.94],[15.96,6.8,3.81,.68],
 [16.11,6.91,3.94,.88],[16.45,6.84,3.91,.86],[16.7,6.66,3.72,.42],
 [16.79,6.55,3.64,.55],[17.26,6.35,3.54,.87],[17.7,6.13,3.39,.85],
 [17.8,6.17,3.44,1.1],[18.13,6.02,3.29,.85],[18.28,5.87,3.14,.81],
 [18.28,5.56,2.83,.7],[18.14,5.25,2.53,.38],[18.14,0,0,.68]
]
function shell(){
 const vertices=[],uv=[],colors=[],index=[],segments=32
 for(let j=0;j<profile.length;j++){
  const [d,w,r,shade]=profile[j]
  for(let i=0;i<=segments;i++){
   const side=i<16?-1:1,step=abs(i-16),u=min(1,max(0,(step-4)/8))
   const x=side*((w-r)*min(1,step/4,(16-step)/4)+r*sin(PI*u))
   const crown=(w-r)*.04*max(0,1-(min(step,16-step)/4)**2)
   const z=r*cos(PI*u)+(step<8?crown:-crown)
   vertices.push(x,-d,z)
   const value=shade*(step===8?.83:1)
   colors.push(value,value,value)
   uv.push(i/segments,px*d/size)
   const k=j*(segments+1)+i
   if(j&&i)index.push(k-segments-2,k-1,k,k,k-segments-1,k-segments-2)
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,data,n] of [['position',vertices,3],['uv',uv,2],['color',colors,3]]){
  g.setAttribute(name,new T.Float32BufferAttribute(data,n))
 }
 g.setIndex(index);g.computeVertexNormals()
 const skin=new T.MeshPhongMaterial({map:paint(),vertexColors:true,flatShading:true,shininess:13,specular:0x161815})
 const body=new T.Mesh(g,skin)
 body.name='Pressed canteen'
 return body
}

// Stitched keeper, dull brass slider and the two rivets at the base of
// the carry loop. Bake the static hardware into the existing kit batch.
function fittings(bottle,mats){
 const k=kit(bottle,mats),bronze=0x987850,edge=0xac9774,leather=0x4d3929
 for(const face of [-1,1]){
  const x=2.27*face,z=3.99*face
  k.box(x,-11.4,z,1.46,9.42,.24,leather,.06)
  k.box(x,-8.44,z*1.027,1.53,3.44,.27,0x36291d,.055)
  for(const side of [-1,1]){
   k.box(x+side*.93,-9.05,z*1.053,.23,2.37,.27,bronze,.055)
   k.box(x,-9.05+side*1.14,z*1.053,1.93,.24,.27,edge,.05)
   for(let j=0;j<11;j++)k.box(x+side*.555,-10.65-.44*j,z*1.035,.045,.23,.06,0xa59272)
  }
  k.box(x,-9.05,z*1.077,1.86,.19,.23,bronze,.052)
  k.box(x,-9.27,z*1.108,.23,1.57,.17,0x69553a,.05,0,[0,0,.063])
  for(let j=0;j<4;j++)k.rod(x,-11.07-j,4.13*face,.122,.08,0x191913,0,8)
  k.rod(x,-15.42,4.145*face,.26,.13,bronze)
  k.rod(x,-15.42,4.21*face,.151,.09,edge)
 }
 k.finish()
}

// Narrow sight glass. Move the meniscus behind fixed graduations without
// alpha sorting or a transparent full bottle in the first-person pass.
function sightGlass(bottle){
 const w=24,h=512,data=new Uint8ClampedArray(4*w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const d=abs(x-11.5),level=y-256+4*(d/11)**4
  let g=level<0?64:111
  if(level>=-1&&level<3)g=level<.5?187:34
  g=g*(1-.51*(d/11)**2)+(x===6?81:x===7?42:x===17?19:0)
  if(d>8)g=d<10?16:d<11?93:33
  const i=4*(y*w+x)
  data[i]=g*.76;data[i+1]=g;data[i+2]=g*(level>0?1.11:1.02);data[i+3]=255
 }
 const map=pixels(data,w,h)
 map.repeat.y=-.4
 const strip=new T.PlaneGeometry(.66,6.22)
 const sight=new T.Mesh(strip,new T.MeshPhongMaterial({map,shininess:64,specular:0x47525a}))
 sight.name='Water level'
 sight.position.set(-3.44,-11.59,3.886)
 sight.rotation.y=-.18
 bottle.add(sight)
 return map
}
// Seen for a few frames while the open neck rolls towards the eye. Intersect
// the rising surface with the circular bore and close its far end in shadow.
// Keep the reflection on the surface, away from the dry upper half of the lip.
function throat(bottle){
 const rows=12,r=1.389
 const g=new T.BufferGeometry(),index=[],v=new Float32Array(6*(rows*2+2)),uv=[]
 const pos=new T.BufferAttribute(v,3).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<2*rows+2;i++){
  uv.push(0,i/rows,1,i/rows)
  const a=i*2
  if(i!==0&&i!==rows+1)index.push(a-2,a-1,a,a,a-1,a+1)
 }
 g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index)
 const size=64,data=new Uint8ClampedArray(8*size*size)
 for(let j=0;j<2*size;j++)for(let i=0;i<size;i++){
  const t=j/size,x=abs(i-31.5)/32
  const ridge=sin(i*.27+sin(j*.31))+cos(j*.42+sin(.23*i)+.09*i)
  const a=t>1?9+13*(2-t):27+64*t+8*ridge
  const l=x>.96?a*.41:x>.89||t>.94&&t<=1?a*1.45+20:a+(ridge>1.76&&t<1?53:0)
  const k=4*(j*size+i)
  data[k]=l*.78;data[k+1]=l;data[k+2]=l*1.12;data[k+3]=255
 }
 const map=pixels(data,size,2*size)
 map.repeat.y=.49
 const surface=new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
 surface.name='Water in neck';surface.frustumCulled=false
 bottle.add(surface)
 function row(i,y,z){
  const x=Math.sqrt(max(0,r*r-z*z))
  pos.setXYZ(i*2,-x,y,z);pos.setXYZ(i*2+1,x,y,z)
 }
 return (spent,rock)=>{
  const pitch=bottle.rotation.x
  const far=1.46-4.87*(pitch-.84)+3.17*spent+.07*rock
  const near=far+2.66*cos(pitch)/max(.42,sin(pitch))
  surface.visible=min(near,far)<r&&spent<.99
  if(!surface.visible)return
  for(let i=0;i<=rows;i++){
   const t=i/rows,y=2.66*t-2.7
   const z=far+t*(near-far)+.05*sin(8*t+rock*2)*sin(t*PI)
   row(i,y,min(r,max(-r,z)))
   const start=max(-r,far)
   row(i+rows+1,-2.7,min(r,start+(r-start)*t))
  }
  pos.needsUpdate=true
 }
}

// Water breaks just below the edge of the view. Keep the splash and
// the last drops on the boot in one small, deterministic vertex buffer.
function runoff(root){
 const n=54,g=new T.BufferGeometry(),index=[],color=[]
 const v=new T.BufferAttribute(new Float32Array(n*12),3).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<n;i++){
  const j=i*4,c=.37+.53*(.5+.5*sin(i*57))
  index.push(j,j+1,j+2,j,j+2,j+3)
  color.push(c,c,c,.13,.24,.3,.11,.18,.23,.46,.56,.63)
 }
 g.setIndex(index);g.setAttribute('position',v);g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.77,depthWrite:false}))
 mesh.name='Canteen spray';mesh.visible=false;mesh.frustumCulled=false
 root.add(mesh)
 return p=>{
  mesh.visible=false
  if(p<=.455||p>=.914)return
  for(let i=0;i<n;i++){
   const lift=i>=34,j=i*4,s=sin(i*14.69),a=cos(i*41.69),b=sin(i*39.25)
   const dt=(p-(lift?.782+.056*b:.507+.048*b))*3.15
   const vz=(lift?24:3)*a,vy=(lift?16:121)+(lift?5:30)*s
   const x=(lift?-1+4.2*a:-8+2*s)+dt*(lift?14:43)*a
   const y=(lift?-15-4*b:-29.5)+dt*(vy-490*dt)
   const z=(lift?-36:-48)+vz*dt+2*s
   if(dt<=0||y<= -32){v.array.fill(0,3*j,3*j+12);continue}
   mesh.visible=true
   const w=.063+.042*a,h=w*(1.33+.024*abs(vy-980*dt))
   v.setXYZ(j,x,y+h,z);v.setXYZ(j+1,x-w,y,z)
   v.setXYZ(j+2,x,y-h,z);v.setXYZ(j+3,x+w,y,z)
  }
  v.needsUpdate=true
 }
}

export function makeFlask(parent,mats){
 const bottle=group(parent,'Dornwald flask'),lid=group(parent,'Threaded lid')
 bottle.add(shell())
 fittings(bottle,mats)
 const glass=sightGlass(bottle),surge=throat(bottle)
 const tether=flaskClosure(bottle,lid,mats)
 const dark=new T.Mesh(new T.CircleGeometry(1.44,24),new T.MeshBasicMaterial({color:0x091417}))
 dark.name='Inside neck';dark.rotation.x=-PI/2;dark.position.y=-2.78
 bottle.add(dark)
 lid.position.y=-.57
 function setLevel(swallowed,rock=0,used=swallowed){
  glass.offset.y=.84-.42*swallowed+.033*rock
  surge(used,rock)
  tether()
 }
 setLevel(0)
 return {bottle,lid,setLevel,spray:runoff(parent)}
}
