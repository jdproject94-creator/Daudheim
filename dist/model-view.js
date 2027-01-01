import {wunderViewerId} from './wunder-names.js'
import {audition} from './inspect-audio.js'
import {stairClips} from './patrol-clips.js'
import {cast} from './inspect-cast.js'
import {arms} from './inspect-arms.js'
import {fauna} from './inspect-fauna.js'
import {props} from './inspect-world.js'
import {createStage} from './model-stage.js'

export const catalog=[...cast,...arms,...fauna,...props]
const groups=['All','NPCs','Weapons','Monsters','Wildlife','Equipment','World','Artifacts','Wunders']
const glyphs={
 speaker:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
 menu:'M4 12h16M11 5l-7 7 7 7',
 list:'M3 5h2m3 0h13M3 12h2m3 0h13M3 19h2m3 0h13',
 lens:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 wire:'M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10M12 2v10M2 17l10-5 10 5',
 spin:'M16 16c3.6-.9 6-2.4 6-5s-4.5-5-10-5S2 8.2 2 11s4 5 10 5m-4-4 4 4-4 4',
 fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 8h8v8H8z',
 eye:'M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12Zm14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 play:'M6 3v18l14-9z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',
 prev:'M6 5v14m12-14L9 12l9 7z',next:'M18 5v14M6 5l9 7-9 7z',
 less:'M5 12h14',more:'M5 12h14M12 5v14',down:'m6 9 6 6 6-6'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyphs[k]+'"/></svg>'
const button=(id,g,label,text='')=>'<button type="button" id="mv-'+id+'" title="'+label+'" aria-label="'+label+'">'+icon(g)+text+'</button>'
const serial=entry=>String(catalog.indexOf(entry)+1).padStart(3,'0')
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/ø/g,'o').replace(/[^a-z0-9]/g,'')
function markup(){
 return `<div class="mv-top">
  <div class="mv-brand"><img src="mark.svg?v=blade2" alt="">Model viewer</div>
  <div id="mv-groups" aria-label="Model categories">${groups.map(g=>'<button data-group="'+g+'">'+g+'</button>').join('')}</div>
  ${button('exit','menu','Main menu','Main menu <kbd>Esc</kbd>')}
 </div>
 <div class="mv-body">
  <button id="mv-curtain" aria-label="Close list"></button>
  <aside class="mv-side">
   <label class="mv-find">${icon('search')}<input id="mv-search" type="search" autocomplete="off" placeholder="Search all models" aria-label="Search all models"><kbd>/</kbd></label>
   <div class="mv-count"><span id="mv-group">All</span><span id="mv-count"></span></div>
   <div id="mv-list" role="group" aria-label="Models"></div>
  </aside>
  <div class="mv-work">
   <div class="mv-stage">
    <canvas id="mv-canvas" tabindex="0" aria-label="Drag to rotate the model. Scroll to zoom. Hold the right mouse button and drag to pan."></canvas>
    <div class="mv-info"><div class="mv-code" id="mv-code"></div><h2 id="mv-name"></h2><div id="mv-detail"></div></div>
    <div class="mv-tools">
     ${button('browse','list','Browse models','Browse')}
     <label title="Lighting">${icon('sun')}<select id="mv-light" aria-label="Lighting"><option>Studio</option><option>Dusk</option><option>Neutral</option></select>${icon('down')}</label>
     ${button('sound','speaker','Weapon sound','<span>Sound</span>')}
     ${button('wire','wire','Wireframe (W)','<span>Wireframe</span>')}
     ${button('save','lens','Save this view as a PNG')}
    </div>
    <div class="mv-ruler"></div>
    <div class="mv-orbit">
     ${button('spin','spin','Auto-rotate (T)')}
     ${button('reset','fit','Reset view (R)')}
     ${button('in','more','Zoom in')}
     ${button('out','less','Zoom out')}
    </div>
    <div class="mv-notes"><span id="mv-mesh"></span><span id="mv-help">Drag to rotate &nbsp; · &nbsp; Scroll to zoom &nbsp; · &nbsp; Right-click and drag to pan</span><span id="mv-zoom"></span></div>
    <div id="mv-msg" role="status" hidden></div>
   </div>
   <div class="mv-deck" hidden>
    <div class="mv-clips"><div id="mv-actions" role="group" aria-label="Poses and actions"></div><label id="mv-pick">Pose<select id="mv-clip" aria-label="Select pose or action"></select>${icon('down')}</label>${button('fp','eye','First person (F)','First person')}
     <label id="mv-angle-pick" hidden>View<select id="mv-angle" aria-label="Camera view"></select>${icon('down')}</label>
    </div>
    <div id="mv-markers" hidden role="group" aria-label="Pause at an animation stage"></div>
    <div id="mv-seek">
     ${button('play','pause','Pause (Space)')}
     ${button('prev','prev','Step back (comma)')}${button('next','next','Step forward (period)')}
     <span id="mv-time"></span>
     <input type="range" min="0" max="10000" value="0" aria-label="Animation time" id="mv-slider">
     <span id="mv-end"></span>
     <label title="Playback speed"><select id="mv-rate" aria-label="Playback speed">${[.1,.25,.5,1,1.5,2].map(r=>'<option value="'+r+'" '+(r===1?'selected':'')+'>'+r+'×</option>').join('')}</select>${icon('down')}</label>
    </div>
   </div>
  </div>
 </div>`
}
export function openViewer(host,back,initial,sound){
 host.innerHTML=markup()
 host.className=''
 const $=id=>host.querySelector('#mv-'+id)
 const deck=host.querySelector('.mv-deck'),canvas=$('canvas'),stage=createStage(canvas)
 const controller=new AbortController(),cache=new Map(),points=new Map()
 function on(el,ev,fn,options={}){el.addEventListener(ev,fn,{signal:controller.signal,...options})}
 let group='All',shown=catalog,selected,model,clip,duration=0,time=0,playing=false,spin=false,wire=false
 let ticket=0,searchDelay,raf,last=performance.now(),dirty=true,dead=false
 const pressed=(id,flag)=>$(id).setAttribute('aria-pressed',String(flag))
 let audible=false,ready=false,hold=0,angle,marker=-1,markers,audioRevision=0
 function stopPreviewSounds(){
  sound.stopCrow?.();sound.stopStray?.();sound.stopBarrow?.();sound.stopDeer?.();sound.stopBoar?.();sound.stopTalon?.();sound.stopKbp?.()
 }
 const faunaAudio={crow:['Crow',()=>sound.primeCrow()],dog:['Corpse Hound',()=>sound.primeStray()],boar:['Boar',()=>sound.primeBoar()],'red-deer':['Deer',()=>sound.primeDeer()]}
 function previewAudio(on){
  const revision=++audioRevision
  if(audible&&!on)stopPreviewSounds()
  audible=on
  ready=false
  pressed('sound',on)
  const animal=faunaAudio[selected?.id]
  const undead=selected?.id.startsWith('barrow-')
  const name=animal?animal[0]+' sounds':undead?'Barrow sounds':'Weapon sound'
  $('sound').setAttribute('aria-label',name)
  $('sound').title=(on?'Mute ':'Enable ')+name.toLowerCase()
  sound?.scene(on||animal||undead?'audition':'menu')
  if(!on)return
  sound.unlock()
  const sidearm=selected?.id==='gun-pm'
  const crowPlaying=selected?.id==='crow'&&playing
  const loaded=selected?.id==='gun-wardbore'?sound.primeWard():sidearm?sound.primeKbp():selected?.id==='gun-val'?sound.primeTalon():selected?.id==='gun-bow'?null:animal?animal[1]():undead?sound.primeBarrow():sound.primeStK()
  Promise.resolve(loaded).then(()=>{
   if(dead||revision!==audioRevision)return
   ready=true
   if(crowPlaying&&!playing)return
   if(duration){
    seek(0)
    if(animal||undead||sidearm||selected?.id==='gun-val'||selected?.id==='gun-wardbore')play(true)
   }
  }).catch(()=>{
   if(dead||revision!==audioRevision)return
   previewAudio(false)
   $('sound').title='Sound unavailable. Try again.'
  })
 }
 $('sound').hidden=true
 function notice(msg){
  $('msg').textContent=msg||''
  $('msg').hidden=!msg
 }
 function drawList(){
  const query=normalize($('search').value)
  shown=catalog.filter(e=>(group==='All'||e.group===group)&&normalize([serial(e),e.name,e.detail,e.group,e.id,e.keywords||''].join(' ')).includes(query))
  for(const b of $('groups').children)b.setAttribute('aria-pressed',String(b.dataset.group===group))
  $('group').textContent=query?'Matches':group==='All'?'All models':group
  $('count').textContent=shown.length+' / '+catalog.length
  $('list').replaceChildren()
  for(const entry of shown){
   const b=document.createElement('button')
   b.dataset.index=catalog.indexOf(entry)
   b.innerHTML='<small>'+serial(entry)+'</small><span><strong></strong><small></small></span>'
   b.querySelector('strong').textContent=entry.name
   b.querySelector('span small').textContent=entry.detail
   b.setAttribute('aria-pressed',String(entry===selected))
   $('list').append(b)
  }
  if(!shown.length)$('list').innerHTML='<div class="mv-empty">No matching models.<button id="mv-clear">Clear search</button></div>'
  $('list').scrollTop=0
 }
 function browse(open){host.classList.toggle('mv-open',open);$('browse').setAttribute('aria-expanded',String(open))}
 function filter(next){
  group=next;$('search').value='';drawList()
  select(shown[0]);browse(true)
 }
 function syncView(){
  const pov=stage.fpv
  pressed('fp',pov);pressed('spin',spin);pressed('wire',wire)
  host.classList.toggle('mv-first',pov)
  $('help').hidden=pov
  $('zoom').textContent=pov?'First person':stage.zoomLevel.toFixed(2)+'×'
  dirty=true
 }
 function setAngle(name){
  angle=name
  spin=false
  $('angle').value=angle
  model.views[clip]=model.camera(clip,angle)
  stage.reset();stage.resize();syncView()
 }
 function bindMarkers(){
  marker=-1
  markers=model.markers?.[clip]
  $('markers').hidden=!markers
  $('markers').replaceChildren()
  if(markers)for(const [i,[label]] of markers.entries()){
   const b=document.createElement('button')
   b.type='button'
   b.dataset.stage=i
   b.textContent=label
   b.title='Pause at '+label.toLowerCase()
   $('markers').append(b)
  }
 }
 function play(enabled){
  playing=enabled&&duration>0
  if(!playing&&audible&&selected?.id==='crow')sound.stopCrow?.()
  if(!playing&&audible&&selected?.id==='boar')sound.stopBoar?.()
  if(playing&&time===duration)seek(0)
  $('play').innerHTML=icon(playing?'pause':'play')
  $('play').title=playing?'Pause (Space)':'Play (Space)'
  $('play').setAttribute('aria-label',$('play').title)
  last=performance.now()
 }
 function seek(t){
  hold=0
  time=Math.min(duration,Math.max(0,t))
  if(duration){
   const fraction=time/duration
   if(markers){
    let k=0
    while(k+1<markers.length&&fraction>=(markers[k][1]+markers[k+1][1])/2)k++
    if(time===duration)k=0
    if(k!==marker){
     marker=k
     for(const b of $('markers').children)b.setAttribute('aria-pressed',String(Number(b.dataset.stage)===k))
    }
   }
   $('time').textContent=time.toFixed(2)+'s'
   $('slider').value=Math.round(fraction*10000)
   $('slider').style.setProperty('--progress',fraction*100+'%')
   $('slider').setAttribute('aria-valuetext',time.toFixed(2)+' seconds')
  }
  dirty=true
 }
 function fail(e){
  console.error('Model viewer',selected.id,clip,e)
  model=null;stage.remove();play(false);spin=false;syncView()
  deck.hidden=true;notice('This model didn’t load. Select it to try again.')
 }
 function setClip(next){
  if(audible&&model.audition)stopPreviewSounds()
  if(model.camera)model.views[next]=model.camera(next,angle)
  if(model.views?.[next]?.yaw!=null)spin=false
  clip=next;duration=model.clips?.[clip]||0
  try{
   const triangles=stage.show(model,clip)
   $('mesh').textContent=triangles.toLocaleString('en-US')+' triangles'
   $('seek').hidden=!duration
   $('end').textContent=duration.toFixed(2)+'s'
   for(const b of $('actions').children)b.setAttribute('aria-pressed',String(b.textContent===clip))
   $('clip').value=next
   $('fp').hidden=!model.firstPerson
   deck.hidden=!model.clips||(!duration&&Object.keys(model.clips).length<=1&&!model.firstPerson)
   bindMarkers();seek(0);play(!!duration);syncView()
  }catch(err){fail(err)}
 }
 async function select(entry,initialView){
  if(!entry)return
  clearTimeout(searchDelay)
  const rev=++ticket
  selected=entry
  host.classList.toggle('mv-stray',!!faunaAudio[entry.id]||entry.id.startsWith('barrow-'))
  $('sound').hidden=!sound||entry.id!=='gun-val'&&entry.id!=='gun-pm'&&entry.id!=='gun-stk47'&&entry.id!=='gun-wardbore'&&entry.id!=='gun-bow'&&!faunaAudio[entry.id]&&!entry.id.startsWith('barrow-')
  previewAudio(false)
  $('sound').disabled=true
  for(const b of $('list').querySelectorAll('[data-index]')){
   const active=catalog[b.dataset.index]===entry
   b.setAttribute('aria-pressed',String(active))
   if(active)b.scrollIntoView({block:'nearest'})
  }
  $('code').textContent=entry.group+'   /   '+serial(entry)
  $('name').textContent=entry.name
  $('detail').textContent=entry.detail
  $('mesh').textContent=''
  notice('Loading model…')
  model=null;spin=false;play(false);stage.remove();syncView();deck.hidden=true
  try{
   const item=cache.get(entry)||await entry.create()
   // A load completed after exit or reselection. This rig never reached
   // the viewer cache, so normal stage teardown cannot release it.
   if(dead||rev!==ticket){item.dispose?.();return}
   const tross=entry.id==='npc-trossmen'
   if((tross||entry.id==='npc-field-operatives')&&!item.views){
    item.views={
     Helmet:{at:[0,1.596,.048],distance:1.22,yaw:-.26,pitch:.04},
     ...tross?{}:{Respirator:{at:[0,1.596,.048],distance:1.22,yaw:-.26,pitch:.04}},
     Harness:{at:[0,1.216,.10],distance:1.96,yaw:-.32,pitch:.09},
     Hands:{at:[-.012,1.065,.395],distance:1.24,aspect:1.27,yaw:-.135,pitch:.065},
     Pack:{at:[0,1.314,-.09],distance:2.42,yaw:Math.PI-.36,pitch:.095},
     Trousers:{at:[0,.721,0],distance:1.49,aspect:.79,yaw:Math.PI,pitch:.005},
     Boots:{at:[0,.374,.04],distance:2.10,yaw:.53,pitch:.17}
    }
    if(tross){
     item.views.Helmet={at:[0,1.621,.037],distance:1.02,aspect:.93,yaw:-.33,pitch:.065}
     item.views.Pack={at:[0,1.16,-.125],distance:2.1,aspect:.86,yaw:Math.PI-.23,pitch:.115}
     Object.assign(item.views,{
      Front:{at:[0,.91,.01],distance:3.86,aspect:.62,yaw:0,pitch:.016},
      Left:{at:[0,.91,.035],distance:3.86,aspect:.6,yaw:-Math.PI/2,pitch:.016},
      Back:{at:[0,.91,0],distance:3.86,aspect:.58,yaw:Math.PI,pitch:.016},
      Right:{at:[0,.91,.035],distance:3.86,aspect:.6,yaw:Math.PI/2,pitch:.016}
     })
    }
    item.yaw=-.1;item.pitch=.06;item.groundY=0
    for(const key of Object.keys(item.views))item.clips[key]=0
    // Neutral, stable review angles. Keep all animated clip durations.
    Object.assign(item.views,{
     Walk:{at:[.055,.935,.045],distance:4.25,aspect:.71,yaw:-.71,pitch:.045},
     Crouch:{at:[.08,.926,.13],distance:4.23,aspect:.85,yaw:-.97,pitch:.04},
     'Crouched aim':{at:[.11,.692,.235],distance:3.12,aspect:1.04,yaw:-1.05,pitch:.055},
     'Crouch walk':{at:[.11,.79,.215],distance:3.52,aspect:.99,yaw:-.98,pitch:.045}
    })
   }
   for(const name of Object.keys(stairClips))if(item.clips?.[name]){
    item.views??={}
    // Look uphill from below the riser, so the nearer nosing cannot
    // hide the planted foot. Reverse the orbit when descending.
    const angle=name==='Stairs up'?{yaw:-1.90,pitch:.306}:{yaw:-1.18,pitch:.18}
    item.views[name]=entry.group==='NPCs'
     ?{at:[.06,.89,.079],distance:4.95,aspect:.84,...angle}:angle
   }
   cache.set(entry,item)
   model=item
   $('sound').disabled=false
   $('angle-pick').hidden=!item.angles
   if(item.angles){
    $('angle').replaceChildren(...item.angles.map(name=>new Option(name,name)))
    angle=item.angles[0]
   }
   $('actions').replaceChildren();$('clip').replaceChildren()
   for(const label of Object.keys(item.clips||{})){
    const b=document.createElement('button')
    b.textContent=label;$('actions').append(b);$('clip').add(new Option(label,label))
   }
   const poses=Object.keys(item.clips||{})
   notice();setClip(poses.includes(initialView)?initialView:poses[0]||'Still')
  }catch(e){if(!dead&&rev===ticket)fail(e)}
 }
 function step(by){
  if(!duration)return
  play(false);seek(time+by/30)
 }
 function reset(){spin=false;stage.reset();syncView()}
 function first(){
  if(!model?.firstPerson)return
  if(!stage.fpv&&model.orbitOnly?.includes(clip)){
   setClip(Object.keys(model.clips).find(c=>!model.orbitOnly.includes(c)))
   if(!model)return
  }
  spin=false;stage.first(!stage.fpv);syncView()
 }
 function zoom(n){stage.zoom(n);syncView()}
 function capture(){
  if(!model)return
  stage.render(time)
  const filename=['daudheim',selected.id,clip.replaceAll(' ','-').toLowerCase(),stage.fpv?'fp':'orbit',Math.round(time*1000)+'ms'].join('-')+'.png'
  canvas.toBlob(blob=>{
   if(!blob||dead)return
   const link=document.createElement('a')
   link.download=filename;link.href=URL.createObjectURL(blob);link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),15000)
  })
 }
 const commands={
  sound:()=>previewAudio(!audible),exit:back,browse:()=>browse(true),curtain:()=>browse(false),clear:()=>{$('search').value='';drawList();$('search').focus()},
  wire:()=>{wire=!wire;stage.wire(wire);syncView()},reset,fp:first,save:capture,
  spin:()=>{stage.first(false);spin=!spin;syncView()},
  in:()=>zoom(1.25),out:()=>zoom(.8),play:()=>play(!playing),prev:()=>step(-1),next:()=>step(1)
 }
 on(host,'click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  e.stopPropagation()
  if(b.dataset.group)filter(b.dataset.group)
  else if(b.dataset.index){browse(false);select(catalog[b.dataset.index])}
  else if(b.parentElement===$('actions'))setClip(b.textContent)
  else if(b.parentElement===$('markers')){
   play(false)
   if(audible)stopPreviewSounds()
   seek(duration*markers[Number(b.dataset.stage)][1])
  }
  else commands[b.id.slice(3)]?.()
 })
 on($('search'),'input',()=>{
  group='All';drawList()
  clearTimeout(searchDelay)
  if(shown.length&&!shown.includes(selected))searchDelay=setTimeout(()=>select(shown[0]),165)
 })
 on($('clip'),'change',()=>{setClip($('clip').value);$('clip').blur()})
 on($('light'),'change',()=>{stage.light($('light').value);dirty=true;$('light').blur()})
 on($('angle'),'change',()=>{setAngle($('angle').value);$('angle').blur()})
 on($('rate'),'change',()=>$('rate').blur())
 on($('slider'),'input',()=>{play(false);seek(duration*Number($('slider').value)/10000)})
 const keys={Space:'play',Comma:'prev',Period:'next',KeyW:'wire',KeyR:'reset',KeyF:'fp',KeyT:'spin',Equal:'in',Minus:'out'}
 on(window,'keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT')return
  if(e.target===$('search')){
   if(e.code==='Enter'&&shown.length){select(shown[0]);browse(false);canvas.focus()}
   return
  }
  if(e.code==='Slash'){e.preventDefault();browse(true);$('search').focus();return}
  if(e.code==='ArrowUp'||e.code==='ArrowDown'){
   if(e.target===$('slider')||!shown.length)return
   e.preventDefault()
   const i=shown.indexOf(selected),delta=e.code==='ArrowDown'?1:-1
   select(shown[(i+delta+shown.length)%shown.length]);return
  }
  if(keys[e.code]){
   e.preventDefault()
   if(!e.repeat||['Comma','Period','Equal','Minus'].includes(e.code))commands[keys[e.code]]()
  }
 })
 on(canvas,'wheel',e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*Math.min(.32,Math.abs(e.deltaY)*(e.deltaMode?.035:.0015))))},{passive:false})
 on(canvas,'dblclick',reset)
 on(canvas,'pointerdown',e=>{
  if(stage.fpv)return
  canvas.setPointerCapture(e.pointerId)
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  spin=false;syncView()
 })
 function pinch(){
  const [a,b]=points.values()
  return Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))
 }
 on(canvas,'pointermove',e=>{
  const p=points.get(e.pointerId)
  if(!p)return
  const d=points.size===2?pinch():0,x=e.clientX-p.x,y=e.clientY-p.y
  p.x=e.clientX;p.y=e.clientY
  if(d){zoom(pinch()/d);stage.drag(x*.5,y*.5,true)}
  else stage.drag(x,y,e.shiftKey||e.buttons!==1)
  dirty=true
 })
 on(canvas,'lostpointercapture',e=>points.delete(e.pointerId))
 const observer=new ResizeObserver(()=>{stage.resize();dirty=true})
 observer.observe(canvas)
 function frame(now){
  if(dead)return
  const dt=Math.min(.12,Math.max(0,(now-last)*.001));last=now
  if(playing){
   const delta=dt*Number($('rate').value),rest=model.rest?.[clip]
   if(hold>0){
    hold-=delta
    if(hold<=0)seek(0)
   }else{
    const next=rest?Math.min(duration,time+delta):(time+delta)%duration
    if(audible&&ready&&next!==time&&!document.hidden){
     if(model.audition)model.audition(sound,clip,duration,time,next,now)
     else audition(sound,clip,duration,time,next)
    }
    seek(next)
    if(rest&&next===duration)hold=rest
   }
  }
  if(spin){stage.drag(dt*50,0,false);dirty=true}
  if(dirty){
   dirty=false
   try{stage.render(time,playing?dt:0)}catch(e){if(model)fail(e);else console.error(e)}
  }
  raf=requestAnimationFrame(frame)
 }
 const legacy=initial==='npc-seekers'||initial==='npc-trossman'
 initial=wunderViewerId(initial)
 const requested=catalog.find(entry=>entry.id===(legacy?'npc-trossmen':initial==='sp-talon'?'gun-val':initial==='kbp-9'?'gun-pm':initial==='shambler'?'barrow-sword':initial))
 if(requested?.group==='Wunders')group='Wunders'
 drawList()
 const params=new URLSearchParams(location.search)
 const view=requested?params.get('view'):null
 // A slow-motion review link starts at one of the existing playback rates.
 if(view&&Array.from($('rate').options).some(o=>o.value===params.get('rate')))$('rate').value=params.get('rate')
 select(requested||catalog[0],view).then(()=>{
  if(!dead&&requested&&selected===requested&&model?.firstPerson&&!model.orbitOnly?.includes(clip)&&params.get('camera')==='first'){
   first()
  }else if(!dead&&requested&&selected===requested&&model&&!model.views?.[clip]&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   spin=true;syncView()
  }
 })
 canvas.focus({preventScroll:true});raf=requestAnimationFrame(frame)
 return {destroy(){
  if(audible||faunaAudio[selected?.id]||selected?.id.startsWith('barrow-')){selected=null;previewAudio(false)}
  dead=true;clearTimeout(searchDelay);controller.abort();observer.disconnect();cancelAnimationFrame(raf)
  stage.destroy()
  for(const entry of cache.values())entry.dispose?.()
  cache.clear()
 }}
}
