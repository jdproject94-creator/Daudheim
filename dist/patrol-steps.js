import * as T from './lib/three.module.min.js'
import {postureDrop,kneeWeight} from './posture.js'
import {seatOffset} from './log-seat.js'
import {hinge} from './limb-ik.js'
import {stairClearance as clearance} from './stair-profile.js'

const {sin,cos,sqrt,max,min,PI,floor,atan2,abs}=Math
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion()
const up=V().set(0,1,0),down=V().set(0,-1,0),across=V().set(1,0,0)
const cycle=2*PI
const wrap=a=>atan2(sin(a),cos(a))

// Empty markers do not add draws or change the joint indices packed by
// captureFall. Their coordinates and the boot vertices use the same pivot.
export function bootMarker(knee,s,shin=.367){
 const ankle=new T.Group()
 ankle.name='ankle'+s
 ankle.position.y=-shin
 const p=knee.children.find(o=>o.isMesh).geometry.attributes.position
 let tread=0
 for(let i=0;i<p.count;i++)tread=Math.min(tread,p.getY(i))
 ankle.userData.sole=-shin-tread
 knee.add(ankle)
 return ankle
}

function foot(leg,shin){
 const {ankle,knee}=leg
 const tread=leg.tread??[]
 if(!leg.tread){
  const boot=ankle.children.find(o=>o.isMesh&&o.geometry.attributes.position.count)
  const mesh=boot??knee.children.find(o=>o.isMesh),p=mesh.geometry.attributes.position
  const point=V()
  mesh.updateMatrix()
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrix)
   if(!boot)point.y+=shin
   if(point.y<-.018)tread.push(point.y,point.z)
  }
 }
 let heel=0,toe=0,low=0
 for(let i=0;i<tread.length;i+=2){
  low=min(low,tread[i]);heel=min(heel,tread[i+1]);toe=max(toe,tread[i+1])
 }
 ankle.userData.sole??=-low
 return {...leg,tread,mid:(toe+heel)*.5,length:toe-heel,at:V(),origin:V(),orientation:Q(),normal:V(),held:false,
  lastX:NaN,lastZ:NaN,dx:0,dz:0,turn:0,travelX:0,travelZ:0}
}

function level(f,i,sample,lateral){
 if(i>=0&&i<f.count)return f.top(i)
 if(i>=f.count&&f.deck!=null)return f.deck
 const dz=f.centerAt(i)-f.edge
 return sample(f.x+f.c*lateral+f.s*dz,f.edge+f.c*dz-f.s*lateral)
}

// On a stop, finish the swing onto the nearer tread as walk decays.
// Leave that foot down until the actor actually travels again. The
// workshop skips the history so a scrubbed frame is always reproducible.
function swingPhase(foot,m,{flight,index,phase}){
 let amount=1
 foot.landing=0
 if(m.seek)amount=m.walk?1:0
 else{
  if(foot.flight!==flight||foot.index!==index){
   foot.flight=flight;foot.index=index;foot.paused=false
  }
  if(!m.walk||m.travelX===0&&m.travelZ===0){
   foot.paused=true;foot.pauseAt=phase
   amount=foot.resume=smooth(0,.8,m.walk)
  }else if(foot.paused){
   const mix=smooth(0,.34,abs(phase-foot.pauseAt))
   if(mix===1)foot.paused=false
   amount=foot.resume+(1-foot.resume)*mix
  }
 }
 if(amount===1)return phase
 const anchor=m.seek?phase:foot.pauseAt
 if(anchor<.18)return phase*amount
 if(anchor>.82)return 1+(phase-1)*amount
 // Near the midpoint, settle alongside the supporting foot, avoiding a
 // long split stance. On restart pick the sole up before translating it.
 foot.landing=1-smooth(0,.34,amount)
 return .5+(phase-.5)*smooth(.27,1,amount)
}

// One contact per course. The opposite foot crosses two risers while
// this one stays fixed. Parameterising by uphill distance also plays the
// same contacts backwards on descent, during reversals and when scrubbing.
function course(foot,stairs,m,x,z,toe,width,stagger,air,blend,climb){
 const {flight:f,index,phase}=stairs
 const tx=m.travelX||0,tz=m.travelZ||0
 const dx=tx*f.c-tz*f.s,dz=tz*f.c+tx*f.s
 const across=abs(dx)>.8&&abs(dz)<.3
 const swing=!across&&((index&1)!==(foot.s>0?1:0))
 const t=swing?swingPhase(foot,m,stairs):0
 // Open the knee outside the supporting shin, narrowing again before
 // touchdown. Keep the rubber level and still on the nosing.
 const passing=swing?climb*(1-foot.landing)*sin(PI*t)**2:0
 foot.pass=passing
 width+=foot.s*.032*passing
 // On short wooden treads there is very little free space beyond the
 // toe, so clear the height of the riser before making the traverse.
 const hold=.21-.1*smooth(.015,.09,f.run-foot.length)
 // Ease out of contact before the knee passes. On long treads the
 // boot can travel farther during pickup without catching the riser.
 const early=climb*.044*smooth(.046,.13,f.run-foot.length)
 const move=swing?2*smooth(hold-early,1-hold+early,t)-1:0
 // Keep the whole sole on a tread in either direction. The ankle pivot
 // sits behind the middle of the rubber, particularly on long boots.
 const along=(move+.5-phase)*f.run*f.dir
 const toeOffset=cos(toe-f.yaw)*foot.mid
 const slope=abs(dz)>.3?T.MathUtils.clamp(dx/dz,-1,1):0
 const yaw=(m.facing||0)-f.yaw
 const side=across?(x-m.x)*f.c-(z-m.z)*f.s:cos(yaw)*width+sin(yaw)*stagger+slope*along
 foot.stairX=m.x+side*f.c+(along-toeOffset)*f.s
 foot.stairZ=m.z-side*f.s+(along-toeOffset)*f.c
 const lateral=(m.x-f.x)*f.c-(m.z-f.edge)*f.s+side
 const h=level(f,index,m.footGround,lateral)
 if(!swing){
  foot.stairY=h+(across?clearance*air*m.walk:0)
  return
 }
 // Lift before translating the toe. Reach the upper surface before
 // crossing its nosing, then lower onto it with zero vertical velocity.
 const low=level(f,index-1,m.footGround,lateral)
 const high=level(f,index+1,m.footGround,lateral)
 // Give the loaded foot a moment to settle before unloading the other.
 // This curve reverses on the descent. Preserve the 11 cm passing peak.
 const release=.044*climb
 foot.stairY=low+(h-low)*smooth(release,.225,t)+(high-h)*smooth(.195+.061*climb,.5,t)+
  clearance*sin(PI*t)**2*smooth(.5,1,blend)
 foot.stairY+=(h-foot.stairY)*foot.landing
}

// A fully folded crouch pins a shin against the next riser. Let the
// pelvis rise through the flight, easing back into cover on flat landings.
function stepLoad({flight:f,index:i,phase:t}){
 const top=j=>j<0?(f.base??0):j>=f.count?(f.deck??f.top(f.count-1)):f.top(j)
 const rise=j=>abs(top(j)-top(j-1))
 return smooth(.012,.18,max(rise(i),rise(i+1),rise(i-1)*(1-t),rise(i+2)*t))
}

// Only upright forward locomotion uses the rolling walk. The player's
// shadow, stairs, scripted actions, low and lateral tracks stay independent.
export function walkWeight(m){
 if(m.playerBody||!m.walk||m.rest||m.searchProgress||m.tapeHand)return 0
 let w=smooth(.14,.64,m.walk)*(1-smooth(0,.54,m.duck||0))*(1-(m.run||0))
 if(w&&m.footGround&&(m.travelX||m.travelZ)){
  const yaw=m.facing||0
  w*=smooth(.36,.86,sin(yaw)*m.travelX+cos(yaw)*m.travelZ)
 }
 return w
}

// At a slow creep the movement blend can be below half strength. Free
// the trailing knee before the actor starts stepping, even at that pace.
export function lowMotion(m){
 if(m.playerBody||!m.duck||m.rest||m.searchProgress||m.tapeHand||m.transit)return 0
 return m.duck*(1-(m.run||0))
}
export function lowStride(side,w){
 // Avoid multiplying two short stride corrections while strafing.
 return 1.36+.15*side+.19*(1-smooth(.37,.85,w))
}

// On the level, both boots share the load from heel strike to rear
// toe-off. During swing the cubic returns the boot
// to the front, matching its backward relative velocity at either end.
// In the workshop the same function is sampled without history or terrain.
export function patrolSteps(hips,legs,stance=.124,{
 thigh=.42,shin=.367,height:standing=.871,minTrack=.084,kneelZ=.3968,kneelDrop=.45
}={}){
 const reach=thigh+shin-.003,feet=legs.map(leg=>foot(leg,shin))
 const rootInverse=Q(),lower=Q(),q=Q(),target=V(),joint=V(),pole=V(),offset=V()
 let previous=-Infinity,identity,progress=0,lateral=0,bearing=1
 function reset(){
  previous=-Infinity;lateral=0;bearing=1
  for(const f of feet){
   f.held=false;f.flight=null;f.dx=f.dz=f.turn=0;f.lastX=NaN
   f.travelX=f.travelZ=0
   f.ankle.quaternion.identity()
  }
 }
 function update(m,upright=false,idle=null,guard=null){
  const sample=m.footGround,world=typeof sample==='function'
  const yaw=world?m.facing||0:0,bx=world?m.x:0,bz=world?m.z:0
  const base=world?(m.root?.position.y??sample(bx,bz)):0,sy=sin(yaw),cy=cos(yaw)
  const stairs=world&&m.footStairs?.(bx,bz,base)
  const blend=stairs?1-smooth(.44,1.2,stairs.distance):0
  // A stride and a pair of steps have different lengths. Drive the
  // pelvis, shoulders and head from the same physical contacts as the feet.
  const climb=gait.climb=upright&&blend&&!m.playerBody?blend*smooth(.03,.68,m.walk):0
  gait.lean=gait.look=gait.swing=gait.bank=0
  const walk=upright?walkWeight(m)*(1-blend):0
  const w=m.walk,c=m.duck
  const low=upright?lowMotion(m)*(1-blend):0
  const creep=low*smooth(.02,.35,w)
  const deck=stairs&&stairs.index>=stairs.flight.count?stairs.flight.deck:null
  const stride=m.stride/cycle
  const moving=world&&!!(m.travelX||m.travelZ)
  const actor=m.record??m.id
  if(!world||m.seek||previous>stride||stride-previous>.26||identity!==actor)reset()
  // Shorten lateral steps, and stagger the boots fore/aft so a strafing
  // actor does not walk through the other leg while tracking a target.
  if(moving){
   lateral=cy*m.travelX-sy*m.travelZ
   const along=sy*m.travelX+cy*m.travelZ
   if(abs(along)>.18)bearing=Math.sign(along)
  }else if(!world||w<.01)lateral=0
  const run=(m.run||0)*(1-blend)*w
  const sideWeight=abs(lateral)*(1-run)
  // Keep phase proportional to travelled metres, including shortened low
  // steps. A deterministic preview supplies its phase in complete cycles.
  let rate=(1+.72*sideWeight)*(1+.398*c)
  if(low)rate+=low*(lowStride(sideWeight,w)-rate)
  progress=previous===-Infinity?stride:progress+(stride-previous)*rate
  previous=stride;identity=actor
  const beat=progress*cycle
  const strideWeight=smooth(0,.9,w)
  const length=run?1.3+(m.runLength-1.3)*run:1.3
  const depth=kneeWeight(c,w)*(1-blend)
  const kneel=low?depth*(1-smooth(.02,.35,w)*(1-blend)):depth
  const plant=smooth(.035,.40,kneel),trail=smooth(.4,.84,kneel)
  const transfer=sin(PI*plant),load=sin(PI*trail)
  hips.position.x*=1-kneel
  hips.position.x+=-(.024+.009*c-.009*run)*w*cos(beat)-.03*transfer+.037*load+.012*kneel
  hips.position.z=-.067*kneel-.054*(c-kneel)
  hips.rotation.y=-(.094+.046*run)*w*sin(beat)-.084*kneel
  hips.rotation.z=-.023*w*cos(beat)+.018*transfer-.02*load
  if(walk){
   // Let the belt ease over the supporting boot while the unsupported
   // side drops a little. Pelvis turn leads the shoulders.
   const load=cos(beat-.14)
   hips.position.x+=walk*(.024*w*cos(beat)-.033*load)
   hips.rotation.y+=walk*(.094*w*sin(beat)-.134*sin(beat+.13))
   hips.rotation.z+=walk*(.023*w*cos(beat)-.047*cos(beat-.24))
  }
  if(low){
   // Move over the supporting leg before stepping out, then bring
   // the chest over the front boot as the back knee settles.
   hips.position.x+=low*(-.034*transfer+.031*load)+creep*(.033*w*cos(beat)-.043*cos(beat-.21))
   hips.position.z-=.048*transfer*low+.033*creep
   hips.rotation.y-=.105*low*load+creep*(.118*sin(beat+.11)-.094*w*sin(beat))
   hips.rotation.z+=low*(.026*transfer-.025*load)+creep*(.023*w*cos(beat)-.034*cos(beat-.18))
  }
  // Shift the belt before solving the legs. Both ankle targets stay
  // fixed in world space while the unloaded knee softens.
  const relax=idle?idle.mix*(1-blend):0
  if(relax){
   hips.position.x+=relax*(idle.x-hips.position.x)
   hips.position.z-=.019*relax
   hips.rotation.y+=idle.turn*relax
   hips.rotation.z+=idle.tilt*relax
  }
  // The weight-bearing leg straightens as the other knee passes it.
  // A crouched walk holds the pelvis low and shortens the vertical arc.
  let height=standing-w*(.022-.011*c)*(1-cos(2*beat))-.014*w-postureDrop(c,w)
  height+=.15*kneeWeight(c,w)*blend+(.45-kneelDrop)*depth
  // Catch the weight after contact and extend through toe-off. The
  // pelvis tops out during the short flight just before the next strike.
  if(run)height+=run*(standing-.074-.042*cos(2*beat-1.56*PI)-height)
  // Lowest just after impact, highest over the straight support leg.
  if(walk)height+=walk*(standing-.041+.024*cos(2*beat-.65)-height)
  // Absorb the step through bent knees, keeping the sight line quiet.
  height+=creep*(.011*w*(1-cos(2*beat))+.008*cos(2*beat-.68)-.015)+low*(.026*load-.012*transfer)
  if(relax)height-=relax*idle.drop
  const seated=upright&&!blend?m.rest||0:0
  const lead=(m.index||0)%2?-1:1
  if(seated){
   // Flex first, then settle backwards. The near leg carries the
   // load while the other heel lifts for a short step towards the fire.
   const settle=smooth(.02,.96,seated)
   height+=(.476-height)*settle
   hips.position.z+=(-seatOffset+.017)*settle+.048*sin(PI*seated)
   hips.position.x-=lead*(.016*settle+.044*sin(PI*seated))
  }
  if(blend&&c)height+=.258*c*stepLoad(stairs)*blend
  if(climb){
   const {flight:f,index,phase}=stairs
   const facing=f.dir*cos(yaw-f.yaw)
   const slope=stepLoad(stairs),grade=facing*slope
   const angle=PI*(index%2+phase)
   // Negative X supports even courses. Transfer the pelvis over the
   // planted boot and let that side rise while the free knee comes through.
   const load=-sin(angle),split=cos(angle)*facing
   const compression=cos(phase*cycle),push=sin(phase*cycle)*facing
   const uphill=max(0,grade),downhill=max(0,-grade)
   const strength=climb*(1-.48*c)
   hips.position.x+=strength*(.046*load+.006*split-hips.position.x)
   hips.position.z+=strength*(-.019*uphill-.037*downhill+.012*push)
   hips.rotation.z+=strength*(.053*load-.011*split-hips.rotation.z)
   hips.rotation.y+=strength*(.122*split+.014*load-hips.rotation.y)
   // Flex on contact, extend through support. Descending needs a
   // deeper catch and a slower transfer off the upper tread.
   height+=strength*(standing-.033-.012*downhill-.024*compression-.011*push-height)
   gait.lean=strength*(.135*uphill+.024*downhill+.017*push+.011*compression)
   gait.look=strength*(.061*uphill+.235*downhill)
   gait.swing=strength*(split+.24*load)
   gait.bank=strength*load
  }
  // Keep the two foot placements independent of the firing and magazine
  // clocks. Hips move over the contact patch while the boots stay put.
  const guardMix=guard?guard.mix*(1-blend):0
  const brace=gait.brace=guardMix?guard.set*guardMix:0
  if(brace){
   hips.position.x+=brace*guard.side
   hips.position.z+=brace*guard.forward
   hips.rotation.y+=brace*guard.turn
   height-=brace*guard.drop
  }
  for(const f of feet){
   const {s,normal,at,orientation,ankle}=f
   const phase=progress+(s>0?.75:.25),u=phase-floor(phase)
   // Keep the same strike phases for footstep audio. A run releases
   // the toe before the other boot lands. The cubic preserves ground
   // velocity at both ends, including when blending back to walking.
   const support=.5-.111*run+.067*walk+.102*creep,swing=max(0,(u-support)/(1-support))
   const air=sin(PI*swing)**2
   // A walking foot must travel the same distance as the body during
   // support, even at a slow patrol pace. Fade to neutral on a stop.
   const amplitude=w+(1-w)*(walk+creep)
   let forward=length*amplitude*(.25-.106*run-.019*walk+.036*creep-u+smooth(0,1,swing))/rate
   // Keep the recovering leg flexed as the boot comes through. Leave
   // the support trajectory and strike velocity untouched.
   if(run)forward-=run*(.033+.064*(length-1.78))*smooth(.74,.928,u)*(1-smooth(.928,1,u))
   // The feet track under the pelvis in motion. Only a sidestep
   // needs a wide base. The lead boot plants before the trailing knee drops.
   const track=max(minTrack,.084+.024*c)
   let width=s*(stance+(track-stance)*(strideWeight+(1-strideWeight)*(walk+creep))+sideWeight*(.094*w+creep*(.107-.094*w))+
    (s>0?(.024+.032*low)*plant:-.042*trail))
   let stagger=-s*.144*lateral*(w+creep*(1-w))*bearing+(s>0?(.368+.038*low)*plant:-kneelZ*trail)
   const placed=guardMix?(s>0?guard.lead:guard.rear):0
   if(guardMix){
    width+=guardMix*placed*(s>0?.019:-.031)
    stagger+=guardMix*placed*(s>0?guard.front:-guard.back)
   }
   const reachFoot=seated&&s===lead?smooth(.035,.63,seated):0
   if(seated){
    stagger+=(.163-stagger)*reachFoot
    width+=(s*.221-width)*reachFoot
    forward*=1-seated
   }
   const walking=moving||!world
   if(walking){f.travelX=world?m.travelX:0;f.travelZ=world?m.travelZ:1}
   const dx=walking||w>.005?f.travelX:sy,dz=walking||w>.005?f.travelZ:cy
   let x=bx+cy*width+sy*stagger+dx*forward,z=bz-sy*width+cy*stagger+dz*forward
   const turnout=.056+(stance-.124)*5.7
   let toe=yaw+s*(turnout+(.042-turnout)*strideWeight+(.092-turnout)*(s>0?plant:trail))
   toe+=s*(.064*seated+.106*reachFoot)
   if(guardMix)toe+=guardMix*placed*(s>0?-.211:-.194)
   if(world&&blend<1){
    if(!m.seek&&!swing&&moving&&kneel<.04&&!blend){
     if(!f.held||abs(wrap(toe-f.yaw))>.63||(x-f.x)**2+(z-f.z)**2>.28**2){
      f.x=x;f.z=z;f.yaw=toe;f.held=true
     }
     f.dx=f.x-x;f.dz=f.z-z;f.turn=wrap(f.yaw-toe)
     x=f.x;z=f.z;toe=f.yaw
    }else{
     f.held=false
     const release=(moving?1-smooth(0,.8,swing):w*w)*(1-smooth(.04,.22,kneel))
     x+=release*f.dx;z+=release*f.dz;toe+=release*f.turn
     if(!moving&&w<.01)f.dx=f.dz=f.turn=0
    }
    // Reuse a planted foot's world-space height and gradient. A swinging
    // foot makes three independent height queries, never a scene raycast.
    if(deck!=null){
     f.y=deck;f.nx=f.nz=0;f.lastX=NaN
    }else if(x!==f.lastX||z!==f.lastZ||sample!==f.sampler){
     f.y=sample(x,z)
     f.nx=T.MathUtils.clamp((f.y-sample(x+.12,z))/.12,-.78,.78)
     f.nz=T.MathUtils.clamp((f.y-sample(x,z+.12))/.12,-.78,.78)
     f.lastX=x;f.lastZ=z;f.sampler=sample
    }
    normal.set(cy*f.nx-sy*f.nz,1,sy*f.nx+cy*f.nz).normalize()
   }else{
    f.y=base;normal.copy(up)
    f.held=false;f.lastX=NaN
   }
   let arc=(.085-.03*c)*air
   if(run)arc+=run*(.17*sin(PI*swing**.81)**2-arc)
   // Lift early behind the body, pass low and land heel first.
   arc*=w
   if(walk)arc+=walk*(air*(.059+.028*cos(PI*swing))-arc)
   if(creep)arc+=creep*(air*(.052+.017*cos(PI*swing))-arc)
   let lift=T.MathUtils.clamp(f.y-base,-.33,.33)+arc*(1-smooth(0,.5,blend))+(s>0?.056*transfer:.043*load)
   if(reachFoot)lift+=.056*sin(PI*reachFoot)**2
   if(guardMix)lift+=guardMix*(s>0?.046:.031)*sin(PI*placed)**2
   f.pass=0
   if(blend){
    course(f,stairs,m,x,z,toe,width,stagger,air,blend,climb)
    toe+=s*.106*f.pass
    x+=(f.stairX-x)*blend;z+=(f.stairZ-z)*blend
    lift+=(f.stairY-base-lift)*blend
    normal.lerp(up,blend).normalize()
   }
   orientation.setFromUnitVectors(up,normal).multiply(q.setFromAxisAngle(up,toe-yaw))
   // Project the actual tread onto the support plane. Shift the ankle
   // around the toe during push-off, then roll down onto the heel.
   const step=bearing<0?(u<.5?.5-u:1.5-u):u
   let roll=(1-blend)*(w*((.51-.19*c)*smooth(.371,.538,step)*(1-smooth(.538,.795,step))-
    (.188-.125*c)*(1-smooth(0,.114,step)+smooth(.84,1,step)))+
    (s<0?1.32*smooth(.38,.93,kneel):-.075*transfer))
   if(run){
    const push=1.05*smooth(.18,.474,u)*(1-smooth(.535,.813,u))
    const catchHeel=.15*(1-smooth(0,.091,u)+smooth(.803,.98,u))
    roll+=run*(push-catchHeel-roll)
   }
   if(walk){
    const push=.84*smooth(.355,.60,u)*(1-smooth(.616,.801,u))
    const heel=.228*(1-smooth(0,.094,u)+smooth(.802,.975,u))
    roll+=walk*(push-heel-roll)
   }
   if(creep){
    const push=.51*smooth(.404,.63,u)*(1-smooth(.65,.86,u))
    const catchHeel=.108*(1-smooth(0,.103,u)+smooth(.837,.98,u))
    const reverse=.34*(1-smooth(0,.17,u)+smooth(.78,.97,u))-.1*smooth(.49,.62,u)*(1-smooth(.62,.8,u))
    roll+=creep*((1-sideWeight)*(bearing<0?reverse:push-catchHeel)-roll)
   }
   const sn=sin(roll),cs=cos(roll)
   let sole=ankle.userData.sole
   if(roll){
    sole=0
    for(let i=0;i<f.tread.length;i+=2)sole=max(sole,-cs*f.tread[i]+sn*f.tread[i+1])
   }
   const pivot=roll>0?.17:-.073
   offset.set(0,sole,(1-cs)*pivot+sn*ankle.userData.sole).applyQuaternion(orientation)
   at.set(cy*(x-bx)-sy*(z-bz),lift,
    sy*(x-bx)+cy*(z-bz)).add(offset)
   orientation.multiply(q.setFromAxisAngle(across,roll))
   f.origin.copy(f.hip.position).applyQuaternion(hips.quaternion)
   const side=at.x-hips.position.x-f.origin.x,front=at.z-hips.position.z-f.origin.z
   height=min(height,at.y-f.origin.y+sqrt(max(0,reach*reach-side*side-front*front)))
  }
  hips.position.y=height
  rootInverse.copy(hips.quaternion).invert()
  for(const {s,hip,knee,ankle,at,orientation,pass} of feet){
   target.copy(at).sub(hips.position).applyQuaternion(rootInverse)
   pole.set(s*(.07+.236*pass+brace*(s<0?.34:.097)+.094*c+.093*creep+.092*low*(s>0?plant:0)+(s>0?.18:-.148)*kneel),0,1)
   // Steer each knee out over its own boot. A forward-only pole
   // folds both knees inwards when the thigh becomes horizontal.
   if(seated)pole.x+=s*seated*(s===lead?.44:.344)
   hinge(hip.position,target,pole,thigh,shin,joint)
   hip.quaternion.setFromUnitVectors(down,pole.subVectors(joint,hip.position).normalize())
   lower.setFromUnitVectors(down,pole.subVectors(target,joint).normalize())
   knee.quaternion.copy(hip.quaternion).invert().multiply(lower)
   ankle.quaternion.copy(lower).invert().multiply(rootInverse).multiply(orientation)
  }
  gait.low=low;gait.beat=beat
  return walk
 }
 const gait={update,reset,low:0,beat:0,brace:0,climb:0,lean:0,look:0,swing:0,bank:0}
 return gait
}
