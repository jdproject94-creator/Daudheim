// Wardbore-12. Paint coordinates follow the approved left elevation.
// The front, back and bevels use the same longitudinal grain as the flanks.
import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'
import {graphite as palette,rifleFinish} from './rifle-finish.js'
const scale=.14, Z=u=>(u-485)*scale, Y=v=>(324-v)*scale
const graphite=0x44474a, rim=0x797d7e, oxide=0x292b2e, rubber=0x242324, walnut=0x413e3a
const vec=(u,v,w)=>[w*scale,Y(v),Z(u)]
const {sin,cos,PI}=Math
function paint(){
 let seed=624198
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Flanks occupy the first 72 rows. Reserve a separate strip for the
 // crown so its longitudinal lines stay parallel in first person.
 const a=makeAtlas(256)
 const [voids,black,ink,soot,iron,steel,wear,edge]=palette
 const {line,rect,pixel}=a
 const field=Float32Array.from({length:128*128},()=>rnd()*2-1)
 const at=(x,y)=>field[(x&127)+((y&127)<<7)]
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
  return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1))
 }
 const band=(x,w)=>Math.max(0,1-Math.abs(x)/w)
 const tone=x=>Math.min(255,Math.max(0,Math.round(x/4)*4))
 const rgb=(r,g,b)=>tone(r)*65536+tone(g)*256+tone(b)
 // Steel is painted directly in graphite values. Furniture has a separate
 // warm undercoat that shows through on the comb, rib edges and wrist.
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const oil=noise(x/9,y/6),patch=noise(x/19,y/12),tooth=rnd()-.5
  if(y<132){
   let n=51+8*oil+6*patch+9*tooth+5*noise(x/5,y)
   if(y<72)n+=7*band(y-15,12)-13*band(y-61,9)-16*band(x-8,8)-18*band(x-160,9)
   else if(y<106)n+=9*band(y-88,7)-15*band(x-163,9)-13*band(x-7,7)
   else n+=8*band(y-115,4)-10*band(y-126,5)
   pixel(x,y,rgb(n-4,n,n+4+3*oil))
  }else{
   const pump=x>=166
   const g=y-(pump?0:.17)*x+2*oil+3*patch+6*band(x-60,30)*band(y-170,20)
   const fibre=noise(x/12,g),ring=noise(x/26,g/3)
   const rub=pump?band(y-159,10):band(g-144,10)+band(x-38,20)*band(y-174,21)
   const n=142+19*patch+20*ring+19*fibre+12*tooth+21*rub-34*Math.max(0,-fibre-.23)
   const warmth=14+15*ring+20*rub
   pixel(x,y,rgb(n+warmth,n,n-.82*warmth))
  }
 }
 // Recessed side panel, shallow pressed border and two narrow returns.
 function seam(x,y,w){
  line(x,y,x+w,y,black);line(x+1,y+1,x+w-1,y+1,steel)
  for(let i=0;i<w/8;i++){
   const u=x+2+Math.floor(rnd()*(w-6))
   line(u,y+1,u+rnd()**2*5,y+1,i%3?wear:edge)
  }
 }
 seam(10,15,137);seam(15,60,112)
 line(10,15,10,55,black);line(11,17,11,55,steel)
 line(10,55,15,60,black);line(11,55,15,59,iron)
 for(const x of [6,155]){
  rect(x,9,2,52,ink);rect(x+2,11,1,47,steel)
 }
 for(const y of [79,96])seam(10,y,143)
 for(const x of [7,147]){
  rect(x,76,2,24,black);rect(x+2,78,1,20,steel)
 }
 for(let i=0;i<220;i++){
  const x=12+rnd()*133,y=9+rnd()*119
  line(x,y,x+1+rnd()**4*6,y-rnd(),i%4?ink:steel)
 }
 // Short interrupted strokes along the grain, away from the end cuts.
 for(let i=0;i<125;i++){
  const x=8+rnd()*232,y=143+rnd()*74,w=1+rnd()**2*8
  line(x,y,x+w,y+(x<166?.17*w:0),i%4?0x756965:0xc79970)
 }
 // Reserve the reverse flank for the port. Keep the die on the left.
 seam(180,15,72);seam(180,60,72)
 // Incised maker's line, no secondary serial or branding.
 const letters={'-':[0,0,0,14,0,0,0],W:[17,17,17,21,21,21,10],a:[0,0,14,1,15,17,15],r:[0,0,22,25,16,16,16],d:[1,1,15,17,17,17,15],b:[16,16,30,17,17,17,30],o:[0,0,14,17,17,17,14],e:[0,0,14,17,31,16,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31]}
 Array.from('Wardbore-12').forEach((c,i)=>letters[c]?.forEach((row,j)=>{
  for(let k=0;k<5;k++)if(row&(16>>k)){a.pixel(43+i*6+k,51+j,wear);a.pixel(43+i*6+k,50+j,black)}
 }))
 for(const y of [110,121]){
  for(let i=0;i<32;i++){
   const x=5+rnd()*230
   line(x,y,x+1+rnd()**2*9,y,i%3?iron:steel)
  }
 }
 // Reserve a neutral swatch for the unchanged shell and small hardware.
 rect(250,248,6,8,0xcacbcc)
 const finish=rifleFinish(a.texture(true))
 finish.vertexColors=true
 finish.side=T.DoubleSide
 return finish
}
let painted
function batch(parent,name,source=false){
 const pos=[],uv=[],rgb=[],ink=new T.Color()
 function face(points,c,s=1,wood=false,top=false){
  const receiver=c===0x56585c, barrel=c===0x535559
  const lower=c===0x383a3b, collar=c===0x575858
  const crown=receiver&&top
  const port=receiver&&!top&&points.every(p=>p[0]>0&&p[2]>=Z(342)&&p[2]<=Z(448))
  if(receiver||barrel||lower||collar){
   const light=lower ? .59 : collar ? 1.13 : barrel ? .82 : 1
   ink.setScalar(s*light)
  }
  else ink.setHex(c).multiplyScalar(s*(wood?1.68:1))
  for(const i of points.length===3?[0,1,2]:[0,1,2,0,2,3]){
   const p=points[i]
   pos.push(...p);rgb.push(ink.r,ink.g,ink.b)
   const u=p[2]/scale+485,v=324-p[1]/scale,x=p[0]/scale
   let a=252,b=252
   if(wood){
    const pump=u<330
    a=pump?169+(u-137)*.60:5+(u-480)*.72
    b=top ? 154+x*.74+(pump?0:.17*a) : 145+(v-(pump?334:322))*.72+x*.28
   }else if(receiver){
    a=u-324;b=crown?88+x*.72:v-301
    if(port)a=180+(u-342)*.68
   }else if(barrel||lower||collar){
    a=2+(u-43)*.83;b=118+(v-(lower?358:324))*.65+x*.30
   }
   uv.push((a+.5)/256,(b+.5)/256)
  }
 }
 function bridge(a,b,c,shades,wood){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   face([a[i],a[j],b[j],b[i]],c,shades[i%shades.length],wood,i===0)
  }
 }
 function cap(a,c,wood){
  for(let i=1;i<a.length-1;i++)face([a[0],a[i],a[i+1]],c,.83,wood)
 }
 function loft(rows,c,wood=false,shades=[1.24,1.62,1,.66,.49,.66,1,1.62]){
  let prev
  for(const [u,t,b,w,k=3,lean=0] of rows){
   const ring=[[-w+k,t],[w-k,t],[w,t+k],[w,b-k],[w-k,b],[-w+k,b],[-w,b-k],[-w,t+k]].map(([x,v])=>vec(u+lean*(v-t)/(b-t),v,x))
   if(prev)bridge(prev,ring,c,shades,wood)
   else cap(ring,c,wood)
   prev=ring
  }
  cap(prev,c,wood)
 }
 function tube(rows,v,c,n=10,offset=0){
  if(source&&n>8)n*=2
  let prev
  for(const [u,r] of rows){
   const ring=Array.from({length:n},(_,i)=>{
    const a=2*PI*(i+.5)/n
    return vec(u,v-r*cos(a),offset+r*sin(a))
   })
   if(prev)bridge(prev,ring,c,Array.from({length:n},(_,i)=>1+.42*cos(2*PI*(i+1)/n)))
   else cap(ring,c)
   prev=ring
  }
  cap(prev,c)
 }
 function strip(path,w,c){
  let last
  path.forEach(([u,v,r],i)=>{
   const [p,q]=path[Math.max(0,i-1)],[s,t]=path[Math.min(path.length-1,i+1)],a=Math.atan2(t-q,s-p)
   const ring=[[-w,-r],[w,-r],[w,r],[-w,r]].map(([x,y])=>vec(u-y*sin(a),v+y*cos(a),x))
   if(last)bridge(last,ring,c,[1.25,1,.53,1])
   else cap(ring,c)
   last=ring
  })
  cap(last,c)
 }
 function finish(){
  const g=new T.BufferGeometry()
  for(const [k,v,d] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(v,d))
  g.computeVertexNormals()
  const m=new T.Mesh(g,painted??=paint());m.name=name;parent.add(m);return m
 }
 return {face,loft,tube,strip,finish}
}
export function wardModel(root,source=false){
 const {face,loft,tube,strip,finish}=batch(root,'Wardbore-12 · body',source)
 tube([[44,11],[46,13],[316,14],[329,14]],324,0x535559,8)
 tube([[43.82,11.3],[44,11.7]],324,rim,8)
 tube([[43.72,9.3],[44,9.6]],324,0x090b0c,8)
 tube([[315,14],[317,15],[326,15],[328,14.8]],324,0x575858,8)
 loft([[49,309,313,5,1],[57,303,314,5,1],[73,303,314,5,1],[76,307,314,5,1],[97,311,314,4,1]],oxide)
 loft([[58,299,305,2,.6],[72,299,305,2,.6]],0x737373)
 tube([[61,10],[63,12],[91,12],[94,11.5],[311,11.5],[315,12],[330,12]],358,0x383a3b)
 tube([[60,8],[61,10],[68,11]],358,oxide)
 tube([[59.6,7],[60.3,7.8]],358,0x4c4c4b)
 tube([[73,13],[75,15],[85,15],[88,13]],358,graphite)
 loft([[75,331,352,8,2],[86,331,352,8,2]],oxide)
 loft([[328,309,365,14,4],[333,305,368,16,5],[342,305,369,16,5],[448,305,369,16,5],[462,308,369,16,5],[480,315,369,15.6,5,-4],[494,322,369,14.8,5,-12]],0x56585c,false,[1,1.52,1,.64,.47,.64,1,1.52])
 // Narrow returns at the two joints follow the rake of the adjacent faces.
 loft([[326,309,365,14.2,4],[330,306,367,15.7,5],[335,305,368,16.35,5],[337,305.5,368,16.3,5]],0x56585c,false,[.8,1.22,.78,.51,.42,.51,.78,1.22])
 loft([[488,319,369,15.4,5,-11],[494,321,369,15.2,5,-12],[498,324,370,14.8,5,-12]],0x56585c,false,[.68,.88,.51,.38,.32,.38,.51,.88])
 // Split shoulder, hollow guard and curved shoe.
 strip([[399,368,5],[418,380,4],[433,394,3],[445,397,2.4],[460,397,2.4],[470,392,3],[475,384,4],[478,367,7]],6,0x393b3c)
 strip([[454,369,4],[461,376,3.5],[463,384,2.4],[461,390,2],[457,393,1]],3,graphite)
 loft([[493,322,368,14.6,6,-12],[511,333,375,13,5,-5],[526,342,388,12,5,-4],[539,347,405,12,5,-5],[546,348,413,13,6,-5],[555,346,413,14,6],[573,337,405,16,7,2],[595,338,410,17,8],[625,342,421,17.2,8,-2],[695,351,451,17.5,8,-8]],walnut,true)
 // Pins lie flush with the pitched face of the pad.
 for(const y of [378,436]){
  const pin=(v,r,c)=>{const row=Array.from({length:8},(_,i)=>{
   const b=y+r*sin(i*PI/4)
   return vec(713.2+v-8*(b-358)/98,b,r*cos(i*PI/4))
  })
  for(let i=1;i<7;i++)face([row[0],row[i],row[i+1]],c)}
  pin(0,5.1,0x101011);pin(.1,3.3,0x49494a)
 }
 loft([[695,351,451,17.5,8,-8],[699,351,452,18,7,-8]],oxide)
 loft([[699,351,452,18,7,-8],[710,353,455,18,7,-8],[713,358,453,15,6,-8]],rubber)
 function plaque(side,u,v,w,h,k,x,c){
  const points=[[k,0],[w-k,0],[w,k],[w,h-k],[w-k,h],[k,h],[0,h-k],[0,k]].map(([a,b])=>vec(u+a,v+b,side*x))
  for(let i=1;i<7;i++)face([points[0],points[i],points[i+1]],c)
 }
 plaque(1,342,314,65,24,5,16.1,rim)
 plaque(1,342,314,65,22,5,16.2,0x131416)
 plaque(1,345,319,59,15,3,16.3,0x333638)
 plaque(1,346,320,57,3,1,16.4,graphite)
 for(const side of [-1,1])for(const [u,v] of [[445,354],[470,335],[467,355]]){
  plaque(side,u-4,v-4,8,8,2,16.25,oxide);plaque(side,u-3,v-3,6,6,2,16.4,0x656462)
  plaque(side,u-2,v-1,4,2,.5,16.5,oxide)
 }
 finish()
 const slide=batch(root,'Wardbore-12 · fore-end',source)
 slide.loft([[137,337,374,14,6],[142,334,377,17.5,7],[151,334,377,18.5,7],[259,334,377,18.5,7],[268,335,376,17,7],[270,337,374,14,6]],0x3a3733,true)
 for(let i=0;i<11;i++){
  const u=151+i*9.6
  const rows=[[u,347,375,18,3],[u+1.6,345,378,20,3],[u+6,345,378,20,3],[u+7.6,347,375,18,3]]
  if(source)slide.loft(rows,0x433e39,true,[1.6,1.18,.94,.7,.62,.7,.94,1.18])
  else {
   // Omit the buried backs and end caps. Keep the groove silhouette.
   const contour=rows.map(([a,t,b,w])=>[[-w,t],[-w,b-2],[2-w,b],[w-2,b],[w,b-2],[w,t]].map(([x,v])=>vec(a,v,x)))
   for(let j=0;j<3;j++)for(let k=0;k<5;k++)
    slide.face([contour[j][k],contour[j][k+1],contour[j+1][k+1],contour[j+1][k]],0x433e39,[.62,1.04,.65][j],true)
   const [l,r]=[contour[1],contour[2]]
   for(const i of [0,5])slide.face([contour[0][i],l[i],r[i],contour[3][i]],0x51483e,1,true)
  }
 }
 const pump=slide.finish()
 const round=batch(root,'Wardbore-12 · reload prop',source)
 round.tube([[-22,5],[-21,6.7],[16,6.7]],0,0xae3226)
 round.tube([[15,7],[21,7],[22,8],[24,8]],0,0xb38a54)
 const shell=round.finish()
 shell.geometry.translate(0,-Y(0),-Z(0));shell.visible=false
 const spentHull=shell.clone()
 spentHull.name='Wardbore-12 · spent prop';root.add(spentHull)
 return {spentHull,tip:Z(43.72),bore:0,H:Y(299),end:Z(713),pump,shell}
}
