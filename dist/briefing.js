import {payout} from './registry.js'
import {personalTape,tapeIcon} from './field-tapes.js'
import {atStone} from './crossing.js'

export function crossingHint(p){
 if(p.opening||p.scene||p.fall||p.skin||p.consume||p.hp<=0||p.ads>.5)return ''
 const {near,approaching}=atStone(p)
 if(!p.inMessel&&p.firstTape===1&&approaching)return 'tape'
 if(near)return p.inMessel?'out':'home'
 return ''
}
export function crossingNotice(kind,p={}){
 if(!kind)return ''
 if(kind==='tape')return tapeIcon(personalTape.id)+`<div><strong>Your first Field Tape</strong>
 <p>Your camera caught some good footage. Walk into the Obelisk to reach Messel Pit. Turn in your tape at the <b>Field Cam Intake</b> trailer for <b>${payout(p,personalTape.price).toLocaleString('en-US')}</b>.</p></div>`
 return kind==='home'?'<p>Walk into the Obelisk to travel to Messel Pit.</p>':'<p>Walk into the Obelisk to return to a random location in Daudheim.</p>'
}
