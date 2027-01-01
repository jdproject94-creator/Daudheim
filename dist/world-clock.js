// World seconds continue to drive combat, emissions and physical simulation.
// A legacy save records the second at which its calendar changed pace.
export const hourSeconds=300,minuteSeconds=hourSeconds/60,daySeconds=24*hourSeconds
export const firstLight=340
const oldHour=120
export const routineScale=hourSeconds/oldHour
export const calendarAt=(state,at=state.elapsed)=>at+Math.min(at,state.clockStart||0)*(routineScale-1)
export const calendarDay=at=>Math.floor((firstLight+at/minuteSeconds)/1440)
export const clockMinutes=at=>(firstLight+at/minuteSeconds)%1440
export function restoreClock(p,d){
 p.clockStart=d.clockStart??d.elapsed
 if(d.clockStart==null){
  if(p.torClearUntil)p.torClearUntil=p.elapsed+(p.torClearUntil-p.elapsed)*routineScale
  if(p.courtyard)p.courtyard.start*=routineScale
  const plan=p.factions?.watchNight
  if(plan)for(const wave of [plan,...(plan.waves||[])]){
   if(wave.start>p.elapsed){
    const shift=(wave.start-p.elapsed)*(routineScale-1)
    wave.start+=shift;wave.end+=shift
   }
  }
  for(const crew of p.life?.squads||[]){
   for(const key of ['meal','drink','hireAt']){
    if(crew[key]>p.elapsed)crew[key]=p.elapsed+(crew[key]-p.elapsed)*routineScale
   }
  }
 }
 if(p.life)p.life.clockStart=p.clockStart
}
