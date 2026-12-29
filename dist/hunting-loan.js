// A hire is separate from culls and field orders. The broker's deposit and
// one-time delivery receipt travel with the existing saved work ledger.
import {borrowed} from './salvage-types.js'
import {use,prices} from './gear.js'
import {base} from './rig.js'

const deposit=300,arrows=8
export const loanFee=arrows*prices.arrows
export const loanCost=deposit+loanFee
export const deliveryPay=2*prices.gameMeat+65
export function loanTerms(p,bowPrice){
 const active=borrowed(p,'bow')
 const stocked=[...p.bag,...Object.values(p.gear),...p.locker.map(v=>v.id)].some(id=>base(id)==='bow')||
  !!p.cacheState?.stashes?.some(o=>p.cacheState.ledger?.[o.id]?.list?.some(([kind])=>base(kind)==='bow'))
 return {active,stocked,deposit,canHire:!active&&!stocked&&p.credits>=loanCost,
  outstanding:Math.max(0,bowPrice-deposit),delivered:!!p.work.brokerClean}
}
export function huntingLoan(p,action,bowPrice,finances,ui){
 const terms=loanTerms(p,bowPrice)
 if(action==='bow-loan'){
  if(!terms.canHire)return false
  p.work.brokerBow=deposit
  p.bag.push('bow');p.mag.bow=1;p.arrows+=arrows-1
  finances(p,'Bow deposit',-deposit)
  finances(p,'Hunting arrows × '+arrows,-loanFee)
  if(!p.gear.second)use(p,'bow','second')
  ui.notify('Metzger’s bow · '+(p.gear.second==='bow'?'Equipped · Primary II':'In your pack')+' · 8 arrows')
  return true
 }
 if(!terms.active)return false
 const equipped=Object.values(p.gear).includes('bow')
 if(!equipped&&!p.bag.includes('bow'))return false
 if(action==='bow-keep'){
  if(p.credits<terms.outstanding)return false
  delete p.work.brokerBow
  finances(p,'Bought compound bow · deposit applied',-terms.outstanding)
  ui.notify('You own the bow. Metzger credited the deposit.')
  return true
 }
 const deliver=action==='bow-deliver'
 if(deliver?(terms.delivered||!(p.gameMeat>=2)):action!=='bow-return')return false
 if(equipped){
  if(!use(p,'bow'))return false
  p.bowDraw=0
 }
 p.arrows+=p.mag.bow||0
 p.bag.splice(p.bag.indexOf('bow'),1)
 for(const t of [p.positions,p.condition,p.mounts,p.mods,p.mag])delete t.bow
 delete p.work.brokerBow
 finances(p,'Bow deposit returned',deposit)
 if(deliver){
  p.work.brokerClean=1;p.gameMeat-=2
  if(!p.gameMeat)delete p.positions.gameMeat
  finances(p,'First clean delivery · two cuts',deliveryPay)
 }
 ui.notify('Bow returned · '+(deposit+(deliver?deliveryPay:0))+' Orum')
 return true
}
