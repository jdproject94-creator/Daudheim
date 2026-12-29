// Single source of time for both retained exchanges. Playback rates change
// with skills and magazine fittings, while the contact frames stay fixed.
export const kbpDuration=2.34,kbpTactical=1.72,kbpBrassTime=.021
export const kbpEvents={release:.27,extract:.33,insert:1.045,seat:1.245,rack:1.797,releaseSlide:1.977,close:2.035}
export const kbpStroke=3.5
const clamp=x=>Math.min(1,Math.max(0,x))
export function ease(t,a,b){
 const x=clamp((t-a)/(b-a))
 return x*x*(3-2*x)
}
export const windowAt=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
export const kbpTravel=age=>kbpStroke*windowAt(age,0,kbpBrassTime,.026,.065)
export function kbpPose(phase,empty,out={}){
 const {extract,insert,seat,rack,releaseSlide,close}=kbpEvents
 const end=empty?kbpDuration:kbpTactical,t=clamp(phase)*end
 out.seconds=t
 out.lift=windowAt(t,0,.362,empty?2.027:1.30,end)
 // Withdraw past the lip before sweeping sideways. Change the exposed
 // round only at the bottom of the stow, out of the player's view.
 out.drop=12.3*windowAt(t,extract,.60,insert,seat)
 out.stow=windowAt(t,.585,.77,.814,1.018)
 out.fresh=t>=.79
 out.tap=windowAt(t,1.148,seat,1.267,1.344)
 out.back=empty?kbpStroke*windowAt(t,rack,1.953,releaseSlide,close):0
 out.hold=empty?windowAt(t,1.61,1.775,releaseSlide,2.12):0
 return out
}
function stages(empty){
 const length=empty?kbpDuration:kbpTactical
 const points=[['Ready',0],['Retain',.586],['Draw',1.028],['Insert',1.157],['Seat',kbpEvents.seat]]
 if(empty)points.push(['Overhand',kbpEvents.rack],['Pull',1.964],['Release',2.06])
 points.push(['Return',length-.01])
 return points.map(([label,t])=>[label,t/length])
}
export const kbpStages={Reload:stages(false),'Empty reload':stages(true)}
