import {loadStrip} from './provision-cuts.js'
import {loadTime,inserted} from './ward-motion.js'
import {loadMeals} from './meal-audio.js'

// Wardbore only. The physical stops are 180 ms into the unpitched recordings.
// Both the viewer and the simulation advance by crossed frames, never timers.
export function wardStroke(sound,from,to){
 if(from<.21&&to>=.21)sound?.cue?.('ward:back')
 if(from<.47&&to>=.47)sound?.cue?.('ward:forward')
}
export function wardInsert(sound){sound?.cue?.('ward:seat')}
export function wardHandling(sound,from,to,n){
 // The glove begins pressing the shell 98 ms before the feed completes.
 const guides=inserted(to+.098,n)-inserted(from+.098,n)
 if(guides>0&&inserted(to,n)===inserted(from,n))sound?.cue?.('ward:guide')
 const back=loadTime(n)-.45
 if(from<.105&&to>=.105)sound?.cue?.('ward:leave')
 if(from<back&&to>=back)sound?.cue?.('ward:return')
}

// The three close and three distant cuts share the same source performances.
// Keep the new recording separate from both existing shell banks.
export const cycleCuts=['close','far','back','forward'].flatMap((key,i)=>
 [0,1,2].map(take=>[key+take,i<2?640:360]))
export const wardCuts=[['seat0',125],['seat1',125],['seat2',125],['seat3',125]]
export const otherCuts=[['seat0',125],['seat1',125],['guide0',95],['guide1',95]]
export function loadWard(ctx,bank,archive){
 const jobs=[loadStrip(ctx,bank,import.meta.url,'ward-cycle',cycleCuts),
             loadStrip(ctx,bank,import.meta.url,'wardbore',wardCuts),
             loadStrip(ctx,bank,import.meta.url,'ward-take',otherCuts)]
 if(archive)jobs.push(loadMeals(ctx,bank))
 return Promise.allSettled(jobs)
}
const seatOrder=['ward-take:seat0','wardbore:seat1','ward-take:seat1','wardbore:seat3','wardbore:seat0','wardbore:seat2']
export function wardPlayback(bank,play){
 let local=0,remote=0,stroke=0,seat=0
 return {
  report(level=1,pitch=1,pan=0,point=null){
   const key=point?'ward-cycle:far'+remote:'ward-cycle:close'+local
   if(!bank.has(key))return false
   if(point)remote=(remote+1)%3
   else local=(local+1)%3
   play(key,(point?1.40:1.23)*level,pitch,pan,false,0,point)
   return true
  },
  contact(key){
   if(key==='ward:leave'||key==='ward:return'){
    const id=key==='ward:leave'?'meals:sleeve0':'meals:sleeve1'
    if(bank.has(id))play(id,.066,1,-.11)
    return
   }
   if(key==='ward:guide'){
    const take='ward-take:guide'+(seat%2)
    if(bank.has(take))play(take,.102,.99,.04)
    return
   }
   if(key==='ward:seat'){
    const i=seat++%seatOrder.length
    const take=bank.has(seatOrder[i])?seatOrder[i]:'wardbore:seat'+(i%4)
    if(bank.has(take))play(take,take.startsWith('ward-take:')?.30:.205,.94,.055)
    else play('action-shell',.24,.95)
    return
   }
   const pull=key==='ward:back'
   const take='ward-cycle:'+(pull?'back':'forward')+stroke
   if(!pull)stroke=(stroke+1)%3
   if(bank.has(take))play(take,pull?.23:.245,1,-.035)
   else play(pull?'action-open':'action-shut',.22,.91)
  }
 }
}
