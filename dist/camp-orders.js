import {rememberAid} from './personal-history.js'
import {campsById} from './camp-sites.js'
import {profile,dispatch,watchCamps} from './camp-watch.js'
import {friendly} from './allegiances.js'
import {dist} from './sector.js'
import {stores,requestGoods} from './provisions.js'
import {reservedCount,artifacts} from './salvage-types.js'
import {finances,quote} from './orders.js'
import {incident} from './field-history.js'
import {stats} from './gear.js'

export function campAction(p,id,cmd,rest){
 const L=p.life,h=campsById.get(id),b=L?.bases?.[id]
 if(!h||!b?.report||p.hp<=0||p.inMessel||p.opening)return 'No contact.'
 const {role,number,locality}=profile(h),name=h.name+' · '+locality
 const near=dist(p,h)<=10,ally=friendly(b.owner),d=stores(L,id)
 if(cmd==='pin'){
  p.pin={x:h.x,z:h.z,name}
  return 'pin'
 }
 const available=k=>(p[k]||0)-reservedCount(p,k)
 const now=L.at
 function finish(text){
  watchCamps(p,false,true)
  return text
 }
 if(cmd==='support'){
  if(b.report.owner!==b.owner||now-b.report.at>60)return 'Contact lost.'
  if(dist(p,h)>135||b.call>now||p.emission||b.jam>now&&ally)return 'No reply.'
  if(L.squads.some(s=>s.hp&&s.team===(ally?b.owner:3)&&s.sortie?.home===id&&s.sortie.kind!=='occupy'))return 'A patrol is already on its way.'
  const unit=dispatch(L,h,ally?b.owner:3,role===6&&ally?285:205,ally)
  if(!unit)return 'No patrol in range.'
  b.call=now+360
  return finish(unit.unit+' · '+Math.round(dist(unit,h))+' m out.')
 }
 if(cmd==='accept'&&ally&&now-b.report.at<=60&&!L.brief&&!(b.paid>now)){
  const foe=L.squads.find(s=>s.hp&&s.sortie?.home===id&&s.sortie.kind==='raid'&&!s.ally)
  const needs=requestGoods(d.ration,d.water)
  if(!foe&&!needs.length)return 'Request closed.'
  L.brief={home:id,changes:b.changes,until:now+540,raid:foe?.id,shift:foe?.shift}
  return finish(foe?'Defend '+name+' against '+foe.unit:'Bring '+needs.join(' + ')+' to '+name)
 }
 if(!near)return 'Move within 10 m of the fire.'
 if(!ally){
  if(b.taken||b.withdraw||!['cut','jam'].includes(cmd)||b[cmd]>now)return 'No target.'
  if(dist(p,h)>7)return 'Move within 7 m of the fire.'
  b[cmd]=now+180;b.blockade=0
  incident(p,cmd==='cut'?'Stores ruined':'Radio disabled',h,name)
  return finish('Hold the perimeter at 10–34 m once both are disabled.')
 }
 if(cmd==='supply'){
  const job=L.brief?.home===id&&L.brief.raid==null&&!L.brief.done
  const goods=job?requestGoods(d.ration,d.water):['ration','water'].filter(k=>d[k]<8)
  if(!goods.length){
   if(job)delete L.brief
   return job?'Request already filled.':'Stores full.'
  }
  if(goods.some(k=>available(k)<1))return 'Need '+goods.join(' + ')+'.'
  for(const k of goods){p[k]--;d[k]++}
  if(job)L.brief.done=true
  b.helped=(b.helped||0)+1
  for(const s of L.squads)if(s.hp&&s.ally&&s.sortie?.home===id&&dist(s,h)<10){
   for(const m of s.members)if(m.hp&&m.mind){
    m.mind.helpedAt={id,number,at:now,goods:[...goods]}
    rememberAid(m.mind,{site:id,where:name,at:now,goods})
   }
  }
  incident(p,'Supplies delivered',h,name,undefined,undefined,{goods,where:name})
  return finish('Delivered '+goods.join(' + ')+'.')
 }
 if(b.contested||b.attacker!=null||p.alert>0||p.emission||!b.men||!L.squads.some(s=>s.hp&&s.team===b.owner&&s.sortie?.kind==='occupy'&&s.sortie.home===id&&dist(s,h)<=10)||L.squads.some(s=>s.hp&&!s.ally&&dist(s,h)<25))return 'Wait for the all clear and a guard on duty.'
 if(cmd==='collect'&&L.brief?.home===id&&L.brief.done&&L.brief.until>=now&&L.brief.changes===b.changes){
  const pay=L.brief.raid==null?130:280
  finances(p,name,pay);b.paid=now+720;delete L.brief
  return finish('Received '+pay+' Orum.')
 }
 const [op,key]=cmd.split('-')
 if(['leave','take'].includes(op)&&['ration','kit','m43','scrap'].includes(key)){
  const c=b.cache??={},n=key==='m43'?10:1
  if(op==='leave'){
   if(available(key)<n)return 'Insufficient spare stock.'
   p[key]-=n;c[key]=(c[key]||0)+n
  }else{
   if(!(c[key]>=n))return 'Nothing stored.'
   c[key]-=n;p[key]=(p[key]||0)+n
  }
  return 'Cache updated.'
 }
 if(!b.stage||!d.water||!d.ration)return 'Establish the camp with water, rations and a guard.'
 if(cmd==='sleep'&&rest?.(1,{name,site:h}))return 'rest'
 if(cmd==='cook'&&available('gameMeat')>0){p.gameMeat--;p.roast++;return 'Meat smoked.'}
 if(cmd==='cook-hare'&&available('smallGameMeat')>=2){p.smallGameMeat-=2;p.roast++;return 'Meat smoked.'}
 if(cmd==='treat'&&d.kit&&p.hp<p.maxHP){d.kit--;p.hp=Math.min(p.maxHP,p.hp+(role===5?60:25));return finish('Wounds dressed.')}
 if(cmd==='repair'&&available('scrap')>=1&&p.condition?.[p.gear.val]<100){
  p.scrap--;p.condition[p.gear.val]=Math.min(100,p.condition[p.gear.val]+(role===7?32:12))
  stats(p);return 'Primary weapon repaired.'
 }
 if(role===2&&op==='issue'&&['ammo','m43','rounds'].includes(key)&&d[key]>=10){
  d[key]-=10;p[key]=(p[key]||0)+10;return finish('Ten cartridges issued.')
 }
 if(role===4&&op==='study'&&artifacts.includes(key)&&available(key)>0){
  const {cost}=quote(p,{id,faction:'Scientist'},key,true)
  if(cost>0){p[key]--;finances(p,'Specimen · '+name,cost);return 'Received '+cost+' Orum.'}
 }
 if(role===0&&cmd==='hunt'&&available('gameMeat')>0){
  p.gameMeat--;d.ration++;finances(p,'Game · '+name,55);return finish('Received 55 Orum.')
 }
 return 'Check your supplies and equipment.'
}
