import {fieldAwareness} from './field-awareness.js'
import {Scene,Object3D,Frustum,Matrix4,Sphere,Vector3} from './lib/three.module.min.js'

// The field scene is rooted at the world origin. Explicit full updates used
// for scenery baking and bounds retain normal Three semantics. During a draw,
// skip dormant subtrees. A branch re-entering view always recomputes from
// its current parent, even when it has fixed local transforms.
// Most placed scenery and joint attachments have no local rotation.
// Build those translations directly. Never reuse a parent's old world
// matrix, including for objects reparented while outside the active view.
const standard=Object3D.prototype
// Check real matrix values, including manual edits and reparenting while
// hidden. No per-object snapshots, dirty flags or frozen animated sockets.
function identity(m){
 const a=m.elements
 return a[12]===0&&a[13]===0&&a[14]===0&&a[0]===1&&a[5]===1&&a[10]===1&&a[15]===1&&
  a[1]===0&&a[2]===0&&a[3]===0&&a[4]===0&&a[6]===0&&a[7]===0&&a[8]===0&&a[9]===0&&a[11]===0
}
function transform(node){
 if(node.updateWorldMatrix!==standard.updateWorldMatrix||node.updateMatrix!==standard.updateMatrix||
    !node.matrixAutoUpdate||!node.matrixWorldAutoUpdate){
  node.updateWorldMatrix(false,false)
  return
 }
 const p=node.position,q=node.quaternion,s=node.scale,m=node.matrix,w=node.matrixWorld,parent=node.parent
 if(q.x===0&&q.y===0&&q.z===0&&q.w===1&&s.x===1&&s.y===1&&s.z===1){
  if(p.x===0&&p.y===0&&p.z===0){
   if(!identity(m))m.identity()
   const source=parent?parent.matrixWorld:m
   if(!w.equals(source))w.copy(source)
   return
  }
  m.makeTranslation(p.x,p.y,p.z)
  if(!parent){w.copy(m);return}
  w.copy(parent.matrixWorld)
  const a=w.elements
  for(let i=0;i<4;i++)a[12+i]=a[i]*p.x+a[i+4]*p.y+a[i+8]*p.z+a[i+12]
 }else{
  m.compose(p,q,s)
  if(parent)w.multiplyMatrices(parent.matrixWorld,m)
  else w.copy(m)
 }
}
// Opt in only closed sets of rigid children. Their instance streams and
// material uniforms may animate independently of these local matrices.
const fixed=Symbol('fixed transforms')
export function fixedBranch(root){
 const previous=new Matrix4()
 let valid=false
 const invalidate=()=>{valid=false}
 root.addEventListener('childadded',invalidate)
 root.addEventListener('childremoved',invalidate)
 root[fixed]=()=>{
  if(valid&&previous.equals(root.matrixWorld))return
  previous.copy(root.matrixWorld);valid=true
  for(const child of root.children)child.updateMatrixWorld(true)
 }
}
function refresh(node){
 if(!node.visible&&!node.isBone)return
 if(node.isSkinnedMesh||node.isBone){
  // Preserve Three's bindMatrixInverse update and the complete bone chain.
  node.updateMatrixWorld(true)
  return
 }
 transform(node)
 node.matrixWorldNeedsUpdate=false
 const children=node.children
 if(node.isGroup&&node[fixed]){node[fixed]();return}
 for(let i=0;i<children.length;i++)refresh(children[i])
}

export class FieldScene extends Scene{
 updateMatrixWorld(force=false){
  if(force)return super.updateMatrixWorld(true)
  refresh(this)
 }
}

// Omit complete patrol subtrees only during the draw. The simulation, live
// muzzles, contact queries and poses run normally, including behind the eye.
// Use the union of the eye and all shadow passes due on this frame.
export function patrolView(scene,actors,lights,seated=[],halls=[],cells=null,options=null){
 let awareness,overhead=false
 const sight=()=>awareness??=fieldAwareness(scene,options)
 const eye=new Frustum(),view=new Matrix4(),sphere=new Sphere(),offset=new Vector3(),axis=new Vector3()
 const hidden=[],{sun,spot,torch}=lights
 // Full-height human with a pack, rifle, muzzle flash and extended limbs.
 sphere.radius=4
 const lamp=new Sphere(),beam=new Sphere()
 let width=0,viewer,inn,sealed
 function volume(light,bound){
  if(!light.shadow.needsUpdate)return
  // Bound the complete square perspective frustum, not just its centre ray.
  const cam=light.shadow.camera,range=light.distance||cam.far
  const slope=Math.tan(light.angle*light.shadow.focus)/cam.zoom
  bound.radius=range*Math.sqrt(1+slope*slope*(1+cam.aspect*cam.aspect))
  light.getWorldPosition(bound.center)
 }
 function sky(){
  if(!sun.shadow.needsUpdate)return false
  offset.subVectors(sphere.center,sun.target.position)
  const depth=offset.dot(axis)
  // Round the orthographic square out to its circumscribed cylinder.
  return offset.lengthSq()-depth*depth<=(width+sphere.radius)**2
 }
 function consider(root){
  const seen=eye.intersectsSphere(sphere)&&(overhead|| (sealed?cells.intersects(sphere):!inn||!behindHallWall(viewer,sphere,inn)))
  if(seen||sky()||
     spot.shadow.needsUpdate&&sphere.intersectsSphere(lamp)||
     torch.shadow.needsUpdate&&sphere.intersectsSphere(beam))return
  hidden.push(root);root.visible=false
 }
 function begin(cam,observer=cam.position,player,dt){
  cam.updateMatrixWorld()
  viewer=observer
  inn=null
  for(const room of halls){
   if(Math.abs(viewer.x-room.x)<room.w*.5&&Math.abs(viewer.z-room.z)<room.d*.5){
    inn=room
    break
   }
  }
  eye.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  overhead=!!cam.userData?.fieldOverhead
  sealed=cells?.begin(viewer,eye,overhead)
  const skyCam=sun.shadow.camera
  width=Math.hypot(skyCam.right,skyCam.top)/skyCam.zoom
  axis.subVectors(sun.position,sun.target.position).normalize()
  volume(spot,lamp);volume(torch,beam)
  sphere.radius=4
  for(const actor of actors){
   const root=actor.root
   if(!actor.human||!actor.active||!root?.visible||root.parent!==scene||actor.arrival)continue
   sphere.center.copy(root.position);sphere.center.y+=1
   consider(root)
  }
  // Seats use room coordinates, not a patrol's ground-level origin.
  sphere.radius=1.5
  for(const root of seated){
   if(!root.visible||!root.parent?.visible)continue
   root.getWorldPosition(sphere.center)
   consider(root)
  }
 }
 function end(){
  cells?.end()
  for(const root of hidden)root.visible=true
  hidden.length=0
 }
 return {begin,end,canSee:(p,m,eye)=>sight().canSee(p,m,eye),filterHud:(p,eye)=>sight().filterHud(p,eye)}
}

// Project an entire actor bound onto a wall of either hall. Only reject
// it if the whole projection fits on opaque masonry. Both windows and the
// street doorway are treated as fully open, including the frames and sills.
export function behindHallWall(eye,{center,radius},room){
 const x=eye.x-room.x,z=eye.z-room.z,w=room.w*.5,d=room.d*.5
 if(Math.abs(x)>w-.25||Math.abs(z)>d-.25||eye.y<.2||eye.y>2.8)return false
 const dx=center.x-eye.x,dz=center.z-eye.z
 const side=Math.abs(dx)*d>Math.abs(dz)*w
 const axis=side?dx:dz,span=side?d:w,along=side?dz:dx
 const depth=(side?w:d)-Math.sign(axis)*(side?x:z)
 const near=Math.abs(axis)-radius
 if(near<=depth)return false
 const a=depth/(Math.abs(axis)+radius),b=depth/near
 const dy=center.y-eye.y
 if(eye.y+(dy-radius)*b<.12||eye.y+(dy+radius)*b>room.ridge-room.rise-.12)return false
 const start=side?z:x
 const lo=start+Math.min((along-radius)*a,(along-radius)*b)
 const hi=start+Math.max((along+radius)*a,(along+radius)*b)
 if(lo<.12-span||hi>span-.12)return false
 if(side&&(room.doorX>room.x?axis>0:axis<0)&&lo<.96&&hi>-.96)return false
 const pane=span*2*.278
 return (lo>pane+.81||hi<pane-.81)&&(lo> -pane+.81||hi< -pane-.81)
}
