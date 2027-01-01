// One active footprint, shared by the field colour pass and mouse picking.
// The originals stay intact for physics, shadows, reflections and other views.
import {Vector3,Vector4,MathUtils} from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {lodgeLocal} from './hunt-layout.js'
import {shoulderForegroundGLSL} from './shoulder-foreground.js'
const {abs,min,max,hypot,cos,sin}=Math,{smoothstep:smooth,clamp}=MathUtils

function inside(r,p){
 const q=lodgeLocal(r,p.x,p.z)
 return abs(q.x)<r.w*.5&&abs(q.z)<r.d*.5
}

export function reveal(door,p){
 const r=door.room
 if(inside(r,p))return 1
 const vx=door.x-r.x,vz=door.z-r.z,dx=p.x-door.x,dz=p.z-door.z
 const lateral=abs(vz*dx-vx*dz)/max(.01,hypot(vx,vz))
 // A sliding or hinged door must actually open before a room is visible.
 // The tent system measures closure (the opposite of a sliding gate).
 const aperture=door.flap?1-door.state.amount:door.amount??door.state?.amount??1
 const half=r.fly ? .82 : r.freight ? 1.62 : 1.13
 return smooth(aperture,0,.85)*(1-smooth(hypot(dx,dz),.65,2.85))*(1-smooth(lateral,half,half+.58))
}

// A door approach can itself reach full reveal. Prefer actual occupation
// over that approach, regardless of the portal registry order or which
// adjacent door is open. At overlapping bounds retain the occupied room.
export function sectionTarget(doors,p,current){
 let next,goal=0,occupied=false,score=Infinity
 for(const door of doors||[]){
  const r=door.room
  if(inside(r,p)){
   if(r===current)return {room:r,goal:1}
   const q=lodgeLocal(r,p.x,p.z),d=hypot(2*q.x/r.w,2*q.z/r.d)
   if(!occupied||d<score){next=r;score=d;goal=1;occupied=true}
  }else if(!occupied){
   const u=reveal(door,p)
   if(u>goal){next=r;goal=u}
  }
 }
 return {room:next,goal}
}

// Keep rear facades and furnishings below the roof's actual eaves, rather
// than amputating every room at one fixed height. The installed roof pitch
// includes up to .52m of eaves and a shallow fascia/rafter allowance. Canvas
// and legacy rooms without ridge metadata keep their proven clearance.
export function sectionRoofHeight(r){
 if(r.fly)return 1.58
 if(!Number.isFinite(r.ridge)||!Number.isFinite(r.rise))return 1.97
 const half=max(.5,(r.across?r.d:r.w)*.5)
 return max(1.97,r.ridge-r.rise-.52*r.rise/half-.28)
}

// Use the live room and gate registry. Multiple entries belong to the same
// footprint. Ruins have two open gables, and the lodge has a rotated plan.
export function portals(land,entries,stories){
 const halls=new Map(entries?.doors.map(d=>[d.room,d]))
 const flaps=new Map((stories?.doors||land.tentDoors)?.entries.map(d=>[d.room,d]))
 const result=[]
 for(const room of land.rooms.concat(stories?.openHalls||[])){
  if(room.sealed)continue
  const {doorX:x,doorZ:z}=room
  if(halls.has(room)){result.push(halls.get(room));continue}
  if(room.freight&&land.freight?.entries){
   for(const state of land.freight.entries)result.push({room,x:state.x,z:state.z,state})
   continue
  }
  if(!Number.isFinite(x)||!Number.isFinite(z))continue
  const flap=flaps.get(room)
  result.push({room,x,z,state:flap||room.hunt&&land.hunt?.door,flap:!!flap})
  if(room.through||room.ruin&&!room.hunt)result.push({room,x:2*room.x-x,z:2*room.z-z})
 }
 return result
}

function doorIndex(doors){
 const grid=new Map(),id=(i,j)=>i+j*4096,cell=x=>Math.floor(x/12)
 for(const door of doors){
  const {x,z,w,d}=door.room,r=hypot(w,d)*.5+3.5
  for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++){
   const k=id(i,j)
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push(door)
  }
 }
 return p=>grid.get(id(cell(p.x),cell(p.z)))
}

// Clamp each eave independently at the gap to the next lot. This matters
// around shared courtyards and the greenhouse against the farm's back wall.
// No mutable visibility flags on the settlement's multi-address batches.
function margins(out,r,pad,neighbors){
 out.set(pad,pad,pad,pad)
 const yaw=r.yaw||0
 for(const n of neighbors){
  if(n===r)continue
  const q=lodgeLocal(r,n.x,n.z)
  const angle=(n.yaw||0)-yaw,c=abs(cos(angle)),s=abs(sin(angle))
  const dx=abs(q.x)-(r.w+c*n.w+s*n.d)*.5
  const dz=abs(q.z)-(r.d+c*n.d+s*n.w)*.5
  const side=dx>dz?(q.x<0?'x':'y'):(q.z<0?'z':'w')
  out[side]=min(out[side],max(.015,max(dx,dz)*.5))
 }
 return out
}

// Ordered coverage is locked to the internal pixel grid, so a stationary
// transition neither sparkles nor changes transparency with frame rate.
// The ridge clears first. Camera-facing walls retreat to a short sill.
// An angular blend keeps the sill moving smoothly when the view rotates.
const sectionShader=`
 varying vec3 vSectionPoint;
 varying vec3 vForegroundPoint;
 varying float vForegroundY;
 uniform float foregroundGround,foregroundShoulder;
 ${shoulderForegroundGLSL}
 uniform vec4 sectionOrigin;
 uniform vec4 foregroundFocus;
 uniform vec4 sectionPlan;
 uniform vec3 sectionView;
 uniform vec4 sectionPad;
 float sectionDither(vec2 xy){
   vec2 p=mod(floor(xy),4.);
   vec2 b=mod(p,2.);
   vec2 a=floor(p*.5);
   return (4.*(2.*abs(b.x-b.y)+b.y)+2.*abs(a.x-a.y)+a.y+.5)/16.;
 }
 void foregroundSection(float weight){
   if(weight<=0. || foregroundFocus.w<=0. || vForegroundPoint.z<=.06 || vForegroundY<=foregroundGround)return;
   vec2 d=vForegroundPoint.xy*vec2(1.,.74);
   float cover=(1.-smoothstep(foregroundFocus.w*.48,foregroundFocus.w,length(d)))*
     smoothstep(.06,.5,vForegroundPoint.z);
   cover=mix(cover,shoulderForeground(vForegroundPoint),foregroundShoulder);
   if(cover*weight>sectionDither(gl_FragCoord.xy))discard;
 }
 void cutSection(){
   if(!isOrthographic)return;
   if(sectionOrigin.w<=0.){
     // Repeated loose props can still feather outdoors, but an unopened
     // building is never accidentally opened by the player locator.
     #if defined(USE_INSTANCING) && defined(OUTDOOR_LOOSE)
     foregroundSection(1.);
     #endif
     return;
   }
   vec2 edge=abs(vSectionPoint.xz)-sectionPlan.zw;
   vec2 pad=mix(sectionPad.xz,sectionPad.yw,step(vec2(0.),vSectionPoint.xz));
   if(any(greaterThan(edge,pad)))return;
   float weight=smoothstep(0.,1.,sectionOrigin.w);
   foregroundSection(weight);
   vec2 front=sign(vSectionPoint.xz)*sectionView.xy;
   vec2 nearWall=smoothstep(vec2(-.48),vec2(-.20),edge)*smoothstep(vec2(.04),vec2(.48),front);
   float sill=mix(sectionView.z,.41,max(nearWall.x,nearWall.y));
   float above=vSectionPoint.y-sill;
   if(above<=0.)return;
   float coverage=weight*1.35-.35*(1.-smoothstep(0.,3.7,above));
   if(coverage>=sectionDither(gl_FragCoord.xy))discard;
 }
`

// Preserve atlas, practical light, rain and vertex-snap hooks. No depth
// material or caster is patched. Only architecture receives this program.
function bindMaterial(m,uniforms,outdoorLoose){
 const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-interior-section'+(outdoorLoose?'-loose':'')
 m.onBeforeCompile=function(shader,renderer){
  prior.call(this,shader,renderer)
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=`
    varying vec3 vSectionPoint;
    varying vec3 vForegroundPoint;
    varying float vForegroundY;
    uniform vec4 foregroundFocus;
    uniform vec4 sectionOrigin;
    uniform vec4 sectionPlan;
  `+shader.vertexShader.replace(/void\s+main\s*\(\s*\)\s*\{/,'$&'+`
    vec4 sectionPosition=vec4(position,1.);
    #ifdef USE_INSTANCING
      sectionPosition=instanceMatrix*sectionPosition;
    #endif
    vec4 sectionWorld=modelMatrix*sectionPosition;
    vForegroundPoint=(viewMatrix*sectionWorld).xyz-foregroundFocus.xyz;
    vForegroundY=sectionWorld.y;
    vec3 qSection=sectionWorld.xyz-sectionOrigin.xyz;
    vSectionPoint=vec3(dot(qSection.xz,vec2(sectionPlan.x,-sectionPlan.y)),qSection.y,
                       dot(qSection.xz,sectionPlan.yx));
  `)
  shader.fragmentShader=(outdoorLoose?'#define OUTDOOR_LOOSE\n':'')+sectionShader+shader.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,'$&\n cutSection();')
 }
 m.needsUpdate=true
}

function bindShells(scene,uniforms){
 const materials=new Set(),loose=new Set()
 scene.traverse(o=>{
  if(!o.isMesh)return
  if(!o.name.startsWith('Village • ')&&!o.name.startsWith('Messel / ')&&
    o.name!=='The Ninth Horn • fittings'&&o.name!=='The Ninth Horn • hanging sign'&&
    !o.name.endsWith(' • sliding panel')&&!o.name.endsWith(' • sliding doors')&&
    !o.name.startsWith('hall/')&&!o.userData.doorPanel&&!o.userData.staticProps)return
  const m=o.material
  if(m&&!Array.isArray(m)&&(m.isMeshBasicMaterial||m.isMeshLambertMaterial||m.isMeshStandardMaterial)){
   materials.add(m)
   if(o.isInstancedMesh&&(o.userData.staticProps||o.name==='Village • rocks'))loose.add(m)
  }
 })
 for(const m of materials)bindMaterial(m,uniforms,loose.has(m))
}

export function cutaway(scene,bar,entries,land,stories,camera){
 const origin=new Vector4(0,0,0,0),plan=new Vector4(),view=new Vector3(),pad=new Vector4(),foreground=new Vector4(),foregroundGround={value:0},foregroundShoulder={value:0}
 const doors=portals(land,entries,stories),nearby=doorIndex(doors)
 // Sealed neighbors are not traversable portals, but their walls still
 // bound eave trimming and must never be clipped with the occupied lot.
 const neighbors=Array.from(new Set(land.rooms.concat(stories?.openHalls||[])))
 // Hall blade signs project up to 2.5 m beyond the facade. Cut the whole
 // fixture with the wall, without extending this margin across other lots.
 const halls=new Set(entries?.doors.map(d=>d.room))
 bindShells(scene,{sectionOrigin:{value:origin},sectionPlan:{value:plan},sectionView:{value:view},sectionPad:{value:pad},foregroundFocus:{value:foreground},foregroundGround,foregroundShoulder})
 let room,amount=0
 return {
  step(p,dt){
   const anchor=camera.userData?.operatingPoint
   if(anchor){
    foreground.set(anchor.x,anchor.y,anchor.z,1).applyMatrix4(camera.matrixWorldInverse)
    foreground.w=clamp(1.05+.07*camera.top,1.3,1.7)
    foregroundShoulder.value=camera.isOrthographicCamera?clamp(camera.userData?.shoulderWeight||0,0,1):0
    foregroundGround.value=ground(p.x,p.z)+(p.y||0)+.22
   }else foreground.w=foregroundShoulder.value=0
   let {room:next,goal}=sectionTarget(nearby(p),p,room)
   if(room&&next&&room!==next)goal=0
   if(!room){
    if(!next)return
    room=next
    margins(pad,room,halls.has(room)?2.57:room.fly?1.04:1.42,neighbors)
   }
   amount+=clamp(goal-amount,-dt*2.8,dt*3.6)
   if(amount<=0){room=null;amount=0;return}
   const a=room.yaw||0,c=cos(a),s=sin(a)
   const e=camera.matrixWorld.elements,h=hypot(e[8],e[10])||1
   origin.set(room.x,ground(room.x,room.z),room.z,amount)
   plan.set(c,s,room.w/2,room.d/2)
   view.set((c*e[8]-s*e[10])/h,(s*e[8]+c*e[10])/h,sectionRoofHeight(room))
  },
  // Cursor only. Never discard colliders for shots, movement or AI.
  clipped(x,y,z){
   if(!room||amount<=0)return false
   const q=lodgeLocal(room,x,z),dx=abs(q.x)-plan.z,dz=abs(q.z)-plan.w
   if(dx>(q.x<0?pad.x:pad.y)||dz>(q.z<0?pad.z:pad.w))return false
   const flank=(d,u,v)=>smooth(d,-.48,-.2)*smooth(Math.sign(u)*v,.04,.48)
   const sill=view.z+(.41-view.z)*max(flank(dx,q.x,view.x),flank(dz,q.z,view.y))
   const above=y-origin.y-sill
   return above>0&&smooth(amount,0,1)*1.35-.35*(1-smooth(above,0,3.7))>.5
  },
  reset(){room=null;amount=origin.w=foreground.w=foregroundShoulder.value=0},
  end(){origin.w=foreground.w=foregroundShoulder.value=0}
 }
}
