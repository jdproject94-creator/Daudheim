import {tapes} from './field-tapes.js'
import {payout,status} from './registry.js'
import {hourSeconds} from './sector.js'

// A recovered route stamp identifies the crew, independently of the
// contents. At the mill the owner can surrender one intact inventory unit.
export function patrolOffer(p,a){
 if(a?.id!=='hall'||p.inMessel||p.hp<=0||p.swap||!p.life||status(p)!=='Draugr'||p.life.trace)return
 const tape=tapes.find(t=>t.route==='road'&&Number.isSafeInteger(p[t.id])&&p[t.id]>0)
 if(!tape)return
 return {tape,cash:Math.round(tape.price*.5)+15,desk:payout(p,tape.price)}
}
export function handIn(p,a,id){
 const offer=patrolOffer(p,a),counter=a?.vendor||a
 if(!offer||offer.tape.id!==id||!(Math.hypot(p.x-counter.x,p.z-counter.z)<=5))return
 if(!Number.isSafeInteger(p.credits+offer.cash))return
 if(!--p[id])delete p.positions[id]
 p.life.trace={code:offer.tape.code,at:p.elapsed}
 return offer
}

// Prices follow the latest observed retrieval. Only the matching specimen
// changes value. The depot quote is used again at the moment of sale.
export function retrieval(p,id,owner){
 p.cacheState.lot={id,owner,until:p.elapsed+4*hourSeconds}
}
export function tradeFactor(p,id){
 const lot=p.cacheState?.lot
 if(!lot||lot.until<=p.elapsed||lot.id!==id)return 1
 return lot.owner==='field'?1.12:lot.owner==='drone'?.92:1
}
export function marketNews(p,a,label){
 const lot=p.cacheState?.lot
 if(lot?.until>p.elapsed&&['spark','heart','lens'].includes(lot.id)){
  const title=label(lot.id)
  return lot.owner==='field'?'You got there before the Luchs. I can pay 12% over my usual price for '+title+'.':
   lot.owner==='drone'?'A Luchs collected a sample for Altland. Bids for '+title+' are down 8%.':
   'Someone downed the Luchs before it got home. Bids are back to normal.'
 }
 if(a.id==='hall'){
  if(p.life?.trace)return 'We have the patrol number. The next crew in will take the search orders.'
  if(p.life?.foundCrew)return p.life.foundCrew+' picked up the patrol’s trail. The search party has provisions.'
  if(status(p)==='Draugr')return 'We’re missing a road crew. Bring me a damaged field patrol tape. The route stamp might tell us where to look.'
 }
 if(a.kind==='patrol'&&Math.hypot(p.x,p.z)<220&&!p.cacheState?.recordings?.[0])
  return 'We passed Rook Four’s buggy southeast of the south gate. The amber case was still there.'
 return ''
}
