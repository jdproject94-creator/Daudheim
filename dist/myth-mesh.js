// Inverted monuments of the Dornwald. Positions here are local metres.
// One indexed batch per material and moving part, built on first approach.
import * as T from './lib/three.module.min.js'
import {brush} from './pigment.js'
import {myths} from './myths.js'
import {rng} from './sector.js'

const {PI,sin,cos,hypot,abs,min,max}=Math,tau=PI*2
const stone=0x554f52,slate=0x3e4346,black=0x212631,steel=0x677885,verdigris=0x437977
const bronze=0xb27348,gilt=0xe2ad64,sand=0xa98b6e,ivory=0xd7c6a0,tar=0x492f28
const ice=0x8ceef6,blood=0xff5f42,amber=0xffbc57,violet=0xcb99ff
let paint,hot
function materials(){
 if(paint)return
 const data=new Uint8Array(128*128*4),rand=rng(55467)
 for(let z=0;z<128;z++)for(let x=0;x<128;x++){
  const k=(x+z*128)*4,u=x*.049087,v=z*.049087
  const l=sin(4*v+sin(u*3)+1.3*sin(7*u+5*v)+sin(11*v))
  const scale=sin(u*9+cos(v*8))+cos(v*4+sin(u*12))
  const seam=Math.abs(sin(8*v+u*2+sin(3*u+v*2)))<.062
  const f=max(28,min(244,168+16*cos(4*v-u)+9*sin(11*u+9*v)+26*l+rand()*33-(l<-.96?32:0)-(seam?42:0)-(scale>1.45?30:0)))
  data[k]=f-(scale>1.45?22:0);data[k+1]=f;data[k+2]=f+(l<-.75?6:0)-(scale>1.45?34:0);data[k+3]=255
 }
 const map=new T.DataTexture(data,128,128)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.NearestFilter;map.minFilter=T.NearestFilter
 map.generateMipmaps=false;map.needsUpdate=true
 paint=brush(new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,flatShading:true}),'prop')
 hot=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=V(0,1),right=V(1),front=V(0,0,1)
const markers=[null,'dial','loom','bones','horn','keel','well','serpent']

// Keep the passage through each site clear. The three strands at the loom
// end above the bowl at centre, near enough to inspect from every angle.
function solids(i,add){
 switch(i){

  case 1:for(const s of [-1,1])add(5.6*s,0,1.65,1.65,9);break
  case 2:for(const [x,z] of [[0,-4.7],[4.1,1.5],[-4.1,1.5]])add(x,z,1.46,1.46,8);add(0,0,1,1,1.13);break
  case 3:for(let j=0;j<7;j++)for(const s of [-1,1])add(s*(2.53+.52*sin(j*.53)),(j-3)*2.12,.71,.74,2.6);break
  case 4:for(const s of [-1,1])add(s*2.8,0,1,2.1,5);break
  case 5:for(const s of [-1,1])for(const j of [-1,1])add(6.1*s,3.8*j,.91,.91,3.3);break
  case 6:for(let j=0;j<12;j++){const a=tau*j/12;if(j!==0&&j!==6)add(3.25*sin(a),3.25*cos(a),1.49,1.49,.86)}break
  case 7:for(const x of [-8.8,-2.8,3.2,8.6])add(x,x<-3?-1:0,1.96,2,3);break
 }
}

export function mythModel(site){
 materials()
 const root=new T.Group(),drift=new T.Group(),orbit=new T.Group()
 root.add(drift,orbit);root.name=site.name
 const idx=markers.indexOf(site.id.slice(5)),rand=rng(393793+idx),color=new T.Color()
 const batches=new Map(),runes=[
  [[0,0,0,1],[0,.52,.5,.83],[0,.24,.34,.45]],
  [[0,0,0,1],[0,1,.48,.64],[0,.38,.48,.64],[0,.38,.42,0]],
  [[0,0,0,1],[0,1,-.4,.64],[0,1,.4,.64]],
  [[0,0,0,1],[0,.4,-.42,.82],[0,.4,.42,.82]],
  [[0,0,.48,.5],[.48,.5,0,1],[0,1,-.48,.5],[-.48,.5,0,0]],
  [[.45,0,-.45,1],[-.45,0,.45,1]]
 ]
 function face(points,ink,object,lit){
  const key=object.id*2+Number(lit)
  let b=batches.get(key)
  if(!b)batches.set(key,b={object,lit,p:[],c:[],uv:[],i:[]})
  const offset=b.p.length/3
  color.set(ink).multiplyScalar(lit?1:.77+.39*rand())
  const u=rand(),v=rand()
  for(const p of points){
   b.p.push(p.x,p.y,p.z)
   b.c.push(color.r,color.g,color.b)
   b.uv.push(u+.19*p.x+.16*p.z,v+.15*p.y+.09*p.z)
  }
  for(let i=1;i<points.length-1;i++)b.i.push(offset,offset+i,offset+i+1)
 }
 // Parallel rings follow a polyline. A common reference axis keeps the
 // tapered cross-section from flipping through bends in horns and ribs.
 function tube(path,ink,sides=6,obj=root,lit=false,ref=front,twist=.25){
  let last
  for(let j=0;j<path.length;j++){
   const p=path[j],center=V(...p),a=V(...path[max(0,j-1)]),b=V(...path[min(path.length-1,j+1)])
   const tangent=b.sub(a).normalize()
   const u=V().crossVectors(tangent,abs(tangent.dot(ref))>.997?(abs(tangent.y)<.9?up:right):ref).normalize()
   const v=V().crossVectors(tangent,u)
   const ring=[]
   for(let k=0;k<sides;k++){
    const alpha=tau*(k+twist)/sides
    ring.push(center.clone().addScaledVector(u,p[3]*cos(alpha)).addScaledVector(v,(p[4]??p[3])*sin(alpha)))
   }
   if(last)for(let k=0;k<sides;k++){
    const m=(k+1)%sides
    face([last[k],last[m],ring[m],ring[k]],Array.isArray(ink)?ink[(j-1)%ink.length]:ink,obj,lit)
   }
   if(!j||j===path.length-1)face(j?ring:ring.slice().reverse(),Array.isArray(ink)?ink[0]:ink,obj,lit)
   last=ring
  }
 }
 const rod=(a,b,w,ink,obj=root,lit=false,n=5)=>tube([[...a,w],[...b,w]],ink,n,obj,lit)
 const post=(x,z,path,ink=slate,n=8,obj=root,lit=false)=>tube(path.map(([y,r,s=r])=>[x,y,z,r,s]),ink,n,obj,lit,front,.5)
 const gem=(x,y,z,w,h,ink,obj=root,lit=false)=>post(x,z,[[y-h,.01],[y-h*.3,w],[y+h*.32,w*.85],[y+h,.008]],ink,5,obj,lit)
 function rune(x,y,z,height,id,ink,obj=root){
  for(const [a,b,c,d] of runes[id%runes.length])rod([x+height*a*.7,y+b*height,z],[x+height*c*.7,y+d*height,z],height*.032,ink,obj,true,3)
 }
 function arch(x,y,z,rx,ry,w,ink,obj=root,lit=false,start=0,end=tau,n=24){
  const points=[]
  for(let j=0;j<=n;j++){const a=start+(end-start)*j/n;points.push([x+rx*cos(a),y+ry*sin(a),z,w])}
  tube(points,ink,lit?4:7,obj,lit)
 }
 const shards=(radius,k,height,hue)=>{
  for(let i=0;i<k;i++){
   const a=i*tau/k,v=rand(),x=radius*sin(a),z=radius*cos(a),y=height+(v-.5)*2.2
   gem(x,y,z,.09+.23*rand(),.2+.36*rand(),i%4?slate:hue,orbit,!(i%4))
  }
 }
 function dial(){
  for(const s of [-1,1]){
   post(s*5.6,0,[[-.32,1.17],[.5,1.16],[.78,.71],[5,.63],[5.18,.88],[5.62,.83],[6.2,.42],[9.3,.03]],[slate,stone,steel,gilt,verdigris,gilt,slate],6)
   rune(5.6*s,2.52,.73,1,4,amber)
  }
  arch(0,8.23,0,5.2,5.2,.37,[bronze,verdigris,verdigris,verdigris],root,false,0,tau,40)
  arch(0,8.23,.13,4.84,4.84,.05,amber,root,true,0,tau,40)
  drift.position.y=8.23
  arch(0,0,0,4.36,4.36,.157,gilt,drift)
  for(let j=0;j<32;j++){
   const a=tau*j/32,c=cos(a),s=sin(a),l=j%4?4.68:5.8
   rod([4.04*c,4.04*s,0],[l*c,l*s,0],j%4?.048:.135,bronze,drift)
   if(!(j%4))gem(l*c,l*s,0,.14,.19,amber,drift,true)
  }
  arch(0,0,0,3.6,3.6,.11,verdigris,drift)
  for(const s of [-1,1])rod([0,.15*s,.09],[0,3.65*s,.09],.09,gilt,drift)
  post(0,0,[[6.87,.1],[7.16,.86],[7.99,1.22],[8.73,1.24],[9.26,.86],[9.58,.13]],[gilt,steel,black,slate,gilt],12,orbit)
  shards(2.52,15,8.23,amber)
 }
 function loom(){
  const tones=[amber,ice,violet]
  for(const [i,[x,z]] of [[0,-4.7],[4.1,1.5],[-4.1,1.5]].entries()){
   const height=i?7.7:10.1
   post(x,z,[[-.57,1.08],[.47,1.04],[.68,.79],[1.28,.87],[1.37,.74],[height-2,.49],[height-1.63,.65],[height-1,.59],[height,.04]],[stone,gilt,steel,bronze,slate,verdigris,bronze,stone],7)
   for(let j=0;j<3;j++)rune(x,1.72+j*1.08,z+.76,.78,2*i+j,tones[i])
   for(let j=0;j<4;j++){
    const y=height-1.23-.41*j
    post(x,z,[[y,.67],[y+.076,.67]],j===2?tones[i]:gilt,8,root,j===2)
    const next=[[4.1,1.5],[-4.1,1.5],[0,-4.7]][i],a=next[0],b=next[1]
    const dy=[7.7,7.7,10.1][i]-height
    tube([[x,y,z,.027],[(3*x+a)/4,y+dy*.25-.58,(3*z+b)/4,.024],[(x+a)/2,y+dy*.5-.74,(z+b)/2,.026],[(x+3*a)/4,y+dy*.75-.58,(z+3*b)/4,.025],[a,y+dy,b,.026]],tones[i],3,root,true)
    if(j===1)tube([[x,y,z,.051],[x*.6,4.54,z*.6,.041],[x*.3,3.88,z*.3,.031],[0,3.26,0,.042]],tones[i],4,root,true)
   }
   for(let j=0;j<3;j++)gem(x+(rand()-.5)*1.4,height+.2+j*.46,z,.12,.25,tones[i],drift,true)
  }
  post(0,0,[[-.16,.62],[.17,.62],[.29,.43],[.81,.35],[.92,.58],[1.13,.7],[1.15,.56],[1.01,.38]],[stone,bronze,slate,gilt,verdigris,gilt,bronze],10)
  post(0,0,[[1.02,.398],[1.046,.397]],ice,10,root,true)
  gem(0,3.19,0,.32,.88,gilt,drift)
  arch(0,3.19,0,.64,.64,.021,ice,drift,true)
  shards(1.08,9,3.74,violet)
 }
 function bones(){
  for(let j=0;j<7;j++){
   const z=(j-3)*2.12,r=2.53+.52*sin(j*.53),h=5.3+sin(j*.66)*1.28
   for(const s of [-1,1]){
    const x=s*r
    tube([[x,-.24,z,.24],[x,.85,z+.16,.31],[x*1.26,2.83,z+.36,.42,.29],[x*1.17,h-.96,z+.56,.4,.29],[x*.76,h-.23,z+.81,.56,.37],[0,h+.22,z,.48]],[stone,sand,ivory,ivory,sand],6)
    rod([x,.57,z+.28],[x*1.19,2.44,z+.49],.044,amber,root,true)
    tube([[x*.24,h,z,.26],[x*.48,h+.79,z-.27,.11],[x*.68,h+.89,z-.86,.031]],ivory,5)
   }
   gem(0,h+.48,z,.85,1.12,sand)
   tube([[0,h+.64,z,.4],[0,h+1.5,z-.42,.2],[0,h+2.05,z-1.2,.02]],ivory,6)
   if(j<6)rod([0,h+.47,z],[0,5.7+sin((j+1)*.66)*1.28,z+2.12],.42,sand)
   gem(.33*sin(j),h-.56,z,.115,.31,amber,drift,true)
  }
  for(const s of [-1,1]){
   tube([[s*.4,5.35,6,.56],[s*1.45,6.63,6.8,.43],[s*1.65,6.25,7.54,.53],[s*1.39,5.63,8.17,.21],[s*.6,5.42,8.63,.24]],ivory,6)
   tube([[s*1.23,6.45,7.06,.42],[s*1.69,7.97,6.34,.34],[s*2.24,8.41,4.86,.16],[s*1.78,8.9,4.25,.015]],sand,6)
   gem(s*1.25,5.93,7.48,.26,.33,amber,drift,true)
   gem(s*.54,5.06,8.7,.152,.46,ivory)
  }
  tube([[0,6.24,6.37,1.18],[0,6.47,7.11,1.23],[0,5.81,7.93,.71],[0,5.52,8.96,.82]],sand,8,root,false,up)
 }
 function horn(){
  for(const s of [-1,1]){
   post(2.8*s,0,[[-.31,1.17],[.41,1],[.79,.69],[4.21,.54],[4.33,.86],[4.72,.81],[5.06,.74],[6,.12]],[slate,stone,tar,steel,bronze,steel,ivory])
   rune(2.8*s,1.5,.65,.9,s>0?0:4,amber)
   rod([2.8*s,3.6,0],[s*1.43,4.72,0],.34,tar)
  }
  const arc=[[-4.5,5.76,0,.167],[-5.24,6.27,0,.23],[-5.95,6.19,0,.43],[-6.47,5.41,0,.48],[-6.14,4.43,0,.55],[-4.46,4.01,0,.67],[-2.78,4.26,0,.78],[0,4.71,0,.97],[2.87,5.73,0,1.31],[4.13,6.76,0,1.82],[5.1,8.63,0,2.64],[5.37,9.11,0,3.28]]
  tube(arc,[gilt,verdigris,bronze,verdigris,bronze,verdigris,bronze,verdigris,bronze,verdigris,bronze],10)
  for(const k of [1,3,5,7,9,11]){
   const [x,y,z,r]=arc[k],[X,Y]=arc[k-1],dx=x-X,dy=y-Y,d=hypot(dx,dy),u=dx/d,v=dy/d
   tube([[x-.127*u,y-.127*v,z,r+.08],[x+.153*u,y+.153*v,z,r+.136]],gilt,10)
   tube([[x+.16*u,y+.16*v,z,r-.061],[x+.166*u,y+.166*v,z,r-.08]],black,10)
   if(k===11)tube([[x+.167*u,y+.167*v,z,r*.6],[x+.19*u,y+.19*v,z,r*.57]],amber,10,root,true)
  }
  for(let j=0;j<15;j++)gem(5.2+rand()*3,10+rand()*3,rand()*4-2,.08,.28,amber,drift,true)
 }
 function keel(){
  for(const s of [-1,1])for(const j of [-1,1]){
   post(6.1*s,3.8*j,[[-.46,.7],[.28,.68],[.52,.52],[3.44,.37],[3.96,.62],[4.24,.56],[4.78,.05]],[stone,steel,slate,bronze,steel,stone])
   rune(6.1*s,1.18,3.8*j+.47,.89,s===j?3:5,ice)
  }
  const hull=[[-10,9,.36],[-9,6,.84],[-7.5,4.63,1.63],[-4,3.73,2.52],[0,3.54,2.86],[4,3.73,2.52],[7.5,4.63,1.63],[9,6,.84],[10,9,.36]]
  for(const s of [-1,1]){
   for(let j=0;j<6;j++){
    const t=j/5
    tube(hull.map(([x,y,r])=>[x,y+t*1.94,.89*r*s*t,.21,.149]),j===5?bronze:j%2?tar:0x623c2b,5,drift)
   }
   for(let j=-6;j<=6;j++){
    const x=j*1.11,y=5.08+.019*x*x,z=s*(2.84-.021*x*x)
    tube([[x,y,z,.52],[x,y,z+s*.14,.55]],j%2?verdigris:bronze,10,drift)
    gem(x,y,z+s*.16,.12,.12,steel,drift)
   }
   tube([[s*10,9,0,.44],[s*10.25,11.4,0,.39],[s*10.96,11.71,0,.64],[s*11.92,11.34,0,.23]],bronze,6,drift)
   for(const j of [-1,1])gem(s*11.02,11.81,.54*j,.1,.096,ice,drift,true)
   rod([s*8.37,7,0],[0,15,0],.053,stone,drift)
  }
  rod([0,4.7,0],[0,16,0],.23,tar,drift)
  rod([-5.35,14,.18],[5.35,14,.18],.155,tar,drift)
  for(let j=0;j<18;j++){
   const x=j*.55-4.95,drop=j%5===1?4.37:6.47+rand()*1.44
   const point=(X,t)=>V(X,13.97-drop*t,.39+1.34*sin(PI*t))
   for(let i=0;i<4;i++)face([point(x,i/4),point(x+.548,i/4),point(x+.548,(i+1)/4),point(x,(i+1)/4)],(j>>1)%2?0x8c3830:0xb9a590,drift,false)
  }
  rune(0,9,1.92,3.65,3,ice,drift)
 }
 function well(){
  for(let j=0;j<12;j++){
   if(j===0||j===6)continue
   const a=tau*j/12,x=3.25*sin(a),z=3.25*cos(a),h=(j===3||j===9)?6:.82
   post(x,z,[[-.33,.87],[.39,.86],[.52,.78],[h,.76],[h+.153,.84]],[stone,bronze,slate,verdigris],6)
   if(h>1)rune(x,1.66,z+.79,1.9,0,ice)
  }
  post(0,0,[[.02,2.81],[.041,2.81]],verdigris,16)
  for(let j=0;j<5;j++){
   const a=3.4+j*.61
   const path=[]
   for(let k=0;k<=12;k++){
    const h=k*.42+.33,t=a+h*.86,r=1.67-.98*sin(h*.62)
    path.push([r*cos(t),h,r*sin(t),.067+.037*cos(a-h)])
   }
   tube(path,j%2?verdigris:ice,5,orbit,!(j%2),up)
  }
  arch(0,5.85,0,3.37,3.37,.218,steel,root,false,0,PI)
  arch(0,5.85,0,3.13,3.13,.039,ice,root,true,0,PI)
  gem(0,6.54,0,1,1.47,verdigris,drift)
  gem(0,6.54,.9,.29,.61,ice,drift,true)
  shards(1.96,18,6.17,ice)
 }
 function serpent(){
  const path=[[-8.8,-1,-1,1],[-8.6,2,-1,1.2],[-7.6,4.5,-.7,1.17],[-5.8,5.4,-.3,1.25],[-4,4.54,0,1.12],[-3,2,0,1.1],[-2.8,-1,0,1.06]]
  for(const j of [0,1]){
   const line=j?[[3.2,-1,0,.99],[3.2,3,0,1.1],[3,6,0,1.22],[1.1,8,0,1.55],[-1.3,7.9,0,1.66],[-2.7,7.48,0,1.1]]:path
   tube(line,[slate,verdigris,slate,verdigris],9)
   for(let k=1;k<line.length;k++)for(const s of [-1,1]){
    const [x,y,z,r]=line[k],[X,Y,Z,R]=line[k-1]
    tube([[X,Y,Z+s*R*.96,.066],[(x+X)*.5,(y+Y)*.5-.24,(z+Z+s*(r+R))*.5,.096],[x,y,z+s*r*.96,.066]],gilt,4)
    gem(x,y,z+s*r,.11,.17,ice,root,true)
   }
  }
  tube([[8.6,-1,0,1],[8.6,2,0,.96],[9.1,3.1,0,.51],[10.6,4,0,.022]],verdigris)
  for(const s of [-1,1]){
   gem(-1.3,8.33,1.55*s,.27,.37,blood,root,true)
   tube([[-.83,8.82,.65*s,.36],[.1,10.37,1.1*s,.28],[1.64,10.78,1.42*s,.017]],ivory)
   for(let j=0;j<5;j++)gem(-2.75+j*.47,6.54,.72*s,.103,.41,ivory)
  }
  tube([[-2.84,5.69,0,.44],[-.1,6.3,0,.56],[2,6.76,0,.67]],slate)
  gem(-3.61,6.15,0,.21,.51,blood,drift,true)
 }
 ;[null,dial,loom,bones,horn,keel,well,serpent][idx]()
 // Battered plinths occupy the base of each existing solid only.
 solids(idx,(x,z,w,d,h)=>{
  const r=min(w,d)*.49,H=min(.51,h*.26)
  post(x,z,[[-.19,r],[H*.46,r*.986],[H*.76,r*.88],[H,r*.76]],[slate,stone,verdigris],7)
 })
 for(const {object,lit,p,c,uv,i} of batches.values()){
  const g=new T.BufferGeometry()
  for(const [name,data,n] of [['position',p,3],['color',c,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,n))
  g.setIndex(i);g.computeVertexNormals();g.computeBoundingSphere()
  object.add(new T.Mesh(g,lit?hot:paint))
 }
 function pose(clip,t){
  if(idx===1)drift.rotation.z=t*.25
  else drift.position.y=sin(t*.75)*(idx===5?.33:.16)
  orbit.rotation.y=t*.5
 }
 return {root,pose,clips:{Drift:tau*4},yaw:[.39,.44,.25,.49,.41,.47,.31,.4][idx],pitch:.18}
}

export function mythSites(scene,walls){
 const slots=myths.map(site=>{
  solids(markers.indexOf(site.id.slice(5)),(x,z,w,d,h)=>walls.push({x:site.x+x,z:site.z+z,y:0,w,d,h}))
  return {site}
 })
 return function update(t,cam,reach){
  for(const slot of slots){
   const {x,z}=slot.site
   const near=!!cam&&abs(x-cam.x)<reach+20&&abs(z-cam.z)<reach+20
   if(near&&!slot.model){
    slot.model=mythModel(slot.site)
    slot.model.root.position.set(x,0,z)
    scene.add(slot.model.root)
   }
   if(slot.model){
    slot.model.root.visible=near
    if(near)slot.model.pose('Drift',t)
   }
  }
 }
}

