import {byId,finances} from './orders.js'
import {dist} from './sector.js'
import {isCartridge,mimirLabs,surveyPay,validStudy} from './survey-cartridge.js'
import {deliverStudy} from './mimir-duty.js'

export const activeSearch=s=>s?.mimir?.kind==='search'&&s.mimir.phase!=='rest'&&s.hp>0

// A patrol's menu holds a position snapshot. Check the current actor and
// roster again before giving away anything, including an already paid item.
function receiver(p,a){
 if(!p.life||p.inMessel||p.opening||p.swap||!(p.hp>0)||!a)return
 if(mimirLabs.includes(a.id)&&a===byId(a.id)){
  if(dist(p,a.vendor||a)<=(a.kind==='camp'?4.3:3.5))return {party:null}
  return
 }
 if(a.kind!=='patrol')return
 const s=p.life.squads[a.squad],m=p.contact?.actor
 if(!activeSearch(s)||!s.ally||s.combat>p.elapsed||a.id!=='patrol'+s.id)return
 if(m?.active&&m.ally&&m.s===s&&m.hp>0&&dist(p,m)<=3.4)return {party:s}
}
export function surveyOffers(p,a){
 const desk=receiver(p,a),offers=[]
 if(!desk)return offers
 for(const id of p.bag){
  if(!isCartridge(id))continue
  const data=p.mods[id]?.study
  if(validStudy(data))offers.push({id,data,party:desk.party,cash:surveyPay(data)})
 }
 return offers
}
export function handSurvey(p,a,id,quoted){
 const offer=surveyOffers(p,a).find(o=>o.id===id)
 if(!offer||offer.cash!==quoted||!Number.isSafeInteger(p.credits+quoted))return
 const {data,party,cash}=offer
 // The receipt stays on the medium if the searchers are lost on the way
 // home. A second recovery can still finish the delivery.
 if(deliverStudy(p,{...data,paid:true},party)===false)return
 p.bag.splice(p.bag.indexOf(id),1)
 delete p.positions[id];delete p.mods[id]
 if(cash)finances(p,'Mimir survey · '+data.label,cash)
 return offer
}
