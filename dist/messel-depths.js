import {treePaint,grow,treeGeometry} from './boughs.js'
// Survey datum at the rim. All geometry uses the specimen apron for y=0.
// Each bench exposes another bed of shale below the old quarry.
import {monument} from './monument.js'
import * as T from './lib/three.module.min.js'
const V=(...p)=>new T.Vector3(...p),{sin,cos,PI,abs,max,min}=Math
const tar=0x1a2427,steel=0x677675,iron=0x414d4f,ochre=0xc88834,red=0xd84420,lit=0xffdc99
import {liftState,pitDepth,shaftX as X,shaftZ as Z} from './messel-route.js'
export {liftState,pitDepth}
const top=pitDepth,N=100,az=i=>i*PI*2/N
export const atLift=p=>Math.hypot(p.x-X,p.z-Z)<5.7
export function atSamples(p){
 const d=p.z-10.3
 if(d<.5||d>3.3||cos(p.yaw)<.36||abs(p.pitch)>.85)return false
 const hit=p.x-d*Math.tan(p.yaw)
 return abs(hit-7)<2.36&&abs(p.x-7)<3.05
}

export function cut(k,random,scene){
 const {face,shape,stone,slate,core,beam,box,pipe,flare,direct,wire}=k
 const lip=[],fault=[],wall=[],next=i=>(i+1)%N
 for(let i=0;i<N;i++){
  const a=az(i)
  lip.push(34+2.6*sin(3*a+.42)+1.5*cos(7*a)+random()*1.67)
  fault.push(1.09*cos(3*a)+.58*sin(8*a)+random()*.35)
 }
 // Fine stringers run continuously across polygon boundaries. The darker
 // strip beneath each ledge also reads as a contact shadow from the floor.
 const palette=[
  [0x353539,0x57504a,0x695846],[0x4f4940,0x685345,0x352f30],
  [0x33343a,0x484548,0x3f3c41],[0x4c4440,0x75523f,0x53433d],
  [0x414343,0x535253,0x3c3b3c],[0x6e685d,0x867367,0x514a44],
  [0x766454,0x69564a,0x74594a],[0x665549,0x886e50,0x494338]
 ]
 const levels=[0,16,32,48,64,80,98,116,134,152,170,189,208,227,246,263,top]
 const widths=[0,5.4,10.3,15.3,20.2,25.1,31,37,43,50,57,64,72,81,92,103,115]
 let prev
 function ring(j,f,dr,c,seam=false){
  const verts=[],height=levels[j]+(levels[j+1]-levels[j])*f
  for(let i=0;i<N;i++){
   const a=az(i),r=lip[i]+widths[j]+dr+random()*(seam?.31:1.46)+1.39*sin(a*6+j*.61)
   const y=height===0?-.56:height+fault[i]*min(1,(top-height)/9)+random()*(seam?.13:.45)
   verts.push(V(sin(a)*r,y,cos(a)*r))
  }
  if(prev)for(let i=0;i<N;i++){
   const n=next(i)
   const tint=(.79+.21*random())*(.87+.12*sin(az(i)*11+j))*(i%19===11?.75:1)
   const col=new T.Color(c).multiplyScalar(tint)
   face([prev[i],prev[n],verts[n],verts[i]],col,slate,1.13+(i%4)*.11,max(.16,(verts[i].y-prev[i].y)*.24))
  }
  prev=verts
  return verts
 }
 const base=ring(0,0,0)
 for(let j=0;j<levels.length-1;j++){
  const [low,middle,high]=palette[[0,1,2,1,0,3,0,1,2,4,3,4,5,6,5,7][j]],vein=.24+.28*random()
  ring(j,.105,.32,0x28272a)
  ring(j,vein,1.24,low,true)
  ring(j,vein+.025,1.09,j%2?0xb59770:0x84766a,true)
  ring(j,.745,2.46,middle)
  ring(j,.946,1.87,high)
  const edge=ring(j,1,1.65,0x312f2c,true)
  wall.push(edge)
  if(j<levels.length-2)ring(j,1,widths[j+1]-widths[j],0x463f3b,true)
 }
 // Continue the top bench beneath the visitor road and tree belt.
 for(let i=0;i<N;i++){
  const outer=j=>V(395*sin(az(j)),top-.64,395*cos(az(j)))
  face([prev[i],prev[next(i)],outer(next(i)),outer(i)],0x31392c,slate,6,20)
 }
 // Loose, broken beds just outside the return fence.
 for(let i=0;i<N;i++)for(let n=0;n<4;n++){
  const a=az(i+random()),r=max(27.2,base[i].length()-random()*6),s=.65+random()*1.95
  shape(stone,palette[0][n%3],sin(a)*r,-.24,cos(a)*r,1.4*s,s*.87,s,core,
    new T.Quaternion().setFromEuler(new T.Euler(random()*.59,a,.3)))
 }
 // Pegs, edge rails and lamps follow the actual survey shelf.
 for(let j=0;j<wall.length;j++){
  if(j>5&&!(j%2))continue
  const e=wall[j],raise=(i,h)=>e[i%N].clone().add(V(0,h,0))
  for(let i=0;i<N;i++){
   if((i+7*j)%37>18&&j!==4||j===wall.length-1&&i>=47&&i<=51)continue
   for(const h of [.43,1.23])beam(raise(i,h),raise(i+1,h),.082,.082,iron)
   pipe(raise(i,-.39),raise(i,1.36),.071,steel)
   if((i+j*2)%7!==0)continue
   const p=raise(i,2.8)
   pipe(raise(i,1.25),p,.08,tar)
   const cn=j%3===0?0xffc26b:0xcbe8ed
   box(p.x,p.y,p.z,.79,.42,.43,cn,direct,az(i))
   box(p.x,p.y+.26,p.z,1.12,.18,.8,iron,core,az(i))
   flare(p.x*.988,p.y,p.z*.988,min(11,5+j*.47),cn)
  }
 }
 // The rim is visible from the lift and pit. Reuse the woodland spruce
 // profile and a solid stem without loading the world or its collision map.
 const paint=treePaint(),bins=new Map(),trees=[]
 const batch=m=>{
  if(!bins.has(m))bins.set(m,{m,p:[],c:[],uv:[],ix:[]})
  return bins.get(m)
 }
 const spruce=grow(paint,batch,0)
 bins.clear()
 spruce.distant()
 for(let i=0;i<N;i++)for(let j=0;j<4;j++){
  const p=prev[i].clone().lerp(prev[next(i)],j*.25)
  if(p.z<0&&p.x> -4&&p.x<22)continue
  const scale=(5+random()*10)/17.2
  p.y-=.45
  trees.push(new T.Matrix4().makeRotationY((4*i+j)*2.4).scale(V(scale,scale,scale)).setPosition(p))
 }
 for(let i=0;i<420;i++){
  const x=random()*225-110,z=-163-random()*145
  if(x> -56&&x<62&&z> -250)continue
  const scale=.38+random()*.93
  trees.push(new T.Matrix4().makeRotationY(i*2.4).scale(V(scale,scale,scale)).setPosition(x,top-.9,z))
 }
 for(const [geometry,material] of treeGeometry(bins,paint.wood)){
  const mesh=new T.InstancedMesh(geometry,material,trees.length)
  mesh.name='Messel • rim spruce'
  trees.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
  scene.add(mesh)
 }
 // Cableway, extending from the former pit floor over the new dig. The
 // bucket is parked off the line of the obelisk, clear of the tower.
 const from=wall[4][62],to=wall[4][84],A=from.clone(),B=to.clone()
 for(const p of [A,B]){
  p.y+=9.1
  for(const s of [-1,1]){
   beam(p.clone().add(V(s*2,-9.65,0)),p.clone().add(V(s*.8,0,0)),.47,.47,iron)
   beam(p.clone().add(V(s*2,-9,0)),p.clone().add(V(-s*.95,-1,0)),.21,.21,steel)
  }
  box(p.x,p.y,p.z,4.6,.89,2.43,ochre)
  flare(p.x,p.y+.66,p.z,3.48,red,true)
 }
 for(const d of [-.81,.81])wire(A.clone().add(V(d,0,0)),B.clone().add(V(d,0,0)),4.48,.188)
 const c=A.clone().lerp(B,1/3);c.y-=4.48*4*2/9
 box(c.x,c.y,c.z,2.8,1.4,3.39,tar)
 for(const s of [-1,1])pipe(c.clone().add(V(s*.86,0,0)),c.clone().add(V(s*1.42,-7,0)),.126,iron)
 box(c.x,c.y-7.82,c.z,3.41,1.92,2.61,ochre)
 for(const i of [-1,0,1])box(c.x+i*1.5,c.y-7.82,c.z,.157,2.15,2.7,iron)
}


export function lift(k,scene){
 const {box,beam,pipe,flare,notice,panel,blocker,tape,floorPanel,direct}=k
 const P=(x,y,z)=>V(X+x,y,Z+z),sides=[-1,1],width=2.21,front=X-2.4
 const post=0x975020,angle=-PI/2
 const bar=(x,y,z,w,h,d,c,m)=>box(x+X,y,z+Z,w,h,d,c,m)
 blocker(X,Z,5.31,5.15,top+7)
 // Guides, corner posts, cables up through the head sheaves.
 for(const s of sides){
  for(const t of sides){
   bar(s*width,.53,t*width,.76,1.06,.76,iron)
   bar(s*width,top/2+2,t*width,.31,top+4,.31,post)
   bar(s*width,top/2+2,t*(width+.15),.44,top+4,.078,ochre)
  }
  bar(.13,top/2,s*1.94,.29,top,.13,steel)
 }
 for(let i=1;i<=top/4;i++){
  const y=i*4
  for(const s of sides){
   bar(0,y,s*width,4.57,.245,.21,iron)
   bar(s*width,y,0,.21,.245,4.55,iron)
   if(i>1){
    const a=i%2?width:-width
    beam(P(a,y-4,s*width),P(-a,y,s*width),.188,.16,steel)
    beam(P(s*width,y-4,a),P(s*width,y,-a),.16,.188,steel)
   }
  }
  if(!(i%4)){
   for(const s of sides){
    bar(0,y+.18,s*2.33,4.86,.42,.16,ochre)
    bar(s*2.33,y+.18,0,.16,.42,4.86,ochre)
    bar(-2.44,y+.53,s*2.21,.28,.61,.25,red,direct)
    flare(X-2.61,y+.59,Z+s*2.21,3.81,0xf24f19,true)
   }
   // Tie the mast into the rock behind it on alternate landings.
   if(i%8===0)for(const s of sides){
    const reach=-(29+i*1.59)
    beam(P(s*width,y-2.2,-width),P(s*width,y-2.2,reach),.34,.35,iron)
    beam(P(s*width,y-2.2,-width),P(s*width,y-11,reach),.32,.32,iron)
   }
  }
 }
 // Upper landing and the suspended service bridge to the rim.
 // Open well through the rim platform, clear of the cage.
 for(const s of sides){
  bar(s*2.68,top-.28,0,1.46,.58,6.45,iron)
  bar(0,top-.28,s*2.55,4.17,.58,1.35,iron)
 }
 bar(0,top+4.12,0,6.26,.51,5.21,steel)
 for(const s of sides){
  pipe(P(.61,top+5,s*.83),P(.61,top+5,s*1.29),1.05,tar)
  pipe(P(.61,top+5,s*.81),P(.61,top+5,s*1.34),.63,ochre)
  bar(s*2.85,top+4.5,1.93,.39,.59,.38,red,direct)
  flare(X+s*2.85,top+4.97,Z+1.93,5.5,red,true)
 }
 // Continuous bridge suspension between the head frame and rim abutment.
 const suspension=(s,j)=>P(s*1.78,top+17-13*4*j*(28-j)/784,-3.22-5*j)
 for(const s of sides){
  beam(P(s*width,top-5,-width),suspension(s,0),.5,.51,iron)
  beam(P(s*width,top+4,width),suspension(s,0),.37,.34,steel)
  beam(P(s*1.78,top-7,-143.22),suspension(s,28),.57,.57,iron)
 }
 for(let j=0;j<28;j++){
  const z=-3.22-5*j
  bar(0,top-.16,z-2.5,3.53,.33,5,steel,k.surfaces.tread)
  for(const side of sides)bar(side*1.47,top+.009,z-2.5,.12,.007,4.88,ochre,k.surfaces.plate)
  for(const s of sides){
   const x=s*1.78
   if(j===1&&s===1)continue
   for(const y of [top-3.48,top-.18,top+1.22])bar(x,y,z-2.5,.24,.195,5.04,iron)
   bar(x,top-1.07,z,.16,4.79,.16,iron)
   beam(P(x,top-.18,z),P(x,top-3.5,z-2.5),.184,.183,steel)
   beam(P(x,top-3.5,z-2.5),P(x,top-.18,z-5),.184,.183,steel)
   pipe(suspension(s,j),suspension(s,j+1),.12,tar)
   if(j%2===1)pipe(suspension(s,j),P(x,top-.09,z),.072,steel)
   if(j%4===1){
    bar(x,top+1.44,z,.3,.31,.33,lit,direct)
    flare(X+x,top+1.49,Z+z,3,lit)
   }
  }
 }
 // Independent landing doors stay closed when the hoist is away.
 for(const s of sides){
  bar(-2.43,1.77,s*1.985,.61,3.56,.768,post)
  bar(-2.74,1.58,s*1.985,.075,2.86,.636,iron)
  for(const y of [.32,1.94,2.84])bar(-2.793,y,s*1.985,.046,.103,.634,ochre)
  bar(-2.77,1.27,s*1.969,.139,.66,.47,tar)
  bar(-2.86,1.158,s*1.969,.036,.374,.24,steel)
  bar(-2.42,2.938,s*1.429,.212,.167,.31,lit,direct)
  bar(-2.837,2.509,s*1.99,.196,.478,.387,tar)
  // Fixed guards along the lower sides of the tower.
  bar(0,.41,s*width,4.45,.76,.16,post)
  bar(0,1.38,s*width,4.48,.14,.235,steel)
  panel(X,2.04,Z+s*width,4.29,2.7,0xb9c4c2,k.fence,s>0?0:PI,19,13)
 }
 bar(-2.45,3.431,0,.643,1.27,4.82,tar)
 notice(front-.412,3.475,Z,4.46,1.02,angle,'RIM LIFT    ↑','ALTLAND    /    FIELD CREWS    •    '+top+' m')
 bar(-2.48,2.869,0,.564,.12,3.67,iron)
 panel(front-.369,2.869,Z,3.66,.12,0xffffff,tape,angle,21)
 bar(-2.42,.012,0,.496,.025,3.42,steel)
 floorPanel(10.49,Z,.15,3.637,ochre,k.core,.019)
 // These arrows follow the outbound lane. The other lane is kept clear
 // long enough to admit the returning team.
 for(let j=0;j<3;j++)for(const s of sides){
  const x=9.69-j*.784,z=Z+s*.342
  k.face([V(x,.026,z),V(x+.123,.026,z),V(x-.199,.026,Z),V(x-.322,.026,Z)],0xba933f)
 }
 // Wayfinding stripe and protective bollards.
 for(const s of sides){
  const z=Z+s*2.58
  floorPanel(7.45,z,6.42,.105,ochre)
  pipe(V(9.9,0,z),V(9.9,1.17,z),.136,ochre)
  for(const y of [.26,.68,.97])pipe(V(9.9,y,z),V(9.9,y+.122,z),.14,tar)
  blocker(9.9,z,.28,.28,1.17)
 }
 const carriage=hoistCar(scene,k)
 const drift=fallingShale(scene)
 return {update(t,cam){carriage(liftState(t));drift(t,cam)}}
}

// Batch each moving part independently, leaving the fixed truss in the
// quarry mesh. All the clearance dimensions are measured from deck level.
function hoistCar(scene,k){
 const cube=new T.BoxGeometry(),lambert=new T.MeshLambertMaterial({map:k.surfaces.plate.map})
 const shaft=new T.Group(),car=new T.Group()
 shaft.name='Altland • personnel hoist';car.name='Lift cage'
 shaft.position.set(X,0,Z);shaft.add(car);scene.add(shaft)
 const panel=new T.PlaneGeometry(),sign=new T.MeshBasicMaterial()
 function batch(parent,parts,material=lambert,geometry=cube){
  const m=new T.InstancedMesh(geometry,material,parts.length)
  const tr=new T.Object3D()
  for(const [i,[x,y,z,w,h,d,c,rx=0,ry=0]] of parts.entries()){
   tr.position.set(x,y,z);tr.rotation.set(rx,ry,0);tr.scale.set(w,h,d)
   tr.updateMatrix();m.setMatrixAt(i,tr.matrix);m.setColorAt(i,new T.Color(c))
  }
  m.computeBoundingSphere();parent.add(m)
  return m
 }
 const sides=[-1,1],parts=[],lights=[]
 parts.push([0,-.131,0,3.87,.26,3.73,iron],[0,-.23,0,3.93,.121,3.81,ochre],
  [0,2.96,0,3.83,.204,3.76,tar],[0,3.107,0,3.84,.087,3.77,ochre],
  [1.85,1.371,0,.082,2.778,3.59,0x38494d],
  [1.79,1.387,0,.071,.133,3.59,ochre])
 for(let i=-7;i<=7;i++)parts.push([i*.235,.002,0,.024,.009,3.45,0x242c2f])
 for(const s of sides){
  for(const a of sides){
   parts.push([s*1.78,1.429,a*1.765,.15,2.86,.14,steel],
    [s*1.788,.262,a*1.765,.198,.48,.183,ochre],
    [s*1.801,2.474,a*1.765,.193,.448,.174,tar])
  }
  parts.push([0,.437,s*1.775,3.62,.868,.087,0xa76824],
   [0,.907,s*1.773,3.61,.12,.142,iron],[0,1.275,s*1.766,3.61,.067,.079,steel],
   [0,2.678,s*1.784,3.74,.331,.113,ochre],
   [0,3.22,s*1.09,1.16,.21,.33,iron],
   [0,3.34,s*1.09,.47,.23,.29,steel],
   [-1.42,2.792,s*.842,.386,.121,1.39,iron])
  parts.push([0,.12,s*1.716,3.6,.18,.055,iron],[0,.785,s*1.716,3.6,.047,.055,steel],
   [1.79,1.89,s*.87,.056,1.41,.067,iron],[1.79,.67,s*.87,.056,.047,1.69,iron])
  for(let j=-2;j<=2;j++)parts.push([j*.566,1.645,s*1.768,.051,1.917,.072,steel])
  lights.push([-1.42,2.712,s*.842,.316,.052,1.278,0xffe1ac],[-1.63,2.749,s*.842,.051,.121,1.25,lit])
  for(const g of sides)lights.push([s*1.782,-.27,g*1.49,.13,.09,.28,0xffbb56])
 }
 batch(car,parts);batch(car,lights,sign)
 // Two narrow suspended slings, attached to the cage roof.
 const cables=new T.Group();shaft.add(cables)
 const steelRopes=[]
 for(const s of sides)for(let j=-1;j<=1;j++)steelRopes.push([j*.125,.5,s*1.09,.067,1,.069,tar])
 batch(cables,steelRopes)
 // The carriage grille slides up into the header after the car stops.
 const grille=new T.Group();car.add(grille)
 batch(grille,[[0,0,0,.085,.142,3.417,ochre],[0,.089,0,.064,.047,3.401,tar]])
 // Telescopic landing doors each have three panels, moving in parallel
 // channels. A single update moves both the metalwork and its mesh.
 const sliders=[]
 const wire=panel.clone()
 wire.setAttribute('color',new T.Float32BufferAttribute(new Array(12).fill(1),3))
 for(let j=0;j<wire.attributes.uv.count;j++){
  const uv=wire.attributes.uv
  uv.setXY(j,uv.getX(j)*2.3,uv.getY(j)*8)
 }
 for(const s of sides)for(let j=0;j<3;j++){
  const holder=new T.Group()
  holder.position.x=-2.222-j*.131;shaft.add(holder)

  const a=[]
  a.push([0,.411,0,.063,.745,.537,0x81572b],[0,.168,0,.101,.149,.547,iron])
  for(const d of sides)a.push([0,1.41,d*.253,.079,2.79,.056,steel])
  for(const y of [.764,1.28,2.741])a.push([0,y,0,.084,.118,.534,ochre])
  a.push([-.047,1.992,0,.037,1.425,.041,iron,-s*.334])
  batch(holder,a)
  const gate=new T.Mesh(wire,k.fence)
  gate.rotation.y=-PI/2;gate.position.y=1.764;gate.scale.set(.471,1.937,1)
  holder.add(gate)
  const upper=holder.clone()
  upper.position.y=top;shaft.add(upper)
  sliders.push({holder,upper,s,j})
 }
 // Entry interlock. Red while travelling, amber while unlocking, green
 // only when both leaves are recessed. Both landings follow the cage clock.
 const lamps=new T.MeshBasicMaterial({color:0xe43519})
 for(const s of sides){
  const lens=new T.Mesh(cube,lamps)
  lens.scale.set(.05,.314,.239);lens.position.set(-2.952,2.509,s*1.99);shaft.add(lens)
 }
 function sync({phase,deck,gate,rimGate}){
  car.position.y=deck;cables.position.y=deck+3.34;cables.scale.y=top+5.12-cables.position.y
  for(const {holder,upper,s,j} of sliders){
   holder.position.z=s*((.267+j*.535)*(1-gate)+1.931*gate)
   upper.position.z=s*((.267+j*.535)*(1-rimGate)+1.931*rimGate)
  }

  grille.position.set(-1.849,1.137+1.634*max(gate,rimGate),0)
  lamps.color.setHex(gate>=.999?0x80eead:phase>=4&&phase<17?0xffb030:0xf13f21)
 }
 sync(liftState(0))
 return sync
}

// Wind strips loose fines from ledges high up in the shaft. Sporadic dark
// splinters overtake the lower, slower drift. No camera-relative particles.
function fallingShale(scene){
 let seed=7364723
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const positions=[],attributes=[]
 for(let j=0;j<624;j++){
  const angle=rand()*PI*2
  const r=monument.apron+.86+21*Math.sqrt(rand())
  const grit=j%6===0,plume=j%23===1
  const height=plume?12+rand()*32:18+rand()*36
  const size=plume?.63+rand()*1.63:grit?.042+rand()*.067:.024+rand()*.048
  const speed=plume?.43+rand()*.7:grit?4+rand()*5:.68+rand()*1.51
  positions.push(cos(angle)*r,height,sin(angle)*r)
  attributes.push(rand(),speed,size,plume?2:grit?1:0)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('grain',new T.Float32BufferAttribute(attributes,4))
 const u={time:{value:0}}
 const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float time;
   attribute vec4 grain;
   varying vec4 tint;
   varying vec3 spin;
   void main(){
    float f=fract(grain.x+time*grain.y/position.y);
    float phase=grain.x*67.3;
    bool chip=grain.w==1.;
    bool plume=grain.w==2.;
    float gust=sin(.44*time+phase);
    float d=(chip?.22:1.)*(1.+1.9*f);
    vec3 point=vec3(position.x+d*(.48*gust-1.12*f),position.y*(1.-f),
                     position.z+d*.53*cos(.38*time+phase));
    vec4 p=viewMatrix*vec4(point,1.);
    gl_Position=projectionMatrix*p;
    float range=length(p.xyz);
    float a=smoothstep(.0,.14,f)*(1.-smoothstep(.92,1.,f));
    a*=smoothstep(1.,3.,range)*(1.-smoothstep(30.,52.,range));
    // The dry face of the Obelisk and the canopy of the receiving office
    // shelter the last few metres of air.
    a*=smoothstep(${monument.foot+.14},${monument.apron+.7},max(abs(point.x),abs(point.z)));
    if(point.x>9.8 && point.x<16.4 && point.z> -7.55 && point.z<5.55) a*=smoothstep(3.55,4.7,point.y);
    if(point.x>8.5 && point.x<10.2 && abs(point.z)<1.6) a*=smoothstep(2.76,3.45,point.y);
    if(point.x>10.6 && point.x<16.3 && point.z< -11.62 && point.z> -16.95) a=0.;
    float px=grain.z*413.*projectionMatrix[1][1]/max(.1,-p.z);
    gl_PointSize=clamp(px,1.,plume?96.:8.);
    float roll=phase+time*(chip?3.76:.43);
    spin=vec3(sin(roll),cos(roll),grain.w);
    vec3 earth=chip?vec3(.034,.027,.02):mix(vec3(.104,.075,.049),vec3(.49,.409,.275),.5+.5*gust);
    tint=vec4(earth,a*(plume?.089:chip?.76:.44)*min(1.,px));
   }`,
  fragmentShader:`
   varying vec4 tint;
   varying vec3 spin;
   void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    uv=mat2(spin.y,spin.x,-spin.x,spin.y)*uv;
    float r=dot(uv,uv);
    float shape=1.-smoothstep(.04,1.,r);
    if(spin.z==1.){
     float facet=max(abs(uv.x)*1.39,abs(uv.y)+.42*uv.x);
     shape=1.-smoothstep(.5,.93,facet);
    } else if(spin.z>1.){
     shape*=shape*(.65+.35*cos(uv.x*11.+uv.y*6.));
    }
    gl_FragColor=vec4(tint.rgb,tint.a*shape);
    #include <colorspace_fragment>
   }`})
 const mist=new T.Points(g,material)
 mist.frustumCulled=false;mist.name='Messel • oil shale dust';scene.add(mist)
 return t=>{u.time.value=t}
}
