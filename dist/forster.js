// The hunter uses the settlement rig. Dye and changes to the cut are private
// to this one wearer, never written into the shared wardrobe caches.
import * as T from './lib/three.module.min.js'
import {uniformParts} from './wardrobe.js'
import {stationLegs} from './service-kit.js'
import {frame,breadth} from './human-frame.js'
import {animateHunter,implementsFor} from './forster-motion.js'
import {batch} from './body-mesh.js'
import {sit} from './likeness.js'
import {portrait,weave,leggings} from './forster-print.js'
import {handShape} from './civilian-hands.js'

const {sin,cos,min,max,abs,PI}=Math,V=(...a)=>new T.Vector3(...a)
const hunter={name:'Forster',team:8,faction:'Draugr',gender:0,face:2,hair:2,color:5,eyes:1,beard:6,mustache:5,toneIndex:3}
const outfit={k:8,body:'shirt',helmet:null,pack:null}

function tailor(piece,cloth,kind){
 const mesh=piece.children[0]
 mesh.material=cloth
 const g=mesh.geometry=mesh.geometry.clone()
 const {position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++){
  const u=uv.getX(i)*256,v=uv.getY(i)*256
  if(kind==='shirt'){
   // Let the existing shirt out below the belt, with a little more
   // cloth at the rear and a forward fold over the planted thigh.
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(y<.07){
    const k=y<0?1:.43,ripple=sin(x*47+z*19)
    p.setXYZ(i,x*(1+.24*k),y-k*(.17+.011*ripple),z*(1+.25*k)+k*(.024*x/.19+.008*ripple))
   }
   const scan=v>112?114+(v-112)*3.8:(v-42)*1.63
   uv.setXY(i,2*u/256,scan/256)
  }else{
   if(kind==='arm'&&p.getY(i)>.012){
    const side=piece.name.endsWith('-1')?-1:1
    p.setXYZ(i,p.getX(i)-.011*side,p.getY(i)+.014-.22*p.getX(i)*side,p.getZ(i))
   }
   uv.setXY(i,2*(u-144)/256,(177+(v-200)*1.38)/256)
  }
 }
 g.computeVertexNormals()
}

function breeches(hips){
 const mesh=hips.children[0],g=mesh.geometry=mesh.geometry.clone()
 const {position:p,uv,color}=g.attributes
 // Leave off the two equipment islands (hard knee plates and service
 // pockets) sewn over the complete trousers. Preserve the original last.
 const index=[]
 for(let k=0;k<g.index.count;k+=3){
  const tri=Array.from(g.index.array.subarray(k,k+3))
  if(tri.every(i=>p.getY(i)>.35&&uv.getY(i)>.8&&uv.getX(i)>.125))continue
  index.push(...tri)
 }
 g.setIndex(index)
 mesh.material=leggings()
 for(let i=0;i<p.count;i++){
  if(uv.getX(i)<=.125&&uv.getY(i)>.8){
   uv.setXY(i,uv.getX(i)*1.47,min(255.5,293-p.getY(i)*120)/256)
  }else if(uv.getY(i)<.8){
   color.setXYZ(i,color.getX(i)*2,color.getY(i)*1.34,color.getZ(i)*.99)
  }
 }
}

function hand(kit,s){
 const palm=kit.part(kit.root,'hand'+s),paint=[]
 const g=handShape((x,y,z)=>{
  paint.push(159+x*.405,202+z*.318)
  return [-s*.00093*x,.001*y,.00096*z]
 },s>0,'loose')
 g.userData.panelUV=paint
 kit.shape(palm,0xffffff,0,0,0,1,1,1,0,0,0,g)
}

// One batch for the fastenings, knife and belt pouch. Distances
// within this small leatherwork are in millimetres from the hip joint.
function fittings(kit,gear){
 const leather=0x77462e,lip=0xa66e43,black=0x372924,brass=0xbc9454,horn=0xddc290
 const rod=(dye,r,a,b)=>{
  const from=V(...a).multiplyScalar(.001),to=V(...b).multiplyScalar(.001)
  const d=to.sub(from),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize())
  const w=r*.001
  kit.drape(gear,dye,[[0,w,w,0,0,0,.84],[d.length(),w,w,0,0,0]],1,5,q,from)
 }
 const loft=(color,at,rot,rows,n=8,square=.75,uv)=>{
  const sections=rows.map(([y,x,z,dx=0,dz=0,v=1])=>[y*.001,x*.001,z*.001,dx*.001,dz*.001,.008,v])
  const q=new T.Quaternion().setFromEuler(new T.Euler(...rot))
  kit.drape(gear,color,sections,square,n,q,V(...at).multiplyScalar(.001),{uv,caps:uv?'none':'both'})
 }
 loft(0xffffff,[0,100,0],[0,0,-.028],[
  [-34,185,128],[-30,201,143],[25,189,137],[29,172,122]
 ],16,1,(j,i)=>[130+15*abs((i+2)%8-4),[196,194,179,177][j]])
 // Cast D buckle and a short folded keeper, just off centre.
 const rim=[[-32,72,145],[-32,132,145],[19,132,145],[35,120,146],
  [35,84,146],[19,72,145],[-32,72,145]]
 for(let i=1;i<rim.length;i++)rod(brass,5,rim[i-1],rim[i])
 rod(brass,4,[-32,104,148],[39,98,149])
 loft(leather,[-56,99,133],[-.09,-.22,-.03],[[-33,12,8],[-27,13,10],[28,13,10],[33,12,8]])
 // Stitched flap pouch on his right hip. A narrow thong doubles back
 // through the flap around a pale antler button.
 const at=[-144,62,105],rot=[.14,-.72,.04]
 loft(leather,at,rot,[[-96,38,19],[-87,62,29],[-66,76,36],[-18,74,41],[35,64,25],[48,52,11]],10,.65)
 loft(0x835036,at,rot,[[-34,19,5,0,46],[-15,60,12,0,39],[16,73,13,0,31],[40,64,18,0,14],[54,58,8]],10,.66)
 const flap=new T.Quaternion().setFromEuler(new T.Euler(...rot))
 for(const s of [-1,1]){
  const stitch=(x,y,z)=>V(s*x,y,z).applyQuaternion(flap).add(V(...at)).toArray()
  rod(black,2.5,stitch(9,-33,49),stitch(52,-13,45))
  rod(lip,2,stitch(9,-29,51),stitch(52,-9,46))
  rod(brass,4,stitch(49,18,30),stitch(49,18,47))
 }
 rod(black,7,[-177,33,140],[-171,11,134])
 rod(horn,6,[-186,34,134],[-167,33,147])
 // A short sheathed knife, antler scales and a metal chape.
 const axis=[-.20,-.26,.19],seat=[-91,76,142]
 loft(leather,seat,axis,[[-159,5,9],[-126,16,22],[-16,17,28],[18,18,29]])
 loft(brass,seat,axis,[[-164,4,6],[-146,12,16],[-133,15,20]])
 loft(lip,seat,axis,[[11,19,30],[36,18,30],[39,17,29]])
 loft(black,seat,axis,[[36,21,34],[47,18,32]])
 loft(horn,seat,axis,[[47,13,20],[78,15,19],[132,12,17],[141,13,19],[153,9,16]])
 loft(brass,seat,axis,[[148,12,19],[158,12,17]])
 const pin=new T.Quaternion().setFromEuler(new T.Euler(...axis))
 for(const y of [64,123]){
  const hole=z=>V(0,y,z).applyQuaternion(pin).add(V(...seat)).toArray()
  rod(black,3.6,hole(-21),hole(21))
 }
 loft(lip,seat,axis,[[-127,17,24],[-122,17,24]])
 // A ring pin holds the upper slit of the tunic together.
 const ring=i=>[22+25*cos(i*PI/5),472+25*sin(i*PI/5),119-9*sin(i*PI/5)]
 for(let i=1;i<=9;i++)rod(brass,3.8,ring(i-1),ring(i))
 rod(horn,3.2,[-9,484,118],[52,451,127])
}

function build(){
 const root=new T.Group(),hips=new T.Group()
 const clothes=uniformParts(hunter,outfit)
 const {torso,head,arms,fore}=clothes
 root.name='Forster'
 hips.name='hips';torso.name='torso';head.name='head'
 root.add(hips,torso)
 stationLegs(hips,clothes)
 breeches(hips)
 const cloth=weave(),kit=batch(cloth,16),gear=kit.part(kit.root,'Leatherwork')
 fittings(kit,gear)
 const lids=portrait(clothes)
 head.scale.x=1.045
 tailor(torso.getObjectByName('Jacket'),cloth,'shirt')
 torso.position.y=frame.hip
 head.position.set(0,frame.eye-frame.hip,.02)
 torso.add(head)
 for(const s of [-1,1]){
  tailor(arms[s],cloth,'arm')
  tailor(fore[s],cloth,'fore')
  hand(kit,s)
  torso.add(arms[s],fore[s])
 }
 implementsFor(kit)
 kit.finish(data=>{
  const {verts,panelUV}=data,uv=data.uv=[]
  for(let i=0;i<verts.length/3;i++){
   const x=verts[i*3],y=verts[i*3+1],z=verts[i*3+2]
   const u=panelUV?.[2*i]??(224+29*sin(16*x+12*z))
   const v=panelUV?.[2*i+1]??(215+35*sin(17*y-12*z))
   uv.push((u+.5)/256,(v+.5)/256)
  }
 })
 torso.add(...kit.root.children)
 root.traverse(o=>{if(o.isMesh)o.geometry.userData.shared=true})
 return {root,lids}
}

let model
export function makeForster(){
 model??=build()
 const root=model.root.clone(),head=root.getObjectByName('head')
 const face=head.getObjectByName('Visage'),awake=face.material,sleep=awake.clone()
 sleep.map=model.lids
 const pose=animateHunter(root,breadth(head.userData.appearance))
 function update(t,dt,yaw,pitch,act){
  face.material=act?.lie>.8?sleep:awake
  pose(t,dt,yaw,pitch,act)
 }
 update(0,0)
 sit(hunter.name,head)
 return {root,update}
}
