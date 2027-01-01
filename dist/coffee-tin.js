// Cold coffee No. 7. Mouth at the origin, +Z toward the drinker.
// The print goes all the way round, with the join on the back of the tin.
import * as T from './lib/three.module.min.js'
import {sheet,print,random} from './provision-print.js'
import {group} from './weapon.js'
import {s,pulse} from './hand-motion.js'
const {sin,cos,PI,abs,max,min,round,floor,hypot}=Math
const tau=2*PI

function artwork(){
 const a=sheet(384,256),{put,line,rect,stain}=a,r=random(701)
 const ink=0x151b1c,night=0x2a3739,brick=0x953e24,orange=0xd37837
 const cream=0xd7c292,worn=0xa88d60,black=0x111619
 // Dull electroplate at both ends. Each shoulder catches a narrow highlight.
 for(let y=0;y<256;y++){
  const iron=y<25||y>232
  const v=iron?(.69+.14*sin(y*1.2)+.21*r()):1
  for(let x=0;x<384;x++)put(x,y,iron?0x97937e:night,v)
 }
 for(const y of [10,17,22,235,241,248]){
  rect(0,y,384,2,0x383730);rect(0,y-1,384,1,0xc2b799)
 }
 rect(0,25,384,208,ink)
 rect(0,29,384,199,brick)
 rect(0,33,384,190,cream)
 rect(0,35,384,187,ink)
 rect(0,39,384,179,night)
 for(let j=0;j<20;j++)rect(0,41+9*j,384,1,0x303e3e)
 // Broad front panel. A two-pass impression with a slight register error.
 for(const x of [101,281])rect(x,38,2,181,worn)
 rect(108,38,168,29,ink)
 for(const x of [113,236]){
  rect(x,50,35,3,brick);rect(x,55,35,1,worn)
 }
 print(a,'NR. 7',192,44,2,2,cream,1)
 rect(107,65,170,46,brick)
 rect(111,68,162,2,orange);rect(111,106,162,1,worn)
 print(a,'KAFFEE',193,75,4,4,black,2)
 print(a,'KAFFEE',192,73,4,4,cream,1)
 // Carve the horizon in three planes. Leave a broken rim of exposed ink
 // behind the head and cut the primaries out of the wing in short strokes.
 rect(108,111,168,83,night)
 for(let y=111;y<194;y++)for(let x=108;x<276;x++){
  const d=hypot(x-210,y-149)
  if(d<37)put(x,y,d>35?cream:y<124?0xe59953:y<155?orange:0xb14c2a)
  else if(y%4===1)put(x,y,0x475451)
 }
 for(let i=0;i<21;i++){
  const x=113+floor(81*r()),y=116+floor(37*r())
  line(x,y,x+floor(r()*38),y,y%2?0x475451:0x5f6255)
 }
 for(let x=108;x<276;x++){
  const h=round(148+sin(.13*x)*5+sin(.056*x)*8+abs(192-x)*-.04+r()*2)
  for(let y=h;y<194;y++)put(x,y,y<h+2?worn:y>h+11?0x293235:0x495150)
 }
 function pine(x,y,h){
  for(let j=0;j<h;j++){
   const w=round((.32+.68*((j%7)/7))*j*.23)
   line(x-w,y+j,x+w,y+j,ink)
  }
 }
 for(let i=0;i<52;i++){
  const x=114+floor(155*r()),h=round(11+r()*23+abs(x-192)*.19)
  pine(x,194-h,h)
 }
 function cut(c,...p){
  for(let y=111;y<194;y++){
   const hits=[]
   for(let i=0;i<p.length;i+=2){
    const j=(i+2)%p.length
    if((p[i+1]>y)!==(p[j+1]>y))hits.push(round(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])))
   }
   hits.sort((a,b)=>a-b)
   for(let j=1;j<hits.length;j+=2)line(hits[j-1],y,hits[j],y,c)
  }
 }
 cut(black,128,193,154,173,165,154,178,144,188,139,195,128,201,123,211,122,219,126,222,130,236,134,241,140,226,138,217,141,212,149,215,162,211,157,214,169,209,165,205,178,197,186,190,188,186,193)
 cut(0x303738,137,193,165,159,183,147,193,146,187,163,173,178,177,170,158,188,165,175)
 cut(0x465151,189,141,199,128,209,125,215,127,204,128,197,136,199,133)
 cut(0x707064,220,131,235,135,239,138,229,135,219,134)
 line(219,137,232,137,0x4a4a40);line(199,125,211,123,cream)
 line(212,123,218,126,worn);line(218,129,210,132,worn)
 rect(211,132,3,2,orange);put(212,132,0xffedb8)
 for(let j=0;j<8;j++)line(169+j*3,155-j,138+j*5,189-j*2,j%2?ink:0x636351)
 for(let j=0;j<6;j++)line(196+2*j,145+2*j,194+2*j,153+2*j,j%2?night:0x45433a)
 rect(107,194,170,25,black);rect(108,194,168,2,brick)
 print(a,'SCHWARZ',192,200,2,2,cream,1)
 print(a,'250 ML',253,203,1,1,worn)
 print(a,'KALT',132,203,1,1,worn)
 // Side seam, batch stamp, nutrition lines, registration marks.
 for(const x of [51,333]){
  print(a,'KAFFEE',x,50,2,2,cream,1)
  rect(x-38,71,76,2,orange)
  print(a,'SCHWARZ',x,81,1,1,cream)
  for(let j=0;j<13;j++){
   for(let i=0;i<63;i++)if(r()<.78)rect(x-35+i,97+j*4,1,2,j%4?worn:cream)
   if(j%4===0)rect(x-36,95+j*4,72,1,worn)
  }
  print(a,'250 ML',x,155,1,2,cream)
  rect(x-35,174,70,28,cream)
  for(let i=0;i<62;i+=1+floor(r()*3))rect(x-31+i,176,r()<.34?2:1,23,ink)
  print(a,'LOS 07-24',x,207,1,1,worn)
 }
 rect(0,24,4,208,ink);rect(4,24,1,208,worn)
 // Tiny bare chips occur most often on the standing seam and rolled edges.
 for(let j=0;j<1050;j++){
  const x=floor(r()*384),y=floor(256*r()),edge=y<42||y>215
  const len=1+floor((edge?13:6)*r()**4)
  for(let i=0;i<len;i++){
   const v=y+round(.29*i*sin(j))
   if(edge||r()<.29)put(x+i,v,r()<.56?0x999280:0x4d4736)
   else if(x+i<384&&v<256)stain(x+i,v,.5)
   if(edge)put(x+i,v-1,0x35352e)
  }
 }
 for(let j=0;j<38;j++){
  const x=round(378*r()),y=round(235*r())
  for(let i=0;i<23;i++)if(r()<.72)stain(x+round(i*.13),y+i,.56)
 }
 for(let y=0;y<256;y++)for(let x=0;x<384;x++){
  const f=.89+.21*r()+.045*sin(1.4*x)+.035*sin(x*.32+y*.13)
  stain(x,y,f*(r()<.046?.62:1))
 }
 const map=a.texture();map.anisotropy=4
 return map
}

function shell(){
 const rings=[
  [-11.85,2.15,254],[-12,2.46,252],[-11.96,2.68,248],[-11.82,2.75,246],
  [-11.66,2.72,243],[-11.35,2.99,238],[-11.22,3.01,235],[-11.1,2.98,232],
  [-11,3.025,230],[-10.8,3.03,226],[-9.6,3.03,202],[-7.8,3.03,166],
  [-5.7,3.03,125],[-4.1,3.03,89],[-2.2,3.03,51],[-1.24,3.03,32],
  [-1.18,3,29],[-1.11,3.03,25],[-.98,3.02,23],[-.87,2.94,21],
  [-.55,2.66,17],[-.4,2.59,13],[-.18,2.59,11],[-.17,2.72,8],
  [.07,2.72,6],[.125,2.65,4],[.085,2.55,2],[-.2,2.52,1],[-.24,2.39,0]
 ]
 const xyz=[],tex=[],idx=[],shades=[],n=24
 for(const [i,[y,r,v]] of rings.entries()){
  for(let j=0;j<=n;j++){
   const angle=(j/n-.5)*tau
   const dent=.126*(j===16||j===7?.98:0)*(i===13?1:i===14?.64:0)
   const radius=r-dent
   xyz.push(radius*sin(angle),y,radius*cos(angle))
   tex.push(j/n,(v+.5)/256)
   const shade=(i===24||i===25?1.37:i===22||i===27?.52:1)*(1-2.91*dent)
   shades.push(shade,shade,shade)
   const k=i*(n+1)+j
   if(j<n&&i)idx.push(k-n-1,k-n,k,k-n,k+1,k)
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,values,count] of [['position',xyz,3],['uv',tex,2],['color',shades,3]])
  g.setAttribute(name,new T.Float32BufferAttribute(values,count))
 g.setIndex(idx);g.computeVertexNormals()
 const o=new T.Mesh(g,new T.MeshPhongMaterial({map:artwork(),specular:0x25211d,shininess:20,vertexColors:true,flatShading:true}))
 o.name='No. 7 • lithographed steel'
 return o
}

// Map a stamped metal sheet onto both ends. The shadows on the score
// follow the cut in the lid, even with the tongue folded away.
function plate(bottom){
 const a=sheet(128,128),r=random(bottom?8:7)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const d=hypot(x-64,y-64)
  const v=.88+.06*cos(d*1.4)+.028*sin(.4*d)+.13*r()
  a.put(x,y,bottom?0x877d69:0xada896,v*(d>59?.55:d>57?1.33:d>54?.82:1))
  if(!bottom){
   const e=hypot((x-64)/27,(y-97)/21.5)
   if(e<1.13)a.put(x,y,e>1.055?0xc1b99e:0x463b2f)
  }
 }
 for(let j=0;j<119;j++){
  const x=floor(128*r()),y=floor(128*r())
  a.line(x,y,x+round(8*r()),y-2,j%3?0x655c4f:0xc5bfa8)
 }
 if(bottom){
  print(a,'L 07',64,46,2,2,0x272524)
  print(a,'24 09',64,68,2,2,0x2b2826)
 }
 return a.texture()
}
function ends(can){
 const iron=(color,map=null)=>new T.MeshPhongMaterial({color,map,specular:0x38342b,shininess:26,flatShading:true})
 const dark=iron(0x13100e),light=iron(0xbdb5a1)
 function part(parent,name,g,m,x,y,z){
  const o=new T.Mesh(g,m)
  o.position.set(x,y,z);o.name=name;parent.add(o)
  return o
 }
 function oval(shape,x,y,w,h,n=20){
  for(let i=0;i<n;i++){
   const t=tau*i/n
   shape[i?'lineTo':'moveTo'](x+w*sin(t),y+h*cos(t))
  }
  shape.closePath()
  return shape
 }
 function stamp(shape,r,bottom=false){
  const g=new T.ShapeGeometry(shape),{uv,position:p}=g.attributes
  for(let i=0;i<p.count;i++)uv.setXY(i,.5+.5*p.getX(i)/r,.5-.5*p.getY(i)/r)
  return g.rotateX(bottom?PI/2:-PI/2)
 }
 const lid=oval(new T.Shape(),0,0,2.48,2.48,24)
 lid.holes.push(oval(new T.Path(),0,-1.27,1.02,.82))
 part(can,'Scored lid',stamp(lid,2.48),iron(0xffffff,plate(false)),0,-.232,0)
 part(can,'Lot stamp',stamp(oval(new T.Shape(),0,0,2.19,2.19,24),2.19,true),iron(0xffffff,plate(true)),0,-11.851,0)
 dark.side=T.DoubleSide
 part(can,'Lining',new T.CylinderGeometry(2.39,2.72,2,24,1,true),dark,0,-1.231,0)
 part(can,'Black coffee',new T.CylinderGeometry(2.72,2.72,.06,24),iron(0x110905),0,-2.24,0)
 const flap=group(can,'Scored tongue')
 flap.position.set(0,-.247,.45)
 const tabMetal=iron(0x817867)
 tabMetal.side=T.DoubleSide
 part(flap,'Seal',stamp(oval(new T.Shape(),0,-.82,.987,.79),1.05),tabMetal,0,0,0)
 const tab=group(can,'Ring pull')
 tab.position.set(0,-.077,.41)
 const lever=new T.Shape()
 lever.moveTo(-.41,-.65)
 for(const v of [[-.47,-.32],[-.71,.42],[-.78,1.45],[-.67,1.8],[-.39,2.02],[.39,2.02],[.67,1.8],[.78,1.45],[.71,.42],[.47,-.32],[.41,-.65]])lever.lineTo(...v)
 lever.closePath()
 lever.holes.push(oval(new T.Path(),0,1.22,.52,.49,12))
 lever.holes.push(oval(new T.Path(),0,.06,.32,.44,12))
 const g=new T.ExtrudeGeometry(lever,{depth:.05,bevelSize:.038,bevelThickness:.034,bevelSegments:1}).rotateX(-PI/2)
 part(tab,'Folded pull',g,iron(0x965332),0,0,0)
 const edge=new T.TorusGeometry(.557,.05,5,12).rotateX(-PI/2)
 part(tab,'Rolled edge',edge,iron(0xecba78),0,.089,-1.22).scale.z=.95
 const heel=new T.TorusGeometry(.615,.038,4,12,PI).rotateX(-PI/2)
 part(tab,'Heel',heel,iron(0x643426),0,.083,-1.25)
 for(const o of tab.children)o.position.z-=.41
 part(can,'Anchor',new T.BoxGeometry(.39,.106,1.19),iron(0x75442a),0,-.136,-.14)
 part(can,'Stud',new T.CylinderGeometry(.21,.27,.28,12),light,0,-.101,0)
 part(can,'Dimple',new T.CylinderGeometry(.11,.13,.035,10),dark,0,.047,0)
}
let model
export function makeCoffee(parent){
 if(!model){
  model=new T.Group();model.name='Provision • coffee'
  model.add(shell());ends(model)
 }
 const can=model.clone()
 parent.add(can)
 const tab=can.getObjectByName('Ring pull'),flap=can.getObjectByName('Scored tongue')
 function actuate(p){
  const pull=pulse(.169,.25,.256,.331,p)
  tab.rotation.x=.054+.963*pull+.05*s(.26,.33,p)
  flap.rotation.x=.27*s(.175,.216,p)+1.31*s(.216,.24,p)
  return pull
 }
 actuate(0)
 return {can,tab,flap,actuate}
}
