import {flanker,cautious} from './individuals.js'
import {localRoute} from './local-route.js'
// Bound the expensive part of a firefight to the shooter's local patch.
// Terrain collision owns the world-space AABBs. Reuse the forest's packed
// sectors, and keep references to the much smaller building and prop list.
import {dist} from './movement.js'
import {water} from './terrain.js'
import {safe,LIMIT} from './sector.js'
const {sin,cos,atan2,hypot,abs,min,max,floor,ceil}=Math
const grid=x=>floor(x/32),key=(i,j)=>i+2048*j
const gaps=[.8,1.25,2.1]
const sides=[1,-1]

export function tactics(land,phys,sees){
 const cover=new Map(),walls=land.walls||[]
 for(const w of walls){
  if(w.h+w.y<1.13||w.y>1.1)continue
  for(let i=grid(w.x-w.w*.5);i<=grid(w.x+w.w*.5);i++)
  for(let j=grid(w.z-w.d*.5);j<=grid(w.z+w.d*.5);j++){
   const k=key(i,j)
   if(!cover.has(k))cover.set(k,[])
   cover.get(k).push(w)
  }
 }
 function open(m,x,z){
  if(abs(x)>LIMIT-.6||abs(z)>LIMIT-.6||phys.blocked(x,z,.34)||water(x,z)>.4)return false
  return m.ally||!safe(x,z)
 }
 // Test a body-width path as well as line of fire. A visible firing
 // position on the other side of a low fence isn't necessarily reachable.
 function walkable(m,from,to){
  const n=ceil(dist(from,to)/.42),dx=to.x-from.x,dz=to.z-from.z
  for(let i=n;i>0;i--)if(!open(m,from.x+dx*i/n,from.z+dz*i/n))return false
  return true
 }
 function find(m,q,p,unit,flank,side){
  const d=max(.01,dist(m,q)),fx=(q.x-m.x)/d,fz=(q.z-m.z)/d
  let best=null,score=-Infinity,budget=14
  // Scratch candidates stay local to this search. Retain only the winning
  // peek coordinates on the actor, never the mutable scratch objects.
  const nest={x:0,z:0,duck:1},peek={x:0,z:0,duck:0}
  function check(x,z,w,h){
   if(budget<=0)return
   // Project a crouched refuge onto the far face of the obstruction.
   // Long walls contribute an anchor near each accessible corner.
   const ax=x-q.x,az=z-q.z,n=max(.01,hypot(ax,az))
   const back=min((w+.5)/max(.001,abs(ax)),(h+.5)/max(.001,abs(az)))
   nest.x=x+ax*back;nest.z=z+az*back
   const dx=nest.x-m.x,dz=nest.z-m.z,r=hypot(dx,dz)
   const advance=dx*fx+dz*fz,lateral=(dx*fz-dz*fx)*side
   if(r>(flank?10:7)||advance>d-5||advance<-4.6||flank&&lateral<2.6)return
   const value=(flank?lateral*1.34-r*.52:4.5-r*.88+abs(lateral)*.25)+advance*(d>17?.4:-.12)
   if(value<=score||m.road&&dist(nest,m.station)>12)return
   if(unit.some(a=>a!==m&&a.active&&a.hp>0&&a.team===m.team&&dist(nest,a.battle?.plan||a)<1.65))return
   budget--
   if(!walkable(m,m,nest)||sees(nest,q,p))return
   for(const gap of gaps)for(const sign of sides){
    const step=gap*side*sign/n
    peek.x=nest.x-az*step;peek.z=nest.z+ax*step
    if(!walkable(m,nest,peek)||!sees(peek,q,p))continue
    best={x:nest.x,z:nest.z,peek:{...peek},flank,stage:'move'}
    score=value
    return
   }
  }
  for(let i=grid(m.x-11);i<=grid(m.x+11)&&budget;i++)
  for(let j=grid(m.z-11);j<=grid(m.z+11)&&budget;j++){
   const k=key(i,j),props=cover.get(k),trees=walls.trees?.get(k)
   if(props)for(const w of props){
    const a=w.w*.5,b=w.d*.5
    if(abs(w.x-m.x)>a+10||abs(w.z-m.z)>b+10)continue
    if(a>1.25)for(const sign of sides)check(w.x+sign*(a-.48),w.z,.45,b)
    else if(b>1.25)for(const sign of sides)check(w.x,w.z+sign*(b-.48),a,.45)
    else check(w.x,w.z,a,b)
   }
   if(trees)for(let u=0;u<trees.length&&budget;u+=6){
    if(abs(trees[u]-m.x)>10||abs(trees[u+1]-m.z)>10)continue
    const radius=.27*trees[u+3]
    check(trees[u],trees[u+1],radius,radius)
   }
  }
  if(best||!flank)return best
  // No hard cover on that wing. Seek a new angle, and hold that angle
  // long enough to fire a burst instead of orbiting the target.
  for(const step of [8,5.5,3.8]){
   const advance=min(4,d-8,step*.49)
   const wing={x:m.x+fx*advance+fz*step*side,z:m.z+fz*advance-fx*step*side,duck:0}
   if(m.road&&dist(wing,m.station)>12)continue
   if(walkable(m,m,wing)&&sees(wing,q,p))return {...wing,flank:true,stage:'move'}
  }
 }
 // Called at each actor's staggered decision tick. No wall hacks: while
 // behind cover all steering uses the last observed point, not live aim.
 function engage(m,q,p,t,unit){
  m.holdFire=false
  let b=m.battle
  if(b&&((q&&b.q!==q)||b.serial!==b.q.serial||b.q.hp<=0||b.q!==p&&!b.q.active||b.q===p&&safe(p.x,p.z)||t-b.seen>3.8)){
   m.battle=b=null
  }
  if(!q&&!b)return null
  if(!b){
   // Keep a rifle on the contact during a crossing. The point man
   // gets his first burst off before displacing unless he takes a hit.
   const wing=flanker(m,unit,p.elapsed)
   const support=!wing&&unit.some(o=>o!==m&&o.active&&o.hp>0&&o.team===m.team&&dist(m,o)<14)
   const anchor=t+(support?min(1.5,m.cool+.44):0)
   b=m.battle={q,serial:q.serial,seen:t,next:anchor,anchor,side:m.dir,plan:null,wing}
  }
  if(q){
   b.x=q.x;b.z=q.z;b.seen=t
   if(m.hit>.44){
    b.next=t;b.anchor=t
    if(b.plan?.peek&&b.plan.stage==='fire')b.plan.stage='move'
   }
   if(b.plan&&(hypot(b.tx-q.x,b.tz-q.z)>4.9||!b.plan.retreat&&dist(m,q)<5)){
    b.plan=null;b.next=t+.15
   }
  }
  // A shaken fighter breaks a flank and seeks cover. If exposed,
  // fall back a few metres along a clear path, then reassess.
  const retreat=q&&cautious(m,p.elapsed)
  if(retreat&&b.plan?.flank){b.plan=null;b.next=t}
  if(b.plan&&(t>b.until||m.stuck>.45)){b.plan=null;b.next=t+.45}
  if(!b.plan&&q&&!m.burst&&t>=b.next&&dist(m,q)>6.5){
   // Re-evaluate after wounds or a casualty, at the next cover decision.
   b.wing=flanker(m,unit,p.elapsed)
   const moving=b.wing&&!retreat&&!m.burst&&m.hit<.25
   b.plan=find(m,q,p,unit,moving,b.side)
   if(!b.plan&&moving){
    b.side=-b.side
    b.plan=find(m,q,p,unit,false,b.side)
   }
   b.next=t+1.7
   if(b.plan){
    b.plan.depart=t
    b.tx=q.x;b.tz=q.z
    b.until=t+6.5+dist(m,b.plan)*.33
   }
  }
  if(retreat&&!b.plan&&t>=(b.fallback||0)&&dist(m,q)<17){
   b.fallback=t+3.8
   const r=max(.1,dist(m,q)),x=m.x+4*(m.x-q.x)/r,z=m.z+4*(m.z-q.z)/r
   const point={x,z}
   if(dist(point,m.station||m.home)<(m.road?12:36)&&walkable(m,m,point)){
    b.plan={x,z,stage:'move',retreat:true}
    b.until=t+2.5;b.tx=q.x;b.tz=q.z
   }
  }
  const a=b.plan
  if(!a)return q&&t<b.anchor&&dist(m,q)>7?m:null
  // An open flank has no wall to clear. Break the run for a clean
  // shot instead of losing the whole firing window to the next waypoint.
  if(a.stage==='move'&&a.flank&&!a.peek&&q&&m.cool<=.12&&t-a.depart>.5&&m.cover<=.24){
   a.stage='fire'
  }
  if(a.stage==='move'&&dist(m,a)<.31){
   if(a.peek){
    a.stage='hide';a.out=t+max(.38,min(1.22,m.cool-.25))
   }else a.stage='fire'
  }
  if(a.stage==='hide'){
   m.cover=max(m.cover,.26)
   if(t>=a.out){a.stage='peek';m.cover=0}
  }
  if(a.stage==='peek'&&dist(m,a.peek)<.23)a.stage='fire'
  if(a.stage==='fire'){
   if(!q&&t-b.seen>1.7){b.plan=null;b.next=t+.31;return null}
   if(m.cover>.24&&!m.burst){
    if(a.peek)a.stage='move'
    else{b.plan=null;b.next=t+3.2;b.side=-b.side;return null}
   }
  }
  m.holdFire=a.stage!=='fire'
  return a.stage==='move'?a:a.stage==='peek'?a.peek:m
 }
 return {engage,open,steer:localRoute(open)}
}
