// The movement solver owns contacts, not rendering, hit tests or the route
// planner. Each record lives as long as its pool slot, never in save data.
// Begin before stepping controllers, then pin fixed bodies and join movers.
// Upright discs describe torsos and height intervals distinguish floors.
// Weapons, reaching arms, tails and death animation aren't colliders.
// At a saturated bottleneck it is valid to queue. If every spawn offset is
// blocked, retry later instead of forcing a path through another room.
const {abs,min,max,ceil,floor,sin,cos,hypot,sqrt}=Math
const cell=x=>floor(x*.5),key=(x,z)=>x+4096*z
// A dormant wildlife slot sleeps outside the active radius. Den animals
// can remain simulated beyond their draw distance, especially during raids.
const live=a=>a.active&&a.hp>0&&(!a.wild||a.root?.visible!==false)||a.crossing&&a.alive&&a.body.visible
const clear=()=>true
export class Crowd {
 constructor(blocked,ground,allowed=clear,limit=1500){
  this.blocked=blocked;this.ground=ground;this.allowed=allowed;this.limit=limit
  this.cells=new Map()
  this.slots=new WeakMap()
  this.frame=0
  this.next=0
  this.begin()
 }
 begin(){
  this.cells.clear()
  this.frame++
  this.widest=.32
 }
 // A body belongs to one cell. Move its link immediately after every
 // accepted displacement so later controllers see its resolved location.
 link(b){
  const k=key(cell(b.a.x),cell(b.a.z))
  if(b.frame===this.frame){
   if(k===b.key)return
   if(b.prev)b.prev.next=b.next
   else if(b.next)this.cells.set(b.key,b.next)
   else this.cells.delete(b.key)
   if(b.next)b.next.prev=b.prev
  }
  b.key=k;b.frame=this.frame
  b.prev=null;b.next=this.cells.get(k)
  if(b.next)b.next.prev=b
  this.cells.set(k,b)
 }
 slot(a,r,y,h,fixed){
  let b=this.slots.get(a)
  if(!b){
   b={a,id:++this.next,frame:0}
   this.slots.set(a,b)
  }
  b.r=r;b.y=y;b.h=h;b.fixed=fixed
  this.widest=max(this.widest,r)
  return b
 }
 pin(a,r,y,h){
  this.link(this.slot(a,r,y,h,true))
 }
 ensure(a){
  if(this.slots.get(a)?.frame!==this.frame)this.join(a)
 }
 join(a){
  if(!live(a)||a.type==='pike'||!Number.isFinite(a.x)||!Number.isFinite(a.z))return
  const r=a.human?.323:a.radius??(a.type==='boar'?.411:.318)
  const height=a.human?1.78-.28*(a.duck||0):a.height??(a.type==='dog'?.72:a.type==='boar'?.95:1.72)
  const foot=this.ground(a.x,a.z)
  const lift=a.type==='lurker'?(a.leap||0)*.79:a.type==='behemoth'&&Number.isFinite(a.base)?a.base-foot:0
  const b=this.slot(a,r,foot+lift,height,false)
  b.lift=lift
  // Recycled pool slots can change occupants between consecutive ticks.
  const occupant=a.record??a.data??a.state??a.slot??a.start
  if(b.frame<this.frame-1||b.occupant!==occupant){
   b.occupant=occupant;b.yieldTo=null;b.retry=0;b.requested=0
  }
  const wallRadius=a.human?.31:a.wild?r*.723:.28
  // Streamed or restored bodies may all share one station. Place them in
  // roster order. Never shunt an existing actor because the player entered.
  const other=this.neighbor(b,a.x,a.z,0,0)
  if(other&&(!b.retry||b.retry<=this.frame)){
   b.retry=this.unstack(b,other,wallRadius)?0:this.frame+15
  }else if(!other)b.retry=0
  this.link(b)
 }
 // The shoulder boom shares the live actor grid, including stationary
 // service staff. Never run the movement solver or push an actor on a draw.
 cameraSweep({origin:o,direction:d},length,radius){
  const range=radius+this.widest
  const x=o.x+d.x*length,z=o.z+d.z*length
  const left=cell(min(o.x,x)-range),right=cell(max(o.x,x)+range)
  const top=cell(min(o.z,z)-range),bottom=cell(max(o.z,z)+range)
  const planar=d.x*d.x+d.z*d.z
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   for(let q=this.cells.get(key(i,j));q;q=q.next){
    if(q.a===this.player||!q.fixed&&!live(q.a))continue
    const u=q.a.x-o.x,v=q.a.z-o.z,r=radius+q.r
    const gap=u*u+v*v-r*r,along=u*d.x+v*d.z
    const disc=along*along-planar*gap
    if(disc<0||!planar&&gap>0)continue
    const half=sqrt(disc)
    let enter=planar?max(0,(along-half)/planar):0
    let exit=planar?min(length,(along+half)/planar):length
    const low=q.y-radius-o.y,high=q.y+q.h+radius-o.y
    if(d.y){
     enter=max(enter,(d.y>0?low:high)/d.y)
     exit=min(exit,(d.y>0?high:low)/d.y)
    }else if(low>0||high<0)continue
    if(enter<=exit)length=enter
   }
  }
  return length
 }
 // Zero-length requests test occupancy. Otherwise solve for the first time
 // a moving disc contacts another disc along the requested segment.
 neighbor(b,x,z,dx,dz){
  const reach=b.r+this.widest,len=dx*dx+dz*dz
  const left=cell(x+min(0,dx)-reach),right=cell(x+max(0,dx)+reach)
  const top=cell(z+min(0,dz)-reach),bottom=cell(z+max(0,dz)+reach)
  this.time=1
  let nearest
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   for(let q=this.cells.get(key(i,j));q;q=q.next){
    if(q===b||(!q.fixed&&!live(q.a))||b.y+b.h<=q.y+.035||b.y>=q.y+q.h-.035)continue
    const u=q.a.x-x,v=q.a.z-z,r=b.r+q.r
    if(abs(u)>r+abs(dx)||abs(v)>r+abs(dz))continue
    const gap=u*u+v*v-r*r
    if(!len){
     if(gap< -1e-8&&q.a!==this.player)return q
     continue
    }
    const approach=u*dx+v*dz
    if(approach<=0)continue
    const disc=approach*approach-len*gap
    if(disc<=0)continue
    const t=max(0,(approach-sqrt(disc))/len)
    if(t<this.time){this.time=t;nearest=q}
   }
  }
  return nearest
 }
 open(b,x,z,r,y,h){
  return abs(x)<=this.limit&&abs(z)<=this.limit&&!this.blocked(x,z,r,y,h)&&this.allowed(b.a,x,z)
 }
 unstack(b,q,r){
  const a=b.a,x=a.x,z=a.z,u=x-q.a.x,v=z-q.a.z
  const start=u||v?Math.atan2(v,u):b.id*2.39996323
  const gap=max(.0001,b.r+q.r-hypot(u,v)+.002),foot=b.y
  for(let ring=0;ring<9;ring++){
   const radius=gap+.426*ring,count=12+ring*6
   for(let i=0;i<count;i++){
    const angle=start+Math.PI*2*(i%2?1:-1)*ceil(i/2)/count
    const dx=radius*cos(angle),dz=radius*sin(angle)
    if(!this.open(b,x+dx,z+dz,r,0,b.h))continue
    b.y=this.ground(x+dx,z+dz)+b.lift
    if(this.neighbor(b,x+dx,z+dz,0,0))continue
    // Spawn offsets must stay in the same walkable pocket. Do not teleport
    // through a divider to an apparently free point beyond it.
    const steps=ceil(radius/.12)
    let j=1
    for(;j<steps;j++)if(!this.open(b,x+dx*j/steps,z+dz*j/steps,r,0,b.h))break
    if(j<steps)continue
    a.x=x+dx;a.z=z+dz
    return true
   }
  }
  b.y=foot
  return false
 }
 // Two people cannot pass abreast in some doorways. The later slot
 // backs along the incoming lane until its chosen shoulder clears the jamb.
 // Keep this decision stable until the other walker passes or changes goal.
 yieldStep(b,length,r,y,h){
  const q=b.yieldTo,a=b.a
  const dx=a.x-q.a.x,dz=a.z-q.a.z,x=b.backX,z=b.backZ
  if(!live(q.a)||q.frame!==this.frame||q.requested<this.frame-1||
     (b.remaining-=length)<0||dx*dx+dz*dz>2.56||x*dx+z*dz<-.5||
     x*b.wantX+z*b.wantZ>-.38||x*q.wantX+z*q.wantZ<.38){
   b.yieldTo=null
   return false
  }
  const sx=-z*b.side,sz=x*b.side
  if(sx*dx+sz*dz>b.r+q.r+.056)return true
  // Try the shoulder, then retreat. All candidates must stay in the same
  // traversable space and respect bodies coming up behind the yielding NPC.
  for(let k=0;k<3;k++){
   const u=length*(k===0?sx:k===1?x:abs(x)>abs(z)?x:0)
   const v=length*(k===0?sz:k===1?z:abs(z)>=abs(x)?z:0)
   if(!this.open(b,a.x+u,a.z+v,r,y,h)||this.neighbor(b,a.x,a.z,u,v))continue
   a.x+=u;a.z+=v
   break
  }
  return true
 }
 move(a,dx,dz,r,y,h){
  const b=this.slots.get(a)
  if(!b||b.frame!==this.frame||b.fixed||!live(a))return false
  const distance=hypot(dx,dz)
  if(!distance)return true
  b.wantX=dx/distance;b.wantZ=dz/distance;b.requested=this.frame
  // Keep the existing wall slide. Even rushes and delayed frames must
  // sample more often than the thinnest moving body's radius.
  const n=max(1,ceil(max(abs(dx),abs(dz))/.12))
  for(let j=0;j<n;j++){
   if(j)b.y=this.ground(a.x,a.z)+y+b.lift
   if(b.yieldTo&&this.yieldStep(b,distance/n,r,y,h))continue
   let u=dx/n,v=dz/n
   if(!this.open(b,a.x+u,a.z,r,y,h))u=0
   if(!this.open(b,a.x+u,a.z+v,r,y,h))v=0
   if(!u&&!v)break
   const q=this.neighbor(b,a.x,a.z,u,v)
   if(!q){a.x+=u;a.z+=v;continue}
   const t=max(0,this.time-.0001)
   if(t&&this.open(b,a.x+t*u,a.z+t*v,r,y,h)){a.x+=t*u;a.z+=t*v}
   // The closest tangent preserves progress. On a head-on tie each
   // walker takes the same local shoulder, hence opposite world sides.
   if(a.rush||a.human&&!a.move&&!a.crossing&&!a.route)break
   const nx=a.x-q.a.x,nz=a.z-q.a.z,d=hypot(nx,nz)
   if(d<.00001)break
   const remaining=(1-t)*hypot(u,v)
   if(!q.fixed&&b.id>q.id&&q.requested>=this.frame-1&&
      b.wantX*q.wantX+b.wantZ*q.wantZ<-.72){
    const side=(-nx*q.wantZ+nz*q.wantX)<0?-1:1
    const sx=-q.wantZ*side,sz=q.wantX*side
    if(!this.open(b,a.x+sx*.38,a.z+sz*.38,r,y,h)){
     b.yieldTo=q;b.backX=q.wantX;b.backZ=q.wantZ;b.side=side;b.remaining=5.5
     this.yieldStep(b,remaining,r,y,h)
     continue
    }
   }
   // If the destination itself lies inside a body, orbiting its centre
   // reverses the tangent every frame. Queue at the nearest reachable
   // point. A passing lane still takes the normal detour around the body.
   const left=a.human?a.stepLeft:undefined
   const reach=left+remaining
   const waiting=left>=0&&reach<=d+.001&&
     hypot(nx+b.wantX*reach,nz+b.wantZ*reach)<b.r+q.r
   let step=remaining/d*(nz*u-nx*v<0?-1:1)
   for(let side=0;side<2;side++,step=-step){
    const sx=nz*step,sz=-nx*step
    if(waiting&&2*reach*(sx*b.wantX+sz*b.wantZ)<=remaining*remaining+.00001)continue
    if(!this.open(b,a.x+sx,a.z+sz,r,y,h)||this.neighbor(b,a.x,a.z,sx,sz))continue
    a.x+=sx;a.z+=sz
    break
   }
  }
  b.y=this.ground(a.x,a.z)+y+b.lift
  this.link(b)
  return true
 }
}

// Reuse the recognition scan. Staff occupy authored world coordinates,
// including elevated lookouts and the trader whose entire camp relocates.
export function bindCrowd(phys,ground,allowed,actors,staff,patrol,travellers){
 const crowd=phys.crowd=new Crowd(phys.blocked,ground,allowed)
 const moving=[...new Set([...patrol,...travellers,...actors])]
 const controlled=new Set([...patrol.map(a=>a.root),...travellers.map(a=>a.body)])
 const fixtures=staff.filter(node=>!controlled.has(node)&&!node.userData.contact.seated)
   .map(node=>({node,at:node.position.clone()}))
 return p=>{
  crowd.begin()
  for(const {node,at} of fixtures){
   let parent=node
   while(parent?.visible)parent=parent.parent
   if(parent)continue
   node.getWorldPosition(at)
   crowd.pin(at,.31,at.y,1.8)
  }
  crowd.player=p
  if(p.hp>0)crowd.pin(p,.315,ground(p.x,p.z)+(p.y||0),1.77-.56*(p.stance||0))
  for(const a of moving)crowd.join(a)
 }
}
