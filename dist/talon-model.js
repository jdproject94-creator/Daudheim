import {graphite,rifleFinish} from './rifle-finish.js'
// SP-Talon. Profiles are traced in left-elevation sheet coordinates [u,v].
// A single conversion puts every articulated surface on the same cm datum.
import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'

const scale=.11,axis=211
export const talonIronHeight=(250-axis)*scale
// Local socket on the painted right flank. The brass effect and its close-up
// both originate here, independent of the camera or the selected sight.
export const talonCaseSocket=[24*scale,(250-237)*scale,(435-550)*scale]
const ink=i=>()=>[i,255]
const side=(left,top,x,y,s=1,h=s)=>([,v,u])=>[x+s*(u-left),y+h*(v-top)]
const crown=([x,,u])=>[u-397,111+x*.54]
const band=[[-.73,1],[.73,1],[1,.62],[1,-.62],[.73,-1],[-.73,-1],[-1,-.62],[-1,.62]]
const circle=n=>Array.from({length:n},(_,i)=>{
 const a=Math.PI*(2*i+1)/n
 return [Math.sin(a),Math.cos(a)]
})
const round=circle(12)
const loop=(u,v,w,h=w,section=round)=>section.map(([x,y])=>[x*w,v+y*h,u])

// Keep seams hard and reuse each face's vertices within that face. The
// moving groups do not depend on their parent's transform or the renderer.
function batch(){
 const positions=[],indices=[],uv=[]
 function face(points,color){
  const start=positions.length/3,project=typeof color==='number'?ink(color):color
  for(const p of points){
   const [x,v,u]=p,[s,t]=project(p)
   positions.push(x*scale,(250-v)*scale,(u-550)*scale)
   uv.push((s+.5)/256,(t+.5)/256)
  }
  for(let i=2;i<points.length;i++)indices.push(start,start+i-1,start+i)
 }
 function bridge(first,last,paint){
  for(let i=0;i<first.length;i++){
   const j=(i+1)%first.length
   face([first[i],first[j],last[j],last[i]],Array.isArray(paint)?paint[i]:paint)
  }
 }
 function sweep(rows,paint,front,back){
  rows.slice(1).forEach((row,i)=>bridge(rows[i],row,paint))
  if(front!=null)face(rows[0].slice().reverse(),front)
  if(back!=null)face(rows.at(-1),back)
 }
 function profile(half,points,paint,edge=2,x=0,holes=[],inlays=[]){
  const start=positions.length/3
  const paths=[points,...holes,...inlays].map((outline,i)=>{
   const path=outline.map(([u,v])=>new T.Vector2(u,v))
   if(T.ShapeUtils.isClockWise(path)!==!!i)path.reverse()
   return path
  })
  const triangles=T.ShapeUtils.triangulateShape(paths[0],paths.slice(1)),verts=paths.flat()
  const pt=(p,d)=>[x+d*half,p.y,p.x]
  for(const d of [-1,1]){
   const tint=Array.isArray(paint)?paint[d<0?0:1]:paint
   for(const tri of triangles){
    const pts=tri.map(i=>pt(verts[i],d))
    face(d>0?pts:pts.reverse(),tint)
   }
  }
  for(const path of paths.slice(0,holes.length+1))bridge(path.map(p=>pt(p,-1)),path.map(p=>pt(p,1)),edge)
  return [start,positions.length/3]
 }
 function mesh(name,material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const m=new T.Mesh(g,material)
  m.name=name
  return m
 }
 return {face,bridge,sweep,profile,mesh}
}

// UV fields on the lower receiver. The flank is sampled at twice its
// usual density in two unused regions of the shared sheet.
const markings=[
 {word:'SP-TALON',x:0,y:201,w:48,h:7,v:262,top:0,bright:0xa7a59a},
 {word:'9x39mm',x:200,y:234,w:27,h:9,v:271,top:2,bright:0x868785}
]
function housing({sweep,profile,face},slide){
 const flank=side(398,213,0,0)
 // Stepped upper with four rolled strengthening ribs and a folded seam.
 const roof=[[-.86,1],[.86,1],[1,.79],[1,-.27],[.84,-.72],[.58,-1],[-.58,-1],[-.84,-.72],[-1,-.27],[-1,.79]]
 const section=(u,r)=>loop(u,236.8,r,r*.79,roof)
 sweep([section(399,18.8),section(402,20),section(574,20),section(585,14.5),section(587,13.9)],
  [1,4,flank,flank,6,crown,6,flank,flank,4],3,3)
 for(const u of [418,458,498,538]){
  // A full rib used to draw two bright vertical bars through the open port.
  const rim=(s,h)=>section(s,h).slice(2,9).map(([x,v,z])=>[x,Math.min(v,x>0&&u<471?223.55:244),z])
  const rails=[rim(u-3,19.7),rim(u-1.2,21.55),rim(u+1.1,21.55),rim(u+3,19.7)]
  for(let i=1;i<rails.length;i++){
   const a=rails[i-1],b=rails[i]
   for(let j=0;j<6;j++)face([a[j],a[j+1],b[j+1],b[j]],[2,4,6][i-1])
  }
 }
 const deck=[[399.5,250],[586.5,250],[586.5,279],[568,281],[558,291],[528,291],[528,279],[482,279],[480,310],[466,310],[399.5,284]]
 profile(16.5,deck,flank,2)
 // Fit the stamp flush to the metal on each flank. Reverse the UVs
 // on the far side so both inscriptions remain right-reading.
 const fields=markings.map(({w,h,v})=>[[436-w/2,v],[436+w/2,v],[436+w/2,v+h],[436-w/2,v+h]])
 profile(19,[[399,252],[515,252],[515,258],[493,258],[482,272],[472,272],[466,309],[399,284]],flank,3,0,[],fields)
 profile(20.4,[[400,248],[585,248],[587,251],[587,255],[400,255]],flank,3)
 fields.forEach((field,i)=>{
  const {x,y,w,v:top}=markings[i]
  for(const d of [-1,1]){
   const points=field.map(([u,v])=>[d*19,v,u])
   face(d===1?points:points.reverse(),([,v,u])=>[x+w-.5-2*d*(u-436),y-.5+2*(v-top)])
  }
 })
 // A dark inset, bevelled lip and independently shaded moving face.
 // Keep all three depth layers separate, including on the covered return.
 profile(.35,[[409,224],[466,224],[472,228],[472,251],[408,251]],0,1,20.7)
 slide.profile(.48,[[411,226],[465,226],[470,230],[470,249],[410,249]],side(408,224,159,231,.60,.80),3,21.8)
 profile(.8,[[471,224],[539,224],[539,250],[471,250]],flank,3,23.2)
 profile(.95,[[407,226],[410,223],[467,223],[472,228],[472,251],[407,251]],3,2,22.6,
  [[[410,227],[412,225],[466,225],[470,229],[470,249],[410,249]]])
 profile(.55,[[410,249.4],[471,249.4],[470,250.3],[411,250.3]],6,4,23.4)
 profile(.33,[[412,246],[469,246],[469,247],[412,247]],2,1,21.04)
 // Selector nub and its longer reverse lever.
 profile(2,[[535,269],[539,264],[555,257],[559,261],[544,274],[537,274]],side(535,257,85,80),1,-17.6)
 profile(2,[[469,263],[525,258],[541,259],[546,267],[538,274],[524,274],[467,267]],side(467,258,110,81),1,17.8)
 for(const d of [-1,1]){
  const hub=(x,r)=>round.map(([a,b])=>[d*x,268-b*r,541+a*r*d])
  sweep([hub(19,5.7),hub(21,5.7),hub(22,4.4)],3,null,side(541,268,144,56,.82))
 }
 // Heel, finger scallops, guard, curved trigger and paddle.
 const grip=side(526,277,190,100,.81,.61)
 profile(15,[[530,278],[580,278],[574,290],[573,303],[595,344],[601,365],
  [560,382],[552,380],[554,370],[552,361],[546,354],[545,343],[538,333],[537,320],[530,314]],grip,2)
 profile(8,[[477,276],[482,276],[482,306],[486,310],[523,310],[527,305],[527,276],[532,276],
  [532,313],[480,313],[477,309]],4,2)
 const range=profile(3.7,[[508,277],[515,277],[516,292],[511,302],[502,307],[509,297],[511,289]],4,2)
 profile(6,[[470,308],[476,308],[480,326],[476,327]],4,2)
 return {range,y:(250-277)*scale,z:(511-550)*scale}
}

function sights(frontSight,rearSight){
 // Both annuli are bored through, including the bevel at the camera
 // edge. Their axis and the blade tip share one datum, even during recoil.
 const iris=circle(16)
 function aperture({sweep,bridge},u,length,hole,rim){
  const r=(s,w)=>loop(u+s,axis,w/scale,w/scale,iris)
  const first=r(-length,hole),front=r(-length,rim-.055)
  const outer=r(1-length,rim),rear=r(length-1,rim)
  const lip=r(length,rim-.065),inner=r(length,hole+.025)
  sweep([front,outer,rear],3)
  bridge(rear,lip,[3,3,4,4,5,5,6,7,7,6,6,5,5,4,3,3])
  bridge(lip,inner,[2,3,3,3,4,4,5,5,5,5,5,4,3,3,2,2])
  bridge(inner,first,1);bridge(first,front,5)
 }
 aperture(frontSight,76,6.5,.96,1.14)
 frontSight.profile(6,[[66,236],[70,219.5],[81,219.5],[87,236]],side(66,219,211,175),3)
 const post=(v,w,d)=>band.map(([x,z])=>[w*x,v,76+d*z])
 frontSight.sweep([post(222,2.6,3.2),post(218,1.16,2),post(axis,1.16,2)],1,1,5)
 aperture(rearSight,557,6.2,.66,1.06)
 const foot=([x,v])=>[211+x,204+(v-217)]
 rearSight.sweep([loop(538,220,13,2.2,band),loop(544,220,16,2.2,band),loop(574,220,16,2.2,band)],
  [2,3,4,5,4,5,4,3],2,foot)
 // Low protective ears leave the outer edge of the dioptre clear.
 for(const d of [-1,1])rearSight.profile(2.5,[[541,220],[545,209],[552,206],[565,206],[572,211],[574,221]],
  side(541,206,177,172),4,d*13)
}
function forward({sweep,profile,face,bridge},handle){
 // Muzzle recess, rolled collars and checkered heat sleeve.
 const shell=[[56,15],[58,17.3],[63,17.3],[64,17.8],[91,17.8],[93,17.2],[190,17.2],
  [192,18],[224,18],[226,18.6],[235,18.6]].map(([u,w])=>loop(u,250,w))
 const silencer=side(56,231,0,123,.98,.92)
 sweep(shell,silencer)
 const inner=loop(56,250,6.5),dark=loop(68,250,6.5)
 bridge(inner,loop(56,250,8),6);bridge(loop(56,250,8),shell[0],4)
 bridge(dark,inner,0);face(dark.reverse(),0)
 // Ribbed furniture widens towards the lower receiver.
 const guard=[[232,250,20,22],[237,251,22,24],[329,251,22,24],[393,256,22.4,29],[400,256,21,29]]
 const sleeve=side(232,226,0,161,1,.79)
 sweep(guard.map(row=>loop(...row)),sleeve,3,2)
 const track=side(233,214,0,211,1,.78)
 sweep([loop(235,225,8,5.4),loop(240,225,10,5.5),loop(397,225,10,5.5)],track,3,3)
 profile(10.8,[[234,226],[236,220],[251,220],[253,229],[233,234]],track,4)
 profile(11,[[340,230],[340,220],[343,219],[399.5,219],[399.5,229]],track,4)
 // Outline the notch rather than covering the dark track with a solid cap.
 profile(4.2,[[267.5,218.45],[332,218.45],[333,213],[336,211],[343,211],[347,215],[347,226],[267.5,226]],0,2,-12)
 profile(.9,[[268,218],[331,218],[332,213],[335,210],[344,210],[348,214],[348,227],
  [267,227],[267,225],[344,225],[344,215],[342,213],[336,213],[334,220],[268,220]],4,3,-16.6)
 profile(.6,[[268.5,218.45],[331,218.45],[330,219.45],[268.5,219.45]],6,3,-17.3)
 // Offset handle tab, knurled paddle and its worn leading edge.
 handle.profile(12,[[275,220],[284,220],[285,224],[275,224]],4,3,-18)
 const paddle=(x,w,h)=>band.map(([a,b])=>[x,221-b*h,280+a*w])
 handle.sweep([paddle(-42,8.3,4.1),paddle(-40,9.5,5.4),paddle(-27,9.5,5.4),paddle(-25,7.8,4.7)],
  ([x,v])=>[174+x+42,215+v-221],side(270,215,175,193),2)
}
function butt({profile,sweep}){
 const poly=side(585,232,0,228,.66,.224)
 const rim=[[608,234],[615,234],[632,242],[650,246],[793,246],[794,343],[768,343],[642,284],[612,280]]
 const cut=[[659,264],[662,261],[689,261],[694,266],[694,285],[689,291],[660,279],[658,272]]
 const cut2=[[705,264],[709,261],[777,261],[781,265],[780,317],[764,329],[719,307],[713,300]]
 profile(11,rim,poly,2,0,[cut,cut2])
 // Half-round comb and worn tubular bracing wrap the through cutouts.
 const rolled=(u,v,w,h)=>loop(u,v,w,h,band)
 sweep([rolled(618,244,10,7.6),rolled(650,253,12,7.6),rolled(780,253,12,7.6),
  rolled(793,253,11.7,7.6)], [2,3,poly,5,4,5,poly,3],3,3)
 sweep([rolled(620,277,10,4),rolled(641,282,11.8,4),rolled(769,339.45,11.8,4),rolled(785,339.45,11,4)],
  [2,2,3,3,4,3,3,2],3,2)
 for(const [u,v,r] of [[650,268,4],[774,328,6]]){
  const hub=x=>round.map(([a,b])=>[x,v-b*r,u+a*r])
  sweep([hub(-12.5),hub(12.5)],2,side(u,v,196,181,4/r),side(u,v,196,181,4/r))
 }
 profile(13,[[792,245],[809,245],[812,251],[809,275],[808,311],[811,338],[808,344],[792,344]],poly,1)
 profile(14,[[585,232],[609,233],[618,245],[617,280],[585,280]],poly,3,0,
  [[[598,255],[601,252],[605,254],[607,268],[605,271],[599,271]]])
 const stem=v=>round.map(([a,b])=>[18+a*6.4,v,596+b*6.4])
 sweep([stem(282),stem(232)],4,3,5)
}
function magazine({sweep}){
 // The raised grooves and baseplate wrap the changing angle of the shell.
 const coords=new Map()
 const stations=[[279,436,0,28,13,0],[300,432,.14,29,14,17],[326,427,.21,29,14,38],
  [353,421,.26,30.5,14,58],[378,413,.32,31,14,78],[391,409,.34,31.5,14,89],
  [392,409,.34,32,15,90],[401,406,.34,32,15,97]]
 const bevel=band.map(([x,z])=>[x,z*.72+Math.sign(z)*.28])
 const rows=stations.map(([v,u,a,w,r,t])=>bevel.map(([x,z])=>{
  const p=[r*x,v+w*Math.sin(a)*z,u+w*Math.cos(a)*z]
  coords.set(p,[223+30*z,t]);return p
 }))
 const rib=p=>coords.get(p)
 sweep(rows.reverse(),[2,rib,rib,rib,2,rib,rib,rib],1,([x,,u])=>[224+x,222+(u-436)*.23])
}

let shared
function build(){
 const body=batch(),stock=batch(),bolt=batch(),action=batch(),mag=batch(),rear=batch()
 const shoe=housing(body,action)
 forward(body,bolt);sights(body,rear);magazine(mag);butt(stock)
 const atlas=makeAtlas(256)
 finish(atlas)
 const material=rifleFinish(atlas.texture(true))
 const receiver=body.mesh('SP-Talon',material)
 receiver.geometry.userData.shoe=shoe
 return {body:receiver,stock:stock.mesh('Folding stock',material),
  factory:rear.mesh('Aperture sight',material),
  bolt:bolt.mesh('Charging handle',material),action:action.mesh('Bolt carrier',material),mag:mag.mesh('Magazine',material)}
}
export function talonModel(root){
 const parts={}
 for(const [key,mesh] of Object.entries(shared??=build()))root.add(parts[key]=mesh.clone())
 return parts
}

// A nearest-filter atlas shared across every instance and all parts.
// Large islands carry oil mottling and edge chips. The die-stamp is painted
// last so neither the random wear nor the reverse flank obscures lettering.
function finish({rect:r,pixel:p,line:l,data}){
 const [voids,black,ink,rubber,iron,steel,wear,edge,light,grip,red]=graphite
 const rows=(x,y,w,...colors)=>colors.forEach((c,j)=>r(x,y+j,w,1,c))
 const cols=(x,y,h,...colors)=>colors.forEach((c,j)=>r(x+j,y,1,h,c))
 function fastener(x,y,R){
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
   const d=Math.hypot(i,j),up=i+j<0
   if(d<R+.45)p(x+i,y+j,d>R-.6?(up?black:iron):d>R-1.65?(up?wear:rubber):ink)
  }
  l(x-R+1,y,x+R-1,y,black)
 }
 r(0,0,256,256,iron)
 // Stamped cover and folded lower. The aft seam and underside collect dirt.
 r(0,0,190,36,steel)
 rows(0,7,190,wear,light,edge,wear)
 rows(0,31,190,steel,iron,rubber,ink,edge,wear,steel,iron,rubber,black,ink,iron)
 rows(73,61,117,rubber,ink,black,ink,iron)
 cols(0,0,75,black,steel,edge,steel,iron)
 cols(182,5,60,steel,edge,wear,iron,ink,black)
 for(const u of [20,60,100,140]){
  cols(u-4,8,23,iron,rubber,iron,wear,edge,steel,iron,steel)
  cols(u-3,103,17,rubber,iron,wear,steel,iron,rubber)
  l(u-2,32,u+2,32,wear)
 }
 for(let i=0;i<5;i++)l(1,67+i,69,92+i,[ink,steel,edge,steel,ink][i])
 for(let i=0;i<3;i++)l(69+i,94,75+i,59,[edge,iron,ink][i])
 r(83,45,31,6,ink);rows(83,45,31,steel,wear,steel,iron,ink)
 r(0,99,189,23,steel)
 rows(0,104,189,edge,wear,steel);rows(0,116,189,steel,wear,edge)
 fastener(77,87,2);fastener(117,60,2);fastener(144,56,5)
 // Phosphated levers on their own islands. The faces meet at the pin.
 r(84,79,106,20,ink)
 for(let j=0;j<3;j++){
  l(89,87+j,105,80+j,[wear,iron,rubber][j])
  l(110,86+j,168,81+j,[wear,iron,rubber][j])
 }
 l(92,95,106,84,black);l(110,90,167,96,black)
 for(let x=96;x<104;x+=2)l(x,86-(x-96)/2,x+3,90-(x-96)/2,iron)
 for(let x=116;x<133;x+=3)l(x,87,x,90,rubber)
 // Heavy curved magazine shell with pressed stiffening ribs and foot.
 r(191,0,65,100,0x2b2d30)
 cols(193,0,96,black,iron,wear,steel,rubber,ink,ink)
 cols(247,0,97,iron,wear,ink,ink)
 cols(207,0,91,black,ink,steel,rubber,ink,black,iron)
 for(let y=16;y<87;y+=7){
  rows(199,y,43,ink,steel,rubber,black)
  rows(214,y+3,28,black)
  rows(216,y+3,8,iron,black)
  p(201,y+1,wear);p(214,y+1,wear)
 }
 rows(193,87,62,black,ink,black,wear,steel,iron,rubber,rubber,ink,black,steel)
 // Grip, dark magazine follower, and a recessed opening shutter.
 r(190,100,66,66,grip)
 for(let j=0;j<49;j++){
  const u=204+Math.round(j*.42)
  for(let i=0;i<21;i++)p(u+i,112+j,(i+j)%3===0?0x32302e:0x201f1e)
  p(u-1,112+j,black);p(u+21,112+j,iron)
 }
 l(213,163,250,153,wear);l(211,162,248,152,black)
 r(206,214,36,17,ink);r(211,217,26,11,black);r(222,216,5,12,rubber)
 cols(222,217,10,black,iron,steel,rubber,ink)
 r(159,230,40,23,ink)
 rows(159,232,40,black,wear,steel,iron,rubber)
 rows(159,246,40,rubber,iron,steel,black)
 cols(162,236,12,steel,wear,ink,black)
 rows(172,237,14,black,voids,iron)
 l(169,242,185,242,0x3c3f40);l(168,244,174,244,0x363536)
 // Suppressor, with cross-hatching restricted to the central heat sleeve.
 r(0,123,179,37,steel)
 rows(0,127,178,wear,edge,wear,steel)
 rows(0,149,178,iron,rubber,rubber,rubber,ink,ink,iron,iron,ink)
 for(let j=0;j<37;j++)for(let i=36;i<=131;i++)
  p(i,123+j,(i+j)%4===0?0x3b3d3e:(i-j)%4===0?0x212225:0x2d2e30)
 // Heat staining rolls away from the collars into the checkering.
 for(const [x,d] of [[36,1],[131,-1]]){
  for(const [i,c] of [0x222426,0x323134,0x493e33,0x54473b,0x302e2d,0x2a2c31].entries())r(x+i*d,124,1,34,c)
 }
 for(const x of [0,5,34,131,165,172])cols(x,124,34,ink,wear,steel,rubber)
 // Ribbed polymer with a dark cutout and a clear separation at each ferrule.
 r(0,160,171,49,rubber)
 for(let i=5;i<161;i+=4)cols(i,161,47,black,0x28292a,0x434445,0x313234)
 rows(0,160,169,black,ink,iron);rows(0,206,169,rubber,ink,black)
 for(const x of [0,159,165])cols(x,161,47,ink,rubber,iron,steel,ink)
 r(73,164,15,7,iron);r(74,164,13,6,ink);r(75,165,11,4,voids)
 r(0,211,171,16,steel)
 rows(0,214,171,edge,wear,steel,iron,iron,rubber,rubber,ink,black)
 for(const x of [2,15,105])cols(x,214,12,ink,wear,steel)
 // Hood and front base rivet, sight protectors, rear scale, handle serrations.
 r(176,171,57,19,iron)
 rows(176,172,57,wear,edge,steel)
 fastener(217,183,3);fastener(196,181,4)
 r(193,202,36,10,ink);rows(194,202,34,edge,steel,iron,rubber,ink)
 for(const x of [207,211,215])r(x,205,1,2,wear)
 r(174,193,22,12,ink)
 rows(174,193,22,steel,edge,iron)
 for(let x=177;x<195;x+=3)r(x,196,1,7,iron)
 rows(174,209,18,wear,edge,steel,iron,rubber,ink,black,rubber,iron,ink,black)
 // Folding stock with a worn cheek line, pivot and a rubber heel.
 r(0,227,152,27,rubber)
 rows(0,230,150,steel,wear,iron,rubber,ink)
 cols(136,229,23,ink,black,steel,iron,rubber,rubber,ink)
 cols(4,229,11,ink,steel,wear,ink,black)
 cols(19,231,9,black,ink,rubber)
 rows(21,234,112,rubber,ink,rubber)
 for(let i=231;i<253;i+=2)r(141,i,7,1,ink)
 // Work in linear space. Contact shadows and dark oil stay in recessed
 // channels while worn outside corners catch the moving light.
 function stain(x,y,w,h,gain,warm=0){
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
   const k=(j*256+i)*4
   data[k]=Math.round(data[k]*(gain+warm))
   data[k+1]=Math.round(data[k+1]*gain)
   data[k+2]=Math.round(data[k+2]*(gain-warm))
  }
 }
 stain(1,0,187,32,.81,-.046)
 stain(2,28,183,5,.73)
 stain(0,40,190,39,.56,-.039)
 stain(0,79,82,18,.56,-.039)
 stain(0,42,185,3,.69)
 stain(0,99,190,23,.7,-.04)
 for(const x of [20,60,100,140]){
  stain(x-6,9,4,23,.60)
  stain(x+2,10,3,22,.73)
  stain(x-5,101,3,18,.62)
 }
 stain(0,123,34,36,.67,.04)
 stain(0,124,6,34,.51)
 stain(37,147,94,11,.73)
 stain(133,123,40,36,.78,-.036)
 stain(6,161,153,6,.7)
 stain(6,192,153,16,.63)
 stain(6,170,9,23,.72)
 stain(146,163,15,43,.64)
 stain(0,211,167,15,.69,-.034)
 stain(193,0,61,18,.55)
 stain(220,84,30,12,.76)
 stain(0,231,150,23,.66)
 stain(193,101,60,15,.71)
 // A recessed paint dot and a narrow witness line in the pivot.
 fastener(166,46,3)
 r(165,44,3,5,red);r(164,45,5,3,red);r(165,45,2,1,0xbd6646)
 l(143,57,146,54,black);l(143,56,146,53,0x968d77)
 // Correlated low-contrast patina, fixed independently of game RNG.
 let seed=77
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<255;y+=4)for(let x=0;x<256;x+=4){
  const oil=.88+random()*.24
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const k=4*(x+i+256*(y+j)),value=oil*(.93+.13*random())
   for(let c=0;c<3;c++)data[k+c]=Math.min(255,data[k+c]*value)
  }
 }
 // Thin scuffs have a direction and collect around raised lips. Keep
 // the planes between them quiet, especially around the lettering.
 function scuffs(x,y,w,h,count,color,slant=0){
  for(let i=0;i<count;i++){
   const u=x+Math.floor(w*random()),v=y+Math.floor(h*random())
   l(u,v,u+Math.floor(4*random()),v+slant,color)
  }
 }
 for(const x of [20,60,100,140]){
  scuffs(x-4,14,7,13,3,0x4c4d4d,-1)
  scuffs(x-5,29,7,3,3,0x292726)
 }
 scuffs(5,40,174,2,13,0x67665e)
 scuffs(14,36,146,1,7,0x8d877b)
 scuffs(194,68,3,24,5,0x625d50,-1)
 scuffs(195,90,51,4,10,0x535250)
 scuffs(245,19,2,62,12,0x494843,-1)
 scuffs(5,140,1,15,4,0x756c59)
 scuffs(131,127,5,20,6,0x726959)
 scuffs(3,162,7,35,5,0x55534c)
 scuffs(18,231,105,1,7,0x414344)
 for(let i=0;i<31;i++){
  const u=4+Math.floor(175*random()),v=[11,30,35,104,116][Math.floor(5*random())]
  l(u,v,u+Math.floor(random()*4),v+Math.round(random()*2)-1,i%5===0?wear:0x505154)
 }
 // Each stroke has an oxidised upper wall and a worn lower lip.
 // Keep the grain of the steel visible between strokes.
 const type={S:[15,16,16,14,1,1,30],P:[30,17,17,30,16,16,16],'-':[0,0,0,14,0,0,0],
  T:[31,4,4,4,4,4,4],A:[14,17,17,31,17,17,17],L:[16,16,16,16,16,16,31],
  O:[14,17,17,17,17,17,14],N:[17,25,25,21,19,19,17],
  '9':[7,5,7,1,7],'3':[7,1,7,1,7],x:[0,5,2,5,0],m:[0,31,21,21,21]}
 for(const {word,x,y,w,h,v:row,top,bright} of markings){
  const mask=new Uint8Array(w*h)
  let column=0
  for(const c of word){
   const width='9x3'.includes(c)?3:5
   type[c].forEach((bits,j)=>{
    for(let i=0;i<width;i++)if(bits&(1<<(width-1-i)))mask[(top+j)*w+column+i]=1
   })
   column+=width+1
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=x+2*i,v=y+2*j,k=j*w+i
   if(!mask[k]){
    const source=4*(38-Math.floor(w/2)+i+256*(row-213+j))
    for(const off of [0,1,256,257])data.copyWithin(4*(u+256*v+off),source,source+4)
    continue
   }
   const above=mask[k-w],left=i&&mask[k-1]
   p(u,v,above&&left?ink:voids)
   p(u+1,v,above?wear:black)
   p(u,v+1,left?wear:black)
   p(u+1,v+1,random()>.26?bright:edge)
   if(!mask[k+w]&&left)p(u,v+1,edge)
  }
 }
 graphite.forEach((color,i)=>p(i,255,color))
}
