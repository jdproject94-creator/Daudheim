import {feedReadout} from '../dist/camera-feed.js'
import {stowPhase} from '../dist/sword-timing.js'
import {minuteSeconds} from "../dist/world-clock.js"
import {hornAlert} from '../dist/horn-alert.js'
import {holdupNotice} from '../dist/holdup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {commandKey,gameplayKey,normalizeHotkeys} from '../dist/hotkeys.js'
import {hint,useKeyHints} from '../dist/key-hints.js'
import {PerspectiveCamera,Ray,Scene} from '../dist/lib/three.module.min.js'
import {drawSlot,slotsFor,assignSlot,consumable,provisions} from '../dist/hotbar.js'
import {kitActions} from '../dist/fieldkit.js'
import {guns} from '../dist/arsenal.js'
import {fresh,stats,xpNext,itemIcon,items,use} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {field} from '../dist/field.js'
import {conditions} from '../dist/sector.js'
import {fieldReadings} from '../dist/field-readings.js'
import {formatClock,formatTemperature,setDisplayUnits} from '../dist/display-units.js'
import {icon} from '../dist/icons.js'
import {base,spec} from '../dist/rig.js'
import {createMelee} from '../dist/game-melee.js'
import {lightAttacks} from '../dist/knife-combo.js'
import {snapshot,restore} from '../dist/vault.js'
import {aimLeft,frameAim} from '../dist/weapon-hud.js'
import {zero,recoil} from '../dist/handling.js'
import {canLook,frameLook} from '../dist/look-input.js'
import {magazine} from '../dist/ballistics.js'
import {ground} from '../dist/terrain.js'
import {collision} from '../dist/movement.js'
import {coverTilt} from '../dist/cover-tilt.js'
import {cuesFor} from '../dist/forge-rig.js'
import {viewer} from './talon-viewer.mjs'

// As in title-load, exercise the shipping event handlers without a browser.
// Keep the camera, HUD, weapon dispatch and bullet pool on the same player.
function source(file){
 const code=readFileSync(new URL('../dist/'+file+'.js',import.meta.url),'utf8')
 return (a,b)=>{
  const i=code.indexOf(a),j=code.indexOf(b,i)
  assert.ok(i>=0&&j>i,file+' / '+a)
  return code.slice(i,j)
 }
}
const main=source('main'),game=source('game')
const hud=source('main-hud'),inputEvents=source('main-input'),camera=source('game-camera')
const combat=source('game-combat'),render=source('game-render')
const script=`"use strict"
 const minuteSeconds=${minuteSeconds},view=cam.clone(false),turns=frameLook(),cfg=preferences,abs=Math.abs
 const game={select,reload,equipPacked,holdupNotice,tool:name=>actions.tool(p,name)},ui={draw,notify},nextLight=lightAttacks()
 const app={mode:'play',p,game,session,altFire:false,touchAim:false,prevPrompt:'',prevAmmo:''}
 const runtime={p,t:0,lightning,indoor,nextLight,knifeTail:null}
 ${hud('let lastAimLeft','return {drawVitals,draw}')}
 ${main('function pickSlot(i)','const {refreshBag,bagFeedback}')}
 ${inputEvents("window.addEventListener('keydown'","window.addEventListener('pagehide'")}
 ${camera('function syncView()', 'return {camera,syncView}')}
 ${combat('function select(g)','const shot=new')}
 ${combat('runtime.shotWeapon=', 'function damage(')}
 const {startKnife,swordInput}=createMelee({runtime,sound,ui,V:()=>cam.position.clone()})
 function probe(){
  ${main("const has=k=>keys.has(k)","if(coarse.matches)input.aim")}
  cover.update(dt,p,input)
 }
 function frame(stowing=false){
  runtime.t+=dt
  frameAim(cam,p,67)
  syncView()
  ${render('const overhead=runtime.iso',"metrics?.phase?.('render submission')")}
 }
 function useWeapon(){
  const occupied=p.tool||p.consume
  ${game('const held=p.gear[p.gun],bow=', 'const follow=!occupied')}
  rounds.update(dt)
 }
 function turn(x,y){
  turns.add(x,y)
  ${game('turns.apply(p,cfg.sense','inertia.look(p.yaw')}
 }
 return {runtime,frame,probe,useWeapon,turn,input,view,mode:next=>app.mode=next}
`
const land={features:[],ruins:[],dens:[],indoors:()=>null}
function session({gun,eye}={},saved){
 const p=fresh()
 initRun(p);stats(p);zero(p)
 Object.assign(p,{elapsed:0,x:3,y:0,z:7,yaw:0,pitch:0,known:new Set(),seen:new Set(),ledger:[],
  climate:conditions(0),ads:0,hit:0,hurt:0,kick:0,walk:0,sprint:0,stance:0,delay:0})
 if(saved)restore(p,JSON.parse(JSON.stringify(saved)),land,0,()=>{})
 const sweeps=[],elements={},noop=()=>{},classList={toggle:noop,remove:noop}
 const $=id=>elements[id]??={dataset:{},style:{setProperty:noop},classList,parentElement:{classList}}
 const window=new EventTarget(),input={},notes=[],views=[],shots=[],sound={drawKnife:noop,click:noop,cue:noop,unlock:noop}
 const press=(code,down,options)=>window.dispatchEvent(Object.assign(new Event(down?'keydown':'keyup'),{code,...options}))
 const key=(code,options)=>{press(code,true,options);press(code,false)}
 const cam=new PerspectiveCamera(67,16/9,.045,192),scene=new Scene(),hands={},wild={alert:noop}
 cam.position.set(p.x,ground(p.x,p.z)+1.67,p.z)
 scene.add(cam)
 const phys=collision([{x:3,z:4,w:6,h:3,y:0,d:.2}])
 const cover=coverTilt(cam,eye,gun,phys)
 const rounds=magazine(phys,[],new Ray(),noop,noop,noop,ray=>shots.push(ray.clone()))
 const env={feedReadout,stowPhase,createMelee,hornAlert,holdupNotice,commandKey,gameplayKey,hint,normalizeHotkeys,canLook,frameLook,simulationDelta:d=>d,lookScale:()=>1,preferences:{sense:50,hotkeys:normalizeHotkeys()},p,drawSlot,slotsFor,consumable,provisions,use,guns,actions:kitActions(scene,land,phys,cam,sound,{notify:s=>notes.push(s)}),window,input,keys:new Set(),notify:s=>notes.push(s),sound,session:true,study:false,studioMode:false,authorMode:false,
  handleOptions:()=>false,$,xpNext,icon,itemIcon,items,base,spec,readings:fieldReadings(),indoor:null,formatClock,formatTemperature,coarse:{matches:false},talk:(id,text)=>{$(id).textContent=text},drawTape:noop,
  crossingHint:p=>p.note,crossingNotice:note=>note,forecastDial:noop,showBodies:noop,observe:noop,equipmentHUD:noop,aimLeft,frameAim,
  cam,scene,land,phys,ground,stands:null,eye,cuesFor,joystick:{x:0,y:0},cover,lightning:0,dt:.016,
  prepareWorld:noop,metrics:null,hands,weapon:{transfer:{moving:false},tablet:{active:false}},displayPatrols:{begin:noop,end:noop},packed:{begin:noop,end:noop},
  print:{draw:(s,view,held,eye,light,sweep)=>{sweeps.push(sweep);assert.equal(s,scene);assert.equal(held,hands);views.push(view.position.clone())}},
  rounds,lightAttacks,recoil,gunSound:noop,outgoing:{start:noop,draw:noop,clear:noop},trace:null,enemies:[],wild,hostiles:wild,life:wild,deer:wild,smallGame:wild,lab:{state:{kick:1}}}
 const driver=new Function(...Object.keys(env),script)(...Object.values(env))
 const render=()=>{
  const before=views.length
  driver.frame()
  assert.equal(views.length,before+1)
  assert.ok(views.at(-1).equals(cam.position))
 }
 return {...driver,sweeps,tablet:env.weapon.tablet,transfer:env.weapon.transfer,cfg:env.preferences,p,key,press,$,notes,render,cam,shots,cover,views}
}

test('World and hand submissions continue through remapped HUD prompts',t=>{
 const {p,render,$}=session()
 const rifle=p.gear.val,loaded=p.mag[rifle]
 useKeyHints({KeyF:'KeyU',KeyC:'KeyN',KeyM:'KeyL',KeyR:'KeyT',Tab:'KeyO'})
 t.after(()=>useKeyHints())
 const draw=(id,pattern)=>{
  render()
  assert.match(id==='prompt'?$(id).innerHTML:$(id).textContent,pattern)
 }
 p.note='Crossing';p.focus={text:'Talk'}
 draw('prompt',/>U<.*Talk/)
 assert.equal($('stoneHint').innerHTML,'Crossing')
 p.note='';p.focus=null;p.nearHeat=true;p.hp=70
 draw('hearth',/^N .*Crouch/)
 p.nearHeat=false;p.points=1
 draw('noticeEvent',/^L .*skill point/)
 p.points=0;p.event={name:'Signal',until:p.elapsed+60}
 draw('noticeEvent',/^L .*Signal/)
 p.event=null;p.mag[rifle]=0
 draw('prompt',/>T<.*Reload/)
 p.mag[rifle]=loaded;p.gun=null
 draw('prompt',/>O<.*Equip a weapon/)
 p.gun='val'
 p.inMessel=true;p.focus={what:'reader',text:'Intake'}
 render()
 assert.match($('prompt').innerHTML,/>U<.*Intake/)
 assert.equal($('locationName').textContent,'Messel Pit')
 assert.equal($('airTemperature').textContent,'9°C')
 p.checkingIn=true
 render()
 assert.equal($('locationName').textContent,'Field Cam Intake')
})

test('The first timed supply notice cannot stall the field or hide the held weapon',()=>{
 const {p,render,key,views,$,useWeapon}=session()
 const world=field(new Scene(),{...land,features:[],fields:[]},{blocked:()=>false},{cue(){}},{notify(){}})
 // Keep the rover fixed and place the player well outside the town safe zone.
 p.bivouac={day:p.climate.day}
 p.x=600
 const start=p.nextEvent,ammo=p.mag[p.gear.val]
 let end
 for(let second=0;second<230;second++){
  p.elapsed=second
  if(second<=start||second===end)world.events(p)
  if(second===start){
   assert.equal(p.event?.id,'box')
   end=p.event.until
  }
  if(second===120){
   key('KeyJ');useWeapon()
   p.water=0
   const resumed=session({},snapshot(p,land,0))
   assert.equal(resumed.p.water,0)
   assert.equal(resumed.p.mag[p.gear.val],ammo-1)
   resumed.render()
   assert.match(resumed.$('noticeEvent').textContent,/Lost supplies/)
  }
  render()
  assert.equal(views.length,second+1)
  assert.equal($('noticeEvent').hidden,second<start||second>=end)
 }
 assert.ok(start<120&&end>120&&end<230)
 assert.equal(p.mag[p.gear.val],ammo-1)
})

test('The field view command never directly displaces the eye or queues an attack',()=>{
 const {p,key,turn,render,notes,useWeapon}=session()
 const before=structuredClone(p)
 for(const options of [{},{repeat:true},{altKey:true}])key('KeyV',options)
 assert.deepEqual(notes,[])
 assert.deepEqual(p,before)
 useWeapon()
 assert.equal(p.mag[p.gear.val],before.mag[p.gear.val])
 assert.ok(!p.blade&&!p.queuedCut)
 turn(30,-15)
 assert.ok(p.yaw<0&&p.pitch>0)
 render()
})

test('First-person clearance, reload, sights and knife attacks survive a checkpoint',async t=>{
 const rig=await viewer(t)
 const {p,key,press,render,$,cam,shots,probe,useWeapon,cover}=session(rig)
 render()
 assert.equal($('aim').style.left,'50%')
 assert.equal($('hit').style.left,$('aim').style.left)
 const mag=p.mag[p.gear.val],eye=cam.position.clone()
 press('KeyU',true);probe()
 assert.ok(cover.manual)
 render()
 press('KeyU',false)
 cam.position.z=p.z=4.38;probe()
 assert.ok(!cover.manual&&cover.blocked)
 key('KeyJ');useWeapon()
 render()
 assert.equal(p.mag[p.gear.val],mag)
 assert.equal(shots.length,0)
 cam.position.z=p.z=eye.z
 for(let i=0;i<25;i++)probe()
 assert.ok(cover.ready())
 render()
 key('KeyJ');useWeapon()
 assert.equal(p.mag[p.gear.val],mag-1)
 assert.ok(shots[0].origin.equals(eye))
 assert.ok(shots[0].direction.z<-.97&&Math.abs(shots[0].direction.x)<.04)
 key('KeyR')
 assert.ok(p.reload>0)
 render()
 assert.match($('ammo').innerHTML,/RELOADING/)
 p.ads=1
 render();assert.equal($('aim').style.opacity,0)
 p.ads=0
 key('Digit2')
 render()
 assert.equal(p.gun,'pm')
 const saved=snapshot(p,land,0)
 const next=session(rig,saved)
 assert.equal(next.p.gun,'pm')
 assert.equal(next.p.mag[p.gear.val],mag-1)
 next.render()
 next.key('Digit1')
 next.render()
 assert.match(next.$('ammo').innerHTML,/FM-500/)
 next.p.delay=0;next.key('KeyJ');next.useWeapon()
 assert.equal(next.p.blade.heavy,false)
 next.render()
 assert.equal(next.p.gun,'knife')
 assert.equal(next.p.blade.phase,0)
})

test('number keys draw the remapped weapon instance, held supplies and tools after restoring',()=>{
 const {p,key}=session()
 p.bag.push('val')
 assignSlot(p,7,'stk47')
 assignSlot(p,3,'knife')
 assignSlot(p,0,'val')
 assignSlot(p,1,'water')
 assignSlot(p,2,'kit')
 key('Digit4');assert.equal(p.gun,'knife')
 key('Digit8');assert.equal(p.gear[p.gun],'stk47')
 key('Digit1');assert.equal(p.gear[p.gun],'val')
 key('Digit2');assert.equal(p.tool,'water');assert.equal(p.water,2)
 key('Digit3');assert.equal(p.tool,'kit');assert.equal(p.kit,3)
 key('Digit0');assert.equal(p.tool,'binoculars')
 key('Digit9');assert.equal(p.tool,'echo')
 key('Digit8');assert.equal(p.tool,null)
 const next=session({},JSON.parse(JSON.stringify(snapshot(p,land,0))))
 assert.deepEqual(next.p.hotbar,p.hotbar)
 next.key('Numpad4');assert.equal(next.p.gun,'knife')
 next.key('Digit8');assert.equal(next.p.gear[next.p.gun],'stk47')
 next.cfg.hotkeys.Digit8='KeyX'
 next.key('Digit4');next.key('Digit8');assert.equal(next.p.gun,'knife')
 next.key('KeyX');assert.equal(next.p.gear[next.p.gun],'stk47')
})

test('emission text follows the pulse through warning, exposure, shelter and all clear',()=>{
 const {p,render,$}=session()
 function check(pattern){
  render()
  assert.equal($('pulse').hidden,!pattern)
  assert.equal($('pulseText').hidden,$('pulse').hidden)
  if(pattern)assert.match(['hornTitle','hornAction','hornClock'].map(id=>$(id).textContent).join(' '),pattern)
 }
 check()
 p.emission={left:35.2,sheltered:false}
 check(/Gjallarhorn warning Seek shelter 00:20/i)
 p.emission.sheltered=true
 check(/Stay sheltered 00:20/i)
 p.emission.left=12
 check(/Gjallarhorn.*Sheltered.*00:12/i)
 p.emission.sheltered=false
 check(/Gjallarhorn active Seek shelter 00:12/i)
 p.emission=null
 check()
})

test('Wunder alerts, timed notices and hearth prompts clear independently of the navigation readout',()=>{
 const {p,render,$}=session()
 const visible=(id,pattern)=>{
  assert.equal($(id).hidden,!pattern,id)
  if(pattern)assert.match($(id).textContent,pattern)
 }
 render()
 for(const id of ['hazardEntry','noticeEvent','hearth'])visible(id)
 assert.equal($('locationName').textContent,'The Tor')
 p.hazard={name:'Nadel'}
 p.event={name:'Lost supplies',until:p.elapsed+15}
 p.nearHeat=true;p.hp=70
 render()
 visible('hazardEntry',/Nadel/i)
 assert.match($('hazardEntry').textContent,/Move clear/i)
 assert.equal($('locationName').textContent,'The Tor')
 assert.equal($('range').textContent,'')
 visible('noticeEvent',/Lost supplies.*3 min/i)
 visible('hearth',/Crouch/i)
 p.nav={name:'Stonefall',kind:'Beacon'}
 p.guide={x:p.x+40,z:p.z}
 p.hazard={name:'Kiln'}
 p.elapsed=p.event.until
 p.warm=true
 render()
 visible('hazardEntry',/Kiln/i)
 assert.doesNotMatch($('hazardEntry').textContent,/Nadel/i)
 assert.equal($('locationName').textContent,'The Tor')
 assert.equal($('target').textContent,p.nav.name)
 assert.match($('range').textContent,/Beacon.*40 m\s+E$/)
 visible('noticeEvent')
 visible('hearth',/Healing/i)
 p.hazard=null
 render()
 visible('hazardEntry')
 visible('hearth',/Healing/i)
 p.nearHeat=p.warm=false
 render()
 for(const id of ['hazardEntry','noticeEvent','hearth'])visible(id)
 assert.equal($('locationName').textContent,'The Tor')
 assert.equal($('target').textContent,p.nav.name)
 assert.match($('range').textContent,/Beacon.*40 m\s+E$/)
})

test('the Muninn header and weather display follow live units without touching field time',t=>{
 const {p,render,$,cfg}=session()
 t.after(()=>setDisplayUnits({}))
 p.climate=conditions(300)
 render()
 assert.equal($('logClock').textContent,'6:40 AM')
 assert.match($('airTemperature').textContent,/^-?\d+°C$/)
 assert.equal($('locationName').textContent,'The Tor')
 assert.equal($('target').textContent,'')
 Object.assign(cfg,{clockFormat:'24h',temperatureUnit:'F'})
 setDisplayUnits(cfg)
 render()
 assert.equal($('logClock').textContent,'06:40')
 assert.match($('airTemperature').textContent,/^-?\d+°F$/)
 assert.equal(p.climate.clock,'06:40')
 p.inMessel=true;p.focus={what:'reader'}
 render()
 assert.equal($('airTemperature').textContent,'48°F')
})

test('one nearby convoy result enters the timed log once while live holdups keep their bearing',()=>{
 const {p,render,$,notes}=session()
 const report={x:p.x,z:p.z,text:'Freight recovered',until:80}
 p.life={at:74,holdupNews:report,holdups:[0],squads:[
  {x:p.x,z:p.z-30,unit:'Clover',heldBy:1},{unit:'Jackdaw',holdup:{}}]}
 render()
 assert.match($('noticeEvent').textContent,/Jackdaw.*Clover.*30 m N/)
 p.life.holdups=[]
 render();render()
 assert.equal(holdupNotice(p),report.text)
 assert.deepEqual(notes.filter(n=>n===report.text),[report.text])
 p.life.at=81
 assert.equal(holdupNotice(p),null)
})

test('only a fully drawn hip weapon passes its sweep to the final composite',()=>{
 const {frame,runtime,transfer,tablet,sweeps,p}=session()
 const sweep={x:.002,y:-.001}
 runtime.free={left:0,top:50,sweep}
 frame();assert.equal(sweeps.at(-1),sweep)
 frame(true);assert.equal(sweeps.at(-1),null)
 transfer.moving=true;frame();assert.equal(sweeps.at(-1),null)
 transfer.moving=false;p.reload=1;frame();assert.equal(sweeps.at(-1),null)
 p.reload=0;p.ads=.8;frame();assert.equal(sweeps.at(-1),null)
 p.ads=.00003;frame();assert.equal(sweeps.at(-1),sweep)
 tablet.active=true;tablet.frame=()=>({})
 frame();assert.equal(sweeps.at(-1),null)
})

test('compass uses map metres and follows the active guide or clears the distance',()=>{
 const {p,render,$}=session()
 Object.assign(p,{x:-73,z:100,nav:{name:'Ridge',kind:'Beacon'},guide:{x:-70,z:96}})
 render()
 assert.equal($('coordinates').textContent,'W0073  S0100')
 assert.equal($('waypointDistance').textContent,'5 m')
 assert.match($('range').textContent,/5 m/)
 p.x=12;p.z=-6
 p.guide={x:12,z:-6}
 render()
 assert.equal($('coordinates').textContent,'E0012  N0006')
 assert.equal($('waypointDistance').textContent,'0 m')
 p.nav=null
 render()
 assert.equal($('waypointDistance').textContent,'')
 assert.ok($('track').hidden)
})

test('magazine meter follows loaded rounds, low ammo and modified capacity',()=>{
 const {p,render,$}=session()
 p.gun='pm';p.gear.pm='pm';p.mag.pm=13
 const counter=()=>{render();return $('ammo').innerHTML}
 assert.match(counter(),/--fill:100%/)
 p.mounts.pm={mag:'longmag'}
 assert.match(counter(),/--fill:76\./)
 p.mag.pm=3
 assert.match(counter(),/roundCount low"><b>03/)
 p.mag.pm=0
 assert.match(counter(),/--fill:0%/)
})

test('The sword routes aim into guard and a quick tap into a cut through the field controls',()=>{
 const {p,input,useWeapon}=session()
 p.gun='knife';p.gear.knife='zweihander';p.st=100
 input.aim=true
 for(let i=0;i<13;i++)useWeapon()
 assert.equal(p.swordGuard,1)
 assert.ok(!p.blade)
 input.aim=false;input.tap=true
 for(let i=0;i<13;i++)useWeapon()
 assert.equal(p.swordGuard,0)
 assert.ok(p.blade.sword&&!p.blade.heavy)
 assert.equal(p.st,82)
})
