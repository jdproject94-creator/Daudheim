// KBP-9. [u,v] follows the left elevation, x measures distance across
// the frame. The rig uses centimetres from the bore datum, -Z forward.
import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'

export const kbpIronHeight=1.67,kbpTip=-15.08,kbpCaseSocket=[1.36,.71,-6.92]
const dot=328-20*kbpIronHeight
const finishes=[0x08090b,0x14161a,0x222428,0x2d3034,0x404348,0x53585d,0x6e7274,0x888b88,0xaca89b,
 0x554027,0x956637,0xc29452,0xe7c88f,0x72a78b,0x96e2bd,0x7a4035,0x525247,0x9f9f84,0xd1d0ad]
const side=(u0,v0,x,y,s=.64,t=s)=>([,v,u])=>[x+s*(u-u0),y+t*(v-v0)]
const deck=([x,,u])=>[4+.64*(u-66),19+x*.6]
const rear=([x,v])=>[223+x,169+(v-295)*.85]
const flank=side(66,299,4,42)
const stock=side(69,358,3,87)
const polymer=side(282,391,1,112,.59,.63)
const gripBack=([x,v])=>[116+.64*x,116+.56*(v-391)]
const gripFront=([x,v])=>[125+.55*x,116+.56*(v-391)]
const lampSide=side(69,380,192,110,.51,.76)
const circle=n=>Array.from({length:n},(_,i)=>{
 const a=2*Math.PI*(i+.5)/n
 return [Math.sin(a),Math.cos(a)]
})
const oct=[[-.72,1],[.72,1],[1,.65],[1,-.65],[.72,-1],[-.72,-1],[-1,-.65],[-1,.65]]
const ring=(u,v,r,h=r,section=circle(12))=>section.map(([a,b])=>[a*r,v+b*h,u])
const oval=(v,u,r,h)=>oct.map(([x,z])=>[x*r,v,u+z*h])
function batch(){
 const vertices=[],uv=[],index=[]
 function face(points,tint){
  const n=vertices.length/3
  for(const pt of points){
   const [x,v,u]=pt,[s,t]=typeof tint==='number'?[tint,255]:tint(pt)
   vertices.push(x*.05,(328-v)*.05,(u-370)*.05)
   uv.push((s+.5)/256,(t+.5)/256)
  }
  for(let i=2;i<points.length;i++)index.push(n,n+i-1,n+i)
 }
 function bridge(a,b,tint){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length,c=Array.isArray(tint)?tint[i]:tint
   if(c!=null)face([a[i],a[j],b[j],b[i]],c)
  }
 }
 function loft(rows,tint,front,back){
  for(let i=1;i<rows.length;i++)bridge(rows[i-1],rows[i],tint)
  if(front!=null)face([...rows[0]].reverse(),front)
  if(back!=null)face(rows.at(-1),back)
 }
 // Extruded profiles share hard face seams with their rim, for the
 // outline of the guard, the controls and the machined slide flats.
 function plate(x,half,outline,tint,rim=2){
  const path=outline.map(pair=>new T.Vector2(...pair))
  if(T.ShapeUtils.isClockWise(path))path.reverse()
  const left=path.map(p=>[x-half,p.y,p.x]),right=path.map(p=>[x+half,p.y,p.x])
  for(const tri of T.ShapeUtils.triangulateShape(path,[])){
   face(tri.map(i=>right[i]),tint)
   face(tri.reverse().map(i=>left[i]),tint)
  }
  bridge(left,right,rim)
 }
 function mesh(name,material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index);g.computeVertexNormals()
  const m=new T.Mesh(g,material)
  m.name=name
  return m
 }
 return {bridge,face,loft,plate,mesh}
}

function upper({loft,plate,face,bridge},frame){
 // The right and top edges step down at the open ejection window.
 // Leave the chamber and muzzle fixed on the frame when the slide cycles.
 const row=(u,s=1,rake=0)=>[[-22,358],[22,358],[29,352],[29,334],[29,315],[19,301],
  [-19,301],[-29,314],[-29,352]].map(([x,v])=>[x*s,329+(v-329)*s,u+(v-301)*rake])
 const sides=[1,4,flank,flank,flank,deck,flank,flank,4]
 const nose=row(72,.93),a=row(205),b=row(263),end=row(413,1,.28)
 const inner=[-.63,.63,1.13,1.53,2.04,2.53,-2.53,-2.04,-1.13].map(a=>[Math.sin(a),Math.cos(a)])
 const bore=ring(72,328,17,17,inner)
 bridge(bore,nose,5);bridge(ring(79,328,17,17,inner),bore,1)
 loft([nose,row(76),a],sides)
 bridge(a,b,[1,4,flank,null,null,null,null,flank,4])
 for(const s of [a,b]){
  const edges=s.slice(3,8)
  face(s===a?edges:edges.reverse(),3)
 }
 face([a[7],[-19,312,205],[-19,312,263],b[7]],4)
 face([a[3],b[3],[21,337,263],[21,337,205]],3)
 // Keep a channel for the spur through the full visual rack. Each
 // projection uses the same opening so the end plate never fills it.
 const cut=row(342),heel=row(416,.94,.28)
 loft([b,cut],sides)
 const channel=path=>{
  const z=path[0][2],v=path[0][1]
  return [...path.slice(1),path[0],[-8,v,z],[-8,312,z],[8,312,z],[8,v,z]]
 }
 const track=[...sides.slice(1),1,2,1,2,1]
 const lanes=[cut,end,heel].map(channel)
 loft(lanes,track)
 const wall=(row,d)=>[d*8,312,row[0][2]]
 face([wall(cut,-1),[-8,358,342],[8,358,342],wall(cut,1)],1)
 // The back bevel is sloped in depth. Tessellate its silhouette
 // on the XY plane while retaining each corner's original Z.
 const edge=lanes[2],contour=edge.map(([x,v])=>new T.Vector2(x,-v))
 for(const tri of T.ShapeUtils.triangulateShape(contour,[]))face(tri.map(i=>edge[i]),rear)
 const steel=side(68,303,88,44,.41,.56)
 frame.loft([ring(68.4,328,14),ring(71,328,15.5),ring(268,328,15.5)],steel,null,2)
 frame.bridge(ring(68.4,328,9),ring(68.4,328,14),6)
 frame.loft([ring(110,328,9),ring(68.4,328,9)],0,0)
 frame.loft([ring(201,323,18,15,oct),ring(207,322,22,17.5,oct),ring(259,322,22,17.5,oct)],
  [2,1,4,5,deck,5,4,2],3,2)
 frame.plate(0,15,[[259,327],[328,327],[337,361],[255,361]],1,2)
 // A shallow stop at the shoulder and nine diagonally cut traction ribs.
 plate(-29,.55,[[73,315],[258,315],[265,320],[265,338],[259,343],[74,343]],side(73,315,31,226,1),5)
 plate(29,.55,[[73,315],[204,315],[204,330],[209,335],[258,335],[266,331],[266,320],[320,320],[319,331],[283,332],[275,343],[74,343]],flank,5)
 for(const d of [-1,1]){
  plate(d*29,.47,[[77,344],[260,344],[266,340],[266,342],[261,345],[78,345]],6,3)
  for(let j=0;j<9;j++){
   const u=326+10*j
   plate(d*29,.97,[[u,319],[u+4.6,319],[u+16,355],[u+11.4,355]],2,5)
  }
 }
 // Stepped end plate and exposed hammer spur.
 for(const d of [-1,1])plate(d*10,2,[[409,316],[422,317],[431,349],[431,353],[418,355]],2,rear)
 frame.plate(0,7,[[422,342],[426,324],[434,315],[438,316],[440,323],[429,337],[433,361],[419,362]],3,4)
 for(let i=0;i<4;i++)frame.plate(0,7.2,[[428+i*2,323-i*2],[429+i*2,322-i*2],[430+i*2,323-i*2],[429+i*2,324-i*2]],2,5)
 frame.loft([ring(70,374,14,15,oct),ring(73,374,16,17,oct),ring(96,374,16,17,oct)],2,3)
 frame.loft([ring(69,372,7),ring(72,372,8)],4,5)
}

function irons({loft,plate}){
 // A physical U notch frames the centre blade. The dots share a
 // height, and light up only on the faces pointing back at the eye.
 plate(0,5.1,[[82,303],[87,290],[103,290],[107,303]],3,2)
 plate(0,5.2,[[87,291],[87,289.9],[103,289.9],[103,291]],5,5)
 plate(0,18,[[371,302],[373,300],[396,300],[399,302],[399,304],[371,304]],2,2)
 for(const side of [-1,1]){
  plate(side*12.3,5.1,[[372,301],[377,289.2],[393,289.2],[396,301]],3,2)
  plate(side*12.3,5.2,[[376.6,290.3],[377,289.1],[393,289.1],[393.3,290.3]],5,5)
 }
 for(const [u,x] of [[104.5,0],[396,12.3],[396,-12.3]]){
  const disc=(z,r)=>ring(z,dot,r,r,circle(10)).map(([a,v,b])=>[a+x,v,b])
  loft([disc(u-4.5,3.7),disc(u,3.7)],1,null,1)
  loft([disc(u,2.6),disc(u+.32,2.6)],13,null,14)
 }
}

function lower({plate,loft,bridge},trigger,lamp){
 plate(0,25.5,[[72,361],[435,361],[442,392],[426,399],[399,412],[321,411],[289,393],[75,393],[72,386]],stock,2)
 plate(0,26,[[74,357],[430,357],[434,362],[74,362]],1,1)
 for(const d of [-1,1]){
  plate(d*25,2.6,[[75,362],[209,362],[216,387],[206,393],[74,393]],stock,2)
  plate(d*26,2.6,[[88,371],[191,371],[195,374],[195,380],[88,380]],1,3)
  plate(d*27,1.7,[[90,379],[192,379],[192,382],[90,382]],4,2)
 }
 // Grip sweeps into the rounded heel. Fold the interior at the lip of
 // the mag well to keep the opening dark when the pistol is canted.
 const rim=oval(561,383,30.4,56)
 loft([rim,oval(544,382,31,55),oval(507,374,31,54),oval(450,357,30,51),
  oval(424,346,29.8,54),oval(411,350,28.5,56),oval(401,356,28,63),oval(389,362,26,76)],
  [gripBack,polymer,polymer,polymer,gripFront,polymer,polymer,polymer],null,2)
 const mouth=oval(561,368,22,37)
 bridge(mouth,rim,3);loft([oval(509,359.5,23,39),mouth],1,0)
 // Squared bow with a chamfered front knuckle and small undercut.
 plate(0,11,[[147,389],[186,389],[191,403],[198,436],[203,444],[257,446],[277,442],[287,433],[291,418],[287,397],
  [275,390],[309,390],[319,454],[309,453],[300,445],[276,450],[258,454],[196,453],[189,450],[177,404],[167,396],[147,396]],2,1)
 for(const d of [-1,1]){
  plate(d*11,.3,[[186,392],[192,403],[198,436],[203,444],[257,446],[277,442],[287,433],[279,444],[257,448],[201,446],[196,437]],4,2)
  plate(d*11,.3,[[191,448],[196,451],[257,452],[275,449],[258,454],[196,453],[190,450]],3,2)
 }
 trigger.plate(0,6.3,[[242,390],[255,390],[263,411],[262,421],[256,431],[244,438],[234,439],[240,436],
  [249,427],[253,418],[252,410]],2,3)
 trigger.plate(0,6.6,[[244,391],[248,391],[254,410],[255,418],[251,427],[244,434],[250,426],[253,418],[252,410]],4,2)
 plate(0,18,[[279,443],[292,434],[301,437],[299,449],[286,452],[279,450]],2,4)
 // Left side paddles, scalloped pivot bosses, right flush retaining pins.
 plate(-27,2.1,[[220,365],[244,365],[294,368],[327,367],[326,380],[246,389],[228,387],[220,380]],4,2)
 plate(-30,1.4,[[267,371],[323,368],[324,378],[276,381]],3,5)
 plate(-31.4,.24,[[267,371],[323,368],[323,370],[271,374]],5,3)
 plate(-28,3.8,[[349,366],[367,366],[404,360],[413,365],[409,380],[375,380],[350,374]],3,2)
 for(let j=0;j<4;j++)plate(-32,.75,[[353,368+2*j],[385,365+2*j],[389,366+2*j],[353,369+2*j]],4,2)
 for(const [d,u,v,r] of [[-1,234,374,7],[-1,406,369,5],[1,234,374,7],[1,405,371,5],[-1,420,551,3],[1,420,551,3]]){
  const stud=(x,R)=>circle(10).map(([a,b])=>[d*x,v-b*R,u+d*a*R])
  loft([stud(25.2,r+1.3),stud(31.6,r+1.3),stud(32.3,r)],2,null,5)
  loft([stud(32.3,r*.78),stud(32.5,r*.78)],1,null,3)
  if(d<0&&u===406)loft([stud(32.5,2),stud(32.7,2)],1,null,15)
 }
 // Flush rail clamp, switch and a recessed lamp inside the steel bezel.
 const lampBody=(u,w,h)=>ring(u,420,w,h,oct)
 loft([lampBody(84,24,20),lampBody(90,29,25),lampBody(141,29,28),lampBody(145,26,27),
  lampBody(166,26,27),lampBody(174,22,19)],lampSide,2,2)
 plate(0,28,[[88,411],[88,391],[94,383],[134,383],[146,396],[159,396],[165,405],[166,420],[140,421],[134,411]],lampSide,3)
 plate(0,19,[[163,412],[181,413],[184,431],[171,435],[165,431]],3,2)
 for(const d of [-1,1]){
  const pin=(x,r)=>circle(12).map(([a,b])=>[d*x,399-b*r,114+d*a*r])
  loft([pin(27,10),pin(30,10),pin(31,8)],2,null,4)
  plate(d*31,.25,[[108,395],[109,393],[120,403],[119,405]],1,1)
 }
 const bezel=(u,r)=>ring(u,423,r,r,circle(16))
 loft([bezel(72,21),bezel(74,23),bezel(83,23),bezel(88,21),bezel(94,21)],3,null,2)
 bridge(bezel(72,17),bezel(72,21),4)
 bridge(bezel(77,15),bezel(72,17),2)
 lamp.loft([bezel(75.8,11),bezel(76.1,13),bezel(77,15)],[16,17,17,17,17,16,16,16,16,17,17,17,17,16,16,16],18,16)
}

function magazine({loft,plate},round){
 const row=(v,r,h)=>oval(v,370+.24*(v-576),r,h)
 const tin=side(282,352,146,114,.36,.48)
 loft([row(565,20,34),row(415,20,34),row(374,13,32),row(368,11,30)],tin,2,2)
 for(const d of [-1,1]){
  plate(d*20,.37,[[305,419],[311,419],[344,555],[338,555]],3,6)
  plate(d*20,.37,[[347,419],[353,419],[386,555],[380,555]],3,6)
 }
 plate(0,27,[[316,583],[326,578],[330,561],[410,561],[416,573],[336,593],[316,593]],2,3)
 plate(0,27.5,[[321,582],[329,579],[333,563],[407,563],[409,568],[336,587],[321,589]],3,1)
 plate(0,27.75,[[321,582],[329,579],[333,563],[336,563],[332,579],[321,584]],4,1)
 const rim=(u,r)=>ring(u,361.5,r,r,circle(10))
 round.loft([rim(289,2.1),rim(291,4),rim(296,7.6),rim(307,8.5)],10,9)
 round.loft([rim(306,9),rim(308,9.5),rim(342,9.5),rim(343,8),rim(346,8),rim(347,9.5),rim(350,9.5)], [9,10,10,11,12,11,11,10,9,9],10,11)
}

// Use the same UV sheet in first person and on world props. Only the
// three sight inserts reference an emissive texel in the main finish.
let shared,baked
function build(){
 const body=batch(),slide=batch(),mag=batch(),round=batch(),trigger=batch(),lamp=batch()
 upper(slide,body);irons(slide);lower(body,trigger,lamp);magazine(mag,round)
 const atlas=makeAtlas(256),glow=makeAtlas(256)
 paint(atlas)
 glow.pixel(14,255,0x74e2ba)
 const metal=new T.MeshPhongMaterial({map:atlas.texture(true),flatShading:true,shininess:26,specular:0x292928,
   emissive:0xffffff,emissiveIntensity:.42,emissiveMap:glow.texture(true)})
 const lens=new T.MeshPhongMaterial({map:metal.map,flatShading:true,specular:0xb4bbab,shininess:52,
   emissive:0xffefcd,emissiveIntensity:0})
 const shoe=trigger.mesh('Trigger',metal)
 shoe.position.set(0,-3.25,-5.8)
 shoe.geometry.translate(0,3.25,5.8)
 return {body:body.mesh('KBP-9',metal),slide:slide.mesh('Slide',metal),mag:mag.mesh('Magazine',metal),
  round:round.mesh('Top round',metal),trigger:shoe,lamp:lamp.mesh('Lamp',lens)}
}
const water=new T.Color(0xa2b1bd),red=new T.Color(0x942019)
export function kbpModel(root){
 const source=shared??=build(),parts={}
 const dry=source.body.material,coating=dry.clone()
 for(const [k,surface] of Object.entries(source)){
  const m=parts[k]=surface.clone()
  m.material=k==='lamp'?surface.material.clone():coating
  if(k==='round'){parts.mag.add(m);m.visible=false}
  else root.add(m)
 }
 parts.weather=(wet,blood)=>{
  coating.specular.copy(dry.specular).lerp(water,.6*wet)
  coating.shininess=dry.shininess+wet*30
  coating.color.copy(dry.color).lerp(red,.38*blood*wet).multiplyScalar(1-.11*wet)
 }
 return parts
}

// A dropped sidearm has no moving parts and can share one draw and
// one geometry across all instances, independent of the wet viewmodel.
export function kbpStatic(root){
 if(!baked){
  const source=shared??=build(),vertices=[],uv=[],indices=[]
  for(const [k,m] of Object.entries(source)){
   if(k==='round')continue
   const {geometry:g,position:offset}=m,{position:p,uv:tex}=g.attributes
   const base=vertices.length/3
   for(let i=0;i<p.count;i++)vertices.push(p.getX(i)+offset.x,p.getY(i)+offset.y,p.getZ(i)+offset.z)
   for(const t of tex.array)uv.push(t)
   for(const ix of g.index.array)indices.push(base+ix)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  baked=new T.Mesh(g,source.body.material)
  baked.name='KBP-9'
  baked.castShadow=baked.receiveShadow=true
 }
 const mesh=baked.clone()
 root.add(mesh)
 return mesh
}


// Atlas coordinates are integer texel centres. All paint comes from a
// private seed, so constructing a pistol never perturbs the simulation.
function paint({pixel:p,line:l,rect:r,data}){
 const [black,shadow,ink,dark,steel,iron,wear,edge]=finishes
 const rows=(x,y,w,...colors)=>colors.forEach((c,j)=>r(x,y+j,w,1,c))
 const cols=(x,y,h,...colors)=>colors.forEach((c,j)=>r(x+j,y,1,h,c))
 let seed=9182
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const scuff=(x,y,w,h,n,color,slope=0)=>{
  for(let i=0;i<n;i++){
   const a=x+Math.floor(rng()*w),b=y+Math.floor(rng()*h)
   l(a,b,a+Math.floor(1+3*rng()),b+slope,color)
  }
 }
 // Brushed slide roof and flanks. Light abrasion builds up on the
 // bevels, at the window, and where the sights meet the dovetails.
 r(0,0,256,256,dark)
 r(0,0,249,83,steel)
 r(0,0,249,36,iron)
 rows(0,6,249,wear,edge,wear)
 rows(0,28,249,wear,edge,wear)
 rows(0,42,249,wear,edge,wear)
 rows(0,50,249,wear,edge,steel,dark)
 rows(0,66,249,ink,steel,wear,iron,steel)
 rows(0,77,249,iron,wear,steel,ink,shadow,black)
 for(const u of [15,201]){
  r(u,8,16,22,dark);rows(u,9,16,shadow,ink,steel,iron)
  cols(u+14,9,22,wear,steel,dark)
 }
 cols(5,6,76,shadow,iron,wear,iron)
 cols(221,4,79,steel,wear,edge,steel,dark,ink)
 cols(91,6,32,steel,shadow,ink,dark)
 cols(126,6,32,dark,ink,shadow,iron,wear)
 r(94,7,32,24,steel)
 rows(94,7,32,ink,shadow,iron,wear,iron)
 rows(94,28,32,iron,ink,shadow)
 for(let i=0;i<9;i++){
  const x=170+Math.round(6.4*i)
  for(let j=0;j<4;j++)l(x+j,55,x+j+7,77,[ink,shadow,dark,iron][j])
 }
 // Lower moulding, controls, textured grip panels and checkering.
 r(0,86,247,24,ink)
 rows(0,86,245,black,shadow,steel,dark)
 rows(0,104,245,shadow,dark,steel,ink,shadow)
 cols(6,88,19,shadow,dark,steel)
 rows(12,94,68,shadow,black,ink,steel)
 for(const u of [91,142,186])cols(u,90,16,shadow,ink,dark)
 r(0,110,98,114,ink)
 for(let y=0;y<111;y++){
  const left=10+Math.floor(y*.23),right=61+Math.floor(y*.28)
  const b=Math.floor(y*.26)
  cols(left-4,112+y,1,shadow,dark,steel,dark)
  cols(right,112+y,1,shadow,shadow,dark,steel,ink)
  for(let x=left;x<right;x++){
   const d=x-b,top=4+Math.max(0,d-35)**2*.013
   if(y<top||y>99||d>53&&y<10)continue
   const k=rng()
   p(x,112+y,k<.13?dark:k<.38?0x121417:k<.75?0x1c1e20:0x26292b)
   if(y===Math.ceil(top)||y===99)p(x,112+y,shadow)
  }
 }
 for(let i=0;i<11;i++)l(33,185+i,74-Math.floor(Math.abs(5-i)**2/6),185+i,[shadow,dark,steel][i===0?0:i===10?2:1])
 // Cold oxidised magazine, witness holes and wear at the feed lips.
 r(94,109,49,117,dark)
 for(let j=0;j<30;j++)rows(95,115+j*3,45,ink,shadow,steel)
 r(143,111,49,110,steel)
 rows(143,118,49,wear,iron,ink,shadow,dark,steel,iron)
 rows(143,217,49,steel,dark,ink,shadow,black)
 for(let y=120;y<223;y++)cols(144+Math.floor((y-120)*.185),y,1,ink,dark,steel,iron,wear,steel)
 for(let j=0;j<7;j++){
  const x=161+Math.floor(j*2.35),y=138+12*j
  rows(x,y,3,shadow,black,black,iron)
 }
 // Rail light and clamping screw. The aft striations are visible in ADS.
 r(192,110,61,56,dark)
 rows(192,116,62,ink,steel,iron,steel)
 rows(192,140,62,ink,shadow,black,steel,iron,dark)
 rows(192,156,62,steel,dark,ink,shadow)
 cols(198,113,52,shadow,dark,iron,steel)
 cols(226,112,52,steel,shadow,ink,ink,steel,iron)
 cols(232,116,51,steel,ink,dark)
 r(193,169,62,56,steel)
 rows(193,172,60,wear,edge,wear,iron)
 rows(193,177,60,ink,shadow,black,dark)
 cols(200,175,48,iron,dark,shadow,ink)
 cols(242,175,48,ink,shadow,dark,iron)
 r(210,180,27,43,ink);r(213,183,21,39,dark)
 rows(212,184,22,shadow,black,steel,iron)
 rows(211,214,24,iron,dark,ink,shadow)
 for(let j=0;j<4;j++)rows(216,194+j*3,15,ink,shadow,steel)
 // Low-gloss die stamp. The oxidised wall occupies most of each
 // stroke. Only the lower edge picks up the steel highlight.
 r(31,226,194,29,dark)
 rows(31,226,194,iron,steel,dark)
 rows(31,248,194,dark,ink,ink,dark,iron,steel,steel)
 cols(31,226,27,iron,steel,dark)
 const font={K:[17,18,20,24,20,18,17],B:[30,17,17,30,17,17,30],P:[30,17,17,30,16,16,16],
  '-':[0,0,0,14,0,0,0],'9':[14,17,17,15,1,2,12],'1':[2,6,2,2,2,2,7],x:[0,0,17,10,4,10,17],m:[0,0,26,21,21,21,21]}
 function etched(word,x,y,scale){
  for(const c of word){
   const glyph=font[c],width=c==='1'?3:5
   glyph.forEach((bits,j)=>{
    const top=Math.round(y+j*scale),height=Math.round(y+(j+1)*scale)-top
    for(let a=0;a<width;a++)if(bits&(1<<(width-a-1))){
     const x0=Math.round(x+a*scale),w=Math.round(x+(a+1)*scale)-x0
     if((j===6||!(glyph[j+1]&(1<<(width-a-1)))))r(x0,top+height,w,1,iron)
     r(x0,top,w,height,shadow)
     if(height>1)p(x0,top,black)
    }
   })
   x+=scale*(width+1)
  }
 }
 etched('KBP-9',50,231,1.78)
 etched('9x19mm',161,234,1.22)
 // Paint oil variation in coarse patches with smaller independent grain.
 for(let y=0;y<256;y+=4)for(let x=0;x<256;x+=4){
  const oil=.90+rng()*.20
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const k=4*(x+i+256*(y+j)),value=oil*(.928+.145*rng())
   for(let c=0;c<3;c++)data[k+c]=Math.min(255,data[k+c]*value)
  }
 }
 for(const y of [7,28,43,51,68,78])scuff(12,y,204,1,8,0x858479)
 scuff(8,10,207,16,12,0x616263,-1)
 scuff(65,12,124,13,5,0x434647)
 scuff(42,68,108,4,8,0x675e51)
 scuff(11,100,198,2,8,0x363839)
 scuff(150,120,29,96,8,0x5a5854)
 scuff(202,117,47,38,6,0x393a3b)
 scuff(201,173,37,2,4,0x888780)
 scuff(36,227,177,1,5,0x64605a)
 scuff(40,251,167,1,7,0x494b4c)
 finishes.forEach((color,x)=>p(x,255,color))
}
