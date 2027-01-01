import * as T from './lib/three.module.min.js'
import {stationPose as frame} from './service-kit.js'
import {shoulderSpan} from './human-frame.js'

const V=(...a)=>new T.Vector3(...a),{sin,cos,min,max,PI,hypot,sqrt}=Math
const up=V(0,1,0),down=V(0,-1,0),strideLength=1.1
const rollIn=lie=>smooth(max(0,min(1,(lie-.32)/.68)))
const smooth=x=>x*x*(3-2*x)

// In the tool frame +Y runs from the grip to the business end. Keep the
// same rubbed wood, bone and iron swatch as his knife and belt fittings.
export function implementsFor(kit){
 for(const cook of [true,false]){
  const tool=kit.part(kit.root,cook?'Ladle':'Scraper')
  const d=cook?.55:.216,wood=0xa6784f,iron=0x605956
  kit.drape(tool,wood,[[cook?-.106:-.059,.018,.019],[cook?-.093:-.051,.022,.022],[.04,.016,.016],[d-.06,.013,.017],[d,.019,.018]],1,7)
  kit.drape(tool,iron,[[d-.086,.017,.019],[d-.068,.018,.02]],1,7)
  if(cook){
   kit.drape(tool,0xc18f55,[[d-.061,.018,.018],[d-.039,.043,.023],[d,.057,.027],[d+.046,.037,.017],[d+.059,.012,.008]],.93,8)
  }else{
   kit.drape(tool,0xd5bd93,[[d-.082,.024,.012],[d-.046,.053,.015],[d-.016,.064,.012],[d,.067,.003]],.65,8)
  }
 }
}

// The settlement stance is baked into the M01 leg surfaces. Keep the
// stock geometry untouched and deform this instance from its bind pose.
function stream(mesh){
 const source=mesh.geometry.attributes.position
 mesh.geometry=mesh.geometry.clone()
 mesh.geometry.userData.shared=false
 const out=mesh.geometry.attributes.position
 out.setUsage(T.DynamicDrawUsage)
 return {source,out}
}

function walker(root,torso){
 const leg=stream(root.getObjectByName('hips').children[0])
 const hem=stream(torso.getObjectByName('Jacket').children[0])
 const feet=[{},{}]
 const turn=new T.Quaternion(),point=V()
 return (walk,stride,sit,lie)=>{
  const cycle=stride/strideLength
  const bob=-walk*(.046+.013*cos(4*PI*cycle))
  const lift=sin(PI*lie),side=rollIn(lie),roll=1.305*side
  const hip=torso.position.y=frame.hip+bob-.158*sit+.011*lie+.036*side+.047*sin(PI*min(1,2*sit))
  // Reconstruct the folded leg chain in the hip frame. Lift the shins
  // clear of the rail as the seated hunter turns onto the mattress.
  const thigh=1.35*sit+.37*lie+.49*lift
  const shin=.23*sit+1.305*lie+.49*lift
  // Curl the upper leg further, leaving the near knee and ankles offset.
  // The pelvis rolls with him. Coordinates here are relative to the hip.
  const bent=(s)=>{
   const a=thigh+side*(s>0?.19:.61)
   return {a,b:shin-side*(s>0?.44:.74),y:-frame.thigh*cos(a),z:frame.thigh*sin(a)}
  }
  const low=bent(1),high=bent(-1),c=cos(roll),r=sin(roll)
  for(let i=0;i<2;i++){
   const f=feet[i],s=i*2-1,p=(cycle+i*.5)%1,u=max(0,(p-.55)/.45)
   // During stance the ankle retreats exactly one metre per metre
   // travelled. The swing curve matches that velocity at both ends.
   const step=strideLength*(.275-p+smooth(u)),rise=.111*sin(PI*u)**2
   f.z=walk*(step-s*frame.z);f.y=walk*rise
   const dz=step,dy=frame.hip+bob-frame.ankle-rise,d=hypot(dz,dy)
   const a=(d*d+frame.thigh**2-(frame.knee-frame.ankle)**2)/(2*d)
   const bend=sqrt(max(0,frame.thigh**2-a*a))
   f.kz=walk*((a*dz+bend*dy)/d-s*frame.z-frame.bend)
   f.ky=walk*(frame.hip+bob+(-a*dy+bend*dz)/d-frame.knee)
   f.step=walk*step
   f.tilt=walk*.29*sin(2*PI*u)*sin(PI*u)
  }
  const {source,out}=leg
  for(let j=0;j<source.count;j++){
   const x=source.getX(j),y=source.getY(j),z=source.getZ(j)
   if(sit){
    const upper=smooth(max(0,min(1,(y-frame.knee+.071)/.144)))
    const f=x>0?low:high,a=f.b+(f.a-f.b)*upper
    const dy=y-frame.knee,dz=z-(x>0?1:-1)*frame.z*sit
    const across=x*(1-.18*sit-.145*side),rise=f.y+dy*cos(a)+dz*sin(a)
    // Rest the upper shin on the lower leg and let the heels settle on fur.
    const fall=side*(x>0?.04*smooth(max(0,1-y/.58)):-.109*smooth(min(1,max(0,(.89-y)/.46))))
    out.setXYZ(j,across*c+rise*r,hip+rise*c-across*r+fall,f.z-dy*sin(a)+dz*cos(a))
    continue
   }
   const f=feet[+(x>0)]
   const upper=max(0,min(1,(y-frame.knee)/frame.thigh))
   const lower=max(0,min(1,(frame.knee-y)/(frame.knee-.179)))
   const joint=1-upper-lower
   const cuff=smooth(max(0,min(1,(y-.669)/.183)))
   const a=f.tilt*lower,dz=z-(x>0?1:-1)*frame.z,dy=y-frame.ankle
   const knee=walk*joint*dz*(f.kz-f.z)*lower/.34
   out.setXYZ(j,x*(1-.16*walk*(1-upper))*(1-.55*cuff),
    y+upper*bob+joint*f.ky+lower*f.y+dy*(cos(a)-1)-dz*sin(a)-knee,
    (z+joint*f.kz)*(1-.62*cuff)+lower*f.z+dy*sin(a)+dz*(cos(a)-1))
  }
  out.needsUpdate=true
  // The skirt hangs from the belt. Counter the lean at its foot and
  // let the advancing thigh carry its own half of the wool forward.
  turn.copy(torso.quaternion).invert()
  for(let j=0;j<hem.source.count;j++){
   const x=hem.source.getX(j),z=hem.source.getZ(j),y=hem.source.getY(j)
   if(y>=0)continue
   if(sit){
    const a=(thigh+.38*side)*smooth(min(1,-y/.135))
    const across=x*(1+.065*sit-.24*side),rise=y*cos(a)+z*sin(a)
    point.set(across*c+rise*r,rise*c-across*r,z*cos(a)-y*sin(a)).applyQuaternion(turn)
    hem.out.setXYZ(j,point.x,point.y,point.z)
    continue
   }
   const right=max(0,min(1,.5+5*x))
   const lift=(1-right)*feet[0].kz+right*feet[1].kz
   point.set(x*(1+.07*walk),y,z*(1+.125*walk)-lift*y*2.17).applyQuaternion(turn)
   hem.out.setXYZ(j,point.x,point.y,point.z)
  }
  hem.out.needsUpdate=true
  return feet
 }
}

function bone(mesh,a,b,length){
 const delta=b.clone().sub(a)
 mesh.scale.y=delta.length()/length
 mesh.quaternion.setFromUnitVectors(down,delta.normalize())
 mesh.position.copy(a)
}
function orientation(forward,thumb,s){
 const z=forward.normalize(),y=z.clone().cross(thumb).normalize().multiplyScalar(-s)
 const x=y.clone().cross(z)
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
function arm(root,s,width){
 const upper=root.getObjectByName('arm'+s),fore=root.getObjectByName('fore'+s)
 const palm=root.getObjectByName('hand'+s)
 const shoulder=V(s*shoulderSpan(width),frame.shoulder-frame.hip,.01)
 const brace=s>0
 const home=brace?V(.17,.106,.16):V(-.28,-.074,.106)
 const elbow=brace?V(.306,.186,-.061):V(-.272,.186,.013)
 const rest=brace?orientation(V(-.79,-.61,.054),V(-.56,.77,.29),s):orientation(V(.034,-.961,.274),V(.43,.27,.86),s)
 // Both targets live in the chest frame, so the turning torso cannot
 // reverse the hand interpolation or pull an elbow through its own axis.
 const lap=orientation(V(-s*.43,-.51,.72),V(-s,.7,.12),s)
 const pillow=brace?orientation(V(-.04,1,-.07),V(-.35,-.08,-.93),s):
  orientation(V(.41,.8,.43),V(.21,.38,-.9),s)
 const folded=brace?V(.132,.564,.172):V(.184,.311,.23)
 const glove=stream(palm.children[0])
 let closed=false
 return (inverse,walk,step,work,task,p,tool,sit,lie,latch,pull)=>{
  const wrist=home.clone(),q=palm.quaternion.copy(rest)
  const cooking=task==='cook',scrape=task==='hide',grip=!brace&&tool
  const use=brace&&cooking?0:work
  const grasp=cooking?.53:.34
  const reach=grip?smooth(min(1,use/grasp)):use
  const draw=grip?smooth(max(0,(use-grasp)/(1-grasp))):0
  if(walk){
   wrist.lerp(V(s*.277,-.076+.66*step**2,.062-.78*step),walk)
   q.slerp(orientation(V(.013*s,-1,.09-step),V(-s*.42,.18,.91),s),walk)
  }
  const fold=smooth(min(1,lie*(brace?1.18:1)))
  if(sit){
   // Lead with the lower forearm. Pass the hand in front of the chest
   // before resting it by the pillow. The other hand follows onto the wool.
   const target=V(s*.169,.14,.238).lerp(folded,fold)
   target.z+=(brace?.164:.092)*sin(PI*fold)
   wrist.lerp(target,sit)
   q.slerp(lap,sit)
   if(fold)q.slerp(pillow,fold)
  }
  const gripDoor=latch&&(pull?brace:!brace)
  if(gripDoor){
   wrist.lerp(pull?V(.24,.285,.137):V(-.088,.222,.506),latch)
   q.slerp(orientation(V(.11,-.15,1),V(.1,1,.07),s),latch)
  }
  if(use){
   let target,axis
   if(cooking){
    target=V(-.125+.065*cos(p),1.131+.015*sin(p),.634+.045*sin(p))
    const bowl=V(-.09,.74,.975).lerp(V(.075*cos(p),.736,1.02+.054*sin(p)),draw)
    target.lerp(V(-.214,1.165,.651),1-draw)
    target.y+=.031*sin(PI*draw)
    axis=bowl.sub(target)
   }else if(scrape&&!brace){
    const y=1.257+.224*cos(p)
    target=V(-.136+.085*sin(.34*p),y+.067,.474-.079*max(0,-sin(p)))
    axis=V(.018,-.067,.20)
   }else if(brace){
    target=V(scrape?.222:task==='dry'?.161:.123,1.417+.028*sin(p*.53),scrape?.668:.642)
   }else{
    target=V(task==='dry'?.009:-.053+.082*cos(p*.5),1.187+.183*cos(p),.646-.037*max(0,-sin(p)))
   }
   target.applyMatrix4(inverse)
   // First get a hand to the handle, then lift the whole utensil.
   // Driving both motions by work reverses them when the player speaks.
   if(grip){
    if(cooking){
     // The bowl stays in the pot while the handle pivots off the lip.
     tool.quaternion.setFromUnitVectors(up,axis.normalize())
     tool.quaternion.premultiply(tool.parent.quaternion.clone().invert())
    }else{
     // Pull the scraper vertically out of the pouch. Turn its blade
     // toward the hide only after its edge has cleared the belt.
     const turn=smooth(max(0,(draw-.26)/.74))
     target.lerp(V(-.143,.223,.126),1-draw)
     target.y+=.162*sin(PI*min(1,draw*1.5))
     axis.transformDirection(inverse)
     tool.quaternion.setFromUnitVectors(up,V(.018,-1,.003).lerp(axis,turn).normalize())
    }
    tool.position.copy(target)
    tool.visible=cooking||use>=grasp
    tool.scale.setScalar(1)
   }
   const forward=V(-s*.14,grip?-.26:.16,1).normalize()
   const rot=orientation(forward,V(0,1,.08),s)
   target.addScaledVector(forward,grip?-.079:-.139)
   wrist.lerp(target,reach)
   if(cooking)wrist.y+=.075*sin(PI*reach)
   q.slerp(rot,reach)
  }
  const strength=grip?smooth(min(1,max(0,(use-grasp+.095)/.12))):0
  if(strength||closed){
   const {source,out}=glove
   for(let j=0;j<source.count;j++){
    const x=source.getX(j),y=source.getY(j),z=source.getZ(j)
    const t=max(0,(z-.065)/.085)
    out.setXYZ(j,x,y-.047*strength*sin(t*2.5),z-.085*strength*t*t)
   }
   out.needsUpdate=true
   closed=!!strength
  }
  const mid=elbow.clone(),blend=min(1,walk+reach+sit+(gripDoor?latch:0))
  if(blend){
   const axis=wrist.clone().sub(shoulder),d=axis.length()
   axis.normalize()
   const pole=V((.78-.5*walk)*s,-1+.65*walk,-.76-.19*walk)
   if(fold)pole.lerp(brace?V(.12,-.55,1):V(-.23,-1,.36),fold)
   pole.addScaledVector(axis,-axis.dot(pole)).normalize()
   const a=(.322**2-.282**2+d*d)/(2*d)
   mid.lerp(shoulder.clone().addScaledVector(axis,a).addScaledVector(pole,sqrt(max(.0003,.322**2-a*a))),blend)
  }
  bone(upper,shoulder,mid,.326)
  bone(fore,mid,wrist,.286)
  palm.position.copy(wrist)
 }
}

export function animateHunter(root,width){
 const torso=root.getObjectByName('torso'),head=root.getObjectByName('head')
 const legs=walker(root,torso),arms=[arm(root,-1,width),arm(root,1,width)]
 const tools={cook:root.getObjectByName('Ladle'),hide:root.getObjectByName('Scraper')}
 const inverse=new T.Matrix4()
 return (t,dt,yaw=0,pitch=0,action={})=>{
  const {walk=0,stride=0,work=0,task='idle',phase=0,sit=0,lie=0,latch=0}=action
  const p=phase*(task==='cook'?2.36:task==='hide'?4.37:1.84)
  const breath=sin(t*1.8),shift=sin(.49*t),step=stride*PI*2/strideLength
  const lean=task==='cook'?.278:task==='hide'?.135-.066*cos(p):.102-.035*cos(p)
  torso.rotation.set(.038+.007*breath+work*lean,.043+.024*shift+.122*walk*cos(step)+work*.078*sin(p),-.018+.009*shift+.027*walk*sin(step))
  torso.scale.y=1+.004*breath
  head.rotation.set(.04-.018*breath-min(.26,max(-.35,pitch))+work*(task==='cook'?.34:.19-.107*cos(p)),min(.76,max(-.76,yaw))-.043+.046*sin(.76*t)-.1*walk*cos(step),.018+.012*shift,'YXZ')
  if(sit){
   torso.rotation.x+=sit*.12-1.626*lie+.008*lie*sin(1.52*t)
   const roll=rollIn(lie)
   torso.rotation.y=torso.rotation.y*(1-sit)+roll*(1.21+.012*sin(t*1.48))
   torso.rotation.x-=.065*roll
   torso.rotation.z*=1-sit
   head.rotation.x+=.106*sit-.067*lie
   head.rotation.y=head.rotation.y*(1-lie)+.41*lie-.27*roll
   head.rotation.x+=.165*roll
   head.rotation.z+=.086*roll
  }
  torso.rotation.x+=.174*latch
  const feet=legs(walk,stride,sit,lie)
  torso.updateMatrix()
  inverse.copy(torso.matrix).invert()
  for(const tool of [tools.cook,tools.hide]){
   tool.visible=false
   tool.scale.setScalar(0)
   tool.position.set(0,0,0)
  }
  for(let i=0;i<2;i++)arms[i](inverse,walk,feet[i].step||0,work,task,p,tools[task],sit,lie,latch,action.pull)
 }
}
