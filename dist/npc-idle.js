// The actor's existing phase stays constant while the shared clock runs.
// Sample from time, so culling, pooling and scrubbing need no frame history.
const {sin,floor,abs}=Math
function ease(a,b,x){
 if(x<=a)return 0
 if(x>=b)return 1
 const u=(x-a)/(b-a)
 return u*u*(3-2*u)
}
function breath(t){
 const u=t-floor(t)
 return ease(.03,.39,u)-ease(.405,.945,u)
}
function support(t){
 const u=t-floor(t)
 // A longer rest over one foot, then a shorter hold on the other.
 return 1-1.86*ease(.21,.39,u)+1.86*ease(.67,.82,u)
}
export function standingIdle(out,m,t,seed=m.phase||0,amount=1){
 if(m.playerBody||m.transit||m.death||m.rest>=1||m.tapeHand||m.searchProgress||
    m.reloadProgress||m.run||m.hit||m.recoil||!amount)return null
 const mix=amount*(1-(m.rest||0))*(1-ease(0,.45,m.walk))*(1-ease(0,.22,m.duck))*(1-ease(.02,.82,m.ready||0))
 if(!mix)return null
 const pace=sin(seed*2.19)
 const cycle=t*(.234+.019*pace)+seed*.17+.038*sin(t*.62+seed)
 const drift=t*(.077-.009*pace)+.32*seed+.024*sin(t*.53+seed)
 const weight=support(drift),rise=breath(cycle)-.463
 out.mix=mix
 out.rise=rise
 out.follow=breath(cycle-.042)-.463
 out.balance=support(drift-.014)
 out.x=.047*weight+.003*sin(1.06*t+seed)
 out.drop=.022-.007*abs(weight)-.002*rise
 out.turn=.057*weight+.008*rise
 out.tilt=.049*weight
 // Short glances separated by longer holds, independent of the hips.
 const eye=t*.063+seed*.29
 const u=eye-floor(eye)
 out.look=.118*(ease(.14,.205,u)-ease(.32,.41,u))-.091*(ease(.62,.71,u)-ease(.79,.86,u))
 return out
}
