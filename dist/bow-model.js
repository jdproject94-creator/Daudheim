// Compound bow. All distances in centimetres. Local -Z is downrange.
// Origin is the pressure point of the grip. The nock, shaft and arrow rest
// use one line. The elevated open pin sight has its own fixed optical axis.
import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'

export const pinX=4.7,pinY=13.2
const {cos,sin,PI}=Math,tau=2*PI
const V=(...a)=>new T.Vector3(...a)
const soot=0x191c1d,black=0x0e1113,iron=0x393f40,lip=0x737e7c,pewter=0xabb2a8
const ochre=0xc47731,brass=0xe3ac5d,hide=0x6d4830,moss=0x545a49
const solid=[black,soot,iron,lip,pewter,ochre,brass,hide,moss,0x773c1f,0xffdd72]
let material
function finish(){
 const {rect,pixel,line,texture}=makeAtlas(256)
 let seed=44195
 const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 // A scratched phosphate riser, a stitched leather grip, and laminated
 // limbs. Keep the worn edges directional, with occasional exposed metal.
 rect(0,0,256,256,iron)
 for(let x=0;x<128;x+=3)
  rect(x,0,3,256,[0x393f40,0x404747,0x484d49][Math.floor(rand()*3)])
 for(let i=0;i<540;i++){
  const x=rand()*120,y=rand()*250
  line(x,y,x+rand()*1.7,y+rand()*6,rand()<.33?0x646861:0x333a39)
 }
 for(const [x,y] of [[55,33],[50,88],[51,94],[55,221],[64,156],[47,60]]){
  rect(x-4,y-3,9,7,black);rect(x-3,y-4,7,9,black)
  rect(x-3,y-2,7,5,lip);rect(x-2,y-3,5,6,lip)
  line(x-2,y-3,x+2,y-3,pewter);rect(x-1,y-1,3,3,black)
 }
 for(const y of [23,204]){
  rect(15,y,75,6,0x8b4626);rect(15,y,75,4,ochre)
  line(16,y,89,y,brass);line(15,y+9,89,y+9,lip)
 }
 for(let y=0;y<256;y+=18)for(let x=128;x<191;x++){
  const v=y+Math.round((x-128)/5)
  line(x,v,x,v+17,hide);pixel(x,v,0x271d19)
  pixel(x,v+1,0x453324);pixel(x,v+2,0xa37750)
  if(x%4<2)pixel(x,v+5,0xcd9155)
  pixel(x,v+16,0x513320)
 }
 for(let x=192;x<256;x++){
  const d=Math.min(x-192,255-x)
  rect(x,0,1,256,d===0?black:d===1?lip:d<6?soot:d===7?0x92937f:d<12?moss:0x393f35)
 }
 for(const y of [16,21,146,167]){
  for(let x=204;x<244;x++)rect(x,y+Math.abs(224-x)/2,1,y<30?3:9,y===167?brass:ochre)
 }
 for(let y=46;y<131;y+=14){
  line(212,y-6,224,y,lip);line(224,y,236,y-6,lip)
 }
 for(let i=0;i<900;i++)pixel(128+126*rand(),250*rand(),rand()<.7?0x272621:lip)
 solid.forEach((color,i)=>rect(i*3,253,3,3,color))
 return new T.MeshStandardMaterial({map:texture(),flatShading:true,roughness:.91,name:'Gunmetal • waxed linen'})
}
const facet=(n,f)=>Array.from({length:n},(_,i)=>f(tau*i/n,i))
// A builder per rigid part. Cutouts are true holes through the side plate.
// Each face owns its UV seams and sharp normals. No separate surface decals.
function surface(){
 const p=[],uv=[],idx=[]
 function face(list,paint){
  const start=p.length/3
  for(let i=0;i<list.length;i++){
   const a=list[i]
   p.push(...a)
   const [u,v]=typeof paint==='function'?paint(a,i):[paint*3+1,254]
   uv.push((u+.5)/256,(v+.5)/256)
  }
  for(let k=2;k<list.length;k++)idx.push(start,start+k-1,start+k)
 }
 function connect(a,b,colors){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   face([a[i],a[j],b[j],b[i]],Array.isArray(colors)?colors[i%colors.length]:colors)
  }
 }
 function plate(x,w,outer,holes,color,rim){
  const loops=[outer,...holes].map((points,i)=>{
   const loop=points.map(([z,y])=>new T.Vector2(z,y))
   if(T.ShapeUtils.isClockWise(loop)!==!!i)loop.reverse()
   return loop
  })
  const triangles=T.ShapeUtils.triangulateShape(loops[0],loops.slice(1))
  const point=(side,v)=>[x+w*side,v.y,v.x],flat=loops.flat()
  for(const s of [-1,1])for(const tri of triangles){
   face((s>0?tri.slice().reverse():tri).map(i=>point(s,flat[i])),color)
  }
  for(const loop of loops)connect(loop.map(v=>point(1,v)),loop.map(v=>point(-1,v)),rim)
 }
 function rod(a,b,w,h,c,n=6,cap=0){
  const axis=V(...b).sub(V(...a)).normalize()
  const u=V().crossVectors(axis,Math.abs(axis.x)<.9?V(1,0,0):V(0,1,0)).normalize()
  const v=V().crossVectors(axis,u)
  const ring=(o,r)=>facet(n,t=>V(...o).addScaledVector(u,r*cos(t)).addScaledVector(v,r*sin(t)).toArray())
  const A=ring(a,w),B=ring(b,h)
  connect(A,B,c)
  if(cap&1)face(A.reverse(),1)
  if(cap&2)face(B,3)
 }
 function bake(root,name){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  const mesh=new T.Mesh(g,material??=finish())
  mesh.name=name;root.add(mesh)
  return mesh
 }
 return {face,connect,plate,rod,bake}
}

function riser(root){
 const {plate,rod,face,connect,bake}=surface()
 const map=([x,y,z])=>[55+z*5,124-y*5]
 // Open, asymmetric sight window, twin web cut-outs on each arm.
 for(const side of [-1,1]){
  const mirror=path=>path.map(([z,y])=>[z,y*side])
  const offset=side===1?-2.45:0
  plate(offset,1.11,mirror([[-1.3,4.5],[1.52,4.5],[1.2,8],[.15,11.8],
   [1.05,16.8],[3.9,20.3],[3.16,22.6],[-1.45,21.4],[-4.21,17.5],
   [-4.75,13.4],[-3.94,9.83]]),
   [mirror([[-1,8],[-.99,11.8],[-3.32,13.2],[-2.86,10.11]]),
    mirror([[-.94,13.25],[-.1,17.5],[1.32,19.2],[-.82,19.2],[-2.96,16.4],[-3.17,14.6]])],map,[3,2,1,2,3,2])
  // Angled fork bridge. Lift the upper limb back onto the string plane.
  plate(offset*.46,2.63,mirror([[-1.5,20.3],[2.7,19.3],[5.18,22.81],[4.36,24.7],[-1.9,22.3]]),[],map,[1,2,8,3,2])
 }
 // Central grip oval, leather bound. Ease into the offset sight shelf.
 const grip=(x,y,r,d)=>facet(8,t=>[x+r*cos(t),y,-d*sin(t)])
 const rows=[grip(0,-5.6,1.68,2.16),grip(0,-4.5,1.43,1.77),grip(0,2.87,1.3,1.52),
  grip(0,4.15,1.77,1.74),grip(-1,5.5,2.51,1.94)]
 for(let i=1;i<rows.length;i++)connect(rows[i-1],rows[i],i===4?2:([x,y,z])=>[159+z*13,132-y*9])
 face(rows[0].slice().reverse(),1);face(rows.at(-1),2)
 // Forked arrow rest with guiding clearance for the vane.
 for(const s of [-1,1])rod([0,5.25,0],[.69*s,7.1,0],.26,.14,[2,1,3],5,2)
 // Sight bridge reaches around the window. Central pin touches the aim
 // datum from below, leaving the view through the centre unobstructed.
 rod([-2.4,10.2,-4.19],[3.15,10.2,-4.19],.62,.53,[1,2,3],6,2)
 rod([2.97,10.2,-4.19],[3.18,11.22,-4.19],.6,.42,2)
 const hoop=(r,z)=>facet(8,t=>[pinX+r*cos(t+PI/8),pinY+r*sin(t+PI/8),z])
 const a=hoop(2.85,-4.91),b=hoop(2.85,-3.43),c=hoop(2.32,-4.91),d=hoop(2.32,-3.43)
 connect(a,b,[2,3,2,1]);connect(b,d,[2,3,3,2,2,1,1,2])
 connect(d,c,0);connect(c,a,1)
 rod([pinX,pinY-2.25,-4],[pinX,pinY-.33,-4],.19,.09,1,5)
 rod([pinX,pinY-.33,-4],[pinX,pinY-.11,-4],.11,.14,10,5,2)
 // Offset the crossing cables on a slide so neither can foul the arrow.
 rod([-2.39,8.36,-.62],[-3.95,5.21,12.14],.34,.34,[2,2,3,1])
 rod([-3.95,5.21,11.4],[-3.95,5.21,13.2],.81,.81,[1,3,1,2],6,3)
 // Forward balance weight. The ochre cloth band is in the same draw.
 rod([0,-7,-2],[0,-7,-14],.97,.72,[1,2,1,3])
 rod([0,-7,-14],[0,-7,-16],.73,1.43,8,8)
 rod([0,-7,-16],[0,-7,-17],1.43,1.43,5,8)
 rod([0,-7,-17],[0,-7,-20],1.43,1.1,[2,1,3,2],8,2)
 return bake(root,'Openwork riser')
}

function tip(root,side){
 const limb=surface(),wheel=surface()
 // Split limbs leave room for the rotating eccentric in the centre.
 for(const s of [-1,1]){
  const profile=[[0,0,1,1.6],[2.8,5.3,1,.96],[6.1,10.4,.83,.77],[11.4,15.8,.78,.78]]
  const rings=profile.map(([z,y,w,d])=>{
   const x=s*(1.68-.025*y)
   return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[x+u*w,y*side,z+v*d*side])
  })
  for(let j=1;j<rings.length;j++)
   limb.connect(rings[j-1],rings[j],([x,y,z])=>[224+27*(x-s*(1.68-.025*Math.abs(y))),12+14*Math.abs(y)])
  limb.face(rings.at(-1),2)
 }
 limb.rod([-2.28,15.55*side,11.19],[2.28,15.55*side,11.19],.68,.68,[2,3,6],8,3)
 // The asymmetric radial cutouts, axle and outside rail carry the wheel.
 const outline=facet(8,t=>[4.85*cos(t),4.31*sin(t)+.47*side])
 const vents=facet(4,t=>[[-.9,1.2],[-1.74,3.12],[1.6,3.12],[.89,1.2]]
  .map(([z,y])=>[z*cos(t)-y*sin(t),y*cos(t)+z*sin(t)+.47*side]))
 wheel.plate(0,.48,outline,vents,3,[1,1,2,1])
 wheel.rod([-.49,0,0],[.49,0,0],1.08,1.08,6,8,3)
 const arm=limb.bake(root,side>0?'Upper limb':'Lower limb')
 arm.position.set(0,side*21.6,2.6)
 const cam=wheel.bake(arm,side>0?'Upper cam':'Lower cam')
 cam.position.set(0,side*15.55,11.19)
 return {arm,cam}
}

function arrow(root){
 const {bake,rod,face,connect}=surface()
 rod([0,0,0],[0,0,-2.3],.42,.39,5,6,1)
 rod([0,0,-2.3],[0,0,-66],.39,.39,[2,3,1,2,1,1])
 rod([0,0,-66],[0,0,-68],.55,.49,6)
 rod([0,0,-68],[0,0,-74],.49,.03,[2,4,3])
 for(let i=0;i<3;i++){
  const t=tau*i/3,c=cos(t),s=sin(t)
  const wing=(w,path)=>path.map(([r,z])=>[r*c-w*s,r*s+w*c,z])
  for(const [width,path,col] of [[.065,[[.3,-3],[1.45,-4.67],[1.23,-10.22],[.31,-13]],i?8:5],
    [.09,[[.36,-68],[1.89,-68.34],[.03,-73.82]],3]]){
   const a=wing(-width,path),b=wing(width,path)
   face(a.slice().reverse(),col);face(b,col);connect(a,b,i?1:6)
  }
 }
 return bake(root,'Nocked arrow')
}

// Single dynamic draw for two string segments and the crossed tension cables.
// Updating endpoints avoids allocating line geometries when drawing the bow.
function string(root){
 const wire=surface(),u=V(),v=V(),axis=V(),ds=V()
 for(let i=0;i<6;i++)wire.rod([0,0,0],[0,1,0],1,1,i<2?[1,3,2,1]:[7,5,9,1],4)
 const mesh=wire.bake(root,'Served string and cables')
 mesh.frustumCulled=false
 const p=mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
 return (i,a,b,w)=>{
  axis.subVectors(b,a).normalize()
  u.crossVectors(axis,ds.set(1,0,0)).normalize().multiplyScalar(w)
  v.crossVectors(axis,u)
  for(let j=0;j<4;j++)for(let k=0;k<4;k++){
   const h=(j+Number(k===1||k===2))%4
   ds.copy(k<2?a:b).addScaledVector(h%2?v:u,h<2?1:-1)
   p.setXYZ(i*16+j*4+k,ds.x,ds.y,ds.z)
  }
  p.needsUpdate=true
 }
}
export function compoundBow(root){
 const body=riser(root),upper=tip(root,1),lower=tip(root,-1)
 const shaft=arrow(root),wire=string(root)
 const front=V(-3.95,5.21,11.88),back=V(-3.95,5.21,12.82)
 const nock=V(0,7,18.6),top=V(),bottom=V(),tipA=V(),tipB=V(),aftA=V(),aftB=V()
 function tension(load){
  const angle=load*.224
  upper.arm.rotation.x=angle;lower.arm.rotation.x=-angle
  upper.cam.rotation.x=load*2.37;lower.cam.rotation.x=-load*2.37
  top.copy(upper.cam.position).applyQuaternion(upper.arm.quaternion).add(upper.arm.position)
  bottom.copy(lower.cam.position).applyQuaternion(lower.arm.quaternion).add(lower.arm.position)
  nock.z=18.6+44*load
  // Keep each serving tangent to the wheel as the string forms a V.
  for(const s of [-1,1]){
   const point=s>0?top:bottom,lead=s>0?tipA:tipB,trail=s>0?aftA:aftB
   const turn=Math.atan2(nock.z-point.z,Math.abs(point.y-nock.y))
   lead.set(0,point.y+s*3.69*sin(turn),point.z+4.02*cos(turn))
   trail.set(s*.41,point.y,point.z-2.96)
  }
  wire(0,tipA,nock,.127);wire(1,nock,tipB,.127)
  wire(2,top,front,.109);wire(3,front,aftB,.109)
  wire(4,bottom,back,.109);wire(5,back,aftA,.109)
  shaft.position.copy(nock)
 }
 tension(0)
 return {body,nock,shaft,tension}
}
