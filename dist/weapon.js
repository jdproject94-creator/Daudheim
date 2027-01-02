import {wardModel} from './wardbore.js'
import {wardGrip} from './ward-grip.js'
import {sampleWard} from './ward-motion.js'
import {shotMotion} from './shot-motion.js'
import {muzzleJet,ignite} from './discharge.js'
// R.O.G.U.E. — first person equipment. Geometry in centimetres, -Z downrange.
// At full aim the front post and rear aperture share the centre of the frame.
import {applyCover} from './cover-tilt.js'
import {converge,hipZero,ADS,ACTION,ironDepth,carryFor,fitProjection} from './viewmodel.js'
import {bowHold} from './bow-hold.js'
import {brush,blockMap} from './pigment.js'
import {stkModel,stkIronHeight} from './stk-model.js'
import {stkTravel,stkPress,stkCaseSocket,stkBrassTime} from './stk-cycle.js'
import {sampleStK} from './stk-motion.js'
import {fieldWardrobe,sleeve,triggerHand,supportHand} from './field-arms.js'
import {clothShade} from './worn.js'
import {blenderGun,warmGun,hasModel} from './forge-rig.js'
import {talonModel,talonIronHeight,talonCaseSocket} from './talon-model.js'
import {talonBrassTime,talonPose} from './talon-cycle.js'
import {sampleTalon} from './talon-motion.js'
import {playerRig} from './player-rig.js'
import {greatsword} from './zweihander-motion.js'
import {fieldKnife} from './blade.js'
import {guns} from './arsenal.js'
import {fieldGun} from './armatures.js'
import {hardware} from './metal9.js'
import * as T from './lib/three.module.min.js'
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js'

const {lerp}=T.MathUtils
const {sin,cos,PI,max,min}=Math,Q=PI/2,ta=2*PI
const v=(...a)=>new T.Vector3(...a)
const sat=x=>min(1,max(0,x))
function smooth(x,a,b){const u=sat((x-a)/(b-a));return u*u*(3-2*u)}
const fade=(x,a,b,c,d)=>smooth(x,a,b)*(1-smooth(x,c,d))
const ink=0x171a1c,gun=0x363d40,edge=0x6f7777,tarnish=0x4b5355,blue=0x282e32
const rubber=0x1c2022,nylon=0x363d39,web=0x494e46,cloth=0x42483f,stitch=0x8a8871
const copper=0xae6236,amber=0xff973c
function group(parent,name){
 const g=new T.Group();parent.add(g);g.name=name;return g
}
function surface(paint,size=512,h=size){
 const el=document.createElement('canvas')
 el.width=size;el.height=h;paint(el.getContext('2d'),size,h)
 const t=new T.CanvasTexture(el)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=4;t.colorSpace=T.SRGBColorSpace
 return t
}
function skins(){
 let seed=8021
 const chance=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const grain=surface((c,n)=>{
  const d=c.createImageData(n,n)
  for(let j=0;j<d.data.length;j+=4){
   let f=198+55*chance()
   if(chance()<.023)f-=99*chance()
   d.data[j]=f;d.data[j+1]=f;d.data[j+2]=f;d.data[j+3]=255
  }
  c.putImageData(d,0,0)
  for(let i=0;i<3500;i++){
   const x=chance()*n,y=chance()*n,a=chance()<.6?chance()*.16:ta*chance(),w=2+chance()**6*113
   c.beginPath();c.moveTo(x,y);c.lineTo(x+w*cos(a),y+w*sin(a))
   c.strokeStyle=chance()<.46?'rgba(254,255,238,.84)':'rgba(6,5,8,.27)'
   c.lineWidth=.2+chance()*.95;c.stroke()
  }
  // Oil, pockets of surface oxidation, and broken arcs from wire brushing.
  // There is one shared finish texture across the entire armory.
  for(let i=0;i<65;i++){
   const x=chance()*n,y=chance()*n,r=4+39*chance(),g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,i%4?'rgba(36,31,21,.32)':'rgba(110,49,22,.4)')
   g.addColorStop(1,'rgba(59,39,33,0)')
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
   for(let j=0;j<28;j++){
    const a=chance()*ta,f=chance()*r,w=.35+chance()**3*3
    c.fillStyle=j%5?'rgba(45,27,20,.28)':'rgba(127,69,33,.39)'
    c.fillRect(x+f*cos(a),y+f*sin(a),w,w*.61)
   }
  }
  for(let i=0;i<300;i++){
   c.fillStyle='rgba(51,40,28,.042)'
   c.beginPath();c.ellipse(n*chance(),n*chance(),3+18*chance(),3+20*chance(),ta*chance(),0,ta);c.fill()
  }
 })
 const weave=surface((c,n)=>{
  c.fillStyle='#dbdbdc';c.fillRect(0,0,n,n)
  for(let y=0;y<n;y+=4)for(let x=0;x<n;x+=4){
   c.fillStyle='rgba(12,11,10,'+(.08+.36*chance())+')'
   c.fillRect(x,y,4,1.6);c.fillRect(x,y,1.4,4)
   c.fillStyle=chance()<.5?'#c6c3ba':'#ffffff'
   c.fillRect(x+1,y+1,2.5,1.8)
  }
 },128)
 const wood=surface((c,n)=>{
  const d=c.createImageData(n,n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const a=x*ta/n,b=y*ta/n
   const swirl=sin(a+b)*1.1+.4*sin(3*a-b)+.11*sin(3*a+4*b)
   const fibre=35*b+swirl*3.2+sin(11*b+.26*cos(2*a))
   const tone=204+sin(fibre)*24+sin(9*b+swirl)*16+20*sin(2.13*fibre+sin(a))+(chance()-.55)*42
   const i=4*(y*n+x)
   d.data[i]=tone+17;d.data[i+1]=tone;d.data[i+2]=tone-20;d.data[i+3]=255
  }
  c.putImageData(d,0,0)
  for(let j=0;j<470;j++){
   const x=chance()*n,y=chance()*n
   c.fillStyle=j%3?'rgba(51,20,6,.31)':'rgba(255,245,213,.38)'
   c.fillRect(x,y,2+chance()**4*71,.4+chance())
  }
 },256)
 blockMap(grain,48,48,202,1.68)
 blockMap(weave,48,48,195,1.54)
 blockMap(wood,64,64,198,1.26)
 const phong=(map,specular,shininess)=>brush(new T.MeshPhongMaterial({map,vertexColors:true,specular,shininess}),map===weave?'cloth':'gear')
 return [phong(grain,0x454947,44),phong(grain,0x29292b,26),phong(weave,0x1d1b18,13),new T.MeshBasicMaterial({vertexColors:true}),phong(wood,0x433125,38)]
}
// Bake rigid details by material and part rather than issuing a draw for each fastener.
function kit(root,mats,garment,poseOnly=false){
 const shapes=new Map()
 const batches=[],mat=new T.Matrix4(),normal=new T.Matrix3(),q=new T.Quaternion(),t=v(),color=new T.Color()
 function put(g,x,y,z,c,m=0,rot=null,scale=[1,1,1]){
  const hand=garment==='gloves'
  const b=batches[hand?2:m]??={p:[],n:[],c:[],uv:[],i:[],layer:[]}
  if(rot?.isQuaternion)q.copy(rot)
  else if(rot)q.setFromEuler(new T.Euler(...rot))
  else q.identity()
  mat.compose(v(x,y,z),q,v(...scale));normal.getNormalMatrix(mat)
  const pos=g.attributes.position,n=g.attributes.normal,index=g.index,offset=b.p.length/3
  color.set(c)
  // Glove overlays are a separate layer, even on tools and temporary
  // low-detail firearms. Keep both poses in exactly the same vertex order.
  if(hand)for(let i=0;i<pos.count;i++)b.layer.push(m!==2?1:color.r>.24?2:0)
  for(let i=0;i<pos.count;i++){
   t.fromBufferAttribute(pos,i).applyMatrix4(mat)
   b.p.push(t.x,t.y,t.z)
   const X=t.x,Y=t.y,Z=t.z
   t.fromBufferAttribute(n,i).applyMatrix3(normal).normalize()
   b.n.push(t.x,t.y,t.z)
   const k=m===2?.19:m===4?.041:.048
   b.uv.push((Z+.72*X)*k,(Y-.63*X+(m===4?.013:.17)*Z)*k)
   let f=m===3?1:(.88+.10*t.y+.022*sin(X*402+Y*285))*(m===0?1+.16*(1-max(Math.abs(t.x),Math.abs(t.y),Math.abs(t.z))):1)
   if(m===2&&garment){
    // Soft shading inside the radial sleeve gathers and the shadow left
    // by the cuff. Mottling is anchored to the cloth, never the screen.
    const patina=cos(.91*Z+1.2*X+.34*Y)*sin(1.2*Y+.889*X-.35*Z)
    f*=.963+.107*patina
    if(garment==='sleeve'){
     if(Z>9.36){
      const crest=Math.hypot(X,Y)-5.268-1.597*(Z-8.616)/22
      f*=max(.5,.871+.62*crest)
     }else if(Z>2.1&&Z<3.74)f*=.67
    }
   }
   // Worn bluing exposes cool bare steel along portions of rolled edges.
   const bevel=1-max(Math.abs(t.x),Math.abs(t.y),Math.abs(t.z))
   const edge=m===0&&bevel>.1?bevel*max(0,sin(Z*3.2+X*21.2-Y*4.9)-.29)*.22:0
   b.c.push(color.r*f+edge,color.g*f+edge*.96,color.b*f+edge*.83)
  }
  for(let j=0;j<(index?.count||pos.count);j++)b.i.push(offset+(index?index.getX(j):j))
 }
 // Retain shared primitive templates only while baking this rigid part.
 function box(x,y,z,w,h,d,c,r=0,m=0,rot){
  const key='b'+[w,h,d,r].join('/')
  if(!shapes.has(key))shapes.set(key,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d))
  put(shapes.get(key),x,y,z,c,m,rot)
 }
 function oval(x,y,z,w,h,d,c,m=1,rot=null,N=12){
  N=min(N,8)
  if(!shapes.has(N))shapes.set(N,new T.SphereGeometry(1,N,5))
  put(shapes.get(N),x,y,z,c,m,rot,[w,h,d])
 }
 function pin(a,b,r,c,m=0,N=12,R=r,open=false){
  N=min(N,open?14:10)
  const A=v(...a),B=v(...b),p=A.clone().lerp(B,.5)
  const rot=new T.Quaternion().setFromUnitVectors(v(0,1,0),B.clone().sub(A).normalize())
  const length=A.distanceTo(B),key='c'+[R,r,length.toFixed(4),N,open].join('/')
  if(!shapes.has(key))shapes.set(key,new T.CylinderGeometry(R,r,length,N,1,open))
  put(shapes.get(key),p.x,p.y,p.z,c,m,rot)
 }
 function rod(x,y,z,r,d,c,m=0,N=20){pin([x,y,z-d/2],[x,y,z+d/2],r,c,m,N)}
 function hose(points,radii,c,m=1,N=12){
  N=min(N,8)
  const a=points.map(p=>v(...p)),geo=new T.BufferGeometry(),p=[],idx=[]
  let u
  for(let j=0;j<a.length;j++){
   const dir=a[min(j+1,a.length-1)].clone().sub(a[max(0,j-1)]).normalize()
   if(!u)u=Math.abs(dir.y)>.92?v(1,0,0):v(0,1,0)
   u=u.clone().addScaledVector(dir,-dir.dot(u)).normalize()
   const l=dir.clone().cross(u)
   for(let i=0;i<N;i++){
    const theta=ta*i/N
    const f=a[j].clone().addScaledVector(u,radii[j]*cos(theta)).addScaledVector(l,radii[j]*sin(theta))
    p.push(f.x,f.y,f.z)
    if(j){
     const k=j*N+i,h=j*N+(i+1)%N
     idx.push(k-N,h-N,k,k,h-N,h)
    }
   }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  put(geo,0,0,0,c,m)
 }
 function finish(){
  shapes.clear()
  batches.forEach((b,i)=>{
   const g=new T.BufferGeometry()
   for(const [id,v,n] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])
    g.setAttribute(id,new T.Float32BufferAttribute(v,n))
   g.setIndex(b.i)
   if(garment==='gloves'&&!poseOnly)mats.wear.bind(g,b.layer)
   if(i===2&&garment&&garment!=='gloves')clothShade(g)
   const mesh=new T.Mesh(g,i===2&&garment?mats[garment]:mats[i])
   mesh.frustumCulled=false;root.add(mesh)
  })
 }
 return {box,pin,rod,oval,hose,put,finish}
}
function stencil(root,w,h,x,y,z,rot,draw){
 const material=new T.MeshBasicMaterial({map:surface(draw,512,256),transparent:true,opacity:.85,depthWrite:false})
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
 mesh.position.set(x,y,z);mesh.rotation.set(...rot);root.add(mesh)
}
import {kbpModel,kbpIronHeight,kbpTip,kbpCaseSocket} from './kbp-model.js'
import {kbpHands,sampleKbp} from './kbp-motion.js'
import {kbpBrassTime,kbpPose} from './kbp-cycle.js'
import {fieldTablet} from './tablet.js'
import {equipmentTransfer} from './equipment-transfer.js'
export function makeWeapon(camera,worldEject,cfg,tabletScene){
 const unit=group(camera,'First person'),base=group(unit,'Hold')
 unit.scale.setScalar(.01)
 const mats=skins(),models={}
 const fit=hardware(mats,{kit,surface}),clench=v(-5.423,-1.82,4.213)
 // Recolor only the glove and sleeve batches. Weapon wraps and straps
 // keep their original finish, independent of the player's equipment.
 mats.wear=fieldWardrobe(mats)
 const arms=playerRig(mats,base)
 camera.userData.handMats=mats
 const heldKit={kit,group,sleeve}
 const muninn=fieldTablet(tabletScene||unit,mats,heldKit)
 let sword
 const knife=fieldKnife(unit,mats,heldKit)
 camera.userData.handKnife=knife.root.getObjectByName("Knife grip")
 // Share the hand poses for weapons with matching grip sockets. Bake
 // aftermarket weapons only on first use, and reuse them on every swap.
 const grips={}
 function attach(name){
  const pm=guns[name].slot==='pm',root=group(base,guns[name].name)
  if(name==='wardbore'){
   const parts=wardModel(root),right=triggerHand(root,mats,false,false,true,true),trigger=root.children.at(-1)
   const left=wardGrip(supportHand(root,mats,false,true,true))
   trigger.userData.heldHand=left.hand.userData.heldHand=true
   trigger.position.y-=1.45;right.y-=1.45
   models[name]={root,...parts,trigger,right,left,pm:false}
   root.visible=false;return
  }
  if(name==='bow'){
   models[name]={root,bow:bowHold(root,mats,group)}
   root.visible=false;return
  }
  if(name==='pm'){
   const parts=kbpModel(root)
   models[name]={root,...parts,shoe:parts.trigger,action:parts.slide,...kbpHands(root,mats),
    pm:true,tip:kbpTip,H:kbpIronHeight}
   root.visible=false;return
  }
  const stk=name==='stk47',talon=name==='val'
  const built=!stk&&!talon&&blenderGun(name,root,mats,stencil,surface)
  if(built){models[name]={root,...built,pm};root.visible=false;return}
  let body
  if(stk||talon){
   const parts=stk?stkModel(root):talonModel(root)
   // Private finish for rain. World copies continue to share their dry atlas.
   const finish=parts.body.material.clone(),dry=parts.body.material
   root.traverse(o=>{if(o.isMesh&&o.material===dry)o.material=finish})
   const damp=new T.Color(0x8a97a0),red=new T.Color(0x942019)
   body={...parts,...(stk?{action:parts.bolt,tip:-66,H:stkIronHeight}:{reloadPose:{},tip:-54.34,H:talonIronHeight,end:34.5,gripAt:-26.3,
    magFoot:{height:16.65,width:3.12,depth:6.83,bend:.32,z:-15.87}}),
    weather(wet,blood){
     finish.specular.copy(dry.specular).lerp(damp,.69*wet)
     finish.shininess=dry.shininess+wet*28
     finish.color.copy(dry.color).lerp(red,.33*blood*wet).multiplyScalar(1-.11*wet)
    }}
  }else body=fieldGun(root,mats,name,{kit,group,stencil,surface})
  const key=stk||talon?name:pm?'pistol':'rifle'
  if(!grips[key]){
   const right=triggerHand(base,mats,pm,stk,talon),trigger=base.children.at(-1)
   const left=supportHand(base,mats,pm,stk||talon,talon)
   trigger.userData.heldHand=left.hand.userData.heldHand=true
   grips[key]={right,trigger,left}
  }
  const grip=grips[key]
  root.add(grip.left.hand,grip.trigger)
  models[name]={root,...body,...grip,pm}
  root.visible=false
 }
 attach('pm')
 const left=arms.left.cuff,right=arms.right.cuff,muzzle=group(base,'Muzzle')
 const flash=muzzleJet(muzzle)
 flash.rotation.y=PI
 // Warm brass leaves the receiver in camera space. Its flight is independent
 // of the weapon's subsequent recoil. Recycle this small pool for every gun.
 const cases=[],smoke=[]
 const brass=new T.MeshPhongMaterial({color:0xbc8743,shininess:36,specular:0xffecab})
 const hull=new T.MeshPhongMaterial({color:0x932a22,shininess:22,specular:0x623931})
 const primer=new T.CylinderGeometry(.51,.52,.48,10)
 const tube=new T.CylinderGeometry(.422,.47,2.83,10,1,true)
 // A shared hollow brass silhouette for the Talon and StK. The older straight tube
 // has no inner wall and disappears when the camera looks into the mouth.
 const spentProfile=[[0,-1.9],[.52,-1.9],[.56,-1.85],[.56,-1.75],[.44,-1.7],[.45,-1.59],
  [.55,-1.55],[.51,.99],[.46,1.22],[.46,1.84],[.4,1.84],[.4,1.17],[0,1.17]]
 const spentTalon=new T.LatheGeometry(spentProfile.map(p=>new T.Vector2(...p)),12)
 for(let j=0;j<4;j++){
  const casing=group(unit,'Ejected case')
  const rim=new T.Mesh(primer,brass),wall=new T.Mesh(tube,brass)
  wall.position.y=1.617;casing.add(rim,wall);casing.visible=false
  cases.push({casing,rim,wall,velocity:v(),life:0})
 }
 const vapor=surface((g,n)=>{
  let seed=738
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let j=0;j<42;j++){
   const x=n*(.28+.44*rnd()),y=n*(.21+.58*rnd()),radius=n*(.07+.129*rnd())
   const puff=g.createRadialGradient(x,y,0,x,y,radius)
   puff.addColorStop(0,'rgba(199,205,210,.39)')
   puff.addColorStop(1,'rgba(175,195,203,0)')
   g.fillStyle=puff;g.fillRect(x-radius,y-radius,radius*2,radius*2)
  }
 },128)
 const mist=new T.SpriteMaterial({map:vapor,depthWrite:false,transparent:true})
 for(let i=0;i<3;i++){
  const o=new T.Sprite(mist.clone());o.visible=false;unit.add(o)
  smoke.push({o,life:0})
 }
 let nextCase=0,nextSmoke=0,lastSmoke=-1,pendingBrass=false
 const offset=v()
 function emitCase(id,pm){
  const c=cases[nextCase++%cases.length],shotgun=guns[id].ammo==='shells'
  const rifle=id==='val'||id==='stk47'
  const scale=shotgun?1.42:pm?.67:guns[id].ammo==='long'?1.17:.93
  c.casing.scale.setScalar(rifle?1:scale)
  c.rim.visible=!rifle
  c.wall.geometry=rifle?spentTalon:tube
  c.wall.position.y=rifle?0:1.617
  c.wall.material=shotgun?hull:brass
  if(rifle||id==='pm')c.casing.position.fromArray(id==='stk47'?stkCaseSocket:id==='val'?talonCaseSocket:kbpCaseSocket)
  else c.casing.position.set(pm?1.42:2.14,.83,pm?-4.51:-7.91)
  c.casing.position.applyQuaternion(base.quaternion).add(base.position)
  c.velocity.set(117+39*Math.random(),81+32*Math.random(),24+49*Math.random()).applyQuaternion(base.quaternion)
  if(rifle){
   c.casing.rotation.set(-PI/2,0,0)
   c.casing.quaternion.premultiply(base.quaternion)
   c.velocity.y+=31
  }
  else c.casing.rotation.set(.69,.17,-1.05)
  const socket=rifle||id==='pm'?offset.copy(c.casing.position).multiplyScalar(.01):undefined
  c.casing.visible=!worldEject?.(guns[id],socket)
  c.life=c.casing.visible?.33:0
 }
 function discharge(id,pm,time,quiet,eject=true,smoking=true){
  // Hinged guns retain their hulls until the breech opens.
  if(eject&&id!=='norn')emitCase(id,pm)
  if(smoking&&time-lastSmoke>(quiet?.28:.13)){
   lastSmoke=time
   const s=smoke[nextSmoke++%smoke.length]
   s.o.position.copy(muzzle.position).applyQuaternion(base.quaternion).add(base.position)
   s.o.visible=true;s.life=.54;s.density=quiet?.064:guns[id].ammo==='shells'?.249:.154
   s.o.material.rotation=PI*Math.random()
   s.o.material.opacity=0
  }
 }
 function animateFX(dt){
  for(const c of cases)if(c.life>0){
   c.life-=dt
   c.casing.visible=c.life>0
   c.casing.position.addScaledVector(c.velocity,dt)
   c.casing.position.y-=490.5*dt*dt
   c.velocity.y-=981*dt
   if(c.wall.geometry===spentTalon){
    c.casing.rotateZ(25*dt);c.casing.rotateX(15*dt)
   }else{
    c.casing.rotation.x+=36*dt;c.casing.rotation.z+=18*dt
   }
  }
  for(const s of smoke)if(s.life>0){
   s.life-=dt
   s.o.visible=s.life>0
   s.o.position.x+=dt*8;s.o.position.y+=dt*31;s.o.position.z-=dt*19
   const u=sat(1-s.life/.54)
   s.o.material.opacity=s.density*sin(PI*u)*(1-u)
   s.o.material.rotation+=dt*.9;s.o.scale.set(8+13*u,8+20*u,1)
  }
 }
 // Soft occlusion around the eyepiece uses one transparent quad, only while
 // fully shouldered. It never reads back or duplicates the world framebuffer.
 const shadeTex=surface((g,n)=>{
  const f=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
  f.addColorStop(0,'rgba(5,8,9,0)');f.addColorStop(.15,'rgba(5,8,9,0)')
  f.addColorStop(.22,'rgba(5,8,9,.41)');f.addColorStop(.52,'rgba(4,7,8,.8)')
  f.addColorStop(1,'rgba(3,5,6,.92)')
  g.fillStyle=f;g.fillRect(0,0,n,n)
 },256)
 const shade=new T.Mesh(new T.PlaneGeometry(500,500),new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthTest:false,depthWrite:false}))
 shade.position.z=-100;shade.visible=false;shade.renderOrder=10;unit.add(shade)
 const hook=v(.64,-4.6,-4.89),contact=v(),joint=v()
 const zeroPoint=v(),dir=v(),inverse=new T.Quaternion(),wrist=v(),shoulder=v()
 const reachLeft=arms.left.solve,reachRight=arms.right.solve
 function aimArm(arm,joint,x,y,z,wristAxis){
  arm.position.copy(joint)
  dir.set(x,y,z).sub(base.position).applyQuaternion(inverse)
  shoulder.set(arm===left?-19:19,-18,6).sub(base.position).applyQuaternion(inverse)
  const solve=arm===left?reachLeft:reachRight
  const roll=arm===left&&arm.userData.braced ? -38*Math.PI/180*(1-(arm.userData.release||0)) : 0
  solve(dir,shoulder,roll,wristAxis)
 }
 let active,lastKick=0,glow=0,draw=1,braced=0,shotAge=1,drift=0
 const motion=shotMotion(cfg)
 // Carry the outgoing pose and some of its velocity into the stow.
 // The simulation can already be in the next action. Only this short
 // visual tail still owns the hands. No extra sound or ammo events.
 const fist=camera.userData.handKnife,velocity=v(),previous=v(),previousQ=new T.Quaternion()
 const spin=v(),rotation=new T.Quaternion()
 const transfer=equipmentTransfer(unit,cfg)
 let activeKey
 const filtered=v(),filteredQ=new T.Quaternion()
 let previousPhase=0
 let yaw0,pitch0,turnX=0,turnY=0
 function update(options={}){
  camera.userData.scopeLens=null
  mats.wear.update(options.gear,options.identity)
  const {dt=0,weapon=null,yaw,pitch}=options
  if(dt>0&&dt<.15&&Number.isFinite(yaw)&&Number.isFinite(yaw0)){
   const dy=yaw-yaw0,k=1-Math.exp(-dt*19)
   const x=Math.tanh(Math.atan2(sin(dy),cos(dy))*.275/dt)
   const y=Math.tanh((pitch0-pitch)*.323/dt)
   turnX+=(x-turnX)*k;turnY+=(y-turnY)*k
  }else turnX=turnY=0
  yaw0=yaw;pitch0=pitch
  const key=weapon?(options.item??weapon):null
  const change=weapon!==active||key!==activeKey
  // Explicit pose samplers can cut straight to an arbitrary firearm.
  const live=cfg||weapon==='zweihander'||active==='zweihander'||weapon==='knife'||active==='knife'||transfer.moving
  const step=live?transfer.advance(options,active,change,velocity,spin):dt
  if(step<0){
   flash.visible=shade.visible=false
   return true
  }
  if(options.inspect||options.tablet||Number.isFinite(options.skin))motion.reset()
  if(change){
   activeKey=key;previousPhase=0
   if(weapon===active)active=null // same model, different inventory instance
  }
  animate(step===dt?options:{...options,dt:step})
  const moving=sword?.root.visible?sword.blade:knife.root.visible?fist:base
  if(!change&&dt>0&&dt<.15){
   velocity.subVectors(moving.position,previous).multiplyScalar(1/dt).clampLength(0,127)
   rotation.copy(previousQ).invert().premultiply(moving.quaternion)
   spin.set(rotation.x,rotation.y,rotation.z).multiplyScalar((rotation.w>=0?2:-2)/dt).clampLength(0,6.4)
  }else{
   velocity.set(0,0,0);spin.set(0,0,0)
  }
  previous.copy(moving.position);previousQ.copy(moving.quaternion)
 }
 function animate({insertCount,cover,time=0,dt=0,fireMode='AUTO',bowDraw,bowAge,afloat=0,weapon=null,lit=false,equip,mounts,rounds,reserve=Infinity,cycleSound,tablet=false,inspect=false,ads=0,kick=0,walk=0,stride=0,reload=0,sprint=0,blade=null,guard=0,kickGuard=0,skin=null,shot,shotTime,shotIn}={}){
  // animate() runs after any stow tail. Use the projection of the item
  // actually on screen, including the blade while dressing a carcass.
  fitProjection(camera,tablet||skin>=.07?null:weapon)
  shade.visible=false
  animateFX(dt)
  muninn.root.visible=tablet
  if(tablet)muninn.pose(time,camera.aspect)
  // Stream newly acquired equipment. Keep controls and ammo live while
  // downloading, and replace only the temporary low-detail model.
  if(weapon && weapon!=='wardbore' && weapon!=='pm' && weapon!=='val' && weapon!=='stk47' && weapon!=='bow' && guns[weapon] && !models[weapon]?.sampleGun){
   if(hasModel(weapon)){
    if(models[weapon])models[weapon].root.removeFromParent()
    attach(weapon)
    models[weapon].root.visible=true
   }else warmGun(weapon)
  }
  if(weapon!==active){
   if(active==='knife')knife.release()
   if(active!==undefined)draw=cfg?1:0
   active=weapon;glow=0;lastSmoke=-1;shotAge=1;drift=0;pendingBrass=false
   motion.reset()
   for(const c of cases){c.casing.visible=false;c.life=0}
   for(const s of smoke){s.o.visible=false;s.life=0}
   if(guns[weapon]&&!models[weapon])attach(weapon)
   const held=models[weapon]
   if(held&&!held.sampleGun&&!held.bow)held.root.add(held.left.hand,held.trigger)
   for(const name in models)models[name].root.visible=name===weapon
  }
  if(sword)sword.root.visible=false
  if(Number.isFinite(skin)&&skin>=.07){
   knife.root.visible=true;base.visible=false;draw=glow=lastKick=0
   knife.dress(sat(skin))
   return
  }
  const stow=Number.isFinite(skin)?smooth(skin,0,.07):0
  // Ease wide carries inward on portrait displays without changing the lens.
  const narrow=1-smooth(camera.aspect,9/16,1)
  knife.root.visible=weapon==='knife'
  if(weapon==='zweihander'){
   sword??=greatsword(unit,mats)
   sword.root.visible=true;base.visible=false
   sword.pose({time,walk,stride,sprint,blade,guard,kickGuard,afloat,turnX,turnY,narrow})
   return
  }
  if(knife.root.visible){
   base.visible=false
   draw=min(1,draw+dt*4.35)
   knife.pose({time,walk,stride,sprint,blade,afloat,turnX,turnY,narrow},draw*(1-stow))
   return
  }
  const model=models[weapon]
  base.visible=!!model
  if(!model)return
  arms.left.mount(base);arms.right.mount(base)
  if(model.bow){
   flash.visible=false
   draw=min(1,draw+dt*3.9)
   const lower=max(stow,1-smooth(draw,0,1))
   model.bow(base,{time,dt,ads,kick,bowDraw,bowAge,walk,stride,sprint,afloat,rounds,reload,lower,turnX,turnY},left,right,aimArm,inverse)
   arms.left.bind(model.bow.grip);arms.right.bind(model.bow.pull)
   return
  }
  const {action,base:home,mag,left:grip,pm}=model
  left.visible=right.visible=!model.sampleGun
  const {tip,H,relief,lens,coating,shield,grip:lowerGrip,flash:device,stats}=fit(model,weapon,mounts)
  model.counter?.(rounds)
  const power=stats.recoil,quiet=device==='tube'||stats.range<20
  const ward=weapon==='wardbore',stk=weapon==='stk47',talon=weapon==='val',kbp=weapon==='pm',checking=inspect&&(talon||stk)
  left.userData.braced=ward||stk||talon
  left.binding.visible=right.binding.visible=ward||stk||talon||kbp
  draw=checking?1:equip??min(1,draw+dt*3.9)
  const lower=max(stow,1-smooth(draw,0,1)),r=reload
  // Keep the optic out of the eye until the firing hand clears the bolt.
  const tilt=kbp?kbpPose(r,rounds===0,model.reloadPose).lift:
   talon?talonPose(r,model.reloadPose,rounds===0).brace:fade(r,0,.21,.797,1)
  const gripMag=fade(r,.04,.25,.69,.88),pull=fade(r,.24,.424,.512,.68),charge=fade(r,.765,.818,.852,.921)
  // Raise the weapon only. Both camera projections stay put.
  const hold=sat(ads)*(1-tilt)*(1-lower),hip=1-hold
  // Live play supplies an explicit event. Offline animation previews can
  // still drive the rig via kick alone. Decaying recoil is never a new shot.
  const fired=shot??(kick>lastKick+.08)
  if(fired){
   shotAge=0;drift=ward?.12:Math.random()-.5
  }else shotAge=min(1,shotAge+dt)
  if((ward||stk||talon||kbp)&&shotTime!==undefined)shotAge=shotTime
  motion.advance(dt,fired,shotAge,drift,cover?.kg??(pm?.92:1.95-.026*tip),pm,hold,weapon)
  // Fade the projected sight in only after the eye is near the optical axis.
  if(shield&&hold>.67){
   shade.visible=true
   shade.material.opacity=smooth(hold,.67,.995)*(model.prism&&!mounts?.optic?.46:.84)
  }
  if(lens){
   const glint=(.2+.8*smooth(1-kick,0,.19))*smooth(kick,0,.81)
   lens.material.opacity=smooth(hold,.64,.98)*(1-.08*glint)
   lens.visible=lens.material.opacity>0
   if(lens.visible)camera.userData.scopeLens=lens
   if(coating){
    coating.material.opacity=1-(shield?1:.74)*smooth(hold,.63,.94)
    coating.visible=coating.material.opacity>0
   }
  }
  const snap=fade(r,.627,.688,.694,.773),slam=fade(r,.847,.902,.911,.974)
  const seat=(!ward&&!stk&&!talon&&!kbp&&!model.sampleGun&&!model.breakAction?snap-.5*slam:0)
  // Keep the muzzle tucked above the waterline but give aim priority.
  // A short release after a shot keeps consecutive rounds in one stance.
  if(kick>.01)braced=1
  else braced=max(0,braced-dt*3.35)
  const swim=sat(afloat)*hip*(1-tilt)*(1-smooth(braced,0,1))
  const run=sprint*hip*(1-tilt)*(1-swim),bob=walk*hip*(1-tilt)*(1-.84*swim)
  // Body displacement vanishes at full aim so the notch and front post stay aligned.
  const side=bob*sin(stride),step=bob*cos(2*stride),breath=hip*(1-tilt)*sin(time*1.47)
  // An empty bolt rifle keeps the last case until the first pull of the
  // reload. A reload that interrupts the extraction uses the same take.
  if(model.cycle){
   if(fired)model.spent=true
   if(!r)model.extract=false
   else if(model.spent)model.extract=true
   if(rounds&&!r&&shotAge<1&&shotAge-dt<model.cycle)
    cycleSound?.(weapon,(shotAge-dt)/model.cycle,shotAge/model.cycle)
  }
  const pose=model.sampleGun?.(r,rounds===0||model.extract,checking,time,lowerGrip,hold,kick,shotAge,rounds,reserve)
  const lift=pose||ward||stk||talon||kbp?0:tilt
  // Streamed clips contribute local deltas from their bind pose. Attachments
  // with glass retain physical eye relief. Both rifle grips move with their shared hip socket.
  const at=pose?.position,orient=pose?.rotation
  const {position:P,rotation:R}=carryFor(weapon),A=ADS.position,B=ADS.rotation
  const clipBlend=checking?1-smooth(time,18.36,19.33):tilt
  const C=ACTION.position,D=ACTION.rotation
  const aimedZ=lens&&relief!=null?-relief:ironDepth(weapon)
  // Settle the height last on the raise. On release this clears the
  // sight hood before the receiver swings out to the right.
  const raised=hold*hold*hold
  base.position.set(
   (lerp(P.x,C.x,clipBlend)+(at?.x??0))*hip+A.x*hold+side*(.66+.6*run)+breath*.106-4.8*run+2.4*lift,
   lerp(P.y,C.y,clipBlend)*(1-raised)+(at?.y??0)*hip+(A.y-H)*raised-21*stow+step*(.49+.52*run)+breath*.17-17*lower-2.5*run+lift*5.1,
   (lerp(P.z,C.z,clipBlend)+(at?.z??0))*hip+aimedZ*hold+.29*step+1.51*run-lift*3.99)
  base.rotation.set(
   (lerp(R.x,D.x,clipBlend)+(orient?.x??0))*hip+B.x*hold+.007*step-.418*lower-.32*stow-.168*run-.265*lift,
   (lerp(R.y,D.y,clipBlend)+(orient?.y??0))*hip+B.y*hold+.014*side+.498*run+.265*lift,
   (lerp(R.z,D.z,clipBlend)+(orient?.z??0))*hip+B.z*hold+.017*side-.157*lower+.277*run-.688*lift,'YXZ')
  base.position.y+=seat*.734
  base.position.z-=seat*.377
  base.rotation.x+=seat*.033
  base.rotation.z+=seat*.047
  if(kbp)sampleKbp(base,model,rounds===0,shotAge,lit,mounts,shotIn)
  if(!pose){
   const loose=hip*(1-tilt)*(1-lower)*(1-.79*swim)
   base.position.x+=loose*.62*turnX
   base.position.y+=loose*.57*turnY
   base.rotation.x+=loose*.011*turnY
   base.rotation.y-=loose*.012*turnX
   base.rotation.z+=loose*.021*turnX
  }
  if(swim){
   const wave=sin(2.8*time),swell=cos(2.8*time)
   base.position.x+=(-1.5+1.11*wave)*swim
   base.position.y-=swim*(2.92+.79*swell)
   base.position.z+=swim*(2.38+.28*wave)
   base.rotation.x+=swim*(.039+.019*swell)
   base.rotation.y+=swim*(.294+.034*wave)
   base.rotation.z-=swim*(.143-.042*swell)
  }
  if(ward)sampleWard(base,model,r,shotAge,insertCount,hip)
  else if(stk){
   sampleStK(base,model,r,checking,time,stkTravel(shotAge),rounds===0)
   model.shoe.rotation.x=stkPress(shotAge)
   model.trigger.userData.press(-model.shoe.rotation.x/.20)
   model.selector.rotation.x=fireMode==='SAFE'?.127:fireMode==='SEMI'?-.145:0
  }
  else if(talon)sampleTalon(base,model,r,checking,time,kick,shotAge,lowerGrip,!(rounds>0))
  const rightLatch=weapon==='brine'
  const work=rightLatch?fade(r,.77,.836,.861,.902):charge
  if(!ward&&!stk&&!talon&&!kbp&&!pose)action.position.z=(pm?2.9:4.18)*max(smooth(kick,.177,.946),work)
  if(!ward&&!stk&&!talon&&!pm&&!pose){
   const reach=rightLatch?fade(r,.666,.768,.861,.983):0
   const clear=rightLatch?fade(r,.653,.705,.727,.768)+fade(r,.861,.901,.943,.987):0
   const follow=rightLatch?fade(r,.77,.836,.903,.984):0
   const peel=rightLatch?fade(r,.861,.906,.914,.979):0
   const rightHand=model.trigger
   rightHand.userData.tension(rightLatch?fade(r,.645,.709,.946,.991):0)
   rightHand.rotation.set(.044*reach-.153*clear,.15*clear+.34*reach,-.29*reach-.24*peel,'YXZ')
   joint.copy(hook).applyQuaternion(rightHand.quaternion)
   if(weapon==='brine')contact.set(3.78,.74,-7.371+4.18*follow)
   else contact.set(4.028,.14,-9.77+4.18*follow)
   rightHand.position.copy(contact).sub(joint).multiplyScalar(reach)
   rightHand.position.x+=4.62*clear
   rightHand.position.z+=1.9*peel
   rightHand.position.y-=clear*.94
   if(rightLatch){
    base.rotation.z+=.721*reach
    base.position.x-=5.11*reach
    base.position.z+=.587*work
   }
  }
  // Settle the optic on its rest axis before applying the common recoil.
  // The iron sights already share the axis at H in the held pose.
  if(lens&&hold>.78){
   const focus=smooth(hold,.78,.992)
   dir.copy(lens.position)
   // A detachable sight has its own scale and rail offset. The pistol
   // plate also translates with the recoiling slide.
   for(let node=lens.parent;node&&node!==model.root;node=node.parent){
    dir.multiply(node.scale).applyQuaternion(node.quaternion).add(node.position)
   }
   dir.applyQuaternion(base.quaternion).add(base.position)
   base.position.x-=focus*dir.x
   base.position.y-=focus*dir.y
  }
  // Solve before recoil and wrists. Remove the parent carry transform
  // from the target, preserving the stock's lateral movement and roll.
  // As the opening check settles, restore the same hip alignment used
  // on the first playable frame. Leave the authored bolt pull alone.
  const alignment=checking?1-clipBlend:inspect?0:1
  if(alignment&&hold<.8){
   const q=cover?.free?.rig
   zeroPoint.set(0,0,-hipZero)
   if(q)zeroPoint.applyQuaternion(q)
   const carrier=unit.parent
   if(carrier!==camera){
    zeroPoint.addScaledVector(carrier.position,-100)
    zeroPoint.applyQuaternion(inverse.copy(carrier.quaternion).invert())
   }
   if(q)zeroPoint.applyQuaternion(inverse.copy(q).invert())
   const ready=(1-smooth(run,0,.75))*(1-lower)*(1-swim)*(1-tilt)
   converge(base.rotation,base.position,zeroPoint,hold,ready*alignment)
  }
  motion.apply(base,hold,power*(1-tilt)*(1-lower),pm,shield)
  // Ease the receiver before solving the arms. Leave the magazine, bolt
  // and hand tracks on their original clocks. Fade out before returning
  // to fire and discard history on interruption, rewind or a long frame.
  if(cfg&&r&&previousPhase&&r>=previousPhase&&dt>0&&dt<.1&&!kick&&!inspect){
   const trail=Math.exp(-dt/.036)*smooth(r,0,.09)*(1-smooth(r,.83,1))
   base.position.lerp(filtered,trail)
   base.quaternion.slerp(filteredQ,trail)
  }
  if(cfg&&r){filtered.copy(base.position);filteredQ.copy(base.quaternion)}
  previousPhase=r
  if(!inspect&&cover?.free&&(cover.free.x||cover.free.y)){
   base.position.applyQuaternion(cover.free.rig)
   base.quaternion.premultiply(cover.free.rig)
  }
  if(!inspect)applyCover(base,cover,pm,ads,r,lower,swim,narrow)
  if(pose)model.reachGun(base,swim,r,bob,stride,checking?time:0,dt)
  else if(ward||stk||talon||kbp){
   inverse.copy(base.quaternion).invert()
   wrist.copy(grip.socket).applyQuaternion(grip.hand.quaternion).add(grip.hand.position)
   left.userData.release=grip.hand.userData.release
   aimArm(left,wrist,kbp?-24:-31,kbp?-26:-33+swim*3.5,-3,grip.wristAxis())
   aimArm(right,model.right,kbp?25:28,kbp?-27:-32,-1,model.trigger.userData.wristAxis)
   arms.left.bind(grip.hand,kbp);arms.right.bind(model.trigger)
  }else{
   // The discarded magazine sweeps away from the body, then a fresh
   // one comes back on a shallower path. Keep both tied to the palm.
   const sweep=fade(r,.262,.427,.452,.611)
   const liftMag=(pm?12:17)*pull
   const release=rightLatch?0:charge
   mag.position.copy(home)
   mag.position.y-=liftMag
   mag.position.z+=(pm?2.8:2)*pull
   mag.position.x-=1.19*pull+3.17*sweep
   mag.rotation.x=.117*pull
   mag.rotation.z=-.191*sweep
   const hand=grip.hand
   hand.position.copy(grip.base)
   hand.position.x-=1.19*pull+(pm?.59:-.37)*gripMag+2.128*release+4.327*sweep+1.512*sin(PI*gripMag)
   hand.position.y-=(pm?4.5:9.86)*gripMag+liftMag-(pm?8.4:3)*release
   hand.position.z+=(pm?1.98:12.66)*gripMag+(pm?2.8:2)*pull+(pm?3.4:14.72)*release
   hand.rotation.set(.117*pull+.121*gripMag,-.083*gripMag,.18*release-.191*sweep)
   const wrap=lowerGrip?1-fade(r,.039,.203,rightLatch?.746:.891,rightLatch?.902:.99):0
   hand.userData.wrap?.(wrap)
   if(wrap){
    const angled=lowerGrip==='rake'
    hand.position.y-=wrap*(angled?6.16:8.534)
    hand.position.z-=wrap*(angled?.813:.65)
    if(angled)hand.rotation.x-=.862*wrap
   }
   model.breakAction?.(r,rounds,hand,grip)
   inverse.copy(base.quaternion).invert()
   wrist.copy(grip.wrist).lerp(clench,wrap).applyQuaternion(hand.quaternion).add(hand.position)
   aimArm(left,wrist,pm?-24:-31,(pm?-23:-33)+swim*3.5,-3)
   wrist.copy(model.right)
   if(!pm)wrist.applyQuaternion(model.trigger.quaternion).add(model.trigger.position)
   aimArm(right,wrist,28,-32,-1)
  }
  muzzle.position.set(model.breakAction?(rounds===1?1.292:-1.292):0,model.bore||0,tip)
  if(fired){
   glow=1
   pendingBrass=stk||talon||kbp
   discharge(weapon,pm,time,quiet,!ward&&!pendingBrass&&!model.cycle)
  }
  else{
   if(model.spent&&(r?r>=.17:rounds&&shotAge>=model.cycle*.428)){
    discharge(weapon,pm,time,quiet,true,false)
    model.spent=false
   }
   glow=max(0,glow-dt/.044)
  }
  // Cross the cue once, even if a slow frame covers the whole pose.
  if(pendingBrass&&shotAge>=(stk?stkBrassTime:kbp?kbpBrassTime:talonBrassTime)){
   emitCase(weapon,pm)
   pendingBrass=false
  }
  const size=(quiet?21:device==='prong'?55:pm?66:100)*Math.sqrt(power)
  ignite(flash,(1-glow)*.044,drift,size,device==='brake',quiet)
  lastKick=kick
 }
 update({weapon:'stk47'})
 function prime(id){
  if(id==='zweihander'&&!sword){sword=greatsword(unit,mats);sword.root.visible=false}
  if(guns[id]&&!models[id]&&(id==='stk47'||id==='bow'||id==='wardbore'||hasModel(id)))attach(id)
 }
 // Read the very same cached fitting used by animate(), including the
 // live muzzle device length. No per-gun clearance table or mesh traversal.
 function profile(id,mounts){
  if(!models[id])attach(id)
  return fit(models[id],id,mounts)
 }
 return {root:unit,update,muzzle,transfer,tablet:muninn,receiver:base,get magazine(){return models[active]?.mag},prime,profile,finish:(wet,blood,id=active)=>models[id]?.weather?.(wet,blood),setHidden(hidden){unit.visible=!hidden}}
}

export {group,kit,stencil,surface,sleeve}
