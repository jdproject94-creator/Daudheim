import {loadStrip} from './provision-cuts.js'
import {burnTime,remaining} from './smoking.js'

export const cuts=[['pack',570],['paper',445],['lid',670],['strike',460],['shut',315],
 ['ember0',2980],['ember1',2980],['ember2',2980]]
export const loadSmoking=(ctx,bank)=>loadStrip(ctx,bank,import.meta.url,'smoking',cuts)
const actions=[[.07,'pack',.24,-.13],[.23,'paper',.155,-.07],[.63,'lid',.25,.087],
 [.697,'strike',.21,.04],[.847,'shut',.1,.12]]
export function lightSounds(sound,source,was,phase){
 for(const [at,key,level,pan] of actions){
  if(was<at&&phase>=at&&(source==='lighter'||at<.6))sound.cue('smoking:'+key,level,1,pan)
 }
}
export function smokeSounds(p,sound,dt){
 const left=remaining(p)
 if(!left||p.hp<=0||dt>1)return
 const age=burnTime-left+1e-7,index=Math.floor(age/3)
 if(index>0&&age-index*3<dt)sound.cue('smoking:ember'+index%3,.038,1,-.05)
}
