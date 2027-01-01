import {hornExterior} from './horn-exterior.js'
import {timberStock} from './dispatch-timber.js'
import {dispatchHall} from './dispatch.js'
import {lodgePoint} from './hunt-layout.js'
import {huntingCamp} from './hunting-camp.js'
import {oldSurfaces} from './patina.js'
import {hallPrint} from './feast-print.js'
import {rafters,frontPorch} from './feast-fittings.js'
import {feastHall} from './feast-hall.js'
import {finishSteps} from './loading-steps.js'
import {propAtlas,sceneryGrid,repeatedProps,batchHalos} from './scenery.js'
import {barracks} from './barracks.js'
import {torWorks} from './tor-works.js'
import {mythSites} from './myth-mesh.js'
import {brush,blockMap} from './pigment.js'
import {campRange} from './ranging.js'
import {setHearthClock,campLight} from './hearth.js'
import {flutter} from './standards.js'
import {signshop} from './signwork.js'
import {lodges} from './lodges.js'
import {outposts} from './outposts.js'
import {frontier} from './frontier.js'
import * as T from './lib/three.module.min.js'

// Village. Dimensions in metres. Local +Z is the street facade.
export const dwellings=[
  [-14.7,21,14,12.2,3.67,4.56,1,0x998374,0x344945,'Feast Hall'],
  [15.5,23,14.2,14.3,3.08,5.38,0,0x8e8171,0x572924,'The Ninth Horn'],
  [-13,0,12.4,9.6,3.56,4.28,0,0xf5ead1,0x935138,'Tor infirmary'],
  [13,0,10.7,8.2,3.36,3.54,2,0xd8c3a0,0x5c6e64,'Cooper’s workshop'],
  [-13,-21,10.2,8.6,3.09,4.02,1,0xc2cda9,0x3e5351,'Forester’s cottage'],
  [13,-21,12.8,9.4,3.66,4.16,0,0xcabab3,0xa3442d,'Pump supervisor’s house'],
  [-30,-16,9.15,8.5,3.2,3.67,1,0xd4d5c2,0x274e4d,'Joiner’s house'],
  [30,-17,11.86,9.4,3.41,4.21,0,0xe0cba9,0x855739,'Linen house'],
  [-30,16,10.48,9.8,3.08,4.36,0,0xd9ba97,0x6e3638,'Draugr lodging'],
  [30,12,8.79,8.47,3.21,3.71,1,0xe3dbc3,0x4b544b,'Survey office'],
  [-18.6,36,10,26,3.8,3.6,0,0,0,'Longhouse Logistics'],
  [14,41,9,9.36,3.12,4.08,0,0xd7dacc,0x325046,'South watch barracks']
 ]
export function buildVillage(...args){return finishSteps(villageSteps(...args))}
export function* villageSteps(scene,ruins,parts=null,footStairs=null,cells=false){
 const {PI,cos,sin,hypot,sqrt,min,max,abs,floor,ceil}=Math,H=PI/2,F=2*PI
 const root=new T.Group(),walls=[],rooms=[],lights=[],chimneys=[]
 let bins=new Map(),feast,feastInk
 root.name='The Tor • Oberdorf';scene.add(root)
 let freight,barracksTick,hallTick,seed=14269
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const range=(a,b)=>a+rand()*(b-a),pick=l=>l[floor(rand()*l.length)]
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const c=new T.Color(),clamp=x=>max(0,min(1,x))
 const canvas=(w,h,draw,repeat=true)=>{
  const node=document.createElement('canvas');node.width=w;node.height=h
  draw(node.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(node)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
  return tex
 }
 // Layered periodic value noise, independent of map geometry.
 const N=512,noise=new Float32Array(N*N)
 for(let f=4,amp=1;f<=256;f*=2,amp*=.68){
  const grid=Float32Array.from({length:f*f},()=>rand()-.5)
  const val=(x,y)=>grid[(x%f)+(y%f)*f]
  for(let i=0;i<N;i++){
   const a=i*f/N,y=floor(a),d=a-y,t=d*d*(3-2*d)
   for(let j=0;j<N;j++){
    const b=j*f/N,x=floor(b),s=b-x,u=s*s*(3-2*s)
    noise[i*N+j]+=amp*((1-u)*(val(x,y)*(1-t)+val(x,y+1)*t)+u*(val(x+1,y)*(1-t)+val(x+1,y+1)*t))
   }
  }
 }
 function tex(size,draw,detail){
  const map=canvas(N,N,(g,w,h)=>{
   const im=g.createImageData(w,h),b=im.data
   for(let i=0;i<w*h;i++){
    const id=4*i,n=noise[i],grain=rand()-.5
    const tint=draw(i%w,floor(i/w),n,noise[(i+95472)%noise.length],grain)
    b[id]=tint[0];b[id+1]=tint[1];b[id+2]=tint[2];b[id+3]=255
   }
   g.putImageData(im,0,0)
   detail?.(g)
  })
  // Lower pigment resolution only. Full size labels and silhouettes remain readable.
  blockMap(map,size===3.8||size===2.25?128:96)
  const m=new T.MeshLambertMaterial({map,vertexColors:true,flatShading:true,side:T.DoubleSide})
  m.userData.density=1/size;return m
 }
 const plain=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const decay=(g,count,vertical=false)=>{
  for(let i=0;i<count;i++){
   const x=rand()*N,y=rand()*N,l=range(2,155)
   g.fillStyle=pick(['#120e0a37','#32261d53','#d5c1a329'])
   g.fillRect(x,y,vertical?rand()*1.7:l,vertical?l:rand()*1.7)
  }
 }
 const wood=tex(2.7,(x,y,n,m,k)=>{
  const split=Math.abs(sin(y*.071+n*.69+.32*sin(.035*x+1.8*m)))
  const t=168+64*n+29*m+26*k+11*sin(y*.47+n*8)-(split<.14?49:split<.23?-19:0)
  return [t,t*.93,t*.81]
 },g=>decay(g,1854))
 const metal=tex(2.8,(x,y,n,m,k)=>{
  const rust=clamp((n+.4*m+.24*k-.24)*6),t=177+29*m+24*n+28*k
  return [t-rust*28,t-rust*96,t-rust*132]
 },g=>decay(g,1260,true))
 const tin=tex(3.8,(x,y,n,m,k)=>{
  const u=x%16,rust=clamp((m+.47*n+.19*k-.17)*8)
  const t=136+21*n+23*m+33*k+22*cos(u*.39)+(u<2?31:u>13?-29:0)-(x%128<3?45:0)
  return [t+16*rust,t*1.026-rust*57,t*1.075-rust*92]
 },g=>{
  decay(g,780,true)
  for(let x=5;x<N;x+=48)for(let y=16;y<N;y+=130){
   g.fillStyle='#151611aa';g.fillRect(x,y,3,4);g.fillStyle='#aaa695';g.fillRect(x,y,2,2)
  }
 })
 // Weathered beavertail clay shingles. The overlapped scallops form a
 // regular stepped pattern even at the 96-pixel field texture scale.
 const shingles=new T.MeshLambertMaterial({map:canvas(128,128,g=>{
  const rect=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)}
  rect(0,0,128,128,'#332f2a')
  for(let i=0;i<=18;i++)for(let j=-1;j<16;j++){
   const x=8*j+4*(i%2),y=128-i*8,n=sin(346*(i%16)+72*j)
   const k=n<-.76?'#8c7972':n<-.31?'#c2a99b':n<.32?'#a59588':'#dcc2ae'
   rect(x,y,7,10,k);rect(x+1,y+10,5,1,k);rect(x+2,y+11,3,1,k)
   rect(x,y+3,1,6,'#3d322c91');rect(x+5,y+4,1,6,'#fff1d977')
   rect(x,y+4,7,1,'#51413b7c');rect(x+2,y+11,3,1,'#794f4099')
   if(n<-.78)rect(x+2,y+7,3,2,'#787747a3')
  }
 }),vertexColors:true,flatShading:true,side:T.DoubleSide})
 shingles.userData.density=.29
 const posters=canvas(256,336,g=>{
  const rect=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)}
  const label=(s,y,w,n,k)=>{g.fillStyle=k;g.font='900 '+n+'px sans-serif';g.textAlign='center';g.fillText(s,128,y,w)}
  const shape=(k,...p)=>{
   g.fillStyle=k;g.beginPath();g.moveTo(...p[0])
   for(const q of p.slice(1))g.lineTo(...q)
   g.closePath();g.fill()
  }
  const charcoal='#1e2d30',paper='#e6d7ad',oxide='#ac4b27'
  rect(0,0,256,336,paper);rect(7,7,242,322,charcoal);rect(10,10,236,316,paper)
  label('MESSEL    /    2042',33,209,20,charcoal)
  rect(15,41,226,169,'#63868a')
  g.fillStyle='#e99a55';g.beginPath();g.arc(127,117,69,0,F);g.fill()
  for(const side of [-1,1]){
   const x=side===-1?15:241
   shape('#b4b78a',[x,125],[x-side*39,101],[128,176],[128,198],[x,198])
   shape('#47594d',[x,156],[x-side*41,131],[128,186],[128,203],[x,200])
   shape(charcoal,[x,161],[128,197],[128,210],[x,210])
   for(let i=0;i<5;i++){
    const u=x-side*(i*9+9),v=97+12*i
    shape(charcoal,[u,v],[u+9,185],[u-9,185])
   }
  }
  shape('#172022',[127,46],[150,77],[164,185],[90,185],[104,77])
  shape('#35413e',[127,46],[127,185],[91,185],[104,77])
  shape(oxide,[121,183],[135,183],[174,210],[83,210])
  rect(122,157,12,24,oxide)
  label('CROSS THE THRESHOLD.',240,224,27,oxide)
  label('Become a Field Operative.',265,216,16,charcoal)
  label('Apply at Messel Pit.',285,221,18,charcoal)
  rect(16,295,224,24,oxide)
  label('FIELD REGISTRATION    /    18+',312,212,13,paper)
  for(let i=0;i<740;i++)rect(128+127*sin(i*748.2),168+167*cos(i*58.7),1+i%4,1,i%3?'#52352a55':'#f5ebc873')
 },false)
 posters.magFilter=T.NearestFilter;posters.minFilter=T.LinearMipmapLinearFilter
 const posterInk=new T.MeshLambertMaterial({map:posters,vertexColors:true,side:T.DoubleSide})
 yield 'Preparing masonry'
 const brick=tex(2.25,(x,y,n,m,k)=>{
  const row=floor(y/22),u=(x+(row%2)*27)%54,v=y%22
  if(u<3||v<3)return [64+20*n,60+30*m,56+28*k]
  const t=155+(u<6||v<6?31:0)+56*n+17*m+40*k+19*sin(floor((x+(row%2)*27)/54)+row*9)
  return [t,t*.62,t*.46]
 })
 const plaster=tex(3.8,(x,y,n,m,k)=>{
  const peel=n+.26*m+.17*k
  const t=198+44*n+23*m+k*46
  if(peel<-.4){
   const row=floor(y/18),gap=(x+(row%2)*26)%52<2||y%18<2
   return gap?[64,61,54]:[t*.81,t*.6,t*.51]
  }
  return peel<-.35?[112+k*39,103+k*36,89+k*42]:[t,t*.968,t*.868]
 },g=>{
  decay(g,550,true)
  for(let i=0;i<12;i++){
   g.beginPath();let x=rand()*512,y=rand()*512
   g.moveTo(x,y)
   for(let j=0;j<20;j++)g.lineTo(x+=range(-9,8),y+=range(0,9))
   g.strokeStyle='#2a23215f';g.lineWidth=range(.45,1.8);g.stroke()
  }
 })
 // Fresh lime panels in a kit of short, portable spruce sections. Keep the
 // peeling plaster material for the buildings beyond the settlement.
 const lime=tex(3.8,(x,y,n,m,k)=>{
  const tone=230+14*n+7*m+26*k+4*sin(y*.36+n)
  return [tone,tone*.971,tone*.892]
 })
 const fir=tex(2.25,(x,y,n,m,k)=>{
  const v=y+10*n+cos(.03*x),ring=sin(v*.88+.04*x)
  const t=211+n*34+13*m+25*k+ring*10+(v%51<2?-57:0)
  return [t,t*.831,t*.607]
 })
 const glass=tex(1.35,(x,y,n,m,k)=>{
  const t=171+64*n+52*m+24*k+14*sin(x*1.72)
  return [t,t,t]
 },g=>decay(g,1426,true))
 const fire=new T.MeshBasicMaterial({vertexColors:true,map:glass.map,side:T.DoubleSide})
 glass.userData.rainPane=fire.userData.rainPane=true
 fire.userData.density=1/1.35
 const lampTex=canvas(128,128,g=>{
  const grad=g.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.06,.78],[.22,.25],[.54,.067],[1,0]])grad.addColorStop(r,'rgba(255,255,255,'+a+')')
  g.fillStyle=grad;g.fillRect(0,0,128,128)
 },false)
 const shade=new T.MeshBasicMaterial({map:canvas(128,128,g=>{
  for(let i=1;i<=30;i++){g.fillStyle='#ffffff08';g.fillRect(i,i,128-i*2,128-i*2)}
 },false),transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide})
 shade.forceSinglePass=true
 // The Feast Hall's old broad baked floor wash works at eye level but
 // coats the whole room in a grey veil when projected from overhead.
 // Preserve the same plank geometry, first-person shade, actual roof
 // shadows and local contact/lantern pools. Only the full-room decal is
 // excluded from orthographic colour passes.
 const hallGroundShade=cells&&!parts?shade.clone():shade
 if(hallGroundShade!==shade){
  hallGroundShade.name='Feast Hall • first-person floor wash'
  hallGroundShade.forceSinglePass=true
  const key=shade.customProgramCacheKey(),prior=shade.onBeforeCompile
  hallGroundShade.customProgramCacheKey=()=>key+'-hall-ground-shadow'
  hallGroundShade.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer)
   shader.fragmentShader=shader.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,'$&\n if(isOrthographic)discard;')
  }
 }
 const stock=parts?[]:[timberStock(canvas,true),timberStock(canvas,false)]
 const atlas=parts?null:propAtlas([plain,wood,metal,tin,brick,plaster,shingles,...stock])
 const grid=sceneryGrid(),props=atlas&&repeatedProps(atlas.material)
 const replacement=oldSurfaces(canvas,{oak:wood,iron:metal,tin,stone:brick,plaster,shake:shingles,lime,fir})
 const oldAtlas=parts?null:propAtlas([plain,...replacement.values()])
 const oldProps=oldAtlas&&repeatedProps(oldAtlas.material)
 let freightAtlas,exteriorFinish,exteriorSection
 let fixed=!parts,role=null,legacy=false,scenery=true
 function historic(on){legacy=on}
 // New detail work has its own stream. It must never shift the seeded
 // layout, shutters, surface sampling or chimney positions downstream.
 function isolate(fn){
  const previous=seed
  try{fn()}finally{seed=previous}
 }
 function staticWorld(enabled){scenery=enabled;fixed=enabled&&!parts}
 function repeat(label,fn){
  const previous=role;role=label;fn();role=previous
 }
 // Bake local transforms into vertex buffers tessellated by material.
 let ox=0,oz=0,A=1,B=0,oriented=false
 function local(x,z,r,f){
  const cx=ox,cz=oz,a=A,b=B
  ox+=A*x+B*z;oz+=A*z-B*x;A=a*cos(r)-b*sin(r);B=b*cos(r)+a*sin(r)
  f()
  A=a;B=b;ox=cx;oz=cz
 }
 const world=(x,y,z)=>V(ox+x*A+z*B,y,oz+z*A-x*B)
 function bounds(x,y,z,w,h,d){
  const q=world(x,y,z)
  return {x:q.x,y,z:q.z,w:w*abs(A)+d*abs(B),d:d*abs(A)+w*abs(B),h}
 }
 function wall(x,y,z,w,h,d,m=wood){
  const b=bounds(x,y,z,w,h,d)
  b.impactKind=typeof m==="string"?m:m===metal||m===tin?'metal':m===brick||m===lime||m===plaster?'stone':m===glass?'glass':'wood'
  if(oriented)b.oriented={c:A,s:B,w,d}
  walls.push(b)
 }
 // Match the centre convention of box() and block up to the fixture top.
 function playerBounds(x,y,z,w,h,d){
  ;(walls.playerFixtures??=[]).push(bounds(x,0,z,w,y+h*.5,d))
 }

 function surface(points,col,m=plain,u,v,w,h){
  const age=legacy&&scenery
  const bank=age?oldAtlas:atlas
  if(age)m=replacement.get(m)??m
  const d=m.userData.density
  if(w===undefined){
   w=d?points[0].distanceTo(points[1])*d:1
   h=d?points[0].distanceTo(points.at(-1))*d:1
   u=d?rand():0;v=d?rand():0
  }
  // Resolve the local finish after sampling. The shell, impacts and every
  // subsequent random draw must agree with the unpainted village.
  const finish=exteriorFinish?.(exteriorSection,points,world,m,col,u,v,w,h)
  let tile=fixed&&!finish?bank.tiles.get(m):undefined
  const key=tile===undefined?finish?.mat??m:freightAtlas??bank.material
  let g=bins.get(key)
  if(!g){g={p:[],c:[],uv:[],i:[],plate:tile===undefined?null:[]};bins.set(key,g)}
  const j=g.p.length/3
  // Use the existing UV random draws so nearby props keep their placement.
  const timber=freightAtlas&&m===wood&&points.length===4
  const across=timber&&w>h
  if(timber){
   const width=Math.min(w,h)/d,length=Math.max(w,h)/d
   tile=bank.tiles.get(stock[col>=0xb00000?1:0])
   u=Math.floor(u*4)/4
   w=Math.max(1,Math.round(width/.24))/4
   h=length*1.13
  }
  c.set(finish?.tint??col)
  for(let n=0;n<points.length;n++){
   const {x,y,z}=points[n]
   g.p.push(ox+A*x+B*z,y,oz+A*z-B*x)
   const ao=m===lit||m===fire?1:.68+.32*clamp(y/.8)
   g.c.push(c.r*ao,c.g*ao,c.b*ao)
   if(g.plate)g.plate.push(tile)
   if(finish)g.uv.push(finish.uv[2*n],finish.uv[2*n+1])
   else if(across)g.uv.push(u+(n>=2?w:0),v+(n===1||n===2?h:0))
   else g.uv.push(u+(n===1||n===2?w:0),v+(n>=2?h:0))
  }
  g.i.push(j,j+1,j+2)
  if(points.length===4)g.i.push(j,j+2,j+3)
 }
 function rect(pos,U,Vv,col,m=plain,u,v,w,h){
  surface([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>pos.clone().addScaledVector(U,a*.5).addScaledVector(Vv,b*.5)),col,m,u,v,w,h)
 }
 function face(x,y,z,w,h,col,m){rect(V(x,y,z),V(w,0,0),V(0,h,0),col,m)}
 function flat(x,y,z,w,d,col,m){rect(V(x,y,z),V(w,0,0),V(0,0,-d),col,m)}
 function block(p,U,Y,Z,col,m=plain){
  const bank=legacy&&scenery?oldAtlas:atlas
  if(legacy&&scenery)m=replacement.get(m)??m
  if(fixed&&role&&bank.tiles.has(m)){
   const rotate=v=>V(A*v.x+B*v.z,v.y,A*v.z-B*v.x)
   ;(bank===oldAtlas?oldProps:props).block(role,world(p.x,p.y,p.z),rotate(U),rotate(Y),rotate(Z),col,bank.tiles.get(m),m.userData.density,rand)
   return
  }
  for(const s of [-1,1]){
   rect(p.clone().addScaledVector(Z,s*.5),U.clone().multiplyScalar(s),Y,col,m)
   rect(p.clone().addScaledVector(Y,s*.5),U,Z.clone().multiplyScalar(-s),col,m)
   rect(p.clone().addScaledVector(U,s*.5),Z.clone().multiplyScalar(-s),Y,col,m)
  }
 }
 function box(x,y,z,w,h,d,col,m){block(V(x,y,z),V(w,0,0),V(0,h,0),V(0,0,d),col,m)}
 const up=V(0,1,0)
 function beam(a,b,w,d,col,m){
  const along=b.clone().sub(a),v=along.clone().normalize()
  const normal=V().crossVectors(v,abs(v.y)>.98?V(0,0,-1):up).normalize()
  const cross=V().crossVectors(normal,v)
  block(a.clone().lerp(b,.5),along,cross.multiplyScalar(w),normal.multiplyScalar(d),col,m)
 }
 function pipe(a,b,r,col,m=plain,n=6,R=r,facets=10){
  // Keep the old placement sequence even when a tube has fewer sides.
  const sides=n;n=min(facets,10,sides)
  const v=b.clone().sub(a).normalize()
  const normal=V().crossVectors(v,abs(v.y)>.98?V(0,0,-1):up).normalize()
  const cross=V().crossVectors(normal,v)
  let p,q
  for(let j=0;j<=n;j++){
   const far=normal.clone().multiplyScalar(cos(j*F/n)).addScaledVector(cross,sin(j*F/n))
   const z=a.clone().addScaledVector(far,r),t=b.clone().addScaledVector(far,R)
   if(j)surface([p,z,t,q],col,m)
   p=z;q=t
  }
  if(m.userData.density)for(let j=n;j<sides;j++){rand();rand()}
 }
 // Static lights can share uniforms. The flashing beacon has its own tint.
 const halos=new Map(),fixedHalos=[]
 function halo(x,y,z,size,color=0xff9130,opacity=.37){
  const key=color+'_'+opacity
  if(!halos.has(key))halos.set(key,new T.SpriteMaterial({map:lampTex,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity}))
  const sprite=new T.Sprite(halos.get(key))
  sprite.position.copy(world(x,y,z));sprite.scale.setScalar(size);root.add(sprite)
  if(opacity!==1)fixedHalos.push(sprite)
  return sprite
 }
 const white=0xf8f6eb,worn=0x897362,tar=0x423d38,rust=0x99745d,grey=0x656963,dark=0x242827
 const messBoards=[0x583d2b,0x624c3c,0x735438,0x594336,0x503c33]
 const planks=[0x947e68,0xbeb095,0xa18f81,0xb39777,0x796552]
 const {plaque,label,pennant,ink:stencil}=signshop({canvas,surface,rect,beam,metal,wood})
 const spill=new T.MeshBasicMaterial({map:lampTex,transparent:true,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 spill.forceSinglePass=true

 function lantern(x,y,z,porch=false){
  const p=world(x,y,z)
  lights.push({x:p.x,y:p.y,z:p.z})
  box(x,y+.22,z-.1,.05,.06,.34,dark)
  pipe(V(x,y+.1,z),V(x,y+.22,z),.024,dark)
  pipe(V(x,y+.01,z),V(x,y+.14,z),.146,0x483934,metal,10,.048)
  pipe(V(x,y-.141,z),V(x,y+.015,z),.068,0xffdb8f,lit,8)
  pipe(V(x,y-.16,z),V(x,y-.13,z),.073,tar)
  for(const s of [-1,1])box(x+s*.052,y-.067,z+.051,.01,.16,.01,tar)
  halo(x,y-.068,z,2.8,0xffa451,.45)
  // On the Horn the landing and the shared lamp already light the sill.
  // End the ground wash at the facade, outside the sliding door.
  if(porch)flat(x,.032,z+.85,2.85,2.36,0x813b12,spill)
  else flat(x,.032,z+.24,3.25,3.8,0xac4b12,spill)
 }
 // A single street leaf spans both panes. The side windows have a pair.
 // Set the straps on the ledges and run each compression brace from the
 // bottom hinge to the far end of the top ledge. Keep the sill clear.
 function hingedShutter(W,side,trim,single,pitch=0){
  const hinge=W/2+.031,span=hinge*(single?2:1)-.009
  const count=single?6:3,step=span/count
  local(side*hinge,.246,-pitch,()=>{
   const plank=j=>box(side*(j+.5)*step,1.61,0,step-.005,1.396,.058,trim===0x344945?(j%2?0x45605a:0x516861):j%2?0x6e4432:0x895139,fir)
   for(let j=0;j<3;j++)plank(j)
   // Keep all additional surface samples local to this fitting.
   if(single)isolate(()=>{for(let j=3;j<count;j++)plank(j)})
   for(const y of [1.04,2.17]){
    box(side*span*.5,y,.047,span-.026,.09,.047,trim,wood)
    const hardware=()=>{
     const length=single?.52:.32
     box(side*length/2,y,.078,length,.069,.023,0x3d4341,metal)
     // Return to the casing behind the leaf. The pivot is in line
     // with its inner edge and the strap on the ledge.
     box(0,y,-.006,.047,.144,.194,0x414541)
    }
    if(single)hardware();else isolate(hardware)
   }
   beam(V(side*.065,1.076,.043),V(side*(span-.065),2.134,.043),.084,.042,0xac6e44,fir)
  })
 }
 function pane(W,trim,glowing,shutter,finished){
  const bottom=.91,top=2.31,y=(bottom+top)/2
  // Matching sealed lights, deep reveals and a pale curtain behind the glazing.
  const color=glowing?pick([0xffbf73,0xef9c51,0xffbe66]):pick([0x536970,0x4b6670,0x577172])
  for(const s of [-1,1]){
   const x=s*W/4
   face(x,y,0,W*.499,1.39,color,glowing?fire:glass)
   for(let i=0;i<3;i++)face(s*(W*.5-.045-.062*i),y,.012,.063,1.38,finished&&glowing?(i%2?0x8d7153:0xac906a):i%2?0xb4976c:0xd9bc8b,glowing?fire:fir)
   for(const j of [-1,1]){
    box(s*(W*.5+.027),y,j*.109,.117,1.61,.099,trim,wood)
    box(0,y+s*.76,j*.125,W+.26,.11,.128,trim,wood)
   }
   if(shutter){
    const pitch=s*(.1+rand()*.2)
    if(finished)hingedShutter(W,s,trim,false,pitch)
    else local(s*(W/2+.09),.17,-pitch,()=>{
     for(let i=0;i<3;i++)box(s*(.115+i*.197),y,.01,.19,1.43,.072,trim,wood)
     for(const j of [-1,1])box(.31*s,y+.51*j,.064,.579,.085,.05,worn,wood)
     beam(V(.075*s,y-.48,.07),V(.56*s,y+.48,.07),.063,.056,tar,wood)
    })
   }
  }
  box(0,y+.045,.007,W,.051,.097,trim,wood)
  box(0,y,0,.058,1.39,.101,trim,wood)
  box(0,.861,.125,W+.31,.09,.24,worn,wood)
  box(0,2.503,.118,W+.41,.061,.16,trim,wood)
  box(0,2.447,.125,W+.28,.065,.11,trim,wood)
  for(const a of [-1,1]){
   box(a*(W*.5+.028),y,.165,.052,1.63,.026,0xdcb17b,fir)
   box(0,y+a*.757,.185,W+.16,.036,.029,0xe1b784,fir)
  }
  if(glowing){
   lights.push({...world(0,y,.28),private:true,window:true,color:0xffc487,power:1.05,radius:3.8})
   face(0,y,-.014,W,1.4,0xa05a25,fire)
   halo(0,y,.2,2.46,0xffa253,.17)
   flat(0,.035,.57,3.6,2.7,0xa35019,spill)
   flat(0,.042,-.71,3.4,2.5,0xa35019,spill)
  }
  wall(0,bottom,0,W,top-bottom,.07,glass)
 }
 function facade(len,h,front,style,trim,paint,hot,index){
  const hall=index===0,horn=index===1,finished=hall||horn
  // The Hall has the eaves over the door. Trim only the visual edges
  // under the sloped sheets. Physics still uses the original wall bounds.
  const eave=hall&&len===dwellings[0][2]
  const span=len/2,board=style===2||style===1&&!front,sill=.91,cap=2.31,open=1.68
  const sheet=(a,b,y,t)=>{
   const width=b-a,rise=t-y,x=(a+b)/2
   if(width<.009||rise<.009)return
   wall(x,y,0,width,rise,.205,board?fir:lime)
   const cut=eave&&t===h?.044:0
   box(x,y+(rise-cut)/2,0,width,rise-cut,.204,board?tar:paint,board?fir:lime)
   if(y===0){
    box(x,.166,0,width,.318,legacy?.354:.262,legacy?0x929482:0xababa3,brick)
    box(x,.329,.031,width,.041,.272,grey,metal)
   }
   if(board){
    const pitch=.201
    for(let k=floor(y/pitch);k*pitch<h;k++){
     const base=max(y,k*pitch),end=min((k+1)*pitch,t-cut)
     if(base>=end)break
     if(end<.35)continue
     c.set(rand()<.16?(hall?0x82593f:0xecc58c):paint).multiplyScalar(range(.84,1))
     const hue=c.getHex(),z=.109+.009*rand()
     face(x,(base+end)/2,z,width,end-base-.006,hue,fir)
     flat(x,base+.004,z-.005,width,.029,tar,wood)
    }
   }
  }
  const windowWidth=len>9?1.37:1.18
  let cursor=-span
  const vents=[-1,1].map(s=>({x:s*len*.278,w:windowWidth}))
  if(front)vents.splice(1,0,{x:0,w:open,entry:true})
  for(const {x,w,entry} of vents){
   const a=x-w/2,b=x+w/2
   sheet(cursor,a,0,h)
   if(entry){
    sheet(a,b,2.4,h)
    for(const s of [-1,1])box(s*.892,1.238,0,.116,2.47,.324,trim,wood)
    box(0,2.45,0,1.97,.141,.33,trim,wood)
    box(0,.057,0,1.68,.081,.38,tar,wood)
    // Retain the same UV random draws for the rest of the village.
    const swung=bins
    if(cells&&index<2)bins=new Map()
    local(.848,-.173,.16,()=>{
     for(let j=0;j<7;j++)box(.116+j*.223,1.207,-.063,.218,2.31,.081,trim,wood)
     for(const j of [-1,1])box(.782,1.207+j*.787,-.139,1.566,.109,.091,worn,wood)
     beam(V(.049,.4,-.14),V(1.48,1.94,-.14),.108,.081,worn,wood)
     box(1.426,1.146,-.17,.061,.143,.074,rust,metal)
    })
    bins=swung
   }else{
    sheet(a,b,0,sill);sheet(a,b,cap,h)
    local(x,0,0,()=>pane(w,trim,hot&&(x<0||style===0),!front&&style!==2&&rand()>.5,finished))
   }
   cursor=b
  }
  sheet(cursor,span,0,h)
  for(const s of [-1,1]){
   const height=hall?h-.08:h+.02
   box(s*(span-.023),(height-.02)*.5,.076,legacy?.248:.173,height,legacy?.247:.185,trim,wood)
   if(legacy)isolate(()=>{
    const X=s*(span-.023)
    box(X,.269,.088,.325,.526,.317,0x797568,brick)
    beam(V(X,h-.87,.161),V(X-s*.814,h-.07,.167),.161,.155,0x61422f,wood)
   })
   if(style===2)box(s*(span*.775),h*.5,.11,.096,h,.118,worn,wood)
  }
  // Short pegged braces tie each bay back to the sill.
  // Every brace terminates on the sill, lintel or a post clear of the panes.
  const frame=hall?0x48312a:horn?0x59372e:style===0?0xa9663d:style===1?0x8d552f:0x75513c
  // Stop the lower timber and its pale top edge against the outside of
  // both door jambs. Keep the tie above the lintel continuous.
  const rail=(x,y,width)=>{
   box(x,y,.144,width,.141,.11,frame,fir)
   box(x,y+.063,.206,width,.026,.024,hall?0xa57644:horn?0xad7043:0xf1c88c,fir)
  }
  rail(0,2.675,len)
  if(front){
   const stop=open/2+.1
   for(const side of [-1,1])rail(side*(span+stop)/2,.431,span-stop)
  }else rail(0,.431,len)
  // Saw-cut larch skirts fit below the new windows. The horizontal bands
  // return around the corners, leaving the entire door opening clear.
  for(const side of [-1,1]){
   const start=front?.95:0,end=span-.04,w=end-start
   for(let j=0;j<4;j++)face(side*(start+w/2),.554+j*.087,.121,w,.08,
    (hall?[0x513626,0x654a36,0x594235,0x503327]:horn?[0x4b3934,0x653f30,0x533832,0x71513d]:[0xbd8a51,0xd8b484,0xedc494,0xd7a568])[(j+style)%4],fir)
  }
  for(const s of [-1,1]){
   const x=s*len*.278,jamb=windowWidth/2+.132
   if(front&&finished)local(x,0,0,()=>hingedShutter(windowWidth,s,trim,true,hall?s*.067:0))
   else if(front&&style!==2){
    const xx=x+s*(jamb+.361)
    // Open shutters built from the stamped cargo lids.
    for(let j=-1;j<=1;j++)box(xx+j*.194,1.61,.238,.185,1.468,.048,j?0xd2a066:0xe6b57b,fir)
    for(const y of [1.04,2.17]){
     box(xx,y,.27,.605,.071,.036,trim,wood)
     box(xx-.221*s,y,.299,.194,.059,.025,0x3d4341,metal)
     box(xx-.196*s,y,.314,.021,.024,.018,0xc2baa7)
    }
    beam(V(xx-.257*s,1.079,.27),V(xx+.257*s,2.129,.27),.069,.04,0xac6e44,fir)
   }
   for(const a of [-1,1])box(x+a*jamb,1.544,.15,.14,2.19,.118,frame,wood)
   const corner=s*(span-(finished?.081:.14))
   beam(V(x+s*jamb,.525,.167),V(corner,2.6,.167),.164,.08,frame,wood)
   beam(V(x+s*jamb,2.586,.168),V(corner,.535,.168),.127,.064,frame,wood)
   for(const a of [-1,1])beam(V(x,.47,.162),V(x+a*(jamb-.07),.85,.162),.095,.071,frame,wood)
   const xi=x-s*jamb
   if(!front||abs(xi)>1.31)beam(V(xi,.475,.161),V(s*(front?(finished?.957:1.01):.075),finished?2.625:2.579,.161),.136,.079,frame,wood)
   if(front){
    box(x,.754,.36,windowWidth+.325,.198,.304,0x64402a,wood)
    if(horn)flat(x,.854,.36,windowWidth+.25,.242,0x342c24)
    else for(let j=0;j<11;j++){
     const x0=x+(j-5)*.131,y=.889+.069*cos(j*13.37)
     surface([V(x0-.12,.852,.49),V(x0+.11,.813,.367),V(x0+.12*sin(j*3),y+.18,.34)],j%2?0x47512e:0x758057)
     if(j%3!==2){
      beam(V(x0,.835,.401),V(x0,y+.095,.45),.014,.015,0x49572d)
      if(legacy){
       surface([V(x0,.855,.416),V(x0-.097,y+.085,.462),V(x0-.155,y+.155,.491)],0x626b47)
       surface([V(x0,.884,.433),V(x0+.051,y+.125,.459),V(x0+.115,y+.229,.477)],0x85774e)
      }else if(!hall)face(x0,y+.095,.456,.09,.091,j%2?0xbb4b32:0xeb9245)
     }
    }
   }
  }
  for(const side of [-1,1])for(const v of [.43,2.677]){
   const x=side*(span-.132)
   box(x,v,finished?.195:.216,.27,.192,finished?.073:.031,0x49504e,metal)
   for(const dx of [-.077,.077])box(x+dx,v,.238,.033,.039,.02,0xd2ba92)
  }
  if(!front)box(0,1.55,.163,.139,2.17,.121,frame,wood)
  box(0,h-(eave?.159:.09),.11,len,.15,.106,tar,wood)
 }
 function roof(width,depth,h,rise,tint,index){
  const wing=depth/2+.52,top=h+rise,pitch=rise/(depth/2)
  const eave=top-wing*pitch
  for(const s of [-1,1]){
   local(s*width*.5,0,s*H,()=>{
    // Flush limewash gable framed by notched oak braces.
    surface([V(-depth/2,h,.04),V(depth/2,h,.04),V(0,top,.04)],index===0?0x736355:index===1?0x857568:0xf6e8c4,lime)
    const frame=index===0?0x4f3426:index===1?0x573327:0x935631
    for(const f of [-1,1]){
     beam(V(f*depth*.5,h,.127),V(0,top,.127),legacy?.252:.195,.114,frame,wood)
     for(let j=1;j<=3;j++){
      const x=f*j*depth*.115
      box(x,h+(rise-abs(x)*pitch)*.5,.118,.154,rise-abs(x)*pitch,.096,frame,wood)
     }
     beam(V(f*.13,h,.114),V(f*depth*.278,h+rise*.431,.114),.15,.093,frame,wood)
     beam(V(f*depth*.212,h,.102),V(f*.05,top-.22,.102),.142,.088,frame,wood)
    }
    box(0,h+rise*.52,.141,depth*.485,.161,.107,frame,wood)
    box(0,h+rise*.5,.105,.175,rise,.13,frame,wood)
    const y=h+rise*.36
    box(0,y,.184,.91,.735,.149,0x1c2325)
    for(const f of [-1,1])box(.48*f,y,.253,.082,.86,.11,worn,wood)
    for(let j=0;j<6;j++)box(0,y+j*.132-.33,.303,.925,.046,.07,tint,wood)
    box(0,h+.073,.097,depth+.17,.155,.12,0xcf9355,fir)
    // Crossed bargeboards, with a cut-out diamond at the ridge.
    for(const f of [-1,1]){
     const rake=index<2?.54+f*.009:.54
     beam(V(f*(depth/2+.34),h-.34*pitch,rake),V(-f*.42,top+.42*pitch,rake),.173,.13,0xdda166,fir)
     beam(V(f*.18,top-.382,.61),V(0,top-.097,.61),.072,.052,tint,wood)
     beam(V(f*.18,top-.382,.61),V(0,top-.668,.61),.072,.052,tint,wood)
    }
    if(legacy)isolate(()=>{
     // Chamfered animal-head bargeboard ends cut from one plank per side.
     for(const dir of [-1,1]){
      const y=top+.38*pitch
      const outline=[[.24,-.16],[.49,.35],[.39,.65],[.67,.41],[1.11,.28],[1.17,.09],[.77,.113],[.67,-.08],[.43,-.08]]
      for(let j=0;j<outline.length;j++){
       const [x1,y1]=outline[j],[x2,y2]=outline[(j+1)%outline.length]
       const at=(u,v,z)=>V(u*dir,y+v,z+(dir>0?.018:0))
       const A=at(x1,y1,.64),B=at(x2,y2,.64),C=at(x1,y1,.444),D=at(x2,y2,.444)
       surface([A,B,D,C],j===3?0xc79a58:0x604534,wood)
       for(const z of [.444,.64])surface([at(.609,.197,z),at(x1,y1,z),at(x2,y2,z)],0x866044,wood,x1*.4,y1*.4,.21,.17)
      }
     }
    })
    else box(0,top-(index<2?.097:.36),.64,.061,.064,.031,0xf3ce80,metal)
   })
   const slats=ceil((width+1.1)/1.37),sheet=(width+1.1)/slats
   for(let i=0;i<slats;i++){
    const x=sheet*(i+.5)-(width+1.1)/2
    const z=s*wing,rdrop=wing*pitch
    const sheetMetal=index!==1&&(index%3===0||i<2||i===slats-1)
    const tone=index===0?0x484e4e:legacy?(sheetMetal?0x778078:index%2?0x795649:0x657070):sheetMetal?(index%2?0x728788:0x787d70):(tint===0x598181||tint===0x3e5351?0x708090:0xcc6842)
    rect(V(x,top-rdrop/2+.048,z/2),V(-s*(index<2?sheet:sheet+.013),0,0),V(0,-rdrop,z),tone,sheetMetal?tin:shingles,-s*(x+sheet*.5)*.241,0,sheet*.241,hypot(rdrop,z)*.238)
    if(sheetMetal){
     const u=x+sheet*(index===0?.5:.49)
     beam(V(u,top+.067,0),V(u,eave+.067,z),.042,.047,0x96988c,metal)
    }
    // A rafter sits below the tile bed, including its high outside corner.
    const seat=index<2?.055:0
    beam(V(x,top-seat,0),V(x,eave-seat,s*wing),.109,.1,tar,wood)
   }
   if(index%3!==0&&s===1){
    // A hooded attic window let into the slope. All surfaces are baked
    // in the house batches and stay well above the walkable floor.
    const w=.96,Y=h+rise*.22,Z=depth*.375
    // On the Horn, cut the cheeks to the tile slope. Extend the ridge
    // uphill to meet the main roof while keeping the same drip edge.
    const horn=index===1,peak=horn?1.905:1.94,head=horn?peak-.71/1.27:1.235
    const cheek=horn?head:1.3,extension=horn?(Y+peak-top-.048)/pitch+Z-2.05+.025:0
    for(const f of [-1,1]){
     const x=f*w
     surface([V(x,Y,Z),V(x,Y+cheek,Z),V(x,Y+cheek,Z-2.05)],0x925443,wood)
     beam(V(x,Y,Z),V(x,Y+1.34,Z),.124,.12,tar,wood)
     if(horn){
      const drop=.71*1.135/1.27
      rect(V(x*.5675,Y+peak-drop/2,Z-.87-extension/2),V(x*1.135,-drop,0),V(0,0,-2.36-extension),0x985342,shingles)
      beam(V(x*1.12,Y+peak-.077-.71*1.12/1.27,Z+.275),V(0,Y+peak-.077,Z+.275),.133,.144,worn,wood)
     }else{
      rect(V(x*.5,Y+1.55,Z-.87),V(x*1.27,-.71,0),V(0,0,-2.36),0x985342,shingles)
      beam(V(x*1.12,Y+1.19,Z+.275),V(0,Y+1.926,Z+.275),.133,.144,worn,wood)
     }
    }
    if(horn)face(0,Y+(head+.015)*.5,Z,w*2,head-.015,0xe7c8a0,lime)
    else face(0,Y+.67,Z,w*2,1.31,0xe7c8a0,lime)
    surface([V(-w,Y+head,Z),V(w,Y+head,Z),V(0,Y+peak,Z)],0xffe6ac,lime)
    face(0,Y+.77,Z+.02,1.28,.798,0x2c3434)
    for(let j=-1;j<=1;j++)box(.646*j,Y+.77,Z+.052,.075,.893,.058,tar,wood)
    for(let j=-1;j<=1;j++)box(0,Y+.77+.404*j,Z+.056,1.39,.076,.056,tar,wood)
    box(0,Y+.29,Z+.068,1.94,.1,.23,worn,wood)
   }
   const edge=width/2+.525
   for(const side of [-1,1])beam(V(edge*side,top+.02,0),V(edge*side,eave,s*wing),.16,.078,tint,wood)
   box(0,eave-.023,s*wing,width+1.16,.184,.1,tar,wood)
   for(let j=1;j<5;j++)box(0,top-wing*pitch*j/5-(index<2?.065:.035),s*wing*j/5,width+.82,.081,.103,worn,wood)
  }
  pipe(V(-width/2-.64,top+.035,0),V(width/2+.64,top+.035,0),.103,rust,metal,8)
 }
 function interior(w,d,h,publicHall,quarters,hall){
  if(!publicHall){
  const x=w/2-1.42,z=.95-d/2
  wall(x,0,z,1.74,.852,.77)
  box(x,.796,z,1.77,.082,.8,worn,wood)
  for(const a of [-1,1])for(const b of [-1,1])box(x+.757*a,.4,z+.272*b,.071,.8,.071,grey,metal)
  for(let i=0;i<4;i++){
   let u=x+range(-.72,.58),v=z+range(-.23,.24)
   if(quarters){u=x-.27+i*.202;v=z-.17+.05*sin(i)}
   box(u,.93,v,.092,.18,.06,pick([0x334338,0x392e29,0x444842]))
   box(u,1.046,v,.043,.064,.04,0x203324)
  }

  const a=-w*.5+1.56,b=1.04-d/2
  wall(a,0,b,2.05,.68,.99)
  box(a,.54,b,2.04,.178,.948,0x838472,plaster)
  box(a,.411,b,2.11,.084,1.025,grey,metal)
  for(const k of [-1,1]){
   for(const j of [-1,1])box(a+k,.484,b+j*.48,.046,.968,.046,rust,metal)
   for(const l of [.72,.95])box(a+k,l,b,.04,.04,.97,grey,metal)
  }
  box(a-.754,.665,b,.412,.084,.671,0xa69e86,plaster)
  }
  for(let i=0;i<4;i++){
   const x=(i-1.5)*w*.24
   box(x,h-.108,0,.162,.21,d-.1,tar,wood)
  }
  box(0,h+.053,0,w,.107,hall?d-.18:d,0x8c7963,wood)
  for(let i=0;i<13;i++){
   const x=range(-w/2+.48,w/2-.48),z=range(-d/2+.78,d/2-.46)
   local(x,z,range(0,3),()=>flat(0,.069,0,range(.05,.24),range(.21,.87),pick(planks),wood))
  }
 }
 // Furnishings sit against the blind sections of exterior walls, away
 // from all doors and cots. Restore the geometry seed afterwards so older
 // loadouts and patrol routes keep exactly the same broken windows.
 function waterDrum(x,z,col){
  flat(x,.02,z,1.25,1.25,dark,shade)
  pipe(V(x,-.003,z),V(x,.979,z),.347,col,metal,10)
  for(const y of [.064,.379,.667,.968])pipe(V(x,y-.017,z),V(x,y+.017,z),.356,grey,metal,10)
  pipe(V(x,.957,z),V(x,.958,z),.346,0x334549,glass,10,0)
  wall(x,0,z,.68,.96,.68,metal)
 }
 function household(i,w,d){
  const before=seed,front=d/2
  local(-w/2+.23,0,H,()=>{
   const x=0
   // Peg rail, slanted notices with tacks, and the family's work shelf.
   for(const s of [-1,1])box(s*.788,.939,-.068,.077,1.795,.225,tar)
   for(const y of [.292,1.084])box(0,y,.203,1.858,.068,.431,worn,wood)
   for(const s of [-1,1])box(s*.836,.67,.19,.09,.774,.397,tar,wood)
   box(0,1.716,.014,1.896,.453,.131,worn,wood)
   wall(0,0,.16,1.86,1.08,.49)
   for(let j=0;j<4;j++){
    const u=-.63+j*.413,h=range(.142,.26)
    box(u,1.118+h*.5,.191,.284,h,.268,i===2?0xdfd4b7:pick([0x41473a,0x586559,0x7c5d46]),metal)
    box(u,1.113+h,.191,.29,.055,.279,i===2?0x7e6b46:tar)
    face(u,1.123+h*.46,.328,.164,.071,white)
    box(u,1.83,.154,.027,.027,.164,grey)
    if(i===2){
     box(u,1.718,.168,.315,.395,.094,0xd8ceb4)
     face(u,1.714,.218,.178,.048,0x8b2d29)
     face(u,1.714,.219,.048,.178,0x8b2d29)
    }else if(i===5){
     pipe(V(u,1.717,.103),V(u,1.717,.212),.154,dark,metal,12)
     pipe(V(u,1.717,.214),V(u,1.717,.216),.135,0xb8ad9c,plaster,12,0)
     beam(V(u,1.717,.219),V(u+range(-.07,.071),1.816,.219),.016,.016,redGauge)
    }else if(i===1){
     pipe(V(u,1.85,.166),V(u+.083,.47,.558),.018,slatRod)
     pipe(V(u+.02,1.517,.271),V(u+.072,.475,.551),.023,dark)
    }else{
     box(u,1.623,.196,.055,.523,.053,0xaa895d,wood)
     box(u,1.807,.196,.254,.118,.104,grey,metal)
     if(i===4)box(u-.093,1.769,.195,.059,.205,.118,0x898785,metal)
    }
   }
  })
  local(w/2-.261,.256,-H,()=>{
   for(const s of [-1,1])box(.471*s,1.66,-.113,.11,.796,.18,tar)
   box(0,1.66,0,1.517,.914,.086,0x6f5940,wood)
   for(let j=0;j<6;j++){
    const x=(j%3-1)*.451+range(-.04,.06),y=1.84-.338*floor(j/3)
    rect(V(x,y,.052+.002*j),V(.324,range(-.06,.06),0),V(.028,.317,0),j%3?0xd5c3a0:0x8b826f,plaster)
    box(x,y+.122,.051,.034,.039,.033,rust)
    for(let k=0;k<4;k++)face(x,y+.037-.034*k,.055+.002*j,range(.117,.262),.009,tar)
   }
   for(let j=0;j<3;j++)box(.07,.098+j*.089,.337,1.23,.092,.747,worn,wood)
   wall(.07,0,.337,1.24,.298,.74)
   if(i===3||i===4)for(let j=0;j<7;j++){
    const y=.415+.195*floor(j/3),z=.111+.221*(j%3)
    pipe(V(-.51,y,z),V(.57,y,z),.102,tar,wood)
    pipe(V(.57,y,z),V(.572,y,z),.098,0xbf9d6c,wood,7,0)
   }
   else{
    box(.01,.529,.315,.991,.415,.532,i===2?0x9e9d8b:0x676f4e,metal)
    for(const s of [-1,1])box(.313*s,.53,.315,.058,.449,.555,tar)
    box(0,.595,.591,.186,.056,.018,grey)
   }
  })
  // Rainwater catchment and an old timber stoop in back.
  waterDrum(w*.37,-front-.681,i%2?0x597878:0x89553c)
  pipe(V(w*.37,3.31,-front-.269),V(w*.37,1.294,-front-.282),.063,grey,metal)
  pipe(V(w*.37,1.294,-front-.282),V(w*.37,1.15,-front-.64),.065,grey,metal)
  local(-w*.292,-front-.31,PI,()=>{
   for(const s of [-1,1])box(s*1.189,.687,.114,.119,1.376,.149,worn,wood)
   for(let j=0;j<9;j++){
    const y=.105+.216*floor(j/3),z=.14+.236*(j%3)
    pipe(V(-1.07,y,z),V(1.07,y,z),.125,pick(planks),wood,6)
   }
   wall(0,0,.352,2.418,.87,.945)
   rect(V(0,1.324,.387),V(2.719,0,0),V(0,-.213,1.122),rust,tin)
  })
  seed=before
 }
 const redGauge=0x983620,slatRod=0xb7975f
 function derelict(style,w,d){
  const before=seed,x=w*.5-.814,z=d*.5-1.26
  // One large piece per ruin. Keep centre lanes clear for loot and ambushes.
  if(style===2){
   for(const s of [-1,1])local(s*x,-z,0,()=>{
    for(let j=0;j<4;j++)box(0,.283,-.38+j*.21,1.014,.084,.192,worn,wood)
    for(const t of [-1,1])box(.377*t,.147,0,.135,.275,.92,tar,wood)
    box(0,.584,-.484,.955,.419,.086,tar,wood)
    wall(0,0,0,1.04,.59,.927)
   })
  }else if(style===1){
   local(x,-.38,-H,()=>{
    for(const s of [-1,1])for(const t of [-1,1])box(1.469*s,1.263,.335*t,.081,2.512,.101,grey,metal)
    wall(0,0,0,2.973,2.496,.692)
    for(let j=0;j<4;j++){
     box(0,.177+.644*j,0,3.08,.057,.677,grey,metal)
     const count=floor(rand()*4)
     for(let i=0;i<count;i++)box(-1.13+i*.71,.376+.644*j,0,.578,.331,.477,pick(planks),metal)
    }
   })
  }else local(x,-z,0,()=>{
   box(0,.672,0,.817,1.264,.572,grey,metal)
   box(.011,1.336,.018,.866,.111,.643,dark,metal)
   face(0,.771,.292,.548,.509,0x292824,metal)
   box(.233,.799,.338,.041,.264,.066,rust)
   pipe(V(0,1.388,0),V(0,3.32,0),.132,tar,metal)
   wall(0,0,0,.832,1.371,.605)
  })
  for(let j=0;j<6;j++)local(range(-x,x),range(-z,z),rand()*PI,()=>{
   flat(0,.061,0,range(.112,.242),range(.204,.324),pick([0x584d3f,0x84745a,0xb2ad91]),wood)
  })
  seed=before
 }
 function wire(a,b,slack,r=.019,segments=11){
  let p=a
  for(let j=1;j<=segments;j++){
   const t=j/segments,q=a.clone().lerp(b,t)
   q.y-=4*t*(1-t)*slack
   ;(walls.wires??=[]).push([world(p.x,p.y,p.z),world(q.x,q.y,q.z)])
   pipe(p,q,r,0x15171a,plain,4);p=q
  }
 }
 // In inspection mode only, split the batches at the asset boundaries.
 // Flush to detached groups including any fire, lamps and custom meshes.
 function separate(id){
  if(!parts)return
  const piece=new T.Group()
  for(const object of root.children.slice())piece.add(object)
  flush(piece)
  if(id)parts.set(id,piece)
 }
 yield 'Building The Tor'
 for(const [i,[x,z,w,d,h,rise,style,paint,trim,name]] of dwellings.entries()){
  if(i===10){
   // Advance the v264 house stream without building its geometry or fixtures.
   for(let j=0;j<8636;j++)rand()
   historic(false)
   const room={x,z,w:d,d:w,name,ridge:h+rise,rise,across:true,doorX:x+d/2,doorZ:z,freight:true}
   rooms.push(room)
   const start=walls.length
   freightAtlas=atlas?.material.clone()
   if(freightAtlas){
    freightAtlas.onBeforeCompile=atlas.material.onBeforeCompile
    freightAtlas.customProgramCacheKey=atlas.material.customProgramCacheKey
   }
   isolate(()=>{freight=dispatchHall({freightAtlas,start,room,root,walls,local,world,wall,box,beam,pipe,rect,surface,face,flat,wood,metal,tin,shade,spill,lit,canvas,lights,plaster,glass,halo,V})})
   freightAtlas=null
   for(let n=start;n<walls.length;n++)walls[n].freight=true
   separate('home-'+i)
   continue
  }
  historic(i>=2&&i<=10)
  const s=x<0?1:-1,front=d/2,facing=s*H
  rooms.push({x,z,w:d,d:w,name,ridge:h+rise,rise,across:i===1||i===4,doorX:x+s*front,doorZ:z})
  local(x,z,facing,()=>{
   flat(0,.017,0,w+2.55,d+2.72,0x0e1211,shade)
   const n=ceil(d/.263)
   for(let j=0;j<n;j++)flat(0,.055,(j+.5)*d/n-front,w-.17,d/n-.004,pick(i===0?messBoards:planks),wood)
   flat(0,.051,0,w-.18,d-.14,tar)
   flat(0,.06,0,w-.43,d-.43,0x161414,i===0?hallGroundShade:shade)
   wall(0,h-.21,0,w,.24,d)
   const finish=i<2?hornExterior(canvas,rooms.at(-1),{wood,fir,lime,metal,tin,shingles,brick,fire,plain,stencil}):null
   exteriorFinish=finish
   exteriorSection=0
   local(0,front,0,()=>facade(w,h,true,style,trim,paint,true,i))
   exteriorSection=1
   local(0,-front,PI,()=>facade(w,h,false,style,trim,paint,false,i))
   for(const j of [-1,1]){
    exteriorSection=j===1?2:3
    local(j*w*.5,0,j*H,()=>facade(d,h,false,style,trim,paint,(i===0&&j===-1)||(i===3&&j===1),i))
   }
   exteriorSection='roof'
   if(i===1||i===4)local(0,0,H,()=>roof(d,w,h,rise,trim,i))
   else roof(w,d,h,rise,trim,i)
   exteriorFinish=null
   interior(w,d,h,i<2,i===11,i===0)
   let hall
   if(i===0){
    hall={isolate,root,local,world,wall,playerBounds,box,beam,pipe,rect,surface,flat,plaque,wood,metal,shade,spill,lit,brick,plaster,canvas,lights,front,h,facing,...hallPrint({canvas,rect})}
    isolate(()=>rafters(hall))
    // Isolate the furnished cutaway in the workshop only.
    separate('hall-shell')
    if(cells){
     // Keep the portal, floor and shell in the street batch. Furniture,
     // the hearth and all diners share a separate, world-space parent.
     const shell=bins
     bins=new Map()
     feast=new T.Group();feast.name='Feast Hall • dining room'
     root.add(feast)
     feastInk=hall.ink.map.image
     hallTick=feastHall({...hall,root:feast},false)
     flush(feast)
     bins=shell
    }else hallTick=feastHall(hall,!!parts)
   }
   if(i===11){
    const saved=seed
    barracksTick=barracks({root,x,z,facing,front,world,local,wall,box,rect,flat,pipe,halo,lit,shade,spill,wood,metal,plaster,lights,canvas})
    seed=saved
   }else if(i>1)household(i,w,d)
   if(i===0)separate('hall-inside')
   exteriorFinish=finish;exteriorSection='entry'
   // A low flush landing built from crate decking. Sawn ends and galvanized straps.
   for(let k=0;k<5;k++){
    const zz=front+.19+.195*k
    box(0,.028,zz,2.08,.057,.184,i===0?0x73513a:k%2?0xd6a777:0xe9c795,fir)
    for(const side of [-1,1])box(.847*side,.06,zz,.055,.012,.033,0x414541)
   }
   for(const side of [-1,1]){
    box(side*.94,1.277,front+.211,.115,2.55,.115,i===0?0x5c4230:0xd9a86a,fir)
    for(const y of [.2,2.24])box(side*.94,y,front+.211,.129,.177,.129,0x40484b,metal)
    if(finish)beam(V(side*.957,2.204,front+.19),V(side*1.344,2.603,front+.144),.085,.087,0xcf9c64,fir)
    else beam(V(side*1.188,2.428,front+.32),V(side*.755,2.816,front+.32),.075,.087,0xcf9c64,fir)
   }
   // Rain hoods are separate sheet-metal modules, easy to replace from stores.
   const hood=2.62+(i%2)*.27
   if(finish)box(0,2.626,front+.13,hood,.169,.148,worn,wood)
   else box(0,2.613,front+.13,hood,.109,.148,worn,wood)
   const pitch=.27
   const angle=V(0,-pitch,1.123)
   rect(V(0,2.75,front+.56),V(-hood,0,0),angle,0x937763,tin,0,0,1,.32)
   box(0,2.585,front+1.105,hood+.05,.101,.096,grey,metal)
   for(const j of [-1,1]){
    beam(V(j*1.16,finish?2.821:2.808,front),V(j*1.16,finish?2.549:2.535,front+1.13),.127,.092,trim,wood)
    if(finish)beam(V(j*.979,2.169,front+.229),V(j*1.16,2.581,front+.93),.087,.086,trim,wood)
    else beam(V(j*1.16,2.005,front+.095),V(j*1.16,2.58,front+.879),.075,.086,trim,wood)
   }
   lantern(0,2.418,front+.4,!!finish)
   if(!finish)face(0,2.313,front+.174,3.9,2.86,0xae601e,spill)
   if(i===2||i===0||i===1){
    const X=i===1?1.56:-1.54,Y=i===2?1.566:1.451
    box(X,Y,front+.205,.746,1.001,.064,tar,wood)
    rect(V(X,Y,front+.243),V(.716,-.014,0),V(.02,.96,0),white,posterInk,0,0,1,1)
   }
   if(i===0){
    isolate(()=>frontPorch(hall,finish.blade))
    plaque('FEAST HALL',0,3.168,front+1.027,4.81,.687,'#632a21','','#ffe4af')
   }
   exteriorFinish=null
   if(i===8)isolate(()=>{
    const map=canvas(192,32,g=>{
     g.fillStyle='#322c23';g.fillRect(0,0,192,32)
     g.strokeStyle='#a9956f';g.strokeRect(2,2,188,28)
     g.fillStyle='#ddd1ac';g.font='bold 18px monospace';g.textAlign='center'
     g.fillText('DRAUGR LODGING',96,22)
    },false)
    map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false
    box(0,3.043,front+.253,2.48,.431,.087,tar,wood)
    rect(V(0,3.043,front+.301),V(2.44,0,0),V(0,.401,0),white,new T.MeshLambertMaterial({map,vertexColors:true}),0,0,1,1)
   })
   if(i===2)plaque('APOTHEKE',-1.61,2.244,front+.245,.875,.226,'#713420')
   else if(i!==1)plaque('Nr. '+(7+i),-1.51,2.118,front+(i===0?.238:.247),.374,.159,'#284657')
   // Spare timber bundles on trestles beside the joinery and workshop.
   if([3,5,6,7].includes(i)){
    const a=w*.277,z=front+.653
    for(const dx of [-.68,.68]){
     for(const dz of [-.143,.143])beam(V(a+dx,.005,z+dz),V(a+dx,.305,z+dz*.54),.086,.084,0x946036,fir)
     box(a+dx,.29,z,.102,.082,.555,0xaf7a49,fir)
    }
    for(let j=0;j<4;j++)for(let n=0;n<2;n++){
     const len=1.91+.114*cos(n*5+j),y=.363+j*.074
     box(a,y,z+(n-.5)*.236,len,.066,.229,(n+j)%2?0xf3cb91:0xe7ba82,fir)
     for(const side of [-1,1])box(a+side*len/2,y,z+(n-.5)*.236,.014,.065,.228,0xe6bd85)
    }
    for(const dx of [-.49,.49])box(a+dx,.477,z,.051,.318,.487,0x485951,metal)
    wall(a,0,z,1.98,.637,.482)
   }
   // Chimney head and flashing.
   const cx=i===0?.72:s*w*.29,cz=i===0?-3.96:i%2===1?-.9:.96,top=h+rise
   if(i!==1){
    exteriorFinish=finish;exteriorSection='chimney'
    chimneys.push({...world(cx,top+1.02,cz),index:i})
    box(cx,top-(i===0?1.944:.776),cz,.62,i===0?5.756:3.42,.628,0xc1a297,brick)
    box(cx,top+.825,cz,.755,.14,.74,grey,metal)
    for(let j=0;j<2;j++)box(cx+(j-.5)*.286,top+.963,cz,.222,.186,.374,tar,brick)
    exteriorFinish=null
   }
   // The old wired rooftop service assemblies no longer exist. Preserve
   // their deterministic texture draws so the rest of the Tor is unchanged.
   if(i%3!==2)for(let j=0;j<12;j++)rand()

  })
  // Keep the Hall interior in the indoor draw range.
  if(i===0)for(const b of bins.values())b.indoors=b.i.length
  separate('home-'+i)
 }
 historic(true)
 yield 'Preparing the streets'
 // Short runs of split spruce between the open gates.
 function fence(x,start,end,rotted){
  const len=end-start,n=ceil(len/2.67)
  for(let i=0;i<=n;i++){
   const t=start+i*len/n,h=range(1.22,1.36)
   beam(V(x,-.15,t),V(x+range(-.028,.029),h,t),.144,.147,worn,wood)
   if(i===n)continue
   const span=len/n
   if(i===1&&rotted)continue
   wall(x,0,t+span/2,.178,.991,span)
   for(let j=0;j<2;j++){
    const y=.33+j*.561
    beam(V(x,y,t),V(x,y+range(-.083,.06),t+span),.094,.093,0xae734b,fir)
   }
   for(let j=0;j<11;j++){

    const offset=t+span*(j+.5)/11
    const height=range(1.035,1.16)
    const u=x+(x<0?.095:-.095)
    const v=offset+range(-.019,.019),a=range(.129,.165)
    const col=pick([0xbd935c,0xc0996b,0xd9b682])
    rect(V(u,.51*height,(offset+v)*.5),V(0,0,a),V(0,height,v-offset),col,wood)
    surface([V(u,height,v-.5*a),V(u,height,v+.5*a),V(u,height+.136,v+.015)],col,wood)
   }
  }
 }
 for(const j of [-1,1]){
  for(const z of [j>0?23:21,0,-21]){
   fence(j*6.62,z+3.35,z+(z===21?7.23:8.74),j<0)
   separate(null)
   fence(j*6.62,z-8.15,z-3.35,j>0)
   separate(j===-1&&z===21?'fences':null)
  }
 }
 // Retired utility network: no poles, cables, house drops, street heads,
 // collision volumes, light sources or reflection halos. Preserve the old
 // layout random stream for the independently authored reservoir and yards.
 for(let j=0;j<434;j++)rand()
 // An elevated, abandoned reservoir. Its pressure pipe and braced steelwork
 // leave clear paths between the feet. The only working bulb is the beacon.
 let beacon
 local(31,33,0,()=>{
  const red=0x633f37,steel=0x383738,R=3.47
  const at=(j,r,y)=>V(sin(j*F/8)*r,y,cos(j*F/8)*r)
  for(let j=0;j<8;j++){
   const foot=at(j,R,0),head=at(j,2.46,12)
   pipe(foot,head,.126,steel,metal,8)
   box(foot.x,.3,foot.z,.72,.61,.72,0x82817b,plaster)
   wall(foot.x,0,foot.z,.65,4,.65)
   for(let k=0;k<3;k++){
    const r=R-k*.34,y=4*k
    const a=at(j,r,y+.63),b=at(j+1,r,y+.63),c=at(j,r-.34,y+4),d=at(j+1,r-.34,y+4)
    beam(c,d,.154,.122,steel,metal)
    if(k===0&&(j===0||j===3||j===4||j===7))continue
    beam(a,d,.074,.066,steel,metal)
    beam(b,c,.074,.066,steel,metal)
   }
   pipe(at(j,4.01,12.15),at(j,4.01,13.31),.057,red)
   for(const y of [12.21,12.71,13.25])beam(at(j,4.01,y),at(j+1,4.01,y),y<12.5?.25:.04,.075,red,metal)
   beam(at(j,2.56,10.35),at(j,4.03,12.09),.157,.116,steel,metal)
  }
  pipe(V(),V(0,12,0),.44,0x857561,metal,12)
  wall(0,0,0,.84,11,.84)
  for(const h of [.66,3.86,8.36,10.87])pipe(V(0,h,0),V(0,h+.18,0),.522,red,metal,12)
  pipe(V(0,10,0),V(0,12.24,0),.59,steel,metal,24,R)
  const bands=[12.24,13.86,15.18,16.46,17.1]
  for(let i=0;i<bands.length-1;i++){
   const y=bands[i],end=bands[i+1]
   pipe(V(0,y,0),V(0,end,0),R,i===1?0x7d786c:red,metal,24)
   pipe(V(0,y-.04,0),V(0,y+.032,0),R+.067,steel,metal,24)
  }
  pipe(V(0,17.1,0),V(0,18.87,0),R+.25,grey,metal,24,.29)
  pipe(V(0,18.83,0),V(0,19.6,0),.365,red,metal,10)
  box(0,19.66,0,.92,.169,.92,steel)
  for(const s of [-1,1])pipe(V(3.4+.39*s,.1,1.44),V(3.4+.39*s,13.2,1.44),.045,steel)
  for(let k=0;k<36;k++)box(3.4,k*.337+.26,1.44,.82,.044,.06,red,metal)
  wall(3.4,0,1.44,.85,13,.122)
  for(const s of [-1,1])box(.625*s,14.51,R-.088,.068,.387,.205,steel)
  plaque('WASSER 04',0,14.51,R+.034,1.76,.46,'#64483a')
  for(const s of [-1,1])pipe(V(s*2.481,16.91,0),V(s*2.481,20.55,0),.038,steel)
  box(0,19.91,0,.214,.347,.215,0xff3824,lit)
  beacon=halo(0,19.95,.21,4.1,0xff1b10,1)
 })
 separate('tower')
 // Timber breastwork, mesh panels, warning stripes and four open gates.
 const meshMat=new T.MeshLambertMaterial({map:canvas(128,128,(g)=>{
  g.strokeStyle='#a69f8b';g.lineWidth=3
  for(let i=-128;i<=256;i+=32){
   g.beginPath();g.moveTo(i,0);g.lineTo(i+128,128);g.moveTo(i,0);g.lineTo(i-128,128);g.stroke()
  }
 }),side:T.DoubleSide,alphaTest:.25,vertexColors:true})
 meshMat.userData.density=1.35
 const relays=torWorks({root,isolate,historic,repeat,footStairs,local,world,wall,box,beam,pipe,rect,surface,face,flat,plaque,wood,metal,tin,shingles,
  shade,spill,fire,lit,canvas,lights,brick,plaster,wire,lantern,halo,meshMat,separate,V,range,pick,planks},parts)
 // The watch barrel feeds both the nearest-light solver and the
 // wet ground reflections, so the spill is visible from either direction.
 local(4.16,23.27,0,()=>{
  const ring=(y,h,r,col,m=plain)=>pipe(V(0,y,0),V(0,y+h,0),r,col,m,14)
  ring(0,.683,.276,0x643e2e)
  for(const y of [.021,.213,.462,.658])ring(y,.028,.291,0x4a4642)
  for(let j=0;j<14;j++)local(0,0,j*F/14,()=>{
   box(0,.578,.271,.052,.018,.008,0xfa6520,lit)
   box(.031,.529,.271,.014,.014,.009,0xb44b21,lit)
   box(.055,.294,.265,.009,.348,.011,0x382b26)
  })
  ring(.682,.009,.266,0xa63713,lit)
  const blaze=campLight(null,null,1)
  blaze.position.copy(world(0,0,0));root.add(blaze)
  halo(0,1.045,0,2.4,0xff6214,.4)
  wall(0,.35,0,.53,.71,.53)
  lights.push({...world(0,1.38,0),color:0xff873c,heat:true})
 })
 separate('barrel')
 // Separate seed so the simulation, room layout and spawn order don't change.
 {
  let s=547
  const roll=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
  const stalk=[0x967549,0x6e5d40,0xac8b55,0x7c6a4b,0x665237,0x4f432e]
  for(const side of [-1,1])for(let k=0;k<174;k++){
   const z=roll()*65-32,x=side*(2.76+roll()*3.67+.39*sin(z*.28))
   if(abs(z-21*Math.round(z/21))<1.18||hypot(x-4.16,z-23.27)<.59)continue
   const height=(.145+.56*roll())*min(1,.4+abs(x)*.14),r=.11+.23*roll()
   for(let j=0;j<16;j++){
    const a=j*2.4,w=.008+.017*roll(),d=roll()*r,u=cos(a),v=sin(a)
    const X=x+d*u,Z=z+d*v,h=height*(.44+.64*roll()),tip=d*(.25+.6*roll())
    const c=stalk[floor(roll()*6)],end=V(X+tip*u+.06,h,Z+tip*v)
    surface([V(X-v*w,-.025,Z+u*w),V(X+v*w,-.025,Z-u*w),end],c)
    if(j%5===2&&h>.27){
     surface([end,V(end.x+.025,end.y+.125,end.z+v*.03),V(end.x+.025,end.y+.047,end.z+.012)],0xc6a470)
    }
   }
   const u=x-side*(.25+roll()*.87),d=roll()*.073+.028,cap=V(u,d*.39,z)
   if(fixed){props.pebble(u,z,d);continue}
   const rock=[V(u-d,-.012,z),V(u,.003,z+d),V(u+d,.004,z),V(u,-.01,z-d*.8)]
   for(let j=0;j<4;j++)surface([rock[j],rock[(j+1)%4],cap],j===1?0x7d7667:0x50493d)
  }
 }
 const batches=[]
 function flush(exterior,moving=false){
 for(const [m,b] of bins){
  if((m===plain||m.userData.density)&&m!==lime&&m!==fir)brush(m)
  const g=new T.BufferGeometry()
  for(const [key,data,n] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
  if(b.plate)g.setAttribute('plate',new T.Uint8BufferAttribute(b.plate,1))
  g.setIndex(b.i);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox()
  const mesh=new T.Mesh(g,m)
  mesh.name='Village • masonry and utility lines'
  mesh.matrixAutoUpdate=false;(exterior||root).add(mesh)
  const managed=fixed&&!moving&&grid.add(mesh,exterior?null:(b.indoors||0))
  if(!exterior&&!managed)batches.push([g,b.indoors||0])
 }
 if(fixed){props.flush(exterior||root);oldProps.flush(exterior||root)}
 bins.clear()
 }
 flush()
 walls.waterSources=[]
 const kit={waterSources:walls.waterSources,repeat,staticWorld,historic,isolate,footStairs,local,world,wall,box,beam,pipe,rect,surface,face,flat,plaque,label,pennant,flush,wood,metal,tin,shingles,shade,spill,fire,lit,lampTex,rooms,canvas,lights,brick,plaster,glass,wire}
 let hunt
 yield 'Placing ruins'
 const outskirts=new T.Group(),wrecks=[];scene.add(outskirts)
 for(const r of ruins){
  const {x,z,w,d,style}=r,h=style===1?4.65:3.2
  r.doorX=x;r.doorZ=z+d/2
  // Preserve the v194 sampling stream beyond the replaced building.
  // The art viewer still requests the original architectural studies.
  if(r.hunt&&!parts){
   rooms.push(r)
   const previous=legacy
   historic(true)
   const door=lodgePoint(r,0,d/2);r.doorX=door.x;r.doorZ=door.z
   oriented=true
   isolate(()=>{hunt=huntingCamp(kit,r,outskirts,walls,chimneys)})
   oriented=false
   historic(previous)
   for(let j=0;j<1875;j++)rand()
   continue
  }
  if(r.outfit&&!parts)continue
  rooms.push(r)
  local(x,z,0,()=>{
   const hue=pick([0xe9d7b7,0xc8b69a,0xeeb48a,0xb1b5a0]),m=[plaster,brick,wood][style]
   flat(0,.038,0,w,d,0x543e34,wood)
   flat(0,.054,0,w,d,0x17100a,shade)
   flat(0,.01,0,w+3,d+3,0x111718,shade)
   for(const s of [-1,1]){
    const f=d*.5*s
    for(const j of [-1,1]){
     const cx=j*(w*.25+.5),width=w*.5-1
     const fill=(x,y,a,b)=>{
      box(x,y+b*.5,f,a,b,.24,hue,m);wall(x,y,f,a,b,.24,m)
     }
     fill(cx,0,width,.95);fill(cx,2.11,width,h-2.11)
     for(const side of [-1,1])fill(cx+side*(width/4+.43),.95,width/2-.86,1.16)
     box(cx,.96,f,1.91,.09,.35,worn,wood)
     if(rand()<.64)beam(V(cx-.95,1.26,f+.135),V(cx+.89,1.8,f+.135),.2,.086,worn,wood)
    }
    box(0,h-.26,f,2,.52,.26,hue,m)
    for(const j of [-1,1])box(j*1.04,h*.5,f,.16,h,.36,tar,wood)
    box(s*w/2,h*.5,0,.25,h,d,hue,m);wall(s*w/2,0,0,.25,h,d,m)
    // A different silhouette for each ruined building. Ridge and eaves
    // are in the same plane as the end trusses, even where tiles fell in.
    const rise=[3.71,2.18,4.3][style],lead=[0xb16045,0x79848d,0x586c79][style]
    const frame=style===0?0x5f3629:0x483b35
    const material=style===1?tin:shingles
    const slope=V(s*(w/2+.43),-rise-.22,0)
    const count=ceil(d/1.24),dz=(d+.46)/count
    for(let i=0;i<=count;i++){
     const z=dz*i-d/2-.23
     beam(V(0,h+rise,z),V(s*w*.53,h-.12,z),.136,.14,frame,wood)
     if(i===count)continue
     const u=rand()
     if(u<.166)continue
     const remain=u<.32?.56:1
     rect(V(slope.x*remain*.5,h+rise+.06+slope.y*remain*.5,z+dz/2),V(0,0,dz+.01),slope.clone().multiplyScalar(remain),lead,material,z*.22,0,dz*.22,slope.length()*.22*remain)
    }
    box(0,h,f,w+.55,.18,.22,frame,wood)
    const u=w*.5*s,Z=f+.14*s
    surface([V(-w/2,h,f),V(w/2,h,f),V(0,h+rise,f)],style===0?0xe7d9b8:hue,m)
    for(const j of [-1,1]){
     const x=j*w/2
     beam(V(x,h,Z),V(0,h+rise,Z),.176,.167,frame,wood)
     box(x,h*.5,f,.211,h,.286,frame,wood)
     if(style===0){
      box(x*.5,h+rise*.25,Z,.16,rise*.5,.125,frame,wood)
      beam(V(.5*x,h,Z),V(.013,h+rise*.65,Z),.105,.096,frame,wood)
      box(x*.6,2.36,Z,w*.386,.137,.127,frame,wood)
      beam(V(.223*x,.23,Z),V(.384*x,2.29,Z),.144,.116,frame,wood)
      beam(V(.78*x,2.29,Z),V(.97*x,.19,Z),.134,.112,frame,wood)
     }else if(style===1){
      for(let i=0;i<3;i++){
       const a=(.3+i*.268),cap=h+rise*(1-a)+.873
       box(x*a,cap-.61,f,x>0?2.18:2.1,1.22,.286,0xd2bba0,brick)
       box(x*a,cap,f,2.193,.12,.383,grey,metal)
      }
     }else{
      box(x*.39,h+rise*.29,Z,.176,rise*.58,.164,tar,wood)
      beam(V(0,h,Z),V(x*.61,h+rise*.36,Z),.176,.125,frame,wood)
     }
    }
    box(0,h+rise*.49,Z,.149,rise*.98,.17,frame,wood)
    box(u,h-.02,0,.18,.193,d+.56,frame,wood)
    if(style===0){
     for(let k=-1;k<2;k++){
      const z=k*d*.286
      box(u,h*.5,z,.289,h,.152,frame,wood)
      beam(V(u+.148*s,.263,z-.99),V(u+.148*s,h-.29,z+.93),.153,.098,frame,wood)
     }
     box(u,h*.72,0,.31,.159,d,frame,wood)
    }else if(style===1){
     for(let k=-2;k<3;k++)box(u,h*.5,k*d*.23,.483,h+.24,.262,0xae8f78,brick)
     box(u,h-.61,0,.412,.221,d+.07,0xd4c2ab,plaster)
    }
    for(let k=0;k<10;k++){
     const u=s*range(1.6,w/2-.36),v=range(-d*.4,d*.4)
     repeat('debris',()=>box(u,.08,v,range(.2,.75),range(.09,.24),range(.16,.42),pick(planks),brick))
    }
   }
   if(style===0){
    box(-3,h,1,.71,h*1.55,.68,grey,brick)
    box(-3,h*1.78,1,.85,.18,.81,tar,brick)
    wall(-3,0,1,.71,h*1.8,.68)
   }else if(style===1){
    for(const u of [-6,6])for(const j of [-1,1]){
     pipe(V(u,0,j*3),V(u,h+1,j*3),.15,grey,metal)
     wall(u,0,j*3,.3,h,.3)
    }
   }
   isolate(()=>{
    // Keep failed tie-beams above the usable doors and window openings.
    for(const s of [-1,1]){
     const z=s*(d*.5+.143)
     for(const j of [-1,1]){
      const width=w*.5-1.13,x=j*(w*.25+.565)
      box(x,.308,z,width,.61,.112,0x807c6b,brick)
      box(j*(w*.5-.13),.54,z,.387,1.07,.315,0x777468,brick)
      beam(V(j*(w*.5-.13),h-.93,z),V(j*(w*.5-1.14),h,z),.21,.14,0x483730,wood)
     }
     const height=h+[3.71,2.18,4.3][style]
     for(let j=0;j<4;j++){
      const t=j*.223
      beam(V(s*t,height-.26*t,z),V(s*(t+.91),height-.23*t+.21+.49*cos(5*j),z+s*.14*j),.106,.135,0x70543b,wood)
     }
    }
   })
   derelict(style,w,d)
  })
  const zone=new T.Group();zone.name=r.name;outskirts.add(zone);wrecks.push({x,z,zone})
  flush(zone)
 }
 yield 'Preparing landmarks'
 const monuments=parts?null:mythSites(scene,walls)
 const camps=frontier(scene,kit)
 yield 'Preparing lodges and outposts'
 const lodgesTick=lodges(scene,kit),postsTick=outposts(scene,kit)
 if(!parts)batchHalos(root,fixedHalos)
 let lastInside=false
 return {root,walls,rooms,lights,chimneys,freight,feast,feastInk,outskirts,hunt,relays:relays?.control,update(t,inside=false,cam,camera,wind,night,rain){
  hunt?.update(t,cam,inside,night,rain)
  relays?.update(t,cam,inside,wind,night)
  const reach=max(176,campRange(cam?.opticZoom||0,scene.fog?.density)+18)
  root.visible=!cam||abs(cam.x)<reach+42&&cam.z> -reach-98&&cam.z<reach+52
  outskirts.visible=!inside
  if(!parts){setHearthClock(t,scene.fog?.density);flutter(t)}
  camps(t,cam,inside)
  barracksTick?.(t,cam)
  hallTick?.(t,cam)
  lodgesTick(t,cam,inside)
  postsTick(t,cam,inside)
  monuments?.(t,cam,reach)
  if(!inside&&cam)for(const w of wrecks)w.zone.visible=abs(w.x-cam.x)<reach&&abs(w.z-cam.z)<reach
  grid.update(cam,camera,inside,scene.fog?.density)
  props?.update(cam,inside,scene.fog?.density)
  oldProps?.update(cam,inside,scene.fog?.density)
  if(lastInside!==inside){
   for(const [geo,count] of batches)geo.setDrawRange(0,inside?count:Infinity)
   lastInside=inside
  }
  const flash=max(0,sin(t*2.94))**9
  beacon.material.opacity=.2+flash*.8;beacon.scale.setScalar(2.2+flash*3.7)
 }}
}
