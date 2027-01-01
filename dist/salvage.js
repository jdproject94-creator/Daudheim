import {noteText} from './personal-history.js'
import {entryLifetime,showEntry} from './field-log.js'
import {hint as keyHint,itemHelp} from './key-hints.js'
import {tapeById} from './field-tapes.js'
import {isCartridge,studyLine,surveyPay} from './survey-cartridge.js'
import {base,fittingNames} from './rig.js'
import {itemIcon,items,tiers,prices,equipmentBid,modText,looseName,canteenLevel} from './gear.js'
import {lots,owns,scrapYield} from './orders.js'
import {guns} from './arsenal.js'
const tint=id=>tapeById[id]?['','#b4b7a5','#a8b88a','#a0b3bc','#b9a4bc'][tapeById[id].tier]:id==='cr'?'#c8ad76':['spark','heart','lens','relic','eye'].includes(id)?'#bba3b8':tiers[id]===4?'#bba3b8':guns[id]||tiers[id]===3?'#a0b3bc':tiers[id]===2?'#a8b88a':'#c1c3ae'
const icon=id=>id==='cr'?'<orum-coin role="img" aria-label="Orum"></orum-coin>':itemIcon(id)
export function signals(el,sound){
 const lines=[]
 let timer
 function send(){
  const line=lines.shift()
  if(!line){timer=null;return}
  const {id,n,name}=line,cash=id==='cr'
  const a=document.createElement('div')
  a.className='dispatchGain';a.style.setProperty('--glow',tint(id))
  a.innerHTML='<i>'+icon(id)+'</i><div><small></small><b></b></div><strong></strong>'
  // Only add a second line when it identifies the payer or gives a destination.
  const caption=a.querySelector('small')
  caption.textContent=cash?name:isCartridge(id)?'Return to a Mimir lab or search party':tapeById[id]?'Redeem at Messel Pit':''
  caption.hidden=!caption.textContent
  a.querySelector('b').textContent=cash?'+'+n.toLocaleString('en-US'):name
  a.querySelector('strong').textContent=cash?'':('+'+n)
  sound.reward(cash);el.prepend(a)
  if(el.children.length>4)el.lastElementChild.remove()
  showEntry(a)
  setTimeout(()=>a.remove(),entryLifetime)
  timer=setTimeout(send,lines.length>3?305:508)
 }
 function award(id,n,name){
  const same=lines.find(l=>l.id===id&&l.name===name)
  if(same)same.n+=n
  else lines.push({id,n,name})
  if(!timer)send()
 }
 award.reset=()=>{
  clearTimeout(timer);timer=null
  lines.length=0
  el.replaceChildren()
 }
 return award
}
export function lootWindow(panel,view,p,take,close){
 let at=0
 const {name,list,what,obj}=view
 panel.innerHTML='<section class="salvage" role="dialog" aria-label="Search inventory"><header><div><small></small><h2></h2></div><button data-do="back" aria-label="Close">×</button></header><div class="lootledger"><div class="lootcolumns"><span>Recovered item</span><span>Qty</span><span>Pack</span></div><article aria-label="Recovered items"></article></div><div class="spec" aria-live="polite"></div><footer><button data-scoop="one"><kbd>'+keyHint('KeyF')+'</kbd> Take</button><button data-scoop="all"><kbd>'+keyHint('KeyR')+'</kbd> Take all</button><button data-do="back"><kbd>Esc</kbd> Leave</button></footer></section>'
 panel.querySelector('h2').textContent=name||'Field cache'
 const body=panel.querySelector('article'),info=panel.querySelector('.spec')
 if(what==='drop'&&obj?.dataRecovered&&obj.muninnData){
  const note=document.createElement('p');note.className='personalFieldNote'
  note.textContent='Muninn FT-12 identity data recovered · '+obj.muninnData.name+' · confirmation sent'
  panel.querySelector('.lootledger').prepend(note)
 }
 if(what==='drop'&&obj?.human&&obj.personalNote){
  const details=document.createElement('details'),title=document.createElement('summary'),text=document.createElement('p')
  details.className='personalFieldNote'
  title.textContent='Personal field note · copied to journal'
  text.textContent=noteText(obj.personalNote,p)
  details.append(title,text);panel.querySelector('.lootledger').prepend(details)
 }
 function select(i,scroll=true){
  at=Math.max(0,Math.min(list.length-1,i))
  if(!list.length){info.textContent='Nothing remaining';return}
  const [id,n,mod,meta]=list[at]
  const w=items[id],salvage=owns(p,id)&&!guns[id],bid=equipmentBid(p,id,mod||null,meta?.condition??100)
  const source=meta?.spoils?'Stolen freight'+(meta.convoy?' · '+meta.convoy:''):
   what==='drop'?(obj?.skinned?'Harvest':'Personal effects'):'Field salvage'
  panel.querySelector('small').textContent=source+'   /   '+(at+1)+' of '+list.length
  for(const b of body.children)b.setAttribute('aria-pressed',+b.dataset.pick===at)
  if(scroll)body.children[at]?.scrollIntoView({block:'nearest'})
  info.style.setProperty('--glow',tint(id))
  const detail=isCartridge(id)?studyLine(meta?.study):w[3]
  const value=id==='water'?'Canteen '+canteenLevel(p):isCartridge(id)?'Reward '+surveyPay(meta?.study):salvage?scrapYield(id)+' × Scrap':bid?'Resale '+(bid*n).toLocaleString('en-US'):''+(prices[id]*n).toLocaleString('en-US')
  info.innerHTML='<div class="spec-head"><b>'+(salvage?'Duplicate · strip for parts':looseName(id))+'</b><em>'+value+'</em></div><div class="spec-body"><i>'+icon(id)+'</i><div><p>'+detail+'</p><span>'+(mod?.mounts?fittingNames(mod.mounts)+' · '+mod.loaded+' loaded':mod?modText({mods:{[id]:mod}},id):itemHelp(w[2]))+'</span>'+(meta?.condition!=null?'<span class="condition">Condition '+Math.round(meta.condition)+'%</span>':'')+'</div></div>'
  const note=id==='tape'&&obj?.kind==='archive'&&p.lore?.find(o=>o.id==='tape-'+obj.i)
  if(note){info.querySelector('p').textContent=note.title+'  ·  Copied to journal';info.querySelector('span').textContent=note.text}
 }
 function render(){
  // Serial numbers distinguish two rifles or survey cartridges. Show the
  // total carried here, without changing single-instance trade prices.
  const counts=new Map()
  for(const id of [...Object.values(p.gear),...p.bag]){
   if(guns[id]||isCartridge(id))counts.set(base(id),(counts.get(base(id))||0)+1)
  }
  body.innerHTML=list.map(([id,n,mod,meta],i)=>'<button data-pick="'+i+'" style="--glow:'+tint(id)+'"><i>'+itemIcon(id,mod?.mounts)+'</i><b>'+looseName(id)+(meta?.spoils?' · Stolen freight':'')+'</b><strong>×'+n+'</strong><small>'+(guns[id]||isCartridge(id)?counts.get(base(id))||0:lots(p,id))+'</small></button>').join('')
  select(at)
 }
 function collect(i){
  if(!list.length)return
  take(view,i)
  if(list.length)render()
  else close()
 }
 body.addEventListener('pointermove',e=>{
  const b=e.target.closest('[data-pick]')
  if(b&&+b.dataset.pick!==at)select(+b.dataset.pick,false)
 })
 body.onclick=e=>{const b=e.target.closest('[data-pick]');if(b)collect(+b.dataset.pick)}
 panel.querySelector('[data-scoop=one]').onclick=()=>collect(at)
 panel.querySelector('[data-scoop=all]').onclick=()=>collect(-1)
 panel.querySelector('.salvage').addEventListener('wheel',e=>{
  if(e.ctrlKey||!e.deltaY)return
  e.preventDefault();select(at+Math.sign(e.deltaY))
 },{passive:false})
 render()
 return k=>{
  if(['ArrowDown','KeyS'].includes(k))select(at+1)
  if(['ArrowUp','KeyW'].includes(k))select(at-1)
  if(['KeyF','Enter'].includes(k))collect(at)
  if(k==='KeyR')collect(-1)
  if(k==='Tab')close()
 }
}
