// Rendering only. Each shot starts on the simulation clock, even when a
// distant actor misses a pose update. Keep enough history for a burst.
export function noteNpcShot(m,t){
 const a=m.aimShots??={}
 const same=a.serial===m.serial&&a.rifle===m.rifle&&a.last<=t
 a.third=same?a.previous:undefined
 a.previous=same?a.last:undefined
 a.last=t;a.serial=m.serial;a.rifle=m.rifle
}
function ease(x){
 return x<=0?0:x>=1?1:x*x*(3-2*x)
}
// Short rise, rounded peak, longer decay. All three phases are evaluated
// analytically so the pose can be sampled in either direction.
function pulse(age,peak,end){
 return age<peak?ease(age/peak):ease((end-age)/(end-peak))
}
function impulse(out,age){
 if(!(age>=0&&age<.34))return
 const u=age/out.period
 const lift=pulse(u,.034,.16)-.088*pulse(u-.126,.062,.148)
 out.lift+=lift
 out.turn+=pulse(u,.047,.178)-.17*pulse(u-.138,.053,.13)
 out.push+=pulse(u,.026,.132)
 out.shoulder+=pulse(u-.009,.048,.213)-.065*pulse(u-.19,.058,.12)
 out.follow+=pulse(u-.028,.042,.192)
 out.load+=pulse(u-.036,.066,.265)-.106*pulse(u-.174,.063,.138)
}
export function npcAim(out,m,t,ready,rifle){
 if(!(ready>0)||m.playerBody||m.transit||m.rest||m.death||m.tapeHand||
    m.searchProgress||m.mounted)return null
 const reload=m.reloadProgress||0
 const weight=1-ease(Math.min(reload,1-reload)/.1)
 if(!weight)return null
 const pistol=rifle==='pm',talon=rifle==='val'
 // The pistol already eases out of high carry in the wrist solver.
 const raised=ease(ready/.8),hold=weight*raised
 const s=pistol?ready:ready+weight*(raised-ready)
 const brace=hold*(1-.4*m.duck)
 out.ready=s
 out.hold=hold
 out.arc=4*hold*(1-raised)
 out.lean=(pistol?.083:.118)*brace
 out.period=pistol?1.09:talon?.87:1
 out.lift=out.turn=out.push=out.shoulder=out.follow=out.load=0
 const a=m.aimShots
 if(a&&a.serial===m.serial&&a.rifle===m.rifle){
  if(t>=a.last&&t-a.last<.34){
   impulse(out,t-a.last)
   impulse(out,t-a.previous)
   impulse(out,t-a.third)
  }
 }else if(m.recoil>0&&!a)impulse(out,m.shotAge??(1-m.recoil)/7.4)
 const strength=hold*(1-.19*m.duck)
 out.lift*=strength*(pistol?.155:talon?.044:.069)
 out.turn*=strength*(pistol?.015:talon?.006:.009)
 out.push*=strength*(pistol?.035:talon?.012:.019)
 out.shoulder*=strength*(pistol?.012:talon?.016:.025)
 out.load*=strength*(pistol?.52:talon?.71:1)
 out.follow*=strength*(pistol?.004:talon?.008:.013)
 return out
}

// A step into guard is tied to readiness, not aim hold. The latter
// releases for the magazine exchange and would close the stance twice.
export function npcStance(out,m,t,ready,id,aim,motion){
 if(!(ready>.08)||m.playerBody||m.transit||m.rest||m.death||m.tapeHand||
    m.searchProgress||m.mounted||m.walk>=.53||m.duck>=.85)return null
 const pistol=id==='pm',phase=m.phase||0
 const breath=Math.sin(1.63*t+phase),sway=Math.sin(1.12*t+phase*1.87)
 const load=aim?aim.load:0
 const reach=motion?motion.reach:0,work=motion?motion.work:0
 out.mix=(1-ease((m.walk-.055)/.475))*(1-ease((m.duck-.028)/.822))
 out.lead=ease((ready-.12)/.615)
 out.rear=ease((ready-.739)/.246)
 out.set=ease((ready-.08)/.825)
 out.front=pistol?.167:.222
 out.back=pistol?.096:.126
 out.turn=pistol?-.104:-.158
 // Unweight the front foot before loading it. A spent magazine brings
 // the hips back, then the weight returns before the hand regrips.
 out.side=.026+.007*sway-.051*Math.sin(Math.PI*out.lead)-.005*load+.014*reach
 out.forward=(pistol?.03:.051)+.006*breath-.015*load-.021*work-.019*reach
 out.drop=(pistol?.052:.067)+.004*sway+.011*load+.012*reach+.008*work
 return out
}
