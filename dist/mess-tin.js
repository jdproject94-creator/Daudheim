// Open field rations. Local centimetres, mouth of the tin at the origin.
// The four rigid parts each use a single batch. No canvas or image loads.
import * as T from './lib/three.module.min.js'
import {sheet,random,print} from './provision-print.js'
import {group} from './weapon.js'

const {abs,min,max,PI,hypot,sin,cos,round,floor}=Math,tau=2*PI
// Tufts of hair, cut highlights, folded ear and tusk in a two-colour woodcut.
function boar(s,ink,paper){
 const {put,line}=s
 // Each line is one horizontal cut through the silhouette, from rump to snout.
 const cuts=[[1,9],[-8,14],[-14,18],[-19,20],[-25,21],[-28,23],[-31,23],
  [-33,22],[-33,20],[-34,23],[-35,26],[-35,29],[-35,31],[-35,33],[-34,36],
  [-34,39],[-33,43],[-32,42],[-31,42],[-30,40],[-29,37],[-29,35],[-28,31],
  [-26,29],[-23,26],[-19,23],[-16,20]]
 cuts.forEach(([a,b],i)=>line(a+256,39+i,b+256,39+i,ink))
 for(let j=0;j<13;j++){
  const x=238+3*j,y=40+floor(abs(x-259)*.27)
  line(x,y,x-5,y-4+j%3,ink)
  line(x,y+1,x-4,y-2,ink)
  line(x,y+4,x-4,y+2,paper)
 }
 for(const side of [0,1]){
  for(let i=0;i<7;i++){
   line(227+i,58,221+i+side*11,69,ink)
   line(265+i,59,272+i-side*11,69,ink)
  }
 }
 for(let j=0;j<10;j++)line(268+j,48,264+j,39+floor(j*.52),ink)
 for(let j=0;j<7;j++)line(225,51+j,214,46+j,ink)
 for(let j=0;j<5;j++)line(214,46+j,217,42+j,ink)
 for(let j=0;j<12;j++){
  const x=226+j*4,y=47+round(abs(j-5)*.92)+j%3
  line(x,y,x+3,y-2,paper)
  line(x,y+5,x+1,y+3,paper)
 }
 line(269,43,275,48,paper);line(270,43,274,46,paper)
 line(277,50,283,48,paper);line(280,51,283,51,0xee7c42)
 line(287,57,294,56,paper);line(287,56,285,52,paper);line(288,56,286,54,paper)
 line(287,58,283,54,paper);line(275,55,278,57,paper)
 put(295,56,paper)
}
function ears(s,ink,paper){
 for(const side of [-1,0,1]){
  const tilt=x=>round(256+side*(69-x)*.74)
  for(let j=-1;j<=1;j++)s.line(256+j,69,tilt(33)+j,33,ink)
  for(let i=0;i<5;i++)for(const sign of [-1,1]){
   const y=58-i*4+side*side*2,x=tilt(y)
   s.line(x,y,tilt(y-12)+sign*9,y-12,ink)
   for(let j=0;j<6;j++)s.line(x+sign*(2+j),y-1-j,tilt(y-6)+sign*6,y-6+j,ink)
   s.line(x+sign*2,y-1,tilt(y-4)+sign*5,y-4,paper)
  }
  for(let j=0;j<3;j++)s.line(tilt(38)-1+j,38,tilt(31)+j,31,ink)
 }
}
function canPaint(barley){
 const s=sheet(512,256),{rect,put,line,stain}=s,r=random(376)
 const ink=barley?0x1f302a:0x321c1b,paper=barley?0xdecfa0:0xe1c697
 const band=barley?0x45583c:0x903526,accent=barley?0xb48633:0xb34426
 // Front and back faces of the stock, with a narrow line of baked residue inside.
 for(let y=0;y<256;y++)for(let x=0;x<512;x++){
  const stripe=cos(x*.062)+.53*sin(x*.151)+.36*sin(x*.023+y*.27)
  const patina=sin(x*.145)*sin(y*.34-x*.22)+.24*cos(y*.48)
  let c=patina>1.02?0x806246:0x858785
  if(y>=176)c=y<182?0xbfbbab:patina>.8?0x88623e:0x90856f
  put(x,y,c,.8+.23*r()+.14*stripe+.052*sin(y*4))
 }
 rect(0,24,512,108,paper)
 for(const y of [25,128])rect(0,y,512,3,band)
 for(const y of [30,125])rect(0,y,512,1,ink)
 // The grip crosses the lower half of the sheet. Print the name above
 // the woodcut and offset the engraving a little to the right of the thumb.
 const plate={
  put:(x,y,c)=>put(x+9,y+34,c),
  line:(x,y,X,Y,c)=>line(x+9,y+34,X+9,Y+34,c)
 }
 // A screen of firs on the two sides of a rising sun.
 for(let x=-111;x<=111;x++){
  const a=abs(x),h=56+9*sin(x*.059)+5*cos(x*.135)+3*r()
  for(let y=31;y<70;y++){
   if(x*x+(y-62)**2<31**2&&y%4!==0)plate.put(256+x,y,accent)
   if(a>37&&y>h)plate.put(256+x,y,band)
  }
 }
 for(const sign of [-1,1])for(let j=0;j<9;j++){
  const x=256+sign*(46+7*j),y=39+floor(17*r())
  for(let k=0;k<70-y;k++){
   const half=floor(k*.24*(k%5===0?.6:1))
   plate.line(x-half,y+k,x+half,y+k,ink)
  }
 }
 if(barley)ears(plate,ink,paper)
 else boar(plate,ink,paper)
 rect(0,31,512,34,ink);rect(0,33,512,30,band)
 for(const sign of [-1,1]){
  const x=256+sign*107
  for(let y=-13;y<=13;y++){
   const d=min(16,24-abs(y))
   line(x-d,y+48,x+d,y+48,paper)
  }
  print(s,sign<0?barley?'N 6':'N 3':'325',x,41,1,2,ink)
 }
 const title=barley?'GERSTE':'EINTOPF'
 print(s,title,257,36,4,4,ink,1)
 print(s,title,256,34,4,4,paper,1)
 print(s,barley?'GERSTENBREI':'WILDSCHWEIN',256,107,2,2,ink)
 for(const x of [170,342]){
  rect(x-13,112,26,2,band);rect(x-8,116,16,1,band)
 }
 for(const x of [70,442]){
  rect(x-60,71,120,1,ink);rect(x-60,98,120,1,ink)
  print(s,barley?'GERSTE  ZWIEBELN':'FLEISCH  KARTOFFELN',x,75,1,1,ink)
  print(s,'325 G   LOS 47-02',x,87,1,1,ink)
  print(s,'FELDKOST',x,38,2,3,paper)
  for(let i=-55;i<=55;i+=2)rect(x+i,107,1+floor(r()*2),14,ink)
 }
 // Lap seam and torn paper expose the dull wall. Keep wear local to edges.
 for(let y=24;y<132;y++){
  const x=2+floor(2*r())
  rect(0,y,x,1,0x75766c);rect(x,y,1,1,ink)
 }
 for(let j=0;j<90;j++){
  const x=floor(r()*512),y=r()<.5?24:131,d=y===24?1:-1,h=1+floor((abs(x-256)<90?9:15)*r()**4)
  for(let k=0;k<h;k++)for(let i=0;i<(h-k)*.65;i++)put(x+i,y+k*d,r()<.23?0xab916b:0x60615b)
 }
 for(let y=24;y<132;y++)for(let x=0;x<512;x++){
  const stainEdge=1-.37*max(0,1-min(y-24,131-y)/12)
  const fold=.044*sin(x*.291+y*.027)+.06*cos(x*.127+y*.081)
  stain(x,y,stainEdge*(.88+r()*.19+fold+(r()<.028?-.38:0)))
 }
 for(let i=0;i<64;i++){
  const x=round(511*r()),h=round(16*r()**3)
  for(let j=0;j<h;j++)rect(x,190+j,2,1,barley?0x96774d:0x6b371d)
 }
 for(let i=0;i<1500;i++){
  const x=floor(512*r()),y=floor(245*r()),paper=y>24&&y<132
  const w=round((paper?5:16)*r()**6)
  if(paper&&r()<.68)continue
  line(x,y,x+w,y+round(w*(r()-.5)),r()>.5?0xc8bea1:0x302d27)
 }
 return s.texture()
}

// A sheet of strips, each with its own seam, sharing one indexed draw.
function batch(){
 const coords=[],uv=[],colors=[],faces=[]
 function strip(rows,n,sample,reverse=false){
  const start=coords.length/3
  for(let j=0;j<rows;j++)for(let i=0;i<=n;i++){
   const [x,y,z,u,v,f=1]=sample(j,i/n)
   coords.push(x,y,z);uv.push(u,v);colors.push(f,f,f)
   if(!j||!i)continue
   const d=start+j*(n+1)+i,a=d-n-2,b=a+1,c=d-1
   // Collapse the centre of a radial fan to a single triangle per sector.
   if(!same(a,c)){
    if(!same(a,b))reverse?faces.push(a,b,c):faces.push(a,c,b)
    if(!same(c,d))reverse?faces.push(b,d,c):faces.push(b,c,d)
   }
  }
 }
 function same(a,b){
  return coords[3*a]===coords[3*b]&&coords[3*a+1]===coords[3*b+1]&&coords[3*a+2]===coords[3*b+2]
 }
 function mesh(name,map,shine,gloss){
  const g=new T.BufferGeometry()
  for(const [key,values,n] of [['position',coords,3],['uv',uv,2],['color',colors,3]])
   g.setAttribute(key,new T.Float32BufferAttribute(values,n))
  g.setIndex(faces);g.computeVertexNormals()
  const m=new T.MeshPhongMaterial({map,vertexColors:true,flatShading:true,specular:shine,shininess:gloss})
  const o=new T.Mesh(g,m);o.name=name;return o
 }
 return {strip,mesh}
}

function can(barley){
 // Radius, depth, baked light. Run from the inside wall over the rolled
 // edge, past the flutes, around the base and across its pressed foot.
 const rows=[
  [4.36,3.26,.14],[4.36,.49,.54],[4.24,.29,.35],[4.24,.139,.64],
  [4.32,.034,1.18],[4.5,0,1.38],[4.5,0,1.38],[4.6,.046,.92],[4.63,.19,.87],
  [4.58,.37,.46],[4.44,.41,.24],[4.43,.54,.74]
 ]
 const flute=y=>rows.push([4.44,y-.13,.61],[4.54,y-.04,1.18],[4.54,y+.04,.87],[4.44,y+.14,.43])
 flute(.68);flute(1.08)
 rows.push([4.54,1.32,.9],[4.54,1.47,1.04],[4.54,7.09,1],[4.54,7.34,.62])
 flute(7.54);flute(8.01);flute(8.48)
 rows.push([4.43,8.94,.7],[4.6,9.01,1.16],[4.63,9.23,.62],
  [4.55,9.4,.88],[4.31,9.4,.65],[4.18,9.25,.48],[0,9.25,.68])
 const g=batch()
 g.strip(rows.length,32,(j,u)=>{
  const [r,y,shade]=rows[j],a=(u-.5)*tau
  const dent=max(0,1-abs(a+.98)*4)*max(0,1-abs(y-1.64)*.38)
  const d=r-.13*dent
  const v=j<6?178+y*22:1+y*18
  return [d*sin(a),-y,d*cos(a),u,v/256,shade*(1-.23*dent)]
 })
 return g.mesh('Open ration tin',canPaint(barley),0x1d1b18,28)
}

// Burnished field spoon. UVs follow the rolled handle edges, then lie
// flat across the bowl, so the burnishing runs in the direction of use.
function toolMetal(){
 const s=sheet(256,64),r=random(661)
 for(let y=0;y<64;y++)for(let x=0;x<256;x++){
  const zone=x<64?hypot((x-32)*.8,y-32):abs(32-y)
  const f=.78+r()*.17+.14*sin(y*.53+x*.052)+.07*sin(zone*1.04)
  s.put(x,y,(y<6||y>57)?0xbbc1b9:0x90958e,f)
 }
 for(let j=0;j<185;j++){
  const x=floor(r()*256),y=floor(r()*64)
  s.line(x,y,x+round(r()*14),y+round(4*r()-2),r()<.38?0xc7c8b7:0x575854)
 }
 for(const y of [10,54])s.rect(111,y,122,2,0x4a504f)
 print(s,'W 07',204,27,1,2,0x434641)
 return s.texture()
}
function spoon(){
 const g=batch()
 // The reverse wall closes the rim and leaves a concave upper face.
 const rows=[[0,-.54],[.43,-.478],[.75,-.29],[.95,-.07],[1,0],[1,-.081],[.95,-.17],[.75,-.406],[.43,-.57],[0,-.63]]
 g.strip(rows.length,20,(j,u)=>{
  const [r,y]=rows[j],a=u===1?0:tau*u,x=2.1*r*sin(a),z=1.52*r*cos(a)*(1-.11*r*sin(a))
  const f=[.47,.62,.84,1.1,1.54,.63,.53,.83,.64,.58][j]
  return [x,y,z,(32+x*14)/256,(32+z*18)/64,f]
 })
 // Rectangular cross-section with a hammered arris on each side.
 const handle=[[1.94,-.093,.36],[2.22,.055,.37],[2.91,.405,.32],[4.49,1.13,.47],
  [5,1.22,.54],[8,1.22,.56],[11,1.22,.56],[13.73,1.22,.72],[14.31,1.22,.66],[14.61,1.22,.4],[14.7,1.22,0]]
 const edge=[[-1,0,.67],[-.84,.08,1.54],[-.59,.08,.97],[.59,.08,.93],[.84,.08,1.34],
  [1,0,.53],[.84,-.08,.76],[-.84,-.08,.76],[-1,0,.67]]
 g.strip(handle.length,edge.length-1,(j,u)=>{
  const [x,y,w]=handle[j],[side,h,f]=edge[round(u*(edge.length-1))]
  return [x,y+h,w*side,(68+(x-1.94)*14.5)/256,.5+side*.48,f]
 },true)
 return g.mesh('Pressed steel spoon',toolMetal(),0x49473f,26)
}

// The atlas reserves 192 square texels for the tin, 128 × 64 for the
// spoon and five 64 × 64 swatches for the pieces on both surfaces.
function stock(barley){
 const s=sheet(256,256),r=random(71)
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const i=x%64-32,j=y%64-32,k=cos(x*.46+y*.72)+sin(y*.24-x*.63)
  const fat=sin(y*.29+x*.12+.54*k)+cos(x*.54+y*.25+.7*k)+.46*r()
  const fibre=sin(y*1.29+x*.46+.4*k)
  let c
  if(x<192&&y<192||x<128&&y>=192){
   const oil=sin(.16*x)+sin(.13*y)+fat
   c=barley?oil>.4?0xd3ad6c:0xba9054:oil>2.3?0x984517:oil>2?0xc17328:oil>.2?0x753016:0x542115
  }else if(x<192)c=i<1?0x48501e:0x73702e
  else if(y<64){
   // Rendered fat between smoked fibres, or the split of a barley pearl.
   c=barley?abs(i-2*k)<3?0xb07e40:0xe8c886:
    fat>1.79?0xd8996e:fat>1.12?0xae5436:fat>-.7?0x873a23:0x492015
  }else if(y<128)c=fat>1.65?0xe9be75:0xd99a47
  else if(y<192)c=hypot(i,j)<15?0xc5551a:0xe07623
  else c=sin(.57*hypot(i+18,j))>.54?0xe1bc76:0xc39a56
  s.put(x,y,c,.81+.25*r()+.064*k+.087*fibre)
 }
 for(let n=0;n<(barley?1700:340);n++){
  const x=floor(187*r())+2,y=floor(187*r())+2
  if(barley){
   const dx=round(3*r()-1.5)
   s.line(x-1,y-2,x+dx-1,y+1,0xe1be7b)
   s.line(x,y-1,x+dx,y+2,0xcea769)
   s.line(x+1,y-1,x+dx+1,y+2,0x794d28)
  }else{
   s.put(x,y,0x371609);s.put(x,y-1,0xb66628)
   if(n%4===0)s.put(x-1,y-1,0xd08a38)
  }
 }
 return s
}
// Smoked pork, potato, carrot and translucent onion. Use broad cut faces
// for the roast, small uneven facets around the potatoes and pearl barley.
function meal(g,s,barley,spoonful){
 const r=random(spoonful?192:653),ox=spoonful?64:96,oy=spoonful?224:96
 const w=spoonful?1.87:4.38,d=spoonful?1.31:w,y=spoonful?0:-.82
 const rings=spoonful?[[0,.14,1],[.68,.08,.96],[1,-.07,.81],[.81,-.25,.57]]:
  [[0,0,1],[.79,0,1],[.95,.012,.79],[.981,.055,.63],[1,.06,.33]]
 g.strip(rings.length,spoonful?16:32,(j,u)=>{
  const [radius,h,f]=rings[j],x=w*radius*sin(tau*u),z=d*radius*cos(tau*u)
  return [x,y+h,z,(ox+x*20)/256,(oy+z*20)/256,f]
 })
 function piece(k,x,z,a,b,h,t){
  const c=cos(t),q=sin(t),tileX=k===4?160:224,tileY=k===4?224:32+k*64
  const grain=barley&&k===0,box=!barley&&k<=2
  const base=y+(spoonful?.11-.10*((x/w)**2+(z/d)**2):0)
  const n=box?8:6,tilt=r()*.38-.19
  // Tint the liquid just beyond the waterline, following the footprint.
  const X=round(ox+x*20),Y=round(oy+z*20),span=round(25*max(a,b))
  for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++){
   const dist=((c*i+q*j)/(20*a))**2+((c*j-q*i)/(20*b))**2
   if(dist<1.4)s.stain(X+i,Y+j,dist<1.17?grain?.77:.51:.84)
  }
  const outline=Array.from({length:n},()=>box?.72+.34*r():.88+.18*r())
  const rows=grain?[[0,1,1.08],[.83,.64,1],[1,-.34,.66]]:
   [[0,1,1.12],[k===0?.76:.57,.84,1],[1,.44,.69],[.92,-.47,.34]]
  g.strip(rows.length,n,(j,u)=>{
   const [radius,up,shade]=rows[j],angle=u*tau
   let i=sin(angle),l=cos(angle)
   const amp=radius*outline[round(n*u)%n]
   if(box&&k<2){
    const sharp=k===0?.79:.22
    const f=1+sharp*(1/max(abs(i),abs(l))-1)
    i*=f;l*=f
   }
   i*=amp;l*=amp
   const v=base+h*(up+tilt*i)
   return [x+a*i*c-b*l*q,v,z+b*l*c+a*i*q,
    (tileX+i*(grain?19:28))/256,(tileY+l*26)/256,shade*(1+.07*l)]
  })
 }
 if(!barley){
  const cuts=spoonful?[
   [0,-.35,.13,.61,.43,.48,-.2],[1,.61,-.19,.49,.41,.38,.27],
   [2,.54,.49,.33,.18,.21,-.18],[3,-.51,-.51,.49,.13,.15,.19]
  ]:[
   [0,-1.99,-1.17,.85,.58,.53,.67],[0,.59,.54,.92,.56,.49,-.52],
   [0,-1.51,1.91,.66,.61,.51,.13],[0,2.22,-1.84,.62,.45,.37,.55],
   [0,-.66,-3.04,.65,.43,.4,-.42],[0,2.92,.3,.54,.36,.38,1.33],
   [1,-.16,-1.31,.75,.82,.55,-.43],[1,1.76,1.88,.81,.6,.55,.32],
   [1,-2.81,.52,.61,.79,.38,-.28],[1,.86,-2.85,.54,.49,.44,.37],
   [1,-.24,2.97,.62,.36,.35,-.35],[2,-.95,.32,.41,.33,.34,-.7],
   [2,2.17,-.54,.44,.33,.24,.42],[2,.18,1.97,.38,.31,.21,.43],
   [2,-2.61,-2.29,.42,.33,.29,-.96],[2,-2.55,2.18,.47,.31,.28,.6]
  ]
  for(const cut of cuts)piece(...cut)
 }
 const scatter=(n,fn)=>{
  for(let i=0;i<n;i++){
   const a=i*2.4,t=Math.sqrt((i+.5)/n),x=w*t*sin(a),z=d*t*cos(a)
   fn(x,z,a)
  }
 }
 if(barley)scatter(spoonful?23:111,(x,z)=>piece(0,.91*x,.9*z,.128+r()*.075,.18+r()*.125,.09+r()*.105,tau*r()))
 // Sweated onion crescents sit just proud of the stock.
 scatter(spoonful?1:9,(x,z,a)=>{
  const t=.73*a,size=spoonful?.45:.72
  g.strip(5,6,(j,u)=>{
   const angle=t+1.84*u,rad=size+j*.053
   const h=[-.04,.13,.187,.119,-.04][j]+(spoonful?.092:0)
   return [x*.78+rad*cos(angle),y+h,z*.78+rad*sin(angle),
    (200+48*u)/256,(202+j*10)/256,j===2?1.16:.79]
  },true)
 })
 scatter(spoonful?4:25,(x,z,a)=>piece(4,.92*x,.89*z,.08+.095*r(),.06,.17+.16*r(),a))
}
function dishes(barley){
 const s=stock(barley),pot=batch(),bite=batch()
 meal(pot,s,barley,false);meal(bite,s,barley,true)
 const texture=s.texture()
 return {
  tin:can(barley),
  meal:pot.mesh(barley?'Barley and onions':'Boar and potatoes',texture,barley?0x1d180e:0x41301b,39),
  portion:bite.mesh('Spoonful',texture,0x291f13,35)
 }
}
const plates=new Map()
let utensil
function plate(id){
 const barley=id==='porridge'
 if(!plates.has(barley))plates.set(barley,dishes(barley))
 return plates.get(barley)
}
export function makeMessTin(parent,mats,id){
 const {tin,meal}=plate(id)
 parent.add(tin.clone())
 const food=group(parent,'Food level')
 food.add(meal.clone())
 return {food}
}
export function makeSpoon(parent,mats,id){
 utensil??=spoon()
 parent.add(utensil.clone())
 const serving=group(parent,'Serving')
 serving.add(plate(id).portion.clone())
 serving.visible=false
 return {serving}
}
