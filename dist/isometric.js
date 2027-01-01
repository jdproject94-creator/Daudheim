import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
const {sin,cos,PI,atan2,hypot,abs,exp,min,max}=Math
export const bearing=-PI/4
const smooth=T.MathUtils.smoothstep
export function reveal(door,p){
 const r=door.room
 if(abs(p.x-r.x)<r.w/2&&abs(p.z-r.z)<r.d/2)return 1
 return smooth(door.amount,0,.85)*(1-smooth(hypot(p.x-door.x,p.z-door.z),.6,2.55))
}
// Village batches mix several addresses. Derive a second index only for
// batches crossing the Horn. Share the original vertices and materials,
// including the atlas hooks. Never write into the scenery grid's buffers.
function slice(mesh,r){
 const g=mesh.geometry,pos=g.attributes.position
 if(!g.index||mesh.isInstancedMesh)return
 const origin=mesh.getWorldPosition(new T.Vector3())
 const dx=origin.x-r.x,dz=origin.z-r.z,w=r.w/2,d=r.d/2
 if(!g.boundingBox)g.computeBoundingBox()
 const {min:lo,max:hi}=g.boundingBox
 if(hi.y+origin.y<.54||hi.x+dx< -w-1.6||lo.x+dx>w+1.6||hi.z+dz< -d-1.6||lo.z+dz>d+1.6)return
 const priority=new Uint8Array(pos.count)
 const source=g.userData.offlineIndex||g.index.array
 let cuts=0
 for(let i=0;i<source.length;i+=3){
  const a=source[i],b=source[i+1],c=source[i+2]
  const x=dx+(pos.getX(a)+pos.getX(b)+pos.getX(c))/3
  const z=dz+(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3
  if(abs(x)>w+1.55||abs(z)>d+1.3)continue
  const y=origin.y+max(pos.getY(a),pos.getY(b),pos.getY(c))
  const near=max(-x-w,z-d)>-.5
  if(y<=(near?.58:2.23))continue
  // The two triangles of a panel share their first corner. Retreat
  // from the ridge towards the sill in small, staggered groups.
  const band=1-smooth(y,.56,r.ridge)
  priority[a]=1+Math.floor(band*38+((a*17)%23))
  cuts++
 }
 if(!cuts)return
 const index=new T.BufferAttribute(new source.constructor(source.length),1).setUsage(T.DynamicDrawUsage)
 const clipped=new T.BufferGeometry()
 for(const [name,attribute] of Object.entries(g.attributes))clipped.setAttribute(name,attribute)
 clipped.boundingBox=g.boundingBox;clipped.boundingSphere=g.boundingSphere
 clipped.setIndex(index)
 let version=-1,previous=-1,length=-1
 function show(level){
  const count=min(g.index.count,g.drawRange.count)
  if(previous!==level||version!==g.index.version||length!==count){
   const src=g.index.array,dst=index.array
   let n=0
   for(let i=0;i<count;i+=3){
    const rank=priority[src[i]]
    if(rank&&rank<=level)continue
    dst[n++]=src[i];dst[n++]=src[i+1];dst[n++]=src[i+2]
   }
   index.clearUpdateRanges()
   if(n)index.addUpdateRange(0,n)
   index.needsUpdate=true;clipped.setDrawRange(0,n)
   previous=level;version=g.index.version;length=count
  }
  mesh.geometry=clipped
 }
 return {show,restore(){mesh.geometry=g}}
}
export function cutaway(scene,bar,door){
 const parts=[]
 function bind(o){
  if(o.name!=='Village • masonry and utility lines'&&o.name!=='The Ninth Horn • fittings')return
  const part=slice(o,door.room)
  if(part)parts.push(part)
 }
 scene.getObjectByName('The Tor • Oberdorf')?.traverse(bind)
 bar.root.traverse(bind)
 let amount=0,changed=false
 return {step(p,dt){
  const goal=reveal(door,p)
  amount+=T.MathUtils.clamp(goal-amount,-dt*1.9,dt*2.5)
  const level=Math.round(amount*62)
  if(!level)return
  changed=true
  for(const part of parts)part.show(level)
 },end(){
  if(changed)for(const part of parts)part.restore()
  changed=false
 }}
}
export function isometric(scene,bar,entries,body,phys,cam,canvas){
 const door=entries?.doors.find(d=>d.room.name==='The Ninth Horn')
 const camera=new T.OrthographicCamera(-8,8,5,-5,7,36)
 camera.userData.fieldOverhead=true
 camera.rotation.set(-.856,bearing,0,'YXZ')
 const back=camera.getWorldDirection(new T.Vector3()).multiplyScalar(-22)
 const focus=new T.Vector3(),target=new T.Vector3(),point=new T.Vector3()
 const cursor=new T.Ray(),ray=new T.Ray(),line=new T.Line(new T.BufferGeometry().setFromPoints([point,point]),
  new T.LineBasicMaterial({color:0xe9ce98,transparent:true,opacity:.6,depthWrite:false}))
 line.visible=false;line.frustumCulled=false;scene.add(line)
 let mask
 let zoom=8,span=8,mx=.5,my=.5,pointing=false,tracked,previousPitch=0
 const api={camera,bearing,cursor,enabled:true,active:false,
  pointer(e){
   const rect=canvas.getBoundingClientRect()
   pointing=true
   mx=(e.clientX-rect.left)/rect.width;my=(e.clientY-rect.top)/rect.height
  },
  zoom(delta){zoom=T.MathUtils.clamp(zoom+delta*.65,7,12)},
  step(p,dt,input){
   api.active=api.enabled&&!p.scene&&!p.opening&&!p.inMessel&&!p.fall&&p.hp>0
   document.body.classList.toggle('overhead',api.active)
   if(!api.active){
    if(tracked===p)p.pitch=previousPitch
    tracked=null;pointing=false;return
   }
   target.set(p.x,ground(p.x,p.z)+p.y+.78,p.z)
   if(tracked!==p||focus.distanceToSquared(target)>9){
    tracked=p;previousPitch=p.pitch;focus.copy(target)
   }
   focus.lerp(target,1-exp(-dt*12))
   span+=(zoom-span)*(1-exp(-dt*9))
   camera.top=span/2;camera.bottom=-camera.top
   camera.aspect=cam.aspect;camera.right=camera.top*cam.aspect;camera.left=-camera.right
   camera.position.copy(focus).add(back)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   point.set(2*mx-1,1-2*my,-1).unproject(camera)
   cursor.origin.copy(point);camera.getWorldDirection(cursor.direction)
   point.addScaledVector(back,(target.y+.57-.59*p.stance-point.y)/back.y)
   const dx=p.x-point.x,dz=p.z-point.z,d=hypot(dx,dz)
   if(pointing&&d>.18){
    const a=atan2(dx,dz)-p.yaw
    const turn=atan2(sin(a),cos(a))
    p.yaw+=input.aim||input.fire||input.tap?turn:T.MathUtils.clamp(turn,-dt*12,dt*12)
   }
   p.pitch=-atan2(.29,max(d,2))
   api.aim=input.aim
  },
  begin(p,dt){
   if(door)mask??=cutaway(scene,bar,door)
   mask?.step(p,dt)
   body.actor.root.visible=true
   line.visible=!!(api.aim&&body.actor.rifle&&!p.reload)
   if(!line.visible)return
   ray.origin.copy(cam.position);cam.getWorldDirection(ray.direction)
   ray.at(phys.trace(ray,10),point)
   const muzzle=body.actor.model?.flash
   if(muzzle)muzzle.getWorldPosition(target)
   else target.copy(ray.origin)
   const pos=line.geometry.attributes.position
   pos.setXYZ(0,target.x,target.y,target.z);pos.setXYZ(1,point.x,point.y,point.z);pos.needsUpdate=true
  },
  end(){mask?.end();line.visible=false;if(body.actor.root)body.actor.root.visible=false}
 }
 return api
}
