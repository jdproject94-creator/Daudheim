import {entryLifetime,showEntry} from './field-log.js'
import {personalTape} from './field-tapes.js'
import {payout} from './registry.js'
import {clipSummary} from './recorder.js'
// No world scanning or sound here. This only displays footage already
// accepted by the recording system, independently of wallet notifications.
export function camMeter(node,gain){
 const total=node.querySelector('output'),light=node.querySelector('b')
 const money=n=>''+n.toLocaleString('en-US')
 let priorRate,last,shown=0,from=0,start=0,cue,standbyAmount
 return function draw(p){
  const rec=p.firstTape===2&&p.recorder
  if(!rec){
   const starter=!p.opening&&(p.firstTape===0||p.firstTape===1)
   if(node.hidden===starter)node.hidden=!starter
   if(!gain.hidden)gain.hidden=true
   last=null
   if(starter){
    const due=payout(p,personalTape.price)
    if(due!==standbyAmount){
     standbyAmount=due;node.classList.add('tapeStandby')
     light.textContent='Intake due';total.textContent=money(due)
    }
   }
   return
  }
  standbyAmount=null
  if(node.hidden)node.hidden=false
  const active=!p.inMessel
  if(!last||node.classList.contains('tapeStandby')===active){
   node.classList.toggle('tapeStandby',!active)
   light.textContent=active?'Tape':'Stored'
  }
  if(rec!==last||priorRate!==p.identity?.faction){
   priorRate=p.identity?.faction
   last=rec;from=shown=rec.total;start=0;cue=p.camCue&&p.elapsed-p.camCue.at>entryLifetime/1000?p.camCue:null
   total.textContent=money(payout(p,shown));gain.hidden=true
  }
  const now=performance.now()
  if(p.camCue&&p.camCue!==cue){
   cue=p.camCue;from=shown;start=now
   gain.textContent=clipSummary(cue,p)
   gain.hidden=false
   showEntry(gain)
  }
  if(shown!==rec.total){
   const step=Math.min(1,(now-start)/325)
   shown=step>=1?rec.total:from+Math.round((rec.total-from)*(1-(1-step)**3))
   total.textContent=money(payout(p,shown))
  }
  if(!gain.hidden&&(!active||now-start>=entryLifetime))gain.hidden=true
 }
}
