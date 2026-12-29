import {wireHotkeys} from './hotkey-page.js'
import {normalizeHotkeys,commandKey,gameplayKey,slotActions} from './hotkeys.js'
import {hint} from './key-hints.js'
import {inertiaMode} from './inertia-presets.js'
import {WORLD_FOV} from './viewmodel.js'
import {handIn} from './road-news.js'
import {handSurvey} from './survey-intake.js'
import {artifacts} from './salvage-types.js'
import {leads} from './dispatches.js'
import {mouseCapture} from './mouse-capture.js'
import {swapLight} from './swap-timing.js'
import {studioMode} from './field-cinema.js'
import {authorMode} from './field-tools.js'
import {simulationDelta,framePacer,frameLimits,autoDue} from './frame-budget.js'
const benchmark=new URLSearchParams(location.search).get('benchmark')==='1'
 ?(await import('./frame-test.js')).installFrameTest():null
const metrics=new URLSearchParams(location.search).get('profile')==='1'
 ?(await import('./play-metrics.js')).installProfiler():null
import {camMeter} from './cam-hud.js'
import {crossingHint,crossingNotice} from './briefing.js'
import {intakeScreen,reviewTape} from './intake.js'
import {gapToStone} from './monument.js'
import {registerTime,legalText} from './registry.js'
import {broker} from './sector.js'
import './title.js'
import './orum.js'
import {study,frontPicker} from './front-study.js'
const selectFront=study?frontPicker():null
import {displayDefaults,assignDisplayUnit,setDisplayUnits,formatClock,formatTemperature} from './display-units.js'
import {entryLifetime,showEntry} from './field-log.js'
import {forecastDial} from './weather-dial.js'
import {gossip} from './voices.js'
let fieldNotice,terminal,contracts
import {record,crossing,archiveSize,sampleLog,fossilEntry} from './threshold.js'
let leaf=0
import {compassLoot} from './bearings.js'
import {scenePortrait,observe,outstanding,settle,receipt} from './contacts.js'
import {lockerWindow} from './locker.js'
import {identity,assignKit,portraitName} from './lineage.js'
import {hideFigure,showFigure,prepareFigure} from './figure-loader.js'
import {creator} from './creator.js'
import {lootWindow,signals} from './salvage.js'
import {listSaves,writeSave,saveMenu} from './vault.js'
import {openOptions,closeOptions,dismissOutside,handleOptions} from './pack-actions.js'
import {discard} from './drop.js'
import {sleepView,market,sellJunk} from './exchange.js'
import {finances,rep,eatBeforeRest,byId,trade,learn,service,receive,fit} from './orders.js'
import {cycleStkMode} from './stk-cycle.js'
import {mount,compatible,fittings,spec,base} from './rig.js'
import {arrange,stackIds,restoreReserves,canteenLevel} from './gear.js'
import {guns} from './arsenal.js'
import {assignSlot,cycleSlot,drawSlot,slotsFor,readBar,consumable,provisions,implementsById} from './hotbar.js'
import {hotbarHUD} from './hotbar-view.js'
import {beltVisibility} from './belt-visibility.js'
import {thermalRelief} from './thermal.js'
import {fieldVitals} from './field-vitals.js'
import {insignia} from './allegiances.js'
import {xpNext,itemIcon} from './gear.js'
import {tracks} from './music.js'
import {soundscape} from './sound.js'
import {svg,fresh,stats,inventory,settings,pixelOptions,stopped,use,items} from './gear.js'
import {icon} from './icons.js'
const $=s=>document.getElementById(s),canvas=$('world'),overlay=$('overlay'),sound=soundscape(id=>{
 playing=id
 const name=document.querySelector('#listen span')
 if(name)name.textContent=tracks.find(t=>t.id===id)?.title||tracks[0].title
 const select=$('soundtrack')
 if(select)select.value=id
 reflectAudio()
},reflectAudio)
const lightingModes=['compat','balanced','high']
let playing='',cfg={...displayDefaults,hotkeys:normalizeHotkeys(),inertia:inertiaMode(),lighting:'compat',water:'depth',volume:62,music:70,sense:42,fov:WORLD_FOV,lines:432,softWobble:true,coldPrint:false,fpsLimit:0,exposure:100},stored=62
try{for(const [key,value] of Object.entries(JSON.parse(localStorage.rogueSettings||'{}'))){
 if(key==='hotkeys')cfg.hotkeys=normalizeHotkeys(value)
 else if(Object.hasOwn(displayDefaults,key))assignDisplayUnit(cfg,key,value)
 else if(key==='lighting'){if(lightingModes.includes(value))cfg.lighting=value}
 else if(key==='inertia')cfg.inertia=inertiaMode(value)
 else if(key==='fpsLimit'){if(frameLimits.includes(value))cfg.fpsLimit=value}
 else if(key==='water'){if(value==='depth'||value==='terrain')cfg.water=value}
 else if(key==='softWobble'||key==='coldPrint'){if(typeof value==='boolean')cfg[key]=value}
 else if(Object.hasOwn(cfg,key)&&Number.isFinite(value))cfg[key]=value
}}catch{}
setDisplayUnits(cfg)
wireHotkeys(overlay,cfg,save)
// Keep the river viewer's comparison mode out of persistent settings.
const savedWater=cfg.water
let temporaryWater=study&&new URLSearchParams(location.search).get('shore')==='terrain'
if(temporaryWater)cfg.water='terrain'
let mode='menu',parent='menu',screen='menu',game,p=fresh(),selected=p.gear.val,loadPromise,last=0,locked=false
stats(p)
const belt=$('hotbar'),drawBar=hotbarHUD(belt),beltState=beltVisibility()
const drawTape=camMeter($('fieldCam'),$('tapeEntry'))
const award=signals($('gains'),sound)
let lootKeys=null,lockerPanel=null
function onLoot(v){
 if(!v||!p.hp)return
 checkpoint()
 if(!v.list?.length||p.scene)return
 show('loot')
 lootKeys=lootWindow(overlay,v,p,(o,i)=>{game.takeLoot(o,i);checkpoint()},back)
}
let preparedKit=0
let saves=listSaves(),lastSave=0,session=false,place=null,section='supply',fromSaves='menu',autoWarn=false
function menuInfo(){
 saves=listSaves()
 if(saves[0]?.stamp!==preparedKit||!p.staged)preparedKit=0
 $('startName').textContent=saves.length?'Continue':'New game'
 $('loadSaves').hidden=$('rollHero').hidden=!saves.length
 const d=saves[0]?.data
 $('footerInfo').innerHTML=d?svg('pin')+(d.inMessel?'MESSEL PIT':identity(d.identity).name.toUpperCase())+'<b></b>LV '+d.level+'<b></b>'+d.credits.toLocaleString('en-US'):
  svg('pin')+'THE TOR<b></b>'+formatClock('05:40')+'<b></b>'+svg('rain')+formatTemperature(8)
}
menuInfo()
function checkpoint(slot='auto'){
 if(study)return false
 if(!session||p.opening||!game||p.hp<=0)return false
 lastSave=performance.now()
 const start=metrics&&performance.now()
 const ok=writeSave(slot,game.save())
 if(metrics)metrics.record('Checkpoint',start,ok)
 if(!ok&&(!autoWarn||slot!=='auto')){
  autoWarn=true;notify('Couldn’t save your game. Check your browser’s storage.')
 }
 if(ok&&slot!=='auto'&&slot!=='crossing')notify(slot==='bed'?'Rest checkpoint saved':'Game saved')
 return ok
}
function showInfo(text,title='Field information'){
 show('info')
 overlay.innerHTML='<section class="fieldNote" role="dialog" aria-labelledby="entryTitle"><header>Muninn · Field log<button data-do="back" aria-label="Close">×</button></header><h2 id="entryTitle"></h2><p></p></section>'
 overlay.querySelector('h2').textContent=title
 overlay.querySelector('p').textContent=text
 overlay.querySelector('button').focus({preventScroll:true})
}
function beginScene(title,who,text,point=null,rest=false){
 if(!rest){showInfo(text,title);return}
 clear()
 p.scene={age:0,duration:3,point,rest}
 $('hud').hidden=true
 talk('sceneTitle',title);talk('sceneWho',who);talk('sceneText',text)
 scenePortrait($('storyScene'),who,p,rest)
 $('storyScene').hidden=false
 $('storyScene').classList.toggle('nightCut',rest)
 sound.cue(rest?'cloth':'transfer',.27,.8)
}
function finish(){
 if(!p.scene)return
 const more=p.scene.settle
 p.scene=null;clear()
 $('storyScene').hidden=true;$('hud').hidden=mode!=='play'
 if(more&&mode==='play')askForPayment()
}
let controls
const keys=new Set(),coarse=matchMedia('(pointer:coarse)')
const input={heavy:false,aim:false,fire:false,tap:false,jump:false,forward:0,right:0,crouch:false,run:false}
let altFire=false,tab='map',resizeMap
let joystick={x:0,y:0},touchAim=false,prevAmmo='',prevPrompt=''
const talk=(id,text)=>{if($(id).textContent!==String(text))$(id).textContent=text}
function save(){
 if(cfg.volume)stored=cfg.volume
 sound.volume(cfg.volume/100)
 sound.music(cfg.music/100)
 reflectAudio()
 const b=document.querySelector('[data-do=audio]')
 b.innerHTML=svg(cfg.volume?'audio':'mute');b.setAttribute('aria-label',cfg.volume?'Mute audio':'Enable audio')
 try{localStorage.rogueSettings=JSON.stringify(temporaryWater?{...cfg,water:savedWater}:cfg)}catch{return false}
}
function reflectAudio(){
 const control=$('listen'),enabled=!!(cfg.volume&&cfg.music&&sound.running())
 control.classList.toggle('audible',enabled&&!!playing)
 control.setAttribute('aria-label',enabled?'Pause title music':'Play title music')
 control.title=(enabled?'Pause ':'Play ')+control.querySelector('span').textContent
}
function wakeAudio(){
 sound.unlock()
 reflectAudio()
}
// Start decoding and request playback at page load. A suspended context
// can still decode and queue the first note, ready for the first gesture.
save()
if(cfg.music&&cfg.volume)wakeAudio()
for(const event of ['pointerdown','keydown','touchend'])window.addEventListener(event,e=>{
 if(!sound.running()&&!(e.target instanceof Element&&e.target.closest('#listen')))wakeAudio()
},{capture:true,passive:true})
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&cfg.music&&cfg.volume&&!sound.running())wakeAudio()
})
function compass(){
 let s=''
 const names=['N','NE','E','SE','S','SW','W','NW']
 for(let i=-24;i<=48;i++){
  const label=i%3===0?names[(i/3+8)%8]:''
  s+='<span style="left:'+i*3.1+'em;font-size:1em">'+label+'</span>'
 }
 $('cardinals').innerHTML=s
}
compass()
const showBodies=compassLoot($('remainsMarks'))
function notify(text){
 const n=document.createElement('div'),list=$('notices')
 n.textContent=text;list.prepend(n)
 if(list.children.length>3)list.lastElementChild.remove()
 showEntry(n)
 setTimeout(()=>n.remove(),entryLifetime)
}
function slotted(){
 if(!p.swap)return
 const amount=p.swap.amount
 p.swap=null
 canvas.style.filter=''
 clear()
 $('cinema').hidden=true
 $('hud').hidden=mode!=='play'
 notify('Field Cam Intake   +'+amount.toLocaleString('en-US')+'   ·   Fresh tape loaded')
 checkpoint()
}
function swapScene(){
 // Cut from the reader to the counter, including when the player
 // approached from behind the queue. Hide the return cut under a blink.
 const t=p.swap.age
 const light=swapLight(t)
 canvas.style.filter=light<1?'brightness('+light+')':''
 const words=game.swapCaption(t)
 $('emilLine').hidden=!words
 talk('speakerName','Marta')
 talk('emilWords',words)
 $('skip').hidden=false
}
function fallFrame(age){
 const shade=$('lastLight')
 if(shade.hidden){
  clear();$('hud').hidden=true;$('gains').hidden=true
  $('storyScene').hidden=true;shade.hidden=false
 }
 const ramp=(a,b)=>{const k=Math.min(1,Math.max(0,(age-a)/(b-a)));return k*k*(3-2*k)}
 const shut=ramp(.73,.98)*.22-ramp(.98,1.29)*.15+.93*ramp(1.19,2.14)
 shade.style.setProperty('--lid',(shut*107-100).toFixed(2)+'%')
 const fade=ramp(.01,1.84)
 canvas.style.filter='saturate('+Math.max(0,1-1.4*fade)+') brightness('+(1-.7*fade-.28*ramp(1.72,2.19))+')'
}
function handoff(){
 clear()
 canvas.style.filter=''
 $('cinema').hidden=true
 if(mode==='play'){
  $('hud').hidden=false;sound.scene('play')
  if(!listSaves().some(s=>s.slot==='bed'))checkpoint('bed')
  checkpoint()
  notify(hint('KeyF')+'  Talk or interact    ·    '+hint('KeyM')+'  Map and jobs    ·    '+hint('Tab')+'  Inventory')
  setTimeout(()=>{if(mode==='play'&&!p.inMessel&&!p.opening&&!p.scene&&!p.crossings&&Math.hypot(p.x,p.z)<47)notify('Full tape · '+hint('KeyM')+' for Messel Intake, Metzger’s hunts or Rook Down.')},3500)
 }
}
const impacts=[]
const drawVitals=fieldVitals($('fieldVitals'),insignia[3],portraitName,xpNext)
const slotHeld=action=>keys.has(action)
function equipmentHUD(p){
 const now=performance.now(),z=p.opticZoom||0
 const visibility=beltState(p,now,slotActions.some(slotHeld),coarse.matches||!fine.matches,pickedAt,input.aim)
 if(belt.dataset.visibility!==visibility)belt.dataset.visibility=visibility
 drawBar(p,cfg.hotkeys)
 drawVitals(p)
 const tip=$('glassHint'),glass=p.tool==='binoculars'
 $('prompt').classList.toggle('besideGlass',glass)
 if(!glass)p.glassDrawn=null
 else p.glassDrawn??=p.elapsed
 const since=glass?Math.min(p.elapsed-p.glassDrawn,p.elapsed-(p.ringTime??-10)+2.15):8
 tip.hidden=!glass||z>.1||since>3.35
 if(!tip.hidden){
  tip.style.opacity=Math.min(1,(3.35-since)*1.8)
  talk('glassHint',p.wantedPower+'×   '+(coarse.matches?'Aim to look':'RMB to look   ·   Wheel to zoom'))
 }
 const lens=$('optic9')
 lens.hidden=z<.56
 if(!lens.hidden){
  lens.style.opacity=Math.min(1,(z-.56)*5.2)
  lens.style.setProperty('--close',Math.max(0,Math.min(1,(z-.565)/.18,(.985-z)/.15)))
  talk('binPower',(p.wantedPower||6)+'×')
  talk('direction9',String(Math.round((-p.yaw*180/Math.PI%360+360)%360)%360).padStart(3,'0')+'°')
 }
 const wheel=$('scopeInfo')
 wheel.hidden=!(p.dial&&!p.tool&&p.ads>.8&&!p.reload)
 if(!wheel.hidden){
  talk('sightValue',p.wantedPower+'×')
  const scale=p.dial
  wheel.style.setProperty('--power',100*(p.wantedPower-scale[1])/(scale.at(-1)-scale[1])+'%')
  wheel.classList.toggle('set',p.elapsed-p.ringTime<.55)
 }
 $('ammo').hidden=!!(p.tool||p.consume)
 if(p.shotFrom){
  const {x,z,damage}=p.shotFrom;p.shotFrom=null
  const bearing=Math.atan2(x-p.x,p.z-z)
  let arc=impacts.find(a=>Math.cos(bearing-a.bearing)>.94)
  if(!arc){
   if(impacts.length===5)impacts.shift().node.remove()
   arc={node:document.createElement('i')};impacts.push(arc);$('arcs9').appendChild(arc.node)
  }
  Object.assign(arc,{bearing,at:now,weight:Math.min(1,.8+damage/90)})
 }
 for(let i=impacts.length-1;i>=0;i--){
  const a=impacts[i],life=1-(now-a.at)/1220
  if(life<=0){a.node.remove();impacts.splice(i,1);continue}
  a.node.style.transform='rotate('+(a.bearing+p.yaw)+'rad) scale('+(1+Math.pow(life,8)*.18)+')'
  a.node.style.opacity=Math.min(1,life*1.7)*a.weight
 }
}
function toolHint(p){
 if(p.tool==='water'){
  if(!p.water)return p.focus?.what==='refill'?'':'Empty canteen · Find water to refill'
  return '<kbd>'+(coarse.matches?'Attack':'LMB')+'</kbd> Drink · '+canteenLevel(p)
 }
 if(consumable(p.tool))return '<kbd>'+(coarse.matches?'Attack':'LMB')+'</kbd> '+provisions[p.tool]+' · '+items[p.tool][0]
 if(p.tool==='binoculars')return ''
 const note=p.disturbed?.until>p.elapsed?p.disturbed.text:p.echoReadout||'Sweeping'
 return note+' &nbsp; / &nbsp; <kbd>LMB</kbd> Toss bolt &nbsp; <kbd>'+hint('KeyY')+'</kbd> Stow'
}
let lastAimLeft,pickedAt=-Infinity,lastClock,lastDegrees,lastUnit,lastFormat,lastHoldup
function reportHoldup(msg){
 if(lastHoldup===msg)return
 lastHoldup=msg;notify(msg.text)
}
function draw(p,lightning,left,field){
 if(p.opening){$('pulse').hidden=true;return}
 if(p.swap){swapScene();return}
 if(p.scene)return
 if(left!==lastAimLeft){
  $('aim').style.left=$('hit').style.left=left+'%'
  lastAimLeft=left
 }
 drawTape(p)
 if(p.climate.clock!==lastClock||cfg.clockFormat!==lastFormat){
  lastClock=p.climate.clock;lastFormat=cfg.clockFormat
  talk('logClock',formatClock(lastClock))
 }
 talk('locationName',field.place)
 if(field.celsius!==lastDegrees||cfg.temperatureUnit!==lastUnit){
  lastDegrees=field.celsius;lastUnit=cfg.temperatureUnit
  talk('airTemperature',formatTemperature(lastDegrees))
 }
 const note=crossingHint(p),stoneHint=$('stoneHint')
 if(note!==stoneHint.dataset.note){
  stoneHint.dataset.note=note;stoneHint.hidden=!note;stoneHint.innerHTML=crossingNotice(note,p)
 }
 $('hud').classList.toggle('earth',!!p.inMessel)
 forecastDial(p.climate,p.inMessel)
 if(p.inMessel){
  talk('target','')
  talk('range',p.focus?.what==='reader'?'Marta Dietz   ·   Altland clerk':p.intakeFocus||(p.byLift?'Rim lift   ·   Staff only':p.focus?.what==='samples'?'Mimir’s fossil collection':p.focus?'Walk in to enter Daudheim':(p.firstTape===1||p.recorder?.total)?'Field Cam Intake   ·   East trailer':'Obelisk   ·   '+Math.ceil(gapToStone(p.x,p.z))+' m'))
  $('aim').style.opacity=.55
  $('chatMerc').hidden=!p.focus||!coarse.matches
  if(coarse.matches&&p.focus)talk('chatMerc',p.focus.text)
  const label=p.focus&&!coarse.matches?'<kbd>'+hint('KeyF')+'</kbd> '+p.focus.text:''
  $('prompt').classList.remove('besideGlass')
  if(prevPrompt!==label){$('prompt').innerHTML=label;prevPrompt=label}
  return
 }
 observe(p,$('recognition'))
 $('pulseText').hidden=$('pulse').hidden=!p.emission
 if(p.emission){
  const pulse=$('pulse'),a=p.emission
  talk('pulseText',a.left>16?'Emission in '+Math.ceil(a.left-16)+'s   /   '+(a.sheltered?'Sheltered':'Find shelter'):'Gjallarhorn   ·   '+(a.sheltered?'Sheltered':'Exposed')+'   /   '+Math.ceil(a.left)+'s')
  pulse.style.setProperty('--storm',a.left>16?.03:((a.sheltered?.14:.33)*(.76+.24*Math.sin(p.elapsed*2.6))).toFixed(2))
 }
 $('boss').hidden=!p.boss
 if(p.boss){
  $('boss').firstChild.textContent=p.boss.name+'  ·  '+Math.ceil(p.boss.hp)
  $('boss').querySelector('i').style.transform='scaleX('+p.boss.hp/p.boss.maxHP+')'
 }
 $('hearth').hidden=!p.nearHeat&&!p.skin
 if(p.skin||p.nearHeat){
  const comfort=p.thermal?.value<0?'Warming up':p.thermal?.wet>0?'Drying off':'Full health'
  talk('hearth',p.skin?'Harvesting   /   '+p.skin.f.obj.name:p.warm?'Warming up   ·   Healing':
   p.hp>=p.maxHP?comfort:p.stance>.5?'Stay still to heal':hint('KeyC')+'   /   Crouch here to heal')
 }
 $('awareness').hidden=!(p.alert>.04||p.stance>.4)
 $('detection').style.transform='scaleX('+Math.min(p.alert,1)+')'
 talk('alertText',p.alert>=.95?'Detected':p.alert>.07?'Suspicious':'Concealed')
 const mule=p.cacheState?.air,urgent=mule&&mule.until>p.elapsed&&(!p.cacheState.muleRead||p.chosen==='air'||Math.hypot(mule.x-p.x,mule.z-p.z)<70)
 const bulletin=urgent?mule:p.event?.until>p.elapsed?p.event:null
 const holdup=game.holdupNotice?.(p,reportHoldup)
 $('noticeEvent').hidden=!bulletin&&!p.points&&!holdup
 if(bulletin||p.points||holdup){
  const news=bulletin?hint('KeyM')+'  /  '+bulletin.name+'  ·  '+Math.ceil((bulletin.until-p.elapsed)/2)+' min':''
  const points=p.points?hint('KeyM')+'  /  '+p.points+(p.points===1?' skill point':' skill points'):''
  talk('noticeEvent',[holdup,news,points].filter(Boolean).join('\n'))
 }
 const yaw=(-p.yaw*180/Math.PI%360+360)%360
 showBodies(p,game.casualties,yaw)
 $('cardinals').style.transform='translateX('+(-yaw*3.1/15)+'em)'
 talk('meds',p.kit)
 talk('status',[p.lit?'Light on':'',p.afloat>.55?'Swimming':p.stance>.5?'Crouched':''].filter(Boolean).join('  ·  '))
 equipmentHUD(p)
 $('aim').style.opacity=p.consume||p.tool&&p.tool!=='echo'?0:p.tool==='echo'?.58:p.gun?Math.max(0,1-p.ads*2):0
 $('hit').style.opacity=p.hit*7;$('hit').style.color=p.red?'#ff6139':p.plated?'#ffc149':'white'
 $('wound').style.opacity=p.hurt+(p.hp<31?.34:0)
 $('flash').style.opacity=lightning*.078
 const blade=p.gun==='knife',id=p.gear[p.gun],gun=spec(p,id),mag=p.mag[id],reserve=p[gun?.ammo]
 const state=p.tool+':'+(p.mounts[id]?Object.values(p.mounts[id]).join('|'):'')+':'+(blade?'knife':id)+':'+mag+'/'+reserve+!!p.reload+gun?.label
 if(state!==prevAmmo){
  prevAmmo=state
  $('adsBtn').textContent=p.tool?'Aim':p.gun==='knife'?'Stab':'Aim'
  $('ammo').innerHTML=blade?icon('knife')+'<strong>FM-500</strong><div class="bladeKey">'+(coarse.matches?'Attack':'LMB')+'  /  LIGHT</div><small>'+(coarse.matches?'Stab  /  REVERSE GRIP':'RMB  /  DOWNSTAB')+'</small>':gun?itemIcon(id,p.mounts[id])+'<strong>'+items[id][0]+'</strong><div><b class="'+(mag<=3?'low':'')+'">'+String(mag).padStart(2,'0')+'</b> / '+String(reserve).padStart(2,'0')+'</div><small>'+(p.reload?gun.ammo==='arrows'?'NOCKING':'RELOADING':gun.ammo==='arrows'?'HOLD FIRE · RELEASE':gun.label)+'</small>':'<strong>Unarmed</strong>'
 }
 const {guide,nav}=p
 const range=nav?Math.round(Math.hypot(guide.x-p.x,guide.z-p.z)):0,bearing=nav?Math.atan2(guide.x-p.x,p.z-guide.z)*180/Math.PI:0
 const diff=(bearing-yaw+540)%360-180
 $('track').style.left='clamp(14%,calc(50% + '+(diff*3.1/15)+'em),86%)'
 $('track').hidden=!nav
 talk('target',nav?nav.name:'')
 talk('range',nav?(nav.kind||'Destination')+'   /   '+range+' m   '+['N','NE','E','SE','S','SW','W','NW'][Math.round((bearing+360)/45)%8]:'')
 $('hazardEntry').hidden=!p.hazard
 if(p.hazard)talk('hazardEntry',p.hazard.name+'   /   Move clear')
 $('chatMerc').hidden=!p.focus||!coarse.matches
 if(coarse.matches&&p.focus)talk('chatMerc',p.focus.text)
 const label=p.skin||p.consume||p.opticZoom>.7||p.ads>.72?'':p.focus&&!coarse.matches?'<kbd>'+hint('KeyF')+'</kbd> '+p.focus.text:p.tool?toolHint(p):blade?'':!p.gun?'<kbd>'+hint('Tab')+'</kbd> Equip a weapon':mag===0&&!p.reload?(reserve?'<kbd>'+hint('KeyR')+'</kbd> Reload':'Out of ammo'):''
 if(prevPrompt!==label){$('prompt').innerHTML=label;prevPrompt=label}
}
function clear(){
 if(p)p.bowDraw=0
 keys.clear();controls?.reset();input.run=input.crouch=input.highReady=false;input.lean=input.forward=input.right=0;input.heavy=input.tap=input.fire=input.aim=input.jump=touchAim=altFire=false
}
const fine=matchMedia('(any-pointer:fine)')
const canCapture=()=>(!coarse.matches||fine.matches)&&!document.hidden&&(mode==='play'||mode==='loading')&&!(studioMode&&p?.opening)&&!game?.lab.isEditing()
const mouse=mouseCapture(canvas,canCapture),capture=mouse.capture,unlock=mouse.release
document.addEventListener('pointerlockchange',()=>{
 const was=locked;locked=document.pointerLockElement===canvas
 const expected=mouse.changed()
 controls?.lockChanged()
 if(locked&&!canCapture()){unlock();return}
 if(was&&!locked&&!expected&&mode==='play'&&!game?.lab.isEditing())pause()
})
let inspector=null,viewerTicket=0
async function inspectModels(initial){
 if(mode!=='menu')return
 show('models')
 const host=$('viewer'),ticket=++viewerTicket
 const status=msg=>{
  host.innerHTML='<div class="mv-splash"><span></span><button>← Main menu</button></div>'
  host.querySelector('span').textContent=msg
  host.querySelector('button').onclick=back
 }
 status('Loading model viewer…')
 try{
  const {openViewer}=await import('./model-view.js')
  if(mode==='models'&&ticket===viewerTicket)inspector=openViewer(host,back,initial,sound)
 }catch(error){
  console.error(error)
  if(mode==='models'&&ticket===viewerTicket)status('Could not open the 3D viewer. Check WebGL and try again.')
 }
}
let faceOnly=false,creatorBack='menu',freshRun=true
function mannequin(){
 const canvas=overlay.querySelector('.figure9 canvas')
 if(!canvas)return
 canvas.parentNode.querySelector('[data-do="showface"]').textContent=faceOnly?'Show gear':'Show face'
 showFigure(canvas,p,false,false,faceOnly)
}
function show(next){
 if(mode==='pda')game.tablet.close()
 game?.lab.setPlaying(next==='play')
 if(study&&next==='menu'&&game&&mode!=='loading'){location.assign(location.pathname);return}
 if(mode==='gear'||mode==='creator')hideFigure()
 if(mode==='models'&&next!=='models'){
  ++viewerTicket
  inspector?.destroy();inspector=null
  $('viewer').replaceChildren()
 }
 $('viewer').hidden=next!=='models'
 closeOptions()
 if(lockerPanel){lockerPanel.end();lockerPanel=null;sound.cue('cloth',.22,.9)}
 metrics?.screen(mode,next)
 mode=next;clear();resizeMap=null;overlay.classList.toggle('searching',mode==='loot');if(mode!=='loot')lootKeys=null
 const menu=mode==='menu'||(mode==='creator'&&creatorBack!=='gear')||(mode==='gear'&&parent==='menu')||(mode==='settings'&&screen==='menu')||(['saves','restart'].includes(mode)&&fromSaves==='menu')
 if(mode==='menu')menuInfo()
 $('menu').hidden=!menu
 $('menu').inert=mode!=='menu'
 canvas.hidden=menu||mode==='models'
 $('hud').hidden=next!=='play'||p.opening||!!p.scene||!!p.swap
 $('cinema').hidden=next!=='play'||(!p.opening&&!p.swap)
 $('cinema').classList.toggle('checking',!!p.opening)
 if(next==='play'&&p.opening)$('emilLine').hidden=true
 if(next==='play'&&p.swap)swapScene()
 $('storyScene').hidden=next!=='play'||!p.scene
 $('lastLight').hidden=true;$('gains').hidden=next==='dead'
 if(next!=='play')$('crossing').hidden=true
 if(next!=='play')canvas.style.filter=next==='dead'?'brightness(.016)':''
 $('loading').hidden=next!=='loading'
 overlay.hidden=['menu','play','loading','models'].includes(mode)
 if(next!=='play'&&next!=='loading')unlock()
 sound.scene(menu||mode==='models'?'menu':mode==='play'?'play':'pause')
 if(mode==='gear'){
  faceOnly=false;overlay.innerHTML=inventory(p,selected,parent==='play');mannequin()
 }
 else if(mode==='creator'){
  const editing=creatorBack==='gear'
  creator(overlay,editing||!freshRun?p:fresh(),draft=>{
   if(!editing){deploy(null,freshRun,draft);return}
   p.identity=draft;registerTime(p)
   checkpoint()
   show('gear');faceOnly=true;mannequin()
  },back,editing)
 }
 else if(mode==='settings'){
  overlay.innerHTML=settings(cfg,playing)
 }
 else if(mode==='mule'||mode==='ward'){overlay.innerHTML=fieldNotice(mode,p);overlay.scrollTop=0}
 else if(mode==='reader'){overlay.innerHTML=intakeScreen(p);overlay.scrollTop=0}
 else if(mode==='samples'){overlay.innerHTML=sampleLog();overlay.scrollTop=0}
 else if(mode==='threshold'){overlay.innerHTML=record(p,leaf);overlay.scrollTop=0}
 else if(mode==='pda'){
  game.tablet.open(overlay)
  openTab('map')
 }
 else if(mode==='handover')overlay.innerHTML=receipt(p,place,game,pending)
 else if(mode==='chat')overlay.innerHTML=gossip(p,p.contact)
 else if(mode==='contract')overlay.innerHTML=contracts(p)
 else if(mode==='market')storeView()
 else if(mode==='bed')overlay.innerHTML=sleepView(p)
 else if(mode==='locker'){
  sound.cue('click',.42,.68)
  lockerPanel=lockerWindow(overlay,p,()=>{game.mark(p.chosen);return checkpoint()},sound,back)
 }
 else if(mode==='saves')overlay.innerHTML=saveMenu()
 else if(mode==='restart')overlay.innerHTML='<section class="panel stopped"><header><h2>New game</h2></header><div><p>Starting a new run replaces the autosave after the rifle check. Your manual and rest saves remain available until you replace them.</p><button class="primary" data-do="newrun">Create character</button><button class="secondary" data-do="back">Cancel</button></div></section>'
 else if(['dead','pause'].includes(mode)){
  overlay.innerHTML=stopped(mode,p)
  const button=overlay.querySelector('.primary')
  const canLoad=listSaves().length>0
  if(mode==='dead'&&canLoad)button.innerHTML='Load latest save'
  if(!p.opening)button.insertAdjacentHTML('afterend',(mode==='pause'?'<button class="secondary" data-do="save">Save game <kbd>'+hint('F5')+'</kbd></button>':'')+(canLoad?'<button class="secondary" data-do="saves">Load game</button>':''))
 }
 else overlay.innerHTML=''
 if(mode==='play'){last=performance.now();canvas.focus({preventScroll:true})}
}
function storeView(note=''){
 const y=note?overlay.querySelector('.catalog')?.scrollTop:0
 overlay.innerHTML=market(p,place,section,game,note)
 overlay.querySelector('.catalog').scrollTop=y||0
}
let pending,priorMusic=cfg.music||70
function askForPayment(id){
 const list=outstanding(p,place)
 pending=id?list.find(o=>o.id===id):list.find(o=>o.id===p.chosen)||list[0]
 if(!pending)return false
 if(!id&&pending.id==='side'&&p.side?.id==='artifact'&&place?.id===p.side.issuer){
  pending=null;section='work';show('market');return true
 }
 show('handover')
 overlay.querySelector('[data-do=confirmPay]').focus({preventScroll:true})
 sound.cue('cloth',.22,.76)
 return true
}
function complete(){
 if(mode!=='handover'||!pending)return
 const job=pending
 pending=null
 const ok=settle(p,place,game,job.id)
 if(ok){
  checkpoint()
  if(p.scene)p.scene.settle=true
  else if(askForPayment())return
 }else notify('Check your journal for who’s paying for this job.')
 show('play');capture()
}
function interact(){
 if(mode!=='play'||p.fall||p.opening||p.scene||p.swap||p.consume)return
 const focus=p.focus
 if(!focus||p.skin)return
 if(focus.what==='refill'){game.refill();return}
 if(focus.what==='chat'){
  if(focus.speaker)p.contact=focus.speaker
  if(p.contact)show('chat')
  return
 }
 if(focus.what==='gate'){focus.use();return}
 if(focus.what==='ward'){
  if(!p.lore.some(o=>o.id==='ward')){
   p.lore.push({id:'ward',title:'The Ward',text:'The Ward sends a pulse through the ground every 2.8 seconds. It keeps Wunders from forming inside The Tor. Animals can still get through gaps in the fence.'})
   checkpoint()
  }
  show('ward');return
 }
 if(focus.what==='reader'){show('reader');return}
 if(focus.what==='samples'){
  if(!p.lore.some(o=>o.id===fossilEntry.id)){
   p.lore.push({...fossilEntry})
   checkpoint()
  }
  show('samples');return
 }
 if(focus.what==='stone'){leaf=0;show('threshold');return}
 if(focus.what==='fieldKit'){
  const bins=p.cacheState.fieldKit??={}
  if(bins[focus.key]===p.climate.date)return
  bins[focus.key]=p.climate.date
  if(focus.foam){
   const amount=Math.min(p.maxHP-p.hp,24)
   p.hp+=amount;notify('Medical foam   /   +'+Math.ceil(amount)+' HP')
  }else{
   thermalRelief(p,p.thermal?.value<0?'ration':'water')
   p.hunger=Math.min(100,p.hunger+34);p.thirst=Math.min(100,p.thirst+36)
   notify('Rations and filtered water')
  }
  sound.cue('cloth',.31,.84)
  checkpoint();return
 }
 if(focus.what==='cradle'){
  const site=focus.obj
  if(!p.lore.some(o=>o.id===site.id)){
   p.lore.push({id:site.id,title:site.name,text:site.entry})
   focus.halt();checkpoint()
  }
  return
 }
 if(focus.what==='myth'){
  const site=focus.obj
  if(!p.lore.some(o=>o.id===site.id)){
   p.lore.push({id:site.id,title:site.name,text:site.entry})
   checkpoint()
  }
  beginScene(site.name,'My field notes',site.entry,site)
  return
 }
 if(focus.what==='market'){
  place=focus.obj;section='talk'
  if(!askForPayment())show('market')
 }else if(focus.what==='contract'){
  place=null
  if(!askForPayment())show('contract')
 }else if(focus.what==='locker')show('locker')
 else if(focus.what==='bed')show('bed')
 else onLoot(game.inspect())
}
function openTab(id){
 tab=id
 sound.scene(tab==='radio'?'radio':'pause')
 resizeMap=terminal(overlay,tab,p,game)
}
window.addEventListener('resize',()=>{
 if(mode!=='pda')return
 game.tablet.resize()
 if(tab==='map')resizeMap?.()
})
function prepare(){
 return loadPromise??=Promise.all([import('./game.js'),import('./pda.js'),import('./bulletin.js')])
  .then(([world,pda,book])=>{
   terminal=pda.terminal;contracts=pda.contracts;fieldNotice=book.fieldNotice
   return world
  }).catch(e=>{loadPromise=null;throw e})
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
function crossed(){clear();checkpoint();crossing($('crossing'),p);metrics?.finish()}
async function loadPit(build){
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
 }
}
async function deploy(slot,clean=false,draft=null){
 if(mode==='loading')return
 if(study&&slot){notify('Open the main game to load a save.');return}
 const retry=mode==='dead'
 const slots=listSaves()
 const resume=clean?null:slot?slots.find(s=>s.slot===slot):slots[0]
 if(!draft&&!resume&&!slot){creatorBack=mode==='menu'||(mode==='restart'&&fromSaves==='menu')?'menu':'saves';freshRun=clean;show('creator');return}
 if(slot&&!resume){notify('Save not found');return}
 // Edits made on the title screen are staged for Continue only. Opening
 // the loadout does not write an autosave or modify a manual checkpoint.
 if(!slot&&resume&&resume.stamp===preparedKit){
  Object.assign(resume.data,{gear:p.gear,gun:p.gun,bag:p.bag,st:p.st,mounts:p.mounts,mag:p.mag,hotbar:slotsFor(p),positions:p.positions,...Object.fromEntries(stackIds.map(k=>[k,p[k]]))})
 }
 preparedKit=0
 if(!draft&&mode!=='menu'||resume||clean){p=fresh();stats(p)}
 if(draft){assignKit(p,draft);stats(p)}
 session=false;autoWarn=false
 $('notices').replaceChildren();award.reset()
 const locationName=resume?.location&&resume.location!=='Daudheim'?resume.location:'The valley'
 const studyQuery=study&&new URLSearchParams(location.search)
 $('loadPlace').textContent=study?(studyQuery.has('reach')?'The valley':studyQuery.has('bank')?'Dornwald':'The Tor'):resume?locationName:'The Eighth Horn'
 $('loadHint').textContent=study?'Use [ and ] to change the weather.':'Stay still and crouch beside a campfire to recover health.'
 metrics?.start(game?'Warm deployment':'Cold deployment')
 show('loading');if(!study&&(!studioMode||resume))capture()
 try{
  const region=studyQuery&&studyQuery.has('reach')?await import('./field-views.js'):null
  const shot=region?.views.find(v=>v.id===studyQuery.get('reach'))
  if(shot)$('loadPlace').textContent=shot.name
  await progress(2,'Opening the field kit')
  const audio=Promise.allSettled([sound.primeStK(),sound.primeField(),sound.primeStorm(),sound.primeStray(),sound.primeBarrow(),
   sound.primeBoar(),sound.primeDeer(),sound.primeKbp(),sound.primeTalon()])
  const {createGame,prepareArmory,prepareCast,prepareBarrows,playPointer}=await prepare()
  await progress(5,'Loading weapons and characters')
  const equipped=resume?.data?.gear||p.gear
  await Promise.all([prepareBarrows(),prepareCast(),prepareFigure(),prepareArmory(...[equipped.val,equipped.second,equipped.pm].map(x=>x?.split('~')[0]))])
  await sound.prepareClips(f=>progress(7+5*f,'Preparing field sounds'))
  if(!game)game=await createGame(canvas,cfg,sound,{metrics,benchmark,mouseSource:mouse.source,checkpoint,notify,draw,loadPit,crossed,end:show,fall:fallFrame,handoff,slotted,scene:beginScene,finish,award,onLoot},progress)
  controls??=playPointer({canvas,stick:$('stick'),joystick,game,input,player:()=>p,
   playing:()=>mode==='play'&&!document.hidden,locked:()=>locked,capture,pending:mouse.pending,sound})
  await progress(80,resume?'Restoring the expedition':'Placing patrols')
  await game.reset(p,retry,resume)
  if(study){
   game.skip()
   Object.assign(p,{x:.42,z:8,y:0,vy:0,yaw:-2.97,pitch:.13,elapsed:708})
   const query=studyQuery
   if(query.has('north'))Object.assign(p,{yaw:.014,pitch:.17})
   if(query.has('bank'))Object.assign(p,{x:492,z:-205,y:0,yaw:-2.14,pitch:-.1})
   if(shot)Object.assign(p,region.fieldEntry(shot.id))
   if(query.has('night')){p.elapsed=2210;if(!shot)p.pitch=.34}
   if(query.has('talon')){receive(p,'val');receive(p,'ammo',80);use(p,'val','val');p.mag.val=guns.val.cap}
   if(query.has('kbp')){
    p.gun='pm';p.mag.pm=query.has('empty')?0:guns.pm.cap;p.rounds=Math.max(52,p.rounds)
   }
   if(query.has('bow')){receive(p,'bow');receive(p,'arrows',20);use(p,'bow','val')}
   if(query.has('deer'))Object.assign(p,{x:-73,z:99.5,yaw:-.153,pitch:.024,crouch:true,stance:1})
   if(query.has('gazebo'))Object.assign(p,{x:3.62,z:22.73,yaw:-.255,pitch:-.11,elapsed:query.has('night')?2210:358})
   if(query.has('horn'))Object.assign(p,{x:10.6,z:25.58,yaw:1.5708,pitch:-.63})
   if(query.has('hall'))Object.assign(p,{x:-13.37,z:20.3,yaw:1.57,pitch:-.09})
   if(query.has('wunder')||query.has('undr'))Object.assign(p,{x:143.306,z:-1.097,yaw:1.047,pitch:.375})
   if(query.has('torch'))p.lit=true
   selectFront(p)
  }
  await progress(84,'Preparing equipment')
  drawVitals(p)
  await game.ready()
  // Slow or missing sound files use the cached procedural bank.
  // Leave the existing fallback cues available if a sample request stalls.
  await Promise.race([audio,new Promise(done=>setTimeout(done,5000))])
  await progress(100,'Ready')
  session=true;lastSave=performance.now();show('play');metrics?.finish()
  if(resume){notify('Resumed   /   '+p.climate.date+'  ·  '+formatClock(p.climate.clock));checkpoint()}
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
function pause(){if(mode==='play'&&!p.fall){checkpoint();show('pause')}}
function back(){
 if(mode==='creator'){show(creatorBack);return}
 if(mode==='models'){show('menu');document.querySelector('[data-do="models"]')?.focus({preventScroll:true});return}
 if(mode==='handover'){pending=null;show(place?'market':'contract')}
 else if(mode==='gear'){show(parent);if(parent==='play')capture()}
 else if(mode==='settings')show(screen)
 else if(['info','pause','pda','contract','market','bed','loot','locker','threshold','samples','reader','ward','mule','chat'].includes(mode)){show('play');capture()}
 else if(mode==='saves')show(fromSaves)
 else if(mode==='restart')show('saves')
 else if(mode==='play')pause()
 else if(mode==='dead'){session=false;p=fresh();stats(p);show('menu')}
}
function pickSlot(i){
 if(mode!=='play'||i<0)return
 if(drawSlot(p,i,game)){
  pickedAt=performance.now()
  touchAim=input.aim=input.tap=input.heavy=false
 }else if(!p.consume&&!p.skin&&!p.opening&&!p.scene&&!p.swap&&!p.fall&&!p.inMessel){
  const id=slotsFor(p)[i]
  if(!p.blade)notify(id?items[id][0]+' · None left':'Empty slot · Assign in inventory')
 }
}
function bindSlot(i,id){
 if(id!==null&&!id)return
 if(assignSlot(p,i,id)){
  refreshBag(true)
  const name=items[id]?.[0]||implementsById[id]
  bagFeedback(name?name+' · Slot '+(i+1)+' · '+hint('Digit'+(i+1)%10):'Shortcut cleared')
 }else if(id&&slotsFor(p)[i]!==id)bagFeedback('Choose a weapon, provision or field tool')
}
function action(a){
 if(mode==='threshold'&&/^leaf[0-9]$/.test(a)&&+a.slice(-1)<archiveSize){
  leaf=+a.slice(-1)
  overlay.innerHTML=record(p,leaf)
  overlay.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  return
 }
 if(mode==='play'&&p.swap){
  if(a==='skip'){slotted();return}
  if(!['pause','full','audio'].includes(a))return
 }
 if(mode==='play'&&p.inMessel&&!['save','pause','talk','full','audio'].includes(a))return
 if(mode==='play'&&p.fall)return
 if(mode==='play'&&p.consume&&!['pause','full','audio'].includes(a))return
 switch(a){
  case 'models':inspectModels();break
  case 'start':deploy();break
  case 'newhero':fromSaves='menu';show('restart');break
  case 'editHero':if(mode==='gear'&&parent==='play'){creatorBack='gear';show('creator')}break
  case 'showface':if(mode==='gear'){faceOnly=!faceOnly;mannequin()}break
  case 'confirmPay':complete();break
  case 'declinePay':back();break
  case 'listen':
   if(!sound.running()||!cfg.volume||!cfg.music){
    if(!cfg.volume)cfg.volume=stored
    if(!cfg.music)cfg.music=priorMusic
    save();wakeAudio()
   }else{priorMusic=cfg.music;cfg.music=0;save();wakeAudio()}
   break
  case 'talk':interact();break
  case 'lamp':if(mode==='play'){p.lit=!p.lit;sound.click()}break
  case 'stance':if(mode==='play'&&!p.skin){p.crouch=!p.crouch;sound.cue('cloth',.2)}break
  case 'saves':fromSaves=mode;show('saves');break
  case 'restart':show('restart');break
  case 'newrun':deploy(null,true);break
  case 'save':checkpoint('manual');if(mode==='pause')back();break
  case 'scan':case 'glass':if(mode==='play'&&!p.scene&&!p.opening){touchAim=false;game.tool(a==='scan'?'echo':'binoculars')}break
  case 'skip':if(mode==='play'){if(p.scene)finish();else if(p.opening)game.skip()}break
  case 'pda':
   if(mode==='pda'){back();break}
   if(mode==='play'&&!p.opening&&!p.scene&&!p.skin)show('pda')
   break
  case 'back':back();break
  case 'menu':checkpoint();session=false;p=fresh();stats(p);show('menu');break
  case 'settings':screen=mode;show('settings');break
  case 'gear':
   if(mode==='gear'){back();break}
   if(mode!=='menu'&&mode!=='play')return
   if(mode==='menu'&&saves[0]&&saves[0].stamp!==preparedKit){
    preparedKit=saves[0].stamp
    p=Object.assign(fresh(),structuredClone(saves[0].data))
    restoreReserves(p,saves[0].data)
    p.gear.second??=null;p.hotbar=readBar(p,p.hotbar);stats(p)
    p.staged=true
   }
   selected=consumable(p.tool)?p.tool:p.gear[p.gun]||p.bag[0];parent=mode;show('gear');break
  case 'full':
   try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}catch{}break
  case 'audio':cfg.volume=cfg.volume?0:stored;save();wakeAudio();break
  case 'pause':pause();break
  case 'swap':{
   pickSlot(cycleSlot(p,1))
   break
  }
  case 'reload':game.reload();break
  case 'heal':game.heal();break
  case 'ads':if(!p.tool&&p.gun==='knife')input.heavy=true;else touchAim=!touchAim;break
 }
}
let cargo=null,over=null
function refreshBag(change=false){
 if(change){sound.pickup();if(session){game.mark(p.chosen);checkpoint()}}
 const y=overlay.scrollTop,z=overlay.querySelector('.gear .grid')?.scrollTop
 overlay.innerHTML=inventory(p,selected,parent==='play');overlay.scrollTop=y;mannequin()
 overlay.querySelector('.gear .grid').scrollTop=z||0
}
function bagFeedback(text){
 const panel=overlay.querySelector('.pack9')
 panel.querySelector('.feedback10')?.remove()
 const note=document.createElement('div')
 note.className='feedback10';note.setAttribute('role','status');note.textContent=text
 panel.append(note);setTimeout(()=>note.remove(),2600)
}
function dragEnd(){
 over?.classList.remove('over9')
 cargo?.ghost?.remove()
 cargo?.node.classList.remove('lifted9')
 over=cargo=null
}
let ignoreClick=false
overlay.addEventListener('pointerdown',e=>{
 ignoreClick=false
 const node=e.target.closest('[data-drag="true"]')
 if(mode!=='gear'||!node||e.button!==0||!e.isPrimary)return
 const {id,remove,gun,ref}=node.dataset
 cargo={id:id||remove||ref,source:gun,node,x:e.clientX,y:e.clientY,ptr:e.pointerId}
 node.setPointerCapture(e.pointerId)
})
overlay.addEventListener('pointercancel',dragEnd)
overlay.addEventListener('dragstart',e=>{if(mode==='gear')e.preventDefault()})
const dropTarget=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-bind],[data-cell],[data-id],[data-rail],.bay9')
overlay.addEventListener('pointermove',e=>{
 if(!cargo||e.pointerId!==cargo.ptr)return
 if(!cargo.ghost){
  if(Math.hypot(e.clientX-cargo.x,e.clientY-cargo.y)<5)return
  const box=cargo.node.getBoundingClientRect(),ghost=document.createElement('div')
  ghost.className='ghost9';ghost.innerHTML=cargo.node.innerHTML
  ghost.style.width=box.width+'px';ghost.style.height=box.height+'px'
  document.body.appendChild(ghost);cargo.ghost=ghost;cargo.node.classList.add('lifted9')
 }
 cargo.ghost.style.left=e.clientX+'px';cargo.ghost.style.top=e.clientY+'px'
 const node=dropTarget(e),bay=node?.closest('.bay9')
 if(node!==over){over?.classList.remove('over9');node?.classList.add('over9');over=node}
 if(bay){
  const r=bay.getBoundingClientRect()
  if(e.clientY>r.bottom-28)bay.scrollTop+=8
  if(e.clientY<r.top+28)bay.scrollTop-=8
 }
})
overlay.addEventListener('pointerup',e=>{
 if(!cargo||cargo.ptr!==e.pointerId)return
 if(!cargo.ghost||mode!=='gear'){dragEnd();return}
 const node=dropTarget(e),{id,source}=cargo,shortcut=cargo.node.dataset.ref
 ignoreClick=true;setTimeout(()=>{ignoreClick=false},0)
 dragEnd()
 if(!node)return
 if(node.dataset.bind!==undefined){bindSlot(+node.dataset.bind,id);return}
 if(shortcut)return
 const {slot,cell,id:onto,rail,gun}=node.dataset
 let changed=false
 const target=gun||onto
 if(source){
  if(node.closest('.bay9')){
   changed=mount(p,source,id,true)
   if(changed)arrange(p,id,Number(cell))
  }else if(target!==source&&compatible(target,id)&&(!rail||fittings[id][0]===rail)&&p.mounts[target]?.[fittings[id][0]]!==id){
   changed=mount(p,source,id,true)&&mount(p,target,id)
   if(changed)selected=target
  }
 }else if(fittings[id]&&(rail||guns[onto])){
  if(!rail||fittings[id][0]===rail)changed=mount(p,target,id)
  if(changed)selected=target
 }else if(slot){
  if(onto!==id&&!(parent==='menu'&&!p.staged&&slot==='val'))changed=use(p,id,slot)
  if(changed)selected=id
 }else if(node.closest('.bay9')){
  const next=cell!==undefined?Number(cell):p.positions[onto]
  if(Object.values(p.gear).includes(id)&&!use(p,id))return
  arrange(p,id,next)
  selected=id;changed=true
 }
 if(changed)refreshBag(true)
 else if(id!==target){sound.cue('click',.16,.6);node.animate?.([{outline:'2px solid #b44d37'},{outline:'2px solid transparent'}],460)}
})
overlay.addEventListener('contextmenu',e=>{
 if(cargo||!['gear','loot','market'].includes(mode))return
 const cell=e.target.closest('[data-bind]')
 if(mode==='gear'&&cell){e.preventDefault();bindSlot(+cell.dataset.bind,null);return}
 if(openOptions(e,p,mode,parent==='play'&&session,section,overlay))sound.click()
})
document.addEventListener('pointerdown',dismissOutside,true)
overlay.addEventListener('scroll',()=>closeOptions(),true)
window.addEventListener('resize',()=>closeOptions())
document.addEventListener('click',e=>{
 if(ignoreClick||mode==='models')return
 const b=e.target.closest('button')
 if(!b||b.disabled||b.dataset.do==='attack')return
 if(study&&b.dataset.study!=null){
  e.stopPropagation()
  const selected=Number($('frontPicker').querySelector('[aria-pressed=true]').dataset.study)
  selectFront(p,Number(b.dataset.study)-selected);b.blur();return
 }
 if(b.dataset.do!=='listen')sound.unlock()
 sound.click()
 if(mode==='play'&&b.dataset.hot!==undefined){pickSlot(+b.dataset.hot);return}
 if(mode==='gear'){
  const d=b.dataset
  if(d.bind!==undefined){bindSlot(+d.bind,selected);return}
  if(d.unpin){bindSlot(slotsFor(p).indexOf(selected),null);return}
  if(d.ref){selected=d.ref;bagFeedback(implementsById[selected]+' · Choose a hotbar slot');return}
 }
 if(b.hasAttribute('data-pick')||b.dataset.scoop)return
 if(mode==='reader'&&b.dataset.recording){reviewTape(overlay,b.dataset.recording,p);return}
 if(mode==='reader'&&b.dataset.cash){
  const receipt=game.cashTapes(b.dataset.cash)
  if(receipt){
   checkpoint();back()
   if(!receipt.exchange)notify(receipt.title+'   /   +'+receipt.amount.toLocaleString('en-US'))
  }else back()
  return
 }
 if(mode==='chat'&&b.dataset.topic!=null)overlay.innerHTML=gossip(p,p.contact,+b.dataset.topic)
 else if(b.dataset.load)deploy(b.dataset.load)
 else if(mode==='pda'&&b.dataset.tab)openTab(b.dataset.tab)
 else if(mode==='pda'&&b.dataset.skill){
  if(learn(p,b.dataset.skill)){
   const y=overlay.querySelector('.page').scrollTop
   sound.level();checkpoint();openTab('skills');overlay.querySelector('.page').scrollTop=y
   const chosen=overlay.querySelector('[data-skill="'+b.dataset.skill+'"]')
   chosen?.classList.add('trained9')
  }
 }else if(mode==='pda'&&b.dataset.bearing!==undefined){
  const spot=leads(p,game)[+b.dataset.bearing]
  if(!spot)return
  const {x,z,name,note}=spot
  p.pin={x,z,name,note}
  game.mark('pin');checkpoint();openTab('map')
 }else if(mode==='pda'&&b.hasAttribute('data-untrack')){
  game.mark('');checkpoint();openTab('contracts')
 }else if(mode==='pda'&&b.dataset.goal){
  game.mark(b.dataset.goal);checkpoint();openTab('map')
 }else if(mode==='pda'&&b.dataset.pin){
  const where=byId(b.dataset.pin)
  p.pin=where?{x:where.vendor?.x??where.x,z:where.vendor?.z??where.z,name:where.name}:null
  game.mark(where?'pin':'');checkpoint();openTab('map')
 }else if(mode==='contract'&&b.dataset.hall){
  place=broker;section=b.dataset.hall;show('market')
 }else if(mode==='contract'&&b.dataset.task){
  if(b.dataset.task==='collect'){askForPayment('cull');return}
  if(game.contract(b.dataset.task)){checkpoint();back()}
 }else if(mode==='market'&&b.dataset.follow){
  const crew=p.life?.squads[Number(b.dataset.follow)]
  if(!crew?.ally||!crew.hp)return
  crew.met=true
  game.mark('road'+b.dataset.follow);checkpoint();back();notify('Tracking '+place.name)
 }else if(mode==='market'&&b.dataset.specimen){
  const id=b.dataset.specimen
  if(p.side?.id==='artifact'&&p.side.issuer===place.id&&artifacts.includes(id)&&p[id]>0){
   p.side.specimen=id;game.mark(p.chosen);checkpoint();storeView()
  }
 }else if(mode==='market'&&section==='talk'&&b.dataset.survey){
  const offer=handSurvey(p,place,b.dataset.survey,+b.dataset.pay)
  if(!offer)return
  sound.pickup();checkpoint()
  storeView(offer.party?'I’ll take the cartridge back to the lab.':'I’ve logged the cartridge. We’ll check the readings here.')
 }else if(mode==='market'&&b.dataset.trace){
  const offer=handIn(p,place,b.dataset.trace)
  if(!offer)return
  finances(p,'Patrol trace · '+offer.tape.code,offer.cash);rep(p,place.faction)
  sound.pickup();checkpoint();storeView('Got the route stamp. I’ll send the next supply crew out to look for them.')
 }else if(mode==='market'&&b.dataset.store){
  if(place===broker&&b.dataset.store==='talk'){place=null;show('contract');return}
  section=b.dataset.store;storeView()
 }else if(mode==='market'&&b.dataset.service){
  if(service(p,place,b.dataset.service)){checkpoint();storeView('Repaired · Ballistic protection restored.')}
 }else if(mode==='market'&&b.dataset.fit){
  if(fit(p,place,b.dataset.fit)){sound.pickup();checkpoint();game.mark(p.chosen);storeView('Modification fitted. Check your loadout with Tab.')}
 }else if(mode==='market'&&section==='sell'&&b.dataset.sellJunk){
  const msg=sellJunk(p,place)
  if(msg){sound.pickup();checkpoint();game.mark(p.chosen);storeView(msg)}
 }else if(mode==='market'&&b.dataset.trade){
  const msg=trade(p,place,b.dataset.trade,section)
  if(msg){sound.pickup(b.dataset.trade);checkpoint();game.mark(p.chosen);storeView(msg)}
 }else if(mode==='market'&&b.dataset.work){
  if(b.dataset.work==='parcel'){askForPayment('parcel');return}
  if(b.dataset.work==='turnin'){askForPayment('side');return}
  if(b.dataset.work==='aid'&&p.event?.place===place.id){
   p.event=null;if(p.chosen==='event')p.chosen='';receive(p,'kit');receive(p,'ration',2);receive(p,'water',2)
   sound.pickup();game.mark(p.chosen);checkpoint();storeView('Received 2 rations, 2 water and 1 trauma kit.')
  }else if(game.work(place,b.dataset.work)){checkpoint();back()}
 }else if(['bed','market'].includes(mode)&&b.dataset.meal){
  if(eatBeforeRest(p,b.dataset.meal)){
   sound.cue('cloth',.25);checkpoint()
   if(mode==='bed')overlay.innerHTML=sleepView(p)
   else storeView('Supplies used. Rest forecast updated.')
  }
 }else if(['bed','market'].includes(mode)&&b.dataset.hours){
  if(game.rest(+b.dataset.hours)){
   checkpoint('bed');checkpoint();back()
   if(p.restNotice)notify(p.restNotice)
  }
 }else if(b.dataset.do)action(b.dataset.do)
 else if(mode==='gear'){
  const gunId=b.dataset.selector
  if(gunId&&parent==='play'&&session&&!p.reload&&base(gunId)==='stk47'&&
    (p.bag.includes(gunId)||Object.values(p.gear).includes(gunId))){
   selected=gunId
   const nextMode=cycleStkMode(p,gunId)
   sound.cue('click',.28,.8);checkpoint();refreshBag()
   bagFeedback('StK-47   /   '+nextMode);return
  }
  if(b.dataset.options){openOptions(e,p,mode,parent==='play'&&session,section,overlay);return}
  if(b.dataset.discard&&parent==='play'&&session){
   const id=b.dataset.discard
   const before=stackIds.includes(id)?p[id]:1
   if(discard(p,id,!!b.dataset.whole)){
    selected=id;refreshBag(true)
    bagFeedback('Dropped '+(before-(stackIds.includes(id)?p[id]:0))+' × '+items[id][0]+'   ·   '+hint('KeyF')+' to recover')
   }else bagFeedback('No clear ground nearby')
   return
  }
  if(b.dataset.stash&&session&&parent==='play'){
   const msg=game.deposit(b.dataset.stash)
   if(msg){checkpoint();back();notify(msg);return}
   bagFeedback('Find open ground');return
  }
  const {use:id,add,remove,gun,sort}=b.dataset
  if(id&&parent==='play'&&['porridge','roast','stew','coffee','ration','water','kit'].includes(id)){
   if(game.consume(id))back()
   return
  }
  let changed=false
  if(add||remove){changed=mount(p,gun,add||remove,!!remove);selected=gun}
  if(sort){p.positions={};arrange(p);changed=true}
  if(id){changed=use(p,id,b.dataset.to);if(changed)selected=id}
  if(b.dataset.id)selected=b.dataset.id
  refreshBag(changed)
 }
})
overlay.addEventListener('change',e=>{
 if(assignDisplayUnit(cfg,e.target.id,e.target.value)){
  setDisplayUnits(cfg);save();return
 }
 if(e.target.id==='inertia'){cfg.inertia=inertiaMode(e.target.value);save()}
 if(e.target.id==='lighting'&&lightingModes.includes(e.target.value)){cfg.lighting=e.target.value;save()}
 if(e.target.id==='shorelines'){temporaryWater=false;cfg.water=e.target.value;save()}
 if(e.target.id==='softWobble'||e.target.id==='coldPrint'){
  cfg[e.target.id]=e.target.checked
  $('pixelOptions').innerHTML=pixelOptions(cfg)
  save()
 }
 if(e.target.id==='fpsLimit'&&frameLimits.includes(+e.target.value)){cfg.fpsLimit=+e.target.value;save()}
 if(e.target.id==='lines'){cfg.lines=Number(e.target.value);save()}
 if(e.target.id==='soundtrack'){sound.unlock();sound.chooseMusic(e.target.value)}
})
overlay.addEventListener('input',e=>{
 const k=e.target.dataset.setting
 if(!k)return
 cfg[k]=Number(e.target.value);if(k==='music'||k==='volume')wakeAudio();e.target.nextElementSibling.textContent=e.target.value+(k==='volume'||k==='music'||k==='exposure'?'%':k==='fov'?'°':'');save()
})
window.addEventListener('keydown',e=>{
 const k=commandKey(e,cfg.hotkeys,mode,session,p.opening||p.swap||p.scene)
 if(!k)return
 if(k==='F5'&&session){
  if(!e.repeat&&['pause','play'].includes(mode)&&!p.fall&&!p.skin&&!p.swap&&!p.scene&&!p.opening&&!p.consume)checkpoint('manual')
  return
 }
 if(mode==='play'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  if(k==='F8'&&benchmark){
   e.preventDefault()
   if(!e.repeat)benchmark.toggle(performance.now(),!p.opening&&!p.inMessel&&!p.fall&&!p.swap&&!p.scene)
   return
  }
  if(k==='F3'||authorMode&&k==='F4'){
   e.preventDefault()
   if(!e.repeat){
    if(k==='F3')game.lab.performancePanel()
    else{clear();game.lab.tuning();if(!game.lab.isEditing())capture()}
   }
   return
  }
  if(studioMode&&p.opening&&(k==='Space'||k==='Enter'))return
 }
 if(mode==='creator'){if(k==='Escape')back();return}
 if(mode==='models'){if(k==='Escape'){e.preventDefault();back()}return}
 if(mode==='loading')return
 if(study&&mode==='play'&&!p.inMessel&&(e.code==='BracketLeft'||e.code==='BracketRight')){
  e.preventDefault();if(!e.repeat)selectFront(p,e.code==='BracketLeft'?-1:1);return
 }
 if(mode==='play'&&p.fall){if(k==='F5'||k==='Tab')e.preventDefault();return}
 if(handleOptions(e))return
 const slot=/^Digit[0-9]$/.test(k)&&(!e.ctrlKey||e.code.startsWith('Control'))?(Number(k.at(-1))+9)%10:-1
 if(mode==='gear'&&slot>=0){
  e.preventDefault()
  if(!e.repeat)bindSlot(slot,selected)
  return
 }
 if(['Tab','Space','ControlLeft'].includes(k)&&mode==='play'||k==='Tab'&&mode==='gear')e.preventDefault()
 if(e.repeat)return
 if(k==='Escape'||(k==='KeyP'&&['play','pause'].includes(mode))){back();return}
 if(mode==='handover'){
  if(k==='KeyF'||k==='Enter'&&document.activeElement?.dataset.do!=='declinePay'){e.preventDefault();complete()}
  return
 }
 if(mode==='loot'){e.preventDefault();lootKeys?.(k);return}
 if(mode==='locker'){if(k==='Tab'||k==='KeyF')e.preventDefault();lockerPanel?.key(k);return}
 if(mode==='play'&&p.skin){if(k==='F5'||k==='Tab')e.preventDefault();return}
 if(mode==='menu'&&k==='Enter'&&document.activeElement.tagName!=='BUTTON'){sound.unlock();deploy();return}
 if(mode==='play'&&(p.swap||p.scene)){if(k==='Enter'||k==='Space')action('skip');return}
 if(mode==='play'&&p.consume&&['KeyI','Tab','KeyF','KeyM','KeyJ','KeyG'].includes(k))return
 if(mode==='reader'){if(k==='KeyF'){e.preventDefault();back()}return}
 if(mode==='chat'&&k==='KeyF'){back();return}
 if(/^(?:Digit|Numpad)[1-9]$/.test(k)&&['chat','contract','market'].includes(mode)){
  const answer=overlay.querySelectorAll('.parley .choices .answer')[Number(k.at(-1))-1]
  if(answer&&!answer.disabled){e.preventDefault();answer.click()}
  return
 }
 if(mode==='ward'||mode==='mule'||mode==='samples'){
  if(k==='Enter'||k==='Space'||k==='KeyF'){e.preventDefault();if(!e.repeat)back()}
  return
 }
 if(mode==='threshold'){
  if(k==='KeyF'){e.preventDefault();back();return}
  if(k==='ArrowRight'||k==='ArrowLeft'){e.preventDefault();action('leaf'+((leaf+archiveSize+(k==='ArrowLeft'?-1:1))%archiveSize))}
  return
 }
 if(mode==='play'&&p.inMessel&&!['KeyW','KeyA','KeyS','KeyD','KeyF','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','ShiftLeft','ShiftRight','F5','F9','Space'].includes(k))return
 if(k==='KeyM'&&['play','pda'].includes(mode)){sound.unlock();action('pda');return}
 if(mode==='play'&&p.opening){
  if(k==='Enter'||k==='Space'){e.preventDefault();action('skip')}
  return
 }
 if(k==='KeyI'&&mode==='menu'||(k==='KeyI'||k==='Tab')&&['gear','play'].includes(mode)){action('gear');return}
 if(mode!=='play')return
 keys.add(k)
 if(k==='KeyB'&&!e.repeat&&!p.tool&&!p.blade&&!p.skin&&!p.consume&&!p.reload){
  const id=p.gear[p.gun]
  if(base(id)==='stk47'){
   notify('StK-47  /  '+cycleStkMode(p,id))
   sound.cue('click',.28,.8)
  }
 }
 if(slot>=0){
  e.preventDefault()
  if(!e.repeat&&!p.consume)pickSlot(slot)
  return
 }
 if(k==='KeyR')game.reload()
 if(k==='KeyG'&&!e.repeat)game.heal()
 if(k==='KeyF'){e.preventDefault();interact()}
 if(k==='KeyT')action('lamp')
 if(k==='KeyC')action('stance')
 if(k==='KeyY')action('scan')
 if(k==='KeyZ')action('glass')
 if(k==='F9'){e.preventDefault();if(listSaves().some(s=>s.slot==='manual'))deploy('manual');else notify('You haven’t made a manual save yet')}
 if(k==='Space')input.jump=true
 if(k==='KeyJ'){altFire=true;input.tap=true}
})
window.addEventListener('keyup',e=>{
 // Release even after focus moved to an overlay or a modifier was pressed.
 const k=gameplayKey(cfg.hotkeys,e.code)
 keys.delete(k)
 if(k==='KeyJ')altFire=false
})
window.addEventListener('pagehide',()=>checkpoint())
function suspend(){mouse.cancel();clear();pause()}
window.addEventListener('blur',()=>{closeOptions();suspend()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
document.addEventListener('contextmenu',e=>e.preventDefault())
let turnAt=-Infinity,lastSwap=-Infinity,travel=0
document.addEventListener('wheel',e=>{
 if(mode!=='play'||p.fall||p.opening||p.scene||p.inMessel||e.ctrlKey||!e.deltaY)return
 e.preventDefault()
 const now=performance.now()
 if(now-turnAt>125||travel*e.deltaY<0)travel=0
 turnAt=now
 travel+=e.deltaY*(e.deltaMode?40:1)
 // Coalesce high-frequency trackpad movements into one mechanical detent.
 if(Math.abs(travel)<26)return
 const direction=-Math.sign(travel)
 travel=0
 if(p.consume||p.skin)return
 if((input.aim||touchAim||p.ads>=.25||p.opticZoom>.1)&&game.dial(input.aim||touchAim,direction))return
 if(now-lastSwap>128){pickSlot(cycleSlot(p,-direction));lastSwap=now}
},{passive:false})
const due=framePacer()
function loop(now){
 requestAnimationFrame(loop)
 if(!due(now,mode==='play'&&!benchmark?.running?cfg.fpsLimit:0))return
 metrics?.present(now,mode==='play')
 benchmark?.present(now,mode==='play'&&!p?.opening&&!p?.inMessel&&!p?.fall&&!p?.swap&&!p?.scene)
 if(mode!=='play')return
 const elapsed=(now-last)/1000,dt=simulationDelta(elapsed);last=now
 const has=k=>keys.has(k)
 input.forward=has('KeyW')-has('KeyS')-joystick.y
 input.right=has('KeyD')-has('KeyA')+joystick.x
 input.highReady=has('KeyH')
 input.lean=has('KeyE')-has('KeyQ')
 input.crouch=has('ControlLeft')
 input.run=has('ShiftLeft')||has('ShiftRight')||joystick.y<-.8
 if(coarse.matches)input.aim=touchAim||controls.aiming()
 if(has('ArrowLeft')||has('ArrowRight')||has('ArrowUp')||has('ArrowDown'))game.look((has('ArrowRight')-has('ArrowLeft'))*dt*850,(has('ArrowDown')-has('ArrowUp'))*dt*550)
 controls.lockChanged()
 const pointerFire=input.fire
 if(altFire)input.fire=true
 game.lab.begin()
 try{game.update(elapsed,input)}finally{game.lab.end()}
 const drop=p.cacheState?.air
 if(mode==='play'&&p.legalNotice==='pending'&&!p.scene&&!p.swap&&!p.fall&&p.hp>0){
  p.legalNotice='read';showInfo(legalText,'Registration expired');checkpoint()
 }
 if(mode==='play'&&drop&&!p.cacheState.muleRead&&!p.inMessel&&!p.opening&&!p.consume&&!p.scene&&!p.skin&&!p.fall&&p.hp>0&&Math.hypot(p.x-drop.x,p.z-drop.z)<52){
  p.cacheState.muleRead=true
  show('mule');checkpoint()
 }
 if(mode==='play'&&!study&&!p.opening&&p.hp>0&&now-lastSave>=14000&&
    autoDue(now-lastSave,performance.now()-now,p,pointerFire||altFire))checkpoint()
 input.fire=pointerFire&&mode==='play'&&!p.skin
}
requestAnimationFrame(loop)

canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()})
canvas.addEventListener('webglcontextrestored',()=>location.reload())

if(study)deploy(null,true,identity({name:'Warden',nameMode:'callsign'}))
else if(new URLSearchParams(location.search).has('model'))inspectModels(new URLSearchParams(location.search).get('model'))
else if(new URLSearchParams(location.search).has('creator'))show('creator')
