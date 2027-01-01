import {hint as keyHint} from './key-hints.js'
import {payout} from './registry.js'
import {tapes,tapeIcon,personalTape} from './field-tapes.js'
import {clips,replaceTape} from './recorder.js'
import {finances,orum} from './orders.js'

const grade=['','Routine','Intelligence','Research','Exceptional']
const post={personal:'Your recorder',road:'Field patrol',wire:'Tor perimeter',lift:'Messel lift'}
const quantity=(p,t)=>t.route==='personal'?1:Number.isSafeInteger(p[t.id])&&p[t.id]>0?p[t.id]:0
function loaded(p){
 if(p.firstTape===1)return personalTape
 const r=p.recorder
 if(p.firstTape!==2||!r?.total)return null
 return {...personalTape,id:'roll-'+r.roll,price:r.total,code:'F–42',title:'Your field tape '+String(r.roll).padStart(2,'0'),clips:clips(r,p)}
}
export function holdings(p){
 const list=tapes.filter(t=>quantity(p,t)).sort((a,b)=>b.price-a.price)
 const own=loaded(p)
 if(own)list.unshift(own)
 for(let i=0;i<list.length;i++){
  const t=list[i],price=payout(p,t.price)
  if(price!==t.price)list[i]={...t,price,registered:t.price}
 }
 let count=0,total=0
 for(const t of list){const n=quantity(p,t);count+=n;total+=n*t.price}
 return {list,count,total}
}
// Re-read inventory at the desk. A personal tape changes ID on each exchange.
// A damaged recording is a separate inventory item, never a replacement tape.
export function redeem(p,id){
 if(!p.inMessel||p.swap||p.hp<=0||!Number.isSafeInteger(p.credits))return
 const {list,count,total}=holdings(p)
 const all=id==='all',t=all?null:list.find(row=>row.id===id)
 if(!count||(!all&&!t))return
 const amount=all?total:t.price,n=all?count:1
 if(!(amount>0&&Number.isSafeInteger(p.credits+amount)))return
 const title=n>1?n+' Field Tapes':(t||list[0]).title
 const exchange=(all?list[0]:t).route==='personal'
 for(const row of all?list:[t]){
  if(row.route==='personal'){
   p.firstTape=2
   replaceTape(p)
   continue
  }
  p[row.id]=all?0:p[row.id]-1
  if(!p[row.id])delete p.positions[row.id]
 }
 finances(p,'Messel intake · '+title,amount)
 return {amount,count:n,title,exchange}
}
function recording(t){
 const own=t.route==='personal'
 const graph=Array.from({length:80},(_,i)=>{
  const h=1+Math.round(8*Math.abs(Math.sin(i*2.86+t.price)*Math.cos(i*.277+t.price*.21)))
  return '<path d="M'+(i*4+1)+' '+(10-h)+'v'+(2*h)+'"/>'
 }).join('')
 const lines=t.clips?'<dl class="ft-clips">'+t.clips.map(c=>'<div><dt>'+c.title+(c.n>1?' ×'+c.n:'')+'</dt><dd>'+orum(c.value)+'</dd></div>').join('')+'</dl>':'<p>'+t.desc+'</p>'
 const note=t.registered?'Draugr rate · 60% of '+orum(t.registered)+' registered value.':own?'Marta will give you a fresh tape for your chest camera.':'Field damage reduced this tape’s value from '+orum(t.fullPrice)+' to '+orum(t.price)+'.'
 return '<div class="ft-slab">'+tapeIcon(own?personalTape.id:t.id)+'<div><small>'+t.code+' &nbsp; / &nbsp; '+post[t.route]+'</small><h3>'+t.title+'</h3><small class="ft-grade">'+(own?'Ready for intake':'Damaged · '+grade[t.tier])+'</small></div></div>'+
 '<svg class="ft-graph" viewBox="0 0 320 20" preserveAspectRatio="none" aria-hidden="true">'+graph+'</svg>'+lines+'<p class="ft-note">'+note+'</p>'+
 '<button class="ft-pay" data-cash="'+t.id+'">'+(own?'Turn in your tape':'Sell one tape')+' <b>'+orum(t.price)+'</b></button>'
}
export function intakeScreen(p){
 const {list,count,total}=holdings(p),first=list[0]
 return `<section class="ft-desk" aria-label="Field Tape trade">
 <header><img src="mark.svg?v=blade2" alt=""><div><small>Altland &nbsp; / &nbsp; Messel Pit &nbsp; • &nbsp; 01</small><h2>Field Cam Intake</h2></div>
 <div class="ft-credit"><small>Balance</small><b>${orum(p.credits)}</b></div>
 <button data-do="back" aria-label="Leave counter">×</button></header>
 <div class="ft-body"><aside>
 <small>${count} tape${count===1?'':'s'} to sell</small><nav aria-label="Recovered footage">${list.map(t=>
 '<button data-recording="'+t.id+'" aria-pressed="'+(t===first)+'"><span>'+t.title+(quantity(p,t)>1?' ×'+quantity(p,t):'')+(t.route==='personal'?'':'<small>Damaged</small>')+'</span><b>'+orum(t.price*quantity(p,t))+'</b></button>').join('')||'<span>No recordings</span>'}</nav>
 ${count>1?'<button class="ft-bulk" data-cash="all">Sell all '+count+' <b>'+orum(total)+'</b></button>':''}
 </aside><article aria-live="polite">${first?recording(first):
 '<div class="ft-slab">'+tapeIcon(personalTape.id)+'<div><small>Marta Dietz &nbsp; / &nbsp; Intake clerk</small><h3>Blank tape loaded</h3></div></div><p>Your camera records automatically in Daudheim. Keep unusual creatures and events in view. Clear footage of a rare sighting is worth more than a firefight.</p><p>We can also recover footage from damaged tapes on fallen Field Operatives.</p>'}</article></div>
 <footer><small>F–42 &nbsp; / &nbsp; Recovery desk</small><button data-do="back">Step away &nbsp; <kbd>${keyHint('KeyF')}</kbd></button></footer></section>`
}
export function reviewTape(overlay,id,p){
 const t=holdings(p).list.find(row=>row.id===id)
 if(!t)return
 for(const b of overlay.querySelectorAll('[data-recording]'))b.setAttribute('aria-pressed',b.dataset.recording===id)
 overlay.querySelector('.ft-desk article').innerHTML=recording(t)
}
