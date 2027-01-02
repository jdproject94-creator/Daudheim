import {studioMode} from './field-cinema.js'
import {study} from './front-study.js'
import {formatClock} from './display-units.js'
import {crossing} from './threshold.js'
import {assignKit} from './lineage.js'
import {prepareFigure} from './figure-loader.js'
import {listSaves} from './vault.js'
import {receive} from './orders.js'
import {stackIds} from './gear.js'
import {guns} from './arsenal.js'
import {slotsFor} from './hotbar.js'
import {fresh,stats,use} from './gear.js'

export function createDeployment({
  app,benchmark,metrics,selectFront,$,canvas,overlay,sound,cfg,award,
  onLoot,checkpoint,beginScene,finish,input,joystick,notify,slotted,
  fallFrame,handoff,drawVitals,draw,clear,mouse,capture,unlock,show
}){
 function prepare(){
  return app.loadPromise??=Promise.all([import('./game.js'),import('./pda.js'),import('./bulletin.js')])
   .then(([world,pda,book])=>{
    app.terminal=pda.terminal;app.refreshTerminal=pda.refreshTerminal;app.contracts=pda.contracts;app.fieldNotice=book.fieldNotice
    return world
   }).catch(e=>{app.loadPromise=null;throw e})
 }
 function progress(value,label){
  const n=Math.round(value)
  $('loadStage').textContent=label
  $('loadPercent').textContent=n+'%'
  $('loadTrack').setAttribute('aria-valuenow',n)
  $('loadBar').style.transform='scaleX('+(n/100)+')'
  // Let the browser paint before starting the next batch on the main thread.
  return new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)))
 }
 function gateHUD(hidden){
  clear()
  $('hud').hidden=hidden||app.mode!=='play'
  if(hidden)$('crossing').hidden=true
 }
 function crossed(){gateHUD(false);checkpoint();crossing($('crossing'),app.p);metrics?.finish()}
 async function loadPit(build){
  $('loading').classList.add('passage')
  $('loadPlace').textContent='Messel Pit'
  $('loadHint').textContent='Field tapes can be handed in at the intake trailer.'
  show('loading')
  try{
   await build()
   await progress(100,'Ready')
   show('play');crossed()
  }catch(error){
   console.error(error)
   metrics?.finish(false)
   show('play');notify('Could not load Messel Pit. Try the crossing again.')
  }finally{$('loading').classList.remove('passage')}
 }
 async function deploy(slot,clean=false,draft=null){
  if(app.mode==='loading')return
  if(study&&slot){notify('Open the main game to load a save.');return}
  const retry=app.mode==='dead'
  const slots=listSaves()
  const resume=clean?null:slot?slots.find(s=>s.slot===slot):slots[0]
  if(!draft&&!resume&&!slot){app.creatorBack=app.mode==='menu'||(app.mode==='restart'&&app.fromSaves==='menu')?'menu':'saves';app.freshRun=clean;show('creator');return}
  if(slot&&!resume){notify('Save not found');return}
  // Edits made on the title screen are staged for Continue only. Opening
  // the loadout does not write an autosave or modify a manual checkpoint.
  if(!slot&&resume&&resume.stamp===app.preparedKit){
   Object.assign(resume.data,{gear:app.p.gear,hoodDown:app.p.hoodDown,gun:app.p.gun,bag:app.p.bag,st:app.p.st,mounts:app.p.mounts,mag:app.p.mag,hotbar:slotsFor(app.p),positions:app.p.positions,...Object.fromEntries(stackIds.map(k=>[k,app.p[k]]))})
  }
  app.preparedKit=0
  if(!draft&&app.mode!=='menu'||resume||clean){app.p=fresh();stats(app.p)}
  if(draft){assignKit(app.p,draft);stats(app.p)}
  app.session=false;app.autoWarn=false
  $('notices').replaceChildren();award.reset()
  const locationName=resume?.location&&resume.location!=='Daudheim'?resume.location.replace(/Eighth Horn/g,'Ninth Horn'):'The valley'
  const studyQuery=study&&new URLSearchParams(location.search)
  $('loadPlace').textContent=study?(studyQuery.has('reach')?'The valley':studyQuery.has('bank')?'Dornwald':'The Tor'):resume?locationName:'The Ninth Horn'
  $('loadHint').textContent=study?'Use [ and ] to change the weather.':'Stay still and crouch beside a campfire to recover health.'
  metrics?.start(app.game?'Warm deployment':'Cold deployment')
  show('loading');if(!study&&(!studioMode||resume))capture()
  try{
   const region=studyQuery&&studyQuery.has('reach')?await import('./field-views.js'):null
   const shot=region?.views.find(v=>v.id===studyQuery.get('reach'))
   if(shot)$('loadPlace').textContent=shot.name
   await progress(2,'Opening the field kit')
   const audio=Promise.allSettled([sound.primeWard(),sound.primeStK(),sound.primeField(),sound.primeStorm(),sound.primeStray(),sound.primeBarrow(),
    sound.primeBoar(),sound.primeDeer(),sound.primeKbp(),sound.primeTalon()])
   const {createGame,prepareArmory,prepareCast,prepareBarrows,playPointer}=await prepare()
   await progress(5,'Loading weapons and characters')
   const equipped=resume?.data?.gear||app.p.gear
   await Promise.all([prepareBarrows(),prepareCast(),prepareFigure(),prepareArmory(...[equipped.val,equipped.second,equipped.pm].map(x=>x?.split('~')[0]))])
   await sound.prepareClips(f=>progress(7+5*f,'Preparing field sounds'))
   if(!app.game)app.game=await createGame(canvas,cfg,sound,{metrics,benchmark,mouseSource:mouse.source,checkpoint,notify,draw,loadPit,crossed,gateHUD,end:show,fall:fallFrame,handoff,slotted,scene:beginScene,finish,award,onLoot},progress)
   app.controls??=playPointer({canvas,stick:$('stick'),joystick,game:app.game,input,player:()=>app.p,
    playing:()=>app.mode==='play'&&!app.viewChanging&&!document.hidden,locked:()=>app.locked,capture,pending:mouse.pending,sound,orbitKey:()=>app.orbitHeld,orbitMouse:()=>cfg.hotkeys?.MouseMiddle==='MouseMiddle'})
   await progress(80,resume?'Restoring the expedition':'Placing patrols')
   await app.game.reset(app.p,retry,resume,slots.some(s=>s.data?.cacheState?.muleRead))
   if(study){
    app.game.skip()
    Object.assign(app.p,{x:.42,z:8,y:0,vy:0,yaw:-2.97,pitch:.13,elapsed:708})
    const query=studyQuery
    if(query.has('north'))Object.assign(app.p,{yaw:.014,pitch:.17})
    if(query.has('bank'))Object.assign(app.p,{x:492,z:-205,y:0,yaw:-2.14,pitch:-.1})
    if(shot)Object.assign(app.p,region.fieldEntry(shot.id))
    if(query.has('night')){app.p.elapsed=2210;if(!shot)app.p.pitch=.34}
    if(query.has('talon')){receive(app.p,'val');receive(app.p,'ammo',80);use(app.p,'val','val');app.p.mag.val=guns.val.cap}
    if(query.has('kbp')){
     app.p.gun='pm';app.p.mag.pm=query.has('empty')?0:guns.pm.cap;app.p.rounds=Math.max(52,app.p.rounds)
    }
    if(query.has('bow')){receive(app.p,'bow');receive(app.p,'arrows',20);use(app.p,'bow','val')}
    if(query.has('deer'))Object.assign(app.p,{x:-73,z:99.5,yaw:-.153,pitch:.024,crouch:true,stance:1})
    if(query.has('gazebo'))Object.assign(app.p,{x:3.62,z:22.73,yaw:-.255,pitch:-.11,elapsed:query.has('night')?2210:358})
    if(query.has('horn'))Object.assign(app.p,{x:10.6,z:25.58,yaw:1.5708,pitch:-.63})
    if(query.has('hall'))Object.assign(app.p,{x:-13.37,z:20.3,yaw:1.57,pitch:-.09})
    if(query.has('wunder')||query.has('undr'))Object.assign(app.p,{x:143.306,z:-1.097,yaw:1.047,pitch:.375})
    if(query.has('torch'))app.p.lit=true
    selectFront(app.p)
   }
   await progress(84,'Preparing equipment')
   drawVitals(app.p)
   await app.game.ready()
   // Slow or missing sound files use the cached procedural bank.
   // Leave the existing fallback cues available if a sample request stalls.
   await Promise.race([audio,new Promise(done=>setTimeout(done,5000))])
   await progress(100,'Ready')
   app.session=true;app.lastSave=performance.now();show('play');metrics?.finish()
   if(resume){notify('Resumed   /   '+app.p.climate.date+'  ·  '+formatClock(app.p.climate.clock));checkpoint()}
  }catch(err){
   metrics?.finish(false)
   // A driver reset can interrupt a shader query before the loss event is
   // dispatched. Let the existing restoration handler restart that load.
   if(canvas.getContext('webgl2')?.isContextLost()){
    $('loadStage').textContent='Waiting for graphics recovery'
    return
   }
   console.error(err);unlock();show('menu')
   overlay.hidden=false;overlay.innerHTML='<section class="panel stopped"><header><h2>Couldn’t load Daudheim</h2></header><div><p></p><button data-do="menu" class="secondary">Back</button></div></section>'
   overlay.querySelector('p').textContent=err.message+' · Enable WebGL 2 and hardware acceleration in your browser, then reload to try again.'
  }
 }
 return {deploy}
}
