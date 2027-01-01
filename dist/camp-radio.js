import {minuteSeconds} from './world-clock.js'
import {friendly} from './allegiances.js'
import {factionName} from './field-command.js'
import {dist} from './sector.js'
import {roles,stages} from './camp-watch.js'

import {requestGoods} from './provisions.js'
const benefits=['Buyers take game for 55 Orum.','Guarded road within 105 m.','Draw ammunition from freight.','Relays nearby posts within 215 m.','Surveyors buy artifacts.','Treatment restores up to 60 HP.','Wider patrol call range.','Repairs restore 32% per scrap.']
const cache={kit:'Kit',ration:'Ration',scrap:'Scrap',m43:'7.62 ×10'}
const movement={delivery:'Freight',raid:'Attack',relief:'Relief'}
export function campRadio(p,clock,age){
 const L=p.life
 if(!L?.bases)return []
 const list=Object.entries(L.bases).filter(([,b])=>b.report).map(([id,b])=>{
  const q=b.report,r=Number.isFinite(p.x+p.z)?dist(q,p):Infinity,job=L.brief?.home===id?L.brief:null
  const stale=L.at-q.at>60,urgent=!stale&&q.warning
  const local=r<=10&&!p.inMessel,ally=friendly(q.owner),d=q.supplies
  const button=(code,text)=>'<button data-post="'+id+'" data-order="'+code+'">'+text+'</button>'
  const buttons=[button('pin','Mark')]
  const lines=[]
  if(q.block)lines.push('Roadblock · '+q.block.join(', '))
  if(q.withdrawn)lines.push('Guard withdrawing')
  if(q.cut||q.jam)lines.push([q.cut?'Stores cut':'',q.jam?'Radio down':''].filter(Boolean).join(' · '))
  if(q.inbound.length)lines.push(q.inbound.map(([kind,m,t])=>movement[kind]+' · '+factionName(t)+' '+m+' m').join(' / '))
  if(d){
   const need=[d[0]<2?'rations':'',d[1]<2?'water':'',!d[2]?'medical kits':''].filter(Boolean)
   if(need.length)lines.push('Short of '+need.join(', '))
  }
  if(r<=135&&!stale&&!q.withdrawn)buttons.push(button('support',ally?'Request patrol':'Call assault'))
  if(ally&&!stale&&d){
   if(job){
    lines.push((job.done?'Collect pay':job.raid!=null?'Repel attack · 280 Orum':'Bring '+requestGoods(...(d||[0,0])).join(' + ')+' · 130 Orum')+' · '+Math.ceil((job.until-L.at)/minuteSeconds)+' min left')
    if(local&&job.done)buttons.push(button('collect','Collect'))
   }else if(!L.brief&&!(b.paid>L.at)&&(d[0]<2||d[1]<2||q.inbound.some(a=>a[0]==='raid')))buttons.push(button('accept',q.inbound.some(a=>a[0]==='raid')?'Defend · 280':'Supply · 130'))
   if(local){
    if(d[0]<8||d[1]<8)buttons.push(button('supply','Give '+(job&&!job.done&&job.raid==null?requestGoods(...d):['ration','water'].filter((k,i)=>d[i]<8)).join(' + ')))
    if(q.men&&!q.warning){
     if(q.stage){
      buttons.push(button('sleep','Rest 1 h'),button('cook','Smoke meat'),button('treat','Treat · 1 kit'),button('repair','Repair · 1 scrap'))
      if(p.smallGameMeat>=2)buttons.push(button('cook-hare','Smoke small game ×2'))
      if(q.role===0)buttons.push(button('hunt','Sell game'))
      if(q.role===2)for(const [key,label] of [['ammo','9×39'],['m43','7.62'],['rounds','9×19']])buttons.push(button('issue-'+key,label+' ×10'))
      if(q.role===4)for(const key of ['spark','heart','lens','relic'])if(p[key])buttons.push(button('study-'+key,'Sell '+key))
     }
    }
   }
  }else if(!ally&&!d&&!q.withdrawn){
   if(local&&r<=7){
    if(!q.cut)buttons.push(button('cut','Destroy supplies'))
    if(!q.jam)buttons.push(button('jam','Disable radio'))
   }
   if(q.cut&&q.jam)lines.push('Hold 10–34 m for 45 s with half the guard down.')
   else if(r<42)lines.push('Sabotage within 7 m of the fire.')
  }
  let locker=''
  if(local&&ally&&q.men&&!q.warning){
   locker='<details><summary>Local cache</summary>'+Object.entries(cache).map(([k,v])=>'<div class="post-stock">'+v+' · '+(b.cache?.[k]||0)+button('leave-'+k,'Store')+button('take-'+k,'Take')+'</div>').join('')+'</details>'
  }
  const show=local||urgent&&ally||!!job
  const html='<article data-section="camps" data-camp="'+id+'" data-stale="'+(stale?'1':'0')+'"'+(show?'':' hidden data-archive')+'><div class="wire-time" data-at="'+q.at+'">'+clock(q.at)+'<span>'+age(q.at,L.at)+'</span><span>'+(Number.isFinite(r)?Math.round(r)+' m':'')+'</span></div>'+
   '<div><div class="wire-by">'+q.locality+' / '+q.number+' · '+factionName(q.owner)+(stale?'<strong>Last known</strong>':urgent?'<strong>Under threat</strong>':'')+'</div>'+
   '<h4>'+roles[q.role]+' · '+(q.withdrawn?'Vacated':stages[q.stage])+'</h4>'+
   '<p>'+q.men+' on guard · '+q.ammo+' rounds'+(q.losses?' · '+q.losses+' lost':'')+'</p>'+
   lines.map(s=>'<p>'+s+'</p>').join('')+
   '<div class="post-actions">'+buttons.join('')+'</div>'+
   '<details><summary>Field report</summary><p>'+(d?d[0]+' rations · '+d[1]+' water · '+d[2]+' kits · '+d[3]+' stored rounds<br>':'')+
   (q.changes?q.changes+' changes of hands. ':'')+(q.helped?'Your deliveries · '+q.helped+'<br>':'')+(ally&&!q.stage?'Once supplied and established · ':'')+benefits[q.role]+'</p></details>'+locker+'</div></article>'
  return {id,at:q.at,stale,html,show,rank:local?0:job?1:urgent?2:3,r}
 })
 return list.sort((a,b)=>a.rank-b.rank||a.r-b.r)
}
