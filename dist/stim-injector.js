// A7, local centimetres. The reservoir faces +Z. The dose and the guard
// travel independently so the contact face can stay planted during delivery.
import * as T from './lib/three.module.min.js'
import {group,kit} from './weapon.js'

const {PI,sin,cos,abs,sqrt,max,min}=Math,tau=2*PI
const ink=0x171b1d,graphite=0x303739,gun=0x50595c,steel=0x808886,lip=0xb6b9a9
const radius=1.43,opening=.83,glass=.645,mid=-1,straight=2.49
const clamp=x=>max(0,min(x,1))

function texture(bytes,w,h){
 const map=new T.DataTexture(new Uint8Array(bytes.buffer),w,h)
 map.minFilter=T.NearestMipmapLinearFilter;map.magFilter=T.NearestFilter
 map.generateMipmaps=true;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
 map.needsUpdate=true
 return map
}

// One cylindrical print, also used for the three diamond-cut grip bands.
// Lay out the engraving in unrolled centimetres, with the seam under the clip.
function engraving(){
 const w=384,h=640,px=w/(tau*radius),py=h/15
 const bytes=new Uint8ClampedArray(w*h*4)
 let seed=9407
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const put=(i,j,c)=>{
  if(j<0||j>=h)return
  const p=4*(j*w+(i+w)%w)
  bytes[p]=c>>16;bytes[p+1]=c>>8&255;bytes[p+2]=c&255
 }
 for(let j=0;j<h;j++){
  const y=j/py-6,cut=min(abs(y-7.895),abs(y-3.27),abs(y+5.22))
  const lathe=(rnd()-.5)*6
  for(let i=0;i<w;i++){
   const x=abs(i-w/2)/px,p=(j*w+i)*4,grain=(rnd()-.5)*25+lathe
   let shade=70+grain+5*sin(i*.21+j*.045)+2*sin(i*.48)
   if(cut<.493){
    // Opposing scored grooves with a burnished upper facet.
    const u=abs((i+2)%12-6),v=abs((j+2)%12-6)
    const edge=abs(u+v-6)
    shade=(edge<1?11:edge<2?24:(u+v<6)===((j+2)%12<6)?108:56)+grain
    if(cut>.385)shade*=.62
   }else if(cut<.56)shade=grain+(cut<.523?107:26)
   else if(y>3.92&&y<6.52&&x<.96){
    const d=min(.96-x,y-3.92,6.52-y)
    shade=(d<.045?112:d<.11?10:30)+grain*.55
   }else if(y<2.52&&y>-4.52){
    const side=abs(x-2.24)
    if(side<.52&&abs(y+1)<3.27-side*.65){
     const flute=side%.285
     shade=(flute<.045?103:flute<.202?27:54)+grain*.6
    }
    const channel=Math.hypot(radius*sin(x/radius),max(0,abs(y-mid)-straight))-opening
    if(x<1.65)shade*=.23+.77*clamp(channel*4)
   }
   if(cut>.56)shade*=.4+.6*clamp((cut-.56)*4)
   if(x>3.83&&y>-.3&&y<6.47)shade*=.4+.6*clamp((4.46-x)*1.48)
   bytes[p]=shade-3;bytes[p+1]=shade+2;bytes[p+2]=shade+4;bytes[p+3]=255
  }
 }
 function line(x,y,X,Y,c,width=1){
  const n=max(1,Math.ceil(max(abs(X-x)*px,abs(Y-y)*py)))
  for(let a=0;a<=n;a++){
   const i=Math.round(w/2+(x+(X-x)*a/n)*px),j=Math.round((6+y+(Y-y)*a/n)*py)
   for(let u=0;u<width;u++)for(let v=0;v<width;v++)put(i+u,j+v,c)
  }
 }
 const gold=0xd4ad67,ivory=0xe0ddc5
 // Interlocked strokes are cut from the same stencil as the shield.
 function mark(...path){
  for(let i=2;i<path.length;i+=2)
   line(path[i-2],path[i-1]+5.15,path[i],path[i+1]+5.15,ivory,3)
 }
 mark(-.58,.69,.52,.69,.52,-.28,-.03,-.79,-.58,-.28,-.58,.69)
 mark(-.31,-.28,-.31,.46,.26,.46,-.09,.12,-.31,.12)
 mark(.25,.21,.25,-.2,-.03,-.47,-.15,-.35)
 const font={
  0:'75557',1:'26227',2:'71747',3:'71717',4:'55711',
  5:'74717',6:'74757',7:'71122',8:'75757',9:'75717',
  A:'25755',M:'57555',L:'44447',I:'72227',T:'72222',S:'74717','-':'00700'
 }
 function stamp(text,x,y,c,vertical=false){
  for(const ch of text){
   const glyph=font[ch]
   if(glyph)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(glyph[j]&(4>>i)){
    const a=x+.047*(vertical?-j:i),b=y-.047*(vertical?i:j)
    line(a,b,a,b,c,2)
   }
   if(vertical)y-=.19
   else x+=.19
  }
 }
 stamp('A7 - STIM',-.83,7.05,ivory)
 stamp('A7  STIM',-1.04,.47,gold,true)
 stamp('ML',1.03,1.995,gold)
 for(let i=0;i<=20;i++){
  const y=1.54-i*.254,major=i%4===0
  line(.98,y,major?1.31:1.14,y,gold,major?2:1)
  if(major)stamp(String(5-i/4),1.37,y+.09,gold)
 }
 stamp('A7 - 2047',PI*radius-.82,-.83,gold)
 for(let i=0;i<19;i++){
  const x=PI*radius-.8+i*.086
  line(x,-1.3,x,-1.62,gold,rnd()<.6?1:2)
 }
 // Coarse flakes of oxidized paint, dark residue trapped by the knurls
 // and a few brighter scuffs where the paint has worn down to steel.
 for(let j=0;j<h;j+=4)for(let i=0;i<w;i+=4){
  const cloud=sin(i*.067+sin(j*.133))+cos(j*.087+i*.043)+sin(j*.027-i*.035)
  const stain=clamp(.48*cloud+.37*rnd()),tone=12*Math.floor(rnd()*3-1)
  for(let u=i;u<i+4;u++)for(let v=j;v<j+4;v++){
   const p=(v*w+u)*4,k=1-stain*.4
   bytes[p]=bytes[p]*k+tone+stain*22
   bytes[p+1]=bytes[p+1]*k+tone+stain*9
   bytes[p+2]=bytes[p+2]*k+tone
  }
 }
 for(let i=0;i<730;i++){
  const x=(rnd()-.5)*tau*radius,y=rnd()*15-6
  line(x,y,x+.018+.28*rnd()**4,y+.15*(rnd()-.5),rnd()<.63?0x161a1b:0x90948c,1+(i%3===0))
 }
 function scar(x,y,dx,dy){
  line(x,y,x+dx,y+dy,0x252321,4)
  line(x,y-.04,x+dx*.83,y+dy*.83-.04,0x969888,2)
  line(x+.05,y+.025,x+dx*.83,y+dy*.83+.025,0x151616,2)
 }
 for(const y of [-4.54,2.57,3.99,7.2])for(let i=0;i<17;i++){
  const x=(rnd()-.5)*tau*radius
  scar(x,y+.08*rnd(),.06+.25*rnd(),.07*(rnd()-.5))
 }
 for(const x of [-.96,.96])for(let i=0;i<17;i++){
  const y=(rnd()-.5)*4.93+mid
  line(x,y,x+.052*(rnd()-.5),y+.28*rnd(),i%3?0x151719:0x999682,2)
 }
 for(let i=0;i<35;i++){
  const x=(rnd()-.5)*tau*radius,y=rnd()*13-5
  scar(x,y,.18+.24*rnd(),.37*(rnd()-.5))
 }
 scar(-1.73,-2.86,.62,.37);scar(-1.52,-2.87,.27,.15)
 scar(.49,4.61,.55,-.28);scar(-1.1,6.23,.75,.25)
 const map=texture(bytes,w,h)
 map.wrapS=T.RepeatWrapping
 return map
}

// Two adjacent lengths of glass. Scrolling this texture advances the meniscus
// while both vertical reflections stay fixed. Opaque to avoid alpha sorting
// against the hand, the rifle and the rest of the first-person pass.
function ampoule(){
 const w=32,h=256,bytes=new Uint8ClampedArray(w*h*4)
 for(let i=0;i<w;i++){
  const x=(i+.5)/w,edge=2*abs(x-.5)
  // Clear fluid refracts the pale backing strip and the dark side rails.
  // Keep the highlight on the outer glass as the rubber piston passes it.
  const clear=[14,49,89,120,102,89,70,46,61,73,84,85,88,84,80,77,
   77,83,105,136,155,169,183,200,118,68,52,59,81,65,32,22][i]
  const rod=edge<.38?(i<13?66:i===13?121:64-2*(i-14)):edge<.5?19:39
  const glare=i===5?173:i===6?126:i===7?42:i===27?97:i===28?37:0
  for(let j=0;j<h;j++){
   const y=j-128-3.2*edge**4,p=4*(j*w+i)
   const level=y+9+1.8*(x-.5)
   const water=level<0,seal=y>4&&y<=7
   const band=y<1?22:y<3?54:y<4?18:y<7?176:y<11?28:y<12?79:rod
   const meniscus=level> -3?level< -1?78:162:0
   const air=level<2?36:level<3?138:48
   const value=water?clear+meniscus:y<0?air:band*(1-.6*edge**2)
   const l=glare+value
   bytes[p]=l-(water?14:0)
   bytes[p+1]=seal?l*.68:l+(water?1:5)
   bytes[p+2]=seal?l*.31:l+(water?7:9)
   bytes[p+3]=255
  }
 }
 const map=texture(bytes,w,h)
 map.repeat.y=.48
 return map
}

function grid(p,uv,idx){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}

let print
function reservoir(pen,k){
 // Sweep both sides around the actual capsule opening. The straight sides
 // of the window share their boundary with its rounded ends.
 const rows=[[-5.81,1.46],[-4.67,1.46],[-4.61,radius]]
 for(const end of [-1,1])for(let i=0;i<=5;i++){
  const a=(i+(end<0?-5:0))*PI/10
  rows.push([mid+end*straight+opening*sin(a),radius,opening*cos(a)])
 }
 rows.push([2.62,radius],[2.69,1.46],[3.84,1.46],[3.92,radius],[7.27,radius],[7.34,1.46],[8.45,1.46])
 const p=[],uv=[],idx=[],N=14
 for(const side of [-1,1])for(const [y,r,x=0] of rows){
  const gap=Math.asin(x/r)
  for(let i=0;i<=N;i++){
   const a=side*(gap+(PI-gap)*(side<0?1-i/N:i/N)),n=p.length/3
   p.push(r*sin(a),y,r*cos(a));uv.push(.5+a/tau,(y+6)/15)
   if(i&&y>rows[0][0])idx.push(n-N-2,n-N-1,n,n-N-2,n,n-1)
  }
 }
 const body=grid(p,uv,idx)
 print??=new T.MeshPhongMaterial({map:engraving(),specular:0x2b2e2c,shininess:29,flatShading:true})
 const housing=new T.Mesh(body,print)
 housing.name='Etched barrel';pen.add(housing)
 // Machined rim, bevel, then the dark gasket below the metal.
 function bezel(outer,R,inner,r,c){
  const p=[],uv=[],idx=[]
  for(const end of [1,-1])for(let i=0;i<=10;i++){
   const a=(i+(end<0?10:0))*PI/10,n=p.length/3
   for(const [w,d] of [[outer,R],[inner,r]]){
    const x=w*cos(a)
    p.push(x,mid+end*straight+w*sin(a),sqrt(d*d-x*x));uv.push(0,0)
   }
   if(n)idx.push(n-2,n,n+1,n-2,n+1,n-1)
  }
  const n=p.length/3
  idx.push(n-2,0,1,n-2,1,n-1)
  k.put(grid(p,uv,idx),0,0,0,c)
 }
 bezel(opening,radius,.785,1.46,lip)
 bezel(.785,1.46,.74,1.46,steel)
 bezel(.74,1.46,.685,1.29,ink)
 bezel(.685,1.29,glass,1.29,ink)
 // Bake contact shadow into the glass vertices so it stays under the
 // gasket when the meniscus moves.
 const face=[],tex=[],tri=[],shade=[]
 const rowsY=[-1,-.96,-.84,.84,.96,1],stride=rowsY.length
 for(let i=0;i<=10;i++){
  const a=(i-5)*PI/10,x=glass*sin(a),y=straight+glass*cos(a)
  for(const end of rowsY){
   const n=face.length/3
   face.push(x,mid+end*y,sqrt(1.29**2-x*x))
   tex.push(.5+.5*sin(a),.5+.5*end*y/(straight+glass))
   const f=abs(end)===1?.12:abs(end)>.9?.63:1
   shade.push(f,f,f)
   if(i&&end>-1)tri.push(n-stride-1,n-1,n,n-stride-1,n,n-stride)
  }
 }
 const map=ampoule(),glassFace=grid(face,tex,tri)
 glassFace.setAttribute('color',new T.Float32BufferAttribute(shade,3))
 const tube=new T.Mesh(glassFace,new T.MeshPhongMaterial({
  map,vertexColors:true,emissiveMap:map,emissive:0x272727,shininess:73,specular:0x272d31
 }))
 tube.name='Dose window';pen.add(tube)
 // The scale is printed on the outside of the sight glass. Leave the
 // centre clear and keep the graduations fixed as the piston travels.
 for(let i=0;i<=10;i++){
  const w=i%2?.165:.322,x=.528-w/2
  k.box(x,1.32-.463*i,sqrt(1.29**2-x*x)+.014,w,.045,.014,0x323332,0,0,[0,Math.asin(x/1.29),0])
 }
 return map
}

// A turned profile with distinct facets at each shoulder. Only the two
// terminal faces and the visible ledges are capped.
function turn(k,rows,segments=24){
 for(let i=1;i<rows.length;i++){
  const [a,r]=rows[i-1],[b,R,c]=rows[i]
  if(a===b)k.put(new T.RingGeometry(min(r,R),max(r,R),segments),0,a,0,c,0,[r>R?-PI/2:PI/2,0,0])
  else k.put(new T.CylinderGeometry(R,r,b-a,segments,1,true),0,(a+b)/2,0,c)
 }
}

// Darken tool marks and polish the raised lips. Keep the shared gunmetal
// material, with the larger nicks baked into the lathe's vertex colours.
function finishMetal(k,part){
 k.finish()
 const {position,normal,color}=part.children.at(-1).geometry.attributes
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  const angle=Math.atan2(x,z),patch=sin(angle*7+y*3)+cos(angle*4-y*9)
  const bevel=abs(normal.getY(i))
  const wear=bevel>.1&&bevel<.99?max(0,patch-.42)*.31:0
  const stain=patch<-.67?.53:patch>.48?1.12:.86
  color.setXYZ(i,color.getX(i)*stain+wear,color.getY(i)*stain+wear*.96,color.getZ(i)*stain+wear*.82)
 }
}

function fastener(k,a,y,d){
 const point=r=>[r*sin(a),y,r*cos(a)]
 k.pin(point(d-.06),point(d+.03),.21,ink)
 k.pin(point(d+.02),point(d+.086),.177,steel,0,10,.154)
 k.pin(point(d+.082),point(d+.098),.09,ink,0,6)
}

// The moving part is built up from its point. The ferrule stays inside
// the bore until the last few millimetres of travel.
function makeNeedle(pen,mats){
 const needle=group(pen,'Needle'),shaft=kit(needle,mats)
 turn(shaft,[[0,0],[.38,.1,0xe8f2ff],[2.77,.1,0xddeafa],
  [2.77,.132,ink],[2.84,.169,lip],[2.94,.169,gun],[2.98,.19,steel],
  [3.06,.19,graphite],[3.09,.19,lip],[3.42,.19,gun]],12)
 shaft.finish()
 // A bright longitudinal facet beside a dark edge keeps the thin shaft
 // legible against both the sleeve and a sunlit background.
 const {position,normal,color}=needle.children[0].geometry.attributes
 for(let i=0;i<position.count;i++)if(position.getY(i)<2.78&&abs(normal.getY(i))<.5){
  const x=normal.getX(i),z=normal.getZ(i)
  const shine=abs(z)<.61?.036:x*z<0?1.92:1
  color.setXYZ(i,shine*.87,shine*.95,shine)
 }
 const point=new T.Object3D()
 point.name='Needle point';needle.add(point)
 return needle
}

function springClip(k){
 k.box(0,5.93,-1.48,.86,.97,.32,graphite,.07)
 k.box(0,6.02,-1.69,.74,.8,.17,gun,.07)
 fastener(k,PI,6.02,1.78)
 // Folded spring steel, bowed away from the barrel and rolled at its toe.
 const path=[[5.72,1.69],[5.39,1.84],[.86,1.77],[.48,1.53],[.26,1.55],[.09,1.73]]
 for(let j=1;j<path.length;j++){
  const [y,z]=path[j-1],[Y,Z]=path[j],a=Math.atan2(Z-z,y-Y)
  const center=(y+Y)/2,d=-(z+Z)/2,h=Math.hypot(z-Z,y-Y)
  k.box(0,center,d,.695,h+.038,.112,gun,0,0,[a,0,0])
  for(const side of [-1,1])k.box(.331*side,center,d-.05,.031,h,.028,steel,0,0,[a,0,0])
 }
 k.box(0,3.17,-1.871,.36,3.89,.045,graphite,.019,0,[.0154,0,0])
}

export function makeInjector(parent,mats){
 const pen=group(parent,'A7  /  Field injector'),k=kit(pen,mats)
 pen.scale.set(.90,.86,.90)
 const dose=reservoir(pen,k)
 springClip(k)
 for(const y of [-4.63,2.65,3.88,7.3]){
  turn(k,[[y-.065,1.43],[y-.04,1.485,steel],[y+.036,1.485,ink],[y+.065,1.43,gun]])
 }
 turn(k,[[8.4,1.46],[8.51,1.37,steel],[8.51,1.26,gun],[8.58,1.26,ink],
  [8.58,1.35,graphite],[8.98,1.35,gun],[9.09,1.21,steel],[9.09,.89,gun],
  [9.16,.89,ink],[9.21,.94,steel],[9.29,.94,gun],[9.29,.49,graphite]])
 turn(k,[[-8.97,1.04],[-8.97,1.08,ink],[-8.9,1.19,gun],[-8.85,1.19,graphite],
  [-8.82,1.22,0xab4218],[-8.59,1.22,0xff6719],[-8.55,1.2,0xff973a],
  [-8.5,1.2,ink],[-8.36,1.24,steel],[-7.48,1.24,gun],[-7.36,1.36,steel],
  [-7.3,1.36,ink],[-7.3,1.42,graphite],[-7.19,1.52,steel],[-7.03,1.52,gun],
  [-6.95,1.47,ink],[-6.14,1.47,gun],[-6.05,1.52,steel],[-5.86,1.52,graphite],
  [-5.78,1.46,steel]])
 for(let i=0;i<16;i++){
  const a=i*tau/16
  k.box(1.254*sin(a),-7.92,1.254*cos(a),.279,.88,.144,steel,0,0,[0,a,0])
 }
 for(let i=0;i<4;i++)fastener(k,i*PI/2,-6.56,1.47)
 for(const side of [-1,1])fastener(k,side*PI/2,5.99,radius)
 finishMetal(k,pen)

 const spring=group(pen,'Spring'),button=kit(spring,mats)
 turn(button,[[9.23,.5],[10.29,.5,steel],[10.29,.63,ink],[10.37,.64,graphite],
  [10.37,.99,gun],[10.47,1.1,steel],[10.79,1.1,gun],[10.89,1.04,steel],
  [10.97,.89,lip],[10.97,.78,graphite],[11,.73,gun],[11,0,graphite]])
 finishMetal(button,spring)
 const thumb=new T.Object3D()
 thumb.name='Thumb button';thumb.position.y=11;spring.add(thumb)
 const sleeve=group(pen,'Pressure sleeve'),guard=kit(sleeve,mats)
 // Recessed guide with an open centre and inward-facing bore.
 const bore=new T.CylinderGeometry(.211,.211,3.62,16,1,true,0,-tau)
 const normals=bore.attributes.normal
 for(let i=0;i<normals.count;i++)normals.setXYZ(i,-normals.getX(i),0,-normals.getZ(i))
 guard.put(bore,0,-9.19,0,ink)
 turn(guard,[[-7.38,0],[-7.38,.211,ink]],16)
 turn(guard,[[-11,.211],[-11,.288,lip],[-11,.43,ink],[-11,.625,steel],[-10.94,.69,gun],
  [-10.72,.69,graphite],[-10.62,.755,steel],[-9.72,.945,gun],[-9.56,1.1,steel],
  [-9.42,1.1,graphite],[-9.36,1.04,ink],[-8.76,1.04,gun]])
 for(let i=0;i<10;i++){
  const a=i*tau/10
  guard.box(.866*sin(a),-10.15,.866*cos(a),.194,.648,.03,ink,0,0,[.208,a,0,'YXZ'])
 }
 finishMetal(guard,sleeve)
 const tip=new T.Object3D()
 tip.name='Contact face';pen.add(tip)
 const needle=makeNeedle(pen,mats),stroke=.95
 function setDose(spent=0,press=0,extension=0){
  const t=clamp(spent)
  dose.offset.y=.083+.437*t
  spring.position.y=-stroke*t
  sleeve.position.y=.5*clamp(press)
  tip.position.y=-11+sleeve.position.y
  needle.visible=extension>0
  needle.position.y=tip.position.y-3.2*clamp(extension)
 }
 setDose()
 return {pen,setDose,tip,thumb,stroke}
}
