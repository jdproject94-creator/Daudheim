// The Ninth Horn, The Tor. World coordinates keep the bartender, the table
// animation and the exterior house builder on the same floor plane.
import * as T from './lib/three.module.min.js'
import {drinkingHorn as crest} from './eighth-horn.js'
import {hornPaint} from './horn-paint.js'
import {securityMonitor} from './tor-camera.js'
import {shelter,tableTop} from './gazebo.js'
import {guest} from './raben-guests.js'
import {raben} from './hands9.js'
const {PI,sin,cos,min,max,sqrt,floor}=Math,tau=PI*2,V=(...p)=>new T.Vector3(...p)
const dark=0x241d1d,oak=0x79503a,malt=0x946946,oakShade=0x473329,pine=0x604434
const ink=0x151719,iron=0x464847,brass=0xad8450,flax=0xc3b18d,cream=0xffdf93
const teal=0x2d3c3a,rust=0x813b2a,red=0x612725
const pints=[0x553122,0x493329,0x23211b,0x573123,0x263834,0x263b29]
const shades=[0x785039,0x614132,0x805638,0x683f30,0x80553b,0x50372f]
const glow=[[11.73,1.04,22.23,1.86],[11.12,2.08,18.4,2.65],[14.24,2.06,18.4,2.67],[16.34,2.22,21.39,2.22],[9.36,1.85,24.54,1.23],[15.41,.73,24.34,.86],[20.16,2.16,19.61,2.32],[20.2,2.18,25.46,2.63],[11.82,2.15,27.37,2.48],[16.48,2.21,28.42,1.93],[19.33,1.04,16.67,1.64],[21.91,1.56,22.51,1.73],[9.73,1.19,27.28,1.21],[15.41,.73,25.574,.86]]
function image(w,h,draw,repeat=false){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const g=c.getContext('2d')
 draw(g,w,h)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter
 tex.minFilter=T.NearestMipmapLinearFilter
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
function oakMap(rand){
 return image(256,64,(g,w,h)=>{
  g.fillStyle='#c9bbab';g.fillRect(0,0,w,h)
  const knots=[[37,17],[182,41],[92,56]]
  for(let j=0;j<850;j++){
   const x=rand()*w,y=rand()*h,len=3+rand()*60
   g.fillStyle=j%4?'#46281c':'#fff3d7'
   g.globalAlpha=.036+.26*rand()
   for(let i=0;i<len;i+=2){
    let v=y+1.4*sin((x+i)*.119+y*.44)
    for(const [a,b] of knots){
     const d=(x+i-a)/21,k=(y-b)/7
     v+=13*k/(1+d*d+k*k*3)
    }
    g.fillRect((x+i)%w,floor(v)%h,2,1)
   }
  }
  for(const [x,y] of knots){
   for(let i=4;i>=1;i--){
    g.globalAlpha=.65;g.fillStyle=i%2?'#412311':'#b88c62'
    g.beginPath();g.ellipse(x,y,i*2.54,i*1.12,.033,0,tau);g.fill()
   }
  }
  for(let i=0;i<950;i++){
   g.globalAlpha=rand()*.41;g.fillStyle=i%2?'#332827':'#fbe4ba'
   g.fillRect(floor(rand()*w),floor(rand()*h),1+floor(rand()*4),1)
  }
 },true)
}
function worn(g,w,h,rand,n){
 for(let i=0;i<n;i++){
  g.fillStyle=i%4?'#281f1a38':'#edda9e4f'
  g.fillRect(floor(rand()*w),floor(rand()*h),1+rand()*4,1)
 }
}
function craft(root,rand,walls){
 let groups=new Map()
 // Single repeating scuff layer for the baked metal, enamel and seat vinyl.
 // Project in world metres so lamp shades and long pipe runs have equal grain.
 const scuffs=image(96,96,(g,w,h)=>{
  g.fillStyle='#e5dfdc';g.fillRect(0,0,w,h)
  for(let i=0;i<370;i++){
   const x=floor(w*rand()),y=floor(h*rand())
   g.fillStyle=i%3?'#23191730':'#fff5d888'
   g.fillRect(x,y,1+floor(rand()*4),1+floor(rand()*4))
   if(i%3===1)g.fillRect(x,y,1,2+floor(17*rand()))
  }
  worn(g,w,h,rand,2400)
 },true)
 const base=new T.MeshBasicMaterial({map:scuffs,vertexColors:true,side:T.DoubleSide})
 const timber=new T.MeshBasicMaterial({map:oakMap(rand),vertexColors:true,side:T.DoubleSide})
 const fire=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const lampTex=image(128,128,g=>{
  const d=g.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.043,.96],[.096,.48],[.26,.21],[.48,.077],[.78,.027],[1,0]])d.addColorStop(r,'rgba(255,255,255,'+a+')')
  g.fillStyle=d;g.fillRect(0,0,128,128)
 })
 const shadow=new T.MeshBasicMaterial({color:0x080303,map:lampTex,transparent:true,opacity:.76,side:T.DoubleSide,depthWrite:false})
 const sheen=new T.MeshBasicMaterial({color:0xff9837,map:lampTex,transparent:true,opacity:.46,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
 shadow.forceSinglePass=sheen.forceSinglePass=true
 const board=map=>new T.MeshBasicMaterial({map,side:T.DoubleSide})
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,8)
 const axis=V(0,1,0),pt=V(),normal=V(),mx=new T.Matrix4(),color=new T.Color(),rot=new T.Quaternion()
 function target(m){
  if(!groups.has(m))groups.set(m,{p:[],uv:[],idx:[],c:[]})
  return groups.get(m)
 }
 function shape(geo,x,y,z,w,h,d,tint,mat=base,q){
  const {p,uv,idx,c}=target(mat),off=p.length/3
  const pos=geo.attributes.position,n=geo.attributes.normal
  const tall=h>max(w,d)*1.35,along=d>w
  const spin=q||rot.identity()
  mx.compose(V(x,y,z),spin,V(w,h,d))
  color.set(tint)
  for(let i=0;i<pos.count;i++){
   pt.fromBufferAttribute(pos,i).applyMatrix4(mx)
   normal.fromBufferAttribute(n,i).applyQuaternion(spin)
   p.push(pt.x,pt.y,pt.z)
   const u=tall?pt.y:along?pt.z:pt.x,v=tall?pt.x+pt.z:pt.y+(along?pt.x:pt.z)
   if(mat===base)uv.push((pt.x-pt.z)*1.19+off*.13,(pt.y+.53*(pt.x+pt.z))*1.19+off*.034)
   else uv.push(u*.41+off*.13,v*1.43+off*.034)
   let local=0
   if(mat!==fire){
    for(const [lx,ly,lz,power] of glow){
     const a=lx-pt.x,b=ly-pt.y,f=lz-pt.z
     const dist=.14+a*a+b*b+f*f
     const face=max(0,(a*normal.x+b*normal.y+f*normal.z)/sqrt(dist))
     local+=power*(.29+.71*face)/(.81+dist*1.4)
    }
    local=1.4*local/(1.4+local)
    const ambient=(.16+.09*(normal.y+1)+.021*normal.z)*(.44+.56*min(1,pt.y))
    const edge=(.94+.09*rand())*(mat===base?1.13+.31*normal.y-.16*normal.x+.08*normal.z:1)
    c.push((ambient*.81+local*1.43)*color.r*edge,(ambient*.98+local*.91)*color.g*edge,(ambient*1.35+local*.52)*color.b*edge)
   }else c.push(color.r,color.g,color.b)
  }
  for(const i of geo.index.array)idx.push(off+i)
 }
 function box(x,y,z,w,h,d,col,m,angle=0){
  shape(cube,x,y,z,w,h,d,col,m,rot.setFromAxisAngle(axis,angle))
 }
 function wood(x,y,z,w,h,d,col=oak,angle=0){box(x,y,z,w,h,d,col,timber,angle)}
 function link(a,b,w,col,d=w,m=base,geo=cube){
  const delta=b.clone().sub(a),p=a.clone().lerp(b,.5)
  shape(geo,p.x,p.y,p.z,w,delta.length(),d,col,m,rot.setFromUnitVectors(axis,delta.normalize()))
 }
 function rod(a,b,r,col,m=base){link(a,b,r,col,r,m,tube)}
 const tubeKit=new Map()
 function cyl(x,y,z,r,h,col,top=r,m=base,segments=8){
  const ratio=Math.round(top/r*100)*.01,key=ratio+'/'+segments
  if(!tubeKit.has(key))tubeKit.set(key,new T.CylinderGeometry(ratio,1,1,segments))
  shape(tubeKit.get(key),x,y+h*.5,z,r,h,r,col,m)
 }
 function plaque(x,y,z,w,h,m,yaw=0,flat=false){
  const {p,uv,idx,c}=target(m.sheet||m),k=p.length/3
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const a=(u-.5)*w,b=(v-.5)*h
   p.push(x+cos(yaw)*a-(flat?sin(yaw)*b:0),y+(flat?0:b),z-sin(yaw)*a-(flat?cos(yaw)*b:0))
   if(m.sheet)uv.push(m.u+u*m.w,m.v+v*m.h)
   else uv.push(u,v)
   c.push(1,1,1)
  }
  idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 const flat=(x,y,z,w,d,m,yaw=0)=>plaque(x,y,z,w,d,m,yaw,true)
 function wall(x,z,w,d,h=1){
  walls.push({x,y:0,z,w,h,d,impactKind:"wood"})
  flat(x,.072,z,w*2.32,d*2.1,shadow)
 }
 // Match the centre convention of wood() and block up to the fixture top.
 function playerBounds(x,y,z,w,h,d){
  ;(walls.playerFixtures??=[]).push({x,y:0,z,w,h:y+h*.5,d})
 }
 const flares=[]
 function bulb(x,y,z,size,opacity=.56){
  const m=new T.SpriteMaterial({map:lampTex,depthWrite:false,blending:T.AdditiveBlending,color:0xff9131,opacity})
  const o=new T.Sprite(m);o.position.set(x,y,z);o.scale.setScalar(size)
  flares.push([m,opacity]);root.add(o)
 }
 // Bake movable fittings separately, retaining their authored lighting and materials.
 function articulated(node,draw){
  const fixed=groups
  groups=new Map()
  draw()
  finish(node)
  groups=fixed
  root.add(node)
 }
 function finish(parent=root){
  for(const [m,b] of groups){
   const geo=new T.BufferGeometry()
   for(const [n,data,width] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])geo.setAttribute(n,new T.Float32BufferAttribute(data,width))
   geo.setIndex(b.idx)
   if(parent!==root)geo.translate(-parent.position.x,-parent.position.y,-parent.position.z)
   geo.computeBoundingSphere()
   const mesh=new T.Mesh(geo,m);mesh.name='The Ninth Horn • fittings';parent.add(mesh)
  }
  groups.clear()
 }
 return {box,wood,rod,link,cyl,plaque,flat,wall,playerBounds,bulb,finish,articulated,board,timber,fire,shadow,sheen,flares}
}

function bottle(k,x,y,z,c,h,band,rich=false){
 const {cyl,box,fire}=k,r=h*.127
 const n=rich?10:6
 const tube=(start,len,a,b,col)=>cyl(x,y+start*h,z,a*r,len*h,col,b*r,undefined,n)
 tube(0,.62,1,1,c);tube(.619,.12,1,.46,c);tube(.738,.231,.46,.465,c)
 tube(.964,.036,.55,.55,dark);tube(.39,.071,1.04,1.04,band)
 box(x,y+h*.398,z+r*.892,r*1.37,.256*h,.014,band)
 if(rich){
  tube(.007,.045,1.017,1.012,oakShade)
  tube(.744,.085,.499,.5,brass)
  tube(.977,.019,.542,.542,malt)
  box(x-.73*r,y+h*.483,z+.683*r,.003,h*.263,.003,0xc38d57,fire)
  box(x-.28*r,y+h*.881,z+.387*r,.0025,h*.15,.003,0xffbb5f,fire)
  box(x,y+h*.412,z+r+.005,1.12*r,.099*h,.004,teal)
 }
}
function oilLamp(k,x,y,z){
 const {cyl,bulb,rod,fire,flat,sheen,shadow}=k
 flat(x,y+.002,z,.54,.42,shadow)
 cyl(x,y,z,.093,.034,iron,.102)
 cyl(x,y+.034,z,.102,.041,brass,.065)
 cyl(x,y+.075,z,.078,.046,ink,.081)
 cyl(x,y+.121,z,.071,.174,0xffb142,.062,fire)
 cyl(x,y+.296,z,.089,.023,dark,.089)
 cyl(x,y+.316,z,.092,.043,brass,.052)
 cyl(x,y+.36,z,.051,.035,iron)
 for(let i=0;i<4;i++){
  const a=i*PI/2+PI/4
  rod(V(x+.081*sin(a),y+.113,z+.081*cos(a)),V(x+.071*sin(a),y+.3,z+.071*cos(a)),.005,iron)
 }
 for(const s of [-1,1]){
  rod(V(x+s*.096,y+.332,z),V(x+s*.068,y+.494,z),.007,ink)
  rod(V(x+s*.068,y+.494,z),V(x,y+.527,z),.007,ink)
 }
 flat(x,y+.003,z,1.07,.91,sheen)
 bulb(x,y+.216,z+.073,1.16,.61)
}
function structure(k,art,cells){
 const {wood,box,link,rod,flat,plaque,fire,cyl,sheen,bulb}=k
 // Soot-dark roof boards, paired iron rafters and a high pipe run. Nothing
 // hangs in the door lane; table pendants sit above the fixed furniture.
 for(let i=0;i<8;i++)wood(9.45+i*1.73,2.963,23,1.732,.083,13.81,i%2?0x3b3531:0x342d29)
 for(let i=0;i<6;i++){
  const x=8.91+i*2.64
  wood(x,2.787,23,.164,.241,13.826,dark)
  box(x,2.671,23,.23,.026,13.8,iron)
  for(const side of [-1,1]){
   const z=23+side*6.71
   k.playerBounds(x,1.396,z,.157,2.714,.164)
   wood(x,1.396,z,.157,2.714,.164,oakShade)
   link(V(x,2.18,z),V(x,2.743,z-side*.66),.097,iron,.121)
   box(x,2.71,z-side*.677,.245,.166,.174,rust)
   box(x,2.167,z,.193,.197,.19,iron)
  }
 }
 for(let j=0;j<5;j++)wood(15.5,2.887,16.57+j*3.21,13.801,.082,.113,oakShade)
 for(const z of [19.54,26.46]){
  rod(V(8.65,2.52,z),V(22.34,2.52,z),.056,iron)
  for(let i=0;i<6;i++){
   const x=8.91+i*2.64
   rod(V(x-.057,2.52,z),V(x+.057,2.52,z),.077,rust)
   box(x,2.613,z,.052,.172,.033,dark)
  }
 }
 // The lower sheet is painted in broad sections instead of hundreds of
 // separate boards. Open bays follow the same window reveals as the shell.
 for(let i=0;i<4;i++){
  const a=i*PI/2,c=cos(a),s=sin(a)
  const face=(u,d,y,w,h,m)=>plaque(15.5+u*c+d*s,y,23-u*s+d*c,w,h,m,a+PI)
  const beam=(u,d,y,w,h,b,col)=>wood(15.5+u*c+d*s,y,23-u*s+d*c,w,h,b,col,a)
  for(const side of [-1,1]){
   const open=i===3?(cells?1.82:1.53):0,span=6.91-open,at=side*(open+span/2)
   k.playerBounds(15.5+at*c+6.85*s,1.396,23-at*s+6.85*c,
    i%2?.18:span,2.7,i%2?span:.18)
   face(at,6.858,.491,span,.853,art.iron)
   beam(at,6.829,.953,span,.094,.121,oak)
   beam(at,6.829,.138,span,.137,.115,dark)
   face(side*5.82,6.895,1.843,2.118,1.78,art.plaster)
   face(side*(3.14+open)/2,6.895,1.843,3.14-open,1.78,art.plaster)
   face(side*3.947,6.895,2.581,1.626,.302,art.iron)
   for(const u of [3.141,4.757])beam(side*u,6.814,1.834,.09,1.78,.104,oakShade)
  }
 }
 // In the sliding-door recess the structural limewash shell used to be
 // exposed. Continue the interior finish on the shell side of the sliding
 // leaves (x=8.606), without obstructing the 1.68 m doorway or track.
 if(cells){
  const x=8.478,doorEdge=.84,edge=1.82,w=edge-doorEdge
  const crop=(tile,u,v,a,b)=>({...tile,u:tile.u+tile.w*u,v:tile.v+tile.h*v,w:tile.w*a,h:tile.h*b})
  for(const side of [-1,1]){
   const z=23+side*(edge+doorEdge)*.5
   plaque(x,.491,z,w,.853,crop(art.iron,.2,0,.47,1),PI/2)
   plaque(x,1.843,z,w,1.78,crop(art.plaster,.24,0,.48,1),PI/2)
  }
  // The original upper lintel stays exposed as timber; only its wall
  // backing receives the same grain and muted colour as adjoining panels.
  plaque(x,2.662,23,edge*2,.514,crop(art.plaster,0,.70,1,.30),PI/2)
 }
 // Heavy steel shades with an amber rim and a protected glass tube.
 for(const i of [1,2,3,6,7,8]){
  const [x,level,z]=glow[i],y=Math.max(2.209,level)
  rod(V(x,y+.128,z),V(x,2.933,z),.016,ink)
  cyl(x,y+.046,z,.262,.172,iron,.076)
  cyl(x,y+.055,z,.261,.021,brass)
  cyl(x,y+.037,z,.236,.015,cream,.229,fire)
  cyl(x,y-.091,z,.057,.128,0xffc369,.057,fire)
  cyl(x,y-.105,z,.072,.016,ink)
  for(const d of [-1,1])box(x+d*.063,y-.027,z,.012,.138,.019,iron)
  bulb(x,y-.033,z,1.79,.45);flat(x,.077,z,3.9,3.9,sheen)
 }
 flat(9.917,.083,23,1.89,2.58,art.textile,PI/2)
 flat(13.102,.085,20.377,1.48,4.85,art.textile,PI/2)
}
function counter(k,art,rand){
 const {wood,box,wall,rod,flat,plaque,cyl,fire,sheen}=k
 const x=13.53
 wall(x,18.387,6.26,.795,1.085)
 wood(x,.554,18.396,6.06,.97,.63,oakShade)
 for(let i=0;i<3;i++){
  const u=11.51+i*2.02
  plaque(u,.578,18.729,2.011,.796,art.counter)
  box(u-1.015,.57,18.736,.071,.899,.088,iron)
 }
 wood(x,.159,18.44,6.177,.158,.681,dark)
 wood(x,1.036,18.39,6.264,.089,.802,malt)
 box(x,.958,18.755,6.174,.128,.073,ink)
 box(x,.989,18.794,6.186,.02,.027,brass)
 rod(V(10.62,.297,18.96),V(16.47,.297,18.96),.026,iron)
 for(let j=0;j<5;j++){
  const u=10.734+j*1.39
  box(u,.295,18.85,.04,.041,.261,iron)
  // Occupied end stools already have a full-height seat collider.
  if(j>0&&j<4)wall(u,19.13,.44,.44,.814)
  // Salvaged swivels, worn leather cushions and a circular footrest.
  cyl(u,.065,19.13,.231,.053,iron,.178)
  cyl(u,.117,19.13,.074,.576,ink,.067)
  cyl(u,.287,19.13,.185,.027,brass)
  cyl(u,.66,19.13,.128,.092,iron,.244)
  cyl(u,.746,19.13,.254,.068,j%2?0x3b3831:red,.227)
  flat(u,1.085,18.604,.219,.219,art.coaster,.3-.61*rand())
 }
 flat(11.145,1.084,18.38,1.83,.79,sheen)
 flat(14.266,1.084,18.38,1.83,.79,sheen)
 // Deep niches frame Emil. Bottle rows and chipped labels share one atlas.
 // Only the loose bottles nearest the player need a full silhouette.
 k.playerBounds(13.361,1.824,16.554,6.85,1.84,.41)
 wood(13.361,1.824,16.41,6.85,1.84,.122,dark)
 for(const [u,w,bay] of [[10.405,1.04,1],[12.444,2.89,0],[15.373,2.82,1]]){
  const middle=bay===0
  // Use only as many rows/columns of the shared bottle atlas as fit this
  // opening in metres. A narrow bay no longer stretches a whole wide rack;
  // the single middle shelf uses one row, not three crushed together.
  const full=art['rack'+bay],height=middle?.559:1.435
  const uvH=full.h*(middle?1/3:1),uvW=Math.min(full.w,uvH*w/height)
  const rack={...full,u:full.u+(full.w-uvW)*.5,v:full.v+(middle?full.h/3:0),w:uvW,h:uvH}
  plaque(u,middle?1.349:1.806,16.496,w,height,rack)
  for(const y of middle?[1.048,1.642]:[1.048,1.529,2.01,2.489]){
   wood(u,y,16.572,w,.053,.212,oakShade)
   box(u,y+.021,16.673,w,.019,.03,brass)
  }
  for(const a of [-1,1])box(u+a*w/2,1.808,16.553,.065,1.55,.24,iron)
 }
 wood(12.45,2.116,16.63,2.923,.968,.103,ink)
 plaque(12.45,2.116,16.699,2.85,.867,art.crestPlate)
 box(12.45,2.607,16.704,3.04,.074,.199,iron)
 for(const s of [-1,1]){
  box(12.45+s*.69,2.552,16.754,1.24,.027,.041,0xffac58,fire)
  box(12.45+s*1.473,2.106,16.687,.067,.993,.092,brass)
 }
 // The menu hangs beside the taps, clear of the angled CCTV.
 wood(13.377,1.339,16.724,.411,.577,.06,dark)
 plaque(13.377,1.339,16.757,.388,.549,art.menu)
 // Steel service chase, parallel pipes and an oil-stained pressure dial.
 k.playerBounds(17.329,1.508,16.526,.901,2.656,.4)
 wood(17.329,1.617,16.402,.901,1.9,.153,oakShade)
 for(const s of [-1,1]){
  const u=17.345+s*.197
  rod(V(u,.18,16.554),V(u,2.86,16.554),.071,s<0?rust:iron)
  for(const y of [.45,1.64,2.295])cyl(u,y,16.554,.099,.135,ink)
 }
 box(17.351,1.89,16.614,.68,.302,.136,iron)
 for(const s of [-1,1]){
  const u=17.345+s*.197
  rod(V(u,1.89,16.68),V(u,1.89,16.732),.117,ink)
  rod(V(u,1.89,16.732),V(u,1.89,16.75),.093,flax)
  rod(V(u,1.89,16.753),V(u+s*.045,1.944,16.753),.009,red)
 }
 // Three draught taps, brass swan necks, porcelain handles, drip tray.
 box(14.518,1.101,18.399,.801,.038,.452,iron)
 for(let i=0;i<9;i++)box(14.204+i*.078,1.121,18.397,.027,.016,.356,brass)
 for(let i=0;i<3;i++){
  const u=14.281+i*.232
  cyl(u,1.107,18.268,.066,.071,brass)
  cyl(u,1.171,18.268,.042,.351,brass)
  rod(V(u,1.506,18.27),V(u,1.506,18.511),.033,brass)
  cyl(u,1.394,18.51,.024,.143,brass)
  cyl(u,1.531,18.477,.042,.108,i===0?cream:i===1?teal:red,.055)
 }
 oilLamp(k,10.713,1.081,18.266)
 for(let i=0;i<4;i++)bottle(k,15.44+i*.14,1.081,18.255+rand()*.184,pints[2+i],.323+.061*rand(),flax,true)
}

function table(k,x,z,home=false){
 const {wall,wood,box,link,timber}=k
 wall(x,z,1.79,1.2,.806)
 for(let i=0;i<4;i++){
  const v=z+(i-1.5)*.299
  wood(x,.768,v,1.808,.076,.296,shades[[2,4,1,3][i]])
 }
 for(const s of [-1,1]){
  box(x+s*.897,.746,z,.048,.109,1.204,iron)
  box(x,.738,z+s*.591,1.78,.081,.034,dark)
 }
 for(const s of [-1,1]){
  wood(x+s*.667,.675,z,.151,.127,1.12,oakShade)
  for(const p of [-1,1])wood(x+s*.667,.359,z+p*.407,.128,.61,.142,pine)
  wood(x+s*.667,.21,z,.096,.099,.89,oakShade)
  link(V(x+s*.482,.208,z),V(x+s*.042,.741,z),.086,oakShade,.094,timber)
 }
 wood(x,.21,z,1.414,.106,.134,oakShade)
 for(const s of home?[1]:[-1,1]){
  const v=z+s*1.05
  wall(x,v,1.754,.399,.495)
  for(const p of [-1,1]){
   box(x,.456,v+p*.1,1.77,.078,.192,p===1?red:0x542621)
   wood(x+p*.66,.238,v,.119,.374,.279,oakShade)
  }
 }
}

function booth(k,art,rand){
 const {wood,box,flat,plaque,wall,cyl,rod,shadow,sheen,bulb}=k
 table(k,12.3,22.58,true)
 const y=.806
 oilLamp(k,11.72,y,22.23)
 // Cork mats, menu and stamped brass currency.
 flat(12.56,y+.004,22.82,.187,.187,art.coaster,-.24)
 flat(11.815,y+.004,22.652,.197,.197,art.coaster,.418)
 flat(12.776,y+.004,22.295,.308,.394,art.note,.234)
 for(let i=0;i<9;i++){
  const x=12.876+.078*sin(i*2.39)*sqrt(i),z=22.609+.062*cos(i*2.39)*sqrt(i)
  const h=i===0?4:1
  flat(x-.007,y+.0024,z+.003,.103,.1,shadow)
  for(let j=0;j<h;j++){
   const f=y+.001+j*.006
   cyl(x,f,z,.024,.005,brass,.024,undefined,10)
   cyl(x,f+.005,z,.019,.001,0x986238)
   box(x,f+.006,z,.021,.001,.004,malt)
  }
 }
 for(const d of [.041,.044,.05]){
  for(let j=0;j<20;j++){
   if(rand()<.28)continue
   const a=tau*j/20
   box(12.031+d*sin(a),.807,22.302+d*cos(a),.012,.002,.006,oakShade,undefined,a)
  }
 }
 // Dice with painted pips, a matchbox and two scorched sticks.
 for(const [x,z] of [[11.69,22.869],[11.738,22.886]]){
  box(x,.827,z,.04,.04,.04,cream)
  for(let j=-1;j<=1;j++)box(x+j*.011,.8474,z+j*.011,.006,.002,.006,ink)
  for(const a of [-1,1])for(const b of [-1,1])box(x+.01*a,.827+b*.01,z+.0205,.005,.005,.002,ink)
 }
 box(11.901,.819,22.398,.138,.026,.084,rust,undefined,.41)
 flat(11.901,.834,22.398,.072,.071,art.coaster,.41)
 for(let i=0;i<2;i++){
  const a=V(11.601+i*.014,.811,22.55+i*.013)
  rod(a,V(11.669,.811,22.511+.016*i),.003,malt)
  cyl(a.x,.81,a.z,.004,.006,dark)
 }
 table(k,15.99,22.199)
 for(let j=0;j<4;j++){
  const x=15.52+.92*(j%2),z=21.847+.697*floor(j/2)
  flat(x,.812,z,.178,.178,art.coaster,j)
  if(j===2)bottle(k,x,.814,z,pints[2],.304,flax,true)
 }
 oilLamp(k,15.962,.806,22.128)
 // A converted field heater with an inset ceramic firebrick lining.
 const x=15.41,z=24.957
 wall(x,z,1.051,.953,2.22)
 for(const a of [-1,1])for(const b of [-1,1])box(x+a*.41,.178,z+b*.361,.144,.259,.125,iron)
 // An open shell with actual recessed firebrick, not a lantern decal over
 // a solid metal box. The two faces retain their original safety bars.
 for(const side of [-1,1])box(x+side*.46575,.847,z,.0795,1.113,.903,0x252828)
 box(x,.40125,z,.852,.2215,.903,0x252828)
 box(x,1.28375,z,.852,.2395,.903,0x252828)
 box(x,.838,z,.852,.652,.090,0x1e1b19)
 for(const s of [-1,1]){
  for(let j=0;j<5;j++)box(x+s*.505,.855,z+.16*(j-2),.074,.865,.062,iron)
  plaque(x,.838,z+s*.315,.852,.652,art.firebox,s>0?0:PI)
  for(const y of [.38,1.255])box(x,y,z+s*.46,.965,.135,.049,iron)
  for(let j=-3;j<=3;j++)box(x+j*.104,.845,z+s*.486,.024,.724,.048,ink)
  for(const y of [.452,1.219])for(const a of [-1,1])box(x+a*.441,y,z+s*.49,.044,.044,.024,brass)
  plaque(x,1.257,z+s*.49,.266,.073,art.serial,s>0?0:PI)
  for(const y of [.356,1.326])box(x,y,z+s*.49,.943,.016,.015,rust)
  box(x+.247,1.186,z+s*.504,.283,.029,.082,brass)
 }
 box(x,1.41,z,1.08,.109,.956,iron)
 cyl(x,1.464,z,.243,.048,ink)
 cyl(x,1.512,z,.20,.063,rust)
 for(const s of [-1,1]){
  for(const y of [.43,1.269]){
   box(x+s*.547,y,z,.034,.057,.858,ink)
   for(const a of [-1,1])box(x+s*.565,y,z+a*.382,.018,.03,.03,brass)
  }
  plaque(x+s*.547,.844,z,.639,.318,art.damper,s*PI/2)
 }
 cyl(x,1.456,z,.148,1.478,iron)
 for(const h of [1.603,2.292,2.813])cyl(x,h,z,.167,.071,dark)
 // Low, soft spill on the floor beside the firebox openings. No
 // camera-facing bloom plane crosses the heater or its silhouette.
 const emberSpill=sheen.clone();emberSpill.opacity=.19
 for(const s of [-1,1])flat(x,.092,z+s*.83,1.37,1.2,emberSpill)
 wood(16.538,.35,z,.907,.578,.758,pine)
 for(const u of [16.196,16.891])box(u,.355,z,.069,.605,.787,iron)
 for(let j=0;j<4;j++)rod(V(16.231+j*.214,.633,z-.37),V(16.231+j*.214,.633,z+.38),.101,oakShade)
 wall(16.556,z,.959,.78,.676)
 // A notice pinned to the wall over the bench.
 k.playerBounds(12.92,1.644,29.713,1.479,1.228,.075)
 wood(12.92,1.644,29.713,1.479,1.228,.075,pine)
 for(let j=0;j<2;j++){
  plaque(12.57+.674*j,1.641,29.661,.565,.832,j?art.menu:art.note,PI)
  box(12.57+.674*j,2.014,29.65,.031,.031,.044,brass)
 }
}
// Against the west panelling, between the door rug and the lamp-lit kegs.
// Use the room's existing oak, lamp bake and batches. Only the lid moves.
function testChest(k){
 const {wood,box,wall,cyl,rod,articulated,board,plaque,flat}=k
 const x=9.33,z=25.58,hinge=.595
 const seal=board(image(64,64,g=>{
  g.fillStyle='#28231c';g.fillRect(0,0,64,64)
  for(const [r,c] of [[30,'#a76c2c'],[28,'#fac469'],[24,'#482a18']]){
   g.fillStyle=c;g.beginPath();g.arc(32,32,r,0,tau);g.fill()
  }
  g.fillStyle='#ffda87';g.beginPath();g.moveTo(34,5)
  for(const [u,v] of [[46,5],[34,26],[48,26],[20,60],[28,38],[16,38]])g.lineTo(u,v)
  g.closePath();g.fill()
 }))
 const band=0x494749
 wall(x,z,.68,1.15,.76)
 wood(x,.302,z,.61,.494,1.08,dark)
 for(let i=0;i<3;i++){
  const y=.182+.15*i
  for(const s of [-1,1]){
   wood(x+.302*s,y,z,.042,.145,1.06,[pine,oakShade,oak][i])
   wood(x,y,z+.539*s,.65,.145,.029,[oakShade,oak,pine][i])
  }
 }
 for(const y of [.087,.567])box(x,y,z,.664,.055,1.126,band)
 for(const s of [-1,1]){
  const u=z+.393*s
  box(x,.328,u,.679,.465,.076,band)
  for(const y of [.162,.492])rod(V(x+.337,y,u),V(x+.349,y,u),.016,brass)
  rod(V(x-.32,hinge,u-.058),V(x-.32,hinge,u+.058),.021,iron)
 }
 box(x+.324,.32,z,.03,.269,.269,iron)
 plaque(x+.34,.32,z,.25,.25,seal,PI/2)
 // Dark felt tray and uneven piles of stamped chips, exposed on opening.
 box(x,.529,z,.59,.044,1.021,0x2a2420)
 for(let i=0;i<20;i++){
  const u=x+.146*sin(i*2.4),v=z+(i%10-4.5)*.095
  const h=.009+.028*(.5+.5*sin(i*6.9))
  cyl(u,.551,v,.041,h,brass)
  cyl(u,.551+h,v,.035,.002,0xe2af54)
 }
 const lid=new T.Group()
 lid.name='Ninth Horn • Orum chest lid'
 lid.position.set(x-.32,hinge,z)
 articulated(lid,()=>{
  wood(x,.65,z,.657,.11,1.125,oakShade)
  for(let j=-1;j<=1;j++)wood(x+j*.19,.722,z,.187,.039,1.086,j?pine:oak)
  for(const s of [-1,1]){
   box(x,.676,z+s*.393,.673,.158,.079,band)
   for(const d of [-1,1])cyl(x+d*.223,.755,z+s*.393,.015,.006,brass)
  }
  box(x+.341,.575,z,.032,.206,.089,iron)
  rod(V(x+.357,.512,z),V(x+.378,.512,z),.024,brass)
  flat(x,.743,z,.29,.29,seal,PI/2)
 })
 let opened=-Infinity
 const ready=t=>t<opened||t-opened>=1.65
 return {x,z,ready,open(t){opened=t},update(t){
  if(opened===-Infinity)return
  if(ready(t)){opened=-Infinity;lid.rotation.z=0;return}
  const f=min(1,(t-opened)/.32,(1.65-t+opened)/.39)
  lid.rotation.z=1.48*f*f*(3-2*f)
 }}
}

function commonRoom(root,k,art,rand){
 const {wall,wood,box,rod,link,timber,flat,plaque,cyl,shadow}=k
 // Leave an open stool beneath the sign and keep the main sightline to Emil.
 const patrons=[]
 function seat(index,x,z,angle,y=.495){
  const actor=guest(index,x,y,z,angle)
  patrons.push(actor);root.add(actor.root)
  wall(x,z,.553,.462,y+.884)
 }
 seat(0,10.734,19.13,PI-.38,.814)
 seat(2,16.294,19.13,PI-.18,.814)
 seat(3,15.53,21.149,.15)
 seat(4,16.45,23.249,PI+.106)
 for(const [x,z,side] of [[20.16,19.61,-1],[20.2,25.46,1],[11.82,27.37,-1]]){
  table(k,x,z)
  flat(x,.083,z,2.425,3.339,art.textile)
  oilLamp(k,x-.6*side,.806,z-.16)
  bottle(k,x-.263*side,.809,z+.118,pints[patrons.length%5],.335,flax,true)
  flat(x-.526*side,.813,z+.289,.258,.309,art.note,rand()*.473)
  if(z===27.37){
   for(const s of [-1,1]){
    const u=x+side*.43
    seat(s<0?10:11,u,z+s*1.05,(s===1?PI:0)+side*s*.138)
    flat(u+.179*s,.808,z+s*.46,.18,.18,art.coaster,rand())
   }
   for(let i=0;i<6;i++){
    const u=x+.256*side+.088*cos(i*2.4),v=z+.174*sin(i*2.4),a=i*.514
    box(u,.808+i*.002,v,.06,.002,.09,flax,undefined,a)
    box(u,.8092+i*.002,v,.044,.001,.074,i%2?red:teal,undefined,a)
   }
  }else{
   flat(x+.292*side,.815,z-.06,.805,.453,art.map,.127*side)
   box(x+.39*side,.829,z+.351,.303,.04,.121,iron,undefined,.04)
  }
 }
 // Awnings of carved oak over two open bays, with iron tie straps.
 for(const z of [18.542,24.682,28.85]){
  const x=18.014
  wall(x,z,.303,.303,2.7)
  wood(x,1.41,z,.235,2.74,.233,pine)
  for(const h of [.22,.353,2.092,2.4,2.54]){
   wood(x,h,z,.282,.132,.282,oak)
   box(x,h,z,.293,.071,.293,iron)
   for(const s of [-1,1])box(x+s*.146,h,z,.016,.035,.036,brass)
  }
  // The transverse knee braces land in a ceiling bearer instead of hanging
  // below the roof boards. It spans between the adjacent principal joists.
  wood((16.83+19.47)/2,2.865,z,2.64,.115,.16,oakShade)
  for(const s of [-1,1]){
   link(V(x,2.205,z),V(x+s*.596,2.835,z),.133,oakShade,.16,timber)
   link(V(x,2.205,z),V(x,2.778,z+s*.608),.133,oakShade,.16,timber)
  }
 }
 wood(18.014,2.683,23,.245,.21,13.757,oakShade)
 // Staved kegs under the east window. Bulge at the belly, blackened
 // hoops and stamped bung plugs on the lids.
 function keg(x,z,h){
  wall(x,z,.716,.712,h)
  cyl(x,.052,z,.319,h*.48+.021,pine,.398,timber,12)
  cyl(x,.073+h*.48,z,.398,h*.52,oak,.316,timber,12)
  cyl(x,.072+h,z,.288,.018,malt,.288,timber,12)
  cyl(x+.154,.089+h,z,.046,.017,dark)
  for(const f of [.041,.247,.69,.912]){
   let r=.333+.158*min(f,1-f)
   cyl(x,.072+f*h,z,r,.052,iron,r+(f>.5?-.006:.008),undefined,12)
  }
 }
 for(const [x,z,h] of [[19.331,16.693,.795],[20.155,16.71,.938],[20.942,16.737,.808],[21.83,16.767,1.06],[21.824,17.61,.893],[9.176,28.022,1.033],[9.16,27.193,.948],[9.91,28.486,.784]])keg(x,z,h)
 oilLamp(k,19.331,.886,16.693)
 oilLamp(k,9.16,1.039,27.193)
 // The painting is framed in dark stained oak, clear of the end rafter.
 // Keep its bottom edge above the existing shelf and its top below the iron
 // tie plate. No separate amber picture light or metal tray remains.
 const muralY=1.914,muralH=1.30,frameH=1.44,muralW=muralH*320/144,frameW=muralW+.20
 k.playerBounds(22.19,muralY,22.985,.22,frameH,frameW)
 wood(22.24,muralY,22.985,.112,frameH,frameW,0x32251f)
 plaque(22.172,muralY,22.985,muralW,muralH,art.mural,-PI/2)
 for(const y of [muralY-(muralH+.065)/2,muralY+(muralH+.065)/2]){
  wood(22.147,y,22.985,.14,.075,frameW,0x38271f)
  wood(22.072,y,22.985,.015,.018,muralW+.025,0x51382b)
 }
 for(const side of [-1,1]){
  wood(22.147,muralY,22.985+side*(frameW-.066)*.5,.14,frameH,.066,0x38271f)
  wood(22.072,muralY,22.985+side*(muralW+.018)*.5,.015,muralH,.018,0x51382b)
 }
 wood(22.031,1.135,22.52,.521,.091,2.446,malt)
 wall(22.034,22.52,.57,2.465,1.183)
 oilLamp(k,21.9,1.181,22.03)
 // Closed shutters on the rear wall, carved service numbers and a faded route plan.
 k.playerBounds(15.58,1.793,29.639,3.308,1.515,.124)
 wood(15.58,1.793,29.639,3.308,1.515,.124,oakShade)
 plaque(15.58,1.793,29.566,2.383,1.34,art.map,PI)
 for(const s of [-1,1])plaque(15.58+s*1.398,1.794,29.557,.295,.426,art.note,PI)
 return patrons
}
// Outside, submit the animated figures only when the conservatively
// expanded ray to their seat can pass through a window or the west door.
// Each wall has two 1.37 m panes at 27.8 per cent of its span.
function inView(cam,seat){
 const dx=cam.x-15.5,dz=cam.z-23
 if(Math.abs(dx)<=7.15&&Math.abs(dz)<=7.1)return true
 const rx=seat.x-cam.x,rz=seat.z-cam.z
 const a=Math.abs(dx)>7.15?(Math.sign(dx)*7.15-dx)/rx:0
 const b=Math.abs(dz)>7.1?(Math.sign(dz)*7.1-dz)/rz:0
 const side=a>b
 const x=Math.abs(side?dz+a*rz:dx+b*rx)
 const padding=.15+.65*max(a,b)*(1+Math.abs(side?rz/rx:rx/rz))
 if(side&&dx<0&&x<.84+padding)return true
 return Math.abs(x-(side?3.948:3.975))<.685+padding
}
// The blade hangs across the road sightline. Its two faces share one print.
function forecourt(root,k,rand,patrons,dynamic,seats){
 const {wood,box,link,rod,plaque,wall,bulb,board,fire}=k
 const tar=0x312f2a,steel=0x555654,rim=0x968776,gilt=0xb99157,oxide=0x85382b
 // Bolted sleeves on the existing posts. Leave the landing, fascia and
 // the 1.68 m opening clear under the sheet-metal hood.
 for(const s of [-1,1]){
  const u=23+s*.94
  wood(8.069,1.27,u,.037,2.46,.124,oxide)
  for(const y of [.26,2.26]){
   box(8.044,y,u,.036,.353,.157,steel)
   box(8.022,y+.161,u,.017,.029,.159,gilt)
   for(const a of [-1,1])box(8.019,y+a*.103,u,.022,.039,.039,rim)
  }
  box(7.209,2.571,23+s*1.16,.068,.152,.179,steel)
  box(7.147,2.576,23+s*1.16,.037,.052,.052,gilt)
 }
 box(7.181,2.592,23,.043,.123,2.96,tar)
 box(7.152,2.633,23,.024,.026,2.968,rim)
 box(7.159,2.561,23,.018,.033,2.93,oxide)
 // The canopy retains its frame and the existing wall lantern; the
 // redundant fluorescent-style strip fixture has been removed.
 const sign=board(image(224,180,(g,w,h)=>{
  const paint=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
  // Flaked enamel, folded steel corners and eight punch marks around
  // the old brass die. Keep chips and drip trails at texel scale.
  paint(0,0,w,h,'#252322')
  paint(3,3,218,174,'#95714b')
  paint(6,6,212,168,'#151817')
  paint(8,8,208,164,'#262622')
  paint(8,8,208,74,'#602621')
  paint(8,81,208,3,'#b18b55')
  for(let i=0;i<550;i++){
   const x=floor(rand()*w),y=floor(rand()*h)
   paint(x,y,1,2+floor(rand()*20),i%3?'#100f1222':'#ceb07d14')
  }
  for(const [r,c] of [[47,'#161615'],[44,'#a8844f'],[41,'#27231f'],[36,'#391917']]){
   g.fillStyle=c;g.beginPath();g.arc(112,47,r,0,tau);g.fill()
  }
  for(let i=0;i<8;i++){
   const a=tau*i/8
   paint(110+Math.round(sin(a)*38),45+Math.round(cos(a)*38),4,4,'#d2ab6c')
  }
  crest(g,112,49,36,false)
  for(const x of [18,163]){
   for(const y of [35,40,45])paint(x,y,43,2,'#ab7b4e')
   for(const y of [16,165]){
    const u=x===18?14:210
    paint(u-4,y-4,8,9,'#100f0f');paint(u-3,y-3,6,6,'#80644e')
    paint(u-2,y-3,4,2,'#c9ab76')
   }
  }
  g.textAlign='center'
  for(const [text,y,font] of [['THE NINTH',113,'bold 23px Georgia,serif'],['H O R N',158,'bold 49px Georgia,serif']]){
   g.font=font
   g.fillStyle='#0c0d0d';g.fillText(text,114,y+3,173)
   g.fillStyle='#edc98a';g.fillText(text,112,y,173)
  }
  worn(g,w,h,rand,1600)
 }))
 const z=25.47
 // Cut-down rail, with the web braced back to a plate on the gable.
 box(8.237,3.47,z,.136,1.085,.205,steel)
 box(7.089,3.913,z,2.441,.127,.06,tar)
 box(7.089,3.984,z,2.46,.035,.157,rim)
 box(7.089,3.846,z,2.46,.023,.156,steel)
 link(V(8.187,3.047,z),V(7.921,3.866,z),.083,steel)
 function drawSign(){
  for(const x of [6.35,7.53]){
   rod(V(x,3.515,z),V(x,3.926,z),.027,steel)
   for(const y of [3.639,3.813])box(x,y,z,.089,.063,.079,gilt)
  }
  wood(6.94,2.86,z,1.81,1.455,.129,tar)
  for(const d of [-1,1]){
   plaque(6.94,2.86,z+d*.071,1.76,1.414,sign,d===1?0:PI)
   box(6.94,2.86+d*.733,z,1.841,.041,.161,steel)
   box(6.94+d*.909,2.86,z,.044,1.413,.157,oxide)
  }
 }
 let blade
 if(dynamic){
  blade=new T.Group()
  blade.name='The Ninth Horn • hanging sign'
  blade.position.set(6.94,2.86,z)
  k.articulated(blade,drawSign)
 }else drawSign()
 // Bench circle on the square, with a clear lane from the bar to the road.
 const X=4.76,Z=18.36
 shelter(root,k,X,Z)
 wall(X,Z,1.19,1.19,.79)
 oilLamp(k,X,tableTop,Z)
 for(let i=0;i<3;i++){
  const a=.18+i*tau/3,x=X+1.09*sin(a),z=Z+1.09*cos(a)
  if(seats)seats.push({x,z,angle:a+PI,bar:root})
  else{
   const actor=guest(12+i,x,.468,z,a+PI)
   actor.outside=true;patrons.push(actor);root.add(actor.root)
  }
  wall(x,z,.488,.443,.468)
 }
 return blade
}

export function tavern(scene,walls,dynamic=false,seats=null,cells=false){
 const root=new T.Group()
 root.name='The Ninth Horn • The Tor'
 scene.add(root)
 let seed=213576
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const k=craft(root,rand,walls),artwork=hornPaint(k,image,rand)
 structure(k,artwork,cells);counter(k,artwork,rand);booth(k,artwork,rand)
 const patrons=commonRoom(root,k,artwork,rand)
 // The yard and its moving patrons remain visible when the bar is shut.
 const inside=cells?new T.Group():root,yard=cells?new T.Group():root
 function finishCell(parent){
  k.finish()
  for(const child of root.children.slice())parent.add(child)
 }
 if(cells)finishCell(inside)
 const blade=forecourt(root,k,rand,patrons,dynamic,seats)
 if(cells)finishCell(yard)
 const monitor=securityMonitor(root,k)
 const orumChest=testChest(k)
 k.finish()
 const ale=new T.Group()
 // The same room-space bottle remains on the counter after the opening.
 ale.name='Horn Helles'
 raben(ale)
 ale.scale.setScalar(.01);ale.rotation.y=.024
 ale.position.set(12.124,1.08515+.2292,18.604)
 root.add(ale)
 const heel=new T.Mesh(new T.PlaneGeometry(.32,.27),k.shadow.clone())
 heel.rotation.x=-PI/2
 root.add(heel)
 // One practical spills over the actor. All the fixtures and the other light
 // pools are baked into vertex colours, regardless of weather or time of day.
 const lamp=new T.PointLight(0xffb56f,2.85,4.95,1.92)
 lamp.position.set(12.41,2.199,18.802)
 if(cells){
  inside.name='Ninth Horn • taproom';yard.name='Ninth Horn • courtyard'
  for(const child of root.children.slice())inside.add(child)
  root.add(inside,yard)
 }
 root.add(lamp)
 function update(t,cam,opening=false,renderer,soft,clock,view){
  const pos=cam?.position||cam
  root.visible=!pos||Math.abs(pos.x-15.5)<34&&Math.abs(pos.z-23)<34
  if(!root.visible)return
  const animate=!pos||Math.abs(pos.x-15.5)<20&&Math.abs(pos.z-23)<20
  for(const actor of patrons){
   actor.root.visible=actor.outside||!pos||inView(pos,actor.root.position)
   if(animate&&actor.root.visible)actor.pose(t)
  }
  // Cast the contact directly onto the surface beneath the glass.
  heel.visible=ale.position.y<1.387
  if(heel.visible){
   heel.position.set(ale.position.x,ale.position.z<18.488?1.082:1.086,ale.position.z)
   heel.material.opacity=.84*(1-min(1,max(0,(ale.position.y-1.315)/.072)))
  }
  lamp.intensity=2.85+.083*sin(4.2*t)+.064*sin(13.16*t)
  for(let i=0;i<k.flares.length;i++){
   const [m,v]=k.flares[i]
   m.opacity=v*(.96+.038*sin(11*t+i)+.042*cos(7.356*t+i*1.25))
  }
  if(renderer)monitor(scene,cam,t,renderer,soft,clock,view)
 }
 return {root,update,ale,blade,orumChest,inside,yard}
}
