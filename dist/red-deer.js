import * as T from './lib/three.module.min.js'
import {panels} from './deer-panels.js'
import {deerPose} from './deer-motion.js'

// The three orthographic views share the same scale. Coordinates are in
// the side study, with x measured out from the animal's median plane.
const unit=1/229,V=(...p)=>new T.Vector3(...p),tau=2*Math.PI
const coat=new T.MeshLambertMaterial({name:'Rothirsch • winter coat',flatShading:true,side:T.DoubleSide,vertexColors:true})
let pending,shape
export function prepareDeer(){
 if(typeof Image==='undefined')return
 return pending??=new Promise((resolve,reject)=>{
  const img=new Image()
  img.onload=()=>{
   const map=new T.Texture(img)
   map.colorSpace=T.SRGBColorSpace
   map.generateMipmaps=false;map.magFilter=map.minFilter=T.NearestFilter;map.needsUpdate=true
   coat.map=map;coat.needsUpdate=true;resolve()
  }
  img.onerror=()=>{pending=null;reject(Error('Red deer atlas unavailable'))}
  img.src='red-deer.webp?v=stag3'
 })
}

function sculpt(){
 const p=[],uv=[],rgb=[],ids=[],weights=[],index=[],joints=[]
 const ink=new T.Color()
 function joint(name,x,u,v){
  const joint={name,x,u,v,key:joints.length}
  joints.push(joint)
  return joint
 }
 // Every island is expressed in its joint's bind coordinates. Save and
 // ragdoll use the very same vertex stream, with no pose-dependent baking.
 function vertex(o,x,u,v,page='side',U=u,F=v,k=1,tint=0xffffff){
  p.push((x-o.x)*unit,(o.v-v)*unit,(o.u-u)*unit)
  const [a,b,w,h,l,t,s,r]=panels[page]||[]
  if(page==='detail')uv.push((U+.5)/512,1-(F+.5)/256)
  else if(tint===0xffffff)uv.push((l+(U-a+.5)*s/w)/512,1-(t+(F-b+.5)*r/h)/256)
  else uv.push(.95,.15)
  ink.set(tint)
  rgb.push(ink.r*k,ink.g*k,ink.b*k)
  ids.push(o.key,0,0,0);weights.push(1,0,0,0)
  return p.length/3-1
 }
 function loft(rows,n,point,caps=0,faceUV){
  let prev
  for(let i=0;i<rows.length;i++){
   const ring=[]
   for(let j=0;j<n;j++){
    const a=j*tau/n
    ring.push(point(rows[i],Math.sin(a),Math.cos(a),j,i))
   }
   for(let j=0;j<n;j++){
    const h=(j+1)%n
    if(prev&&rows[i][0]!==rows[i-1][0]){
     if(faceUV&&faceUV(j)){
      const sample=(k,r)=>point(rows[r],Math.sin(k*tau/n),Math.cos(k*tau/n),k,r,true)
      const a=sample(j,i-1),b=sample(h,i-1),c=sample(h,i),d=sample(j,i)
      index.push(a,b,c,a,c,d)
     }else index.push(prev[j],prev[h],ring[h],prev[j],ring[h],ring[j])
    }
    if(j>=2&&((i===0&&caps&1)||(i===rows.length-1&&caps&2)))index.push(ring[0],ring[j-1],ring[j])
   }
   prev=ring
  }
 }
 const body=joint('body',0,536,427),neck=joint('neck',0,456,415)
 const head=joint('head',0,390,315),jaw=joint('jaw',0,379,340),tail=joint('tail',0,649,381)
 // Shoulder, brisket, hollow behind the ribs, tucked flank and haunch.
 loft([[394,397,423,11],[405,377,438,25],[428,363,478,43],[428,363,478,43],[456,351,495,53],[481,352,496,55],
  [509,361,493,51],[548,365,491,48],[574,365,477,45],[597,362,461,44],
  [619,361,457,52],[619,361,457,52],[643,372,450,49],[661,385,435,36],[667,398,423,19]],10,
  ([u,top,low,w],x,y,j,i)=>{
   const v=(top+low-(low-top)*y)*.5
   if(i<3)return vertex(body,w*x,u,v,'front',175+w*x*.84,v,.94)
   if(i>=11)return vertex(body,w*x,u,v,'back',811-w*x*.91,Math.min(442,v+2),.91)
   return vertex(body,w*x,u,v,'side',Math.max(u,425)+2,Math.min(481,v+2*y),.93+y*.08)
  },3)
 // Rings run across the neckline. Separate UVs at the bib and rump
 // prevent interpolating through unrelated sections of the atlas.
 loft([[317,391,20,23],[340,400,31,36],[361,414,38,43],
  [386,432,45,54],[411,452,48,52],[430,467,35,35],[442,476,12,14]],10,
  ([v,u,w,r],x,z,j,i,bib)=>{
   const U=u-.84*r*z,F=v+.54*r*z
   return bib?vertex(neck,w*x,U,F,'front',175+x*w*.89,367+(F-329)*.69,.96):
    vertex(neck,w*x,U,F,'side',Math.max(383,Math.min(U+2,401+(F-309)*.71)),343+.81*(F-304),.95-.08*z)
  },3,j=>j===0||j===9)
 // Pale underside and the short, pointed rump flap.
 loft([[0,0,13,8],[8,12,15,11],[12,29,10,9],[13,48,1,2]],6,
  ([u,v,w,d],x,z)=>vertex(tail,w*x,650+u+z*d,381+v,'back',810-x*w*.7,380+v),2)
 // Side landmarks keep cheek, eye, muzzle and tear duct in register.
 loft([[415,303,336,12],[405,289,346,24],[391,282,351,29],[381,285,353,29],
  [369,295,353,24],[356,308,352,20],[338,324,351,16],[328,331,350,15],[320,334,347,11]],10,
  ([u,top,low,w],x,y,j,i,bridge)=>{
   const v=.5*(top+low-(low-top)*y)
   if(bridge)return vertex(head,x*w,u,v,'front',175+x*w*.87,278+(415-u)*.60,1.02)
   return vertex(head,x*w,u,v,'face',u+(i===8?4:0),Math.min(v+2*y,348),1.045)
  },3,j=>j===0||j===9)
 loft([[382,344,14,5],[362,348,16,6],[337,350,14,6],[325,348,10,5]],6,
  ([u,v,w,h],x,y)=>vertex(jaw,w*x,u,v+h*y,'face',u+3,v+3*y,.9),2)
 loft([[330,340,13,7],[322,340,12,7],[317,340,8,5]],8,
  ([u,v,w,h],x,y)=>vertex(head,w*x,u,v+h*y,'detail',420+17*x,236+10*y,.89),2)
 // Lids, iris and catchlight are baked directly into the head.
 for(const s of [-1,1]){
  const ear=joint('ear'+s,s*19,401,301)
  loft([[18,399,301,7,4],[33,406,290,12,7],[52,418,280,10,6],[70,431,268,1,1]],6,
   ([x,u,v,h,r],a,b)=>vertex(ear,s*(x+a*h*.52),u-b*r,v+a*h,'front',175+s*(x+a*h*.52),Math.max(271,v+a*h),b>0?1.1:.65),3)
  // Tapering beams with a forward brow tine and a cupped crown.
  function branch(nodes,wood=0x71533a){
   let last,length=0
   const axis=V(0,0,1),normal=V(),binormal=V()
   for(let i=0;i<nodes.length;i++){
    const [x,u,v,r,col]=nodes[i],a=nodes[Math.max(0,i-1)],b=nodes[Math.min(nodes.length-1,i+1)]
    length+=Math.hypot(x-a[0],u-a[1],v-a[2])
    normal.set(s*(b[0]-a[0]),a[2]-b[2],a[1]-b[1]).normalize()
    axis.addScaledVector(normal,-axis.dot(normal)).normalize()
    binormal.crossVectors(normal,axis)
    const ring=[]
    for(let j=0;j<=5;j++){
     const d=axis.clone().multiplyScalar(Math.cos(j*tau/5)*r).addScaledVector(binormal,Math.sin(j*tau/5)*r)
     ring.push(vertex(head,s*x+d.x,u-d.z,v-d.y,'detail',402+j*7+Math.floor(nodes[0][0]*.5),94+Math.min(123,length*.82),1.28+.16*Math.sin(1.3*(j%5)+i*.32),col||wood))
    }
    if(last)for(let j=0;j<5;j++){
     const h=j+1
     index.push(last[j],last[h],ring[j])
     if(r)index.push(last[h],ring[h],ring[j])
    }
    last=ring
   }
  }
  branch([[12,393,290,5],[17,396,276,8],[29,403,267,7],[48,432,257,6],[74,459,246,6],[89,478,228,6],[96,488,207,5,0x86694b],[97,493,181,4,0xab906d],[103,488,155+s*4,0,0xe7d5ae]])
  branch([[19,395,274,5],[24,368,265,4],[29,352,249,3,0xa98763],[31,348,222,0,0xe0ca9b]])
  branch([[39,419,261,4.7],[52,396,244,4],[60,391,223,3,0x947250],[61,391,191,0,0xd4b887]])
  branch([[60,449,251,4.8],[72,449,229,3.6],[77,444,205+s*5,0,0xd6b687]])
  branch([[89,478,228,5],[80,456,201,3.5,0x987951],[74,449,176,0,0xd6c39d]])
  branch([[96,487,205,4.5],[107,512,190,3.6,0xa38663],[113,529,167,0,0xceb48c]])
  branch([[24,368,266,2.8],[34,344,257,2,0x947451],[38,332,241,0,0xe1c69c]])
  for(const f of [-1,1]){
   const front=f>0,key=s+'/'+f,x=s*(front?31:33)
   const thigh=joint('leg'+key,x,front?478:627,427),shin=joint('knee'+key,x,front?470:665,front?539:532)
   const hoof=joint('hoof'+key,x,front?476:653,635)
   // Local segments lie along -Y. The bent stifle is carried by the
   // haunch, the narrow hock and fetlock by the lower leg.
   function limb(o,rows){
    loft(rows,8,([v,u,w,d,offset=0],a,b)=>vertex(o,x+a*w,o.u-b*d+offset,v,'side',v<484?u-b*d*.75:front?476-b*5:Math.min(667,635+(v-484)*.59)-b*4,Math.min(618,v),.94+s*a*.12),3)
   }
   limb(thigh,front?
    [[388,479,12,18],[414,474,25,33],[442,474,24,32],[471,475,19,23],[498,476,12,15],[528,476,9,11],[547,476,7,9]]:
    [[389,624,13,22],[407,629,25,33],[437,630,26,33,-5],[464,627,23,27,-16],[482,633,18,21,-13],[510,654,12,15,-4],[540,665,10,11]])
   limb(shin,front?
    [[529,476,8,10],[544,476,10,11],[562,476,8,9],[605,477,6.3,7],[624,477,8,9],[637,476,7,8]]:
    [[520,663,9,10],[534,666,11,12],[552,665,9,10],[603,662,6.5,8],[622,660,8,9],[637,657,7,8]])
   loft([[624,8,9,0],[634,9,10,-2],[643,10,13,-6],[649,11,15,-7]],8,
    ([v,w,d,q],a,b)=>vertex(hoof,x+w*a,hoof.u+q-b*d,v,'detail',469+17*a+6*b,248-(v-624)*.86,.88+.10*b),3)
  }
 }
 const geometry=new T.BufferGeometry()
 for(const [k,data,n] of [['position',p,3],['normal',[],3],['color',rgb,3],['uv',uv,2],['skinWeight',weights,4]])
  if(data.length)geometry.setAttribute(k,new T.Float32BufferAttribute(data,n))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
 geometry.setIndex(index);geometry.computeVertexNormals()
 return {geometry,joints}
}

export function redDeer(){
 const {geometry,joints}=shape??=sculpt()
 const root=new T.Group(),mesh=new T.SkinnedMesh(geometry,coat),bones=[],parts={}
 root.name='Red deer';mesh.name='Rothirsch'
 const pivot=(name,parent=mesh)=>{
  const b=parts[name]=new T.Bone()
  b.name=name;parent.add(b)
  return b
 }
 for(const j of joints){
  let parent=mesh
  if(j.name==='neck'||j.name==='tail')parent=parts.body
  if(j.name==='head')parent=parts.neck
  if(j.name==='jaw'||j.name.startsWith('ear'))parent=parts.head
  const b=pivot(j.name,parent)
  if(parent!==mesh){
   const a=joints.find(e=>e.name===parent.name)
   b.position.set((j.x-a.x)*unit,(a.v-j.v)*unit,(a.u-j.u)*unit)
  }
  if(j.name.startsWith('knee'))b.userData.to=[0,-(j.name.endsWith('/1')?96:103)*unit,0]
  bones.push(b)
 }
 root.add(mesh)
 mesh.bind(new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),new T.Matrix4())
 mesh.boundingSphere=new T.Sphere(V(0,1,.23),2.15)
 mesh.castShadow=mesh.receiveShadow=true
 const pose=deerPose(root,parts)
 pose({},0)
 return {root,mesh,pose,body:parts.body,head:parts.head,neck:parts.neck,dispose:()=>mesh.skeleton.dispose()}
}
