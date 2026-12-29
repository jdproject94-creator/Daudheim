// Two field rations. Centimetres, with the mouth of the packet at Y=0.
// All foil, ink and food surfaces are generated once, in their own UVs.
import * as T from './lib/three.module.min.js'
import {sheet,random,print as label} from './provision-print.js'
import {group} from './weapon.js'

const {sin,cos,PI,hypot,abs,floor,round,max,min}=Math
const sat=x=>min(1,max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>{const t=sat(x);return t*t*(3-2*t)}
function paint(w,h,seed){
 const page=sheet(w,h),{data,put:pixel,rect,line}=page,rnd=random(seed)
 const print=(text,x,y,s,t,c,bold)=>label(page,text,x,y,s,t,c,bold,true)
 function ellipse(x,y,r,q,c){
  for(let v=-q;v<=q;v++)for(let u=-r;u<=r;u++)if((u/r)**2+(v/q)**2<=1)pixel(x+u,y+v,c)
 }
 function shape(c,...a){
  const hits=[]
  for(let y=0;y<h;y++){
   hits.length=0
   for(let i=0;i<a.length;i+=2){
    const j=(i+2)%a.length
    if((a[i+1]>y)!==(a[j+1]>y))hits.push(round(mix(a[i],a[j],(y-a[i+1])/(a[j+1]-a[i+1]))))
   }
   hits.sort((a,b)=>a-b)
   for(let k=1;k<hits.length;k+=2)line(hits[k-1],y,hits[k],y,c)
  }
 }
 function material(specular,shininess){
  const map=page.texture()
  map.anisotropy=4
  return new T.MeshPhongMaterial({map,vertexColors:true,flatShading:true,specular,shininess})
 }
 return {data,rnd,rect,line,print,ellipse,shape,material}
}

function printFoil(roast){
 const {data,rnd,rect,line,print,ellipse,shape,material}=paint(448,272,roast?3214:412)
 const paper=roast?0xb59462:0x939255,ink=roast?0x491f18:0x232d23
 const dark=roast?0x271918:0x161f1b,cream=0xe4d3a5,red=roast?0xab4327:0xd77c31
 const name=roast?'KEILER':'RATION',lot=roast?'B17':'M24'
 const sub=roast?'RAUCHFLEISCH':'ROGGENKEKS',weight=roast?'160 G':'80 G'
 rect(0,0,384,272,paper)
 for(const x of [0,192]){
  // Opposed rollers press a crosshatched weld into both ends.
  for(const y of [1,250]){
   rect(x,y,192,19,ink)
   for(let i=0;i<192;i++)for(let j=0;j<19;j++)
    if((i+j)%4===0||(i-j)%4===0)rect(x+i,j+y,1,1,paper)
   for(let j=0;j<2;j++)rect(x,y+5+j*8,192,1,cream)
  }
  rect(x,21,192,4,red)
  rect(x+6,28,180,2,ink)
  for(const u of [x+4,x+181])for(let j=0;j<7;j++)rect(u+j,28,1,222,[ink,paper,dark,cream,paper,ink,paper][j])
  // The opening notch and the direction of pull are printed on the strip.
  for(let i=0;i<3;i++){
   const u=x+149+11*i
   line(u,5,u+5,11,red,3);line(u+5,11,u,17,red,3)
  }
 }
 rect(14,36,164,43,ink)
 rect(14,81,164,3,dark)
 print(name,96,40,4,5,cream,2)
 print(sub,96,90,2,2,ink)
 rect(19,110,154,90,cream)
 // A two-colour woodcut. Broken ridgelines and spruces use the same
 // printing plates on the provision sack and the smokehouse packet.
 ellipse(roast?119:100,143,28,28,red)
 for(let j=0;j<6;j++)rect(23+9*j,120+j*6,63-j*5,1,paper)
 shape(paper,19,187,19,154,49,126,67,142,84,135,129,161,150,147,173,153,173,195)
 shape(ink,19,194,19,172,43,156,63,166,100,176,126,156,146,162,173,148,173,200,19,200)
 function fir(x,y,h,c){
  for(let j=0;j<4;j++){
   const v=y-h+round(h*j*.18),r=round(h*(.07+j*.034))
   shape(c,x,v,x-r,v+round(h*.38),x,v+round(h*.31),x+r,v+round(h*.38))
  }
  rect(x-1,y-h,2,h,c)
 }
 for(const [x,h] of [[26,37],[38,61],[53,46],[61,28],[148,44],[164,57]])fir(x,181,h,ink)
 if(roast){
  // Bristling shoulder, cloven feet, swept ear and the pale arc of a tusk.
  shape(dark,42,151,53,142,70,136,88,135,98,131,96,135,108,131,113,137,121,131,
   120,142,130,151,143,157,141,165,121,166,106,171,98,182,101,187,90,186,87,173,
   70,171,61,178,60,186,51,186,54,172,46,165)
  line(43,152,38,145,dark,2);line(38,145,41,141,dark,2)
  line(54,148,78,140,paper);line(79,140,95,139,paper)
  for(let i=0;i<8;i++)line(61+4*i,147,57+4*i,154+(i%3)*2,paper)
  line(109,141,115,145,paper,2);line(121,151,124,151,cream,2)
  shape(cream,122,162,130,161,137,154,134,163,129,166,118,166)
  for(let j=0;j<3;j++)line(69+j*30,190,83+j*30,190,paper)
 }else{
  shape(dark,40,190,79,148,89,155,109,132,149,183,158,200,28,200)
  shape(cream,60,172,79,148,89,155,109,132,129,158,110,145,111,156,103,149,85,167,76,159)
  for(let i=0;i<4;i++)line(83+6*i,180,99+6*i,162,paper)
  for(const side of [-1,1]){
   line(96,198,96+side*39,165,cream,2)
   for(let i=0;i<6;i++){
    const x=96+side*(12+i*5),y=186-4*i
    line(x,y,x+side*2,y-7,cream,2);line(x+side*3,y+4,x+side*10,y+3,cream,2)
   }
  }
 }
 rect(19,197,154,4,dark)
 rect(18,209,55,27,ink)
 print(lot,45,215,2,2,cream)
 print(weight,136,214,2,2,ink)
 for(const x of [22,31,40])rect(x,241,5,3,red)
 // Back seam, lot and a striped optical code.
 print(name,288,49,3,3,ink)
 for(let i=0;i<5;i++)rect(224,87+6*i,111-floor(35*rnd()),2,ink)
 print(lot+' - '+weight,288,144,2,2,ink)
 for(let i=221;i<353;i+=3)rect(i,175,1+floor(2*rnd()),36,dark)
 for(let i=0;i<4;i++)rect(280+i*4,31,2,215,i%2?paper:ink)
 // Brushed foil lining and the chocolate tucked against the left gusset.
 rect(384,0,32,272,0x83786b)
 rect(416,0,32,272,0x552c1c)
 for(let j=0;j<272;j+=17){
  rect(419,j,27,15,0x2b1410)
  rect(420,j+1,25,13,0x92553b)
  rect(421,j+2,23,11,0x5e2f20)
 }
 for(let i=0;i<166;i++){
  const x=floor(383*rnd()),y=floor(264*rnd()),span=floor(3+43*rnd()**3)
  const slope=(rnd()-.5)*(i%2?1:4)
  for(let k=0;k<span;k++){
   const xx=x+round(k*slope),yy=y+k
   if(xx<1||xx>382||yy>265)continue
   const p=4*(yy*448+xx),q=(1-k/span)*(i%3?25:63)
   for(let c=0;c<3;c++){data[p+c]-=q;data[p+c+4]+=q*.67}
  }
 }
 for(let i=0;i<2840;i++){
  const x=floor(384*rnd()),y=floor(271*rnd())
  if(x<181&&y>35&&y<108&&i%5)continue
  line(x,y,x+floor(1+13*rnd()**6),y+floor(5*rnd()-2),rnd()<.6?paper:ink)
 }
 for(let j=0;j<272;j++)for(let i=0;i<448;i++){
  const p=4*(j*448+i),a=i>>2,b=j>>2
  const patina=sin(.32*a+.21*b)+cos(.23*a-.56*b)+sin(.91*a+.48*b)
  const n=15*patina+32*(rnd()-.5)
  for(let c=0;c<3;c++)data[p+c]+=n
 }
 return material(0x292927,23)
}

// Bake disconnected sheets into one draw per animated piece.
function batch(parent,name,mat){
 const p=[],uv=[],c=[],idx=[]
 function sheet(cols,rows,vertex,reverse=false){
  const start=p.length/3
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const k=p.length/3
   const [x,y,z,u,v,f=1]=vertex(i/cols,j/rows,i,j)
   p.push(x,y,z);uv.push(u,v);c.push(f,f,f)
   if(i&&j){
    const a=k-cols-2,b=k-cols-1
    if(reverse)idx.push(a,k,b,a,k-1,k)
    else idx.push(a,b,k,a,k,k-1)
   }
  }
  return start
 }
 function build(){
  const geo=new T.BufferGeometry()
  for(const [key,arr,n] of [['position',p,3],['uv',uv,2],['color',c,3]])
   geo.setAttribute(key,new T.Float32BufferAttribute(arr,n))
  geo.setIndex(idx)
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false;mesh.name=name;parent.add(mesh)
  return geo.attributes.position
 }
 return {sheet,build}
}

let dryFoil,smokedFoil
export function makePacket(parent,mats,id){
 const roast=id==='roast'
 const mat=roast?(smokedFoil??=printFoil(true)):(dryFoil??=printFoil(false))
 const seal=group(parent,'Torn foil seam')
 const body=batch(parent,'Gusseted packet',mat),strip=batch(seal,'Crimped tear band',mat)
 const rows=[0,-.44,-1.15,-2.24,-3.69,-5.96,-8.14,-10.9,-12.21,-13.55,-14.17,-15]
 const depth=[.048,1.53,1.89,2.06,2.13,2.16,2.08,2.11,1.92,1.41,.17,.04]
 const cols=32,lip=[],fold=[]
 const edge=i=>i===1?0:.125*sin(i*43)+.059*cos(i*3.7)
 const cross=i=>i===1?-5.65:i===cols-1?5.65:11.6*(i/cols-.5)
 for(const face of [1,-1]){
  for(const inner of [false,true]){
   body.sheet(cols,rows.length-1,(u,v,i,j)=>{
    const x=cross(i),side=abs(x),w=sat((5.51-side)/1.61)
    const y=rows[j]+(j===0?edge(i):j===rows.length-1?.034*sin(i*1.57):.10*sin(2*i+j*5))
    const tuck=sin(j*6.74+i*25)*.058+sin(.89*i+2.26*j)*.057
    const flat=i===0||i===cols||j===rows.length-1
    const z=flat?0:face*(w*depth[j]+.048*(1-w))+tuck*w*(j===0?0:1)
    const X=x+sin(1.17*i+6.1*j)*min(.12,j*.05)-Math.sign(x)*.18*sin(v*PI)*(1-w)
    const f=inner?.75-.68*sat(j/4):(.74+.33*w)*(j===0||j===9?.73:1)
    if(j<4)lip.push([face,w*(1-j*.25),X,y,z])
    return [X,y,z,inner?(387+26*u)/448:((face>0?96:288)+face*x*16)/448,
     (25.6-16*y)/272,f]
   },(face>0)!==inner)
  }
  strip.sheet(cols,4,(u,v,i,j)=>{
   const x=cross(i),y=1.398*v+(j===0?edge(i):j===4?.044*cos(i*PI):0)
   const z=(i===0||i===cols||j===4)?0:face*(.048+.033*sin(PI*v))
   fold.push([x,y,z,u])
   return [x,y,z,((face>0?96:288)+face*x*16)/448,(25.6-16*y)/272,j===0?.78:1]
  },face<0)
 }
 if(!roast){
  // A scored corner of the chocolate square shows beside the cracker.
  body.sheet(8,2,(u,v)=>[-3.66+.86*sin(u*2*PI),-3.66+3.13*v,.33*cos(u*2*PI),
   (432+14*sin(u*2*PI))/448,(3+42*v)/272,.56+.36*v])
  body.sheet(8,1,(u,v)=>[-3.66+.86*v*sin(u*2*PI),-.53,.33*v*cos(u*2*PI),
   (432+14*v*sin(u*2*PI))/448,(21+7*v*cos(u*2*PI))/272,.81],true)
 }
 const shell=body.build(),band=strip.build()
 shell.setUsage(T.DynamicDrawUsage);band.setUsage(T.DynamicDrawUsage)
 const local=new T.Vector3(),q=new T.Quaternion()
 let previous
 function open(t){
  t=sat(t)
  // Neither a sealed pouch nor a fully released strip needs a mesh
  // upload every frame. During peeling the band's transform matters.
  if(t===previous&&(t===0||t===1))return
  previous=t
  const per=(cols+1)*rows.length
  for(let i=0;i<lip.length;i++){
   const [face,weight,x,y,z]=lip[i],j=i%((cols+1)*4),col=j%(cols+1)
   const peel=smooth(1.9*t-.91*(1-col/cols))
   const d=peel*weight
   const offset=j<cols+1?1.94:j<(cols+1)*2?.54:.16
   shell.setXYZ(floor(i/((cols+1)*4))*per+j,x-d*x*.031,y-d*(.17+.081*cos(col)),z+face*d*offset)
  }
  shell.needsUpdate=true
  q.copy(seal.quaternion).invert()
  for(let i=0;i<fold.length;i++){
   const [x,y,z,u]=fold[i]
   // Leave the left edge on the weld, and keep the far tab pinched
   // between the fingers as the tear propagates towards the hinge.
   const peel=max(smooth((x-2.33)/1.97),smooth(2*t-1+u))
   local.set(x,y,z).sub(seal.position).applyQuaternion(q)
   const arc=sin(PI*sat((4.65-x)/10.3))*t
   band.setXYZ(i,mix(local.x,x,peel),mix(local.y,y-arc*.48,peel),mix(local.z,z+arc*.72,peel))
  }
  band.needsUpdate=true
 }
 open(0)
 return {seal,open}
}

// Shared food atlas: docked rye, marbled smoked meat, griddle-baked wrap
// and the exposed pale crumb. Dark marks in the bread are recessed on one
// edge and chipped on the other, so they read at a hand's length.
let foodSkin
function provisions(){
 const {data,rnd,line,ellipse,material}=paint(384,192,894)
 for(let j=0;j<192;j++)for(let i=0;i<384;i++){
  const p=4*(384*j+i),grain=(rnd()-.5)*36
  const cloud=sin(.22*i+.86*sin(j*.18))+cos(.24*j-.19*i)+cos(.08*i+.11*j)
  const stain=12*cloud+grain
  if(i<96){
   const crust=min(i,95-i,j,191-j)
   const q=stain-(crust<4?55:crust<7?22:0)
   data[p]=196+q;data[p+1]=135+q;data[p+2]=64+q*.76
  }else if(i<192){
   const vein=sin(.33*i+.91*cos(j*.13)+.42*sin(.77*i+j*.45))
   const fat=vein>.95&&cloud>-.48?74:vein>.74?18:0
   data[p]=145+stain+fat;data[p+1]=62+stain+fat*1.54;data[p+2]=44+stain+fat*1.35
  }else{
   const q=stain+(i>353?14:0)
   data[p]=191+q;data[p+1]=141+q;data[p+2]=88+q*.77
  }
  data[p+3]=255
 }
 for(let i=0;i<108;i++){
  const x=195+floor(rnd()*152),y=floor(rnd()*192)
  const r=1+floor(7*rnd()**2)
  ellipse(x,y,r,r+2,0x9c6236)
  if(r>2)ellipse(x+1,y-1,r-2,r,0x704024)
 }
 for(let i=0;i<3370;i++){
  const x=floor(384*rnd()),y=floor(192*rnd())
  const meat=x>=96&&x<192,a=rnd()
  const c=meat?(a<.56?0x63291f:a<.82?0xb36049:0xe6b083):
   (a<.34?0xe6bd82:a<.76?0x945934:0x5a331d)
  line(x,y,x+floor(2*rnd()),y+floor(4*rnd()**3),c)
 }
 for(let i=0;i<5;i++)for(let j=0;j<10;j++){
  const x=12+18*i,y=14+18*j
  ellipse(x,y+1,4,4,0xe1a65d)
  ellipse(x,y-1,4,3,0x945027)
  ellipse(x,y,3,3,0x472412)
  ellipse(x+6,y+7,1,2,0xe3b679)
 }
 return material(0x191613,13)
}

// All layers terminate on the same scalloped bite, with different amounts
// of crumbling at the exposed edges. Evaluate both halves at the same UVs.
function foodLayer(mesh,upper,kind,layer){
 const wrap=kind==='wrap',rye=kind==='cracker',meat=kind==='boar',bread=rye||wrap
 const cols=wrap?32:16
 const u0=rye?3:wrap?195:99,span=wrap?151:89
 function point(u,t,v,edge=0){
  const q=u*2-1,w=v*2-1
  const chip=.081*sin(69*u+layer)+.054*sin(36*u)
  const across=wrap?sin(6.94*u-.47):q
  const split=3.17+.72*across**2+.13*sin(43*u)+.077*sin(73*u)+.052*w
  let top=7.36+chip-.18*q*q
  if(rye)top-=layer>0?.18+1.06*smooth((q+.47)*.77):.06
  if(meat)top=7.19+.22*sin(7*u+layer)+.111*cos(29*u+2*layer)+.086*layer
  if(wrap)top=6.41-.9*cos(6.7*u-.65)+.15*sin(13*u)+chip
  const bottom=-1.54+.09*sin(31*u)+.05*sin(16*u)+.14*q*q
  const y=upper?mix(split,top,t):mix(bottom,split,t)
  let x,z,shade=1
  if(wrap){
   // Pull one edge of the flatbread up across the front of the other.
   const angle=-.72+u*6.94+.071*y+.044*sin(y*1.86)
   const r=.899+.083*w+.043*sin(4*angle+.51*y)+.11*smooth((u-.89)*10)
   x=2.065*r*sin(angle);z=1.155*r*cos(angle)
   shade=(v?.99:.71)*(u<.1?.68:1)
  }else if(meat){
   const width=layer===0?1.735:1.42
   x=q*(width+.064*cos(y*4+layer))+.11*sin(1.34*y+layer)
   z=layer*.476+.114*sin(u*8+.41*y+layer)+w*(.157+.047*sin(21*u+y))
   shade=layer===1?1.17:layer===0?.83:.74
   if(y>top-.16)shade*=.64
  }else{
   const corner=rye?.23*sat(1-min(y-bottom,top-y)*1.7):0
   x=q*((rye?2.117:2.068)+.034*sin(8*y+layer)+.024*cos(15*y)-corner)
   const bend=.023*sin(y*1.76+4*u)+.015*cos(21*u+.72*y)
   z=bend+(rye?layer*.483+w*.17:w*.32)
   shade=rye?1:.91
   if(rye&&v*2===1-layer)shade=.71
  }
  let U=u0+span*u,V=6+19*(y+1.69)
  if(edge){
   if(bread){U=357+22*v;V=12+u*144+8*t}
   else {U-=7*q*v;V+=6*v}
   shade*=edge===2?1.14:.73
  }
  return [x,y,z,U/384,V/192,shade]
 }
 // Along the wrap the same winding moves through the hidden seam on the back.
 for(const v of [0,1])mesh.sheet(cols,5,(u,t)=>point(u,t,v),!v)
 for(const u of [0,1])mesh.sheet(1,5,(v,t)=>point(u,t,v,1),!!u)
 mesh.sheet(cols,1,(u,v)=>point(u,1,1-v,upper?1:2))
 if(!upper)mesh.sheet(cols,1,(u,v)=>point(u,0,1-v,1),true)
}

export function makeBite(parent,mats,id){
 const roast=id==='roast'
 const root=group(parent,roast?'Smoked boar in rye':'Rye cracker'),end=group(root,'Bite')
 foodSkin??=provisions()
 for(const upper of [false,true]){
  const piece=batch(upper?end:root,upper?'First bite':'Last bite',foodSkin)
  if(roast){
   for(const layer of [-1,0,1])foodLayer(piece,upper,'boar',layer)
   foodLayer(piece,upper,'wrap',0)
  }else{
   foodLayer(piece,upper,'pressed',0)
   for(const layer of [-1,1])foodLayer(piece,upper,'cracker',layer)
  }
  piece.build()
 }
 return {root,end}
}
