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
import {conditions,inTor} from '../dist/sector.js'
import {icon} from '../dist/icons.js'
import {base,spec} from '../dist/rig.js'
import {lightAttacks} from '../dist/knife-combo.js'
import {snapshot,restore} from '../dist/vault.js'
import {playerBody} from '../dist/player-body.js'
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
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
const touchAction=html.match(/<button id="toggleCamera"[^>]* data-do="([^"]+)"/)?.[1]
const script=`"use strict"
 let mode='play',t=0,altFire=false,prevPrompt='',prevAmmo='',knifeTail=null
 const view=cam.clone(false),turns=frameLook(),cfg=preferences,abs=Math.abs
 let controls={setFreeLook:on=>{input.freeLook=on&&canFreeLook()}},touchAim=false
 const game={toggleCamera,select,reload,equipPacked,tool:name=>actions.tool(p,name)},ui={draw,notify},nextLight=lightAttacks()
 ${main('let lastAimLeft','function clear()')}
 ${main('function pickSlot(i)','let cargo=null')}
 ${main("document.addEventListener('click'","overlay.addEventListener('change'")}
 ${main("window.addEventListener('keydown'","window.addEventListener('pagehide'")}
 ${game('let shoulder=', 'const dynamics=')}
 ${game('function select(g)','const shot=new')}
 ${game('let shotWeapon=', 'function damage(')}
 ${game('function startKnife(', 'const cut=V()')}
 function probe(){
  ${main("const has=k=>keys.has(k)","if(coarse.matches)input.aim")}
  cover.update(dt,p,input)
 }
 function frame(){
  t+=dt
  frameAim(cam,p,67)
  ${game('const third=avatar.frame', 'if(weapon.transfer.moving)')}
  ${game('ui.draw(p,lightning*',"metrics?.phase?.('render submission')")}
 }
 function useWeapon(){
  const occupied=p.tool||p.consume
  ${game('const held=p.gear[p.gun],bow=', 'const follow=!occupied')}
  rounds.update(dt)
 }
 function turn(x,y){
  turns.add(x,y)
  ${game('const free=input.freeLook','inertia.look(p.yaw')}
 }
 return {frame,probe,useWeapon,turn,input,view,mode:next=>mode=next}
`
const land={features:[],ruins:[],dens:[],indoors:()=>null}
function session({gun,eye}={},saved,extra=[]){
 const p=fresh()
 initRun(p);stats(p);zero(p)
 Object.assign(p,{elapsed:0,x:3,y:0,z:7,yaw:0,pitch:0,known:new Set(),seen:new Set(),ledger:[],
  climate:conditions(0),ads:0,hit:0,hurt:0,kick:0,walk:0,sprint:0,stance:0,delay:0})
 if(saved)restore(p,JSON.parse(JSON.stringify(saved)),land,0,()=>{})
 const elements={},noop=()=>{},classList={toggle:noop,remove:noop}
 const $=id=>elements[id]??={dataset:{},style:{setProperty:noop},classList,parentElement:{classList}}
 const window=new EventTarget(),input={},notes=[],views=[],shots=[],sound={drawKnife:noop,click:noop,cue:noop,unlock:noop}
 const document=new EventTarget()
 document.closest=()=>({dataset:{do:touchAction},hasAttribute:()=>false})
 const touch=()=>document.dispatchEvent(new Event('click'))
 const press=(code,down,options)=>window.dispatchEvent(Object.assign(new Event(down?'keydown':'keyup'),{code,...options}))
 const key=(code='KeyV',options)=>{press(code,true,options);press(code,false)}
 const cam=new PerspectiveCamera(67,16/9,.045,192),scene=new Scene(),hands={},wild={alert:noop}
 cam.position.set(p.x,ground(p.x,p.z)+1.67,p.z)
 scene.add(cam)
 const phys=collision([{x:3,z:4,w:6,h:3,y:0,d:.2},...extra])
 const cover=coverTilt(cam,eye,gun,phys)
 const rounds=magazine(phys,[],new Ray(),noop,noop,noop,ray=>shots.push(ray.clone()))
 const env={commandKey,gameplayKey,hint,normalizeHotkeys,canLook,frameLook,simulationDelta:d=>d,lookScale:()=>1,preferences:{sense:50,hotkeys:normalizeHotkeys()},p,drawSlot,slotsFor,consumable,provisions,use,guns,actions:kitActions(scene,land,phys,cam,sound,{notify:s=>notes.push(s)}),window,input,keys:new Set(),notify:s=>notes.push(s),sound,session:true,study:false,studioMode:false,authorMode:false,
  handleOptions:()=>false,$,xpNext,icon,itemIcon,items,base,spec,inTor,coarse:{matches:false},talk:(id,text)=>{$(id).textContent=text},drawTape:noop,
  crossingHint:p=>p.note,crossingNotice:note=>note,forecastDial:noop,showBodies:noop,observe:noop,equipmentHUD:noop,playerBody,aimLeft,frameAim,
  cam,scene,land,phys,ground,stands:null,eye,cuesFor,joystick:{x:0,y:0},document,ignoreClick:false,indoor:null,cover,lightning:0,dt:.016,
  prepareWorld:noop,metrics:null,hands,inertia:{applyView:noop,restoreView:noop},
  fieldPass:{draw:(s,view,held)=>views.push({third:held===null,eye:view.position.clone()})},
  rounds,lightAttacks,recoil,gunSound:noop,outgoing:{start:noop},trace:null,enemies:[],wild,hostiles:wild,life:wild,deer:wild,lab:{state:{kick:1}}}
 const driver=new Function(...Object.keys(env),script)(...Object.values(env))
 const render=()=>{driver.frame();return views.at(-1).third}
 return {...driver,cfg:env.preferences,p,key,press,touch,$,notes,render,cam,shots,cover,views}
}

test('World and hand submissions continue through remapped HUD prompts in both views',t=>{
 const {p,key,render,views,$}=session()
 const rifle=p.gear.val,loaded=p.mag[rifle]
 useKeyHints({KeyF:'KeyU',KeyC:'KeyN',KeyM:'KeyL',KeyR:'KeyT',Tab:'KeyO'})
 t.after(()=>useKeyHints())
 for(const third of [false,true]){
  if(third)key()
  const draw=(id,pattern)=>{
   const before=views.length
   assert.equal(render(),third)
   assert.equal(views.length,before+1)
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
 }
 p.inMessel=true;p.focus={what:'reader',text:'Intake'}
 assert.equal(render(),false)
 assert.match($('prompt').innerHTML,/>U<.*Intake/)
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
   assert.equal(resumed.render(),false)
   assert.match(resumed.$('noticeEvent').textContent,/Lost supplies/)
   resumed.key()
   assert.equal(resumed.render(),true)
  }
  if(second===130||second===160)key()
  assert.equal(render(),second>=130&&second<160)
  assert.equal(views.length,second+1)
  assert.equal($('noticeEvent').hidden,second<start||second>=end)
 }
 assert.ok(start<120&&end>120&&end<230)
 assert.equal(p.mag[p.gear.val],ammo-1)
})

test('V toggles once per press in play and never attacks or queues an attack in menus and scripted states',()=>{
 const {p,key,notes,mode,useWeapon,touch}=session()
 for(const name of ['menu','loading','pause','gear','pda','chat','creator','models','reader']){
  mode(name);key()
 }
 mode('play')
 for(const flag of ['swap','scene','opening','skin','fall','consume','inMessel']){
  p[flag]=true;key();touch();p[flag]=false
 }
 key('KeyV',{altKey:true});key('KeyV',{metaKey:true})
 assert.deepEqual(notes,[])
 const before=structuredClone(p)
 key();key('KeyV',{repeat:true});key()
 assert.deepEqual(notes,['Third person','First person'])
 assert.deepEqual(p,before)
 useWeapon()
 assert.equal(p.mag[p.gear.val],before.mag[p.gear.val])
 assert.ok(!p.blade&&!p.queuedCut)
 p.gear.knife=null
 touch();key('KeyV',{ctrlKey:true})
 assert.deepEqual(notes.slice(2),['Third person','First person'])
 assert.ok(!p.blade&&!p.queuedCut)
})

test('V preserves live aim, reload, hit marker and knife attacks across a checkpoint',async t=>{
 const rig=await viewer(t)
 const {p,key,press,render,$,cam,shots,probe,useWeapon,cover}=session(rig)
 assert.equal(render(),false)
 key()
 assert.equal(render(),true)
 assert.equal($('aim').style.left,'50%')
 assert.equal($('hit').style.left,$('aim').style.left)
 const mag=p.mag[p.gear.val],eye=cam.position.clone()
 press('KeyH',true);probe()
 assert.ok(cover.manual)
 assert.equal(render(),true)
 press('KeyH',false)
 cam.position.z=p.z=4.38;probe()
 assert.ok(!cover.manual&&cover.blocked)
 key('KeyJ');useWeapon()
 assert.equal(render(),true)
 assert.equal(p.mag[p.gear.val],mag)
 assert.equal(shots.length,0)
 cam.position.z=p.z=eye.z
 for(let i=0;i<25;i++)probe()
 assert.ok(cover.ready())
 assert.equal(render(),true)
 key('KeyJ');useWeapon()
 assert.equal(p.mag[p.gear.val],mag-1)
 assert.ok(shots[0].origin.equals(eye))
 assert.ok(shots[0].direction.z<-.97&&shots[0].direction.x>.14)
 key('KeyR');key()
 assert.ok(p.reload>0)
 assert.equal(render(),false)
 key()
 assert.equal(render(),true)
 assert.match($('ammo').innerHTML,/RELOADING/)
 p.ads=1
 assert.equal(render(),true);assert.equal($('aim').style.opacity,1)
 p.ads=0
 key('Digit2')
 assert.equal(render(),true)
 assert.equal(p.gun,'pm')
 const saved=snapshot(p,land,0)
 assert.ok(!('shoulder' in saved.data))
 const next=session(rig,saved)
 assert.equal(next.p.gun,'pm')
 assert.equal(next.p.mag[p.gear.val],mag-1)
 assert.equal(next.render(),false)
 next.key();next.key('Digit1')
 assert.equal(next.render(),true)
 assert.match(next.$('ammo').innerHTML,/FM-500/)
 next.p.delay=0;next.key('KeyJ');next.useWeapon()
 assert.equal(next.p.blade.heavy,false)
 next.key()
 assert.equal(next.render(),false)
 assert.equal(next.p.gun,'knife')
 assert.equal(next.p.blade.phase,0)
})

test('Left Alt orbits without turning the body and returns smoothly, firing and V cancel immediately',()=>{
 const {input,press,p,cam,view,turn,render,key,$}=session()
 key()
 press('AltLeft',true)
 assert.ok(input.freeLook)
 turn(420,-80);render()
 assert.equal(p.yaw,0);assert.equal(p.pitch,0)
 assert.ok(view.rotation.y< -1&&view.rotation.x>.1)
 assert.equal($('aim').style.opacity,0)
 press('AltLeft',false)
 turn(0,0);render()
 assert.ok(view.rotation.y> -1&&view.rotation.y<0)
 input.fire=true;turn(0,0);render()
 assert.ok(view.quaternion.equals(cam.quaternion))
 input.fire=false
 press('AltLeft',true)
 turn(-620,0);render()
 assert.ok(view.rotation.y>1)
 key()
 assert.equal(render(),false)
 assert.ok(!input.freeLook)
 key();render()
 assert.equal(view.rotation.y,0)
})

test('A clear shoulder over a post cannot spend ammunition on a blocked shot',()=>{
 const {key,p,$,render,shots,notes,useWeapon}=session({},null,[{x:3.24,z:5.7,w:.15,h:3,y:0,d:.1}])
 key();p.ads=1
 let blocked
 $('aim').classList={toggle(k,value){if(k==='blocked')blocked=value}}
 assert.ok(render());assert.equal(blocked,true)
 const n=p.mag[p.gear.val]
 key('KeyJ');useWeapon()
 assert.equal(shots.length,0)
 assert.equal(p.mag[p.gear.val],n)
 assert.equal(notes.at(-1),'Line of fire blocked')
 key()
 assert.equal(render(),false)
 assert.equal(blocked,false)
 assert.equal($('aim').style.opacity,0)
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
