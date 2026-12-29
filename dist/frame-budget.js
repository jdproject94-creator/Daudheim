// Match real time down to 10 Hz. A stall can never queue more than four
// collision/ballistic steps, and input is still sampled just once per frame.
export const simulationDelta=dt=>Number.isFinite(dt)?Math.max(0,Math.min(.100,dt)):0
export const stepCount=dt=>Math.max(1,Math.ceil(dt/.026))

// Sample actual presentation time, independently of the capped simulation.
// Change real pixel area only after sustained pressure, with time to settle
// between target reallocations. Short spikes shouldn't change image quality.
export function frameBudget(soft){
 const ceiling=soft?300000:2400000,floor=205000
 let cap=ceiling,pressure=0,stable=0,cooldown=.6
 return {
  get pixels(){return cap},
  reset(){pressure=stable=0;cooldown=.6},
  sample(dt,pixels){
   if(dt<=0)return false
   dt=Math.min(dt,.1)
   if(cooldown>0){cooldown-=dt;return false}
   pressure=Math.max(0,pressure+(dt>.033?dt:dt<.027?-dt*2:0))
   stable=dt<.020?stable+dt:Math.max(0,stable-dt*5)
   let next=cap
   if(pressure>=1.1&&pixels>floor*1.02&&cap>floor){
    next=Math.max(floor,Math.floor(Math.min(pixels,cap)*(dt>.055?.64:.81)))
   }else if(stable>=10&&cap<ceiling){
    next=Math.min(ceiling,Math.floor(cap*1.15))
   }
   if(next===cap)return false
   cap=next;stable=pressure=0;cooldown=4
   return true
  }
 }
}

// Pace complete updates, leaving input queued until the next rendered frame.
// Advance deadlines on the target grid so 60 on 144 Hz does not drift to 48.
// Drop missed deadlines after stalls. Elapsed game time still uses real time.
export const frameLimits=[0,60,72,90,120]
export function framePacer(){
 let next=0,rate=0
 return (now,hz)=>{
  if(!hz){rate=0;return true}
  const step=1000/hz
  if(rate!==hz||now>=next+step||now<next-step-1)next=now
  rate=hz
  if(now+.5<next)return false
  next+=step
  return true
 }
}

// Prefer a quiet frame near the end of the autosave interval. The original
// deadline still wins in long fights. Explicit saves always run immediately.
export function autoDue(age,cost,p,firing){
 return age>=15000||age>=14000&&cost<8&&!firing&&!p.reload&&!p.blade&&
  !(p.alert>.35||p.hurt>.05||p.kick>.05||p.shake>.05)
}
