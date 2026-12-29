// The hand frame is in centimetres. Its origin is the contact patch on
// the prop. +Z points to the wrist, +Y toward the opposing thumb.
import * as T from './lib/three.module.min.js'
import {playerRig} from './player-rig.js'
import {group} from './weapon.js'
import {equipmentHand} from './field-arms.js'
const V=(...p)=>new T.Vector3(...p)
const cut=(x,a,b)=>Math.min(b,Math.max(a,x))

// Bind a continuous glove to three links per finger. At a joint the
// section bisects the two links. It keeps its volume on the outside of
// the knuckle and folds toward the palm on the inside.
function finger(palm,material,name,rest,radius,hinge,extension,dorsal){
 const joint=rest.map(p=>V(...p)),axis=V(...hinge).normalize()
 const bones=[],world=[],centers=[],tangents=[]
 let parent=palm
 for(let j=0;j<4;j++){
  const b=new T.Bone()
  b.name=name+' '+(j===3?'pad':j)
  parent.add(b);b.position.copy(joint[j])
  if(j)b.position.sub(joint[j-1])
  bones.push(b);world.push(new T.Matrix4());centers.push(V());tangents.push(V())
  parent=b
 }
 const geometry=new T.BufferGeometry(),thumb=name==='Thumb'
 const count=6,data=[],tex=[],color=[],ix=[],cross=[]
 const normal=V(...dorsal),top=V(),side=V(),direction=V(),p=V()
 // Longitudinal position, glove width. Subtle folds fall on the creases,
 // with a soft, flattened pad instead of a ball at the tip.
 const rows=[[0,1.23],[.58,1.09],[1,1.06],[1.55,.995],[2,1.01],[2.61,.921],[3,.85],[3.46,.68],[3.78,.37]]
 for(let i=0;i<count;i++){
  const a=i*Math.PI*2/count
  cross.push([Math.sin(a),Math.cos(a)])
 }
 for(let r=0;r<rows.length;r++){
  const [u]=rows[r]
  for(let i=0;i<count;i++){
   const j=r*count+i,k=r*count+(i+1)%count
   const f=.92+.1*cross[i][1]
   color.push(f,f,f)
   const pad=['Index','Middle','Ring','Little'].indexOf(name)
   const patch=.5+.46*cross[i][0]
   tex.push((2+123*(thumb?patch:.03+.94*(pad+patch)/4))/256,(128+(thumb?55+28*u/3.78:85+40*u/3.78))/256)
   data.push(0,0,0)
   if(r)ix.push(j-count,k-count,j,k-count,k,j)
   if(r===rows.length-1&&i>0&&i<count-1)ix.push(r*count,j,k)
  }
 }
 const pos=new T.Float32BufferAttribute(data,3).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',pos)
 geometry.setAttribute('color',new T.Float32BufferAttribute(color,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 geometry.setIndex(ix)
 const mesh=new T.Mesh(geometry,material)
 mesh.name=name+' skin';mesh.frustumCulled=false
 palm.add(mesh)
 const local=V(),gradient=V(),arm=V()
 function links(open,flex){
  for(let j=0;j<4;j++){
   if(j<3)bones[j].quaternion.setFromAxisAngle(axis,open*extension[j]+flex*(j===1?.38:j===0?.62:0))
   bones[j].updateMatrix()
   if(j===0)world[j].copy(bones[j].matrix)
   else world[j].multiplyMatrices(world[j-1],bones[j].matrix)
   centers[j].setFromMatrixPosition(world[j])
   if(j)tangents[j-1].subVectors(centers[j],centers[j-1]).normalize()
  }
 }
 return (open,contact)=>{
  const {toProp,fromProp,half,facing}=contact
  links(open,0)
  // Project each opposing pad onto its contact plane. Share the small
  // final correction between saddle/knuckle and second joint, leaving
  // hard limits on flexion before the soft glove takes up the pressure.
  if(name==='Thumb'||name==='Index'||name==='Middle'){
   local.copy(centers[3]).applyMatrix4(toProp)
   const sign=thumb?facing:-facing
   const gap=sign*local.z-half.z-radius*(thumb?.70:.765)
   if(Math.abs(gap)<.32&&Math.abs(local.x)<half.x&&Math.abs(local.y)<half.y){
    gradient.crossVectors(axis,arm.subVectors(centers[3],centers[0]))
    const rate=gradient.dot(contact.vertical)*sign
    if(Math.abs(rate)>1.1)links(open,cut(-gap/rate,-.035,.035)*(1-(gap/.32)**2))
   }
  }
  let n=0
  top.copy(normal)
  for(const [u,size] of rows){
   const j=Math.min(2,Math.floor(u)),t=Math.min(1,u-j)
   p.lerpVectors(centers[j],centers[j+1],t)
   if(u>3)p.addScaledVector(tangents[j],(u-3)*radius)
   direction.copy(tangents[j])
   if(t<.4&&j>0)direction.lerp(tangents[j-1],.5-1.25*t)
   if(t>.6&&j<2)direction.lerp(tangents[j+1],1.25*t-.75)
   direction.normalize()
   top.addScaledVector(direction,-top.dot(direction)).normalize()
   side.crossVectors(direction,top)
   const r=radius*size*(thumb?.932+.305*Math.max(0,1-u):1+.065*Math.max(0,1-u))
   for(const [s,c] of cross){
    const x=s*r,y=c*r*(c<0?.933:1)
    local.set(p.x+x*side.x+y*top.x,p.y+x*side.y+y*top.y,p.z+x*side.z+y*top.z)
    // Frictionless position constraints on the elastic pad. Resolve in
    // the rigid body's frame, spreading the compressed foam tangentially.
    if(u>1.5){
     local.applyMatrix4(toProp)
     const dx=half.x-Math.abs(local.x),dy=half.y-Math.abs(local.y),dz=half.z-Math.abs(local.z)
     const pressure=Math.min(dx,dy,dz)
     if(pressure>0){
      const normal=dx===pressure?'x':dy===pressure?'y':'z'
      local[normal]+=Math.sign(local[normal])*pressure*.975
      const spread=pressure*.23
      local.x+=normal==='x'?0:spread*s
      local.y+=normal==='y'?0:spread*c
     }
     local.applyMatrix4(fromProp)
    }
    pos.setXYZ(n++,local.x,local.y,local.z)
   }
  }
  pos.needsUpdate=true;geometry.computeVertexNormals();geometry.boundingSphere=null
 }
}
// Recorder and tape keep their original pressure-aware finger chains.
// The palm, cuff and digits use the same woven backing as weapon grips.
function glove(mount,mats,brace){
 const palm=group(mount,brace?'Recorder grip':'Tape grip')
 const skin=equipmentHand(palm,mats,[
  [0,0,16.45,2.84,2.87],[0,0,15.5,3.16,3.06],[0,-.06,13.58,3.43,2.96],
  [-.34,-.51,11.5,3.96,2.64],[-.51,-.93,9.49,4.2,brace?2.88:2.24],
  [-.44,-1.66,7.57,4.17,1.96],[-.43,-1.86,5.95,3.94,1.52]
 ],[.8,.6,0],null,false)
 const h=brace?3.20:1.675,b=brace?2.99:1.53
 const shapes=[
  ['Thumb',[[-.21,1.01,9.48],[-.33,h+.83,5.49],[.38,h+.97,2.76],[-.08,h,.64]],1.288,[.82,-.69,0],[.131,.17,.19],[.31,1,0]],
  ['Index',[[2.08,-.17,6.94],[2.48,-b-.46,3.17],[1.12,-b-.55,1.06],[-.11,-b,.01]],1.112,[-.83,-.66,0],[.173,.39,.25],[.67,-.86,0]],
  ['Middle',[[.32,-1.62,6.5],[.4,-b-.98,2.72],[-.78,-b-.62,.56],[-2.34,-b-.06,.12]],1.122,[-.72,-.8,0],[.17,.38,.322],[.79,-1,.04]],
  ['Ring',[[-1.13,-3.23,6.72],[-.8,-3.76,3.35],[-1.98,-2.03,2.8],[-2.6,-.92,3.95]],1.027,[-.64,-.78,.08],[.116,.71,.56],[.82,-1,0]],
  ['Little',[[-2.54,-4.36,7.51],[-2.24,-4.62,4.77],[-3.37,-3.39,4.51],[-3.56,-2.24,5.38]],.969,[-.61,-.84,.13],[.06,.67,.56],[.8,-1,-.12]]
 ]
 if(brace){
  // The left palm cups a thicker housing. Wrap the middle and ring
  // fingers under the lip while the thumb lies along the bezel.
  shapes[0][1]=[[-.13,1.22,9.83],[-.76,3.49,6.13],[.19,3.84,3.28],[-.17,h+.03,.46]]
  shapes[1][1]=[[2.35,-.42,7.23],[2.68,-b-.41,3.72],[1.82,-b-.48,1.16],[.16,-b,-.12]]
  shapes[2][1]=[[.06,-1.72,6.9],[.28,-b-.85,2.91],[-.94,-b-.48,.62],[-2.3,-b-.05,.21]]
  shapes[3][1]=[[-1.46,-2.75,7.32],[-1.22,-4.07,3.55],[-3.31,-3.88,1.97],[-4.6,-3.2,2.33]]
  shapes[4][1]=[[-2.94,-3.84,7.6],[-2.78,-4.65,4.68],[-4.16,-4.45,3.46],[-5.46,-3.81,3.61]]
 }
 const [thumb,index,middle,ring,little]=shapes.map(args=>finger(palm,skin.material,...args))
 const cm=new T.Matrix4().makeScale(100,100,100)
 const contact={toProp:new T.Matrix4(),fromProp:new T.Matrix4(),vertical:V(),
  half:brace?V(5.85,5.1,2.18):V(4.1,2.65,.75),facing:brace?-1:1}
 return (top,bottom,loose,prop)=>{
  prop.updateWorldMatrix(true,false);mount.updateWorldMatrix(true,false)
  const {toProp,fromProp,vertical}=contact
  toProp.copy(prop.matrixWorld).invert().multiply(mount.matrixWorld)
  if(brace)toProp.elements[13]+=.063
  toProp.premultiply(cm)
  fromProp.copy(toProp).invert()
  vertical.set(0,0,1).transformDirection(fromProp)
  thumb(top,contact);index(bottom,contact)
  middle(.73*Math.max(0,bottom)+.27*loose+1.36*Math.max(0,-bottom),contact)
  ring(loose*.86,contact);little(loose*.68,contact)
 }
}

// The shoulder slides forward as the arm reaches. Project the bent elbow
// down/out around the line of reach, then solve again at the wrist after
// applying a limited wrist deviation toward the prop's contact plane.
export function operatorHand(root,mats,side){
 const mount=group(root,side>0?'Accept cartridge':'Hold recorder')
 mount.scale.set(.01*side,.01,.01)
 const open=glove(mount,mats,side<0)
 const arms=playerRig(mats,root),limb=side<0?arms.left:arms.right
 const arm=limb.cuff,contact=mount.children[0]
 const upper=.315,forearm=.288,palm=.155
 const axis=V(),pole=V(),back=V(),across=V(),up=V(),basis=new T.Matrix4()
 const shoulder=V(),elbow=V()
 function solve(target,length,out,t){
  axis.subVectors(target,shoulder)
  const d=axis.length(),u=(upper*upper+d*d-length*length)/(2*d)
  axis.multiplyScalar(1/d)
  if(length===forearm)pole.subVectors(elbow,shoulder)
  else pole.set(side*(1.11-.63*out+.058*Math.sin(4.7*t)),-1,-.44+.38*out)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  elbow.copy(shoulder).addScaledVector(axis,u).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-u*u)))
  back.subVectors(elbow,target).normalize()
 }
 function align(object,normal){
  across.crossVectors(normal,back).normalize()
  up.crossVectors(back,across)
  object.quaternion.setFromRotationMatrix(basis.makeBasis(across,up,back))
 }
 function pose(point,normal,out,top,bottom,loose,t,prop){
  limb.mount(root,.01)
  mount.position.copy(point)
  shoulder.set(side*(.192-.034*out),-.179+.013*out+.004*Math.sin(4*t),.053-.092*out)
  solve(point,forearm+palm,out,t)
  const bend=cut(-.76*normal.dot(back),-.191,.191)
  back.addScaledVector(normal,bend).normalize()
  align(mount,normal)
  arm.position.copy(point).addScaledVector(back,palm)
  solve(arm.position,forearm,out,t)
  align(arm,normal)
  limb.solve.follow(shoulder)
  open(top,bottom,loose,prop)
  limb.bind(contact)
 }
 function show(visible){
  mount.visible=visible
  if(arm.parent===root)arm.visible=visible
  return visible
 }
 return {pose,show}
}
