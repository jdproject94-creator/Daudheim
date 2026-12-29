import {payout} from './registry.js'
// The current tape is part of the chest rig. Money changes hands only at
// intake. Counts are the source of truth for the HUD, tape review and sale.
// [clip title, Orum, limit on one tape (0 = none), minimum game seconds]
// Actions that consume a unique world resource already have a natural limit.
export const rates={
 kill:['Hostile down',3,0,0],
 skin:['Field dressing',2,0,0],
 case:['Field case',6,0,0],
 tripwire:['Tripwire disarmed',12,0,0],
 log:['Recovered recording',15,0,0],
 cache:['Signal cache',21,0,0],
 probe:['Wunder probe',9,0,0],
 artifact:['Artifact retrieval',24,0,0],
 bloom:['Artifact bloom',45,0,0],
 flare:['Mule Drop',21,0,0],
 drone:['Luchs retrieval',51,0,0],
 ash:['Ashfall',12,1,0],
 wind:['Niflmist',15,1,0],
 fog:['Valley fog',9,1,0],
 storm:['Thunderstorm',12,1,0],
 blood:['Blodrain',27,1,0],
 emission:['Gjallarhorn',51,1,0],
 gnome:['Gnome sighting',90,0,12],
 stag:['Stag sighting',78,0,12],
 fossil:['Fossil herd',48,0,12],
}
const amount=n=>Number.isSafeInteger(n)&&n>0?n:0
export function loadRecorder(saved){
 const counts={},locks={}
 let total=0
 for(const [kind,[,rate,limit]] of Object.entries(rates)){
  const n=amount(saved?.counts?.[kind])
  if(n&&(!limit||n<=limit)&&Number.isSafeInteger(total+n*rate)){
   counts[kind]=n;total+=n*rate
  }
 }
 for(const [key,stamp] of Object.entries(saved?.locks||{})){
  if(Object.hasOwn(rates,key.split('/')[0])&&Number.isFinite(stamp)&&stamp>=0)locks[key]=stamp
 }
 return {roll:amount(saved?.roll)||1,counts,locks,total}
}
export function replaceTape(p){
 // Retain duplicate protection across quick trips, including the same weather
 // front. A sale must not let a player film the same encounter twice.
 const locks=p.recorder?.locks||{}
 p.recorder={roll:(p.recorder?.roll||0)+1,counts:{},locks,total:0}
 p.camCue=null
}
export function recording(p){
 return p?.firstTape===2&&!!p.recorder&&!p.inMessel&&p.hp>0&&!p.opening&&!p.swap&&!p.scene&&!p.fall
}
export function capture(p,kind,key){
 if(!recording(p)||!Object.hasOwn(rates,kind))return 0
 const rec=p.recorder,now=p.elapsed,[,price,limit,wait]=rates[kind]
 const count=rec.counts[kind]||0
 if(limit&&count>=limit||wait&&now-(rec.locks[kind]??-Infinity)<wait)return 0
 const id=key==null?null:kind+'/'+key
 if(id&&Object.hasOwn(rec.locks,id))return 0
 // The same shot can stay in frame for minutes. Store recent event IDs,
 // not mesh references, so a reload doesn't turn it into new footage.
 if(id)rec.locks[id]=now
 if(wait)rec.locks[kind]=now
 if(id||wait)for(const k in rec.locks)if(now-rec.locks[k]>1440)delete rec.locks[k]
 rec.counts[kind]=count+1
 rec.total+=price
 const prior=p.camCue,group=prior&&now-prior.at<.7,counts=group?{...prior.counts}:{}
 counts[kind]=(counts[kind]||0)+1
 p.camCue={at:now,counts,base:group?prior.base:rec.total-price}
 return price
}
export function clips(rec,p){
 const rows=Object.entries(rec?.counts||{}).filter(([key])=>Object.hasOwn(rates,key)).map(([key,n])=>{
  const [title,rate]=rates[key]
  return {title,n,value:n*rate}
 }).sort((a,b)=>b.value-a.value)
 // Round once on the reel. Each row is the increase in its payable value,
 // including any fractional credit already on the reel before a HUD burst.
 if(p?.identity?.faction==='Draugr'){
  let gross=rec?.base||0
  for(const row of rows){
   const before=payout(p,gross)
   gross+=row.value
   row.value=payout(p,gross)-before
  }
 }
 return rows
}

export function clipSummary(cue,p){
 const rows=clips(cue,p)
 if(rows.length>2){
  const value=rows.splice(1).reduce((sum,row)=>sum+row.value,0)
  rows.push({title:'Other clips',n:1,value})
 }
 return rows.map(c=>'+'+c.value.toLocaleString('en-US')+' '+c.title+(c.n>1?' ×'+c.n:'')).join('\n')
}
