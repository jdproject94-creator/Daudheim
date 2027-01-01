import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {travelKeys,retainTravelKeys} from '../dist/view-switch.js'
import {allowedHotkey,commandKey,gameplayKey,hotkeyGroups,keyName,normalizeHotkeys,setHotkey} from '../dist/hotkeys.js'

const defaults=normalizeHotkeys()
test('bindings stay unique after swaps, sparse saves, bad entries and a round trip',()=>{
 const actions=hotkeyGroups.flatMap(g=>g.bindings.map(([k])=>k))
 assert.equal(new Set(actions).size,actions.length)
 for(const action of actions){
  assert.ok(allowedHotkey(action)&&keyName(action))
  assert.equal(gameplayKey(defaults,action),action)
 }
 const swap=setHotkey(defaults,'KeyW','KeyR')
 assert.equal(swap.KeyR,'KeyW');assert.equal(swap.KeyW,'KeyR')
 assert.equal(defaults.KeyW,'KeyW')
 const layout=setHotkey(swap,'KeyW','KeyK')
 assert.equal(gameplayKey(layout,'KeyR'),'')
 assert.equal(gameplayKey(layout,'KeyK'),'KeyW')
 assert.deepEqual(normalizeHotkeys(JSON.parse(JSON.stringify(layout))),layout)
 const repaired=normalizeHotkeys({KeyW:'KeyS',KeyS:'KeyS',KeyP:'Escape',KeyM:null,unknown:'KeyK'})
 assert.equal(repaired.KeyW,'KeyS');assert.equal(repaired.KeyS,'KeyW')
 assert.equal(repaired.KeyP,'KeyP');assert.equal(repaired.KeyM,'KeyM')
 assert.equal(new Set(Object.values(repaired)).size,actions.length)
 for(const code of ['Escape','Enter','MetaLeft','AltLeft','F3','F4','F7','F8','F11','F12','__proto__','Unidentified'])
  assert.equal(setHotkey(layout,'KeyP',code),null)
})

// Exercise the shipped listeners and the same frame probe as camera-input.
const main=['main','main-input'].map(file=>readFileSync(new URL('../dist/'+file+'.js',import.meta.url),'utf8')).join('\n')
function slice(start,end){
 const i=main.indexOf(start),j=main.indexOf(end,i)
 assert.ok(i>=0&&j>i)
 return main.slice(i,j)
}
function driver(raw){
 const events={},log=[],input={},p={},keys=new Set(),cfg={hotkeys:normalizeHotkeys(raw)}
 const action=name=>log.push(name)
 const env={travelKeys,retainTravelKeys,window:{addEventListener(name,fn){events[name]=fn}},cfg,input,p,keys,commandKey,gameplayKey,
  session:true,authorMode:false,studioMode:false,study:false,benchmark:null,handleOptions:()=>false,
  action,notify:action,game:{heal:()=>action('heal'),reload:()=>action('reload'),select:action,iso:{active:false,close:false,swapShoulder(){if(!this.close)return false;action('shoulder');return true}}},back:()=>action('back'),checkpoint:()=>action('save'),
  listSaves:()=>[{slot:'manual'}],deploy:()=>action('load'),interact:()=>action('interact'),
  sound:{unlock(){}},lootKeys:action,joystick:{x:0,y:0}}
 const init=new Function(...Object.keys(env),`
  const app={mode:'play',altFire:false,p,session,game,lootKeys,toggleView:()=>action('view')}
  ${slice("window.addEventListener('keydown'","window.addEventListener('pagehide'")}
  return {mode:v=>app.mode=v,iso:(active,close)=>{game.iso.active=active;game.iso.close=close},beginSwitch(){app.viewChanging=true;retainTravelKeys(keys);input.tap=false;app.altFire=false},endSwitch(){app.viewChanging=false;retainTravelKeys(keys)},probe(){
   ${slice('const has=k=>keys.has(k)','if(coarse.matches)input.aim')}
   return {...input,altFire:app.altFire}
  }}
 `)(...Object.values(env))
 function press(code,extra={},type='keydown'){
  const e={code,target:{},preventDefault(){this.defaultPrevented=true},...extra}
  events[type](e)
  return !!e.defaultPrevented
 }
 return {...init,log,p,press,release:(code,extra)=>press(code,extra,'keyup')}
}
test('remapped movement, lean, sprint and held fire release even across focus changes',()=>{
 const d=driver({KeyW:'KeyK',KeyQ:'KeyX',ShiftLeft:'KeyL',KeyJ:'KeyG',ControlLeft:'KeyU'})
 for(const code of ['KeyW','KeyQ','ShiftLeft','KeyJ','ControlLeft'])d.press(code)
 assert.equal(d.probe().forward,0);assert.equal(d.probe().run,false)
 assert.deepEqual(d.log,['heal']) // J and G were swapped.
 assert.equal(d.probe().altFire,false);assert.equal(d.probe().lean,0)
 const held=['KeyK','KeyX','KeyL','KeyG','KeyU']
 for(const code of held)d.press(code)
 assert.equal(d.probe().forward,1);assert.equal(d.probe().lean,-1)
 assert.ok(d.probe().run&&d.probe().crouch&&d.probe().altFire)
 d.mode('settings')
 for(const code of held)d.release(code,{metaKey:true,target:{isContentEditable:true}})
 assert.equal(d.probe().forward,0);assert.equal(d.probe().lean,0)
 assert.ok(!d.probe().run&&!d.probe().crouch&&!d.probe().altFire)
 d.mode('play');d.p.inMessel=true;d.press('KeyK')
 assert.equal(d.probe().forward,1)
})
test('swapped reload and quick save respect repeats, native refresh, pause and quick load',()=>{
 const d=driver({F5:'KeyR',KeyP:'KeyU',F9:'KeyL'})
 assert.ok(d.press('F5'));assert.ok(d.press('F5',{repeat:true}))
 d.press('KeyR');d.press('KeyR',{repeat:true});d.press('KeyU')
 d.mode('pause');d.press('KeyR');d.press('KeyU')
 d.mode('play');d.press('F9');d.press('KeyL')
 assert.deepEqual(d.log,['reload','save','back','save','back','load'])
 d.mode('settings');assert.ok(d.press('F5'));d.press('KeyR');d.press('KeyU')
 assert.equal(d.log.length,6)
 d.press('Escape');assert.equal(d.log.at(-1),'back')
 const ctrl=driver({F5:'ControlRight'})
 ctrl.press('ControlRight',{ctrlKey:true})
 assert.equal(ctrl.press('F5',{ctrlKey:true}),false)
 assert.deepEqual(ctrl.log,['save'])
})
test('gameplay shortcuts follow their overlays without leaking into text or key capture',()=>{
 const d=driver({KeyF:'KeyG',KeyR:'KeyL',Tab:'KeyU',KeyM:'KeyN'})
 for(const extra of [{isComposing:true},{defaultPrevented:true},{target:{isContentEditable:true}},
  {target:{closest:()=>({})}},{metaKey:true},{altKey:true}])d.press('KeyG',extra)
 assert.deepEqual(d.log,[])
 d.press('KeyF');d.press('KeyG');d.press('KeyN')
 d.mode('pda');d.press('KeyN')
 d.mode('loot');d.press('KeyG');d.press('KeyL');d.press('KeyU');d.press('ArrowDown')
 d.mode('gear');d.press('KeyU')
 assert.deepEqual(d.log,['heal','interact','pda','pda','KeyF','KeyR','Tab','ArrowDown','gear'])
})

test('V switches view and preserves custom binds in older layouts',()=>{
 const d=driver()
 assert.equal(d.press('KeyV'),true)
 d.press('KeyV',{repeat:true})
 d.press('KeyV',{ctrlKey:true})
 assert.deepEqual(d.log,['view'])
 assert.ok(!d.probe().tap&&!d.probe().altFire)
 const old=normalizeHotkeys({KeyG:'KeyV'})
 assert.equal(old.KeyG,'KeyV');assert.equal(old.KeyV,'KeyG')
 const layout=setHotkey(defaults,'KeyR','KeyV')
 const rebound=driver(layout)
 rebound.press('KeyV');rebound.press('KeyR')
 assert.deepEqual(rebound.log,['reload','view'])
 rebound.mode('gear');rebound.press('KeyR')
 assert.deepEqual(rebound.log,['reload','view'])
})
test('orbit defaults to middle mouse and can move to a free keyboard key without mouse conflicts',()=>{
 assert.equal(defaults.MouseMiddle,'MouseMiddle')
 assert.equal(setHotkey(defaults,'KeyV','MouseMiddle'),null)
 assert.equal(setHotkey(defaults,'MouseMiddle','KeyW'),null)
 const layout=setHotkey(defaults,'MouseMiddle','KeyU')
 assert.equal(gameplayKey(layout,'MouseMiddle'),'')
 assert.equal(gameplayKey(layout,'KeyU'),'MouseMiddle')
 assert.deepEqual(normalizeHotkeys(layout),layout)
 const laterSwap=setHotkey(layout,'MouseMiddle','F5')
 assert.equal(laterSwap.MouseMiddle,'F5');assert.equal(laterSwap.F5,'KeyU')
 assert.deepEqual(normalizeHotkeys(laterSwap),laterSwap)
 assert.deepEqual(setHotkey(layout,'MouseMiddle','MouseMiddle'),defaults)
 assert.equal(normalizeHotkeys({KeyR:'MouseMiddle'}).KeyR,'KeyR')
})
test('Alt combinations leave movement, fire and system shortcuts alone',()=>{
 const d=driver({KeyW:'KeyK'})
 for(const code of ['AltRight','KeyK','ArrowLeft','KeyJ','Tab','F4']){
  assert.equal(d.press(code,{altKey:true}),false)
 }
 assert.equal(d.probe().forward,0)
 assert.ok(!d.probe().tap&&!d.probe().altFire)
 assert.deepEqual(d.log,[])
 assert.ok(d.press('AltLeft',{altKey:true}));assert.ok(d.probe().slow)
 d.press('AltLeft',{altKey:true,repeat:true});assert.ok(d.probe().slow)
 d.press('AltLeft',{altKey:true});assert.ok(!d.probe().slow)
})

test('held remapped travel continues without key repeat and release during switch is immediate',()=>{
 const d=driver({KeyW:'KeyK',KeyD:'KeyU',ShiftLeft:'KeyX'})
 d.press('KeyK');d.press('KeyX');d.press('KeyJ')
 d.beginSwitch()
 assert.equal(d.probe().forward,1);assert.equal(d.probe().run,true);assert.equal(d.probe().altFire,false)
 d.press('KeyJ');d.press('KeyR');d.press('KeyU')
 assert.equal(d.probe().right,1);assert.deepEqual(d.log,[])
 d.release('KeyK');assert.equal(d.probe().forward,0)
 d.endSwitch()
 assert.equal(d.probe().right,1);assert.equal(d.probe().run,true);assert.ok(!d.probe().tap)
 d.release('KeyU');d.release('KeyX');assert.equal(d.probe().right,0);assert.ok(!d.probe().run)
})

test('shoulder swap uses X by default and obeys remapping, modal, repeat and projection gates',()=>{
 const d=driver()
 d.press('KeyX');assert.deepEqual(d.log,[])
 d.iso(true,false);d.press('KeyX');assert.deepEqual(d.log,[])
 d.iso(true,true);d.press('KeyX');d.press('KeyX',{repeat:true});d.press('KeyX',{ctrlKey:true})
 assert.deepEqual(d.log,['shoulder'])
 d.mode('settings');d.press('KeyX');d.mode('pause');d.press('KeyX');d.mode('play')
 d.beginSwitch();d.press('KeyX');d.endSwitch()
 d.p.scene=true;d.press('KeyX');d.p.scene=false
 assert.deepEqual(d.log,['shoulder'])
 const layout=setHotkey(defaults,'KeyX','KeyU'),other=driver(layout)
 other.iso(true,true);other.press('KeyX');other.press('KeyU');assert.deepEqual(other.log,['shoulder'])
 assert.deepEqual(normalizeHotkeys(layout),layout)
 assert.equal(setHotkey(defaults,'KeyX','MouseMiddle'),null)
})
test('legacy custom X assignments retain their keys when shoulder is added',()=>{
 const old=normalizeHotkeys({KeyQ:'KeyX'})
 assert.equal(old.KeyQ,'KeyX');assert.equal(old.KeyX,'KeyQ')
 const priorOrbit=normalizeHotkeys({MouseMiddle:'KeyX',KeyQ:'KeyU'})
 assert.equal(priorOrbit.MouseMiddle,'KeyX');assert.equal(priorOrbit.KeyQ,'KeyU')
 assert.notEqual(priorOrbit.KeyX,'KeyX')
 assert.deepEqual(normalizeHotkeys(priorOrbit),priorOrbit)
 assert.equal(new Set(Object.values(priorOrbit)).size,Object.keys(priorOrbit).length)
})
