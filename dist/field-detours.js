import {water} from './terrain.js'
import {dist,safe} from './sector.js'
import {campSites,campsById} from './camp-sites.js'
import {campSeat} from './camp-control.js'
import {rivals} from './field-command.js'
import {branch} from './field-path.js'
import {supplyNeed,supplyCamp} from './provisions.js'
import {chooseAmbush,interceptPoint} from './convoy-risk.js'
const {sin,cos,abs,atan2}=Math
export function campOrder(s){
 const d=s.sortie
 if(!d)return
 if(d.kind==='mule')return 'Investigating a Mule Drop'
 if(d.kind==='intercept')return 'Watching the supply road'
 if(d.kind==='return')return 'Rejoining the road'
 if(d.kind==='unloading')return 'Unloading supplies'
 return (d.kind==='delivery'?'Supplying ':d.rest?'Holding ':'Moving to ')+'Camp '+(1+Number(d.home.slice(5)))
}
const column=[0,3,1,2]
export const formation=(s,i)=>s.members?.length===4?column[i]:i
export function detourPosition(s,i,out){
 const d=s.sortie,h=campsById.get(d.home),seat=campSeat(s,i)
 if(seat){
  out.x=seat.x;out.z=seat.z;out.angle=atan2(h.x-seat.x,h.z-seat.z)
 }else{
  const back=formation(s,i)*2.1
  out.x=s.x-back*sin(s.angle);out.z=s.z-back*cos(s.angle);out.angle=s.angle
 }
 return out
}
export function begin(L,s,kind,target,home,limit){
 if(water(s.x,s.z)>.36||!s.ally&&safe(s.x,s.z))return false
 const path=branch(s,target,s.ally)
 if(!path)return false
 const back={x:s.x,z:s.z}
 s.sortie={kind,home,path,back,trace:[back],until:L.at+limit}
 return true
}
export function consider(L,s){
 if(s.sortie||s.nextTrip>L.at||s.wait||s.combat>L.at||s.order?.until||s.brake>0||s.order?.kind==='recover')return
 s.nextTrip=L.at+9+s.id%6
 const trader=s.team===4&&s.members.length===4
 if(!trader&&!s.ally){
  const q=chooseAmbush(L,s)
  if(q&&begin(L,s,'intercept',interceptPoint(s,q),null,58)){
   s.ambush=q.id;return
  }
 }
 if(!trader&&(s.team===5||s.members.some(m=>!m.hp)||s.origin&&L.at<s.born+150))return
 let best=0,site
 const range=trader?145:96
 for(const h of campSites){
  if(abs(h.x-s.x)>range||abs(h.z-s.z)>range)continue
  const d=dist(s,h),b=L.bases[h.id]
  if(d>range||s.lastCamp===h.id&&L.at<s.retry)continue
  if(!trader&&!rivals(s,teams[b.owner],L))continue
  const score=trader?supplyNeed(L,h,s)*45-d*.24:range-d+(b.taken?16:0)
  if(score<=best||L.squads.some(a=>a.hp&&a.team===s.team&&a.sortie?.home===h.id))continue
  best=score;site=h
 }
 if(!site)return
 if(!trader&&(s.id+Math.floor(L.at/35))%(s.origin?11:6)!==0)return
 const target={x:site.x,z:site.z+2.6}
 if(begin(L,s,trader?'delivery':'raid',target,site.id,dist(target,s)+100)){
  s.lastCamp=site.id;s.retry=L.at+480
 }
}
const teams=Array.from({length:8},(_,team)=>({team}))
function goBack(s,d){
 delete s.ambush
 // The way in is known to be clear, even at a narrow ford where a
 // fresh grid centred on the far bank can miss the crossing.
 const path=d.returnPath?.slice()||d.trace?.reverse()||[d.back]
 s.sortie={kind:'return',path,back:d.back}
}
export function march(L,s,meters,urgent){
 const d=s.sortie,h=campsById.get(d.home)
 if(d.kind!=='return'){
  const cancel=d.kind==='delivery'&&!supplyNeed(L,h,s)||d.kind==='raid'&&!rivals(s,teams[L.bases[h.id].owner],L)
  if(L.at>=d.until||urgent||cancel){
   goBack(s,d);return
  }
  if(d.kind==='intercept'){
   const q=L.squads[s.ambush]
   if(!q?.hp||dist(s,q)>125){goBack(s,d);return}
   if(!(d.next>L.at)&&!(s.combat>L.at)){
    if(chooseAmbush(L,s)!==q){goBack(s,d);return}
    d.next=L.at+6
    d.trace.push({x:s.x,z:s.z})
    d.path=branch(s,interceptPoint(s,q),false)||d.path
   }
  }
 }
 if(d.rest||s.combat>L.at&&d.kind!=='return')return
 while(d.path?.length&&meters>0){
  const pt=d.path[0],r=dist(s,pt)
  if(r>.001)s.angle=atan2(pt.x-s.x,pt.z-s.z)
  if(r>meters){s.x+=sin(s.angle)*meters;s.z+=cos(s.angle)*meters;return}
  s.x=pt.x;s.z=pt.z;meters-=r;d.path.shift()
  if(d.path.length&&d.trace)d.trace.push(pt)
 }
 if(d.kind==='return'){delete s.sortie;s.nextTrip=L.at+95;return}
 if(d.kind==='delivery'){
  supplyCamp(L,s,h);d.until=L.at+9;d.kind='unloading'
 }
}
