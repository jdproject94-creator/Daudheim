import {wardStroke,wardHandling,wardInsert} from './ward-audio.js'
import {inserted} from './ward-motion.js'
import {guns} from './arsenal.js'
import {welcomeCues} from './homecoming.js'
import {drawRifle} from './rifle-clock.js'
import {stkHandling} from './stk-audio.js'

// Only advance on playback. Manual seeks, steps and pose changes never fire.
export function audition(sound,clip,duration,from,to,id='stk47'){
 if(from>to){
  audition(sound,clip,duration,from,duration,id)
  from=0
 }
 if(id==='wardbore'){
  if(clip==='Reload'||clip==='Empty reload'){
   const n=clip==='Reload'?3:5
   wardHandling(sound,from,to,n)
   for(let i=inserted(from,n);i<inserted(to,n);i++)wardInsert(sound)
  }else if(clip==='Fire'){
   if(from<.28&&to>=.28)sound.shot(id)
   wardStroke(sound,from-.28,to-.28)
  }
  return
 }
 if(clip==='Equip'&&(id==='val'||id==='stk47')){
  if(from===0&&to>0){
   if(id==='val')sound.cue('talon-equip')
   else sound.cue('stk-equip',.20)
  }
 }else if(clip==='Draw'||clip==='Nock'){
  if(clip==='Draw'){
   if(from<.23&&to>=.23)sound.cue('bowDraw',.21)
   if(from<1.43&&to>=1.43)sound.cue('loose',.48)
  }
  const nock=clip==='Nock'?.01:1.73
  if(from<nock&&to>=nock)sound.cue('nock',.31)
 }else if(clip==='Reload'||clip==='Empty reload'){
  if(id==='val')sound.talonReload(from/duration,to/duration,duration,clip==='Empty reload')
  else if(id==='pm')sound.kbpReload(from/duration,to/duration,duration,clip==='Empty reload')
  else sound.handling(stkHandling,from/duration,to/duration,clip==='Empty reload')
 }else if(clip==='Inspect'){
  welcomeCues(sound,drawRifle+from,drawRifle+to,id)
 }else if(clip==='Fire'||clip==='Burst'||clip==='Aimed burst'){
  for(let i=0;i<(clip==='Fire'?1:5);i++){
   const t=.28+i*guns[id].delay
   if(from<t&&to>=t)sound.shot(id)
  }
 }
}
